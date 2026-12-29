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
        MaKhoa               NVARCHAR(20) NULL CONSTRAINT FK_GiangVien_Khoa REFERENCES dbo.Khoa(MaKhoa),
        SoDienThoai          NVARCHAR(20) NULL,
        DinhMucTietDay       INT NOT NULL DEFAULT 270 CHECK (DinhMucTietDay >= 0),
        TrangThai            NVARCHAR(20) NOT NULL DEFAULT N'dang_day'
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
        GioiTinh             NVARCHAR(20) NULL,
        SoDienThoai          NVARCHAR(20) NULL,
        KhoaTuyenSinh        INT NULL,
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
        SoTietLyThuyet       INT NOT NULL DEFAULT 30 CHECK (SoTietLyThuyet >= 0),
        SoTietThucHanh       INT NOT NULL DEFAULT 15 CHECK (SoTietThucHanh >= 0),
        SoTinChi             INT NOT NULL CONSTRAINT CK_MonHoc_SoTinChi CHECK (SoTinChi > 0),
        MaKhoa               NVARCHAR(20) NULL CONSTRAINT FK_MonHoc_Khoa REFERENCES dbo.Khoa(MaKhoa)
    );
END;
GO

IF OBJECT_ID(N'dbo.GiangVienMonHoc', N'U') IS NULL
    CREATE TABLE dbo.GiangVienMonHoc (
        MaGiangVien NVARCHAR(20) NOT NULL REFERENCES dbo.GiangVien,
        MaMonHoc NVARCHAR(20) NOT NULL REFERENCES dbo.MonHoc,
        PRIMARY KEY (MaGiangVien, MaMonHoc)
    );
GO
IF OBJECT_ID(N'dbo.HocKy', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.HocKy (
        MaHocKy              NVARCHAR(20) NOT NULL CONSTRAINT PK_HocKy PRIMARY KEY,
        NamBatDau            INT NOT NULL CONSTRAINT CK_HocKy_Nam CHECK (NamBatDau BETWEEN 1900 AND 2200),
        SoHocKy              INT NOT NULL CONSTRAINT CK_HocKy_Ky CHECK (SoHocKy BETWEEN 1 AND 3),
        CONSTRAINT CK_HocKy_Ma CHECK (MaHocKy = CONCAT(NamBatDau, N'-HK', SoHocKy)),
        CONSTRAINT UQ_HocKy_Nam_Ky UNIQUE (NamBatDau, SoHocKy),
        NgayBatDau           DATE NOT NULL,
        NgayKetThuc          DATE NOT NULL,
        BatDauGhiDanh        DATE NOT NULL,
        KetThucGhiDanh       DATE NOT NULL,
        SoTinChiToiDa        INT NOT NULL DEFAULT 24 CHECK (SoTinChiToiDa > 0),
        HanNhapDiem          DATE NULL,
        CHECK (NgayBatDau <= NgayKetThuc AND BatDauGhiDanh <= KetThucGhiDanh)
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
        MaGiangVien          NVARCHAR(20) NULL CONSTRAINT FK_LopHocPhan_GiangVien FOREIGN KEY REFERENCES dbo.GiangVien(MaGiangVien),
        FOREIGN KEY (MaGiangVien, MaMonHoc) REFERENCES dbo.GiangVienMonHoc,
        SiSoToiThieu         INT NOT NULL DEFAULT 1,
        CHECK (SiSoToiThieu BETWEEN 0 AND SiSoToiDa),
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
IF OBJECT_ID(N'dbo.PhongHoc', N'U') IS NULL
    CREATE TABLE dbo.PhongHoc (
        MaPhong NVARCHAR(20) PRIMARY KEY,
        TenPhong NVARCHAR(120) NOT NULL,
        ToaNha NVARCHAR(50) NOT NULL,
        SucChua INT NOT NULL CHECK (SucChua > 0),
        LoaiPhong NVARCHAR(50) NOT NULL,
        TrangThai NVARCHAR(20) NOT NULL DEFAULT N'hoat_dong'
    );
GO
IF OBJECT_ID(N'dbo.LichHoc', N'U') IS NULL
    CREATE TABLE dbo.LichHoc (
        MaLichHoc INT IDENTITY PRIMARY KEY,
        MaHocKy NVARCHAR(20) NOT NULL,
        MaLopHocPhan NVARCHAR(20) NOT NULL,
        FOREIGN KEY (MaHocKy, MaLopHocPhan) REFERENCES dbo.LopHocPhan,
        MaPhong NVARCHAR(20) NOT NULL REFERENCES dbo.PhongHoc,
        Thu INT NOT NULL CHECK (Thu BETWEEN 2 AND 8),
        TietBatDau INT NOT NULL,
        TietKetThuc INT NOT NULL,
        TuNgay DATE NOT NULL,
        DenNgay DATE NOT NULL,
        CHECK (TuNgay <= DenNgay AND TietBatDau > 0 AND TietBatDau <= TietKetThuc)
    );
GO
IF OBJECT_ID(N'dbo.DanhSachCho', N'U') IS NULL
    CREATE TABLE dbo.DanhSachCho (
        MaSinhVien NVARCHAR(20) NOT NULL REFERENCES dbo.SinhVien ON UPDATE CASCADE,
        MaHocKy NVARCHAR(20) NOT NULL,
        MaLopHocPhan NVARCHAR(20) NOT NULL,
        PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan),
        FOREIGN KEY (MaHocKy, MaLopHocPhan) REFERENCES dbo.LopHocPhan,
        ThoiDiemDangKy DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        TrangThai NVARCHAR(20) NOT NULL DEFAULT N'dang_cho'
            CHECK (TrangThai IN ('dang_cho','da_huy','da_ghi_danh'))
    );
GO
IF OBJECT_ID(N'dbo.LichSuGhiDanh', N'U') IS NULL
    CREATE TABLE dbo.LichSuGhiDanh (
        MaLichSu INT IDENTITY PRIMARY KEY,
        MaSinhVien NVARCHAR(20) NOT NULL REFERENCES dbo.SinhVien ON UPDATE CASCADE,
        MaHocKy NVARCHAR(20) NOT NULL,
        MaLopCu NVARCHAR(20) NULL,
        MaLopMoi NVARCHAR(20) NULL,
        FOREIGN KEY (MaHocKy, MaLopCu) REFERENCES dbo.LopHocPhan,
        FOREIGN KEY (MaHocKy, MaLopMoi) REFERENCES dbo.LopHocPhan,
        HanhDong NVARCHAR(20) NOT NULL CHECK (HanhDong IN ('ghi_danh','go','chuyen','cho','huy_cho')),
        ThoiGian DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        MaTaiKhoan NVARCHAR(50) NOT NULL REFERENCES dbo.TaiKhoan,
        LyDo NVARCHAR(500) NULL
    );
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SinhVien_MaNganh' AND object_id = OBJECT_ID(N'dbo.SinhVien'))
    CREATE INDEX IX_SinhVien_MaNganh ON dbo.SinhVien(MaNganh);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_LopHocPhan_MaGiangVien' AND object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    CREATE INDEX IX_LopHocPhan_MaGiangVien ON dbo.LopHocPhan(MaGiangVien);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_GhiDanh_Lop' AND object_id = OBJECT_ID(N'dbo.GhiDanh'))
    CREATE INDEX IX_GhiDanh_Lop ON dbo.GhiDanh(MaHocKy, MaLopHocPhan);
GO
