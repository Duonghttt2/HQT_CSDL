# Khóa nghiệp vụ trong UniDesk

Các bảng danh mục và hồ sơ có khóa chính là mã dạng chuỗi, giữ cả số 0 ở đầu. `MaTaiKhoan` là tên đăng nhập; `MaHocKy` ghép năm bắt đầu với số học kỳ, ví dụ `2026-HK1`.

`LopHocPhan` có khóa `(MaHocKy, MaLopHocPhan)`. Thêm `MaSinhVien` vào đầu cặp này để xác định một lượt `GhiDanh`. `KetQuaHocTap` dùng chung ba cột đó làm PK và FK, nên một lượt có tối đa một kết quả. Thêm `ThoiDiemSua` vào cuối bộ ba để xác định từng dòng `LichSuSuaDiem`.

Khi đổi mã sinh viên hoặc mã lớp, `ON UPDATE CASCADE` cập nhật cả ghi danh, kết quả và lịch sử. Các mã danh mục khác cần giữ ổn định khi đang có tham chiếu. [Bộ cài](../../../setup.js) sao lưu, kiểm tra bản sao rồi chuyển các liên kết cũ trong một giao dịch. Nếu chuyển đổi thất bại, kiểm tra thông báo lỗi và dữ liệu trước khi chạy lại. Để quay về phiên bản trước, khôi phục bản sao vào CSDL riêng và dùng cùng mã nguồn cũ.
