-- TV1: đóng gói giao dịch chuyển lớp thành một thủ tục để web và SSMS gọi chung.
CREATE OR ALTER PROCEDURE dbo.usp_ChuyenLop
    @GhiDanhId INT,
    @LopCuId INT,
    @LopMoiId INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @SinhVienId INT;
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @SinhVienId = SinhVienId FROM dbo.GhiDanh WITH (UPDLOCK, HOLDLOCK)
        WHERE Id = @GhiDanhId AND LopHocPhanId = @LopCuId;
        IF @SinhVienId IS NULL THROW 51007, N'Không tìm thấy ghi danh trong lớp cũ.', 1;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.LopHocPhan cu WITH (HOLDLOCK)
            JOIN dbo.LopHocPhan moi WITH (UPDLOCK, HOLDLOCK)
              ON moi.MonHocId = cu.MonHocId AND moi.HocKyId = cu.HocKyId
            WHERE cu.Id = @LopCuId AND moi.Id = @LopMoiId AND cu.Id <> moi.Id
        )
            THROW 51008, N'Hãy chọn lớp khác cùng môn và cùng học kỳ.', 1;
        IF EXISTS (SELECT 1 FROM dbo.KetQua WITH (UPDLOCK, HOLDLOCK) WHERE GhiDanhId = @GhiDanhId)
            THROW 51009, N'Không thể chuyển sinh viên đã có điểm.', 1;

        DELETE dbo.GhiDanh WHERE Id = @GhiDanhId;
        -- Nếu lớp mới hết chỗ hoặc SV đã ngừng học, ROLLBACK khôi phục cả mã ghi danh cũ.
        EXEC dbo.usp_GhiDanhSinhVien @SinhVienId, @LopMoiId;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
