-- TV2 · View (Murach ch. 13). Mỗi dòng là một lượt ghi danh.
CREATE VIEW dbo.vw_DanhSachLopHocPhan
AS
SELECT s.MaSinhVien, s.HoTen,
       n.TenNganh AS Nganh, n.MaNganh,
       l.MaLopHocPhan, l.MaGiangVien,
       l.MaMonHoc, m.TenMonHoc AS MonHoc, l.MaHocKy, h.NamBatDau, h.SoHocKy,
       k.DiemQuaTrinh, k.DiemThi, k.NgayCapNhat,
       dbo.fn_TinhTongKet(k.DiemQuaTrinh, k.DiemThi) AS TongKet
FROM dbo.GhiDanh gd
JOIN dbo.SinhVien s ON s.MaSinhVien = gd.MaSinhVien
JOIN dbo.Nganh n ON n.MaNganh = s.MaNganh
JOIN dbo.LopHocPhan l ON l.MaHocKy = gd.MaHocKy AND l.MaLopHocPhan = gd.MaLopHocPhan
JOIN dbo.MonHoc m ON m.MaMonHoc = l.MaMonHoc
JOIN dbo.HocKy h ON h.MaHocKy = l.MaHocKy
LEFT JOIN dbo.KetQuaHocTap k ON k.MaSinhVien = gd.MaSinhVien AND k.MaHocKy = gd.MaHocKy AND k.MaLopHocPhan = gd.MaLopHocPhan
-- Giảng viên chỉ thấy lớp được phân công; SESSION_CONTEXT do web đặt khi đăng nhập.
WHERE USER_NAME() <> N'ud_giangvien'
   OR l.MaGiangVien = CONVERT(NVARCHAR(20), SESSION_CONTEXT(N'MaGiangVien'));
GO

-- Lịch sử sửa điểm, chỉ của các lớp người xem được phép thấy.
CREATE VIEW dbo.vw_LichSuSuaDiem
AS
SELECT v.MaLopHocPhan, v.MaHocKy, v.MaSinhVien, v.HoTen,
       a.DiemQuaTrinhCu, a.DiemThiCu, a.DiemQuaTrinhMoi, a.DiemThiMoi, a.ThoiDiemSua,
       gv.HoTen AS NguoiSua, gv.MaGiangVien
FROM dbo.LichSuSuaDiem a
JOIN dbo.vw_DanhSachLopHocPhan v ON v.MaSinhVien = a.MaSinhVien AND v.MaHocKy = a.MaHocKy AND v.MaLopHocPhan = a.MaLopHocPhan
LEFT JOIN dbo.GiangVien gv ON gv.MaTaiKhoan = a.MaTaiKhoan;
GO
