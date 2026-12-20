'use strict';

async function list(query, id = null) {
  const [rows] = await query(`
    SELECT l.Id AS id, l.Ma AS ma, m.Ten AS monHoc, g.HoTen AS giangVien, h.Nam, h.Ky,
           l.MonHocId AS monHocId, l.GiangVienId AS giangVienId, l.HocKyId AS hocKyId, l.SucChua AS sucChua,
           (SELECT COUNT(*) FROM dbo.vw_DanhSachLopHocPhan v WHERE v.LopHocPhanId = l.Id) AS siSo
    FROM dbo.LopHocPhan l
    JOIN dbo.MonHoc m ON m.Id = l.MonHocId
    JOIN dbo.GiangVien g ON g.Id = l.GiangVienId
    JOIN dbo.HocKy h ON h.Id = l.HocKyId
    WHERE (@gvId IS NULL OR l.GiangVienId = @gvId) AND (@id IS NULL OR l.Id = @id)
    ORDER BY h.Nam DESC, h.Ky DESC, l.Ma;`, { id });
  return rows;
}

async function options(query) {
  const [subjects, terms, teachers] = await query(`
    SELECT Id AS id, Ma + N' · ' + Ten AS text FROM dbo.MonHoc ORDER BY Ten;
    SELECT Id AS id, Nam, Ky FROM dbo.HocKy ORDER BY Nam DESC, Ky DESC;
    SELECT g.Id AS id, g.Ma + N' · ' + g.HoTen AS text
    FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.Id = g.TaiKhoanId
    WHERE t.VaiTro = N'giangvien' ORDER BY g.Ma;`);
  return { subjects, terms, teachers };
}

async function save(query, section) {
  const [rows] = await query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.MonHoc WHERE Id = @mon)
       OR NOT EXISTS (SELECT 1 FROM dbo.HocKy WHERE Id = @ky)
       OR NOT EXISTS (SELECT 1 FROM dbo.GiangVien g JOIN dbo.TaiKhoan t ON t.Id = g.TaiKhoanId
                      WHERE g.Id = @gv AND t.VaiTro = N'giangvien')
        THROW 51011, N'Môn học, học kỳ hoặc giảng viên không hợp lệ.', 1;
    IF @id IS NULL
    BEGIN
        INSERT dbo.LopHocPhan (Ma, SucChua, HocKyId, MonHocId, GiangVienId)
        VALUES (@ma, @sucChua, @ky, @mon, @gv);
        SELECT CAST(SCOPE_IDENTITY() AS INT) AS id;
    END
    ELSE
    BEGIN
        UPDATE dbo.LopHocPhan
        SET Ma = @ma, SucChua = @sucChua, HocKyId = @ky, MonHocId = @mon, GiangVienId = @gv
        WHERE Id = @id;
        IF @@ROWCOUNT = 0 THROW 51004, N'Không tìm thấy lớp học phần.', 1;
        SELECT @id AS id;
    END;`, section);
  return rows[0].id;
}

async function roster(query, id) {
  const [rows] = await query(`
    SELECT GhiDanhId AS ghiDanhId, SinhVienId AS sinhVienId, MaSinhVien AS maSinhVien, HoTen AS hoTen,
           LopHanhChinh AS lopHanhChinh, QuaTrinh AS quaTrinh, Thi AS thi, TongKet AS tongKet
    FROM dbo.vw_DanhSachLopHocPhan
    WHERE LopHocPhanId = @id AND (@gvId IS NULL OR GiangVienId = @gvId)
    ORDER BY MaSinhVien;`, { id });
  return rows;
}

async function candidates(query, cls) {
  const [availableStudents, transferClasses] = await query(`
    SELECT s.Id AS id, s.MaSinhVien AS maSinhVien, s.HoTen AS hoTen, hc.Ma AS lopHanhChinh
    FROM dbo.SinhVien s JOIN dbo.LopHanhChinh hc ON hc.Id = s.LopHanhChinhId
    WHERE s.DangHoc = 1 AND NOT EXISTS (
      SELECT 1 FROM dbo.GhiDanh gd JOIN dbo.LopHocPhan l ON l.Id = gd.LopHocPhanId
      WHERE gd.SinhVienId = s.Id AND l.MonHocId = @mon AND l.HocKyId = @ky)
    ORDER BY s.MaSinhVien;

    SELECT l.Id AS id, l.Ma AS ma, l.SucChua - COUNT(gd.Id) AS conTrong
    FROM dbo.LopHocPhan l LEFT JOIN dbo.GhiDanh gd ON gd.LopHocPhanId = l.Id
    WHERE l.MonHocId = @mon AND l.HocKyId = @ky AND l.Id <> @id
    GROUP BY l.Id, l.Ma, l.SucChua ORDER BY l.Ma;`,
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
    IF NOT EXISTS (SELECT 1 FROM dbo.GhiDanh WITH (UPDLOCK, HOLDLOCK)
                   WHERE Id = @enrollmentId AND LopHocPhanId = @id)
        THROW 51007, N'Không tìm thấy ghi danh trong lớp.', 1;
    IF EXISTS (SELECT 1 FROM dbo.vw_DanhSachLopHocPhan
               WHERE GhiDanhId = @enrollmentId AND (QuaTrinh IS NOT NULL OR Thi IS NOT NULL))
        THROW 51009, N'Không thể gỡ sinh viên đã có điểm.', 1;
    DELETE dbo.GhiDanh WHERE Id = @enrollmentId;
    COMMIT TRANSACTION;`, { id, enrollmentId });
}

async function grade(query, params) {
  const [rows] = await query(`
    BEGIN TRANSACTION;
    IF NOT EXISTS (SELECT 1 FROM dbo.LopHocPhan WITH (HOLDLOCK) WHERE Id = @id AND GiangVienId = @gvId)
        THROW 51012, N'Bạn không được nhập điểm lớp học phần này.', 1;

    DECLARE @cuQT DECIMAL(4,2), @cuThi DECIMAL(4,2);
    SELECT @cuQT = QuaTrinh, @cuThi = Thi
    FROM dbo.vw_DanhSachLopHocPhan WITH (UPDLOCK, HOLDLOCK)
    WHERE GhiDanhId = @enrollmentId AND LopHocPhanId = @id AND GiangVienId = @gvId;
    IF @@ROWCOUNT = 0 THROW 51007, N'Không tìm thấy sinh viên trong lớp học phần.', 1;
    IF @cuQT IS NOT NULL AND @qt IS NULL THROW 51013, N'Không được xóa điểm quá trình đã nhập.', 1;
    IF @cuThi IS NOT NULL AND @thi IS NULL THROW 51014, N'Không được xóa điểm thi đã nhập.', 1;

    IF @cuQT IS NULL AND @cuThi IS NULL
        INSERT dbo.KetQua (GhiDanhId, QuaTrinh, Thi) VALUES (@enrollmentId, @qt, @thi);
    ELSE
        UPDATE dbo.KetQua SET QuaTrinh = @qt, Thi = @thi WHERE GhiDanhId = @enrollmentId;
    SELECT QuaTrinh AS quaTrinh, Thi AS thi, TongKet AS tongKet
    FROM dbo.vw_DanhSachLopHocPhan WHERE GhiDanhId = @enrollmentId;
    COMMIT TRANSACTION;`, params);
  return rows[0];
}

module.exports = { list, options, save, roster, candidates, enroll, transfer, remove, grade };
