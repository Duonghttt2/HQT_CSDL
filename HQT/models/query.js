'use strict';

const sql = require('mssql/msnodesqlv8');

const principals = {
  admin: 'ud_admin', daotao: 'ud_daotao', giangvien: 'ud_giangvien', xacthuc: 'ud_xacthuc',
};

// Tên USER lấy từ danh sách cố định. Mọi giá trị của biểu mẫu đi qua tham số SQL.
function queryFor(pool, user = { role: 'xacthuc' }) {
  if (!Object.hasOwn(principals, user.role)) throw new Error('Vai trò không hợp lệ.');
  const principal = principals[user.role];
  const gvId = user.role === 'giangvien' ? user.giangVienId : null;
  return async (statement, params = {}) => {
    const request = pool.request().input('gvId', sql.Int, gvId);
    for (const [name, value] of Object.entries(params)) request.input(name, value);
    // Đặt lại phạm vi trên từng lần mượn kết nối, kể cả sau khi đổi tài khoản.
    const result = await request.query(`
      SET NOCOUNT ON;
      SET XACT_ABORT ON;
      EXEC sys.sp_set_session_context N'GiangVienId', @gvId;
      EXECUTE AS USER = '${principal}';
      BEGIN TRY
        ${statement}
      END TRY
      BEGIN CATCH
        IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
        REVERT;
        THROW;
      END CATCH;
      REVERT;`);
    return result.recordsets;
  };
}

module.exports = { queryFor };
