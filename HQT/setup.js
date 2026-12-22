'use strict';

const fs = require('node:fs');
const net = require('node:net');
const { once } = require('node:events');
const path = require('node:path');
const sql = require('mssql/msnodesqlv8');
const { config, connectionString } = require('./db');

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

async function updateKeysAndObjects(pool, dbName, { upgrade, simplify }) {
  const tables = ['TaiKhoan', 'Khoa', 'Nganh', 'GiangVien',
    'SinhVien', 'MonHoc', 'HocKy', 'LopHocPhan', 'GhiDanh'];
  if (simplify) tables.push('LopHanhChinh');
  const { recordset } = await pool.request().query(`
    SELECT OBJECT_NAME(object_id) AS tableName, name AS columnName
    FROM sys.identity_columns WHERE OBJECT_SCHEMA_NAME(object_id) = N'dbo'`);
  const keys = new Map(recordset.map(row => [row.tableName, row.columnName]));
  const legacy = [];
  for (const table of tables) {
    const column = keys.get(table);
    if (column === 'Id') legacy.push(table);
    else if (column !== `${table}Id`) {
      throw new Error(`Cột định danh của bảng dbo.${table} không khớp lược đồ UniDesk.`);
    }
  }
  if ((simplify || upgrade || legacy.length) && dbName === config.dbName) {
    // Bản cũ có thể vẫn chạy ngay cả khi /api/health không phản hồi.
    const probe = net.createServer().listen(config.port, '127.0.0.1');
    try {
      await once(probe, 'listening');
    } catch (err) {
      if (err.code !== 'EADDRINUSE') throw err;
      throw new Error(`Hãy đóng UniDesk cũ hoặc ứng dụng đang dùng cổng ${config.port} rồi chạy lại Chay-Web.cmd.`);
    } finally {
      probe.close();
    }
    if (simplify) {
      // Đường dẫn tương đối dùng thư mục sao lưu mặc định của SQL Server.
      const backup = `${dbName}_before_simplify_${Date.now()}.bak`;
      await pool.request().input('backup', backup).query(`
        BACKUP DATABASE [${dbName}] TO DISK = @backup WITH COPY_ONLY, CHECKSUM;
        RESTORE VERIFYONLY FROM DISK = @backup WITH CHECKSUM;`);
      console.log(`Đã sao lưu và kiểm tra ${backup} trong thư mục Backup của SQL Server.`);
    }
  }

  // sp_rename giữ nguyên ràng buộc nhưng không sửa nội dung view, trigger và thủ tục.
  const tx = pool.transaction();
  await tx.begin();
  try {
    for (const table of legacy) {
      await tx.request().input('oldName', `dbo.${table}.Id`).input('newName', `${table}Id`)
        .query("EXEC sys.sp_rename @oldName, @newName, N'COLUMN'");
    }
    if (upgrade) await runScript(tx, '02_CaiDat/upgrade.sql');
    if (simplify) await runScript(tx, '02_CaiDat/simplify.sql');
    if (upgrade || simplify) await runScript(tx, '02_CaiDat/schema.sql');
    if (upgrade) await runScript(tx, '02_CaiDat/catalog-sample.sql');
    for (const file of ['TV5_Function.sql', 'TV2_View.sql', 'TV3_Trigger.sql',
      'TV4_Procedure.sql', 'TV1_Transaction.sql']) {
      await runScript(tx, `01_BaoCao/${file}`, { alter: true });
    }
    await runScript(tx, '01_BaoCao/PhanChung/permissions.sql');
    await tx.commit();
  } catch (err) {
    await tx.rollback();
    throw err;
  }
  return legacy.length;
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
  let seeded = false;
  try {
    await pool.connect();
    const tables = await pool.request().query(`
      SELECT COUNT(*) AS total, COL_LENGTH('dbo.TaiKhoan','MatKhauHash') AS accountColumn,
        COL_LENGTH('dbo.SinhVien','MaSinhVien') AS studentColumn,
        COL_LENGTH('dbo.SinhVien','LopHanhChinhId') AS oldClass,
        COL_LENGTH('dbo.SinhVien','NganhId') AS major,
        COL_LENGTH('dbo.KetQua','GhiDanhId') AS oldGrade,
        COL_LENGTH('dbo.KetQuaHocTap','GhiDanhId') AS gradeColumn
      FROM sys.tables WHERE is_ms_shipped = 0 AND name <> 'sysdiagrams'`);
    const { total, accountColumn, studentColumn, gradeColumn, oldGrade, oldClass, major } = tables.recordset[0];
    if (total === 0) {
      await runScript(pool, '02_CaiDat/schema.sql');
      if (!quiet) console.log('Đã tạo bảng và ràng buộc.');
    } else if (!accountColumn || !studentColumn || Boolean(oldGrade) === Boolean(gradeColumn) ||
        Boolean(oldClass) === Boolean(major)) {
      throw new Error(`CSDL ${dbName} không khớp lược đồ UniDesk. Hãy chọn DB_NAME khác trong .env.`);
    }

    const renamed = await updateKeysAndObjects(pool, dbName, { upgrade: !!oldGrade, simplify: !!oldClass });
    if (oldClass && !quiet) console.log('Đã chuyển sinh viên sang ngành và rút gọn còn 11 bảng.');
    if (renamed && !quiet) console.log(`Đã đổi tên ${renamed} cột khóa chính, giữ nguyên dữ liệu và khóa ngoại.`);
    if (!quiet) console.log('Đã cập nhật 5 phần SQL và quyền truy cập.');

    // seed.sql tham chiếu các ID bắt đầu từ 1, chỉ nạp khi chưa có bảng nào cấp ID.
    const data = await pool.request().query(`
      SELECT COUNT(*) AS n FROM sys.identity_columns
      WHERE last_value IS NOT NULL AND OBJECT_NAME(object_id) <> 'sysdiagrams'`);
    if (data.recordset[0].n === 0) {
      const tx = pool.transaction();
      await tx.begin();
      try {
        await runScript(tx, '02_CaiDat/seed.sql');
        await runScript(tx, '02_CaiDat/catalog-sample.sql');
        await tx.commit();
      } catch (err) {
        await tx.rollback();
        throw err;
      }
      seeded = true;
      if (!quiet) console.log('Đã nạp dữ liệu mẫu.');
    }
  } finally {
    await pool.close();
  }
  return { database: dbName, created, seeded };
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
