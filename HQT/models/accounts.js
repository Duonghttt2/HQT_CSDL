'use strict';

async function findAccount(query, { id = null, username = '' }) {
  const [rows] = await query(`
    SELECT t.Id AS id, t.TenDangNhap AS username, t.VaiTro AS role,
           CASE WHEN @id IS NULL THEN t.MatKhauHash END AS hash,
           g.Id AS giangVienId, g.HoTen AS hoTen, g.Ma AS maGiangVien
    FROM dbo.TaiKhoan t JOIN dbo.GiangVien g ON g.TaiKhoanId = t.Id
    WHERE (t.Id = @id OR (@id IS NULL AND t.TenDangNhap = @username))
      AND t.BiKhoa = 0 AND (t.KhoaDen IS NULL OR t.KhoaDen <= SYSUTCDATETIME());`, { id, username });
  return rows[0];
}

async function recordLogin(query, id, success) {
  const [rows] = await query(`
    UPDATE dbo.TaiKhoan
    SET KhoaDen = CASE WHEN @success = 0 AND SoLanSai >= 4 THEN DATEADD(MINUTE, 15, SYSUTCDATETIME()) END,
        SoLanSai = CASE WHEN @success = 1 OR SoLanSai >= 4 THEN 0 ELSE SoLanSai + 1 END
    OUTPUT inserted.KhoaDen
    WHERE Id = @id AND BiKhoa = 0 AND (KhoaDen IS NULL OR KhoaDen <= SYSUTCDATETIME());`, { id, success });
  return rows[0]?.KhoaDen === null;
}

async function list(query) {
  const [rows] = await query(`
    SELECT t.Id AS id, t.TenDangNhap AS username, t.VaiTro AS role, t.BiKhoa AS locked,
           CAST(CASE WHEN t.KhoaDen > SYSUTCDATETIME() THEN 1 ELSE 0 END AS BIT) AS tempLocked,
           g.Ma AS maGiangVien, g.HoTen AS hoTen, g.Email AS email
    FROM dbo.TaiKhoan t LEFT JOIN dbo.GiangVien g ON g.TaiKhoanId = t.Id
    ORDER BY t.TenDangNhap;`);
  return rows;
}

async function create(query, account) {
  const [rows] = await query(`
    BEGIN TRANSACTION;
    INSERT dbo.TaiKhoan (TenDangNhap, MatKhauHash, VaiTro) VALUES (@username, @hash, @role);
    DECLARE @id INT = SCOPE_IDENTITY();
    INSERT dbo.GiangVien (Ma, HoTen, Email, TaiKhoanId) VALUES (@ma, @hoTen, @email, @id);
    COMMIT TRANSACTION;
    SELECT @id AS id;`, account);
  return rows[0].id;
}

async function lock(query, id, locked) {
  const [rows] = await query(`
    UPDATE dbo.TaiKhoan SET BiKhoa = @locked, SoLanSai = 0, KhoaDen = NULL
    OUTPUT inserted.Id WHERE Id = @id;`, { id, locked });
  return rows.length > 0;
}

module.exports = { findAccount, recordLogin, list, create, lock };
