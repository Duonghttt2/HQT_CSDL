-- Phân quyền (Murach ch. 17). Không tạo LOGIN, không đặt mật khẩu SQL trên máy thành viên.
IF DATABASE_PRINCIPAL_ID(N'rl_QuanTri') IS NULL CREATE ROLE rl_QuanTri;
IF DATABASE_PRINCIPAL_ID(N'rl_DaoTao') IS NULL CREATE ROLE rl_DaoTao;
IF DATABASE_PRINCIPAL_ID(N'rl_GiangVien') IS NULL CREATE ROLE rl_GiangVien;
GO
IF USER_ID(N'ud_admin') IS NULL CREATE USER ud_admin WITHOUT LOGIN;
IF USER_ID(N'ud_daotao') IS NULL CREATE USER ud_daotao WITHOUT LOGIN;
IF USER_ID(N'ud_giangvien') IS NULL CREATE USER ud_giangvien WITHOUT LOGIN;
IF USER_ID(N'ud_xacthuc') IS NULL CREATE USER ud_xacthuc WITHOUT LOGIN;
GO
IF IS_ROLEMEMBER(N'rl_QuanTri', N'ud_admin') = 0 ALTER ROLE rl_QuanTri ADD MEMBER ud_admin;
IF IS_ROLEMEMBER(N'rl_DaoTao', N'ud_daotao') = 0 ALTER ROLE rl_DaoTao ADD MEMBER ud_daotao;
IF IS_ROLEMEMBER(N'rl_GiangVien', N'ud_giangvien') = 0 ALTER ROLE rl_GiangVien ADD MEMBER ud_giangvien;

-- Xác thực phiên tách khỏi các truy vấn nghiệp vụ.
GRANT SELECT ON dbo.TaiKhoan TO ud_xacthuc;
GRANT UPDATE ON dbo.TaiKhoan (SoLanDangNhapSai, ThoiDiemHetKhoa) TO ud_xacthuc;
GRANT SELECT ON dbo.GiangVien TO ud_xacthuc;

GRANT SELECT ON dbo.TaiKhoan (MaTaiKhoan, VaiTro, BiKhoa, ThoiDiemHetKhoa) TO rl_QuanTri;
GRANT INSERT ON dbo.TaiKhoan TO rl_QuanTri;
GRANT UPDATE ON dbo.TaiKhoan (BiKhoa, SoLanDangNhapSai, ThoiDiemHetKhoa) TO rl_QuanTri;
GRANT SELECT, INSERT ON dbo.GiangVien TO rl_QuanTri;

GRANT SELECT ON dbo.Khoa TO rl_QuanTri, rl_DaoTao;
GRANT UPDATE ON dbo.GiangVien (MaKhoa) TO rl_QuanTri;
GRANT SELECT ON dbo.TaiKhoan (MaTaiKhoan,VaiTro,BiKhoa) TO rl_DaoTao;
GRANT SELECT ON dbo.Khoa TO rl_GiangVien;
GRANT SELECT ON dbo.GiangVien TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.GiangVienMonHoc TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.MonHoc TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.Nganh TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.SinhVien TO rl_DaoTao;
GRANT INSERT, UPDATE ON dbo.SinhVien TO rl_DaoTao;
GRANT SELECT ON dbo.HocKy TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.PhongHoc TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.LichHoc TO rl_DaoTao;
GRANT SELECT ON dbo.LopHocPhan TO rl_DaoTao;
GRANT SELECT ON dbo.GhiDanh TO rl_DaoTao;
REVOKE SELECT ON dbo.LichHoc FROM rl_GiangVien;
REVOKE SELECT ON dbo.LopHocPhan FROM rl_GiangVien;
REVOKE SELECT ON dbo.GhiDanh FROM rl_GiangVien;
REVOKE SELECT ON dbo.SinhVien FROM rl_GiangVien;
GRANT SELECT ON dbo.vw_LichDay TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.vw_LopHocPhan TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.vw_DanhSachLopHocPhan TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.DanhSachCho TO rl_DaoTao;
GRANT SELECT ON dbo.LichSuGhiDanh TO rl_DaoTao;
GRANT EXECUTE ON dbo.usp_XepLop TO rl_DaoTao;
GRANT EXECUTE ON dbo.usp_LuuLop TO rl_DaoTao;
GO
