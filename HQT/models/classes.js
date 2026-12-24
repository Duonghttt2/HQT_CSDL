'use strict';

const { sectionParams } = require('./query');

// Hạn nhập điểm tính đến hết ngày theo giờ Việt Nam, để trống nếu trường chưa ấn định.
const gradeOpen = `l.TrangThai IN (N'dang_mo', N'da_khoa')
  AND (h.HanNhapDiem IS NULL OR h.HanNhapDiem >= CONVERT(DATE, DATEADD(HOUR, 7, SYSUTCDATETIME())))`;

async function list(query, id = null) {
  const [rows] = await query(`
    SELECT CONCAT(l.MaHocKy, '~', l.MaLopHocPhan) AS id, l.MaLopHocPhan AS ma, m.TenMonHoc AS monHoc, g.HoTen AS giangVien, h.NamBatDau, h.SoHocKy,
           l.MaMonHoc AS maMonHoc, l.MaGiangVien AS maGiangVien, l.MaHocKy AS maHocKy, l.SiSoToiDa AS sucChua,
           l.TrangThai AS trangThai, CONVERT(CHAR(10), h.HanNhapDiem, 23) AS hanNhapDiem,
           CAST(CASE WHEN ${gradeOpen} THEN 1 ELSE 0 END AS BIT) AS moNhapDiem,
           (SELECT COUNT(*) FROM dbo.vw_DanhSachLopHocPhan v WHERE v.MaHocKy = l.MaHocKy AND v.MaLopHocPhan = l.MaLopHocPhan) AS siSo
    FROM dbo.LopHocPhan l
    JOIN dbo.MonHoc m ON m.MaMonHoc = l.MaMonHoc
    JOIN dbo.GiangVien g ON g.MaGiangVien = l.MaGiangVien
    JOIN dbo.HocKy h ON h.MaHocKy = l.MaHocKy
    WHERE (@gvCode IS NULL OR l.MaGiangVien = @gvCode) AND (@classCode IS NULL OR (l.MaHocKy = @termCode AND l.MaLopHocPhan = @classCode))
    ORDER BY h.NamBatDau DESC, h.SoHocKy DESC, l.MaLopHocPhan;`, sectionParams(id));
  return rows;
}

async function options(query) {
  const [subjects, terms, teachers] = await query(`
    SELECT MaMonHoc AS id, MaMonHoc + N' · ' + TenMonHoc AS text FROM dbo.MonHoc ORDER BY TenMonHoc;
    SELECT MaHocKy AS id, NamBatDau, SoHocKy FROM dbo.HocKy ORDER BY NamBatDau DESC, SoHocKy DESC;
    SELECT g.MaGiangVien AS id, CONCAT(g.MaGiangVien, N' · ', g.HoTen, N' · ', COALESCE(k.TenKhoa,N'Chưa có khoa')) AS text
    FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.MaTaiKhoan = g.MaTaiKhoan
    LEFT JOIN dbo.Khoa k ON k.MaKhoa = g.MaKhoa
    WHERE t.VaiTro = N'giangvien' ORDER BY g.MaGiangVien;`);
  return { subjects, terms, teachers };
}

async function save(query, { id, ...section }) {
  const [rows] = await query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.MonHoc WHERE MaMonHoc = @mon)
       OR NOT EXISTS (SELECT 1 FROM dbo.HocKy WHERE MaHocKy = @ky)
       OR NOT EXISTS (SELECT 1 FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.MaTaiKhoan = g.MaTaiKhoan
                      WHERE g.MaGiangVien = @gv AND t.VaiTro = N'giangvien')
        THROW 51011, N'Môn học, học kỳ hoặc giảng viên không hợp lệ.', 1;
    IF @classCode IS NULL
    BEGIN
        INSERT dbo.LopHocPhan (MaLopHocPhan, SiSoToiDa, MaHocKy, MaMonHoc, MaGiangVien, TrangThai)
        VALUES (@ma, @sucChua, @ky, @mon, @gv, COALESCE(@trangThai, N'dang_mo'));
    END
    ELSE
    BEGIN
        BEGIN TRANSACTION;
        IF @termCode = @ky AND EXISTS (SELECT 1 FROM dbo.LopHocPhan WITH (UPDLOCK, HOLDLOCK)
            WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode AND MaMonHoc = @mon)
            UPDATE dbo.LopHocPhan
            SET MaLopHocPhan = @ma, TrangThai = COALESCE(@trangThai, TrangThai),
                SiSoToiDa = @sucChua, MaGiangVien = @gv
            WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode;
        ELSE
            UPDATE dbo.LopHocPhan
            SET MaHocKy = @ky, MaLopHocPhan = @ma, MaMonHoc = @mon, MaGiangVien = @gv,
                SiSoToiDa = @sucChua, TrangThai = COALESCE(@trangThai, TrangThai)
            WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode;
        IF @@ROWCOUNT = 0 THROW 51004, N'Không tìm thấy lớp học phần.', 1;
        COMMIT TRANSACTION;
    END;
    SELECT CONCAT(@ky, '~', @ma) AS id;`, { ...section, ...sectionParams(id) });
  return rows[0].id;
}

async function roster(query, id) {
  const [rows] = await query(`
    SELECT MaSinhVien AS maSinhVien, HoTen AS hoTen,
           Nganh AS nganh, DiemQuaTrinh AS quaTrinh, DiemThi AS thi, TongKet AS tongKet
    FROM dbo.vw_DanhSachLopHocPhan
    WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode AND (@gvCode IS NULL OR MaGiangVien = @gvCode)
    ORDER BY MaSinhVien;`, sectionParams(id));
  return rows;
}

async function candidates(query, cls) {
  const [availableStudents, transferClasses] = await query(`
    SELECT s.MaSinhVien AS id, s.MaSinhVien AS maSinhVien, s.HoTen AS hoTen, n.TenNganh AS nganh
    FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.MaNganh = s.MaNganh
    WHERE s.TrangThaiHocTap = N'dang_hoc' AND NOT EXISTS (
      SELECT 1 FROM dbo.GhiDanh gd JOIN dbo.LopHocPhan l ON l.MaHocKy = gd.MaHocKy AND l.MaLopHocPhan = gd.MaLopHocPhan
      WHERE gd.MaSinhVien = s.MaSinhVien AND l.MaMonHoc = @mon AND l.MaHocKy = @ky)
    ORDER BY s.MaSinhVien;

    SELECT CONCAT(l.MaHocKy, '~', l.MaLopHocPhan) AS id, l.MaLopHocPhan AS ma, l.SiSoToiDa - COUNT(gd.MaSinhVien) AS conTrong
    FROM dbo.LopHocPhan l LEFT JOIN dbo.GhiDanh gd ON gd.MaHocKy = l.MaHocKy AND gd.MaLopHocPhan = l.MaLopHocPhan
    WHERE l.MaMonHoc = @mon AND l.MaHocKy = @ky AND l.MaLopHocPhan <> @classCode AND l.TrangThai = N'dang_mo'
    GROUP BY l.MaHocKy, l.MaLopHocPhan, l.SiSoToiDa ORDER BY l.MaLopHocPhan;`,
  { classCode: cls.ma, mon: cls.maMonHoc, ky: cls.maHocKy });
  return { availableStudents, transferClasses };
}

function enroll(query, id, maSinhVien) {
  return query('EXEC dbo.usp_GhiDanhSinhVien @maSinhVien, @termCode, @classCode;', { maSinhVien, ...sectionParams(id) });
}

function transfer(query, id, maSinhVien, targetCode) {
  return query('EXEC dbo.usp_ChuyenLop @maSinhVien, @termCode, @classCode, @targetCode;', { maSinhVien, ...sectionParams(id), targetCode });
}

function remove(query, id, maSinhVien) {
  return query(`
    BEGIN TRANSACTION;
    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan WITH (HOLDLOCK)
                   WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode AND TrangThai = N'dang_mo')
        THROW 51016, N'Lớp đã đóng ghi danh.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.GhiDanh WITH (UPDLOCK, HOLDLOCK)
                   WHERE MaSinhVien = @maSinhVien AND MaHocKy = @termCode AND MaLopHocPhan = @classCode)
        THROW 51007, N'Không tìm thấy ghi danh trong lớp.', 1;
    IF EXISTS (SELECT 1 FROM dbo.vw_DanhSachLopHocPhan
               WHERE MaSinhVien = @maSinhVien AND MaHocKy = @termCode AND MaLopHocPhan = @classCode AND (DiemQuaTrinh IS NOT NULL OR DiemThi IS NOT NULL))
        THROW 51009, N'Không thể gỡ sinh viên đã có điểm.', 1;
    DELETE dbo.GhiDanh WHERE MaSinhVien = @maSinhVien AND MaHocKy = @termCode AND MaLopHocPhan = @classCode;
    COMMIT TRANSACTION;`, { ...sectionParams(id), maSinhVien });
}

async function grade(query, { id, ...params }) {
  const [rows] = await query(`
    BEGIN TRANSACTION;
    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan WITH (HOLDLOCK) WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode AND MaGiangVien = @gvCode)
        THROW 51012, N'Bạn không được nhập điểm lớp học phần này.', 1;

    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan l JOIN dbo.HocKy h WITH (HOLDLOCK) ON h.MaHocKy = l.MaHocKy
                   WHERE l.MaHocKy = @termCode AND l.MaLopHocPhan = @classCode AND ${gradeOpen})
        THROW 51017, N'Lớp đã kết thúc, bị hủy hoặc đã quá hạn nhập điểm.', 1;

    DECLARE @cuQT DECIMAL(4,2), @cuThi DECIMAL(4,2);
    SELECT @cuQT = DiemQuaTrinh, @cuThi = DiemThi
    FROM dbo.vw_DanhSachLopHocPhan WITH (UPDLOCK, HOLDLOCK)
    WHERE MaSinhVien = @maSinhVien AND MaHocKy = @termCode AND MaLopHocPhan = @classCode AND MaGiangVien = @gvCode;
    IF @@ROWCOUNT = 0 THROW 51007, N'Không tìm thấy sinh viên trong lớp học phần.', 1;
    IF @cuQT IS NOT NULL AND @qt IS NULL THROW 51013, N'Không được xóa điểm quá trình đã nhập.', 1;
    IF @cuThi IS NOT NULL AND @thi IS NULL THROW 51014, N'Không được xóa điểm thi đã nhập.', 1;

    IF @cuQT IS NULL AND @cuThi IS NULL
        INSERT dbo.KetQuaHocTap (MaSinhVien, MaHocKy, MaLopHocPhan, DiemQuaTrinh, DiemThi)
        VALUES (@maSinhVien, @termCode, @classCode, @qt, @thi);
    ELSE
        UPDATE dbo.KetQuaHocTap SET DiemQuaTrinh = @qt, DiemThi = @thi WHERE MaSinhVien = @maSinhVien AND MaHocKy = @termCode AND MaLopHocPhan = @classCode;
    SELECT DiemQuaTrinh AS quaTrinh, DiemThi AS thi, TongKet AS tongKet
    FROM dbo.vw_DanhSachLopHocPhan WHERE MaSinhVien = @maSinhVien AND MaHocKy = @termCode AND MaLopHocPhan = @classCode;
    COMMIT TRANSACTION;`, { ...params, ...sectionParams(id) });
  return rows[0];
}

async function history(query, id) {
  const [rows] = await query(`
    SELECT MaSinhVien AS maSinhVien, HoTen AS hoTen, NguoiSua AS nguoiSua, MaGiangVien AS maGiangVien,
           DiemQuaTrinhCu AS quaTrinhCu, DiemThiCu AS thiCu, DiemQuaTrinhMoi AS quaTrinhMoi,
           DiemThiMoi AS thiMoi, CONVERT(VARCHAR(27), ThoiDiemSua, 126) + 'Z' AS thoiDiemSua
    FROM dbo.vw_LichSuSuaDiem WHERE MaHocKy = @termCode AND MaLopHocPhan = @classCode ORDER BY ThoiDiemSua DESC;`, sectionParams(id));
  return rows;
}

module.exports = { history, list, options, save, roster, candidates, enroll, transfer, remove, grade };
