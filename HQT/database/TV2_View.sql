-- TV2 · View (Murach ch. 13). Mỗi dòng là một lượt ghi danh.
CREATE VIEW dbo.vw_DanhSachLopHocPhan
AS
SELECT gd.GhiDanhId, gd.SinhVienId, s.MaSinhVien, s.HoTen,
       n.TenNganh AS Nganh, n.NganhId,
       l.LopHocPhanId, l.MaLopHocPhan AS LopHocPhan, l.GiangVienId,
       l.MonHocId, m.TenMonHoc AS MonHoc, l.HocKyId, h.NamBatDau, h.SoHocKy,
       k.DiemQuaTrinh, k.DiemThi, k.NgayCapNhat,
       dbo.fn_TinhTongKet(k.DiemQuaTrinh, k.DiemThi) AS TongKet
FROM dbo.GhiDanh gd
JOIN dbo.SinhVien s ON s.SinhVienId = gd.SinhVienId
JOIN dbo.Nganh n ON n.NganhId = s.NganhId
JOIN dbo.LopHocPhan l ON l.LopHocPhanId = gd.LopHocPhanId
JOIN dbo.MonHoc m ON m.MonHocId = l.MonHocId
JOIN dbo.HocKy h ON h.HocKyId = l.HocKyId
LEFT JOIN dbo.KetQuaHocTap k ON k.GhiDanhId = gd.GhiDanhId
-- Giảng viên chỉ thấy lớp được phân công; SESSION_CONTEXT do web đặt khi đăng nhập.
WHERE USER_NAME() <> N'ud_giangvien'
   OR l.GiangVienId = CONVERT(INT, SESSION_CONTEXT(N'GiangVienId'));
GO

-- Lịch sử sửa điểm, chỉ của các lớp người xem được phép thấy.
CREATE VIEW dbo.vw_LichSuSuaDiem
AS
SELECT v.LopHocPhanId, v.GhiDanhId, v.MaSinhVien, v.HoTen, a.LichSuSuaDiemId,
       a.DiemQuaTrinhCu, a.DiemThiCu, a.DiemQuaTrinhMoi, a.DiemThiMoi, a.ThoiDiemSua,
       gv.HoTen AS NguoiSua, gv.MaGiangVien
FROM dbo.LichSuSuaDiem a
JOIN dbo.vw_DanhSachLopHocPhan v ON v.GhiDanhId = a.GhiDanhId
LEFT JOIN dbo.GiangVien gv ON gv.TaiKhoanId = a.TaiKhoanId;
GO
