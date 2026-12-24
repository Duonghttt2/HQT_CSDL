-- UniDesk - lược đồ CSDL SQL Server (chạy trên một CSDL trống, có thể chạy lại an toàn).
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'dbo.TaiKhoan', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.TaiKhoan (
        MaTaiKhoan           NVARCHAR(50)  NOT NULL CONSTRAINT PK_TaiKhoan PRIMARY KEY,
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
        MaKhoa               NVARCHAR(20)  NOT NULL CONSTRAINT PK_Khoa PRIMARY KEY,
        TenKhoa              NVARCHAR(120) NOT NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.Nganh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Nganh (
        MaNganh              NVARCHAR(20)  NOT NULL CONSTRAINT PK_Nganh PRIMARY KEY,
        TenNganh             NVARCHAR(120) NOT NULL,
        MaKhoa               NVARCHAR(20) NOT NULL CONSTRAINT FK_Nganh_Khoa FOREIGN KEY REFERENCES dbo.Khoa(MaKhoa)
    );
END;
GO

IF OBJECT_ID(N'dbo.GiangVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.GiangVien (
        MaGiangVien          NVARCHAR(20)  NOT NULL CONSTRAINT PK_GiangVien PRIMARY KEY,
        HoTen                NVARCHAR(120) NOT NULL,
        Email                NVARCHAR(200) NOT NULL,
        MaTaiKhoan           NVARCHAR(50) NOT NULL CONSTRAINT UQ_GiangVien_TaiKhoan UNIQUE
                    CONSTRAINT FK_GiangVien_TaiKhoan FOREIGN KEY REFERENCES dbo.TaiKhoan(MaTaiKhoan),
        MaKhoa               NVARCHAR(20) NULL CONSTRAINT FK_GiangVien_Khoa REFERENCES dbo.Khoa(MaKhoa)
    );
END;
GO

IF OBJECT_ID(N'dbo.SinhVien', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SinhVien (
        MaSinhVien           NVARCHAR(20)  NOT NULL CONSTRAINT PK_SinhVien PRIMARY KEY,
        HoTen                NVARCHAR(120) NOT NULL,
        Email                NVARCHAR(200) NOT NULL,
        NgaySinh             DATE          NOT NULL,
        MaNganh              NVARCHAR(20) NOT NULL CONSTRAINT FK_SinhVien_Nganh FOREIGN KEY REFERENCES dbo.Nganh(MaNganh),
        TrangThaiHocTap      NVARCHAR(20) NOT NULL CONSTRAINT DF_SinhVien_TrangThaiHocTap DEFAULT N'dang_hoc'
            CONSTRAINT CK_SinhVien_TrangThaiHocTap CHECK
                (TrangThaiHocTap IN (N'dang_hoc', N'bao_luu', N'thoi_hoc', N'tot_nghiep', N'ngung_hoc'))
    );
END;
GO

IF OBJECT_ID(N'dbo.MonHoc', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MonHoc (
        MaMonHoc             NVARCHAR(20)  NOT NULL CONSTRAINT PK_MonHoc PRIMARY KEY,
        TenMonHoc            NVARCHAR(120) NOT NULL,
        SoTinChi             INT NOT NULL CONSTRAINT CK_MonHoc_SoTinChi CHECK (SoTinChi > 0),
        MaKhoa               NVARCHAR(20) NULL CONSTRAINT FK_MonHoc_Khoa REFERENCES dbo.Khoa(MaKhoa)
    );
END;
GO

IF OBJECT_ID(N'dbo.HocKy', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HocKy (
        MaHocKy              NVARCHAR(20) NOT NULL CONSTRAINT PK_HocKy PRIMARY KEY,
        NamBatDau            INT NOT NULL CONSTRAINT CK_HocKy_Nam CHECK (NamBatDau BETWEEN 1900 AND 2200),
        SoHocKy              INT NOT NULL CONSTRAINT CK_HocKy_Ky CHECK (SoHocKy BETWEEN 1 AND 3),
        CONSTRAINT CK_HocKy_Ma CHECK (MaHocKy = CONCAT(NamBatDau, N'-HK', SoHocKy)),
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
        MaLopHocPhan         NVARCHAR(20) NOT NULL,
        SiSoToiDa            INT NOT NULL CONSTRAINT CK_LopHocPhan_SiSoToiDa CHECK (SiSoToiDa > 0),
        MaHocKy              NVARCHAR(20) NOT NULL CONSTRAINT FK_LopHocPhan_HocKy FOREIGN KEY REFERENCES dbo.HocKy(MaHocKy),
        MaMonHoc             NVARCHAR(20) NOT NULL CONSTRAINT FK_LopHocPhan_MonHoc FOREIGN KEY REFERENCES dbo.MonHoc(MaMonHoc),
        MaGiangVien          NVARCHAR(20) NOT NULL CONSTRAINT FK_LopHocPhan_GiangVien FOREIGN KEY REFERENCES dbo.GiangVien(MaGiangVien),
        TrangThai            NVARCHAR(20) NOT NULL CONSTRAINT DF_LopHocPhan_TrangThai DEFAULT N'dang_mo'
            CONSTRAINT CK_LopHocPhan_TrangThai CHECK (TrangThai IN (N'dang_mo', N'da_khoa', N'ket_thuc', N'da_huy')),
        CONSTRAINT PK_LopHocPhan PRIMARY KEY (MaHocKy, MaLopHocPhan)
    );
END;
GO

IF OBJECT_ID(N'dbo.GhiDanh', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.GhiDanh (
        MaSinhVien           NVARCHAR(20) NOT NULL,
        MaHocKy              NVARCHAR(20) NOT NULL,
        MaLopHocPhan         NVARCHAR(20) NOT NULL,
        ThoiDiemGhiDanh      DATETIME2 NOT NULL CONSTRAINT DF_GhiDanh_ThoiDiem DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_GhiDanh PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan),
        CONSTRAINT FK_GhiDanh_SinhVien FOREIGN KEY (MaSinhVien) REFERENCES dbo.SinhVien(MaSinhVien) ON UPDATE CASCADE,
        CONSTRAINT FK_GhiDanh_LopHocPhan FOREIGN KEY (MaHocKy, MaLopHocPhan) REFERENCES dbo.LopHocPhan(MaHocKy, MaLopHocPhan) ON UPDATE CASCADE
    );
END;
GO

IF OBJECT_ID(N'dbo.KetQuaHocTap', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.KetQuaHocTap (
        MaSinhVien           NVARCHAR(20) NOT NULL,
        MaHocKy              NVARCHAR(20) NOT NULL,
        MaLopHocPhan         NVARCHAR(20) NOT NULL,
        CONSTRAINT PK_KetQuaHocTap PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan),
        CONSTRAINT FK_KetQuaHocTap_GhiDanh FOREIGN KEY (MaSinhVien, MaHocKy, MaLopHocPhan)
            REFERENCES dbo.GhiDanh(MaSinhVien, MaHocKy, MaLopHocPhan) ON UPDATE CASCADE,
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
        MaSinhVien           NVARCHAR(20) NOT NULL,
        MaHocKy              NVARCHAR(20) NOT NULL,
        MaLopHocPhan         NVARCHAR(20) NOT NULL,
        CONSTRAINT PK_LichSuSuaDiem PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan, ThoiDiemSua),
        CONSTRAINT FK_LichSuSuaDiem_KetQuaHocTap FOREIGN KEY (MaSinhVien, MaHocKy, MaLopHocPhan)
            REFERENCES dbo.KetQuaHocTap(MaSinhVien, MaHocKy, MaLopHocPhan) ON UPDATE CASCADE,
        MaTaiKhoan           NVARCHAR(50) NULL CONSTRAINT FK_LichSuSuaDiem_TaiKhoan REFERENCES dbo.TaiKhoan(MaTaiKhoan),
        DiemQuaTrinhCu       DECIMAL(4,2) NULL,
        DiemThiCu            DECIMAL(4,2) NULL,
        DiemQuaTrinhMoi      DECIMAL(4,2) NULL,
        DiemThiMoi           DECIMAL(4,2) NULL,
        ThoiDiemSua          DATETIME2 NOT NULL CONSTRAINT DF_LichSuSuaDiem_ThoiDiem DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SinhVien_MaNganh' AND object_id = OBJECT_ID(N'dbo.SinhVien'))
    CREATE INDEX IX_SinhVien_MaNganh ON dbo.SinhVien(MaNganh);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LopHocPhan_MaGiangVien' AND object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    CREATE INDEX IX_LopHocPhan_MaGiangVien ON dbo.LopHocPhan(MaGiangVien);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_GhiDanh_Lop' AND object_id = OBJECT_ID(N'dbo.GhiDanh'))
    CREATE INDEX IX_GhiDanh_Lop ON dbo.GhiDanh(MaHocKy, MaLopHocPhan);
GO
