CREATE TRIGGER dbo.trg_GhiDanh_SiSo ON dbo.GhiDanh
AFTER INSERT, UPDATE AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted i JOIN dbo.vw_LopHocPhan l
               ON l.MaHocKy=i.MaHocKy AND l.MaLopHocPhan=i.MaLopHocPhan
               WHERE l.SiSo>l.SiSoToiDa)
        THROW 51101, N'Lớp đã đủ sĩ số.', 1;
END;
GO
