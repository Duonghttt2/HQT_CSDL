-- UniDesk - lược đồ CSDL SQL Server (chạy trên một CSDL trống, có thể chạy lại an toàn).
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'dbo.TaiKhoan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TaiKhoan (
        TaiKhoanId           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_TaiKhoan PRIMARY KEY,
        TenDangNhap          NVARCHAR(50)  NOT NULL CONSTRAINT UQ_TaiKhoan_TenDangNhap UNIQUE,
        MatKhauHash          NVARCHAR(200) NOT NULL,
        VaiTro               NVARCHAR(20)  NOT NULL CONSTRAINT CK_TaiKhoan_VaiTro CHECK (VaiTro IN (N'admin', N'daotao', N'giangvien')),
        BiKhoa               BIT           NOT NULL CONSTRAINT DF_TaiKhoan_BiKhoa DEFAULT (0),
        SoLanDangNhapSai     INT           NOT NULL CONSTRAINT DF_TaiKhoan_SoLanDangNhapSai DEFAULT (0) CONSTRAINT CK_TaiKhoan_SoLanDangNhapSai CHECK (SoLanDangNhapSai >= 0),
        ThoiDiemHetKhoa      DATETIME2     NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.Khoa', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Khoa (
        KhoaId               INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Khoa PRIMARY KEY,
        MaKhoa               NVARCHAR(20)  NOT NULL CONSTRAINT UQ_Khoa_Ma UNIQUE,
        TenKhoa              NVARCHAR(120) NOT NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.Nganh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Nganh (
        NganhId              INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Nganh PRIMARY KEY,
        MaNganh              NVARCHAR(20)  NOT NULL CONSTRAINT UQ_Nganh_Ma UNIQUE,
        TenNganh             NVARCHAR(120) NOT NULL,
        KhoaId               INT NOT NULL CONSTRAINT FK_Nganh_Khoa FOREIGN KEY REFERENCES dbo.Khoa(KhoaId)
    );
END;
GO

IF OBJECT_ID(N'dbo.GiangVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.GiangVien (
        GiangVienId          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_GiangVien PRIMARY KEY,
        MaGiangVien          NVARCHAR(20)  NOT NULL CONSTRAINT UQ_GiangVien_Ma UNIQUE,
        HoTen                NVARCHAR(120) NOT NULL,
        Email                NVARCHAR(200) NOT NULL,
        TaiKhoanId           INT NOT NULL CONSTRAINT UQ_GiangVien_TaiKhoan UNIQUE
                    CONSTRAINT FK_GiangVien_TaiKhoan FOREIGN KEY REFERENCES dbo.TaiKhoan(TaiKhoanId),
        KhoaId               INT NULL CONSTRAINT FK_GiangVien_Khoa REFERENCES dbo.Khoa(KhoaId)
    );
END;
GO

IF OBJECT_ID(N'dbo.SinhVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SinhVien (
        SinhVienId           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SinhVien PRIMARY KEY,
        MaSinhVien           NVARCHAR(20)  NOT NULL CONSTRAINT UQ_SinhVien_Ma UNIQUE,
        HoTen                NVARCHAR(120) NOT NULL,
        Email                NVARCHAR(200) NOT NULL,
        NgaySinh             DATE          NOT NULL,
        NganhId              INT NOT NULL CONSTRAINT FK_SinhVien_Nganh FOREIGN KEY REFERENCES dbo.Nganh(NganhId),
        TrangThaiHocTap      NVARCHAR(20) NOT NULL CONSTRAINT DF_SinhVien_TrangThaiHocTap DEFAULT N'dang_hoc'
            CONSTRAINT CK_SinhVien_TrangThaiHocTap CHECK
                (TrangThaiHocTap IN (N'dang_hoc', N'bao_luu', N'thoi_hoc', N'tot_nghiep', N'ngung_hoc'))
    );
END;
GO

IF OBJECT_ID(N'dbo.MonHoc', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MonHoc (
        MonHocId             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_MonHoc PRIMARY KEY,
        MaMonHoc             NVARCHAR(20)  NOT NULL CONSTRAINT UQ_MonHoc_Ma UNIQUE,
        TenMonHoc            NVARCHAR(120) NOT NULL,
        SoTinChi             INT NOT NULL CONSTRAINT CK_MonHoc_SoTinChi CHECK (SoTinChi > 0),
        KhoaId               INT NULL CONSTRAINT FK_MonHoc_Khoa REFERENCES dbo.Khoa(KhoaId)
    );
END;
GO

IF OBJECT_ID(N'dbo.HocKy', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HocKy (
        HocKyId              INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HocKy PRIMARY KEY,
        NamBatDau            INT NOT NULL CONSTRAINT CK_HocKy_Nam CHECK (NamBatDau BETWEEN 1900 AND 2200),
        SoHocKy              INT NOT NULL CONSTRAINT CK_HocKy_Ky CHECK (SoHocKy BETWEEN 1 AND 3),
        CONSTRAINT UQ_HocKy_Nam_Ky UNIQUE (NamBatDau, SoHocKy),
        NgayBatDau           DATE NULL,
        NgayKetThuc          DATE NULL,
        HanNhapDiem          DATE NULL,
        CONSTRAINT CK_HocKy_ThoiGian CHECK (
            (NgayBatDau IS NULL AND NgayKetThuc IS NULL) OR
            (NgayBatDau IS NOT NULL AND NgayKetThuc IS NOT NULL AND NgayBatDau <= NgayKetThuc)),
        CONSTRAINT CK_HocKy_HanNhapDiem CHECK (HanNhapDiem IS NULL OR
            (NgayBatDau IS NOT NULL AND HanNhapDiem >= NgayBatDau))
    );
END;
GO

IF OBJECT_ID(N'dbo.LopHocPhan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.LopHocPhan (
        LopHocPhanId         INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LopHocPhan PRIMARY KEY,
        MaLopHocPhan         NVARCHAR(20) NOT NULL,
        SiSoToiDa            INT NOT NULL CONSTRAINT CK_LopHocPhan_SiSoToiDa CHECK (SiSoToiDa > 0),
        HocKyId              INT NOT NULL CONSTRAINT FK_LopHocPhan_HocKy FOREIGN KEY REFERENCES dbo.HocKy(HocKyId),
        MonHocId             INT NOT NULL CONSTRAINT FK_LopHocPhan_MonHoc FOREIGN KEY REFERENCES dbo.MonHoc(MonHocId),
        GiangVienId          INT NOT NULL CONSTRAINT FK_LopHocPhan_GiangVien FOREIGN KEY REFERENCES dbo.GiangVien(GiangVienId),
        TrangThai            NVARCHAR(20) NOT NULL CONSTRAINT DF_LopHocPhan_TrangThai DEFAULT N'dang_mo'
            CONSTRAINT CK_LopHocPhan_TrangThai CHECK (TrangThai IN (N'dang_mo', N'da_khoa', N'ket_thuc', N'da_huy')),
        CONSTRAINT UQ_LopHocPhan_HocKy_Ma UNIQUE (HocKyId, MaLopHocPhan)
    );
END;
GO

IF OBJECT_ID(N'dbo.GhiDanh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.GhiDanh (
        GhiDanhId      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_GhiDanh PRIMARY KEY,
        SinhVienId           INT NOT NULL CONSTRAINT FK_GhiDanh_SinhVien FOREIGN KEY REFERENCES dbo.SinhVien(SinhVienId),
        LopHocPhanId         INT NOT NULL CONSTRAINT FK_GhiDanh_LopHocPhan FOREIGN KEY REFERENCES dbo.LopHocPhan(LopHocPhanId),
        ThoiDiemGhiDanh      DATETIME2 NOT NULL CONSTRAINT DF_GhiDanh_ThoiDiem DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT UQ_GhiDanh_SinhVien_LopHocPhan UNIQUE (SinhVienId, LopHocPhanId)
    );
END;
GO

IF OBJECT_ID(N'dbo.KetQuaHocTap', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.KetQuaHocTap (
        GhiDanhId      INT NOT NULL CONSTRAINT PK_KetQuaHocTap PRIMARY KEY
                  CONSTRAINT FK_KetQuaHocTap_GhiDanh FOREIGN KEY REFERENCES dbo.GhiDanh(GhiDanhId),
        DiemQuaTrinh         DECIMAL(4,2) NULL CONSTRAINT CK_KetQuaHocTap_QuaTrinh CHECK (DiemQuaTrinh BETWEEN 0 AND 10),
        DiemThi              DECIMAL(4,2) NULL CONSTRAINT CK_KetQuaHocTap_Thi CHECK (DiemThi BETWEEN 0 AND 10),
        CONSTRAINT CK_KetQuaHocTap_CoDiem CHECK (DiemQuaTrinh IS NOT NULL OR DiemThi IS NOT NULL),
        NgayCapNhat          DATETIME2 NULL CONSTRAINT DF_KetQuaHocTap_NgayCapNhat DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID(N'dbo.LichSuSuaDiem', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.LichSuSuaDiem (
        LichSuSuaDiemId      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LichSuSuaDiem PRIMARY KEY,
        GhiDanhId      INT NOT NULL CONSTRAINT FK_LichSuSuaDiem_KetQuaHocTap
            REFERENCES dbo.KetQuaHocTap(GhiDanhId),
        TaiKhoanId           INT NULL CONSTRAINT FK_LichSuSuaDiem_TaiKhoan REFERENCES dbo.TaiKhoan(TaiKhoanId),
        DiemQuaTrinhCu       DECIMAL(4,2) NULL,
        DiemThiCu            DECIMAL(4,2) NULL,
        DiemQuaTrinhMoi      DECIMAL(4,2) NULL,
        DiemThiMoi           DECIMAL(4,2) NULL,
        ThoiDiemSua          DATETIME2 NOT NULL CONSTRAINT DF_LichSuSuaDiem_ThoiDiem DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LichSuSuaDiem_DangKy' AND object_id = OBJECT_ID(N'dbo.LichSuSuaDiem'))
    CREATE INDEX IX_LichSuSuaDiem_DangKy ON dbo.LichSuSuaDiem(GhiDanhId, LichSuSuaDiemId DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SinhVien_NganhId' AND object_id = OBJECT_ID(N'dbo.SinhVien'))
    CREATE INDEX IX_SinhVien_NganhId ON dbo.SinhVien(NganhId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LopHocPhan_GiangVienId' AND object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    CREATE INDEX IX_LopHocPhan_GiangVienId ON dbo.LopHocPhan(GiangVienId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LopHocPhan_HocKyId' AND object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    CREATE INDEX IX_LopHocPhan_HocKyId ON dbo.LopHocPhan(HocKyId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_GhiDanh_LopHocPhanId' AND object_id = OBJECT_ID(N'dbo.GhiDanh'))
    CREATE INDEX IX_GhiDanh_LopHocPhanId ON dbo.GhiDanh(LopHocPhanId);
GO
