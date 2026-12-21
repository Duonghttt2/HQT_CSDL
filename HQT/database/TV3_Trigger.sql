-- TV3: kiểm tra mọi lớp bị sửa, kể cả UPDATE nhiều dòng trong SSMS.
CREATE OR ALTER TRIGGER dbo.trg_GiuSucChuaLop
ON dbo.LopHocPhan
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.GhiDanh dk ON dk.LopHocPhanId = i.LopHocPhanId
               WHERE i.TrangThai = N'da_huy')
        THROW 51015, N'Không thể hủy lớp vẫn có sinh viên trong danh sách.', 1;

    DECLARE @SiSo INT;
    SELECT @SiSo = COUNT(*)
    FROM inserted i
    JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.LopHocPhanId
    GROUP BY i.LopHocPhanId, i.SiSoToiDa
    HAVING COUNT(*) > i.SiSoToiDa;

    IF @SiSo IS NOT NULL
    BEGIN
        DECLARE @Loi NVARCHAR(200) = CONCAT(N'Sức chứa không được nhỏ hơn sĩ số hiện tại (', @SiSo, N').');
        THROW 51001, @Loi, 1;
    END;

    IF EXISTS (
        SELECT 1 FROM inserted i JOIN deleted d ON d.LopHocPhanId = i.LopHocPhanId
        JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.LopHocPhanId
        WHERE i.MonHocId <> d.MonHocId OR i.HocKyId <> d.HocKyId
    )
        THROW 51002, N'Không thể đổi môn học hoặc học kỳ sau khi lớp đã có sinh viên.', 1;
END;
GO

-- EXCEPT coi hai giá trị NULL là bằng nhau, kể cả khi cập nhật nhiều dòng.
CREATE OR ALTER TRIGGER dbo.trg_LichSuSuaDiem
ON dbo.KetQuaHocTap
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT (UPDATE(DiemQuaTrinh) OR UPDATE(DiemThi)) RETURN;
    DECLARE @LucSua DATETIME2 = SYSUTCDATETIME(), @TaiKhoanId INT;
    IF USER_NAME() = N'ud_giangvien'
    BEGIN
        SELECT @TaiKhoanId = TaiKhoanId FROM dbo.GiangVien
        WHERE GiangVienId = TRY_CONVERT(INT, SESSION_CONTEXT(N'GiangVienId'));
        IF @TaiKhoanId IS NULL THROW 51012, N'Không xác định được người sửa điểm.', 1;
    END;

    DECLARE @DaSua TABLE (GhiDanhId INT PRIMARY KEY);
    INSERT dbo.LichSuSuaDiem (GhiDanhId, TaiKhoanId, DiemQuaTrinhCu, DiemThiCu,
                               DiemQuaTrinhMoi, DiemThiMoi, ThoiDiemSua)
    OUTPUT inserted.GhiDanhId INTO @DaSua
    SELECT i.GhiDanhId, @TaiKhoanId, d.DiemQuaTrinh, d.DiemThi, i.DiemQuaTrinh, i.DiemThi, @LucSua
    FROM inserted i JOIN deleted d ON d.GhiDanhId = i.GhiDanhId
    WHERE EXISTS (SELECT i.DiemQuaTrinh, i.DiemThi EXCEPT SELECT d.DiemQuaTrinh, d.DiemThi);

    UPDATE k SET NgayCapNhat = @LucSua
    FROM dbo.KetQuaHocTap k JOIN @DaSua a ON a.GhiDanhId = k.GhiDanhId;
END;
GO
