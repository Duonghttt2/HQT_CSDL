'use strict';

const { sectionParams } = require('./query');

async function majors(query) {
  const [rows] = await query('SELECT MaNganh AS id, MaNganh AS ma, TenNganh AS ten FROM dbo.Nganh ORDER BY MaNganh;');
  return rows;
}

async function find(query, { id = null, q = '', major = null }) {
  const [rows] = await query(`
    SELECT s.MaSinhVien AS id, s.MaSinhVien AS maSinhVien, s.HoTen AS hoTen, s.Email AS email,
           CONVERT(CHAR(10), s.NgaySinh, 23) AS ngaySinh, s.TrangThaiHocTap AS trangThaiHocTap,
           CAST(CASE WHEN s.TrangThaiHocTap = N'dang_hoc' THEN 1 ELSE 0 END AS BIT) AS dangHoc,
           s.MaNganh AS maNganh, n.MaNganh + N' · ' + n.TenNganh AS nganh
    FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.MaNganh = s.MaNganh
    WHERE (@id IS NULL OR s.MaSinhVien = @id) AND (@majorCode IS NULL OR s.MaNganh = @majorCode)
      AND (@q = N'' OR CHARINDEX(@q, s.MaSinhVien) > 0 OR CHARINDEX(@q, s.HoTen) > 0)
    ORDER BY s.MaSinhVien;`, { id, q, majorCode: major });
  return rows;
}

async function save(query, student) {
  const [rows] = await query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.Nganh WHERE MaNganh = @maNganh)
        THROW 51010, N'Ngành không tồn tại.', 1;
    IF @id IS NULL
        INSERT dbo.SinhVien (MaSinhVien, HoTen, Email, NgaySinh, TrangThaiHocTap, MaNganh)
        OUTPUT inserted.MaSinhVien AS id
        VALUES (@ma, @hoTen, @email, CONVERT(DATE, @ngaySinh, 23), @trangThaiHocTap, @maNganh);
    ELSE
        UPDATE dbo.SinhVien
        SET MaSinhVien = @ma, HoTen = @hoTen, Email = @email, NgaySinh = CONVERT(DATE, @ngaySinh, 23),
            TrangThaiHocTap = @trangThaiHocTap, MaNganh = @maNganh
        OUTPUT inserted.MaSinhVien AS id WHERE MaSinhVien = @id;`, student);
  return rows[0]?.id;
}

async function mine(query, section, q) {
  const [classes, rows] = await query(`
    SELECT CONCAT(l.MaHocKy, '~', l.MaLopHocPhan) AS id, CONCAT(l.MaLopHocPhan, N' · ', m.TenMonHoc, N' · HK ', h.SoHocKy, '/', h.NamBatDau) AS text
    FROM dbo.vw_LopHocPhan l JOIN dbo.MonHoc m ON m.MaMonHoc = l.MaMonHoc
    JOIN dbo.HocKy h ON h.MaHocKy = l.MaHocKy
    WHERE l.MaGiangVien = @gvCode ORDER BY h.NamBatDau DESC, h.SoHocKy DESC, l.MaLopHocPhan;

    SELECT DISTINCT MaSinhVien AS id, MaSinhVien AS maSinhVien, HoTen AS hoTen, Nganh AS nganh
    FROM dbo.vw_DanhSachLopHocPhan
    WHERE MaGiangVien = @gvCode AND (@classCode IS NULL OR (MaHocKy = @termCode AND MaLopHocPhan = @classCode))
      AND (@q = N'' OR CHARINDEX(@q, HoTen) > 0 OR CHARINDEX(@q, MaSinhVien) > 0)
    ORDER BY maSinhVien;`, { ...sectionParams(section), q });
  return { classes, rows };
}

module.exports = { majors, find, save, mine };
