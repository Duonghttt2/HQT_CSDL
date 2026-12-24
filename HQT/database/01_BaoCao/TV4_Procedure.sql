-- TV4 · Thủ tục (Murach ch. 15) + khóa khi ghi danh đồng thời (ch. 16).
CREATE PROCEDURE dbo.usp_GhiDanhSinhVien
    @MaSinhVien NVARCHAR(20),
    @MaHocKy NVARCHAR(20),
    @MaLopHocPhan NVARCHAR(20)
AS
BEGIN
    -- Khi được TV1 gọi, giao dịch ngoài quyết định COMMIT hoặc ROLLBACK.
    DECLARE @TuMo BIT = CASE WHEN @@TRANCOUNT = 0 THEN 1 ELSE 0 END;
    DECLARE @TrangThai NVARCHAR(20), @MaMonHoc NVARCHAR(20), @SiSoToiDa INT;

    BEGIN TRY
        IF @TuMo = 1 BEGIN TRANSACTION;

        -- Khóa dòng sinh viên để hai yêu cầu đồng thời không cùng ghi danh một môn/kỳ.
        IF NOT EXISTS (
            SELECT 1
            FROM dbo.SinhVien WITH (UPDLOCK, HOLDLOCK)
            WHERE MaSinhVien = @MaSinhVien AND TrangThaiHocTap = N'dang_hoc')
            THROW 51003, N'Hãy chọn sinh viên đang học.', 1;

        -- Khóa dòng lớp để hai sinh viên không cùng lấy chỗ cuối.
        SELECT @TrangThai = TrangThai, @MaMonHoc = MaMonHoc,
               @SiSoToiDa = SiSoToiDa
        FROM dbo.LopHocPhan WITH (UPDLOCK, HOLDLOCK)
        WHERE MaHocKy = @MaHocKy AND MaLopHocPhan = @MaLopHocPhan;

        IF @MaMonHoc IS NULL
            THROW 51004, N'Không tìm thấy lớp học phần.', 1;

        IF @TrangThai <> N'dang_mo'
            THROW 51016, N'Lớp đã đóng ghi danh.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.GhiDanh gd
            JOIN dbo.LopHocPhan l ON l.MaHocKy = gd.MaHocKy AND l.MaLopHocPhan = gd.MaLopHocPhan
            WHERE gd.MaSinhVien = @MaSinhVien
              AND l.MaMonHoc = @MaMonHoc
              AND l.MaHocKy = @MaHocKy)
            THROW 51005, N'Sinh viên đã học môn này trong cùng học kỳ.', 1;

        IF (SELECT COUNT(*) FROM dbo.GhiDanh WHERE MaHocKy = @MaHocKy AND MaLopHocPhan = @MaLopHocPhan) >= @SiSoToiDa
            THROW 51006, N'Lớp đã hết chỗ.', 1;

        INSERT dbo.GhiDanh (MaSinhVien, MaHocKy, MaLopHocPhan)
        VALUES (@MaSinhVien, @MaHocKy, @MaLopHocPhan);

        IF @TuMo = 1 COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @TuMo = 1 AND XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO
