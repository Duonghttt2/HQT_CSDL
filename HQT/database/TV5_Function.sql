-- TV5 · Hàm (Murach ch. 15). Điểm còn thiếu giữ NULL, điểm 0 vẫn được tính.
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
