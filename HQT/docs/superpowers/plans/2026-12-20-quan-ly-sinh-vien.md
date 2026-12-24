# UniDesk · Ghi chú kỹ thuật và kiểm tra tích hợp

[Thiết kế và ERD](../specs/2026-12-20-quan-ly-sinh-vien-design.md) · [Cách chạy](../../../../README.md) · [Phân công](../../../tasks/plan.md) · [Ôn vấn đáp](../../../database/README.md)

## Cấu trúc MVC

Node.js 22+, Express 5 và SQL Server. Giao diện trong `public/` gọi API cùng nguồn; mỗi bộ điều khiển kiểm tra phiên, vai trò và dữ liệu trước khi gọi Model. Thư viện `mssql` sử dụng `msnodesqlv8` qua ODBC. Giao diện, máy chủ và SSMS cùng đọc kết quả tính từ `dbo.fn_TinhTongKet` qua View.

Các thay đổi từ bản đầu: tách truy vấn ra khỏi `server.js`, chuyển công thức và ghi danh sang SQL, bổ sung chuyển lớp, dùng lại menu trái xanh lá. Danh mục ít thay đổi được quản lý bằng SQL. Cách này giảm số biểu mẫu và giữ một công thức tính điểm cho cả danh sách lớp và báo cáo.

## Truy vết thao tác trên web

Tham số `:id` nhận mã tài khoản, mã sinh viên hoặc cặp `MaHocKy~MaLopHocPhan` (ví dụ `2026-HK1~CSDL-01`) tùy đường dẫn. Trường `lopMoi` cũng nhận cặp mã này.

| API | Điều kiện và kết quả |
|---|---|
| `POST /api/login`, `POST /api/logout`, `GET /api/me` | Sai 5 lần khóa 15 phút. Phiên trong bộ nhớ, hết hạn sau 4 giờ, thu hồi ngay khi khóa. |
| `POST /api/accounts`, `POST /api/accounts/:id/lock` | Chỉ quản trị. Tạo tài khoản và giảng viên trong một giao dịch. Chặn tự khóa. |
| `PUT /api/accounts/:id/faculty` | Quản trị cập nhật khoa công tác cho giảng viên. |
| `GET /api/catalog` | Phòng đào tạo xem ngành và môn học và các mốc của học kỳ. |
| `GET /api/classes/:id/history` | Phòng đào tạo hoặc giảng viên phụ trách xem lịch sử sửa điểm của lớp. |
| `GET /api/majors` | Danh sách ngành cho bộ lọc và biểu mẫu sinh viên. |
| `GET/POST /api/students`, `PUT /api/students/:id` | Đào tạo lọc theo `?major=<maNganh>`, thêm và sửa hồ sơ với `maNganh`. Ngừng học giữ ghi danh cũ. |
| `GET /api/my-students`, `GET /api/classes/:id` | Giới hạn theo vai trò và phân công; danh sách có cả người thiếu điểm. |
| `POST /api/classes`, `PUT /api/classes/:id` | Đào tạo phân công tài khoản giảng dạy. Trigger kiểm tra tất cả lớp bị sửa. |
| `POST /api/classes/:id/enroll` | Chỉ phòng đào tạo. Nhận `maSinhVien`. `usp_GhiDanhSinhVien` khóa sinh viên và lớp trước khi kiểm tra và ghi. |
| `DELETE /api/classes/:id/enroll/:maSinhVien` | Chặn gỡ nếu có ít nhất một điểm. Khóa ngoại từ `KetQuaHocTap` bảo vệ ghi danh. |
| `POST /api/classes/:id/transfer` | Nhận `maSinhVien`, `lopMoi`. TV1 xóa ghi danh cũ, gọi TV4 trong cùng giao dịch. Lỗi ở TV4 sẽ khôi phục dòng cũ. |
| `PUT /api/classes/:id/grade` | Nhận `maSinhVien`, `quaTrinh`, `thi`. Đối chiếu giảng viên, lớp và ghi danh trong cùng giao dịch. Trả điểm và kết quả từ View. |
| `GET /api/dashboard`, `GET /api/reports` | Thống kê số sinh viên riêng biệt và số lượt ghi danh; báo cáo lọc theo `term`, `section`, `student`. |

HTTP 400: dữ liệu sai; 401: thiếu hoặc hết phiên; 403: sai quyền; 404: không tìm thấy bản ghi trong lớp; 409: xung đột nghiệp vụ. Máy chủ chỉ trả thông báo SQL do nhóm định nghĩa hoặc thông báo lỗi chung.

## Kiểm tra sau khi ghép mã

1. Chạy `node setup.js`, rồi `npm.cmd test`. Kiểm thử tự tạo CSDL tạm. Đối chiếu `tests/unit.test.js` với dữ liệu nhập và `tests/flow.test.js` với kết quả HTTP, SQL và quyền thực thi.
2. Kiểm tra `UPDLOCK, HOLDLOCK` bằng hai lần ghi danh đồng thời. Hai sinh viên tranh chỗ cuối: đúng một lượt thành công. Cùng một sinh viên vào hai lớp cùng môn/kỳ: cũng chỉ một lượt thành công.
3. Mở `database/01_BaoCao/PhanChung/demo.sql` trong SSMS. Đối chiếu số liệu sau chuyển lớp; thử tài khoản khác lớp và kiểm tra quyền `EXECUTE`, `SELECT`, `INSERT` trên từng đối tượng.
4. Thử `Chay-Web.cmd` trong bản giải nén sạch, sau đó chạy lại. Kiểm tra `http://localhost:5186/api/health` trả đúng tên CSDL. Chỉ gửi mã nguồn, dữ liệu mẫu, giấy phép tài nguyên và tài liệu.
