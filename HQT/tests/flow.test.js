'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const sql = require('mssql/msnodesqlv8');
const { config, connectionString } = require('../db');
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

async function checkKeys() {
  const { recordsets: [primary, foreign] } = await pool.request().query(`
    SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName
    FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
    JOIN sys.key_constraints c ON c.name = k.CONSTRAINT_NAME AND c.type = 'PK'
    WHERE TABLE_SCHEMA = 'dbo';
    SELECT OBJECT_NAME(parent_object_id) AS child, COL_NAME(parent_object_id, parent_column_id) AS fk,
           OBJECT_NAME(referenced_object_id) AS parent, COL_NAME(referenced_object_id, referenced_column_id) AS pk
    FROM sys.foreign_key_columns ORDER BY constraint_object_id, constraint_column_id;`);
  const expected = {
    Khoa: ['MaKhoa'], Nganh: ['MaNganh'], GiangVien: ['MaGiangVien'], TaiKhoan: ['MaTaiKhoan'],
    MonHoc: ['MaMonHoc'], SinhVien: ['MaSinhVien'], HocKy: ['MaHocKy'],
    LopHocPhan: ['MaHocKy', 'MaLopHocPhan'],
    GhiDanh: ['MaSinhVien', 'MaHocKy', 'MaLopHocPhan'],
    KetQuaHocTap: ['MaSinhVien', 'MaHocKy', 'MaLopHocPhan'],
    LichSuSuaDiem: ['MaSinhVien', 'MaHocKy', 'MaLopHocPhan', 'ThoiDiemSua'],
  };
  assert.equal(primary.length, Object.values(expected).flat().length);
  for (const [table, cols] of Object.entries(expected)) {
    assert.deepEqual(primary.filter(r => r.tableName === table).map(r => r.columnName).sort(), [...cols].sort(), table);
  }
  for (const row of foreign) assert.equal(row.fk, row.pk);
  const pairs = new Set(foreign.map(r => `${r.child}:${r.parent}`));
  assert.equal(pairs.size, 13);
  for (const pair of pairs) {
    const [child, parent] = pair.split(':');
    assert.deepEqual(foreign.filter(r => r.child === child && r.parent === parent).map(r => r.fk), expected[parent]);
  }
  const legacy = await pool.request().query(`SELECT name FROM sys.columns
    WHERE OBJECT_NAME(object_id) IN ('${Object.keys(expected).join("','")}')
      AND (name LIKE '%Id' OR is_identity = 1)`);
  assert.deepEqual(legacy.recordset, []);
}

test('tên khóa chính và khóa ngoại khớp ở cả 13 quan hệ', checkKeys);

test('lỗi biên dịch view hoàn tác cả các thay đổi SQL trước đó', async () => {
  await pool.request().batch(`
    EXEC sys.sp_rename N'dbo.SinhVien.HoTen', N'TenTam', N'COLUMN';
    DROP FUNCTION dbo.fn_XepLoaiKetQua;`);
  try {
    await assert.rejects(prepare(dbName, { quiet: true }), /HoTen/);
    const { recordset } = await pool.request().query("SELECT OBJECT_ID('dbo.fn_XepLoaiKetQua') AS fn");
    assert.equal(recordset[0].fn, null);
  } finally {
    await pool.request().query("EXEC sys.sp_rename N'dbo.SinhVien.TenTam', N'HoTen', N'COLUMN'");
    assert.equal((await prepare(dbName, { quiet: true })).seeded, false);
  }
  await checkKeys();
});

test('demo.sql: đối chiếu đối tượng, khóa ngoại và số liệu trước khi diễn tập', async () => {
  const demo = fs.readFileSync(path.join(__dirname, '../database/01_BaoCao/PhanChung/demo.sql'), 'utf8');
  const { recordsets } = await pool.request().query(demo);
  assert.equal(recordsets.length, 10);
  assert.equal(recordsets[0].length, 8);
  assert.equal(recordsets[1].length, 13);
  assert.deepEqual(recordsets.at(-1)[0], {
    SinhVienDaGhiDanh: 114, LuotGhiDanh: 159, CoBanGhiDiem: 125,
    DuDiem: 125, ChuaDuDiem: 34, Dat: 105, ChuaDat: 20,
  });
});

test('mã có số 0 ở đầu và khóa ghép tách lớp trùng mã giữa hai kỳ', async () => {
  const tx = pool.transaction();
  await tx.begin();
  try {
    const { recordset } = await tx.request().query(`
      INSERT dbo.HocKy (MaHocKy, NamBatDau, SoHocKy) VALUES ('2025-HK1', 2025, 1);
      INSERT dbo.LopHocPhan (MaHocKy, MaLopHocPhan, MaMonHoc, MaGiangVien, SiSoToiDa)
        VALUES ('2025-HK1','CSDL-01','CSDL','GV02',40);
      EXEC dbo.usp_GhiDanhSinhVien 'SV240005','2025-HK1','CSDL-01';
      INSERT dbo.KetQuaHocTap (MaSinhVien, MaHocKy, MaLopHocPhan, DiemThi)
        VALUES ('SV240005','2025-HK1','CSDL-01',2);
      UPDATE dbo.KetQuaHocTap SET DiemThi=3 WHERE MaHocKy='2025-HK1';
      UPDATE dbo.SinhVien SET MaSinhVien='0005' WHERE MaSinhVien='SV240005';
      UPDATE dbo.LopHocPhan SET MaLopHocPhan='A' WHERE MaHocKy='2025-HK1';
      SELECT v.MaHocKy, v.DiemThi, a.DiemThiCu FROM dbo.vw_DanhSachLopHocPhan v
      LEFT JOIN dbo.vw_LichSuSuaDiem a ON a.MaHocKy=v.MaHocKy AND a.MaLopHocPhan=v.MaLopHocPhan
        AND a.MaSinhVien=v.MaSinhVien WHERE v.MaSinhVien='0005' ORDER BY v.MaHocKy`);
    assert.deepEqual(recordset.map(r => Object.values(r)), [['2025-HK1', 3, 2], ['2026-HK1', 7, null]]);
  } finally {
    await tx.rollback();
  }
});

test('TV5 + TV2: điểm SQL và danh sách lớp giữ cả người chưa có điểm', async () => {
  const { recordset } = await pool.request().query(`
    SELECT dbo.fn_TinhTongKet(qt, thi) AS score,
           dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(qt, thi)) AS label
    FROM (VALUES (1,8,7), (2,0,10), (3,10,0), (4,4.9,5), (5,5,5), (6,4.5,5),
                 (7,9,7), (8,NULL,7), (9,8,NULL), (10,NULL,NULL), (11,4.95,4.95), (12,0,0)) d(n,qt,thi)
    ORDER BY n`);
  assert.deepEqual(recordset.map(r => r.score), [7.4, 6, 4, 5, 5, 4.8, 7.8, null, null, null, 5, 0]);
  assert.deepEqual(recordset.map(r => r.label), ['dat', 'dat', 'chuaDat', 'dat', 'dat', 'chuaDat', 'dat', 'chuaDu', 'chuaDu', 'chuaDu', 'dat', 'chuaDat']);
  const rows = (await pool.request().query(`
    SELECT MaSinhVien, Nganh, TongKet FROM dbo.vw_DanhSachLopHocPhan
    WHERE MaLopHocPhan = N'CSDL-01' ORDER BY MaSinhVien`)).recordset;
  assert.equal(rows.length, 34);
  assert.equal(rows[0].Nganh, 'Công nghệ thông tin');
  assert.equal(rows[0].TongKet, null);
  assert.equal(rows[4].TongKet, 7.4);
});

test('TV2: View tự giới hạn lớp theo giảng viên, thiếu mã giảng viên thì không trả dữ liệu', async () => {
  const check = await pool.request().query(`
    EXEC sys.sp_set_session_context N'MaGiangVien', N'GV01';
    EXECUTE AS USER = 'ud_giangvien';
    SELECT DISTINCT MaLopHocPhan FROM dbo.vw_DanhSachLopHocPhan ORDER BY MaLopHocPhan;
    EXEC sys.sp_set_session_context N'MaGiangVien', NULL;
    SELECT COUNT(*) AS n FROM dbo.vw_DanhSachLopHocPhan;
    REVERT;`);
  assert.deepEqual(check.recordsets[0].map(row => row.MaLopHocPhan), ['CSDL-01', 'KTVM-01']);
  assert.equal(check.recordsets[1][0].n, 0);
});

test('TV3: một lớp sai sức chứa phải hủy cả câu UPDATE nhiều dòng', async () => {
  await assert.rejects(pool.request().query(`
    UPDATE dbo.LopHocPhan SET SiSoToiDa = CASE MaLopHocPhan WHEN 'CSDL-01' THEN 33 ELSE 48 END WHERE MaLopHocPhan IN (N'CSDL-01',N'CNW-01')`),
  /sĩ số/);
  const rows = await pool.request().query(`SELECT SiSoToiDa FROM dbo.LopHocPhan WHERE MaLopHocPhan IN (N'CSDL-01',N'CNW-01')`);
  assert.deepEqual(rows.recordset.map(r => r.SiSoToiDa), [40, 40]);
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
    assert.deepEqual(health.data, { ok: true, app: 'UniDesk', server: config.dbServer, database: dbName });
    const bad = await request('POST', '/api/login', { username: 'daotao', password: 'sai-mat-khau' });
    assert.equal(bad.status, 401);
    assert.equal(bad.sid, null);

    for (const name of ['admin', 'daotao', 'GV01', 'GV02']) cookies[name] = await login(name);

    const me = await request('GET', '/api/me', undefined, cookies.daotao);
    assert.equal(me.status, 200);
    assert.equal(me.data.user.username, 'daotao');
    assert.equal(me.data.user.role, 'daotao');

    const studentList = await request('GET', '/api/students', undefined, cookies.daotao);
    ids.majors = studentList.data.majors;
    assert.equal(studentList.data.rows.length, 114);
    const overview = (await request('GET', '/api/dashboard', undefined, cookies.GV01)).data;
    assert.deepEqual(overview.majors.map(row => row.count), [34, 16, 6]);
    assert.equal(overview.stats.graded, 44);
  });

  await t.test('kiểm soát truy cập theo vai trò phía máy chủ', async () => {
    assert.equal((await request('GET', '/api/students')).status, 401);
    assert.equal((await request('GET', '/api/students', undefined, cookies.GV01)).status, 403);
    assert.equal((await request('POST', '/api/students', { ...student, maNganh: ids.majors[0].id }, cookies.GV01)).status, 403);
    assert.equal((await request('GET', '/api/students', undefined, cookies.admin)).status, 403);
    assert.equal((await request('GET', '/api/accounts', undefined, cookies.daotao)).status, 403);
    assert.equal((await request('GET', '/api/accounts', undefined, cookies.admin)).status, 200);
    assert.equal((await request('POST', '/api/students', { ...student, maNganh: ids.majors[0].id }, cookies.daotao, { Origin: 'http://evil.example' })).status, 403);
    assert.equal((await request('GET', '/api/my-students', undefined, cookies.daotao)).status, 403);
  });

  await t.test('hồ sơ sinh viên: thêm, chuẩn hóa mã, chặn trùng và dữ liệu sai', async () => {
    const created = await request('POST', '/api/students', { ...student, maNganh: ids.majors[0].id }, cookies.daotao);
    assert.equal(created.status, 201);
    ids.svtest = created.data.id;

    const found = await request('GET', '/api/students?q=svtest', undefined, cookies.daotao);
    assert.equal(found.data.rows.length, 1);
    assert.equal(found.data.rows[0].maSinhVien, 'SVTEST');
    assert.equal(found.data.rows[0].dangHoc, true);

    const dup = await request('POST', '/api/students', { ...student, maNganh: ids.majors[0].id }, cookies.daotao);
    assert.equal(dup.status, 409);

    const spaceCode = await request('POST', '/api/students', { ...student, maSinhVien: 'SV TEST', maNganh: ids.majors[0].id }, cookies.daotao);
    assert.equal(spaceCode.status, 400);

    const futureBirth = await request('POST', '/api/students', { ...student, maSinhVien: 'SVTEST2', ngaySinh: '2099-01-01', maNganh: ids.majors[0].id }, cookies.daotao);
    assert.equal(futureBirth.status, 400);

    const badMajor = await request('POST', '/api/students', { ...student, maSinhVien: 'SVTEST2', maNganh: 'KHONGCO' }, cookies.daotao);
    assert.equal(badMajor.status, 400);

    const created2 = await request('POST', '/api/students', { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', maNganh: ids.majors[0].id }, cookies.daotao);
    assert.equal(created2.status, 201);
    ids.svtest2 = created2.data.id;

    const updated = await request('PUT', '/api/students/' + ids.svtest2, { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', maNganh: ids.majors[1].id }, cookies.daotao);
    assert.equal(updated.status, 200);
    const afterUpdate = await request('GET', '/api/students/' + ids.svtest2, undefined, cookies.daotao);
    assert.equal(afterUpdate.data.student.maNganh, ids.majors[1].id);
    const filtered = await request('GET', '/api/students?major=' + ids.majors[1].id, undefined, cookies.daotao);
    assert.ok(filtered.data.rows.some(r => r.id === ids.svtest2));
    assert.ok(filtered.data.rows.every(r => r.maNganh === ids.majors[1].id));
  });

  await t.test('ghi danh: chỉ sinh viên đang học, không trùng môn trong kỳ, tôn trọng sức chứa', async () => {
    const before = await request('GET', '/api/classes/2026-HK1~CSDL-01', undefined, cookies.daotao);
    assert.equal(before.data.canManage, true);
    assert.equal(before.data.canGrade, false);
    assert.ok(before.data.availableStudents.some(sv => sv.id === ids.svtest));

    const enrolled = await request('POST', '/api/classes/2026-HK1~CSDL-01/enroll', { maSinhVien: ids.svtest }, cookies.daotao);
    assert.equal(enrolled.status, 201);
    const again = await request('POST', '/api/classes/2026-HK1~CSDL-01/enroll', { maSinhVien: ids.svtest }, cookies.daotao);
    assert.equal(again.status, 409);
    assert.match(again.data.error, /cùng học kỳ/);

    const afterEnroll = await request('GET', '/api/classes/2026-HK1~CSDL-01', undefined, cookies.daotao);
    const row = afterEnroll.data.roster.find(r => r.maSinhVien === ids.svtest);
    assert.ok(row, 'sinh viên phải có trong danh sách lớp');
    assert.equal(row.quaTrinh, null);
    assert.equal(row.tongKet, null);
    ids.enrollment = row.maSinhVien;

    const section = { ma: 'test-01', maMonHoc: 'CNW', maHocKy: '2026-HK1', maGiangVien: 'GV03', sucChua: 1 };
    for (const maGiangVien of ['GV05', 'GV06']) {
      assert.equal((await request('POST', '/api/classes', { ...section, maGiangVien }, cookies.daotao)).status, 400);
    }
    const newClass = await request('POST', '/api/classes', section, cookies.daotao);
    assert.equal(newClass.status, 201);
    ids.testClass = newClass.data.id;
    const dupClass = await request('POST', '/api/classes', { ...section, ma: 'TEST-01' }, cookies.daotao);
    assert.equal(dupClass.status, 409);

    assert.equal((await request('POST', `/api/classes/${ids.testClass}/enroll`, { maSinhVien: ids.svtest }, cookies.daotao)).status, 201);
    const full = await request('POST', `/api/classes/${ids.testClass}/enroll`, { maSinhVien: ids.svtest2 }, cookies.daotao);
    assert.equal(full.status, 409);
    assert.match(full.data.error, /hết chỗ/);

    const shrink = await request('PUT', '/api/classes/' + ids.testClass, section, cookies.daotao);
    assert.equal(shrink.status, 200);
    const badUpdate = await request('PUT', '/api/classes/' + ids.testClass, { ...section, maMonHoc: 'TCC', sucChua: 5 }, cookies.daotao);
    assert.equal(badUpdate.status, 409);
    const grow = await request('PUT', '/api/classes/' + ids.testClass, { ...section, sucChua: 5 }, cookies.daotao);
    assert.equal(grow.status, 200);
    assert.equal((await request('POST', `/api/classes/${ids.testClass}/enroll`, { maSinhVien: ids.svtest2 }, cookies.daotao)).status, 201);
    const tooSmall = await request('PUT', '/api/classes/' + ids.testClass, section, cookies.daotao);
    assert.equal(tooSmall.status, 409);
    assert.match(tooSmall.data.error, /sĩ số hiện tại \(2\)/);

    const detail = await request('GET', '/api/classes/' + ids.testClass, undefined, cookies.daotao);
    const row2 = detail.data.roster.find(r => r.maSinhVien === ids.svtest2);
    assert.equal((await request('DELETE', `/api/classes/${ids.testClass}/enroll/${row2.maSinhVien}`, undefined, cookies.daotao)).status, 200);
    assert.equal((await request('DELETE', `/api/classes/${ids.testClass}/enroll/${row2.maSinhVien}`, undefined, cookies.daotao)).status, 404);
    assert.equal((await request('POST', `/api/classes/${ids.testClass}/enroll`, { maSinhVien: ids.svtest2 }, cookies.daotao)).status, 201);

    const inactive = await request('PUT', '/api/students/' + ids.svtest2, { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', maNganh: ids.majors[1].id, dangHoc: false }, cookies.daotao);
    assert.equal(inactive.status, 200);
    const inactiveEnroll = await request('POST', '/api/classes/2026-HK1~CNW-01/enroll', { maSinhVien: ids.svtest2 }, cookies.daotao);
    assert.equal(inactiveEnroll.status, 409);
    assert.match(inactiveEnroll.data.error, /đang học/);
    assert.equal((await request('POST', '/api/classes/2026-HK1~CNW-01/enroll', { maSinhVien: 'KHONGCO' }, cookies.daotao)).status, 409);
    await request('PUT', '/api/students/' + ids.svtest2, { ...student, maSinhVien: 'SVTEST2', hoTen: 'Sinh Viên Hai', email: 'svtest2@example.edu', maNganh: ids.majors[1].id, dangHoc: true }, cookies.daotao);
  });

  await t.test('nhập điểm: đúng phân công, công thức tổng kết, cấm xóa điểm về trống', async () => {
    const gv01Classes = await request('GET', '/api/classes', undefined, cookies.GV01);
    assert.equal(gv01Classes.data.rows.length, 2);
    assert.ok(gv01Classes.data.rows.every(c => c.giangVien === 'Nguyễn Minh Tuấn'));

    assert.equal((await request('GET', '/api/classes/2026-HK1~CNW-01', undefined, cookies.GV01)).status, 403);
    assert.equal((await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '8', thi: '7' }, cookies.GV02)).status, 403);
    assert.equal((await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '8', thi: '7' }, cookies.daotao)).status, 403);
    assert.equal((await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: 'SV240080', quaTrinh: '8', thi: '7' }, cookies.GV01)).status, 404);

    const saved = await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '8', thi: '7' }, cookies.GV01);
    assert.equal(saved.status, 200);
    assert.equal(saved.data.tongKet, 7.4);
    assert.equal(saved.data.ketQua, 'dat');

    const clearOne = await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '', thi: '7' }, cookies.GV01);
    assert.equal(clearOne.status, 409);
    assert.match(clearOne.data.error, /xóa điểm quá trình/);
    const clearAll = await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '', thi: '' }, cookies.GV01);
    assert.equal(clearAll.status, 400);
    assert.equal((await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '10.5', thi: '7' }, cookies.GV01)).status, 400);
    assert.equal((await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '9', thi: 'abc' }, cookies.GV01)).status, 400);

    const edited = await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', { maSinhVien: ids.enrollment, quaTrinh: '9', thi: '7' }, cookies.GV01);
    assert.equal(edited.status, 200);
    assert.equal(edited.data.tongKet, 7.8);

    const removeGraded = await request('DELETE', `/api/classes/2026-HK1~CSDL-01/enroll/${ids.enrollment}`, undefined, cookies.daotao);
    assert.equal(removeGraded.status, 409);
    assert.match(removeGraded.data.error, /đã có điểm/);

    const detail = await request('GET', '/api/classes/2026-HK1~CSDL-01', undefined, cookies.GV01);
    assert.equal(detail.data.canGrade, true);
    assert.equal(detail.data.canManage, false);
    assert.equal(detail.data.availableStudents.length, 0);
    const row = detail.data.roster.find(r => r.maSinhVien === ids.svtest);
    assert.equal(row.tongKet, 7.8);
    assert.equal(row.ketQua, 'dat');
  });

  await t.test('báo cáo, tổng quan và sinh viên của tôi theo phân công', async () => {
    const report = await request('GET', `/api/reports?section=2026-HK1~CSDL-01&student=${ids.svtest}`, undefined, cookies.daotao);
    assert.equal(report.status, 200);
    assert.equal(report.data.rows.length, 1);
    assert.equal(report.data.rows[0].tongKet, 7.8);
    assert.equal(report.data.rows[0].nganh, 'Công nghệ thông tin');
    assert.equal(report.data.rows[0].lopHocPhan, 'CSDL-01');
    assert.equal(report.data.rows[0].monHoc, 'Cơ sở dữ liệu');
    assert.equal(report.data.summary.passed, 1);
    assert.equal(report.data.summary.average, 7.8);
    assert.equal((await request('GET', `/api/reports?section=2026-HK1~CSDL-01&student=${ids.svtest}`, undefined, cookies.GV01)).status, 200);
    assert.equal((await request('GET', '/api/reports?section=2026-HK1~CSDL-01', undefined, cookies.GV02)).status, 403);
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

    assert.equal((await request('GET', '/api/my-students?section=2026-HK1~CNW-01', undefined, cookies.GV01)).status, 403);
    const mine = await request('GET', '/api/my-students?section=2026-HK1~CSDL-01&q=SVTEST', undefined, cookies.GV01);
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
    const source = (await request('GET', '/api/classes/2026-HK1~CSDL-01', undefined, cookies.daotao)).data;
    const target = source.transferClasses.find(c => c.ma === 'CSDL-02');
    assert.ok(target);
    const move = (maSinhVien, lopMoi, user = 'daotao') =>
      request('POST', '/api/classes/2026-HK1~CSDL-01/transfer', { maSinhVien, lopMoi }, cookies[user]);
    assert.equal((await move('SV240001', target.id, 'GV01')).status, 403);
    assert.equal((await move('SV240001', '2026-HK1~CSDL-01')).status, 409);
    assert.equal((await move('SV240001', '2026-HK1~CNW-01')).status, 409);
    assert.equal((await move('SV240080', target.id)).status, 404);
    assert.equal((await move(ids.enrollment, target.id)).status, 409);
    assert.equal((await move('SV240001', target.id)).status, 200);
    const rejected = await move('SV240006', target.id);
    assert.equal(rejected.status, 409);
    assert.match(rejected.data.error, /hết chỗ/);
    const after = (await request('GET', '/api/classes/2026-HK1~CSDL-01', undefined, cookies.daotao)).data;
    assert.equal(after.class.siSo, source.class.siSo - 1);
    assert.ok(after.roster.some(r => r.maSinhVien === 'SV240006'));
    assert.ok(!after.roster.some(r => r.maSinhVien === 'SV240001'));
    const dest = (await request('GET', `/api/classes/${target.id}`, undefined, cookies.GV02)).data;
    assert.deepEqual(dest.roster.map(r => r.maSinhVien), ['SV240001']);
    const partial = await request('PUT', `/api/classes/${target.id}/grade`,
      { maSinhVien: dest.roster[0].maSinhVien, quaTrinh: '4,95', thi: '' }, cookies.GV02);
    assert.equal(partial.status, 200);
    assert.equal(partial.data.tongKet, null);
    const report = (await request('GET', `/api/reports?section=${target.id}`, undefined, cookies.GV02)).data;
    assert.equal(report.rows[0].quaTrinh, 4.95);
    assert.deepEqual(report.summary, { passed: 0, failed: 0, pending: 1, average: null });
    const returnGraded = await request('POST', `/api/classes/${target.id}/transfer`,
      { maSinhVien: dest.roster[0].maSinhVien, lopMoi: '2026-HK1~CSDL-01' }, cookies.daotao);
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
    INSERT dbo.LopHocPhan (MaLopHocPhan, SiSoToiDa, MaHocKy, MaMonHoc, MaGiangVien)
    OUTPUT inserted.MaLopHocPhan VALUES (N'RACE', 1, '2026-HK1', 'CSDL', 'GV01')`);
  const id = result.recordset[0].MaLopHocPhan;
  const enroll = sid => pool.request().input('sid', sid).input('id', id)
    .query("EXEC dbo.usp_GhiDanhSinhVien @sid, '2026-HK1', @id");
  const results = await Promise.allSettled([enroll('SV240080'), enroll('SV240081')]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.match(results.find(r => r.status === 'rejected').reason.message, /hết chỗ/);
  const rows = await pool.request().input('id', id).query('SELECT MaSinhVien FROM dbo.GhiDanh WHERE MaLopHocPhan = @id');
  assert.equal(rows.recordset.length, 1);
});

test('TV4: hai lớp cùng môn và kỳ nhận cùng một sinh viên qua HTTP', async () => {
  const cookie = await login('daotao');
  const section = await request('POST', '/api/classes', {
    ma: 'CSDL-03', maMonHoc: 'CSDL', maHocKy: '2026-HK1', maGiangVien: 'GV02', sucChua: 40,
  }, cookie);
  assert.equal(section.status, 201);
  const enroll = id => request('POST', `/api/classes/${id}/enroll`, { maSinhVien: 'SV240082' }, cookie);
  const responses = await Promise.all([enroll('2026-HK1~CSDL-01'), enroll(section.data.id)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [201, 409]);
  assert.match(responses.find(r => r.status === 409).data.error, /cùng học kỳ/);
  const rows = await pool.request().query(`SELECT MaSinhVien FROM dbo.vw_DanhSachLopHocPhan
    WHERE MaSinhVien = 'SV240082' AND MaMonHoc = 'CSDL' AND MaHocKy = '2026-HK1'`);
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
             COALESCE(HAS_PERMS_BY_NAME('dbo.KetQuaHocTap','OBJECT','INSERT'),0) AS diem,
             COALESCE(HAS_PERMS_BY_NAME('dbo.GhiDanh','OBJECT','INSERT'),0) AS chenThang;
      REVERT;`);
    assert.deepEqual(Object.values(check.recordset[0]), expected, name);
  }
});

test('chỉ tài khoản nội bộ, danh mục đào tạo và khoa giảng viên đúng quyền', async () => {
  const admin = await login('admin'), staff = await login('daotao'), gv = await login('GV01');
  const account = { username: 'SV240001', password: 'MatKhau123', role: 'sinhvien',
    maGiangVien: 'GV88', hoTen: 'Kiểm thử', email: 'test@example.edu' };
  assert.equal((await request('POST', '/api/accounts', account, admin)).status, 400);
  assert.equal((await request('POST', '/api/login', account)).status, 401);
  await assert.rejects(pool.request().query("UPDATE dbo.TaiKhoan SET VaiTro=N'sinhvien' WHERE MaTaiKhoan='admin'"), /CK_TaiKhoan_VaiTro/);
  assert.equal((await request('GET', '/api/catalog', undefined, gv)).status, 403);
  assert.equal((await request('GET', '/api/catalog', undefined, admin)).status, 403);
  const catalog = (await request('GET', '/api/catalog', undefined, staff)).data;
  assert.equal(catalog.courses.length, 6);
  assert.equal(new Set(catalog.courses.map(c => c.ma)).size, 6);
  assert.equal(catalog.majors.length, 5);
  assert.equal(catalog.terms[0].ngayBatDau, '2026-09-01');
  assert.equal((await request('GET', '/api/classes/options', undefined, staff)).data.teachers.length, 5);
  const faculty = { maKhoa: 'K2' };
  assert.equal((await request('PUT', '/api/accounts/GV01/faculty', faculty, staff)).status, 403);
  assert.equal((await request('PUT', '/api/accounts/GV01/faculty', faculty, admin)).status, 200);
  assert.equal((await request('GET', '/api/accounts', undefined, admin)).data.rows.find(r => r.id === 'GV01').maKhoa, 'K2');
});

test('lịch sử sửa điểm lưu đúng người, phân công, điểm cũ/mới và bỏ qua lưu trùng', async () => {
  const teacher = await login('GV01'), other = await login('GV02'), staff = await login('daotao');
  const url = '/api/classes/2026-HK1~CSDL-01/history';
  const getHistory = cookie => request('GET', url, undefined, cookie);
  assert.equal((await getHistory(other)).status, 403);
  const initial = (await getHistory(staff)).data.rows;
  const changed = initial.find(r => r.maSinhVien === 'SVTEST');
  assert.deepEqual([changed.maGiangVien, changed.quaTrinhCu, changed.quaTrinhMoi, changed.thiMoi], ['GV01', 8, 9, 7]);
  const score = { maSinhVien: 'SV240005', quaTrinh: '0', thi: '7' };
  for (let i = 0; i < 2; i++) {
    assert.equal((await request('PUT', '/api/classes/2026-HK1~CSDL-01/grade', score, teacher)).status, 200);
  }
  const history = (await getHistory(teacher)).data.rows;
  assert.equal(history.length, initial.length + 1);
  assert.equal(history[0].quaTrinhMoi, 0);
  assert.equal(history[0].quaTrinhCu, 8);
  assert.ok(Number.isFinite(Date.parse(history[0].thoiDiemSua)));
  const result = await pool.request().query(`
    UPDATE dbo.KetQuaHocTap SET DiemQuaTrinh = 9.25 WHERE MaSinhVien IN ('SV240002','SV240003');
    SELECT COUNT(*) AS n FROM dbo.LichSuSuaDiem a JOIN dbo.KetQuaHocTap k ON a.MaSinhVien = k.MaSinhVien AND a.MaHocKy=k.MaHocKy AND a.MaLopHocPhan=k.MaLopHocPhan
    WHERE a.MaSinhVien IN ('SV240002','SV240003') AND a.MaTaiKhoan IS NULL AND a.ThoiDiemSua = k.NgayCapNhat;`);
  assert.equal(result.recordset[0].n, 2);
});

test('trạng thái học tập, mã lớp theo kỳ, khóa ghi danh và hạn nhập điểm', async () => {
  const staff = await login('daotao'), gv = await login('GV01');
  const student = (await request('GET', '/api/students/SV240084', undefined, staff)).data.student;
  const term = await pool.request().query(`
    INSERT dbo.HocKy (MaHocKy, NamBatDau, SoHocKy, NgayBatDau, NgayKetThuc, HanNhapDiem)
    OUTPUT inserted.MaHocKy VALUES ('2020-HK1', 2020, 1, '20200901', '20210115', '20210131');`);
  const section = { ma: 'CSDL-01', maMonHoc: 'CSDL', maGiangVien: 'GV01', maHocKy: term.recordset[0].MaHocKy, sucChua: 10 };
  const created = await request('POST', '/api/classes', section, staff);
  assert.equal(created.status, 201);
  const path = '/api/classes/' + created.data.id;
  const setStatus = status => request('PUT', path, { ...section, trangThai: status }, staff);
  const enroll = () => request('POST', path + '/enroll', { maSinhVien: 'SV240084' }, staff);
  for (const trangThaiHocTap of ['bao_luu','thoi_hoc','tot_nghiep','dang_hoc']) {
    assert.equal((await request('PUT', '/api/students/SV240084', { ...student, trangThaiHocTap }, staff)).status, 200);
    assert.equal((await enroll()).status, trangThaiHocTap === 'dang_hoc' ? 201 : 409);
  }
  assert.equal((await setStatus('da_huy')).status, 409);
  assert.equal((await setStatus('da_khoa')).status, 200);
  assert.equal((await request('POST', path + '/enroll', { maSinhVien: 'SV240085' }, staff)).status, 409);
  const detail = (await request('GET', path, undefined, gv)).data;
  assert.equal(detail.canGrade, false);
  const maSinhVien = detail.roster[0].maSinhVien;
  assert.equal((await request('DELETE', path + '/enroll/' + maSinhVien, undefined, staff)).status, 409);
  const grade = () => request('PUT', path + '/grade', { maSinhVien, quaTrinh: 7 }, gv);
  assert.equal((await grade()).status, 409);
  await pool.request().query('UPDATE dbo.HocKy SET HanNhapDiem = NULL WHERE NamBatDau = 2020');
  assert.equal((await grade()).status, 200);
  assert.equal((await setStatus('ket_thuc')).status, 200);
  assert.equal((await grade()).status, 409);
  assert.equal((await setStatus('khac')).status, 400);
  await assert.rejects(pool.request().query("UPDATE dbo.HocKy SET NgayKetThuc='20100101' WHERE NamBatDau=2020"), /CK_HocKy_ThoiGian/);
});

test('đổi mã lớp qua web giữ điểm và chỉ đổi liên kết trong kỳ đã chọn', async () => {
  const staff = await login('daotao');
  await pool.request().query(`
    INSERT dbo.HocKy (MaHocKy, NamBatDau, SoHocKy) VALUES ('2024-HK1', 2024, 1);
    INSERT dbo.LopHocPhan (MaHocKy, MaLopHocPhan, MaMonHoc, MaGiangVien, SiSoToiDa)
      VALUES ('2024-HK1', 'CSDL-01', 'CSDL', 'GV01', 10);
    EXEC dbo.usp_GhiDanhSinhVien 'SV240005', '2024-HK1', 'CSDL-01';
    INSERT dbo.KetQuaHocTap (MaSinhVien, MaHocKy, MaLopHocPhan, DiemThi)
      VALUES ('SV240005', '2024-HK1', 'CSDL-01', 8);`);
  const path = '/api/classes/2024-HK1~CSDL-01';
  const original = (await request('GET', path, undefined, staff)).data;
  const updated = await request('PUT', path, { ...original.class, ma: '001' }, staff);
  assert.equal(updated.status, 200);
  assert.equal(updated.data.id, '2024-HK1~001');
  assert.deepEqual((await request('GET', '/api/classes/' + updated.data.id, undefined, staff)).data.roster, original.roster);
  assert.equal((await request('GET', path, undefined, staff)).status, 404);
  assert.equal((await request('GET', '/api/classes/2026-HK1~CSDL-01', undefined, staff)).status, 200);
});
