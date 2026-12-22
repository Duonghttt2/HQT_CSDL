-- TV5 · Hàm (Murach ch. 15). Hai hàm: tính tổng kết và xếp loại.
CREATE FUNCTION dbo.fn_TinhTongKet
(
    @DiemQuaTrinh DECIMAL(4,2),
    @DiemThi      DECIMAL(4,2)
)
RETURNS DECIMAL(3,1)
AS
BEGIN
    -- Một trong hai điểm là NULL thì phép cộng trả NULL: chưa đủ điểm, chưa có tổng kết.
    RETURN ROUND(0.4 * @DiemQuaTrinh + 0.6 * @DiemThi, 1);
END;
GO

-- Trả mã trạng thái mà giao diện dùng để hiển thị nhãn kết quả.
CREATE FUNCTION dbo.fn_XepLoaiKetQua
(
    @TongKet DECIMAL(3,1)
)
RETURNS NVARCHAR(20)
AS
BEGIN
    RETURN CASE
        WHEN @TongKet IS NULL THEN N'chuaDu'
        WHEN @TongKet >= 5 THEN N'dat'
        ELSE N'chuaDat'
    END;
END;
GO
