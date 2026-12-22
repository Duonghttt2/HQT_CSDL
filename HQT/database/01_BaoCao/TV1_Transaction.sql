-- TV1 · Giao dịch (Murach ch. 16) + thủ tục (ch. 15).
CREATE PROCEDURE dbo.usp_ChuyenLop
    @GhiDanhId INT,
    @LopCuId INT,
    @LopMoiId INT
AS
BEGIN
    DECLARE @SinhVienId INT;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- Khóa lượt ghi danh cũ trong suốt giao dịch.
        SELECT @SinhVienId = SinhVienId
        FROM dbo.GhiDanh WITH (UPDLOCK, HOLDLOCK)
        WHERE GhiDanhId = @GhiDanhId AND LopHocPhanId = @LopCuId;

        IF @SinhVienId IS NULL
            THROW 51007, N'Không tìm thấy ghi danh trong lớp cũ.', 1;

        -- Hai lớp phải đang mở, khác nhau, cùng môn và cùng học kỳ.
        IF NOT EXISTS (
            SELECT 1
            FROM dbo.LopHocPhan cu WITH (HOLDLOCK)
            JOIN dbo.LopHocPhan moi WITH (UPDLOCK, HOLDLOCK)
              ON moi.MonHocId = cu.MonHocId AND moi.HocKyId = cu.HocKyId
            WHERE cu.LopHocPhanId = @LopCuId
              AND moi.LopHocPhanId = @LopMoiId
              AND cu.TrangThai = N'dang_mo'
              AND moi.TrangThai = N'dang_mo'
              AND cu.LopHocPhanId <> moi.LopHocPhanId)
            THROW 51008, N'Cả hai lớp phải đang mở, khác nhau, cùng môn và cùng học kỳ.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.KetQuaHocTap WITH (UPDLOCK, HOLDLOCK)
            WHERE GhiDanhId = @GhiDanhId)
            THROW 51009, N'Không thể chuyển sinh viên đã có điểm.', 1;

        -- Xóa lượt cũ trước để TV4 không thấy trùng môn; nếu lỗi, ROLLBACK trả lại.
        DELETE dbo.GhiDanh WHERE GhiDanhId = @GhiDanhId;
        EXEC dbo.usp_GhiDanhSinhVien @SinhVienId, @LopMoiId;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
