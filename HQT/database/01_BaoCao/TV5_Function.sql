CREATE FUNCTION dbo.fn_TrungLich
(@Thu INT, @BatDau INT, @KetThuc INT, @TuNgay DATE, @DenNgay DATE)
RETURNS TABLE AS RETURN
(
    SELECT h.MaLichHoc, h.MaHocKy, h.MaLopHocPhan, h.MaPhong, l.MaGiangVien
    FROM dbo.LichHoc h JOIN dbo.LopHocPhan l
      ON l.MaHocKy=h.MaHocKy AND l.MaLopHocPhan=h.MaLopHocPhan
    CROSS APPLY (VALUES (IIF(h.TuNgay>@TuNgay,h.TuNgay,@TuNgay),
                         IIF(h.DenNgay<@DenNgay,h.DenNgay,@DenNgay))) a(tu,den)
    WHERE l.TrangThai IN ('dang_mo','da_khoa') AND h.Thu=@Thu
      AND h.TietBatDau<=@KetThuc AND h.TietKetThuc>=@BatDau
      -- 1900-01-01 là thứ hai; khoảng giao phải chứa ít nhất một ngày đúng thứ.
      AND DATEDIFF(DAY,a.tu,a.den)>=((@Thu-2-DATEDIFF(DAY,'19000101',a.tu)%7+7)%7)
);
GO
