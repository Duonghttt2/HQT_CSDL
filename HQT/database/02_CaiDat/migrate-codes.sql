-- Chỉ chạy trong giao dịch của setup.js, sau khi đã kiểm tra bản sao lưu.
IF @@TRANCOUNT = 0 THROW 51020, N'Cần chạy qua setup.js.', 1;
DROP TRIGGER IF EXISTS dbo.trg_GiuSucChuaLop, dbo.trg_LichSuSuaDiem;
-- Bản cũ nhất chưa có bảng lịch sử. Tạo cấu trúc đầu vào trống cho bước chuyển đổi.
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

ALTER TABLE dbo.HocKy ADD MaHocKy NVARCHAR(20) NULL;
ALTER TABLE dbo.Nganh ADD MaKhoa NVARCHAR(20) NULL;
ALTER TABLE dbo.GiangVien ADD MaTaiKhoan NVARCHAR(50) NULL, MaKhoa NVARCHAR(20) NULL;
ALTER TABLE dbo.SinhVien ADD MaNganh NVARCHAR(20) NULL;
ALTER TABLE dbo.MonHoc ADD MaKhoa NVARCHAR(20) NULL;
ALTER TABLE dbo.LopHocPhan ADD MaHocKy NVARCHAR(20) NULL, MaMonHoc NVARCHAR(20) NULL, MaGiangVien NVARCHAR(20) NULL;
ALTER TABLE dbo.GhiDanh ADD MaSinhVien NVARCHAR(20) NULL, MaHocKy NVARCHAR(20) NULL, MaLopHocPhan NVARCHAR(20) NULL;
ALTER TABLE dbo.KetQuaHocTap ADD MaSinhVien NVARCHAR(20) NULL, MaHocKy NVARCHAR(20) NULL, MaLopHocPhan NVARCHAR(20) NULL;
ALTER TABLE dbo.LichSuSuaDiem ADD MaSinhVien NVARCHAR(20) NULL, MaHocKy NVARCHAR(20) NULL, MaLopHocPhan NVARCHAR(20) NULL, MaTaiKhoan NVARCHAR(50) NULL;
GO
UPDATE dbo.HocKy SET MaHocKy = CONCAT(NamBatDau, N'-HK', SoHocKy);
UPDATE n SET MaKhoa = k.MaKhoa FROM dbo.Nganh n JOIN dbo.Khoa k ON n.KhoaId = k.KhoaId;
UPDATE g SET MaTaiKhoan = t.TenDangNhap, MaKhoa = k.MaKhoa
FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.TaiKhoanId = g.TaiKhoanId
LEFT JOIN dbo.Khoa k ON k.KhoaId = g.KhoaId;
UPDATE s SET MaNganh = n.MaNganh FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.NganhId = s.NganhId;
UPDATE m SET MaKhoa = k.MaKhoa FROM dbo.MonHoc m JOIN dbo.Khoa k ON k.KhoaId = m.KhoaId;
UPDATE l SET MaHocKy = h.MaHocKy, MaMonHoc = m.MaMonHoc, MaGiangVien = g.MaGiangVien
FROM dbo.LopHocPhan l JOIN dbo.HocKy h ON h.HocKyId = l.HocKyId
JOIN dbo.MonHoc m ON m.MonHocId = l.MonHocId
JOIN dbo.GiangVien g ON g.GiangVienId = l.GiangVienId;
UPDATE gd SET MaSinhVien = s.MaSinhVien, MaHocKy = l.MaHocKy, MaLopHocPhan = l.MaLopHocPhan
FROM dbo.GhiDanh gd JOIN dbo.SinhVien s ON s.SinhVienId = gd.SinhVienId
JOIN dbo.LopHocPhan l ON l.LopHocPhanId = gd.LopHocPhanId;
UPDATE k SET MaSinhVien = gd.MaSinhVien, MaHocKy = gd.MaHocKy, MaLopHocPhan = gd.MaLopHocPhan
FROM dbo.KetQuaHocTap k JOIN dbo.GhiDanh gd ON gd.GhiDanhId = k.GhiDanhId;
UPDATE a SET MaSinhVien = k.MaSinhVien, MaHocKy = k.MaHocKy, MaLopHocPhan = k.MaLopHocPhan,
             MaTaiKhoan = t.TenDangNhap
FROM dbo.LichSuSuaDiem a JOIN dbo.KetQuaHocTap k ON k.GhiDanhId = a.GhiDanhId
LEFT JOIN dbo.TaiKhoan t ON t.TaiKhoanId = a.TaiKhoanId;

IF EXISTS (SELECT 1 FROM dbo.GiangVien WHERE KhoaId IS NOT NULL AND MaKhoa IS NULL)
   OR EXISTS (SELECT 1 FROM dbo.MonHoc WHERE KhoaId IS NOT NULL AND MaKhoa IS NULL)
   OR EXISTS (SELECT 1 FROM dbo.LichSuSuaDiem WHERE TaiKhoanId IS NOT NULL AND MaTaiKhoan IS NULL)
    THROW 51020, N'Có liên kết cũ không tìm được mã tương ứng.', 1;
IF EXISTS (SELECT 1 FROM dbo.LichSuSuaDiem GROUP BY GhiDanhId, ThoiDiemSua HAVING COUNT(*) > 1)
    THROW 51020, N'Trùng thời điểm sửa của cùng lượt ghi danh. Giữ nguyên dữ liệu cũ.', 1;
GO
ALTER TABLE dbo.HocKy ALTER COLUMN MaHocKy NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.Nganh ALTER COLUMN MaKhoa NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.GiangVien ALTER COLUMN MaTaiKhoan NVARCHAR(50) NOT NULL;
ALTER TABLE dbo.SinhVien ALTER COLUMN MaNganh NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.LopHocPhan ALTER COLUMN MaHocKy NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.LopHocPhan ALTER COLUMN MaMonHoc NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.LopHocPhan ALTER COLUMN MaGiangVien NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.GhiDanh ALTER COLUMN MaSinhVien NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.GhiDanh ALTER COLUMN MaHocKy NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.GhiDanh ALTER COLUMN MaLopHocPhan NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.KetQuaHocTap ALTER COLUMN MaSinhVien NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.KetQuaHocTap ALTER COLUMN MaHocKy NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.KetQuaHocTap ALTER COLUMN MaLopHocPhan NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.LichSuSuaDiem ALTER COLUMN MaSinhVien NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.LichSuSuaDiem ALTER COLUMN MaHocKy NVARCHAR(20) NOT NULL;
ALTER TABLE dbo.LichSuSuaDiem ALTER COLUMN MaLopHocPhan NVARCHAR(20) NOT NULL;

-- Giữ nguyên bảng, dữ liệu, đối tượng SSMS và các cột nghiệp vụ.
DROP INDEX IF EXISTS IX_LichSuSuaDiem_DangKy ON dbo.LichSuSuaDiem;
ALTER TABLE dbo.LichSuSuaDiem DROP CONSTRAINT PK_LichSuSuaDiem;
ALTER TABLE dbo.LichSuSuaDiem DROP CONSTRAINT FK_LichSuSuaDiem_KetQuaHocTap;
ALTER TABLE dbo.LichSuSuaDiem DROP CONSTRAINT FK_LichSuSuaDiem_TaiKhoan;
ALTER TABLE dbo.LichSuSuaDiem DROP COLUMN LichSuSuaDiemId, GhiDanhId, TaiKhoanId;
ALTER TABLE dbo.KetQuaHocTap DROP CONSTRAINT PK_KetQuaHocTap;
ALTER TABLE dbo.KetQuaHocTap DROP CONSTRAINT FK_KetQuaHocTap_GhiDanh;
ALTER TABLE dbo.KetQuaHocTap DROP COLUMN GhiDanhId;
DROP INDEX IF EXISTS IX_GhiDanh_LopHocPhanId ON dbo.GhiDanh;
ALTER TABLE dbo.GhiDanh DROP CONSTRAINT PK_GhiDanh;
ALTER TABLE dbo.GhiDanh DROP CONSTRAINT FK_GhiDanh_SinhVien;
ALTER TABLE dbo.GhiDanh DROP CONSTRAINT FK_GhiDanh_LopHocPhan;
ALTER TABLE dbo.GhiDanh DROP CONSTRAINT UQ_GhiDanh_SinhVien_LopHocPhan;
ALTER TABLE dbo.GhiDanh DROP COLUMN GhiDanhId, SinhVienId, LopHocPhanId;
DROP INDEX IF EXISTS IX_LopHocPhan_GiangVienId ON dbo.LopHocPhan;
DROP INDEX IF EXISTS IX_LopHocPhan_HocKyId ON dbo.LopHocPhan;
ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT PK_LopHocPhan;
ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT FK_LopHocPhan_HocKy;
ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT FK_LopHocPhan_MonHoc;
ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT FK_LopHocPhan_GiangVien;
ALTER TABLE dbo.LopHocPhan DROP CONSTRAINT UQ_LopHocPhan_HocKy_Ma;
ALTER TABLE dbo.LopHocPhan DROP COLUMN LopHocPhanId, HocKyId, MonHocId, GiangVienId;
ALTER TABLE dbo.HocKy DROP CONSTRAINT PK_HocKy;
ALTER TABLE dbo.HocKy DROP COLUMN HocKyId;
ALTER TABLE dbo.MonHoc DROP CONSTRAINT PK_MonHoc;
ALTER TABLE dbo.MonHoc DROP CONSTRAINT UQ_MonHoc_Ma;
ALTER TABLE dbo.MonHoc DROP CONSTRAINT FK_MonHoc_Khoa;
ALTER TABLE dbo.MonHoc DROP COLUMN MonHocId, KhoaId;
DROP INDEX IF EXISTS IX_SinhVien_NganhId ON dbo.SinhVien;
ALTER TABLE dbo.SinhVien DROP CONSTRAINT PK_SinhVien;
ALTER TABLE dbo.SinhVien DROP CONSTRAINT UQ_SinhVien_Ma;
ALTER TABLE dbo.SinhVien DROP CONSTRAINT FK_SinhVien_Nganh;
ALTER TABLE dbo.SinhVien DROP COLUMN SinhVienId, NganhId;
ALTER TABLE dbo.GiangVien DROP CONSTRAINT PK_GiangVien;
ALTER TABLE dbo.GiangVien DROP CONSTRAINT UQ_GiangVien_Ma;
ALTER TABLE dbo.GiangVien DROP CONSTRAINT UQ_GiangVien_TaiKhoan;
ALTER TABLE dbo.GiangVien DROP CONSTRAINT FK_GiangVien_TaiKhoan;
ALTER TABLE dbo.GiangVien DROP CONSTRAINT FK_GiangVien_Khoa;
ALTER TABLE dbo.GiangVien DROP COLUMN GiangVienId, TaiKhoanId, KhoaId;
ALTER TABLE dbo.Nganh DROP CONSTRAINT PK_Nganh;
ALTER TABLE dbo.Nganh DROP CONSTRAINT UQ_Nganh_Ma;
ALTER TABLE dbo.Nganh DROP CONSTRAINT FK_Nganh_Khoa;
ALTER TABLE dbo.Nganh DROP COLUMN NganhId, KhoaId;
ALTER TABLE dbo.Khoa DROP CONSTRAINT PK_Khoa;
ALTER TABLE dbo.Khoa DROP CONSTRAINT UQ_Khoa_Ma;
ALTER TABLE dbo.Khoa DROP COLUMN KhoaId;
ALTER TABLE dbo.TaiKhoan DROP CONSTRAINT PK_TaiKhoan;
ALTER TABLE dbo.TaiKhoan DROP CONSTRAINT UQ_TaiKhoan_TenDangNhap;
ALTER TABLE dbo.TaiKhoan DROP COLUMN TaiKhoanId;
EXEC sys.sp_rename N'dbo.TaiKhoan.TenDangNhap', N'MaTaiKhoan', N'COLUMN';
GO
ALTER TABLE dbo.TaiKhoan ADD CONSTRAINT PK_TaiKhoan PRIMARY KEY (MaTaiKhoan);
ALTER TABLE dbo.Khoa ADD CONSTRAINT PK_Khoa PRIMARY KEY (MaKhoa);
ALTER TABLE dbo.Nganh ADD CONSTRAINT PK_Nganh PRIMARY KEY (MaNganh);
ALTER TABLE dbo.Nganh ADD CONSTRAINT FK_Nganh_Khoa FOREIGN KEY (MaKhoa)
    REFERENCES dbo.Khoa(MaKhoa);
ALTER TABLE dbo.GiangVien ADD CONSTRAINT PK_GiangVien PRIMARY KEY (MaGiangVien);
ALTER TABLE dbo.GiangVien ADD CONSTRAINT UQ_GiangVien_TaiKhoan UNIQUE (MaTaiKhoan);
ALTER TABLE dbo.GiangVien ADD CONSTRAINT FK_GiangVien_TaiKhoan FOREIGN KEY (MaTaiKhoan)
    REFERENCES dbo.TaiKhoan(MaTaiKhoan);
ALTER TABLE dbo.GiangVien ADD CONSTRAINT FK_GiangVien_Khoa FOREIGN KEY (MaKhoa)
    REFERENCES dbo.Khoa(MaKhoa);
ALTER TABLE dbo.SinhVien ADD CONSTRAINT PK_SinhVien PRIMARY KEY (MaSinhVien);
ALTER TABLE dbo.SinhVien ADD CONSTRAINT FK_SinhVien_Nganh FOREIGN KEY (MaNganh)
    REFERENCES dbo.Nganh(MaNganh);
ALTER TABLE dbo.MonHoc ADD CONSTRAINT PK_MonHoc PRIMARY KEY (MaMonHoc);
ALTER TABLE dbo.MonHoc ADD CONSTRAINT FK_MonHoc_Khoa FOREIGN KEY (MaKhoa)
    REFERENCES dbo.Khoa(MaKhoa);
ALTER TABLE dbo.HocKy ADD CONSTRAINT PK_HocKy PRIMARY KEY (MaHocKy);
ALTER TABLE dbo.HocKy ADD CONSTRAINT CK_HocKy_Ma CHECK (MaHocKy = CONCAT(NamBatDau, N'-HK', SoHocKy));
ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT PK_LopHocPhan PRIMARY KEY (MaHocKy, MaLopHocPhan);
ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT FK_LopHocPhan_HocKy FOREIGN KEY (MaHocKy)
    REFERENCES dbo.HocKy(MaHocKy);
ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT FK_LopHocPhan_MonHoc FOREIGN KEY (MaMonHoc)
    REFERENCES dbo.MonHoc(MaMonHoc);
ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT FK_LopHocPhan_GiangVien FOREIGN KEY (MaGiangVien)
    REFERENCES dbo.GiangVien(MaGiangVien);
ALTER TABLE dbo.GhiDanh ADD CONSTRAINT PK_GhiDanh PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan);
ALTER TABLE dbo.GhiDanh ADD CONSTRAINT FK_GhiDanh_SinhVien FOREIGN KEY (MaSinhVien)
    REFERENCES dbo.SinhVien(MaSinhVien) ON UPDATE CASCADE;
ALTER TABLE dbo.GhiDanh ADD CONSTRAINT FK_GhiDanh_LopHocPhan FOREIGN KEY (MaHocKy, MaLopHocPhan)
    REFERENCES dbo.LopHocPhan(MaHocKy, MaLopHocPhan) ON UPDATE CASCADE;
ALTER TABLE dbo.KetQuaHocTap ADD CONSTRAINT PK_KetQuaHocTap PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan);
ALTER TABLE dbo.KetQuaHocTap ADD CONSTRAINT FK_KetQuaHocTap_GhiDanh FOREIGN KEY (MaSinhVien, MaHocKy, MaLopHocPhan)
    REFERENCES dbo.GhiDanh(MaSinhVien, MaHocKy, MaLopHocPhan) ON UPDATE CASCADE;
ALTER TABLE dbo.LichSuSuaDiem ADD CONSTRAINT PK_LichSuSuaDiem PRIMARY KEY (MaSinhVien, MaHocKy, MaLopHocPhan, ThoiDiemSua);
ALTER TABLE dbo.LichSuSuaDiem ADD CONSTRAINT FK_LichSuSuaDiem_KetQuaHocTap FOREIGN KEY (MaSinhVien, MaHocKy, MaLopHocPhan)
    REFERENCES dbo.KetQuaHocTap(MaSinhVien, MaHocKy, MaLopHocPhan) ON UPDATE CASCADE;
ALTER TABLE dbo.LichSuSuaDiem ADD CONSTRAINT FK_LichSuSuaDiem_TaiKhoan FOREIGN KEY (MaTaiKhoan)
    REFERENCES dbo.TaiKhoan(MaTaiKhoan);
GO
