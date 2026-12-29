'use strict';

function renderCatalog(route, data) {
  const departments = new Map(data.departments.map(d => [d.MaKhoa, d.TenKhoa]));
  function group(title, headers, rows) {
    return h('section', null, h('h2', null, title), table(headers, rows));
  }
  return h('div', null, pageHead('Danh mục đào tạo', 'Tra cứu học kỳ, môn học, giảng viên và phòng học.'),
    group('Học kỳ', ['Học kỳ', 'Bắt đầu', 'Kết thúc', 'Mở ghi danh', 'Đóng ghi danh', 'Tín chỉ tối đa'],
      data.terms.map(t => [t.MaHocKy, fmtDate(t.NgayBatDau), fmtDate(t.NgayKetThuc),
        fmtDate(t.BatDauGhiDanh), fmtDate(t.KetThucGhiDanh), t.SoTinChiToiDa])),
    group('Môn học', ['Mã môn', 'Tên môn học', 'Tín chỉ', 'Tiết lý thuyết', 'Tiết thực hành', 'Khoa'],
      data.subjects.map(s => [s.MaMonHoc, s.TenMonHoc, s.SoTinChi, s.SoTietLyThuyet,
        s.SoTietThucHanh, departments.get(s.MaKhoa)])),
    group('Giảng viên', ['Mã GV', 'Họ tên', 'Khoa', 'Định mức tiết dạy', 'Môn phụ trách'],
      data.teachers.map(t => [t.MaGiangVien, t.HoTen, departments.get(t.MaKhoa), t.DinhMucTietDay,
        data.expertise.filter(e => e.MaGiangVien === t.MaGiangVien).map(e => e.MaMonHoc).join(', ') || '—'])),
    group('Phòng học', ['Mã phòng', 'Tên phòng', 'Tòa nhà', 'Sức chứa'],
      data.rooms.map(r => [r.MaPhong, r.TenPhong, r.ToaNha, r.SucChua])),
    group('Ngành đào tạo', ['Mã ngành', 'Tên ngành', 'Khoa'],
      data.majors.map(m => [m.MaNganh, m.TenNganh, departments.get(m.MaKhoa)])),
    group('Khoa', ['Mã khoa', 'Tên khoa'], data.departments.map(d => [d.MaKhoa, d.TenKhoa])));
}
