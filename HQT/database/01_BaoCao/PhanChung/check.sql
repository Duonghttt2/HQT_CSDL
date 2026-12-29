-- sqlcmd -b -S .\SQLEXPRESS -E -d QLSV_BTL -i database/01_BaoCao/PhanChung/check.sql
SET XACT_ABORT ON;
IF DB_NAME() <> N'QLSV_BTL' OR
   (SELECT COUNT(*) FROM sys.tables WHERE is_ms_shipped=0 AND name <> 'sysdiagrams') <> 14
    THROW 51999, N'Cần QLSV_BTL với 14 bảng.', 1;
EXEC sys.sp_set_session_context N'MaTaiKhoan', N'daotao';
EXECUTE AS USER='ud_daotao';
BEGIN TRAN;
EXEC dbo.usp_XepLop 'chuyen','2026-HK1','CSDL-01','SV240001','CSDL-02';
EXEC dbo.usp_XepLop 'cho','2026-HK1','CSDL-02','SV240100';
EXEC dbo.usp_XepLop 'go','2026-HK1','CSDL-02','SV240001';
EXEC dbo.usp_XepLop 'ghi_danh','2026-HK1','CSDL-02','SV240100';
IF NOT EXISTS (SELECT 1 FROM dbo.DanhSachCho WHERE MaSinhVien='SV240100' AND TrangThai='da_ghi_danh')
    OR NOT EXISTS (SELECT 1 FROM dbo.LichSuGhiDanh WHERE MaSinhVien='SV240001' AND MaLopMoi='CSDL-02' AND MaTaiKhoan='daotao')
    THROW 51999, N'Sai danh sách chờ hoặc lịch sử.', 1;
EXEC dbo.usp_LuuLop '2026-HK1','TEST','CSDL','GV01',1,30,'dang_mo','A101',8,1,3,'2026-09-01','2026-12-31',1;
ROLLBACK;
BEGIN TRY
    BEGIN TRAN;
    EXEC dbo.usp_XepLop 'ghi_danh','2026-HK1','CSDL-02','SV240100';
    EXEC dbo.usp_XepLop 'chuyen','2026-HK1','CSDL-01','SV240001','CSDL-02';
    THROW 51999, N'Không chặn chuyển vào lớp đầy.', 1;
END TRY
BEGIN CATCH
    IF ERROR_NUMBER()<>51101 THROW;
END CATCH;
IF NOT EXISTS (SELECT 1 FROM dbo.GhiDanh WHERE MaSinhVien='SV240001' AND MaLopHocPhan='CSDL-01')
    THROW 51999, N'Mất ghi danh sau khi chuyển thất bại.', 1;
BEGIN TRY
    BEGIN TRAN;
    EXEC dbo.usp_LuuLop '2026-HK1','TEST','CSDL','GV01',1,30,'dang_mo','A101',2,1,3,'2026-09-01','2026-12-31',1;
    THROW 51999, N'Không chặn trùng phòng.', 1;
END TRY
BEGIN CATCH
    IF ERROR_NUMBER()<>51210 THROW;
END CATCH;
REVERT;
