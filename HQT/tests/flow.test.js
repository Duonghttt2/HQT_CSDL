'use strict';
const {test,before,after} = require('node:test');
const assert = require('node:assert/strict');
const {randomBytes} = require('node:crypto');
const sql = require('mssql/msnodesqlv8');
const {connectionString} = require('../db');
const {prepare} = require('../setup');
const {createApp} = require('../server');
const db = 'QLSV_BTL_Test_' + randomBytes(8).toString('hex');
const connect = name => new sql.ConnectionPool({connectionString:connectionString(name)}).connect();
let created, pool, server, staff, teacher, admin;

async function request(cookie, url, body, expected = 200) {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/${url}`, {
    method:body ? 'POST':'GET', headers:{Cookie:cookie || '', 'Content-Type':'application/json'},
    body:JSON.stringify(body),
  });
  const data = await res.json();
  if (expected) assert.equal(res.status,expected,`${url}: ${data.error || res.status}`);
  return {data,status:res.status,cookie:res.headers.get('set-cookie')?.split(';')[0]};
}
const login = async username => (await request('', 'login', {username,password:'Uni!6146ead666a'})).cookie;
const workspace = async (cookie=staff) => (await request(cookie,'workspace')).data;
before(async () => {
  ({created} = await prepare(db,{quiet:true}));
  assert.equal(created,true);
  pool = await connect(db);
  await new Promise(resolve => { server=createApp(pool).listen(0,'127.0.0.1',resolve); });
  staff=await login('daotao');
  teacher=await login('GV01');
  admin=await login('admin');
});
after(async () => {
  if (server) await new Promise(resolve=>server.close(resolve));
  await pool?.close();
  if (!created) return;
  const master=await connect('master');
  try { await master.request().batch(`ALTER DATABASE [${db}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${db}]`); }
  finally { await master.close(); }
});
test('14 bảng và quyền truy cập', async () => {
  const result=await pool.request().query('SELECT name FROM sys.tables WHERE is_ms_shipped=0');
  assert.deepEqual(result.recordset.map(x=>x.name).sort(),
    'Khoa Nganh GiangVien TaiKhoan SinhVien MonHoc HocKy GiangVienMonHoc LopHocPhan PhongHoc LichHoc GhiDanh DanhSachCho LichSuGhiDanh'.split(' ').sort());
  await request('', 'workspace',undefined,401);
  await request('', 'login',{username:'GV01',password:'wrong'},401);
  await request(admin,'accounts');
  await request(admin,'workspace',undefined,403);
  await request(staff,'accounts',undefined,403);
  await request(teacher,'enroll',{},403);
  await request(teacher,'classes',{},403);
  await request(teacher,'students',undefined,403);
  const w=await workspace(teacher);
  assert.ok(w.classes.length && w.classes.every(c=>c.MaGiangVien==='GV01'));
  assert.equal(w.history.length+w.waiting.length+w.students.length,0);
  assert.ok([...w.enrollments,...w.schedules].every(e=>w.classes.some(c=>same(c,e))));
  await request(staff,'classes',{},400);
  await request(staff,'enroll',{HanhDong:'xoa'},400);
});
function same(a,b) {
  return a.MaHocKy===b.MaHocKy && a.MaLopHocPhan===b.MaLopHocPhan;
}
test('SQL giới hạn danh sách theo phiên và chỉ tính xung đột khi có đúng ngày học',async()=>{
  const {queryFor}=require('../models/query');
  const read=queryFor(pool,{role:'giangvien',maGiangVien:'GV01'});
  const [rows]=await read('SELECT DISTINCT MaGiangVien FROM dbo.vw_DanhSachLopHocPhan');
  assert.deepEqual(rows,[{MaGiangVien:'GV01'}]);
  await assert.rejects(read('SELECT * FROM dbo.SinhVien'),{number:229});
  const {recordset}=await pool.request().query(`
    SELECT COUNT(*) n FROM dbo.fn_TrungLich(2,1,3,'20260901','20260906')`);
  assert.equal(recordset[0].n,0);
});
test('tạo tài khoản, khóa và thu hồi phiên',async()=>{
  await request(admin,'accounts',{username:'GVTEST',password:'Demo12345',role:'giangvien',
    maGiangVien:'GVTEST',hoTen:'Giảng viên thử',email:'test@example.org'},201);
  const {cookie}=await request('','login',{username:'GVTEST',password:'Demo12345'});
  await request(admin,'accounts/GVTEST/lock',{locked:true});
  await request(cookie,'me',undefined,401);
  await request(admin,'accounts/GVTEST/lock',{locked:false});
});
test('tạo lớp, kiểm tra trùng phòng và lịch giảng viên',async()=>{
  const w=await workspace();
  const c=w.classes.find(c=>c.MaLopHocPhan==='CSDL-01' && c.TrangThai==='dang_mo');
  const h=w.schedules.find(h=>same(h,c));
  const data={...c,...h,TaoMoi:true,MaLopHocPhan:'TEST-LICH',TuNgay:h.TuNgay.slice(0,10),DenNgay:h.DenNgay.slice(0,10)};
  await request(staff,'classes',data,409);
  let saved=false;
  for(let Thu=2;Thu<=8;Thu++){
    const result=await request(staff,'classes',{...data,Thu},0);
    if(result.status===200){saved=true;break;}
    assert.equal(result.status,409,result.data.error);
  }
  assert.ok(saved);
  const updated=await workspace();
  assert.equal(updated.classes.filter(x=>same(x,data)).length,1);
  assert.equal(updated.schedules.filter(x=>same(x,data)).length,1);
});
test('tranh chỗ cuối, danh sách chờ, chống trùng môn, chuyển lớp và lịch sử',async()=>{
  const w=await workspace();
  const dest=w.classes.find(c=>c.MaLopHocPhan==='CSDL-02' && c.TrangThai==='dang_mo');
  assert.equal(dest.SiSoToiDa-dest.SiSo,1);
  const ids=['SVTEST01','SVTEST02'];
  for(const maSinhVien of ids) await request(staff,'students',{maSinhVien,hoTen:'Sinh viên thử',
    email:maSinhVien+'@example.org',ngaySinh:'2005-01-01',maNganh:w.majors[0].MaNganh,dangHoc:true},201);
  const act=(MaSinhVien,HanhDong,MaLopHocPhan=dest.MaLopHocPhan,status=200)=>request(staff,'enroll',
    {MaHocKy:dest.MaHocKy,MaSinhVien,HanhDong,MaLopHocPhan,MaLopMoi:dest.MaLopHocPhan},status);
  const race=await Promise.all(ids.map(id=>act(id,'ghi_danh',undefined,0)));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409],JSON.stringify(race));
  const winner=ids[race.findIndex(r=>r.status===200)], other=ids.find(id=>id!==winner);
  await act(winner,'ghi_danh','CSDL-01',409);
  await act(other,'cho');
  assert.ok((await workspace()).waiting.some(e=>e.MaSinhVien===other));
  await act(other,'huy_cho');
  await act(other,'ghi_danh','CSDL-01');
  await act(other,'chuyen','CSDL-01',409);
  const before=await workspace();
  assert.ok(before.enrollments.some(e=>e.MaSinhVien===other && e.MaLopHocPhan==='CSDL-01'));
  assert.equal(before.classes.find(c=>same(c,dest)).SiSo,dest.SiSoToiDa);
  await act(winner,'go');
  await act(other,'chuyen','CSDL-01');
  await prepare(db,{quiet:true});
  const after=await workspace();
  assert.deepEqual(after.enrollments.filter(e=>e.MaSinhVien===other).map(e=>e.MaLopHocPhan),['CSDL-02']);
  assert.equal(after.history.filter(e=>e.MaSinhVien===other && e.MaLopCu==='CSDL-01' &&
    e.MaLopMoi==='CSDL-02' && e.MaTaiKhoan==='daotao').length,1);
});
