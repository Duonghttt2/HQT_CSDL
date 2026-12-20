-- TV4: người gọi chỉ cần quyền EXECUTE, không được INSERT thẳng vào GhiDanh.
CREATE OR ALTER PROCEDURE dbo.usp_GhiDanhSinhVien
    @SinhVienId INT,
    @LopHocPhanId INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    -- Khi TV1 gọi, giao dịch ngoài quyết định COMMIT hoặc ROLLBACK.
    DECLARE @TuMo BIT = IIF(@@TRANCOUNT = 0, 1, 0);
    DECLARE @Mon INT, @Ky INT, @SucChua INT;
    BEGIN TRY
        IF @TuMo = 1 BEGIN TRANSACTION;

        -- Khóa theo sinh viên để hai lớp khác nhau không cùng nhận một SV vào cùng môn/kỳ.
        IF NOT EXISTS (SELECT 1 FROM dbo.SinhVien WITH (UPDLOCK, HOLDLOCK)
                       WHERE Id = @SinhVienId AND DangHoc = 1)
            THROW 51003, N'Hãy chọn sinh viên đang học.', 1;

        SELECT @Mon = MonHocId, @Ky = HocKyId, @SucChua = SucChua
        FROM dbo.LopHocPhan WITH (UPDLOCK, HOLDLOCK) WHERE Id = @LopHocPhanId;
        IF @Mon IS NULL THROW 51004, N'Không tìm thấy lớp học phần.', 1;

        IF EXISTS (
            SELECT 1 FROM dbo.GhiDanh gd JOIN dbo.LopHocPhan l ON l.Id = gd.LopHocPhanId
            WHERE gd.SinhVienId = @SinhVienId AND l.MonHocId = @Mon AND l.HocKyId = @Ky
        )
            THROW 51005, N'Sinh viên đã học môn này trong cùng học kỳ.', 1;

        IF (SELECT COUNT(*) FROM dbo.GhiDanh WHERE LopHocPhanId = @LopHocPhanId) >= @SucChua
            THROW 51006, N'Lớp đã hết chỗ.', 1;

        INSERT dbo.GhiDanh (SinhVienId, LopHocPhanId) VALUES (@SinhVienId, @LopHocPhanId);
        IF @TuMo = 1 COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @TuMo = 1 AND XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
