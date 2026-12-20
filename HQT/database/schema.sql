-- UniDesk - lược đồ CSDL SQL Server (chạy trên một CSDL trống, có thể chạy lại an toàn).
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'dbo.TaiKhoan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TaiKhoan (
        Id           INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_TaiKhoan PRIMARY KEY,
        TenDangNhap  NVARCHAR(50)  NOT NULL CONSTRAINT UQ_TaiKhoan_TenDangNhap UNIQUE,
        MatKhauHash  NVARCHAR(200) NOT NULL,
        VaiTro       NVARCHAR(20)  NOT NULL CONSTRAINT CK_TaiKhoan_VaiTro CHECK (VaiTro IN (N'admin', N'daotao', N'giangvien')),
        BiKhoa       BIT           NOT NULL CONSTRAINT DF_TaiKhoan_BiKhoa DEFAULT (0),
        SoLanSai     INT           NOT NULL CONSTRAINT DF_TaiKhoan_SoLanSai DEFAULT (0) CONSTRAINT CK_TaiKhoan_SoLanSai CHECK (SoLanSai >= 0),
        KhoaDen      DATETIME2     NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.Khoa', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Khoa (
        Id   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Khoa PRIMARY KEY,
        Ma   NVARCHAR(20)  NOT NULL CONSTRAINT UQ_Khoa_Ma UNIQUE,
        Ten  NVARCHAR(120) NOT NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.Nganh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Nganh (
        Id      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Nganh PRIMARY KEY,
        Ma      NVARCHAR(20)  NOT NULL CONSTRAINT UQ_Nganh_Ma UNIQUE,
        Ten     NVARCHAR(120) NOT NULL,
        KhoaId  INT NOT NULL CONSTRAINT FK_Nganh_Khoa FOREIGN KEY REFERENCES dbo.Khoa(Id)
    );
END;
GO

IF OBJECT_ID(N'dbo.LopHanhChinh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.LopHanhChinh (
        Id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LopHanhChinh PRIMARY KEY,
        Ma            NVARCHAR(20)  NOT NULL CONSTRAINT UQ_LopHanhChinh_Ma UNIQUE,
        Ten           NVARCHAR(120) NOT NULL,
        NamNhapHoc    INT NOT NULL CONSTRAINT CK_LopHanhChinh_NamNhapHoc CHECK (NamNhapHoc BETWEEN 1900 AND 2200),
        NganhId       INT NOT NULL CONSTRAINT FK_LopHanhChinh_Nganh FOREIGN KEY REFERENCES dbo.Nganh(Id)
    );
END;
GO

IF OBJECT_ID(N'dbo.GiangVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.GiangVien (
        Id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_GiangVien PRIMARY KEY,
        Ma          NVARCHAR(20)  NOT NULL CONSTRAINT UQ_GiangVien_Ma UNIQUE,
        HoTen       NVARCHAR(120) NOT NULL,
        Email       NVARCHAR(200) NOT NULL,
        TaiKhoanId  INT NOT NULL CONSTRAINT UQ_GiangVien_TaiKhoan UNIQUE
                    CONSTRAINT FK_GiangVien_TaiKhoan FOREIGN KEY REFERENCES dbo.TaiKhoan(Id)
    );
END;
GO

IF OBJECT_ID(N'dbo.SinhVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SinhVien (
        Id             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SinhVien PRIMARY KEY,
        MaSinhVien     NVARCHAR(20)  NOT NULL CONSTRAINT UQ_SinhVien_Ma UNIQUE,
        HoTen          NVARCHAR(120) NOT NULL,
        Email          NVARCHAR(200) NOT NULL,
        NgaySinh       DATE          NOT NULL,
        DangHoc        BIT           NOT NULL CONSTRAINT DF_SinhVien_DangHoc DEFAULT (1),
        LopHanhChinhId INT           NOT NULL
                       CONSTRAINT FK_SinhVien_LopHanhChinh FOREIGN KEY REFERENCES dbo.LopHanhChinh(Id)
    );
END;
GO

IF OBJECT_ID(N'dbo.MonHoc', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MonHoc (
        Id       INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_MonHoc PRIMARY KEY,
        Ma       NVARCHAR(20)  NOT NULL CONSTRAINT UQ_MonHoc_Ma UNIQUE,
        Ten      NVARCHAR(120) NOT NULL,
        TinChi   INT NOT NULL CONSTRAINT CK_MonHoc_TinChi CHECK (TinChi > 0)
    );
END;
GO

IF OBJECT_ID(N'dbo.HocKy', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HocKy (
        Id   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_HocKy PRIMARY KEY,
        Nam  INT NOT NULL CONSTRAINT CK_HocKy_Nam CHECK (Nam BETWEEN 1900 AND 2200),
        Ky   INT NOT NULL CONSTRAINT CK_HocKy_Ky CHECK (Ky BETWEEN 1 AND 3),
        CONSTRAINT UQ_HocKy_Nam_Ky UNIQUE (Nam, Ky)
    );
END;
GO

IF OBJECT_ID(N'dbo.LopHocPhan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.LopHocPhan (
        Id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LopHocPhan PRIMARY KEY,
        Ma          NVARCHAR(20) NOT NULL CONSTRAINT UQ_LopHocPhan_Ma UNIQUE,
        SucChua     INT NOT NULL CONSTRAINT CK_LopHocPhan_SucChua CHECK (SucChua > 0),
        HocKyId     INT NOT NULL CONSTRAINT FK_LopHocPhan_HocKy FOREIGN KEY REFERENCES dbo.HocKy(Id),
        MonHocId    INT NOT NULL CONSTRAINT FK_LopHocPhan_MonHoc FOREIGN KEY REFERENCES dbo.MonHoc(Id),
        GiangVienId INT NOT NULL CONSTRAINT FK_LopHocPhan_GiangVien FOREIGN KEY REFERENCES dbo.GiangVien(Id)
    );
END;
GO

IF OBJECT_ID(N'dbo.GhiDanh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.GhiDanh (
        Id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_GhiDanh PRIMARY KEY,
        SinhVienId    INT NOT NULL CONSTRAINT FK_GhiDanh_SinhVien FOREIGN KEY REFERENCES dbo.SinhVien(Id),
        LopHocPhanId  INT NOT NULL CONSTRAINT FK_GhiDanh_LopHocPhan FOREIGN KEY REFERENCES dbo.LopHocPhan(Id),
        ThoiDiem      DATETIME2 NOT NULL CONSTRAINT DF_GhiDanh_ThoiDiem DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT UQ_GhiDanh_SinhVien_LopHocPhan UNIQUE (SinhVienId, LopHocPhanId)
    );
END;
GO

IF OBJECT_ID(N'dbo.KetQua', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.KetQua (
        GhiDanhId INT NOT NULL CONSTRAINT PK_KetQua PRIMARY KEY
                  CONSTRAINT FK_KetQua_GhiDanh FOREIGN KEY REFERENCES dbo.GhiDanh(Id),
        QuaTrinh  DECIMAL(4,2) NULL CONSTRAINT CK_KetQua_QuaTrinh CHECK (QuaTrinh BETWEEN 0 AND 10),
        Thi       DECIMAL(4,2) NULL CONSTRAINT CK_KetQua_Thi CHECK (Thi BETWEEN 0 AND 10),
        CONSTRAINT CK_KetQua_CoDiem CHECK (QuaTrinh IS NOT NULL OR Thi IS NOT NULL)
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SinhVien_LopHanhChinhId' AND object_id = OBJECT_ID(N'dbo.SinhVien'))
    CREATE INDEX IX_SinhVien_LopHanhChinhId ON dbo.SinhVien(LopHanhChinhId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LopHocPhan_GiangVienId' AND object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    CREATE INDEX IX_LopHocPhan_GiangVienId ON dbo.LopHocPhan(GiangVienId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LopHocPhan_HocKyId' AND object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    CREATE INDEX IX_LopHocPhan_HocKyId ON dbo.LopHocPhan(HocKyId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_GhiDanh_LopHocPhanId' AND object_id = OBJECT_ID(N'dbo.GhiDanh'))
    CREATE INDEX IX_GhiDanh_LopHocPhanId ON dbo.GhiDanh(LopHocPhanId);
GO
