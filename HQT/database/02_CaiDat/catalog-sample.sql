-- Chỉ bổ sung cho bộ dữ liệu minh họa UniDesk khi cài mới hoặc nâng cấp lần đầu.
IF (SELECT COUNT(*) FROM dbo.GiangVien WHERE Email IN
    (N'gv01@example.edu', N'gv02@example.edu', N'gv03@example.edu', N'gv04@example.edu',
     N'gv05@example.edu', N'gv06@example.edu')) = 6
    AND (SELECT COUNT(*) FROM dbo.Nganh WHERE MaNganh IN ('CNTT','QTKD','KT','NNA','DTVT')) = 5
BEGIN
    UPDATE g SET MaKhoa = n.MaKhoa
    FROM dbo.GiangVien g JOIN (VALUES ('GV01','CNTT'),('GV02','CNTT'),('GV03','DTVT'),
        ('GV04','NNA'),('GV05','CNTT'),('GV06','QTKD')) x(MaGV, MaNganh) ON x.MaGV = g.MaGiangVien
    JOIN dbo.Nganh n ON n.MaNganh = x.MaNganh
    WHERE g.MaKhoa IS NULL AND g.Email = CONCAT(LOWER(x.MaGV), '@example.edu');

    UPDATE m SET MaKhoa = n.MaKhoa
    FROM dbo.MonHoc m JOIN (VALUES ('CSDL','CNTT'),('CNW','CNTT'),('CS','CNTT'),
        ('TCC','DTVT'),('TA','NNA'),('KTVM','QTKD')) x(MaMon, MaNganh) ON x.MaMon = m.MaMonHoc
    JOIN dbo.Nganh n ON n.MaNganh = x.MaNganh WHERE m.MaKhoa IS NULL;

    UPDATE dbo.HocKy SET NgayBatDau = '20260901', NgayKetThuc = '20270115'
    WHERE NamBatDau = 2026 AND SoHocKy = 1 AND NgayBatDau IS NULL;
END;
GO
