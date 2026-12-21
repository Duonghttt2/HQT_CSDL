-- Chọn CSDL UniDesk trong SSMS. Chạy trước và sau khi thao tác trên web.
-- Tệp này chỉ đọc dữ liệu, không tạo thêm đối tượng hoặc thay đổi điểm.
SET NOCOUNT ON;

SELECT DB_NAME() AS CoSoDuLieu, name AS Ten, type_desc AS Loai
FROM sys.objects
WHERE is_ms_shipped = 0 AND type IN ('V', 'P', 'TR', 'FN')
ORDER BY name;

-- Mỗi dòng mô tả một khóa ngoại và khóa chính được tham chiếu.
SELECT OBJECT_NAME(f.parent_object_id) AS BangThamChieu,
       COL_NAME(f.parent_object_id, f.parent_column_id) AS KhoaNgoai,
       OBJECT_NAME(f.referenced_object_id) AS BangDuocThamChieu,
       COL_NAME(f.referenced_object_id, f.referenced_column_id) AS KhoaChinh
FROM sys.foreign_key_columns f
ORDER BY BangThamChieu, KhoaNgoai;

-- TV5: nhận biết điểm 0, làm tròn ở ngưỡng đạt và giữ NULL.
SELECT dbo.fn_TinhTongKet(8, 7) AS Diem74, dbo.fn_TinhTongKet(0, 0) AS Diem0,
       dbo.fn_TinhTongKet(4.95, 4.95) AS Diem50, dbo.fn_TinhTongKet(8, NULL) AS ChuaDu;

SELECT dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(8, 7)) AS Dat,
       dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(4, 4)) AS ChuaDat,
       dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(8, NULL)) AS ChuaDu;

-- TV2 + TV1: so sánh lớp và mã ghi danh sau COMMIT hoặc ROLLBACK.
SELECT MaSinhVien, HoTen, GhiDanhId, LopHocPhan, DiemQuaTrinh, DiemThi, TongKet
FROM dbo.vw_DanhSachLopHocPhan
WHERE LopHocPhan IN (N'CSDL-01', N'CSDL-02')
  AND MaSinhVien IN (N'SV240001', N'SV240005', N'SV240006', N'SVTEST')
ORDER BY MaSinhVien;

-- TV3 + TV4: lớp trống phải có sĩ số bằng 0. Đối chiếu sau khi sửa sức chứa hoặc ghi danh.
SELECT l.HocKyId, l.MaLopHocPhan, l.SiSoToiDa, COUNT(g.GhiDanhId) AS SiSo, l.SiSoToiDa - COUNT(g.GhiDanhId) AS ConTrong
FROM dbo.LopHocPhan l LEFT JOIN dbo.GhiDanh g ON g.LopHocPhanId = l.LopHocPhanId
GROUP BY l.HocKyId, l.LopHocPhanId, l.MaLopHocPhan, l.SiSoToiDa ORDER BY l.MaLopHocPhan;

-- Quyền cấp cho từng vai trò. Cot = NULL là quyền trên toàn đối tượng.
SELECT r.name AS VaiTro, u.name AS NguoiDung, p.permission_name AS Quyen,
       OBJECT_NAME(p.major_id) AS DoiTuong, COL_NAME(p.major_id, p.minor_id) AS Cot
FROM sys.database_role_members rm
JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
JOIN sys.database_principals u ON u.principal_id = rm.member_principal_id
JOIN sys.database_permissions p ON p.grantee_principal_id = r.principal_id
WHERE r.name IN (N'rl_QuanTri', N'rl_DaoTao', N'rl_GiangVien') AND p.class = 1
ORDER BY VaiTro, DoiTuong, Quyen, Cot;

SELECT n.MaNganh, n.TenNganh, COUNT(s.SinhVienId) AS SoSinhVien
FROM dbo.Nganh n LEFT JOIN dbo.SinhVien s ON s.NganhId = n.NganhId
GROUP BY n.NganhId, n.MaNganh, n.TenNganh ORDER BY n.MaNganh;

SELECT TOP (30) * FROM dbo.vw_LichSuSuaDiem ORDER BY LichSuSuaDiemId DESC;
