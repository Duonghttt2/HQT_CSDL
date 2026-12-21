'use strict';

async function majors(query) {
  const [rows] = await query('SELECT NganhId AS id, MaNganh AS ma, TenNganh AS ten FROM dbo.Nganh ORDER BY MaNganh;');
  return rows;
}

async function find(query, { id = null, q = '', major = null }) {
  const [rows] = await query(`
    SELECT s.SinhVienId AS id, s.MaSinhVien AS maSinhVien, s.HoTen AS hoTen, s.Email AS email,
           CONVERT(CHAR(10), s.NgaySinh, 23) AS ngaySinh, s.TrangThaiHocTap AS trangThaiHocTap,
           CAST(CASE WHEN s.TrangThaiHocTap = N'dang_hoc' THEN 1 ELSE 0 END AS BIT) AS dangHoc,
           s.NganhId AS nganhId, n.MaNganh + N' · ' + n.TenNganh AS nganh
    FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.NganhId = s.NganhId
    WHERE (@id IS NULL OR s.SinhVienId = @id) AND (@majorId IS NULL OR s.NganhId = @majorId)
      AND (@q = N'' OR CHARINDEX(@q, s.MaSinhVien) > 0 OR CHARINDEX(@q, s.HoTen) > 0)
    ORDER BY s.MaSinhVien;`, { id, q, majorId: major });
  return rows;
}

async function save(query, student) {
  const [rows] = await query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.Nganh WHERE NganhId = @nganhId)
        THROW 51010, N'Ngành không tồn tại.', 1;
    IF @id IS NULL
        INSERT dbo.SinhVien (MaSinhVien, HoTen, Email, NgaySinh, TrangThaiHocTap, NganhId)
        OUTPUT inserted.SinhVienId AS id
        VALUES (@ma, @hoTen, @email, CONVERT(DATE, @ngaySinh, 23), @trangThaiHocTap, @nganhId);
    ELSE
        UPDATE dbo.SinhVien
        SET MaSinhVien = @ma, HoTen = @hoTen, Email = @email, NgaySinh = CONVERT(DATE, @ngaySinh, 23),
            TrangThaiHocTap = @trangThaiHocTap, NganhId = @nganhId
        OUTPUT inserted.SinhVienId AS id WHERE SinhVienId = @id;`, student);
  return rows[0]?.id;
}

async function mine(query, section, q) {
  const [classes, rows] = await query(`
    SELECT l.LopHocPhanId AS id, CONCAT(l.MaLopHocPhan, N' · ', m.TenMonHoc, N' · HK ', h.SoHocKy, '/', h.NamBatDau) AS text
    FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.MonHocId = l.MonHocId
    JOIN dbo.HocKy h ON h.HocKyId = l.HocKyId
    WHERE l.GiangVienId = @gvId ORDER BY h.NamBatDau DESC, h.SoHocKy DESC, l.MaLopHocPhan;

    SELECT DISTINCT SinhVienId AS id, MaSinhVien AS maSinhVien, HoTen AS hoTen, Nganh AS nganh
    FROM dbo.vw_DanhSachLopHocPhan
    WHERE GiangVienId = @gvId AND (@section IS NULL OR LopHocPhanId = @section)
      AND (@q = N'' OR CHARINDEX(@q, HoTen) > 0 OR CHARINDEX(@q, MaSinhVien) > 0)
    ORDER BY maSinhVien;`, { section, q });
  return { classes, rows };
}

module.exports = { majors, find, save, mine };
