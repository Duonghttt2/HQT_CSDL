'use strict';

const crypto = require('node:crypto');
const { config, hashPassword, verifyPassword } = require('../db');
const { queryFor } = require('../models/query');
const accounts = require('../models/accounts');
const { HttpError, bad, text, parseCode, optionalCode, person, code, allow } = require('./common');

function accountCode(value) {
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(value)) throw bad('Mã tài khoản không hợp lệ.');
  return value;
}

const roles = { admin: 'Giảng viên quản trị', daotao: 'Giảng viên phụ trách đào tạo', giangvien: 'Giảng viên' };
const admin = allow('admin');
const lifetime = 4 * 3600;
const cookie = { httpOnly: true, sameSite: 'lax', secure: config.secureCookie, path: '/' };
const tokenOf = req => req.headers.cookie?.match(/(?:^|;\s*)sid=([a-f0-9]{64})(?:;|$)/)?.[1];

function registerAccounts(app, pool) {
  const sessions = new Map();
  const authQuery = queryFor(pool);

  function revoke(id) {
    for (const [token, session] of sessions) {
      if (session.id === id || session.expires <= Date.now()) sessions.delete(token);
    }
  }

  app.post('/api/login', async (req, res) => {
    const username = text(req.body?.username);
    const password = req.body?.password;
    const deny = () => new HttpError(401, 'Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đang bị khóa.');
    if (!username || username.length > 50 || typeof password !== 'string' || !password || password.length > 128) throw deny();
    const account = await accounts.findAccount(authQuery, { username });
    if (!account) throw deny();
    const { hash, ...user } = account;
    const valid = verifyPassword(password, hash);
    const active = await accounts.recordLogin(authQuery, user.id, valid);
    if (!active) revoke(user.id);
    if (!valid || !active) throw deny();

    sessions.delete(tokenOf(req));
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { id: user.id, expires: Date.now() + lifetime * 1000 });
    res.cookie('sid', token, { ...cookie, maxAge: lifetime * 1000 });
    res.json({ user: { ...user, roleName: roles[user.role] } });
  });

  app.post('/api/logout', (req, res) => {
    sessions.delete(tokenOf(req));
    res.clearCookie('sid', cookie).json({ ok: true });
  });

  app.use('/api', async (req, res, next) => {
    const token = tokenOf(req);
    const session = sessions.get(token);
    const account = session?.expires > Date.now() && await accounts.findAccount(authQuery, { id: session.id });
    if (!account) {
      sessions.delete(token);
      throw new HttpError(401, 'Bạn cần đăng nhập.');
    }
    const { hash, ...user } = account;
    req.user = { ...user, roleName: roles[user.role] };
    req.queryDb = queryFor(pool, user);
    next();
  });
  app.get('/api/me', (req, res) => res.json({ user: req.user }));

  app.get('/api/accounts', admin, async (req, res) => {
    const rows = await accounts.list(req.queryDb);
    res.json({ faculties: await accounts.faculties(req.queryDb), currentUserId: req.user.id, rows: rows.map(row => ({
      ...row, roleName: roles[row.role], status: row.locked ? 'locked' : row.tempLocked ? 'temp' : 'active',
    })) });
  });

  app.post('/api/accounts', admin, async (req, res) => {
    const body = req.body ?? {};
    const username = text(body.username);
    const role = text(body.role);
    const { password } = body;
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(username)) throw bad('Tên đăng nhập cần 3–50 ký tự hợp lệ, không có khoảng trắng.');
    if (typeof password !== 'string' || password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw bad('Mật khẩu từ 8–128 ký tự, có ít nhất một chữ cái và một chữ số.');
    }
    if (!Object.hasOwn(roles, role)) throw bad('Vai trò không hợp lệ.');
    const id = await accounts.create(req.queryDb, {
      username, role, maKhoa: optionalCode(body.maKhoa), ma: code(body.maGiangVien, 'Mã giảng viên'), ...person(body), hash: hashPassword(password),
    });
    res.status(201).json({ ok: true, id });
  });

  app.put('/api/accounts/:id/faculty', admin, async (req, res) => {
    if (!await accounts.assignFaculty(req.queryDb, accountCode(req.params.id), parseCode(req.body?.maKhoa))) {
      throw new HttpError(404, 'Không tìm thấy giảng viên.');
    }
    res.json({ ok: true });
  });

  app.post('/api/accounts/:id/lock', admin, async (req, res) => {
    const id = accountCode(req.params.id);
    const locked = req.body?.locked;
    if (typeof locked !== 'boolean') throw bad('Trạng thái khóa không hợp lệ.');
    if (id.toLowerCase() === req.user.id.toLowerCase()) throw bad('Không thể tự khóa tài khoản của mình.');
    const account = await accounts.lock(req.queryDb, id, locked);
    if (!account) throw new HttpError(404, 'Không tìm thấy tài khoản.');
    if (locked) revoke(account);
    res.json({ ok: true });
  });
}

module.exports = registerAccounts;
