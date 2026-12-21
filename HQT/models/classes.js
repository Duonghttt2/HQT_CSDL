'use strict';

// Hạn nhập điểm tính đến hết ngày theo giờ Việt Nam, để trống nếu trường chưa ấn định.
const gradeOpen = `l.TrangThai IN (N'dang_mo', N'da_khoa')
  AND (h.HanNhapDiem IS NULL OR h.HanNhapDiem >= CONVERT(DATE, DATEADD(HOUR, 7, SYSUTCDATETIME())))`;

async function list(query, id = null) {
  const [rows] = await query(`
    SELECT l.LopHocPhanId AS id, l.MaLopHocPhan AS ma, m.TenMonHoc AS monHoc, g.HoTen AS giangVien, h.NamBatDau, h.SoHocKy,
           l.MonHocId AS monHocId, l.GiangVienId AS giangVienId, l.HocKyId AS hocKyId, l.SiSoToiDa AS sucChua,
           l.TrangThai AS trangThai, CONVERT(CHAR(10), h.HanNhapDiem, 23) AS hanNhapDiem,
           CAST(CASE WHEN ${gradeOpen} THEN 1 ELSE 0 END AS BIT) AS moNhapDiem,
           (SELECT COUNT(*) FROM dbo.vw_DanhSachLopHocPhan v WHERE v.LopHocPhanId = l.LopHocPhanId) AS siSo
    FROM dbo.LopHocPhan l
    JOIN dbo.MonHoc m ON m.MonHocId = l.MonHocId
    JOIN dbo.GiangVien g ON g.GiangVienId = l.GiangVienId
    JOIN dbo.HocKy h ON h.HocKyId = l.HocKyId
    WHERE (@gvId IS NULL OR l.GiangVienId = @gvId) AND (@id IS NULL OR l.LopHocPhanId = @id)
    ORDER BY h.NamBatDau DESC, h.SoHocKy DESC, l.MaLopHocPhan;`, { id });
  return rows;
}

async function options(query) {
  const [subjects, terms, teachers] = await query(`
    SELECT MonHocId AS id, MaMonHoc + N' · ' + TenMonHoc AS text FROM dbo.MonHoc ORDER BY TenMonHoc;
    SELECT HocKyId AS id, NamBatDau, SoHocKy FROM dbo.HocKy ORDER BY NamBatDau DESC, SoHocKy DESC;
    SELECT g.GiangVienId AS id, CONCAT(g.MaGiangVien, N' · ', g.HoTen, N' · ', COALESCE(k.TenKhoa,N'Chưa có khoa')) AS text
    FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.TaiKhoanId = g.TaiKhoanId
    LEFT JOIN dbo.Khoa k ON k.KhoaId = g.KhoaId
    WHERE t.VaiTro = N'giangvien' ORDER BY g.MaGiangVien;`);
  return { subjects, terms, teachers };
}

async function save(query, section) {
  const [rows] = await query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.MonHoc WHERE MonHocId = @mon)
       OR NOT EXISTS (SELECT 1 FROM dbo.HocKy WHERE HocKyId = @ky)
       OR NOT EXISTS (SELECT 1 FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.TaiKhoanId = g.TaiKhoanId
                      WHERE g.GiangVienId = @gv AND t.VaiTro = N'giangvien')
        THROW 51011, N'Môn học, học kỳ hoặc giảng viên không hợp lệ.', 1;
    IF @id IS NULL
    BEGIN
        INSERT dbo.LopHocPhan (MaLopHocPhan, SiSoToiDa, HocKyId, MonHocId, GiangVienId, TrangThai)
        VALUES (@ma, @sucChua, @ky, @mon, @gv, COALESCE(@trangThai, N'dang_mo'));
        SELECT CAST(SCOPE_IDENTITY() AS INT) AS id;
    END
    ELSE
    BEGIN
        UPDATE dbo.LopHocPhan
        SET MaLopHocPhan = @ma, TrangThai = COALESCE(@trangThai, TrangThai),
            SiSoToiDa = @sucChua, HocKyId = @ky, MonHocId = @mon, GiangVienId = @gv
        WHERE LopHocPhanId = @id;
        IF @@ROWCOUNT = 0 THROW 51004, N'Không tìm thấy lớp học phần.', 1;
        SELECT @id AS id;
    END;`, section);
  return rows[0].id;
}

async function roster(query, id) {
  const [rows] = await query(`
    SELECT GhiDanhId AS ghiDanhId, SinhVienId AS sinhVienId, MaSinhVien AS maSinhVien, HoTen AS hoTen,
           Nganh AS nganh, DiemQuaTrinh AS quaTrinh, DiemThi AS thi, TongKet AS tongKet
    FROM dbo.vw_DanhSachLopHocPhan
    WHERE LopHocPhanId = @id AND (@gvId IS NULL OR GiangVienId = @gvId)
    ORDER BY MaSinhVien;`, { id });
  return rows;
}

async function candidates(query, cls) {
  const [availableStudents, transferClasses] = await query(`
    SELECT s.SinhVienId AS id, s.MaSinhVien AS maSinhVien, s.HoTen AS hoTen, n.TenNganh AS nganh
    FROM dbo.SinhVien s JOIN dbo.Nganh n ON n.NganhId = s.NganhId
    WHERE s.TrangThaiHocTap = N'dang_hoc' AND NOT EXISTS (
      SELECT 1 FROM dbo.GhiDanh gd JOIN dbo.LopHocPhan l ON l.LopHocPhanId = gd.LopHocPhanId
      WHERE gd.SinhVienId = s.SinhVienId AND l.MonHocId = @mon AND l.HocKyId = @ky)
    ORDER BY s.MaSinhVien;

    SELECT l.LopHocPhanId AS id, l.MaLopHocPhan AS ma, l.SiSoToiDa - COUNT(gd.GhiDanhId) AS conTrong
    FROM dbo.LopHocPhan l LEFT JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = l.LopHocPhanId
    WHERE l.MonHocId = @mon AND l.HocKyId = @ky AND l.LopHocPhanId <> @id AND l.TrangThai = N'dang_mo'
    GROUP BY l.LopHocPhanId, l.MaLopHocPhan, l.SiSoToiDa ORDER BY l.MaLopHocPhan;`,
  { id: cls.id, mon: cls.monHocId, ky: cls.hocKyId });
  return { availableStudents, transferClasses };
}

function enroll(query, id, studentId) {
  return query('EXEC dbo.usp_GhiDanhSinhVien @studentId, @id;', { studentId, id });
}

function transfer(query, id, enrollmentId, targetId) {
  return query('EXEC dbo.usp_ChuyenLop @enrollmentId, @id, @targetId;', { enrollmentId, id, targetId });
}

function remove(query, id, enrollmentId) {
  return query(`
    BEGIN TRANSACTION;
    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan WITH (HOLDLOCK)
                   WHERE LopHocPhanId = @id AND TrangThai = N'dang_mo')
        THROW 51016, N'Lớp đã đóng ghi danh.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.GhiDanh WITH (UPDLOCK, HOLDLOCK)
                   WHERE GhiDanhId = @enrollmentId AND LopHocPhanId = @id)
        THROW 51007, N'Không tìm thấy ghi danh trong lớp.', 1;
    IF EXISTS (SELECT 1 FROM dbo.vw_DanhSachLopHocPhan
               WHERE GhiDanhId = @enrollmentId AND (DiemQuaTrinh IS NOT NULL OR DiemThi IS NOT NULL))
        THROW 51009, N'Không thể gỡ sinh viên đã có điểm.', 1;
    DELETE dbo.GhiDanh WHERE GhiDanhId = @enrollmentId;
    COMMIT TRANSACTION;`, { id, enrollmentId });
}

async function grade(query, params) {
  const [rows] = await query(`
    BEGIN TRANSACTION;
    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan WITH (HOLDLOCK) WHERE LopHocPhanId = @id AND GiangVienId = @gvId)
        THROW 51012, N'Bạn không được nhập điểm lớp học phần này.', 1;

    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan l JOIN dbo.HocKy h WITH (HOLDLOCK) ON h.HocKyId = l.HocKyId
                   WHERE l.LopHocPhanId = @id AND ${gradeOpen})
        THROW 51017, N'Lớp đã kết thúc, bị hủy hoặc đã quá hạn nhập điểm.', 1;

    DECLARE @cuQT DECIMAL(4,2), @cuThi DECIMAL(4,2);
    SELECT @cuQT = DiemQuaTrinh, @cuThi = DiemThi
    FROM dbo.vw_DanhSachLopHocPhan WITH (UPDLOCK, HOLDLOCK)
    WHERE GhiDanhId = @enrollmentId AND LopHocPhanId = @id AND GiangVienId = @gvId;
    IF @@ROWCOUNT = 0 THROW 51007, N'Không tìm thấy sinh viên trong lớp học phần.', 1;
    IF @cuQT IS NOT NULL AND @qt IS NULL THROW 51013, N'Không được xóa điểm quá trình đã nhập.', 1;
    IF @cuThi IS NOT NULL AND @thi IS NULL THROW 51014, N'Không được xóa điểm thi đã nhập.', 1;

    IF @cuQT IS NULL AND @cuThi IS NULL
        INSERT dbo.KetQuaHocTap (GhiDanhId, DiemQuaTrinh, DiemThi) VALUES (@enrollmentId, @qt, @thi);
    ELSE
        UPDATE dbo.KetQuaHocTap SET DiemQuaTrinh = @qt, DiemThi = @thi WHERE GhiDanhId = @enrollmentId;
    SELECT DiemQuaTrinh AS quaTrinh, DiemThi AS thi, TongKet AS tongKet
    FROM dbo.vw_DanhSachLopHocPhan WHERE GhiDanhId = @enrollmentId;
    COMMIT TRANSACTION;`, params);
  return rows[0];
}

async function history(query, id) {
  const [rows] = await query(`
    SELECT MaSinhVien AS maSinhVien, HoTen AS hoTen, NguoiSua AS nguoiSua, MaGiangVien AS maGiangVien,
           DiemQuaTrinhCu AS quaTrinhCu, DiemThiCu AS thiCu, DiemQuaTrinhMoi AS quaTrinhMoi,
           DiemThiMoi AS thiMoi, CONVERT(VARCHAR(27), ThoiDiemSua, 126) + 'Z' AS thoiDiemSua
    FROM dbo.vw_LichSuSuaDiem WHERE LopHocPhanId = @id ORDER BY LichSuSuaDiemId DESC;`, { id });
  return rows;
}

module.exports = { history, list, options, save, roster, candidates, enroll, transfer, remove, grade };
