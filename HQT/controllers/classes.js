'use strict';
const { bad, positiveInt, code, staff, academic } = require('./common');
const classes = require('../models/classes');

function date(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value) {
    throw bad('Ngày học không hợp lệ.');
  }
  return value;
}

function section(b) {
  return { MaHocKy: code(b.MaHocKy, 'Mã học kỳ'), MaLopHocPhan: code(b.MaLopHocPhan, 'Mã lớp') };
}

function classInput(b) {
  const data = {
    ...section(b), MaMonHoc: code(b.MaMonHoc, 'Mã môn'), MaGiangVien: code(b.MaGiangVien, 'Mã giảng viên'),
    MaPhong: code(b.MaPhong, 'Mã phòng'), TuNgay: date(b.TuNgay), DenNgay: date(b.DenNgay),
    TrangThai: b.TrangThai, TaoMoi: b.TaoMoi,
  };
  for (const field of ['SiSoToiThieu','SiSoToiDa','Thu','TietBatDau','TietKetThuc']) {
    data[field] = positiveInt(b[field], 'Thứ, tiết và sĩ số phải là số nguyên dương.');
  }
  if (typeof b.TaoMoi !== 'boolean' || !['dang_mo','da_khoa','ket_thuc','da_huy'].includes(b.TrangThai))
    throw bad('Thao tác hoặc trạng thái lớp không hợp lệ.');
  if (data.SiSoToiThieu > data.SiSoToiDa) throw bad('Sĩ số tối thiểu vượt quá sĩ số tối đa.');
  if (data.Thu < 2 || data.Thu > 8 || data.TietBatDau > data.TietKetThuc ||
      data.TietKetThuc > 24 || data.TuNgay > data.DenNgay) throw bad('Kiểm tra lại thứ, tiết và khoảng ngày học.');
  return data;
}

module.exports = function registerClasses(app) {
  app.get('/api/workspace', academic, async (req,res) => {
    res.json(await classes.workspace(req.queryDb, req.user.role === 'daotao'));
  });
  app.post('/api/classes', staff, async (req,res) => {
    await classes.save(req.queryDb, classInput(req.body ?? {}));
    res.json({ok:true});
  });
  app.post('/api/enroll', staff, async (req,res) => {
    const b = req.body ?? {};
    if (!['ghi_danh','go','chuyen','cho','huy_cho'].includes(b.HanhDong)) throw bad('Thao tác không hợp lệ.');
    await classes.enroll(req.queryDb, {
      ...section(b), HanhDong:b.HanhDong, MaSinhVien:code(b.MaSinhVien,'Mã sinh viên'),
      MaLopMoi:b.HanhDong === 'chuyen' ? code(b.MaLopMoi,'Mã lớp mới') : null,
    });
    res.json({ok:true});
  });
};
module.exports.classInput = classInput;
