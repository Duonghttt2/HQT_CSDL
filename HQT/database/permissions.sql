-- Phân quyền trong CSDL hiện tại. Không tạo LOGIN, không đặt mật khẩu SQL trên máy thành viên.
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

GRANT SELECT ON dbo.TaiKhoan (TaiKhoanId, TenDangNhap, VaiTro, BiKhoa, ThoiDiemHetKhoa) TO rl_QuanTri;
GRANT INSERT ON dbo.TaiKhoan TO rl_QuanTri;
GRANT UPDATE ON dbo.TaiKhoan (BiKhoa, SoLanDangNhapSai, ThoiDiemHetKhoa) TO rl_QuanTri;
GRANT SELECT, INSERT ON dbo.GiangVien TO rl_QuanTri;

GRANT SELECT ON dbo.Khoa TO rl_QuanTri, rl_DaoTao;
GRANT UPDATE ON dbo.GiangVien (KhoaId) TO rl_QuanTri;
GRANT SELECT ON dbo.vw_LichSuSuaDiem TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.vw_DanhSachLopHocPhan TO rl_DaoTao, rl_GiangVien;
GRANT EXECUTE ON OBJECT::dbo.fn_XepLoaiKetQua TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.LopHocPhan TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.MonHoc TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.HocKy TO rl_DaoTao, rl_GiangVien;
GRANT SELECT ON dbo.GiangVien (GiangVienId, MaGiangVien, HoTen, KhoaId) TO rl_DaoTao, rl_GiangVien;

GRANT SELECT ON dbo.GiangVien (TaiKhoanId) TO rl_DaoTao;
GRANT SELECT ON dbo.TaiKhoan (TaiKhoanId, VaiTro) TO rl_DaoTao;
GRANT SELECT ON dbo.Nganh TO rl_DaoTao;
GRANT SELECT, INSERT, UPDATE ON dbo.SinhVien TO rl_DaoTao;
GRANT INSERT, UPDATE ON dbo.LopHocPhan TO rl_DaoTao;
GRANT SELECT, DELETE ON dbo.GhiDanh TO rl_DaoTao;
GRANT EXECUTE ON dbo.usp_GhiDanhSinhVien TO rl_DaoTao;
GRANT EXECUTE ON dbo.usp_ChuyenLop TO rl_DaoTao;

-- Ứng dụng kiểm tra phân công và mã ghi danh trong cùng giao dịch lưu điểm.
GRANT SELECT ON dbo.KetQuaHocTap (GhiDanhId) TO rl_GiangVien;
GRANT INSERT ON dbo.KetQuaHocTap TO rl_GiangVien;
GRANT UPDATE ON dbo.KetQuaHocTap (DiemQuaTrinh, DiemThi) TO rl_GiangVien;
GO
