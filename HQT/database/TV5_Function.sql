-- TV5: điểm còn thiếu giữ nguyên NULL, điểm 0 vẫn được tính.
CREATE OR ALTER FUNCTION dbo.fn_TinhTongKet
(
    @DiemQuaTrinh DECIMAL(4,2),
    @DiemThi      DECIMAL(4,2)
)
RETURNS DECIMAL(3,1)
AS
BEGIN
    RETURN ROUND(0.4 * @DiemQuaTrinh + 0.6 * @DiemThi, 1);
END;
GO
