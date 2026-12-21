# Tên cột khóa trong UniDesk

Mỗi khóa chính tự tăng mang tên `<TênBảng>Id` để trùng với tên khóa ngoại tham chiếu đến nó. `KetQuaHocTap.GhiDanhId` dùng chung khóa với `GhiDanh`, vì mỗi lượt ghi danh có thể chưa có điểm hoặc có một dòng kết quả. Mã nghiệp vụ như `MaSinhVien` độc lập với khóa tự tăng.

Chỉ đặt bí danh trong truy vấn sẽ không đổi tên cột trong SSMS. Đổi tên cột tại chỗ bằng `sp_rename` giữ nguyên bảng, giá trị, bộ đếm và ràng buộc. Cập nhật các đối tượng SQL phụ thuộc trong cùng giao dịch. Hồ sơ sinh viên tham chiếu trực tiếp đến ngành qua `NganhId`.
