'use strict';

const fs = require('node:fs');
const path = require('node:path');
const sql = require('mssql/msnodesqlv8');
const { config, connectionString } = require('./db');

function batches(text) {
  return text.split(/^\s*GO\s*$/gim).map(part => part.trim()).filter(Boolean);
}

async function runScript(pool, file) {
  const text = fs.readFileSync(path.join(__dirname, 'database', file), 'utf8');
  for (const batch of batches(text)) {
    await pool.request().batch(batch);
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
  let seeded = false;
  try {
    await pool.connect();
    const tables = await pool.request().query(`
      SELECT COUNT(*) AS total, COL_LENGTH('dbo.TaiKhoan','MatKhauHash') AS accountColumn,
        COL_LENGTH('dbo.SinhVien','MaSinhVien') AS studentColumn,
        COL_LENGTH('dbo.KetQua','GhiDanhId') AS gradeColumn FROM sys.tables WHERE is_ms_shipped = 0`);
    const { total, accountColumn, studentColumn, gradeColumn } = tables.recordset[0];
    if (total === 0) {
      await runScript(pool, 'schema.sql');
      if (!quiet) console.log('Đã tạo bảng và ràng buộc.');
    } else if (!accountColumn || !studentColumn || !gradeColumn) {
      throw new Error(`CSDL ${dbName} không khớp lược đồ UniDesk. Hãy chọn DB_NAME khác trong .env.`);
    }

    // seed.sql tham chiếu các ID bắt đầu từ 1, chỉ nạp khi chưa có bảng nào cấp ID.
    const data = await pool.request().query('SELECT COUNT(*) AS n FROM sys.identity_columns WHERE last_value IS NOT NULL');
    if (data.recordset[0].n === 0) {
      await runScript(pool, 'seed.sql');
      seeded = true;
      if (!quiet) console.log('Đã nạp dữ liệu mẫu.');
    }
    for (const file of ['TV5_Function.sql', 'TV2_View.sql', 'TV3_Trigger.sql',
      'TV4_Procedure.sql', 'TV1_Transaction.sql', 'permissions.sql']) {
      await runScript(pool, file);
    }
    if (!quiet) console.log('Đã cập nhật 5 phần SQL và quyền truy cập.');
  } finally {
    await pool.close();
  }
  return { database: dbName, created, seeded };
}

module.exports = { prepare };

if (require.main === module) {
  prepare()
    .then(({ database }) => console.log(`CSDL ${database} đã sẵn sàng.`))
    .catch(err => {
      console.error('Không thể chuẩn bị CSDL:', err.message);
      console.error('Kiểm tra SQL Server LocalDB, ODBC Driver 17/18 và cấu hình trong .env (xem README.md).');
      process.exit(1);
    });
}
