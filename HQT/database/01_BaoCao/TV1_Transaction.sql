CREATE PROCEDURE dbo.usp_XepLop
    @HanhDong NVARCHAR(20), @MaHocKy NVARCHAR(20), @MaLopHocPhan NVARCHAR(20),
    @MaSinhVien NVARCHAR(20), @MaLopMoi NVARCHAR(20)=NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @actor NVARCHAR(50)=CONVERT(NVARCHAR(50),SESSION_CONTEXT(N'MaTaiKhoan')),
            @dich NVARCHAR(20)=CASE WHEN @HanhDong='chuyen' THEN @MaLopMoi ELSE @MaLopHocPhan END,
            @mon NVARCHAR(20), @siSo INT, @max INT, @tinChi INT, @lock INT;
    BEGIN TRY
        BEGIN TRAN;
        -- Cùng khóa với sửa lịch: kiểm tra chỗ trống và lịch trên cùng một trạng thái.
        EXEC @lock=sys.sp_getapplock @Resource='UniDesk.Lop', @LockMode='Exclusive', @LockTimeout=5000;
        IF @lock<0 THROW 51100, N'Hệ thống bận, vui lòng thử lại.', 1;
        IF NOT EXISTS (SELECT 1 FROM dbo.TaiKhoan WHERE MaTaiKhoan=@actor AND VaiTro='daotao' AND BiKhoa=0)
            THROW 51102, N'Tài khoản đào tạo không hợp lệ.', 1;
        IF @HanhDong IS NULL OR @HanhDong NOT IN ('ghi_danh','go','chuyen','cho','huy_cho')
            THROW 51103, N'Thao tác không hợp lệ.', 1;
        SELECT @tinChi=SoTinChiToiDa FROM dbo.HocKy
        WHERE MaHocKy=@MaHocKy AND CONVERT(DATE,GETDATE()) BETWEEN BatDauGhiDanh AND KetThucGhiDanh;
        IF @tinChi IS NULL THROW 51104, N'Ngoài thời gian ghi danh của học kỳ.', 1;
        SELECT @mon=MaMonHoc,@siSo=SiSo,@max=SiSoToiDa FROM dbo.vw_LopHocPhan
        WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@dich AND TrangThai='dang_mo';
        IF @mon IS NULL THROW 51105, N'Lớp không tồn tại hoặc không mở ghi danh.', 1;
        IF @HanhDong='chuyen' AND (@MaLopHocPhan=@dich OR NOT EXISTS (
            SELECT 1 FROM dbo.LopHocPhan WHERE MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan
              AND MaMonHoc=@mon AND TrangThai='dang_mo'))
            THROW 51106, N'Chỉ chuyển giữa hai lớp đang mở cùng môn.', 1;

        IF @HanhDong IN ('go','chuyen')
        BEGIN
            DELETE dbo.GhiDanh WHERE MaSinhVien=@MaSinhVien AND MaHocKy=@MaHocKy AND MaLopHocPhan=@MaLopHocPhan;
            IF @@ROWCOUNT=0 THROW 51107, N'Sinh viên chưa ghi danh lớp này.', 1;
        END;
        IF @HanhDong='huy_cho'
        BEGIN
            UPDATE dbo.DanhSachCho SET TrangThai='da_huy'
            WHERE MaSinhVien=@MaSinhVien AND MaHocKy=@MaHocKy AND MaLopHocPhan=@dich AND TrangThai='dang_cho';
            IF @@ROWCOUNT=0 THROW 51108, N'Sinh viên không có trong danh sách chờ.', 1;
        END;
        IF @HanhDong IN ('ghi_danh','chuyen','cho')
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM dbo.SinhVien WITH (UPDLOCK)
                           WHERE MaSinhVien=@MaSinhVien AND TrangThaiHocTap='dang_hoc')
                THROW 51109, N'Sinh viên không tồn tại hoặc không đang học.', 1;
            IF EXISTS (SELECT 1 FROM dbo.GhiDanh g JOIN dbo.LopHocPhan l
                       ON l.MaHocKy=g.MaHocKy AND l.MaLopHocPhan=g.MaLopHocPhan
                       WHERE g.MaSinhVien=@MaSinhVien AND g.MaHocKy=@MaHocKy AND l.MaMonHoc=@mon)
                THROW 51110, N'Sinh viên đã ghi danh môn này trong học kỳ.', 1;
            IF (SELECT COALESCE(SUM(m.SoTinChi),0) FROM dbo.GhiDanh g JOIN dbo.LopHocPhan l
                ON l.MaHocKy=g.MaHocKy AND l.MaLopHocPhan=g.MaLopHocPhan
                JOIN dbo.MonHoc m ON m.MaMonHoc=l.MaMonHoc
                WHERE g.MaSinhVien=@MaSinhVien AND g.MaHocKy=@MaHocKy)
                + (SELECT SoTinChi FROM dbo.MonHoc WHERE MaMonHoc=@mon)>@tinChi
                THROW 51111, N'Vượt số tín chỉ tối đa của học kỳ.', 1;
            IF EXISTS (SELECT 1 FROM dbo.LichHoc h
                CROSS APPLY dbo.fn_TrungLich(h.Thu,h.TietBatDau,h.TietKetThuc,h.TuNgay,h.DenNgay) t
                JOIN dbo.GhiDanh g ON g.MaHocKy=t.MaHocKy AND g.MaLopHocPhan=t.MaLopHocPhan
                WHERE h.MaHocKy=@MaHocKy AND h.MaLopHocPhan=@dich AND g.MaSinhVien=@MaSinhVien)
                THROW 51112, N'Sinh viên bị trùng lịch học.', 1;
            IF @HanhDong='cho'
            BEGIN
                IF @siSo<@max THROW 51113, N'Lớp còn chỗ, hãy ghi danh trực tiếp.', 1;
                IF EXISTS (SELECT 1 FROM dbo.DanhSachCho WHERE MaSinhVien=@MaSinhVien
                           AND MaHocKy=@MaHocKy AND MaLopHocPhan=@dich AND TrangThai='dang_cho')
                    THROW 51114, N'Sinh viên đã có trong danh sách chờ.', 1;
                UPDATE dbo.DanhSachCho SET TrangThai='dang_cho', ThoiDiemDangKy=SYSUTCDATETIME()
                WHERE MaSinhVien=@MaSinhVien AND MaHocKy=@MaHocKy AND MaLopHocPhan=@dich;
                IF @@ROWCOUNT=0 INSERT dbo.DanhSachCho (MaSinhVien,MaHocKy,MaLopHocPhan)
                    VALUES (@MaSinhVien,@MaHocKy,@dich);
            END
            ELSE
            BEGIN
                IF @siSo>=@max THROW 51101, N'Lớp đã đủ sĩ số.', 1;
                INSERT dbo.GhiDanh (MaSinhVien,MaHocKy,MaLopHocPhan) VALUES (@MaSinhVien,@MaHocKy,@dich);
                UPDATE dbo.DanhSachCho SET TrangThai='da_ghi_danh'
                WHERE MaSinhVien=@MaSinhVien AND MaHocKy=@MaHocKy AND MaLopHocPhan=@dich AND TrangThai='dang_cho';
            END;
        END;
        INSERT dbo.LichSuGhiDanh (MaSinhVien,MaHocKy,MaLopCu,MaLopMoi,HanhDong,MaTaiKhoan)
        VALUES (@MaSinhVien,@MaHocKy,CASE WHEN @HanhDong IN ('go','chuyen','huy_cho') THEN @MaLopHocPhan END,
                CASE WHEN @HanhDong IN ('ghi_danh','chuyen','cho') THEN @dich END,@HanhDong,@actor);
        COMMIT;
    END TRY
    BEGIN CATCH
        IF XACT_STATE()<>0 ROLLBACK;
        THROW;
    END CATCH;
END;
GO
