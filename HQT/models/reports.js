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
      SELECT n.TenNganh AS name, COUNT(*) AS [count]
      FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.NganhId = s.NganhId GROUP BY n.NganhId, n.TenNganh`
    : `
      SELECT Nganh AS name, COUNT(DISTINCT SinhVienId) AS [count]
      FROM dbo.vw_DanhSachLopHocPhan WHERE GiangVienId = @gvId GROUP BY NganhId, Nganh`}
    ORDER BY [count] DESC, name;`);
  const stats = { ...summary[0], teachers: null, subjects: null };
  if (isStaff) {
    const [school] = await query(`
      SELECT (SELECT COUNT(*) FROM dbo.SinhVien) AS students,
             (SELECT COUNT(GiangVienId) FROM dbo.GiangVien) AS teachers,
             (SELECT COUNT(*) FROM dbo.MonHoc) AS subjects;`);
    Object.assign(stats, school[0]);
  }
  return { stats, majors };
}

async function report(query, filters, isStaff) {
  const [terms, sections, students, rows, summary] = await query(`
    SELECT DISTINCT h.HocKyId AS id, h.NamBatDau, h.SoHocKy
    FROM dbo.LopHocPhan l JOIN dbo.HocKy h ON h.HocKyId = l.HocKyId
    WHERE @gvId IS NULL OR l.GiangVienId = @gvId ORDER BY h.NamBatDau DESC, h.SoHocKy DESC;

    SELECT l.LopHocPhanId AS id, CONCAT(l.MaLopHocPhan, N' · ', m.TenMonHoc, N' · HK ', h.SoHocKy, '/', h.NamBatDau) AS text
    FROM dbo.LopHocPhan l JOIN dbo.MonHoc m ON m.MonHocId = l.MonHocId
    JOIN dbo.HocKy h ON h.HocKyId = l.HocKyId
    WHERE @gvId IS NULL OR l.GiangVienId = @gvId ORDER BY h.NamBatDau DESC, h.SoHocKy DESC, l.MaLopHocPhan;

    ${isStaff ? `SELECT SinhVienId AS id, MaSinhVien + N' · ' + HoTen AS text FROM dbo.SinhVien`
    : `SELECT DISTINCT SinhVienId AS id, MaSinhVien + N' · ' + HoTen AS text
       FROM dbo.vw_DanhSachLopHocPhan WHERE GiangVienId = @gvId`} ORDER BY text;

    SELECT SinhVienId, MaSinhVien, HoTen, Nganh, LopHocPhan, MonHoc, NamBatDau, SoHocKy, DiemQuaTrinh, DiemThi, TongKet
    INTO #BangDiem FROM dbo.vw_DanhSachLopHocPhan
    WHERE (@gvId IS NULL OR GiangVienId = @gvId) AND (@term IS NULL OR HocKyId = @term)
      AND (@section IS NULL OR LopHocPhanId = @section) AND (@student IS NULL OR SinhVienId = @student);
    SELECT *, dbo.fn_XepLoaiKetQua(TongKet) AS XepLoai
    FROM #BangDiem ORDER BY NamBatDau DESC, SoHocKy DESC, LopHocPhan, MaSinhVien;
    SELECT ${totals} FROM #BangDiem;
    DROP TABLE #BangDiem;`, filters);
  return { terms, sections, students, rows, summary: summary[0] };
}

module.exports = { dashboard, report };
