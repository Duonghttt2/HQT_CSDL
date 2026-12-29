const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../db');
test('scrypt: muối riêng và từ chối mật khẩu sai', () => {
  const hash = hashPassword('MatKhau123');
  assert.notEqual(hashPassword('MatKhau123'), hash);
  assert.equal(verifyPassword('MatKhau123', hash), true);
  assert.equal(verifyPassword('MatKhau124', hash), false);
  for (const bad of ['', null, undefined, 'scrypt$abc$def', 'plaintext']) {
    assert.equal(verifyPassword('MatKhau123', bad), false);
  }
});
test('kiểm tra dữ liệu lớp trước khi ghi SQL', () => {
  const { classInput } = require('../controllers/classes');
  const valid = { MaHocKy:'2026-HK1', MaLopHocPhan:'CSDL-01', MaMonHoc:'CSDL',
    MaGiangVien:'GV01', MaPhong:'A101', SiSoToiThieu:1, SiSoToiDa:30, TrangThai:'dang_mo',
    Thu:2, TietBatDau:1, TietKetThuc:3, TuNgay:'2026-01-01', DenNgay:'2026-05-01', TaoMoi:true };
  assert.equal(classInput(valid).Thu, 2);
  for (const change of [{Thu:9},{TuNgay:'2026-02-30'},{DenNgay:'2025-12-30'},
    {TietBatDau:4},{SiSoToiDa:0},{TaoMoi:'false'},{MaPhong:"x'"},{TrangThai:'la'}]) {
    assert.throws(() => classInput({...valid,...change}), {status:400});
  }
});
