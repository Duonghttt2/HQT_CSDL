-- Chỉ chạy qua setup.js khi nâng cấp bản cũ có bảng KetQua.
-- Khóa Id kiểu cũ đã được chuẩn hóa trước khi vào đây.
-- SQL Server yêu cầu tháo CHECK phụ thuộc trước khi đổi tên cột.
ALTER TABLE dbo.TaiKhoan DROP CONSTRAINT CK_TaiKhoan_SoLanSai;
ALTER TABLE dbo.MonHoc DROP CONSTRAINT CK_MonHoc_TinChi;
ALTER TABLE dbo.HocKy DROP CONSTRAINT CK_HocKy_Nam, CK_HocKy_Ky;
ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT CK_LopHocPhan_SucChua;
ALTER TABLE dbo.KetQua DROP CONSTRAINT CK_KetQua_QuaTrinh, CK_KetQua_Thi, CK_KetQua_CoDiem;
GO

EXEC sys.sp_rename N'dbo.TaiKhoan.SoLanSai', N'SoLanDangNhapSai', N'COLUMN';
EXEC sys.sp_rename N'dbo.TaiKhoan.KhoaDen', N'ThoiDiemHetKhoa', N'COLUMN';
EXEC sys.sp_rename N'dbo.Khoa.Ma', N'MaKhoa', N'COLUMN';
EXEC sys.sp_rename N'dbo.Khoa.Ten', N'TenKhoa', N'COLUMN';
EXEC sys.sp_rename N'dbo.Nganh.Ma', N'MaNganh', N'COLUMN';
EXEC sys.sp_rename N'dbo.Nganh.Ten', N'TenNganh', N'COLUMN';
EXEC sys.sp_rename N'dbo.GiangVien.Ma', N'MaGiangVien', N'COLUMN';
EXEC sys.sp_rename N'dbo.MonHoc.Ma', N'MaMonHoc', N'COLUMN';
EXEC sys.sp_rename N'dbo.MonHoc.Ten', N'TenMonHoc', N'COLUMN';
EXEC sys.sp_rename N'dbo.MonHoc.TinChi', N'SoTinChi', N'COLUMN';
EXEC sys.sp_rename N'dbo.HocKy.Nam', N'NamBatDau', N'COLUMN';
EXEC sys.sp_rename N'dbo.HocKy.Ky', N'SoHocKy', N'COLUMN';
EXEC sys.sp_rename N'dbo.LopHocPhan.Ma', N'MaLopHocPhan', N'COLUMN';
EXEC sys.sp_rename N'dbo.LopHocPhan.SucChua', N'SiSoToiDa', N'COLUMN';
EXEC sys.sp_rename N'dbo.GhiDanh.ThoiDiem', N'ThoiDiemGhiDanh', N'COLUMN';
EXEC sys.sp_rename N'dbo.KetQua.QuaTrinh', N'DiemQuaTrinh', N'COLUMN';
EXEC sys.sp_rename N'dbo.KetQua.Thi', N'DiemThi', N'COLUMN';
EXEC sys.sp_rename N'dbo.KetQua', N'KetQuaHocTap';
GO

EXEC sys.sp_rename N'dbo.DF_TaiKhoan_SoLanSai', N'DF_TaiKhoan_SoLanDangNhapSai', N'OBJECT';
EXEC sys.sp_rename N'dbo.PK_KetQua', N'PK_KetQuaHocTap', N'OBJECT';
EXEC sys.sp_rename N'dbo.FK_KetQua_GhiDanh', N'FK_KetQuaHocTap_GhiDanh', N'OBJECT';
GO

ALTER TABLE dbo.TaiKhoan ADD CONSTRAINT CK_TaiKhoan_SoLanDangNhapSai CHECK (SoLanDangNhapSai >= 0);
ALTER TABLE dbo.MonHoc ADD CONSTRAINT CK_MonHoc_SoTinChi CHECK (SoTinChi > 0);
ALTER TABLE dbo.HocKy ADD CONSTRAINT CK_HocKy_Nam CHECK (NamBatDau BETWEEN 1900 AND 2200),
    CONSTRAINT CK_HocKy_Ky CHECK (SoHocKy BETWEEN 1 AND 3);
ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT CK_LopHocPhan_SiSoToiDa CHECK (SiSoToiDa > 0);
ALTER TABLE dbo.KetQuaHocTap ADD CONSTRAINT CK_KetQuaHocTap_QuaTrinh CHECK (DiemQuaTrinh BETWEEN 0 AND 10),
    CONSTRAINT CK_KetQuaHocTap_Thi CHECK (DiemThi BETWEEN 0 AND 10),
    CONSTRAINT CK_KetQuaHocTap_CoDiem CHECK (DiemQuaTrinh IS NOT NULL OR DiemThi IS NOT NULL);

ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT UQ_LopHocPhan_Ma;
ALTER TABLE dbo.GiangVien ADD KhoaId INT NULL CONSTRAINT FK_GiangVien_Khoa REFERENCES dbo.Khoa(KhoaId);
ALTER TABLE dbo.MonHoc ADD KhoaId INT NULL CONSTRAINT FK_MonHoc_Khoa REFERENCES dbo.Khoa(KhoaId);
ALTER TABLE dbo.HocKy ADD NgayBatDau DATE NULL,
        NgayKetThuc DATE NULL,
        HanNhapDiem DATE NULL,
        CONSTRAINT CK_HocKy_ThoiGian CHECK (
            (NgayBatDau IS NULL AND NgayKetThuc IS NULL) OR
            (NgayBatDau IS NOT NULL AND NgayKetThuc IS NOT NULL AND NgayBatDau <= NgayKetThuc)),
        CONSTRAINT CK_HocKy_HanNhapDiem CHECK (HanNhapDiem IS NULL OR
            (NgayBatDau IS NOT NULL AND HanNhapDiem >= NgayBatDau));
ALTER TABLE dbo.SinhVien ADD TrangThaiHocTap NVARCHAR(20) NOT NULL CONSTRAINT DF_SinhVien_TrangThaiHocTap DEFAULT N'dang_hoc'
            CONSTRAINT CK_SinhVien_TrangThaiHocTap CHECK
                (TrangThaiHocTap IN (N'dang_hoc', N'bao_luu', N'thoi_hoc', N'tot_nghiep', N'ngung_hoc'));
ALTER TABLE dbo.LopHocPhan ADD TrangThai NVARCHAR(20) NOT NULL CONSTRAINT DF_LopHocPhan_TrangThai DEFAULT N'dang_mo'
            CONSTRAINT CK_LopHocPhan_TrangThai CHECK (TrangThai IN (N'dang_mo', N'da_khoa', N'ket_thuc', N'da_huy')),
        CONSTRAINT UQ_LopHocPhan_HocKy_Ma UNIQUE (HocKyId, MaLopHocPhan);
ALTER TABLE dbo.KetQuaHocTap ADD NgayCapNhat DATETIME2 NULL CONSTRAINT DF_KetQuaHocTap_NgayCapNhat DEFAULT SYSUTCDATETIME();
GO

-- Giữ trạng thái chưa rõ lý do ngừng học và không gán ngày sửa giả cho điểm cũ.
UPDATE dbo.SinhVien SET TrangThaiHocTap = N'ngung_hoc' WHERE DangHoc = 0;
ALTER TABLE dbo.SinhVien DROP CONSTRAINT DF_SinhVien_DangHoc;
ALTER TABLE dbo.SinhVien DROP COLUMN DangHoc;
GO
