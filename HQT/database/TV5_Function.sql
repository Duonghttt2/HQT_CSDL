-- TV5: điểm còn thiếu giữ nguyên NULL, điểm 0 vẫn được tính.
CREATE OR ALTER FUNCTION dbo.fn_TinhTongKet
(
    @QuaTrinh DECIMAL(4,2),
    @Thi      DECIMAL(4,2)
)
RETURNS DECIMAL(3,1)
AS
BEGIN
    RETURN ROUND(0.4 * @QuaTrinh + 0.6 * @Thi, 1);
END;
GO
