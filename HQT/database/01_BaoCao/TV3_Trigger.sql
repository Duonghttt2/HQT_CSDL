-- TV3 · Trigger (Murach ch. 15). AFTER UPDATE chạy một lần cho cả câu lệnh.
CREATE TRIGGER dbo.trg_GiuSucChuaLop
ON dbo.LopHocPhan
AFTER UPDATE
AS
BEGIN
    -- Không cho hủy lớp vẫn còn sinh viên.
    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.GhiDanh gd ON gd.MaHocKy = i.MaHocKy AND gd.MaLopHocPhan = i.MaLopHocPhan
        WHERE i.TrangThai = N'da_huy')
        THROW 51015, N'Không thể hủy lớp vẫn có sinh viên trong danh sách.', 1;

    -- Không cho giảm sức chứa xuống dưới sĩ số hiện tại.
    DECLARE @SiSoViPham INT;
    -- Lấy một lớp vi phạm để báo sĩ số trong thông báo.
    SELECT TOP (1) @SiSoViPham = COUNT(*)
    FROM inserted i
    JOIN dbo.GhiDanh gd ON gd.MaHocKy = i.MaHocKy AND gd.MaLopHocPhan = i.MaLopHocPhan
    GROUP BY i.MaHocKy, i.MaLopHocPhan, i.SiSoToiDa
    HAVING COUNT(*) > i.SiSoToiDa;

    IF @SiSoViPham IS NOT NULL
    BEGIN
        DECLARE @ThongBao NVARCHAR(200) =
            CONCAT(N'Sức chứa không được nhỏ hơn sĩ số hiện tại (', @SiSoViPham, N').');
        THROW 51001, @ThongBao, 1;
    END;

    -- Không cho đổi môn hoặc học kỳ khi lớp đã có sinh viên.
    IF (UPDATE(MaHocKy) OR UPDATE(MaMonHoc)) AND EXISTS (
        SELECT 1 FROM inserted i
        JOIN dbo.GhiDanh gd ON gd.MaHocKy = i.MaHocKy AND gd.MaLopHocPhan = i.MaLopHocPhan
        WHERE NOT EXISTS (
            SELECT 1 FROM deleted d
            WHERE d.MaHocKy = i.MaHocKy AND d.MaLopHocPhan = i.MaLopHocPhan AND d.MaMonHoc = i.MaMonHoc))
        THROW 51002, N'Không thể đổi môn học hoặc học kỳ sau khi lớp đã có sinh viên.', 1;
END;
GO

-- Ghi lịch sử khi điểm thực sự thay đổi, kể cả khi cập nhật nhiều dòng.
CREATE TRIGGER dbo.trg_LichSuSuaDiem
ON dbo.KetQuaHocTap
AFTER UPDATE
AS
BEGIN
    IF NOT (UPDATE(DiemQuaTrinh) OR UPDATE(DiemThi)) RETURN;

    DECLARE @ThoiDiemSua DATETIME2 = SYSUTCDATETIME();
    DECLARE @MaTaiKhoan NVARCHAR(50);

    -- Giảng viên dùng chung một tài khoản SQL, nên lấy người sửa từ phiên đăng nhập.
    IF USER_NAME() = N'ud_giangvien'
    BEGIN
        SELECT @MaTaiKhoan = MaTaiKhoan
        FROM dbo.GiangVien
        WHERE MaGiangVien = CONVERT(NVARCHAR(20), SESSION_CONTEXT(N'MaGiangVien'));

        IF @MaTaiKhoan IS NULL
            THROW 51012, N'Không xác định được người sửa điểm.', 1;
    END;

    -- Hai lần sửa liên tiếp có thể trùng nhịp đồng hồ của máy chủ.
    SELECT @ThoiDiemSua = COALESCE(DATEADD(NANOSECOND, 100, MAX(ls.ThoiDiemSua)), @ThoiDiemSua)
    FROM dbo.LichSuSuaDiem ls JOIN inserted i ON ls.MaSinhVien = i.MaSinhVien AND ls.MaHocKy = i.MaHocKy AND ls.MaLopHocPhan = i.MaLopHocPhan
    WHERE ls.ThoiDiemSua >= @ThoiDiemSua;

    -- Điểm hợp lệ từ 0 đến 10, nên -1 đại diện cho "chưa có điểm" khi so sánh.
    INSERT dbo.LichSuSuaDiem
        (MaSinhVien, MaHocKy, MaLopHocPhan, MaTaiKhoan, DiemQuaTrinhCu, DiemThiCu, DiemQuaTrinhMoi, DiemThiMoi, ThoiDiemSua)
    SELECT i.MaSinhVien, i.MaHocKy, i.MaLopHocPhan, @MaTaiKhoan, d.DiemQuaTrinh, d.DiemThi,
           i.DiemQuaTrinh, i.DiemThi, @ThoiDiemSua
    FROM inserted i
    JOIN deleted d ON d.MaSinhVien = i.MaSinhVien AND d.MaHocKy = i.MaHocKy AND d.MaLopHocPhan = i.MaLopHocPhan
    WHERE ISNULL(i.DiemQuaTrinh, -1) <> ISNULL(d.DiemQuaTrinh, -1)
       OR ISNULL(i.DiemThi, -1) <> ISNULL(d.DiemThi, -1);

    -- Chỉ cập nhật ngày cho những dòng vừa được ghi lịch sử.
    UPDATE k
    SET NgayCapNhat = @ThoiDiemSua
    FROM dbo.KetQuaHocTap k
    JOIN inserted i ON i.MaSinhVien = k.MaSinhVien AND i.MaHocKy = k.MaHocKy AND i.MaLopHocPhan = k.MaLopHocPhan
    WHERE EXISTS (
        SELECT 1
        FROM dbo.LichSuSuaDiem ls
        WHERE ls.MaSinhVien = k.MaSinhVien AND ls.MaHocKy = k.MaHocKy AND ls.MaLopHocPhan = k.MaLopHocPhan
          AND ls.ThoiDiemSua = @ThoiDiemSua);
END;
GO
