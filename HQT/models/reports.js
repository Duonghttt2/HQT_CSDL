'use strict';

const { sectionParams } = require('./query');

// COUNT và AVG bỏ qua NULL, nhưng điểm 0 vẫn tham gia thống kê.
const totals = `
  COUNT(*) AS entries, COUNT(DISTINCT MaSinhVien) AS students, COUNT(TongKet) AS graded,
  COUNT(CASE WHEN TongKet >= 5 THEN 1 END) AS passed,
  COUNT(CASE WHEN TongKet < 5 THEN 1 END) AS failed,
  COUNT(*) - COUNT(TongKet) AS pending, ROUND(AVG(TongKet), 1) AS average`;

async function dashboard(query, isStaff) {
  const [summary, majors] = await query(`
    SELECT ${totals} FROM dbo.vw_DanhSachLopHocPhan WHERE @gvCode IS NULL OR MaGiangVien = @gvCode;
    ${isStaff ? `
      SELECT n.TenNganh AS name, COUNT(*) AS [count]
      FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.MaNganh = s.MaNganh GROUP BY n.MaNganh, n.TenNganh`
    : `
      SELECT Nganh AS name, COUNT(DISTINCT MaSinhVien) AS [count]
      FROM dbo.vw_DanhSachLopHocPhan WHERE MaGiangVien = @gvCode GROUP BY MaNganh, Nganh`}
    ORDER BY [count] DESC, name;`);
  const stats = { ...summary[0], teachers: null, subjects: null };
  if (isStaff) {
    const [school] = await query(`
      SELECT (SELECT COUNT(*) FROM dbo.SinhVien) AS students,
             (SELECT COUNT(MaGiangVien) FROM dbo.GiangVien) AS teachers,
             (SELECT COUNT(*) FROM dbo.MonHoc) AS subjects;`);
    Object.assign(stats, school[0]);
  }
  return { stats, majors };
}

async function report(query, { term, section, student }, isStaff) {
  const [terms, sections, students, rows, summary] = await query(`
    SELECT DISTINCT h.MaHocKy AS id, h.NamBatDau, h.SoHocKy
    FROM dbo.LopHocPhan l JOIN dbo.HocKy h ON h.MaHocKy = l.MaHocKy
    WHERE @gvCode IS NULL OR l.MaGiangVien = @gvCode ORDER BY h.NamBatDau DESC, h.SoHocKy DESC;

    SELECT CONCAT(l.MaHocKy, '~', l.MaLopHocPhan) AS id, CONCAT(l.MaLopHocPhan, N' · ', m.TenMonHoc, N' · HK ', h.SoHocKy, '/', h.NamBatDau) AS text
    FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.MaMonHoc = l.MaMonHoc
    JOIN dbo.HocKy h ON h.MaHocKy = l.MaHocKy
    WHERE @gvCode IS NULL OR l.MaGiangVien = @gvCode ORDER BY h.NamBatDau DESC, h.SoHocKy DESC, l.MaLopHocPhan;

    ${isStaff ? `SELECT MaSinhVien AS id, MaSinhVien + N' · ' + HoTen AS text FROM dbo.SinhVien`
    : `SELECT DISTINCT MaSinhVien AS id, MaSinhVien + N' · ' + HoTen AS text
       FROM dbo.vw_DanhSachLopHocPhan WHERE MaGiangVien = @gvCode`} ORDER BY text;

    SELECT MaSinhVien, HoTen, Nganh, MaLopHocPhan, MonHoc, NamBatDau, SoHocKy, DiemQuaTrinh, DiemThi, TongKet
    INTO #BangDiem FROM dbo.vw_DanhSachLopHocPhan
    WHERE (@gvCode IS NULL OR MaGiangVien = @gvCode) AND (@term IS NULL OR MaHocKy = @term)
      AND (@classCode IS NULL OR (MaHocKy = @termCode AND MaLopHocPhan = @classCode)) AND (@student IS NULL OR MaSinhVien = @student);
    SELECT *, dbo.fn_XepLoaiKetQua(TongKet) AS XepLoai
    FROM #BangDiem ORDER BY NamBatDau DESC, SoHocKy DESC, MaLopHocPhan, MaSinhVien;
    SELECT ${totals} FROM #BangDiem;
    DROP TABLE #BangDiem;`, { term, student, ...sectionParams(section) });
  return { terms, sections, students, rows, summary: summary[0] };
}

module.exports = { dashboard, report };
