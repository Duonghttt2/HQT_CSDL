# Phân công nhóm UniDesk

Môn Hệ quản trị cơ sở dữ liệu · Ca thực hành: __________ · Báo cáo đề cương **thứ Năm tuần 7**.

| Vị trí | Họ tên | Mã sinh viên | Phần SQL và cách trình bày |
|---|---|---|---|
| TV1 | __________ | __________ | `TV1_Transaction.sql`: chuyển lớp thành công, sau đó cho lớp đích hết chỗ để chứng minh hoàn tác. |
| TV2 | __________ | __________ | `TV2_View.sql`: giải thích khóa nối và cách `LEFT JOIN` giữ sinh viên chưa có điểm. |
| TV3 | __________ | __________ | `TV3_Trigger.sql`: so sánh `inserted` với `deleted`, kiểm tra sức chứa cho cả lệnh sửa nhiều lớp. |
| TV4 | __________ | __________ | `TV4_Procedure.sql`: kiểm tra đang học, trùng môn/kỳ, chỗ trống; giải thích thứ tự lấy khóa. |
| TV5 | __________ | __________ | `TV5_Function.sql`: tính tổng kết, làm tròn, phân biệt điểm 0 và `NULL`, đối chiếu bảng điểm. |

**Phần chung:** đọc [hướng dẫn ôn vấn đáp](../database/README.md), thống nhất khóa và ràng buộc trong `schema.sql`, quyền trong `permissions.sql`, sử dụng cùng dữ liệu giả trong `seed.sql` và `catalog-sample.sql`. Mỗi người lưu thay đổi trong tệp của mình để thành viên khác cài lại được bằng `node setup.js`.

**Khi ghép bài:** TV2 dùng hàm của TV5, TV1 gọi thủ tục của TV4. Cài đặt theo thứ tự trong [README](../../README.md). Kiểm tra chéo theo vòng TV1 → TV2 → TV3 → TV4 → TV5 → TV1. Chạy [demo.sql](../database/01_BaoCao/PhanChung/demo.sql) và lưu kết quả trước/sau để trình bày.

[Đề cương](../docs/superpowers/specs/2026-12-20-quan-ly-sinh-vien-design.md) · [Ghi chú kỹ thuật](../docs/superpowers/plans/2026-12-20-quan-ly-sinh-vien.md) · [Checklist](todo.md)
