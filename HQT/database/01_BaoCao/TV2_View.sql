CREATE VIEW dbo.vw_LopHocPhan AS
SELECT l.*, (SELECT COUNT(*) FROM dbo.GhiDanh g
             WHERE g.MaHocKy=l.MaHocKy AND g.MaLopHocPhan=l.MaLopHocPhan) AS SiSo
FROM dbo.LopHocPhan l
WHERE IS_ROLEMEMBER('rl_GiangVien')=0 OR l.MaGiangVien=CONVERT(NVARCHAR(20),SESSION_CONTEXT(N'MaGiangVien'));
GO
CREATE VIEW dbo.vw_DanhSachLopHocPhan AS
SELECT l.MaHocKy,l.MaLopHocPhan,l.MaGiangVien,s.MaSinhVien,s.HoTen,n.TenNganh AS Nganh,
       s.MaNganh,g.ThoiDiemGhiDanh
FROM dbo.vw_LopHocPhan l JOIN dbo.GhiDanh g
  ON g.MaHocKy=l.MaHocKy AND g.MaLopHocPhan=l.MaLopHocPhan
JOIN dbo.SinhVien s ON s.MaSinhVien=g.MaSinhVien
JOIN dbo.Nganh n ON n.MaNganh=s.MaNganh;
GO
CREATE VIEW dbo.vw_LichDay AS
SELECT h.*,l.MaGiangVien
FROM dbo.LichHoc h JOIN dbo.vw_LopHocPhan l
  ON l.MaHocKy=h.MaHocKy AND l.MaLopHocPhan=h.MaLopHocPhan;
GO
