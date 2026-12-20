# Checklist bài tập lớn UniDesk

## Đã kiểm tra trên máy phát triển

- [x] Cài CSDL trống, tạo 11 bảng, dữ liệu mẫu, 5 đối tượng SQL và 3 vai trò nghiệp vụ. Chạy lại bộ cài giữ nguyên dữ liệu.
- [x] TV1: chuyển lớp thành công; lớp đích đầy thì khôi phục cả mã ghi danh cũ. Chặn chuyển người đã có điểm thành phần.
- [x] TV2: View trả cả người chưa có điểm và giới hạn danh sách theo giảng viên.
- [x] TV3: từ chối sức chứa dưới sĩ số, chặn đổi môn/kỳ của lớp có ghi danh và thử cập nhật nhiều dòng.
- [x] TV4: thử hai sinh viên tranh một chỗ và một sinh viên đăng ký đồng thời hai lớp cùng môn/kỳ.
- [x] TV5: thử điểm 0, thiếu điểm, làm tròn tại 4,95, cấm xóa điểm và đối chiếu báo cáo.
- [x] Kiểm tra HTTP và SQL theo vai trò; khóa thủ công hoặc sai 5 lần sẽ thu hồi phiên đăng nhập.
- [x] Kiểm tra Chrome ở độ rộng 320, 390, 768, 1024 và 1440 px. Nhập điểm bằng dấu chấm và dấu phẩy.

## Trước khi báo cáo

- [ ] Điền tên, mã sinh viên và ca thực hành trong [bảng phân công](plan.md).
- [ ] Xác nhận với giảng viên cách tính phần Transaction được đóng gói trong `usp_ChuyenLop`.
- [ ] Từng thành viên giải nén trên máy riêng, chạy `Chay-Web.cmd` và `npm.cmd test`.
- [ ] Diễn tập theo [mục 6 đề cương](../docs/superpowers/specs/2026-12-20-quan-ly-sinh-vien-design.md), chụp kết quả truy vấn và màn hình tương ứng cho báo cáo.
