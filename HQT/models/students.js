'use strict';

async function groups(query) {
  const [rows] = await query('SELECT Id AS id, Ma AS ma, Ten AS ten FROM dbo.LopHanhChinh ORDER BY Ma;');
  return rows;
}

async function find(query, { id = null, q = '', group = null }) {
  const [rows] = await query(`
    SELECT s.Id AS id, s.MaSinhVien AS maSinhVien, s.HoTen AS hoTen, s.Email AS email,
           CONVERT(CHAR(10), s.NgaySinh, 23) AS ngaySinh, s.DangHoc AS dangHoc,
           s.LopHanhChinhId AS lopHanhChinhId, l.Ma + N' · ' + l.Ten AS lopHanhChinh
    FROM dbo.SinhVien s JOIN dbo.LopHanhChinh l ON l.Id = s.LopHanhChinhId
    WHERE (@id IS NULL OR s.Id = @id) AND (@groupId IS NULL OR l.Id = @groupId)
      AND (@q = N'' OR CHARINDEX(@q, s.MaSinhVien) > 0 OR CHARINDEX(@q, s.HoTen) > 0)
    ORDER BY s.MaSinhVien;`, { id, q, groupId: group });
  return rows;
}

async function save(query, student) {
  const [rows] = await query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.LopHanhChinh WHERE Id = @lop)
        THROW 51010, N'Lớp hành chính không tồn tại.', 1;
    IF @id IS NULL
        INSERT dbo.SinhVien (MaSinhVien, HoTen, Email, NgaySinh, DangHoc, LopHanhChinhId)
        OUTPUT inserted.Id AS id
        VALUES (@ma, @hoTen, @email, CONVERT(DATE, @ngaySinh, 23), @dangHoc, @lop);
    ELSE
        UPDATE dbo.SinhVien
        SET MaSinhVien = @ma, HoTen = @hoTen, Email = @email, NgaySinh = CONVERT(DATE, @ngaySinh, 23),
            DangHoc = @dangHoc, LopHanhChinhId = @lop
        OUTPUT inserted.Id AS id WHERE Id = @id;`, student);
  return rows[0]?.id;
}

async function mine(query, section, q) {
  const [classes, rows] = await query(`
    SELECT l.Id AS id, l.Ma + N' · ' + m.Ten AS text
    FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.Id = l.MonHocId
    WHERE l.GiangVienId = @gvId ORDER BY l.Ma;

    SELECT DISTINCT SinhVienId AS id, MaSinhVien AS maSinhVien, HoTen AS hoTen, LopHanhChinh AS lopHanhChinh
    FROM dbo.vw_DanhSachLopHocPhan
    WHERE GiangVienId = @gvId AND (@section IS NULL OR LopHocPhanId = @section)
      AND (@q = N'' OR CHARINDEX(@q, HoTen) > 0 OR CHARINDEX(@q, MaSinhVien) > 0)
    ORDER BY maSinhVien;`, { section, q });
  return { classes, rows };
}

module.exports = { groups, find, save, mine };
