-- setup.js chạy tệp này trong cùng giao dịch với các view và phân quyền.
ALTER TABLE dbo.SinhVien ADD NganhId INT NULL;
GO

-- Dùng ngành của lớp cũ, vì mã lớp và mã ngành có thể khác nhau.
UPDATE s SET NganhId = l.NganhId
FROM dbo.SinhVien s JOIN dbo.LopHanhChinh l ON l.LopHanhChinhId = s.LopHanhChinhId;
GO

ALTER TABLE dbo.SinhVien ALTER COLUMN NganhId INT NOT NULL;
ALTER TABLE dbo.SinhVien ADD CONSTRAINT FK_SinhVien_Nganh
    FOREIGN KEY (NganhId) REFERENCES dbo.Nganh(NganhId);
DROP INDEX IF EXISTS IX_SinhVien_LopHanhChinhId ON dbo.SinhVien;
ALTER TABLE dbo.SinhVien DROP CONSTRAINT FK_SinhVien_LopHanhChinh;
ALTER TABLE dbo.SinhVien DROP COLUMN LopHanhChinhId;
DROP TABLE dbo.LopHanhChinh;
DROP TABLE IF EXISTS dbo.NganhMonHoc;
GO
