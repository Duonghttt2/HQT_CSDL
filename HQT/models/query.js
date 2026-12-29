'use strict';

const sql = require('mssql/msnodesqlv8');

const principals = {
  admin: 'ud_admin', daotao: 'ud_daotao', giangvien: 'ud_giangvien', xacthuc: 'ud_xacthuc',
};

// Tên USER lấy từ danh sách cố định. Mọi giá trị của biểu mẫu đi qua tham số SQL.
function queryFor(pool, user = { role: 'xacthuc' }) {
  if (!Object.hasOwn(principals, user.role)) throw new Error('Vai trò không hợp lệ.');
  const principal = principals[user.role];
  const gvCode = user.role === 'giangvien' ? user.maGiangVien : null;
  return async (statement, params = {}) => {
    const request = pool.request().input('gvCode', sql.NVarChar(20), gvCode);
    request.input('actorId', sql.NVarChar(50), user.id ?? null);
    for (const [name, value] of Object.entries(params)) request.input(name, value);
    // Đặt lại phạm vi trên từng lần mượn kết nối, kể cả sau khi đổi tài khoản.
    const result = await request.query(`
      SET NOCOUNT ON;
      SET XACT_ABORT ON;
      EXEC sys.sp_set_session_context N'MaGiangVien', @gvCode;
      EXEC sys.sp_set_session_context N'MaTaiKhoan', @actorId;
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

// URL của lớp ghép hai mã bằng ~, ký tự nằm ngoài tập ký tự của mã.
function sectionParams(key) {
  const [termCode, classCode] = key ? key.split('~') : [null, null];
  return { termCode, classCode };
}

module.exports = { queryFor, sectionParams };
