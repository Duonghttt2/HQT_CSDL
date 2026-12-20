-- Chọn CSDL UniDesk trong SSMS. Chạy trước và sau khi thao tác trên web.
-- Tệp này chỉ đọc dữ liệu, không tạo thêm đối tượng hoặc thay đổi điểm.
SET NOCOUNT ON;

SELECT DB_NAME() AS CoSoDuLieu, name AS Ten, type_desc AS Loai
FROM sys.objects
WHERE is_ms_shipped = 0 AND type IN ('V', 'P', 'TR', 'FN')
ORDER BY name;

-- TV5: nhận biết điểm 0, làm tròn ở ngưỡng đạt và giữ NULL.
SELECT dbo.fn_TinhTongKet(8, 7) AS Diem74, dbo.fn_TinhTongKet(0, 0) AS Diem0,
       dbo.fn_TinhTongKet(4.95, 4.95) AS Diem50, dbo.fn_TinhTongKet(8, NULL) AS ChuaDu;

-- TV2 + TV1: so sánh lớp và mã ghi danh sau COMMIT hoặc ROLLBACK.
SELECT MaSinhVien, HoTen, GhiDanhId, LopHocPhan, QuaTrinh, Thi, TongKet
FROM dbo.vw_DanhSachLopHocPhan
WHERE LopHocPhan IN (N'CSDL-01', N'CSDL-02')
  AND MaSinhVien IN (N'SV240001', N'SV240005', N'SV240006', N'SVTEST')
ORDER BY MaSinhVien;

-- TV3 + TV4: lớp trống phải có sĩ số bằng 0. Đối chiếu sau khi sửa sức chứa hoặc ghi danh.
SELECT l.Ma, l.SucChua, COUNT(g.Id) AS SiSo, l.SucChua - COUNT(g.Id) AS ConTrong
FROM dbo.LopHocPhan l LEFT JOIN dbo.GhiDanh g ON g.LopHocPhanId = l.Id
GROUP BY l.Id, l.Ma, l.SucChua ORDER BY l.Ma;

-- Quyền cấp cho từng vai trò. Cot = NULL là quyền trên toàn đối tượng.
SELECT r.name AS VaiTro, u.name AS NguoiDung, p.permission_name AS Quyen,
       OBJECT_NAME(p.major_id) AS DoiTuong, COL_NAME(p.major_id, p.minor_id) AS Cot
FROM sys.database_role_members rm
JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
JOIN sys.database_principals u ON u.principal_id = rm.member_principal_id
JOIN sys.database_permissions p ON p.grantee_principal_id = r.principal_id
WHERE r.name IN (N'rl_QuanTri', N'rl_DaoTao', N'rl_GiangVien') AND p.class = 1
ORDER BY VaiTro, DoiTuong, Quyen, Cot;
