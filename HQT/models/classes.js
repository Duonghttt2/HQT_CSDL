'use strict';

async function workspace(query, staff) {
  // Phạm vi giảng viên lấy từ phiên đăng nhập; không nhận mã giảng viên từ trình duyệt.
  const scope = staff ? '' : ' WHERE l.MaGiangVien = @gvCode';
  const [classes, schedules, enrollments, rooms, teachers, subjects, terms, expertise = [],
    waiting = [], history = [], students = [], majors = [], departments = []] = await query(`
    SELECT l.*, m.TenMonHoc, g.HoTen AS TenGiangVien
    FROM dbo.vw_LopHocPhan l JOIN dbo.MonHoc m ON l.MaMonHoc=m.MaMonHoc
    LEFT JOIN dbo.GiangVien g ON l.MaGiangVien=g.MaGiangVien ${scope}
    ORDER BY l.MaHocKy DESC,l.MaLopHocPhan;
    SELECT l.* FROM dbo.vw_LichDay l ${scope} ORDER BY l.MaLichHoc;
    SELECT l.* FROM dbo.vw_DanhSachLopHocPhan l ${scope} ORDER BY l.MaSinhVien;
    SELECT * FROM dbo.PhongHoc ORDER BY MaPhong;
    SELECT MaGiangVien,HoTen,MaKhoa,TrangThai,DinhMucTietDay FROM dbo.GiangVien
      ${staff ? '' : 'WHERE MaGiangVien=@gvCode'} ORDER BY MaGiangVien;
    SELECT * FROM dbo.MonHoc ORDER BY MaMonHoc;
    SELECT * FROM dbo.HocKy ORDER BY MaHocKy DESC;
    ${staff ? `
      SELECT * FROM dbo.GiangVienMonHoc;
      SELECT d.*,s.HoTen FROM dbo.DanhSachCho d JOIN dbo.SinhVien s ON d.MaSinhVien=s.MaSinhVien
        ORDER BY d.ThoiDiemDangKy,d.MaSinhVien;
      SELECT * FROM dbo.LichSuGhiDanh ORDER BY MaLichSu DESC;
      SELECT * FROM dbo.SinhVien ORDER BY MaSinhVien;
      SELECT * FROM dbo.Nganh ORDER BY MaNganh;
      SELECT * FROM dbo.Khoa ORDER BY MaKhoa;` : ''}`);
  return {classes, schedules, enrollments, rooms, teachers, subjects, terms,
    expertise, waiting, history, students, majors, departments};
}

const save = (query, data) => query(`EXEC dbo.usp_LuuLop @MaHocKy,@MaLopHocPhan,@MaMonHoc,
  @MaGiangVien,@SiSoToiThieu,@SiSoToiDa,@TrangThai,@MaPhong,@Thu,@TietBatDau,@TietKetThuc,
  @TuNgay,@DenNgay,@TaoMoi;`, data);
const enroll = (query, data) => query(`EXEC dbo.usp_XepLop @HanhDong,@MaHocKy,@MaLopHocPhan,
  @MaSinhVien,@MaLopMoi;`, data);

module.exports = {workspace,save,enroll};
