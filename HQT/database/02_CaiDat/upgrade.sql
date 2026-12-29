-- Nâng cấp QLSV_BTL (lược đồ 12 bảng có quản lý điểm) lên UniDesk 14 bảng.
-- Chỉ chạy qua setup.js trong giao dịch, sau khi đã sao lưu CSDL.
IF @@TRANCOUNT = 0 THROW 51020, N'Cần chạy qua setup.js.', 1;

-- Gỡ đối tượng của bản cũ trước khi bỏ hai bảng điểm.
DROP PROCEDURE IF EXISTS dbo.usp_ChuyenLop;
DROP PROCEDURE IF EXISTS dbo.usp_GhiDanhSinhVien;
DROP VIEW IF EXISTS dbo.vw_DanhSachLopHocPhan;
DROP VIEW IF EXISTS dbo.vw_LichSuSuaDiem;
DROP FUNCTION IF EXISTS dbo.fn_TinhTongKet;
DROP FUNCTION IF EXISTS dbo.fn_XepLoaiKetQua;
DROP TRIGGER IF EXISTS dbo.trg_GiuSucChuaLop, dbo.trg_LichSuSuaDiem;
GO
DROP TABLE IF EXISTS dbo.LichSuSuaDiem;
DROP TABLE IF EXISTS dbo.KetQuaHocTap;
GO

IF COL_LENGTH(N'dbo.GiangVien', N'SoDienThoai') IS NULL
    ALTER TABLE dbo.GiangVien ADD SoDienThoai NVARCHAR(20) NULL;
IF COL_LENGTH(N'dbo.GiangVien', N'DinhMucTietDay') IS NULL
    ALTER TABLE dbo.GiangVien ADD DinhMucTietDay INT NOT NULL
        CONSTRAINT DF_GiangVien_DinhMucTietDay DEFAULT (270)
        CONSTRAINT CK_GiangVien_DinhMucTietDay CHECK (DinhMucTietDay >= 0);
IF COL_LENGTH(N'dbo.GiangVien', N'TrangThai') IS NULL
    ALTER TABLE dbo.GiangVien ADD TrangThai NVARCHAR(20) NOT NULL
        CONSTRAINT DF_GiangVien_TrangThai DEFAULT N'dang_day';
GO

IF COL_LENGTH(N'dbo.SinhVien', N'GioiTinh') IS NULL
    ALTER TABLE dbo.SinhVien ADD GioiTinh NVARCHAR(20) NULL;
IF COL_LENGTH(N'dbo.SinhVien', N'SoDienThoai') IS NULL
    ALTER TABLE dbo.SinhVien ADD SoDienThoai NVARCHAR(20) NULL;
IF COL_LENGTH(N'dbo.SinhVien', N'KhoaTuyenSinh') IS NULL
    ALTER TABLE dbo.SinhVien ADD KhoaTuyenSinh INT NULL;
GO

IF COL_LENGTH(N'dbo.MonHoc', N'SoTietLyThuyet') IS NULL
    ALTER TABLE dbo.MonHoc ADD SoTietLyThuyet INT NOT NULL
        CONSTRAINT DF_MonHoc_SoTietLyThuyet DEFAULT (30)
        CONSTRAINT CK_MonHoc_SoTietLyThuyet CHECK (SoTietLyThuyet >= 0);
IF COL_LENGTH(N'dbo.MonHoc', N'SoTietThucHanh') IS NULL
    ALTER TABLE dbo.MonHoc ADD SoTietThucHanh INT NOT NULL
        CONSTRAINT DF_MonHoc_SoTietThucHanh DEFAULT (15)
        CONSTRAINT CK_MonHoc_SoTietThucHanh CHECK (SoTietThucHanh >= 0);
GO

IF COL_LENGTH(N'dbo.HocKy', N'BatDauGhiDanh') IS NULL
    ALTER TABLE dbo.HocKy ADD BatDauGhiDanh DATE NULL, KetThucGhiDanh DATE NULL;
IF COL_LENGTH(N'dbo.HocKy', N'SoTinChiToiDa') IS NULL
    ALTER TABLE dbo.HocKy ADD SoTinChiToiDa INT NOT NULL
        CONSTRAINT DF_HocKy_SoTinChiToiDa DEFAULT (24)
        CONSTRAINT CK_HocKy_SoTinChiToiDa CHECK (SoTinChiToiDa > 0);
GO
UPDATE dbo.HocKy
SET NgayBatDau = COALESCE(NgayBatDau, DATEFROMPARTS(NamBatDau, 9, 1)),
    NgayKetThuc = COALESCE(NgayKetThuc, DATEADD(DAY, 120, COALESCE(NgayBatDau, DATEFROMPARTS(NamBatDau, 9, 1))))
WHERE NgayBatDau IS NULL OR NgayKetThuc IS NULL OR NgayBatDau > NgayKetThuc;
UPDATE dbo.HocKy
SET BatDauGhiDanh = COALESCE(BatDauGhiDanh, DATEADD(DAY, -30, CAST(GETDATE() AS DATE))),
    KetThucGhiDanh = COALESCE(KetThucGhiDanh, DATEADD(DAY, 60, CAST(GETDATE() AS DATE)));
GO
ALTER TABLE dbo.HocKy ALTER COLUMN NgayBatDau DATE NOT NULL;
ALTER TABLE dbo.HocKy ALTER COLUMN NgayKetThuc DATE NOT NULL;
ALTER TABLE dbo.HocKy ALTER COLUMN BatDauGhiDanh DATE NOT NULL;
ALTER TABLE dbo.HocKy ALTER COLUMN KetThucGhiDanh DATE NOT NULL;
IF OBJECT_ID(N'dbo.CK_HocKy_GhiDanh', N'C') IS NULL
    ALTER TABLE dbo.HocKy ADD CONSTRAINT CK_HocKy_GhiDanh CHECK (BatDauGhiDanh <= KetThucGhiDanh);
GO

IF COL_LENGTH(N'dbo.LopHocPhan', N'SiSoToiThieu') IS NULL
    ALTER TABLE dbo.LopHocPhan ADD SiSoToiThieu INT NOT NULL
        CONSTRAINT DF_LopHocPhan_SiSoToiThieu DEFAULT (1);
GO
IF OBJECT_ID(N'dbo.CK_LopHocPhan_SiSoToiThieu', N'C') IS NULL
    ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT CK_LopHocPhan_SiSoToiThieu
        CHECK (SiSoToiThieu BETWEEN 0 AND SiSoToiDa);
GO

-- Chuyên môn giảng viên lấy từ các lớp đã phân công; sau đó mới thêm khóa ngoại ghép.
INSERT dbo.GiangVienMonHoc (MaGiangVien, MaMonHoc)
SELECT DISTINCT l.MaGiangVien, l.MaMonHoc
FROM dbo.LopHocPhan l
WHERE l.MaGiangVien IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.GiangVienMonHoc gm
                  WHERE gm.MaGiangVien = l.MaGiangVien AND gm.MaMonHoc = l.MaMonHoc);
GO
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys
               WHERE name = N'FK_LopHocPhan_GiangVienMonHoc' AND parent_object_id = OBJECT_ID(N'dbo.LopHocPhan'))
    ALTER TABLE dbo.LopHocPhan ADD CONSTRAINT FK_LopHocPhan_GiangVienMonHoc
        FOREIGN KEY (MaGiangVien, MaMonHoc) REFERENCES dbo.GiangVienMonHoc(MaGiangVien, MaMonHoc);
GO

-- Bảng phòng học là danh mục mới; tạo đủ phòng mẫu để biểu mẫu lớp dùng được.
IF NOT EXISTS (SELECT 1 FROM dbo.PhongHoc)
    INSERT dbo.PhongHoc (MaPhong, TenPhong, ToaNha, SucChua, LoaiPhong) VALUES
    (N'A101', N'Phòng A101', N'A', 50, N'Lý thuyết'),
    (N'A102', N'Phòng A102', N'A', 60, N'Lý thuyết'),
    (N'B201', N'Phòng máy B201', N'B', 40, N'Thực hành'),
    (N'B202', N'Phòng máy B202', N'B', 25, N'Thực hành');
GO

-- Lịch mẫu chỉ thêm khi bảng lịch còn trống, theo đúng khoảng ngày của học kỳ hiện có.
IF NOT EXISTS (SELECT 1 FROM dbo.LichHoc)
    INSERT dbo.LichHoc (MaHocKy, MaLopHocPhan, MaPhong, Thu, TietBatDau, TietKetThuc, TuNgay, DenNgay)
    SELECT h.MaHocKy, v.lop, v.phong, v.thu, v.tiet, v.tiet + 2, h.NgayBatDau, h.NgayKetThuc
    FROM dbo.HocKy h
    JOIN (VALUES ('CSDL-01', N'A101', 2, 1), ('CSDL-02', N'B201', 3, 1),
                 ('CNW-01', N'B201', 4, 1), ('TCC-01', N'A102', 5, 4),
                 ('TA-01', N'A101', 6, 1), ('KTVM-01', N'A102', 3, 4),
                 ('CS-01', N'B201', 2, 4)) v(lop, phong, thu, tiet)
      ON h.MaHocKy = N'2026-HK1'
    JOIN dbo.LopHocPhan l ON l.MaHocKy = h.MaHocKy AND l.MaLopHocPhan = v.lop
    JOIN dbo.PhongHoc p ON p.MaPhong = v.phong;
GO

-- Ghi lịch sử cho các lượt ghi danh đã có để báo cáo và truy vết không bị trống.
DECLARE @actor NVARCHAR(50) = COALESCE(
    (SELECT MaTaiKhoan FROM dbo.TaiKhoan WHERE MaTaiKhoan = N'daotao'),
    (SELECT TOP (1) MaTaiKhoan FROM dbo.TaiKhoan WHERE VaiTro = N'daotao' ORDER BY MaTaiKhoan),
    (SELECT TOP (1) MaTaiKhoan FROM dbo.TaiKhoan WHERE VaiTro = N'admin' ORDER BY MaTaiKhoan),
    (SELECT TOP (1) MaTaiKhoan FROM dbo.TaiKhoan ORDER BY MaTaiKhoan));
IF EXISTS (SELECT 1 FROM dbo.GhiDanh) AND @actor IS NULL
    THROW 51021, N'Không tìm thấy tài khoản để ghi lịch sử ghi danh.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.LichSuGhiDanh)
    INSERT dbo.LichSuGhiDanh (MaSinhVien, MaHocKy, MaLopCu, MaLopMoi, HanhDong, ThoiGian, MaTaiKhoan, LyDo)
    SELECT g.MaSinhVien, g.MaHocKy, NULL, g.MaLopHocPhan, N'ghi_danh',
           g.ThoiDiemGhiDanh, @actor, N'Khởi tạo khi nâng cấp CSDL'
    FROM dbo.GhiDanh g;
GO
