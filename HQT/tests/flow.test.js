'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const sql = require('mssql/msnodesqlv8');
const { connectionString } = require('../db');
const { prepare } = require('../setup');
const { createApp } = require('../server');

const PASSWORD = 'Uni!6146ead666a';
const dbName = 'QLSV_BTL_Test_' + crypto.randomBytes(8).toString('hex');
let created = false;
let pool;
let server;
let base;

async function request(method, path, body, cookie, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  const sid = res.headers.getSetCookie().map(c => c.split(';')[0]).find(c => c.startsWith('sid=')) || null;
  return { status: res.status, data, sid };
}

async function login(username, password = PASSWORD) {
  const res = await request('POST', '/api/login', { username, password });
  assert.equal(res.status, 200, `đăng nhập ${username} phải thành công: ${JSON.stringify(res.data)}`);
  return res.sid;
}

before(async () => {
  ({ created } = await prepare(dbName, { quiet: true }));
  assert.ok(created, 'Kiểm thử chỉ được chạy trên CSDL vừa tạo.');
  pool = new sql.ConnectionPool({ connectionString: connectionString(dbName) });
  await pool.connect();
  const app = createApp(pool);
  await new Promise(resolve => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (pool) await pool.close();
  if (!created) return;
  const master = new sql.ConnectionPool({ connectionString: connectionString('master') });
  await master.connect();
  try {
    await master.request().batch(`IF DB_ID(N'${dbName}') IS NOT NULL BEGIN ALTER DATABASE [${dbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${dbName}]; END`);
  } finally {
    await master.close();
  }
});

test('TV5 + TV2: điểm SQL và danh sách lớp giữ cả người chưa có điểm', async () => {
  const { recordset } = await pool.request().query(`
    SELECT dbo.fn_TinhTongKet(qt, thi) AS score
    FROM (VALUES (1,8,7), (2,0,10), (3,10,0), (4,4.9,5), (5,5,5), (6,4.5,5),
                 (7,9,7), (8,NULL,7), (9,8,NULL), (10,NULL,NULL), (11,4.95,4.95), (12,0,0)) d(n,qt,thi)
    ORDER BY n`);
  assert.deepEqual(recordset.map(r => r.score), [7.4, 6, 4, 5, 5, 4.8, 7.8, null, null, null, 5, 0]);
  const rows = (await pool.request().query(`
    SELECT MaSinhVien, LopHanhChinh, TongKet FROM dbo.vw_DanhSachLopHocPhan
    WHERE LopHocPhan = N'CSDL-01' ORDER BY MaSinhVien`)).recordset;
  assert.equal(rows.length, 34);
  assert.equal(rows[0].LopHanhChinh, 'CNTT01');
  assert.equal(rows[0].TongKet, null);
  assert.equal(rows[4].TongKet, 7.4);
});

test('TV2: View tự giới hạn lớp theo giảng viên, thiếu mã giảng viên thì không trả dữ liệu', async () => {
  const check = await pool.request().query(`
    EXEC sys.sp_set_session_context N'GiangVienId', 3;
    EXECUTE AS USER = 'ud_giangvien';
    SELECT DISTINCT LopHocPhan FROM dbo.vw_DanhSachLopHocPhan ORDER BY LopHocPhan;
    EXEC sys.sp_set_session_context N'GiangVienId', NULL;
    SELECT COUNT(*) AS n FROM dbo.vw_DanhSachLopHocPhan;
    REVERT;`);
  assert.deepEqual(check.recordsets[0].map(row => row.LopHocPhan), ['CSDL-01', 'KTVM-01']);
  assert.equal(check.recordsets[1][0].n, 0);
});

test('TV3: một lớp sai sức chứa phải hủy cả câu UPDATE nhiều dòng', async () => {
  await assert.rejects(pool.request().query(`
    UPDATE dbo.LopHocPhan SET SucChua = CASE Id WHEN 1 THEN 33 ELSE 48 END WHERE Id IN (1,2)`),
  /sĩ số/);
  const rows = await pool.request().query('SELECT SucChua FROM dbo.LopHocPhan WHERE Id IN (1,2)');
  assert.deepEqual(rows.recordset.map(r => r.SucChua), [40, 40]);
});

test('luồng nghiệp vụ end-to-end', async t => {
  const cookies = {};
  const ids = {};
  const student = {
    maSinhVien: 'svtest',
    hoTen: 'Sinh Viên Kiểm Thử',
    email: 'svtest@example.edu',
    ngaySinh: '2006-05-01',
    dangHoc: true,
  };

  await t.test('đăng nhập sai bị từ chối, đăng nhập đúng nhận cookie phiên', async () => {
    const health = await request('GET', '/api/health');
    assert.deepEqual(health.data, { ok: true, app: 'UniDesk', database: dbName });
    const bad = await request('POST', '/api/login', { username: 'daotao', password: 'sai-mat-khau' });
    assert.equal(bad.status, 401);
    assert.equal(bad.sid, null);

    for (const name of ['admin', 'daotao', 'GV01', 'GV02']) cookies[name] = await login(name);

    const me = await request('GET', '/api/me', undefined, cookies.daotao);
    assert.equal(me.status, 200);
    assert.equal(me.data.user.username, 'daotao');
    assert.equal(me.data.user.role, 'daotao');

    const studentList = await request('GET', '/api/students', undefined, cookies.daotao);
    ids.groups = studentList.data.groups;
    assert.equal(studentList.data.rows.length, 114);
    const overview = (await request('GET', '/api/dashboard', undefined, cookies.GV01)).data;
    assert.deepEqual(overview.majors.map(row => row.count), [34, 16, 6]);
    assert.equal(overview.stats.graded, 44);
  });

  await t.test('kiểm soát truy cập theo vai trò phía máy chủ', async () => {
    assert.equal((await request('GET', '/api/students')).status, 401);
    assert.equal((await request('GET', '/api/students', undefined, cookies.GV01)).status, 403);
    assert.equal((await request('POST', '/api/students', { ...student, lopHanhChinhId: ids.groups[0].id }, cookies.GV01)).status, 403);
    assert.equal((await request('GET', '/api/students', undefined, cookies.admin)).status, 403);
    assert.equal((await request('GET', '/api/accounts', undefined, cookies.daotao)).status, 403);
    assert.equal((await request('GET', '/api/accounts', undefined, cookies.admin)).status, 200);
    assert.equal((await request('POST', '/api/students', { ...student, lopHanhChinhId: ids.groups[0].id }, cookies.daotao, { Origin: 'http://evil.example' })).status, 403);
    assert.equal((await request('GET', '/api/my-students', undefined, cookies.daotao)).status, 403);
  });

  await t.test('hồ sơ sinh viên: thêm, chuẩn hóa mã, chặn trùng và dữ liệu sai', async () => {
    const created = await request('POST', '/api/students', { ...student, lopHanhChinhId: ids.groups[0].id }, cookies.daotao);
    assert.equal(created.status, 201);
    ids.svtest = created.data.id;

    const found = await request('GET', '/api/students?q=svtest', undefined, cookies.daotao);
    assert.equal(found.data.rows.length, 1);
    assert.equal(found.data.rows[0].maSinhVien, 'SVTEST');
    assert.equal(found.data.rows[0].dangHoc, true);

    const dup = await request('POST', '/api/students', { ...student, lopHanhChinhId: ids.groups[0].id }, cookies.daotao);
    assert.equal(dup.status, 409);

    const spaceCode = await request('POST', '/api/students', { ...student, maSinhVien: 'SV TEST', lopHanhChinhId: ids.groups[0].id }, cookies.daotao);
    assert.equal(spaceCode.status, 400);

    const futureBirth = await request('POST', '/api/students', { ...student, maSinhVien: 'SVTEST2', ngaySinh: '2099-01-01', lopHanhChinhId: ids.groups[0].id }, cookies.daotao);
    assert.equal(futureBirth.status, 400);

    const badGroup = await request('POST', '/api/students', { ...student, maSinhVien: 'SVTEST2', lopHanhChinhId: 999999 }, cookies.daotao);
    assert.equal(badGroup.status, 400);

    const created2 = await request('POST', '/api/students', { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', lopHanhChinhId: ids.groups[0].id }, cookies.daotao);
    assert.equal(created2.status, 201);
    ids.svtest2 = created2.data.id;

    const updated = await request('PUT', '/api/students/' + ids.svtest2, { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', lopHanhChinhId: ids.groups[1].id }, cookies.daotao);
    assert.equal(updated.status, 200);
    const afterUpdate = await request('GET', '/api/students/' + ids.svtest2, undefined, cookies.daotao);
    assert.equal(afterUpdate.data.student.lopHanhChinhId, ids.groups[1].id);
  });

  await t.test('ghi danh: chỉ sinh viên đang học, không trùng môn trong kỳ, tôn trọng sức chứa', async () => {
    const before = await request('GET', '/api/classes/1', undefined, cookies.daotao);
    assert.equal(before.data.canManage, true);
    assert.equal(before.data.canGrade, false);
    assert.ok(before.data.availableStudents.some(sv => sv.id === ids.svtest));

    const enrolled = await request('POST', '/api/classes/1/enroll', { studentId: ids.svtest }, cookies.daotao);
    assert.equal(enrolled.status, 201);
    const again = await request('POST', '/api/classes/1/enroll', { studentId: ids.svtest }, cookies.daotao);
    assert.equal(again.status, 409);
    assert.match(again.data.error, /cùng học kỳ/);

    const afterEnroll = await request('GET', '/api/classes/1', undefined, cookies.daotao);
    const row = afterEnroll.data.roster.find(r => r.sinhVienId === ids.svtest);
    assert.ok(row, 'sinh viên phải có trong danh sách lớp');
    assert.equal(row.quaTrinh, null);
    assert.equal(row.tongKet, null);
    ids.enrollment = row.ghiDanhId;

    const section = { ma: 'test-01', monHocId: 2, hocKyId: 1, giangVienId: 5, sucChua: 1 };
    for (const giangVienId of [1, 2]) {
      assert.equal((await request('POST', '/api/classes', { ...section, giangVienId }, cookies.daotao)).status, 400);
    }
    const newClass = await request('POST', '/api/classes', section, cookies.daotao);
    assert.equal(newClass.status, 201);
    ids.testClass = newClass.data.id;
    const dupClass = await request('POST', '/api/classes', { ...section, ma: 'TEST-01' }, cookies.daotao);
    assert.equal(dupClass.status, 409);

    assert.equal((await request('POST', `/api/classes/${ids.testClass}/enroll`, { studentId: ids.svtest }, cookies.daotao)).status, 201);
    const full = await request('POST', `/api/classes/${ids.testClass}/enroll`, { studentId: ids.svtest2 }, cookies.daotao);
    assert.equal(full.status, 409);
    assert.match(full.data.error, /hết chỗ/);

    const shrink = await request('PUT', '/api/classes/' + ids.testClass, section, cookies.daotao);
    assert.equal(shrink.status, 200);
    const badUpdate = await request('PUT', '/api/classes/' + ids.testClass, { ...section, monHocId: 3, sucChua: 5 }, cookies.daotao);
    assert.equal(badUpdate.status, 409);
    const grow = await request('PUT', '/api/classes/' + ids.testClass, { ...section, sucChua: 5 }, cookies.daotao);
    assert.equal(grow.status, 200);
    assert.equal((await request('POST', `/api/classes/${ids.testClass}/enroll`, { studentId: ids.svtest2 }, cookies.daotao)).status, 201);
    const tooSmall = await request('PUT', '/api/classes/' + ids.testClass, section, cookies.daotao);
    assert.equal(tooSmall.status, 409);
    assert.match(tooSmall.data.error, /sĩ số hiện tại \(2\)/);

    const detail = await request('GET', '/api/classes/' + ids.testClass, undefined, cookies.daotao);
    const row2 = detail.data.roster.find(r => r.sinhVienId === ids.svtest2);
    assert.equal((await request('DELETE', `/api/classes/${ids.testClass}/enroll/${row2.ghiDanhId}`, undefined, cookies.daotao)).status, 200);
    assert.equal((await request('DELETE', `/api/classes/${ids.testClass}/enroll/${row2.ghiDanhId}`, undefined, cookies.daotao)).status, 404);
    assert.equal((await request('POST', `/api/classes/${ids.testClass}/enroll`, { studentId: ids.svtest2 }, cookies.daotao)).status, 201);

    const inactive = await request('PUT', '/api/students/' + ids.svtest2, { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', lopHanhChinhId: ids.groups[1].id, dangHoc: false }, cookies.daotao);
    assert.equal(inactive.status, 200);
    const inactiveEnroll = await request('POST', '/api/classes/2/enroll', { studentId: ids.svtest2 }, cookies.daotao);
    assert.equal(inactiveEnroll.status, 409);
    assert.match(inactiveEnroll.data.error, /đang học/);
    assert.equal((await request('POST', '/api/classes/2/enroll', { studentId: 999999 }, cookies.daotao)).status, 409);
    await request('PUT', '/api/students/' + ids.svtest2, { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', lopHanhChinhId: ids.groups[1].id, dangHoc: true }, cookies.daotao);
  });

  await t.test('nhập điểm: đúng phân công, công thức tổng kết, cấm xóa điểm về trống', async () => {
    const gv01Classes = await request('GET', '/api/classes', undefined, cookies.GV01);
    assert.equal(gv01Classes.data.rows.length, 2);
    assert.ok(gv01Classes.data.rows.every(c => c.giangVien === 'Nguyễn Minh Tuấn'));

    assert.equal((await request('GET', '/api/classes/2', undefined, cookies.GV01)).status, 403);
    assert.equal((await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '8', thi: '7' }, cookies.GV02)).status, 403);
    assert.equal((await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '8', thi: '7' }, cookies.daotao)).status, 403);
    assert.equal((await request('PUT', '/api/classes/1/grade', { enrollmentId: 35, quaTrinh: '8', thi: '7' }, cookies.GV01)).status, 404);

    const saved = await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '8', thi: '7' }, cookies.GV01);
    assert.equal(saved.status, 200);
    assert.equal(saved.data.tongKet, 7.4);
    assert.equal(saved.data.ketQua, 'dat');

    const clearOne = await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '', thi: '7' }, cookies.GV01);
    assert.equal(clearOne.status, 409);
    assert.match(clearOne.data.error, /xóa điểm quá trình/);
    const clearAll = await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '', thi: '' }, cookies.GV01);
    assert.equal(clearAll.status, 400);
    assert.equal((await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '10.5', thi: '7' }, cookies.GV01)).status, 400);
    assert.equal((await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '9', thi: 'abc' }, cookies.GV01)).status, 400);

    const edited = await request('PUT', '/api/classes/1/grade', { enrollmentId: ids.enrollment, quaTrinh: '9', thi: '7' }, cookies.GV01);
    assert.equal(edited.status, 200);
    assert.equal(edited.data.tongKet, 7.8);

    const removeGraded = await request('DELETE', `/api/classes/1/enroll/${ids.enrollment}`, undefined, cookies.daotao);
    assert.equal(removeGraded.status, 409);
    assert.match(removeGraded.data.error, /đã có điểm/);

    const detail = await request('GET', '/api/classes/1', undefined, cookies.GV01);
    assert.equal(detail.data.canGrade, true);
    assert.equal(detail.data.canManage, false);
    assert.equal(detail.data.availableStudents.length, 0);
    const row = detail.data.roster.find(r => r.sinhVienId === ids.svtest);
    assert.equal(row.tongKet, 7.8);
    assert.equal(row.ketQua, 'dat');
  });

  await t.test('báo cáo, tổng quan và sinh viên của tôi theo phân công', async () => {
    const report = await request('GET', `/api/reports?section=1&student=${ids.svtest}`, undefined, cookies.daotao);
    assert.equal(report.status, 200);
    assert.equal(report.data.rows.length, 1);
    assert.equal(report.data.rows[0].tongKet, 7.8);
    assert.equal(report.data.rows[0].lop, 'CNTT01');
    assert.equal(report.data.rows[0].lopHocPhan, 'CSDL-01');
    assert.equal(report.data.rows[0].monHoc, 'Cơ sở dữ liệu');
    assert.equal(report.data.summary.passed, 1);
    assert.equal(report.data.summary.average, 7.8);
    assert.equal((await request('GET', `/api/reports?section=1&student=${ids.svtest}`, undefined, cookies.GV01)).status, 200);
    assert.equal((await request('GET', '/api/reports?section=1', undefined, cookies.GV02)).status, 403);
    assert.equal((await request('GET', `/api/reports?student=${ids.svtest}`, undefined, cookies.GV02)).status, 403);

    const dash = await request('GET', '/api/dashboard', undefined, cookies.GV01);
    assert.equal(dash.data.classes.length, 2);
    assert.equal(dash.data.stats.classes, 2);
    assert.equal(dash.data.stats.passed + dash.data.stats.failed + dash.data.stats.pending, dash.data.stats.entries);
    assert.equal(dash.data.stats.teachers, null);
    assert.equal(dash.data.stats.subjects, null);

    const dashStaff = await request('GET', '/api/dashboard', undefined, cookies.daotao);
    assert.equal(dashStaff.status, 200);
    assert.equal(dashStaff.data.stats.students, 116);
    assert.equal(dashStaff.data.stats.teachers, 6);
    assert.equal(dashStaff.data.stats.subjects, 6);

    assert.equal((await request('GET', '/api/my-students?section=2', undefined, cookies.GV01)).status, 403);
    const mine = await request('GET', '/api/my-students?section=1&q=SVTEST', undefined, cookies.GV01);
    assert.equal(mine.data.rows.length, 1);
    assert.equal(mine.data.rows[0].maSinhVien, 'SVTEST');
    const other = await request('GET', '/api/my-students?q=SVTEST', undefined, cookies.GV02);
    assert.equal(other.data.rows.length, 0);
  });

  await t.test('quản trị tài khoản: cấp tài khoản, khóa thu hồi phiên, tự khóa bị chặn', async () => {
    const accounts = await request('GET', '/api/accounts', undefined, cookies.admin);
    const byName = Object.fromEntries(accounts.data.rows.map(r => [r.username, r]));
    assert.equal(accounts.data.rows.length, 6);
    ids.admin = byName.admin.id;
    ids.gv02Account = byName.GV02.id;

    assert.equal((await request('POST', `/api/accounts/${ids.admin}/lock`, { locked: true }, cookies.admin)).status, 400);
    assert.equal((await request('POST', '/api/accounts/999999/lock', { locked: true }, cookies.admin)).status, 404);
    assert.equal((await request('POST', `/api/accounts/${ids.gv02Account}/lock`, { locked: true }, cookies.admin)).status, 200);
    assert.equal((await request('GET', '/api/me', undefined, cookies.GV02)).status, 401);
    assert.equal((await request('GET', '/api/classes', undefined, cookies.GV02)).status, 401);
    assert.equal((await request('POST', '/api/login', { username: 'GV02', password: PASSWORD })).status, 401);
    assert.equal((await request('POST', `/api/accounts/${ids.gv02Account}/lock`, { locked: false }, cookies.admin)).status, 200);
    cookies.GV02 = await login('GV02');

    const body = { username: 'GV99', password: 'MatKhau99', role: 'giangvien', maGiangVien: 'GV99', hoTen: 'Giảng Viên Mới', email: 'gv99@example.edu' };
    assert.equal((await request('POST', '/api/accounts', { ...body, role: 'hacker' }, cookies.admin)).status, 400);
    assert.equal((await request('POST', '/api/accounts', { ...body, password: 'ngan' }, cookies.admin)).status, 400);
    assert.equal((await request('POST', '/api/accounts', { ...body, username: 'GV 99' }, cookies.admin)).status, 400);
    assert.equal((await request('POST', '/api/accounts', { ...body, email: 'khong-phai-email' }, cookies.admin)).status, 400);
    assert.equal((await request('POST', '/api/accounts', body, cookies.admin)).status, 201);
    assert.equal((await request('POST', '/api/accounts', body, cookies.admin)).status, 409);
    assert.equal((await request('POST', '/api/accounts', { ...body, username: 'GV98' }, cookies.admin)).status, 409);

    cookies.GV99 = await login('GV99', 'MatKhau99');
    const dash = await request('GET', '/api/dashboard', undefined, cookies.GV99);
    assert.equal(dash.status, 200);
    assert.equal(dash.data.classes.length, 0);

    for (let i = 0; i < 5; i++) {
      assert.equal((await request('POST', '/api/login', { username: 'GV99', password: 'SaiMatKhau1' })).status, 401);
    }
    assert.equal((await request('POST', '/api/login', { username: 'GV99', password: 'MatKhau99' })).status, 401);
    const lockedList = await request('GET', '/api/accounts', undefined, cookies.admin);
    const gv99 = lockedList.data.rows.find(r => r.username === 'GV99');
    assert.equal(gv99.status, 'temp');
    assert.equal((await request('POST', `/api/accounts/${gv99.id}/lock`, { locked: false }, cookies.admin)).status, 200);
    assert.equal((await request('GET', '/api/me', undefined, cookies.GV99)).status, 401);
    cookies.GV99 = await login('GV99', 'MatKhau99');
  });

  await t.test('TV1: chuyển đúng lớp, chặn sai quyền, giữ nguyên ghi danh khi hết chỗ', async () => {
    const source = (await request('GET', '/api/classes/1', undefined, cookies.daotao)).data;
    const target = source.transferClasses.find(c => c.ma === 'CSDL-02');
    assert.ok(target);
    const move = (enrollmentId, targetClassId, user = 'daotao') =>
      request('POST', '/api/classes/1/transfer', { enrollmentId, targetClassId }, cookies[user]);
    assert.equal((await move(1, target.id, 'GV01')).status, 403);
    assert.equal((await move(1, 1)).status, 409);
    assert.equal((await move(1, 2)).status, 409);
    assert.equal((await move(35, target.id)).status, 404);
    assert.equal((await move(ids.enrollment, target.id)).status, 409);
    assert.equal((await move(1, target.id)).status, 200);
    const rejected = await move(6, target.id);
    assert.equal(rejected.status, 409);
    assert.match(rejected.data.error, /hết chỗ/);
    const after = (await request('GET', '/api/classes/1', undefined, cookies.daotao)).data;
    assert.equal(after.class.siSo, source.class.siSo - 1);
    assert.ok(after.roster.some(r => r.ghiDanhId === 6 && r.sinhVienId === 6));
    assert.ok(!after.roster.some(r => r.sinhVienId === 1));
    const dest = (await request('GET', `/api/classes/${target.id}`, undefined, cookies.GV02)).data;
    assert.deepEqual(dest.roster.map(r => r.sinhVienId), [1]);
    const partial = await request('PUT', `/api/classes/${target.id}/grade`,
      { enrollmentId: dest.roster[0].ghiDanhId, quaTrinh: '4,95', thi: '' }, cookies.GV02);
    assert.equal(partial.status, 200);
    assert.equal(partial.data.tongKet, null);
    const report = (await request('GET', `/api/reports?section=${target.id}`, undefined, cookies.GV02)).data;
    assert.equal(report.rows[0].quaTrinh, 4.95);
    assert.deepEqual(report.summary, { passed: 0, failed: 0, pending: 1, average: null });
    const returnGraded = await request('POST', `/api/classes/${target.id}/transfer`,
      { enrollmentId: dest.roster[0].ghiDanhId, targetClassId: 1 }, cookies.daotao);
    assert.equal(returnGraded.status, 409);
    assert.match(returnGraded.data.error, /đã có điểm/);
  });

  await t.test('đăng xuất thu hồi phiên', async () => {
    assert.equal((await request('POST', '/api/logout', {}, cookies.GV99)).status, 200);
    assert.equal((await request('GET', '/api/me', undefined, cookies.GV99)).status, 401);
    assert.equal((await request('POST', '/api/login', { username: 'GV99', password: 'MatKhau99' })).status, 200);
  });
});

test('TV4: hai yêu cầu SQL đồng thời tranh chỗ cuối', async () => {
  const result = await pool.request().query(`
    INSERT dbo.LopHocPhan (Ma, SucChua, HocKyId, MonHocId, GiangVienId)
    OUTPUT inserted.Id VALUES (N'RACE', 1, 1, 1, 3)`);
  const id = result.recordset[0].Id;
  const enroll = sid => pool.request().input('sid', sid).input('id', id)
    .query('EXEC dbo.usp_GhiDanhSinhVien @sid, @id');
  const results = await Promise.allSettled([enroll(80), enroll(81)]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.match(results.find(r => r.status === 'rejected').reason.message, /hết chỗ/);
  const rows = await pool.request().input('id', id).query('SELECT Id FROM dbo.GhiDanh WHERE LopHocPhanId = @id');
  assert.equal(rows.recordset.length, 1);
});

test('TV4: hai lớp cùng môn và kỳ nhận cùng một sinh viên qua HTTP', async () => {
  const cookie = await login('daotao');
  const section = await request('POST', '/api/classes', {
    ma: 'CSDL-03', monHocId: 1, hocKyId: 1, giangVienId: 4, sucChua: 40,
  }, cookie);
  assert.equal(section.status, 201);
  const enroll = id => request('POST', `/api/classes/${id}/enroll`, { studentId: 82 }, cookie);
  const responses = await Promise.all([enroll(1), enroll(section.data.id)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [201, 409]);
  assert.match(responses.find(r => r.status === 409).data.error, /cùng học kỳ/);
  const rows = await pool.request().query(`SELECT GhiDanhId FROM dbo.vw_DanhSachLopHocPhan
    WHERE SinhVienId = 82 AND MonHocId = 1 AND HocKyId = 1`);
  assert.equal(rows.recordset.length, 1);
});

test('chạy lại setup giữ nguyên dữ liệu và quyền thực thi theo vai trò SQL', async () => {
  const before = await pool.request().query('SELECT COUNT(*) n FROM dbo.GhiDanh');
  const result = await prepare(dbName, { quiet: true });
  assert.equal(result.seeded, false);
  const after = await pool.request().query('SELECT COUNT(*) n FROM dbo.GhiDanh');
  assert.equal(after.recordset[0].n, before.recordset[0].n);
  for (const [name, expected] of [
    ['ud_admin', [1, 0, 0, 0, 0]], ['ud_daotao', [0, 1, 1, 0, 0]], ['ud_giangvien', [0, 1, 0, 1, 0]],
  ]) {
    const check = await pool.request().query(`
      EXECUTE AS USER = '${name}';
      SELECT COALESCE(HAS_PERMS_BY_NAME('dbo.TaiKhoan','OBJECT','INSERT'),0) AS taiKhoan,
             COALESCE(HAS_PERMS_BY_NAME('dbo.vw_DanhSachLopHocPhan','OBJECT','SELECT'),0) AS danhSach,
             COALESCE(HAS_PERMS_BY_NAME('dbo.usp_GhiDanhSinhVien','OBJECT','EXECUTE'),0) AS ghiDanh,
             COALESCE(HAS_PERMS_BY_NAME('dbo.KetQua','OBJECT','INSERT'),0) AS diem,
             COALESCE(HAS_PERMS_BY_NAME('dbo.GhiDanh','OBJECT','INSERT'),0) AS chenThang;
      REVERT;`);
    assert.deepEqual(Object.values(check.recordset[0]), expected, name);
  }
});
