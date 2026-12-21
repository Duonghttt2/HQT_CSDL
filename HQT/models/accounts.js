'use strict';

async function findAccount(query, { id = null, username = '' }) {
  const [rows] = await query(`
    SELECT t.TaiKhoanId AS id, t.TenDangNhap AS username, t.VaiTro AS role,
           CASE WHEN @id IS NULL THEN t.MatKhauHash END AS hash,
           g.GiangVienId AS giangVienId, g.HoTen AS hoTen, g.MaGiangVien AS maGiangVien
    FROM dbo.TaiKhoan t JOIN dbo.GiangVien g ON g.TaiKhoanId = t.TaiKhoanId
    WHERE (t.TaiKhoanId = @id OR (@id IS NULL AND t.TenDangNhap = @username))
      AND t.BiKhoa = 0 AND (t.ThoiDiemHetKhoa IS NULL OR t.ThoiDiemHetKhoa <= SYSUTCDATETIME());`, { id, username });
  return rows[0];
}

async function recordLogin(query, id, success) {
  const [rows] = await query(`
    UPDATE dbo.TaiKhoan
    SET ThoiDiemHetKhoa = CASE WHEN @success = 0 AND SoLanDangNhapSai >= 4 THEN DATEADD(MINUTE, 15, SYSUTCDATETIME()) END,
        SoLanDangNhapSai = CASE WHEN @success = 1 OR SoLanDangNhapSai >= 4 THEN 0 ELSE SoLanDangNhapSai + 1 END
    OUTPUT inserted.ThoiDiemHetKhoa
    WHERE TaiKhoanId = @id AND BiKhoa = 0 AND (ThoiDiemHetKhoa IS NULL OR ThoiDiemHetKhoa <= SYSUTCDATETIME());`, { id, success });
  return rows[0]?.ThoiDiemHetKhoa === null;
}

async function list(query) {
  const [rows] = await query(`
    SELECT t.TaiKhoanId AS id, t.TenDangNhap AS username, t.VaiTro AS role, t.BiKhoa AS locked,
           CAST(CASE WHEN t.ThoiDiemHetKhoa > SYSUTCDATETIME() THEN 1 ELSE 0 END AS BIT) AS tempLocked,
           g.MaGiangVien AS maGiangVien, g.HoTen AS hoTen, g.Email AS email, g.KhoaId AS khoaId
    FROM dbo.TaiKhoan t LEFT JOIN dbo.GiangVien g ON g.TaiKhoanId = t.TaiKhoanId
    ORDER BY t.TenDangNhap;`);
  return rows;
}

async function create(query, account) {
  const [rows] = await query(`
    BEGIN TRANSACTION;
    INSERT dbo.TaiKhoan (TenDangNhap, MatKhauHash, VaiTro) VALUES (@username, @hash, @role);
    DECLARE @id INT = SCOPE_IDENTITY();
    INSERT dbo.GiangVien (MaGiangVien, HoTen, Email, TaiKhoanId, KhoaId) VALUES (@ma, @hoTen, @email, @id, @khoaId);
    COMMIT TRANSACTION;
    SELECT @id AS id;`, account);
  return rows[0].id;
}

async function lock(query, id, locked) {
  const [rows] = await query(`
    UPDATE dbo.TaiKhoan SET BiKhoa = @locked, SoLanDangNhapSai = 0, ThoiDiemHetKhoa = NULL
    OUTPUT inserted.TaiKhoanId WHERE TaiKhoanId = @id;`, { id, locked });
  return rows.length > 0;
}

async function faculties(query) {
  const [rows] = await query('SELECT KhoaId AS id, TenKhoa AS text FROM dbo.Khoa ORDER BY TenKhoa;');
  return rows;
}

async function assignFaculty(query, id, khoaId) {
  const [rows] = await query(`
    UPDATE dbo.GiangVien SET KhoaId = @khoaId OUTPUT inserted.GiangVienId WHERE TaiKhoanId = @id;`, { id, khoaId });
  return rows.length > 0;
}

module.exports = { faculties, assignFaculty, findAccount, recordLogin, list, create, lock };
