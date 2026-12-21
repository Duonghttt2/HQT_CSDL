'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const sql = require('mssql/msnodesqlv8');
const { config, connectionString } = require('./db');
const { HttpError } = require('./controllers/common');
const accounts = require('./controllers/accounts');
const students = require('./controllers/students');
const classes = require('./controllers/classes');
const reports = require('./controllers/reports');

const APP_ID = crypto.createHash('sha256').update(path.resolve(__dirname).toLowerCase()).digest('hex').slice(0, 16);

function createApp(pool) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-App-Id', APP_ID);
    next();
  });
  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin &&
        req.headers.origin !== `${req.protocol}://${req.headers.host}`) {
      throw new HttpError(403, 'Yêu cầu không hợp lệ.');
    }
    next();
  }, express.json({ limit: '32kb' }));
  app.get('/api/health', async (req, res) => {
    const { recordset } = await pool.request().query('SELECT DB_NAME() AS dbName');
    res.json({ ok: true, app: 'UniDesk', server: config.dbServer, database: recordset[0].dbName });
  });
  accounts(app, pool);
  students(app);
  classes(app);
  reports(app);
  require('./controllers/catalog')(app);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy chức năng.' }));
  app.use(handleError);
  return app;
}

function handleError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Dữ liệu gửi lên không hợp lệ.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' });
  // Chỉ hiển thị thông báo do nhóm định nghĩa bằng THROW.
  if (err.number >= 51001 && err.number <= 51018) {
    const status = { 51004: 404, 51007: 404, 51010: 400, 51011: 400, 51012: 403 }[err.number] || 409;
    return res.status(status).json({ error: err.message.replace(/^.*\[SQL Server\]/, '') });
  }
  if ([2601, 2627].includes(err.number)) return res.status(409).json({ error: 'Mã hoặc tên đăng nhập đã tồn tại.' });
  if (err.number === 547) return res.status(409).json({ error: 'Dữ liệu không hợp lệ hoặc đang được tham chiếu.' });
  if (err.number === 1205) return res.status(409).json({ error: 'Dữ liệu đang được cập nhật. Vui lòng thử lại.' });
  console.error(err.message);
  res.status(500).json({ error: 'Máy chủ gặp lỗi. Vui lòng thử lại.' });
}

async function start() {
  const pool = await new sql.ConnectionPool({ connectionString: connectionString() }).connect();
  const url = `http://localhost:${config.port}`;
  function ready() {
    console.log(`UniDesk: ${url} · SQL Server: ${config.dbServer} · CSDL: ${config.dbName}`);
    if (process.argv.includes('--open') && !process.env.QLSV_NO_OPEN) {
      require('node:child_process').execFile('explorer.exe', [url]);
    }
  }
  const server = createApp(pool).listen(config.port, '127.0.0.1');
  server.once('listening', ready);
  server.on('error', async err => {
    await pool.close();
    if (err.code === 'EADDRINUSE') {
      // LocalDB và Express có thể có hai CSDL trùng tên.
      const res = await fetch(`http://127.0.0.1:${config.port}/api/health`, { signal: AbortSignal.timeout(2000) }).catch(() => null);
      const health = res ? await res.json().catch(() => null) : null;
      if (health?.app === 'UniDesk' && health.ok && health.server === config.dbServer &&
          health.database === config.dbName && res.headers.get('x-app-id') === APP_ID) return ready();
      console.error(`Cổng ${config.port} đang được UniDesk với cấu hình khác hoặc chương trình khác sử dụng. Hãy đóng cửa sổ lệnh cũ rồi chạy lại.`);
    }
    console.error('Không thể mở cổng:', err.message);
    process.exitCode = 1;
  });
  function shutdown() {
    server.close(() => pool.close());
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { createApp, HttpError };
if (require.main === module) start().catch(err => {
  console.error('Không thể khởi động:', err.message, 'Hãy kiểm tra cấu hình và chạy node setup.js.');
  process.exitCode = 1;
});
