-- TV1 · Giao dịch (Murach ch. 16) + thủ tục (ch. 15).
CREATE PROCEDURE dbo.usp_ChuyenLop
    @MaSinhVien NVARCHAR(20),
    @MaHocKy NVARCHAR(20),
    @MaLopCu NVARCHAR(20),
    @MaLopMoi NVARCHAR(20)
AS
BEGIN
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.GhiDanh WITH (UPDLOCK, HOLDLOCK)
                       WHERE MaSinhVien = @MaSinhVien AND MaHocKy = @MaHocKy AND MaLopHocPhan = @MaLopCu)
            THROW 51007, N'Không tìm thấy ghi danh trong lớp cũ.', 1;

        -- Hai lớp phải đang mở, khác nhau, cùng môn và cùng học kỳ.
        IF NOT EXISTS (
            SELECT 1
            FROM dbo.LopHocPhan cu WITH (HOLDLOCK)
            JOIN dbo.LopHocPhan moi WITH (UPDLOCK, HOLDLOCK)
              ON moi.MaMonHoc = cu.MaMonHoc AND moi.MaHocKy = cu.MaHocKy
            WHERE cu.MaHocKy = @MaHocKy AND cu.MaLopHocPhan = @MaLopCu
              AND moi.MaLopHocPhan = @MaLopMoi
              AND cu.TrangThai = N'dang_mo'
              AND moi.TrangThai = N'dang_mo'
              AND cu.MaLopHocPhan <> moi.MaLopHocPhan)
            THROW 51008, N'Cả hai lớp phải đang mở, khác nhau, cùng môn và cùng học kỳ.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.KetQuaHocTap WITH (UPDLOCK, HOLDLOCK)
            WHERE MaSinhVien = @MaSinhVien AND MaHocKy = @MaHocKy AND MaLopHocPhan = @MaLopCu)
            THROW 51009, N'Không thể chuyển sinh viên đã có điểm.', 1;

        -- Xóa lượt cũ trước để TV4 không thấy trùng môn; nếu lỗi, ROLLBACK trả lại.
        DELETE dbo.GhiDanh WHERE MaSinhVien = @MaSinhVien AND MaHocKy = @MaHocKy AND MaLopHocPhan = @MaLopCu;
        EXEC dbo.usp_GhiDanhSinhVien @MaSinhVien, @MaHocKy, @MaLopMoi;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
