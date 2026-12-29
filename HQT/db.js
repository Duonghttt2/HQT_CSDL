'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const has17 = fs.existsSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'msodbcsql17.dll'));

// Tên cũ UniDesk14 chỉ là mặc định tạm của bản trước; dùng CSDL chung QLSV_BTL.
const requestedDb = process.env.DB_NAME || 'QLSV_BTL';

const config = {
  port: Number(process.env.PORT || 5186),
  dbServer: process.env.DB_SERVER || '.\\SQLEXPRESS',
  dbName: /^UniDesk14$/i.test(requestedDb) ? 'QLSV_BTL' : requestedDb,
  dbDriver: process.env.DB_DRIVER || `ODBC Driver ${has17 ? 17 : 18} for SQL Server`,
  dbUser: process.env.DB_USER || '',
  dbPassword: process.env.DB_PASSWORD || '',
  secureCookie: process.env.COOKIE_SECURE === '1',
};
if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) throw new Error('PORT không hợp lệ.');

function connectionString(database = config.dbName) {
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error('Tên CSDL không hợp lệ: ' + database);
  const auth = config.dbUser
    ? `UID=${config.dbUser};PWD=${config.dbPassword};`
    : 'Trusted_Connection=Yes;';
  return `Driver={${config.dbDriver}};Server=${config.dbServer};Database=${database};${auth}TrustServerCertificate=Yes;`;
}

const SCRYPT_KEY_LENGTH = 64;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const expected = Buffer.from(parts[2], 'hex');
  if (expected.length !== SCRYPT_KEY_LENGTH) return false;
  const actual = crypto.scryptSync(password, parts[1], SCRYPT_KEY_LENGTH);
  return crypto.timingSafeEqual(actual, expected);
}

module.exports = {
  config,
  connectionString,
  hashPassword,
  verifyPassword,
};
