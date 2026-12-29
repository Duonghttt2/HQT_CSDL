'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sql = require('mssql/msnodesqlv8');
const { config, connectionString } = require('./db');

const NEW_TABLES = ['TaiKhoan', 'Khoa', 'Nganh', 'GiangVien', 'SinhVien', 'MonHoc',
  'HocKy', 'GiangVienMonHoc', 'LopHocPhan', 'PhongHoc', 'LichHoc', 'GhiDanh',
  'DanhSachCho', 'LichSuGhiDanh'];
const CORE_TABLES = ['TaiKhoan', 'Khoa', 'Nganh', 'GiangVien', 'SinhVien', 'MonHoc',
  'HocKy', 'LopHocPhan', 'GhiDanh'];
const LEGACY_TABLES = ['KetQuaHocTap', 'LichSuSuaDiem'];

function batches(text) {
  return text.split(/^\s*GO\s*$/gim).map(part => part.trim()).filter(Boolean);
}

async function runScript(connection, file, { alter = false } = {}) {
  let text = fs.readFileSync(path.join(__dirname, 'database', file), 'utf8');
  // Tệp SQL dùng CREATE như sách. Khi cài lại, đổi thành CREATE OR ALTER để giữ quyền.
  if (alter) text = text.replace(/^CREATE\s+(PROCEDURE|VIEW|TRIGGER|FUNCTION)\b/gim, 'CREATE OR ALTER $1');
  for (const batch of batches(text)) {
    await connection.request().batch(batch);
  }
}

async function backup(pool, dbName) {
  const file = `${dbName}_before_14_${Date.now()}.bak`;
  // Đường dẫn tương đối dùng thư mục sao lưu mặc định của SQL Server.
  await pool.request().input('backup', file).query(`
    BACKUP DATABASE [${dbName}] TO DISK = @backup WITH COPY_ONLY, CHECKSUM;
    RESTORE VERIFYONLY FROM DISK = @backup WITH CHECKSUM;`);
  return file;
}

async function install(pool, { fresh, legacy }) {
  const tx = pool.transaction();
  await tx.begin();
  try {
    if (fresh) await runScript(tx, '02_CaiDat/schema.sql');
    if (legacy) {
      // Tạo các bảng mới trước, rồi nâng cấp các bảng cũ trong cùng giao dịch.
      await runScript(tx, '02_CaiDat/schema.sql');
      await runScript(tx, '02_CaiDat/upgrade.sql');
    }
    for (const file of ['TV5_Function.sql', 'TV2_View.sql', 'TV3_Trigger.sql',
      'TV4_Procedure.sql', 'TV1_Transaction.sql']) {
      await runScript(tx, `01_BaoCao/${file}`, { alter: true });
    }
    await runScript(tx, '01_BaoCao/PhanChung/permissions.sql');
    if (fresh) await runScript(tx, '02_CaiDat/seed.sql');
    await tx.commit();
  } catch (err) {
    try {
      await tx.rollback();
    } catch (rollbackError) {
      // SQL Server có thể đã tự hủy giao dịch khi lệnh DDL thất bại.
      const number = rollbackError.number ?? rollbackError.originalError?.number;
      if (number !== 3903 && rollbackError.code !== 'EABORT') {
        throw new AggregateError([err, rollbackError], `${err.message} Lỗi hoàn tác: ${rollbackError.message}`);
      }
    }
    throw err;
  }
}

async function prepare(database, { quiet = false } = {}) {
  const dbName = database || config.dbName;
  if (!/^[A-Za-z0-9_]{1,128}$/.test(dbName) || /^(master|tempdb|model|msdb)$/i.test(dbName)) {
    throw new Error('Cần một tên CSDL riêng gồm chữ, số hoặc dấu gạch dưới.');
  }
  const master = new sql.ConnectionPool({ connectionString: connectionString('master') });
  let created = false;
  try {
    await master.connect();
    const found = await master.request().input('name', sql.NVarChar(128), dbName).query('SELECT DB_ID(@name) AS id');
    if (!found.recordset[0].id) {
      await master.request().batch(`CREATE DATABASE [${dbName}]`);
      created = true;
      if (!quiet) console.log(`Đã tạo CSDL ${dbName}.`);
    }
  } finally {
    await master.close();
  }

  const pool = new sql.ConnectionPool({ connectionString: connectionString(dbName) });
  let fresh = false, legacy = false, seeded = false, upgraded = false, backupFile = null;
  try {
    await pool.connect();
    const found = await pool.request().query(`
      SELECT name FROM sys.tables WHERE is_ms_shipped = 0 AND name <> 'sysdiagrams';
      SELECT COL_LENGTH(N'dbo.TaiKhoan', N'MaTaiKhoan') AS accountCode,
             COL_LENGTH(N'dbo.HocKy', N'MaHocKy') AS termCode,
             COL_LENGTH(N'dbo.GiangVien', N'DinhMucTietDay') AS teacherColumn,
             COL_LENGTH(N'dbo.SinhVien', N'GioiTinh') AS studentColumn,
             COL_LENGTH(N'dbo.MonHoc', N'SoTietLyThuyet') AS subjectColumn,
             COL_LENGTH(N'dbo.HocKy', N'BatDauGhiDanh') AS termWindow,
             COL_LENGTH(N'dbo.LopHocPhan', N'SiSoToiThieu') AS sectionColumn,
             COL_LENGTH(N'dbo.GiangVienMonHoc', N'MaGiangVien') AS expertiseColumn;`);
    const tables = new Set(found.recordsets[0].map(row => row.name));
    const cols = found.recordsets[1][0];
    fresh = tables.size === 0;
    const current = Boolean(tables.size === NEW_TABLES.length && NEW_TABLES.every(name => tables.has(name)) &&
      cols.accountCode && cols.termCode && cols.teacherColumn && cols.studentColumn &&
      cols.subjectColumn && cols.termWindow && cols.sectionColumn && cols.expertiseColumn);
    legacy = Boolean(!fresh && !current && CORE_TABLES.every(name => tables.has(name)) &&
      [...tables].every(name => CORE_TABLES.includes(name) || LEGACY_TABLES.includes(name)) &&
      cols.accountCode && cols.termCode);
    if (!fresh && !current && !legacy) {
      throw new Error(`CSDL ${dbName} không khớp lược đồ UniDesk. Hãy sao lưu rồi chọn CSDL khác hoặc xóa CSDL cũ.`);
    }
    if (legacy) {
      backupFile = await backup(pool, dbName);
      if (!quiet) console.log(`Đã sao lưu và kiểm tra ${backupFile} trong thư mục Backup của SQL Server.`);
    }
    await install(pool, { fresh, legacy });
    seeded = fresh;
    upgraded = legacy;
    if (fresh && !quiet) console.log('Đã tạo bảng và nạp dữ liệu mẫu.');
    if (legacy && !quiet) console.log('Đã nâng cấp CSDL cũ lên 14 bảng, giữ nguyên dữ liệu hiện có.');
  } finally {
    await pool.close();
  }
  return { database: dbName, created, seeded, upgraded, backupFile };
}

module.exports = { prepare };

if (require.main === module) {
  console.log(`SQL Server: ${config.dbServer} · CSDL: ${config.dbName}`);
  prepare()
    .then(({ database }) => console.log(`CSDL ${database} đã sẵn sàng.`))
    .catch(err => {
      console.error('Không thể chuẩn bị CSDL:', err.message);
      console.error('Kiểm tra dịch vụ SQL Server, quyền truy cập, ODBC Driver 17/18 và cấu hình trong .env (xem README.md).');
      process.exit(1);
    });
}
