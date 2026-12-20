-- TV2: mỗi dòng tương ứng một ghi danh. LEFT JOIN giữ cả sinh viên chưa có điểm.
CREATE OR ALTER VIEW dbo.vw_DanhSachLopHocPhan
AS
SELECT gd.Id AS GhiDanhId, gd.SinhVienId, s.MaSinhVien, s.HoTen,
       hc.Ma AS LopHanhChinh, n.Ten AS Nganh, n.Id AS NganhId,
       l.Id AS LopHocPhanId, l.Ma AS LopHocPhan, l.GiangVienId,
       l.MonHocId, m.Ten AS MonHoc, l.HocKyId, h.Nam, h.Ky,
       k.QuaTrinh, k.Thi, dbo.fn_TinhTongKet(k.QuaTrinh, k.Thi) AS TongKet
FROM dbo.GhiDanh gd
JOIN dbo.SinhVien s ON s.Id = gd.SinhVienId
JOIN dbo.LopHanhChinh hc ON hc.Id = s.LopHanhChinhId
JOIN dbo.Nganh n ON n.Id = hc.NganhId
JOIN dbo.LopHocPhan l ON l.Id = gd.LopHocPhanId
JOIN dbo.MonHoc m ON m.Id = l.MonHocId
JOIN dbo.HocKy h ON h.Id = l.HocKyId
LEFT JOIN dbo.KetQua k ON k.GhiDanhId = gd.Id
WHERE USER_NAME() <> N'ud_giangvien'
   OR l.GiangVienId = TRY_CONVERT(INT, SESSION_CONTEXT(N'GiangVienId'));
GO
