'use strict';

async function findAccount(query, { id = null, username = '' }) {
  const [rows] = await query(`
    SELECT t.MaTaiKhoan AS id, t.MaTaiKhoan AS username, t.VaiTro AS role,
           CASE WHEN @id IS NULL THEN t.MatKhauHash END AS hash,
           g.MaGiangVien AS maGiangVien, g.HoTen AS hoTen
    FROM dbo.TaiKhoan t JOIN dbo.GiangVien g ON g.MaTaiKhoan = t.MaTaiKhoan
    WHERE (t.MaTaiKhoan = @id OR (@id IS NULL AND t.MaTaiKhoan = @username))
      AND t.BiKhoa = 0 AND (t.ThoiDiemHetKhoa IS NULL OR t.ThoiDiemHetKhoa <= SYSUTCDATETIME());`, { id, username });
  return rows[0];
}

async function recordLogin(query, id, success) {
  const [rows] = await query(`
    UPDATE dbo.TaiKhoan
    SET ThoiDiemHetKhoa = CASE WHEN @success = 0 AND SoLanDangNhapSai >= 4 THEN DATEADD(MINUTE, 15, SYSUTCDATETIME()) END,
        SoLanDangNhapSai = CASE WHEN @success = 1 OR SoLanDangNhapSai >= 4 THEN 0 ELSE SoLanDangNhapSai + 1 END
    OUTPUT inserted.ThoiDiemHetKhoa
    WHERE MaTaiKhoan = @id AND BiKhoa = 0 AND (ThoiDiemHetKhoa IS NULL OR ThoiDiemHetKhoa <= SYSUTCDATETIME());`, { id, success });
  return rows[0]?.ThoiDiemHetKhoa === null;
}

async function list(query) {
  const [rows] = await query(`
    SELECT t.MaTaiKhoan AS id, t.MaTaiKhoan AS username, t.VaiTro AS role, t.BiKhoa AS locked,
           CAST(CASE WHEN t.ThoiDiemHetKhoa > SYSUTCDATETIME() THEN 1 ELSE 0 END AS BIT) AS tempLocked,
           g.MaGiangVien AS maGiangVien, g.HoTen AS hoTen, g.Email AS email, g.MaKhoa AS maKhoa
    FROM dbo.TaiKhoan t LEFT JOIN dbo.GiangVien g ON g.MaTaiKhoan = t.MaTaiKhoan
    ORDER BY t.MaTaiKhoan;`);
  return rows;
}

async function create(query, account) {
  const [rows] = await query(`
    BEGIN TRANSACTION;
    INSERT dbo.TaiKhoan (MaTaiKhoan, MatKhauHash, VaiTro) VALUES (@username, @hash, @role);
    INSERT dbo.GiangVien (MaGiangVien, HoTen, Email, MaTaiKhoan, MaKhoa) VALUES (@ma, @hoTen, @email, @username, @maKhoa);
    COMMIT TRANSACTION;
    SELECT @username AS id;`, account);
  return rows[0].id;
}

async function lock(query, id, locked) {
  const [rows] = await query(`
    UPDATE dbo.TaiKhoan SET BiKhoa = @locked, SoLanDangNhapSai = 0, ThoiDiemHetKhoa = NULL
    OUTPUT inserted.MaTaiKhoan WHERE MaTaiKhoan = @id;`, { id, locked });
  return rows[0]?.MaTaiKhoan;
}

async function faculties(query) {
  const [rows] = await query('SELECT MaKhoa AS id, TenKhoa AS text FROM dbo.Khoa ORDER BY TenKhoa;');
  return rows;
}

async function assignFaculty(query, id, maKhoa) {
  const [rows] = await query(`
    UPDATE dbo.GiangVien SET MaKhoa = @maKhoa OUTPUT inserted.MaGiangVien WHERE MaTaiKhoan = @id;`, { id, maKhoa });
  return rows.length > 0;
}

module.exports = { faculties, assignFaculty, findAccount, recordLogin, list, create, lock };
