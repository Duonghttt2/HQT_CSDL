CREATE PROCEDURE dbo.usp_LuuLop
    @MaHocKy NVARCHAR(20), @MaLopHocPhan NVARCHAR(20), @MaMonHoc NVARCHAR(20),
    @MaGiangVien NVARCHAR(20), @SiSoToiThieu INT, @SiSoToiDa INT, @TrangThai NVARCHAR(20),
    @MaPhong NVARCHAR(20), @Thu INT, @TietBatDau INT, @TietKetThuc INT,
    @TuNgay DATE, @DenNgay DATE, @TaoMoi BIT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @cu NVARCHAR(20), @monCu NVARCHAR(20), @siSo INT=0, @lich INT, @lock INT;
    BEGIN TRY
        BEGIN TRAN;
        EXEC @lock=sys.sp_getapplock @Resource='UniDesk.Lop', @LockMode='Exclusive', @LockTimeout=5000;
        IF @lock<0 THROW 51100, N'Hệ thống bận, vui lòng thử lại.', 1;
        SELECT @cu=TrangThai,@monCu=MaMonHoc,@siSo=SiSo FROM dbo.vw_LopHocPhan
        WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan;
        IF @TaoMoi=1 AND @cu IS NOT NULL THROW 51201, N'Mã lớp đã tồn tại trong học kỳ.', 1;
        IF @TaoMoi=0 AND @cu IS NULL THROW 51202, N'Lớp không tồn tại.', 1;
        IF @TaoMoi IS NULL OR NULLIF(TRIM(@MaLopHocPhan),'') IS NULL OR @TrangThai IS NULL
           OR @TrangThai NOT IN ('dang_mo','da_khoa','da_huy','ket_thuc')
           OR @cu IN ('da_huy','ket_thuc') OR (@TaoMoi=1 AND @TrangThai<>'dang_mo')
           OR (@TrangThai='ket_thuc' AND @cu<>'da_khoa')
            THROW 51203, N'Chỉ tạo lớp đang mở. Khóa lớp trước khi kết thúc. Lớp đã hủy hoặc kết thúc không thể sửa.', 1;
        IF @SiSoToiThieu IS NULL OR @SiSoToiDa IS NULL OR @SiSoToiThieu NOT BETWEEN 1 AND @SiSoToiDa
           OR @siSo>@SiSoToiDa OR (@TrangThai IN ('da_khoa','ket_thuc') AND @siSo<@SiSoToiThieu)
            THROW 51204, N'Sĩ số không phù hợp với giới hạn của lớp.', 1;
        IF (@TrangThai='da_huy' OR @MaMonHoc<>@monCu) AND (@siSo>0 OR EXISTS (
            SELECT 1 FROM dbo.DanhSachCho WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan AND TrangThai='dang_cho'))
            THROW 51205, N'Không hủy hoặc đổi môn khi còn sinh viên ghi danh hoặc chờ.', 1;
        IF @TrangThai='ket_thuc' AND EXISTS (SELECT 1 FROM dbo.DanhSachCho
            WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan AND TrangThai='dang_cho')
            THROW 51206, N'Hãy mở lại lớp và xử lý danh sách chờ trước khi kết thúc.', 1;
        IF @Thu IS NULL OR @Thu NOT BETWEEN 2 AND 8 OR @TietBatDau IS NULL OR @TietKetThuc IS NULL
           OR @TietBatDau NOT BETWEEN 1 AND @TietKetThuc OR @TietKetThuc>24 OR @TuNgay>@DenNgay
           OR DATEDIFF(DAY,@TuNgay,@DenNgay)<((@Thu-2-DATEDIFF(DAY,'19000101',@TuNgay)%7+7)%7)
           OR NOT EXISTS (SELECT 1 FROM dbo.HocKy WHERE MaHocKy=@MaHocKy
                          AND @TuNgay>=NgayBatDau AND @DenNgay<=NgayKetThuc)
            THROW 51207, N'Lịch học không hợp lệ hoặc ngoài học kỳ.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.GiangVienMonHoc gm JOIN dbo.GiangVien g ON gm.MaGiangVien=g.MaGiangVien
            WHERE gm.MaGiangVien=@MaGiangVien AND gm.MaMonHoc=@MaMonHoc AND g.TrangThai='dang_day')
            THROW 51208, N'Giảng viên không giảng dạy hoặc không có chuyên môn phù hợp.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.PhongHoc WHERE MaPhong=@MaPhong
                       AND SucChua>=@SiSoToiDa AND TrangThai='hoat_dong')
            THROW 51209, N'Phòng không hoạt động hoặc không đủ sức chứa.', 1;
        SELECT @lich=MIN(MaLichHoc) FROM dbo.LichHoc WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan;
        IF @TaoMoi=1
            INSERT dbo.LopHocPhan (MaHocKy,MaLopHocPhan,MaMonHoc,MaGiangVien,SiSoToiThieu,SiSoToiDa,TrangThai)
            VALUES (@MaHocKy,@MaLopHocPhan,@MaMonHoc,@MaGiangVien,@SiSoToiThieu,@SiSoToiDa,@TrangThai);
        ELSE
            UPDATE dbo.LopHocPhan SET MaMonHoc=@MaMonHoc,MaGiangVien=@MaGiangVien,
                SiSoToiThieu=@SiSoToiThieu,SiSoToiDa=@SiSoToiDa,TrangThai=@TrangThai
            WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan;
        IF @lich IS NULL
            INSERT dbo.LichHoc (MaHocKy,MaLopHocPhan,MaPhong,Thu,TietBatDau,TietKetThuc,TuNgay,DenNgay)
            VALUES (@MaHocKy,@MaLopHocPhan,@MaPhong,@Thu,@TietBatDau,@TietKetThuc,@TuNgay,@DenNgay);
        ELSE
            UPDATE dbo.LichHoc SET MaPhong=@MaPhong,Thu=@Thu,TietBatDau=@TietBatDau,
                TietKetThuc=@TietKetThuc,TuNgay=@TuNgay,DenNgay=@DenNgay WHERE MaLichHoc=@lich;
        IF @TrangThai IN ('dang_mo','da_khoa')
        BEGIN
            DECLARE @trung TABLE (MaHocKy NVARCHAR(20), MaLopHocPhan NVARCHAR(20), phong BIT, gv BIT);
            INSERT @trung
            SELECT t.MaHocKy,t.MaLopHocPhan,IIF(t.MaPhong=h.MaPhong,1,0),IIF(t.MaGiangVien=@MaGiangVien,1,0)
            FROM dbo.LichHoc h CROSS APPLY dbo.fn_TrungLich(h.Thu,h.TietBatDau,h.TietKetThuc,h.TuNgay,h.DenNgay) t
            WHERE h.MaHocKy=@MaHocKy AND h.MaLopHocPhan=@MaLopHocPhan AND h.MaLichHoc<>t.MaLichHoc;
            IF EXISTS (SELECT 1 FROM @trung WHERE phong=1) THROW 51210, N'Trùng lịch phòng học.', 1;
            IF EXISTS (SELECT 1 FROM @trung WHERE gv=1) THROW 51211, N'Trùng lịch giảng viên.', 1;
            IF EXISTS (SELECT 1 FROM @trung t JOIN dbo.GhiDanh g ON g.MaHocKy=t.MaHocKy AND g.MaLopHocPhan=t.MaLopHocPhan
                       JOIN dbo.GhiDanh s ON s.MaSinhVien=g.MaSinhVien
                       WHERE s.MaHocKy=@MaHocKy AND s.MaLopHocPhan=@MaLopHocPhan)
                THROW 51212, N'Trùng lịch học của sinh viên đã ghi danh.', 1;
        END;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
