'use strict';

// Danh mục do nhà trường chuẩn bị trong SQL Server. Phòng đào tạo chỉ tra cứu trên web.
async function catalog(query) {
  const [majors, courses, terms] = await query(`
    SELECT n.MaNganh AS id, n.MaNganh + N' · ' + n.TenNganh AS text, k.TenKhoa AS khoa
    FROM dbo.Nganh n JOIN dbo.Khoa k ON k.MaKhoa = n.MaKhoa ORDER BY n.MaNganh;

    SELECT m.MaMonHoc AS ma, m.TenMonHoc AS ten, m.SoTinChi AS tinChi, k.TenKhoa AS khoa
    FROM dbo.MonHoc m LEFT JOIN dbo.Khoa k ON k.MaKhoa = m.MaKhoa ORDER BY m.MaMonHoc;

    SELECT NamBatDau, SoHocKy, CONVERT(CHAR(10), NgayBatDau, 23) AS ngayBatDau,
           CONVERT(CHAR(10), NgayKetThuc, 23) AS ngayKetThuc, CONVERT(CHAR(10), HanNhapDiem, 23) AS hanNhapDiem
    FROM dbo.HocKy ORDER BY NamBatDau DESC, SoHocKy DESC;`);
  return { majors, courses, terms };
}

module.exports = { catalog };
