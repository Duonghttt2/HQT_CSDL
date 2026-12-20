# Bản đồ chức năng UniDesk

Mỗi dòng chỉ ra tệp xử lý cùng tên trong `controllers/`, `models/` và `public/js/`. `server.js` kết nối các bộ điều khiển; `models/query.js` chọn người dùng SQL cho từng truy vấn.

| Chức năng | Vai trò | Tệp MVC | Bảng và xử lý SQL |
|---|---|---|---|
| Đăng nhập, tài khoản | Cả ba đăng nhập; `admin` tạo, khóa, mở khóa | `accounts.js`, màn hình đăng nhập ở `public/js/core.js` | `TaiKhoan`, `GiangVien`, tạo hai bản ghi trong một giao dịch |
| Hồ sơ | `daotao` | `students.js` | `SinhVien`, `LopHanhChinh`, `Nganh` |
| Sinh viên của tôi | `giangvien` | `students.js` | View TV2 lọc theo giảng viên |
| Lớp và phân công | `daotao` chỉnh sửa; `giangvien` xem lớp được giao | `classes.js` | `LopHocPhan`, `MonHoc`, `HocKy`, `GiangVien`, Trigger TV3 |
| Ghi danh, gỡ, chuyển | `daotao` | `classes.js` | `GhiDanh`, Procedure TV4, Transaction TV1 |
| Nhập và sửa điểm | `giangvien` được phân công | `classes.js` | `KetQua`, View TV2, Function TV5 |
| Tổng quan và báo cáo | `daotao` toàn trường; `giangvien` theo lớp | `reports.js`, bảng lớp dùng chung `classes.js` | View TV2, `COUNT`, `AVG`, `GROUP BY` |

Danh mục khoa, ngành, lớp hành chính, môn và học kỳ được chuẩn bị trong SQL Server. [Đề cương và ERD](../docs/superpowers/specs/2026-12-20-quan-ly-sinh-vien-design.md) · [Quyền SQL](../database/permissions.sql)
