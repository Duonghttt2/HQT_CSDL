-- Chọn CSDL UniDesk trong SSMS. Chạy trước và sau khi thao tác trên web.
-- Tệp này chỉ đọc dữ liệu, không tạo thêm đối tượng hoặc thay đổi điểm.

-- 1. Bỏ qua các đối tượng SSMS tạo để quản lý Database Diagrams.
SELECT @@SERVERNAME AS MayChu, DB_NAME() AS CoSoDuLieu, o.name AS Ten, o.type_desc AS Loai
FROM sys.objects o
WHERE o.is_ms_shipped = 0 AND o.type IN ('V', 'P', 'TR', 'FN')
  AND NOT EXISTS (
      SELECT 1 FROM sys.extended_properties ep
      WHERE ep.class = 1 AND ep.major_id = o.object_id AND ep.minor_id = 0
        AND ep.name = N'microsoft_database_tools_support'
  )
ORDER BY o.name;

-- 2. Mỗi dòng mô tả một khóa ngoại và khóa chính được tham chiếu.
SELECT OBJECT_NAME(f.parent_object_id) AS BangThamChieu,
       COL_NAME(f.parent_object_id, f.parent_column_id) AS KhoaNgoai,
       OBJECT_NAME(f.referenced_object_id) AS BangDuocThamChieu,
       COL_NAME(f.referenced_object_id, f.referenced_column_id) AS KhoaChinh
FROM sys.foreign_key_columns f
ORDER BY BangThamChieu, KhoaNgoai;

-- 3. TV5: nhận biết điểm 0, làm tròn ở ngưỡng đạt và giữ NULL.
SELECT dbo.fn_TinhTongKet(8, 7) AS Diem74, dbo.fn_TinhTongKet(0, 0) AS Diem0,
       dbo.fn_TinhTongKet(4.95, 4.95) AS Diem50, dbo.fn_TinhTongKet(8, NULL) AS ChuaDu;

-- 4. TV5: xếp loại theo tổng kết; chưa đủ điểm thì trả "chuaDu".
SELECT dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(8, 7)) AS Dat,
       dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(4, 4)) AS ChuaDat,
       dbo.fn_XepLoaiKetQua(dbo.fn_TinhTongKet(8, NULL)) AS ChuaDu;

-- 5. TV2 + TV1: so sánh lớp và mã ghi danh sau COMMIT hoặc ROLLBACK.
SELECT HocKyId, MaSinhVien, HoTen, GhiDanhId, LopHocPhan, DiemQuaTrinh, DiemThi, TongKet
FROM dbo.vw_DanhSachLopHocPhan
WHERE LopHocPhan IN (N'CSDL-01', N'CSDL-02')
  AND MaSinhVien IN (N'SV240001', N'SV240005', N'SV240006', N'SVTEST')
ORDER BY HocKyId, MaSinhVien;

-- 6. TV3 + TV4: lớp trống phải có sĩ số bằng 0. Đối chiếu sau khi sửa sức chứa hoặc ghi danh.
SELECT l.HocKyId, l.MaLopHocPhan, l.SiSoToiDa, COUNT(g.GhiDanhId) AS SiSo, l.SiSoToiDa - COUNT(g.GhiDanhId) AS ConTrong
FROM dbo.LopHocPhan l LEFT JOIN dbo.GhiDanh g ON g.LopHocPhanId = l.LopHocPhanId
GROUP BY l.HocKyId, l.LopHocPhanId, l.MaLopHocPhan, l.SiSoToiDa ORDER BY l.MaLopHocPhan;

-- 7. Quyền cấp cho từng vai trò. Cot = NULL là quyền trên toàn đối tượng.
SELECT r.name AS VaiTro, u.name AS NguoiDung, p.permission_name AS Quyen,
       OBJECT_NAME(p.major_id) AS DoiTuong, COL_NAME(p.major_id, p.minor_id) AS Cot
FROM sys.database_role_members rm
JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
JOIN sys.database_principals u ON u.principal_id = rm.member_principal_id
JOIN sys.database_permissions p ON p.grantee_principal_id = r.principal_id
WHERE r.name IN (N'rl_QuanTri', N'rl_DaoTao', N'rl_GiangVien') AND p.class = 1
ORDER BY VaiTro, DoiTuong, Quyen, Cot;

-- 8. Số hồ sơ theo ngành, kể cả ngành chưa có sinh viên.
SELECT n.MaNganh, n.TenNganh, COUNT(s.SinhVienId) AS SoSinhVien
FROM dbo.Nganh n LEFT JOIN dbo.SinhVien s ON s.NganhId = n.NganhId
GROUP BY n.NganhId, n.MaNganh, n.TenNganh ORDER BY n.MaNganh;

-- 9. Lần nhập điểm đầu tiên không phải là lần sửa.
SELECT TOP (30) * FROM dbo.vw_LichSuSuaDiem ORDER BY LichSuSuaDiemId DESC;

-- 10. Mỗi dòng của view là một lượt ghi danh. Có một điểm thành phần vẫn chưa đủ tính tổng kết.
SELECT COUNT(DISTINCT SinhVienId) AS SinhVienDaGhiDanh, COUNT(*) AS LuotGhiDanh,
       COUNT(CASE WHEN DiemQuaTrinh IS NOT NULL OR DiemThi IS NOT NULL THEN 1 END) AS CoBanGhiDiem,
       COUNT(TongKet) AS DuDiem, COUNT(*) - COUNT(TongKet) AS ChuaDuDiem,
       COUNT(CASE WHEN TongKet >= 5 THEN 1 END) AS Dat,
       COUNT(CASE WHEN TongKet < 5 THEN 1 END) AS ChuaDat
FROM dbo.vw_DanhSachLopHocPhan;
