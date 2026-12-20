'use strict';

// COUNT và AVG bỏ qua NULL, nhưng điểm 0 vẫn tham gia thống kê.
const totals = `
  COUNT(*) AS entries, COUNT(DISTINCT SinhVienId) AS students, COUNT(TongKet) AS graded,
  COUNT(CASE WHEN TongKet >= 5 THEN 1 END) AS passed,
  COUNT(CASE WHEN TongKet < 5 THEN 1 END) AS failed,
  COUNT(*) - COUNT(TongKet) AS pending, ROUND(AVG(TongKet), 1) AS average`;

async function dashboard(query, isStaff) {
  const [summary, majors] = await query(`
    SELECT ${totals} FROM dbo.vw_DanhSachLopHocPhan WHERE @gvId IS NULL OR GiangVienId = @gvId;
    ${isStaff ? `
      SELECT n.Ten AS name, COUNT(*) AS [count]
      FROM dbo.SinhVien s JOIN dbo.LopHanhChinh l ON l.Id = s.LopHanhChinhId
      JOIN dbo.Nganh n ON n.Id = l.NganhId GROUP BY n.Id, n.Ten`
    : `
      SELECT Nganh AS name, COUNT(DISTINCT SinhVienId) AS [count]
      FROM dbo.vw_DanhSachLopHocPhan WHERE GiangVienId = @gvId GROUP BY NganhId, Nganh`}
    ORDER BY [count] DESC, name;`);
  const stats = { ...summary[0], teachers: null, subjects: null };
  if (isStaff) {
    const [school] = await query(`
      SELECT (SELECT COUNT(*) FROM dbo.SinhVien) AS students,
             (SELECT COUNT(Id) FROM dbo.GiangVien) AS teachers,
             (SELECT COUNT(*) FROM dbo.MonHoc) AS subjects;`);
    Object.assign(stats, school[0]);
  }
  return { stats, majors };
}

async function report(query, filters, isStaff) {
  const [terms, sections, students, rows, summary] = await query(`
    SELECT DISTINCT h.Id AS id, h.Nam, h.Ky
    FROM dbo.LopHocPhan l JOIN dbo.HocKy h ON h.Id = l.HocKyId
    WHERE @gvId IS NULL OR l.GiangVienId = @gvId ORDER BY h.Nam DESC, h.Ky DESC;

    SELECT l.Id AS id, l.Ma + N' · ' + m.Ten AS text
    FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.Id = l.MonHocId
    WHERE @gvId IS NULL OR l.GiangVienId = @gvId ORDER BY l.Ma;

    ${isStaff ? `SELECT Id AS id, MaSinhVien + N' · ' + HoTen AS text FROM dbo.SinhVien`
    : `SELECT DISTINCT SinhVienId AS id, MaSinhVien + N' · ' + HoTen AS text
       FROM dbo.vw_DanhSachLopHocPhan WHERE GiangVienId = @gvId`} ORDER BY text;

    SELECT SinhVienId, MaSinhVien, HoTen, LopHanhChinh, LopHocPhan, MonHoc, Nam, Ky, QuaTrinh, Thi, TongKet
    INTO #BangDiem FROM dbo.vw_DanhSachLopHocPhan
    WHERE (@gvId IS NULL OR GiangVienId = @gvId) AND (@term IS NULL OR HocKyId = @term)
      AND (@section IS NULL OR LopHocPhanId = @section) AND (@student IS NULL OR SinhVienId = @student);
    SELECT * FROM #BangDiem ORDER BY LopHocPhan, MaSinhVien;
    SELECT ${totals} FROM #BangDiem;
    DROP TABLE #BangDiem;`, filters);
  return { terms, sections, students, rows, summary: summary[0] };
}

module.exports = { dashboard, report };
