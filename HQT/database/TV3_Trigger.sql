-- TV3: kiểm tra mọi lớp bị sửa, kể cả UPDATE nhiều dòng trong SSMS.
CREATE OR ALTER TRIGGER dbo.trg_GiuSucChuaLop
ON dbo.LopHocPhan
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @SiSo INT;
    SELECT @SiSo = COUNT(*)
    FROM inserted i
    JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.Id
    GROUP BY i.Id, i.SucChua
    HAVING COUNT(*) > i.SucChua;

    IF @SiSo IS NOT NULL
    BEGIN
        DECLARE @Loi NVARCHAR(200) = CONCAT(N'Sức chứa không được nhỏ hơn sĩ số hiện tại (', @SiSo, N').');
        THROW 51001, @Loi, 1;
    END;

    IF EXISTS (
        SELECT 1 FROM inserted i JOIN deleted d ON d.Id = i.Id
        JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = i.Id
        WHERE i.MonHocId <> d.MonHocId OR i.HocKyId <> d.HocKyId
    )
        THROW 51002, N'Không thể đổi môn học hoặc học kỳ sau khi lớp đã có sinh viên.', 1;
END;
GO
