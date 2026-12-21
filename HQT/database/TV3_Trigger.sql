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
        JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.LopHocPhanId
        WHERE i.TrangThai = N'da_huy')
        THROW 51015, N'Không thể hủy lớp vẫn có sinh viên trong danh sách.', 1;

    -- Không cho giảm sức chứa xuống dưới sĩ số hiện tại.
    DECLARE @SiSoViPham INT;
    -- Lấy một lớp vi phạm để báo sĩ số trong thông báo.
    SELECT TOP (1) @SiSoViPham = COUNT(*)
    FROM inserted i
    JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.LopHocPhanId
    GROUP BY i.LopHocPhanId, i.SiSoToiDa
    HAVING COUNT(*) > i.SiSoToiDa;

    IF @SiSoViPham IS NOT NULL
    BEGIN
        DECLARE @ThongBao NVARCHAR(200) =
            CONCAT(N'Sức chứa không được nhỏ hơn sĩ số hiện tại (', @SiSoViPham, N').');
        THROW 51001, @ThongBao, 1;
    END;

    -- Không cho đổi môn hoặc học kỳ khi lớp đã có sinh viên.
    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN deleted d ON d.LopHocPhanId = i.LopHocPhanId
        JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.LopHocPhanId
        WHERE i.MonHocId <> d.MonHocId OR i.HocKyId <> d.HocKyId)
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
    DECLARE @TaiKhoanId INT;

    -- Giảng viên dùng chung một tài khoản SQL, nên lấy người sửa từ phiên đăng nhập.
    IF USER_NAME() = N'ud_giangvien'
    BEGIN
        SELECT @TaiKhoanId = TaiKhoanId
        FROM dbo.GiangVien
        WHERE GiangVienId = CONVERT(INT, SESSION_CONTEXT(N'GiangVienId'));

        IF @TaiKhoanId IS NULL
            THROW 51012, N'Không xác định được người sửa điểm.', 1;
    END;

    -- Điểm hợp lệ từ 0 đến 10, nên -1 đại diện cho "chưa có điểm" khi so sánh.
    INSERT dbo.LichSuSuaDiem
        (GhiDanhId, TaiKhoanId, DiemQuaTrinhCu, DiemThiCu, DiemQuaTrinhMoi, DiemThiMoi, ThoiDiemSua)
    SELECT i.GhiDanhId, @TaiKhoanId, d.DiemQuaTrinh, d.DiemThi,
           i.DiemQuaTrinh, i.DiemThi, @ThoiDiemSua
    FROM inserted i
    JOIN deleted d ON d.GhiDanhId = i.GhiDanhId
    WHERE ISNULL(i.DiemQuaTrinh, -1) <> ISNULL(d.DiemQuaTrinh, -1)
       OR ISNULL(i.DiemThi, -1) <> ISNULL(d.DiemThi, -1);

    -- Chỉ cập nhật ngày cho những dòng vừa được ghi lịch sử.
    UPDATE k
    SET NgayCapNhat = @ThoiDiemSua
    FROM dbo.KetQuaHocTap k
    WHERE EXISTS (
        SELECT 1
        FROM dbo.LichSuSuaDiem ls
        WHERE ls.GhiDanhId = k.GhiDanhId
          AND ls.ThoiDiemSua = @ThoiDiemSua);
END;
GO
