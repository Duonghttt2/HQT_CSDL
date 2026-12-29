# UniDesk

Trong `HQT`, chạy `node setup.js` với `DB_NAME=QLSV_BTL` và `DB_SERVER=.\SQLEXPRESS`.
Nếu `QLSV_BTL` chưa có, chương trình tạo 14 bảng và dữ liệu mẫu. Nếu CSDL đang ở lược đồ
12 bảng cũ của nhóm (có `KetQuaHocTap`/`LichSuSuaDiem`), chương trình sao lưu ra file
`.bak` trong thư mục Backup của SQL Server, chạy `02_CaiDat/upgrade.sql` để nâng cấp và
giữ nguyên dữ liệu nghiệp vụ. Hai bảng điểm cũ chỉ còn trong file sao lưu. Khi chạy lại
trên lược đồ 14 bảng, chương trình chỉ cập nhật đối tượng SQL và quyền, giữ nguyên dữ liệu.

Chạy kiểm tra trên dữ liệu mẫu mới cài (các thao tác được hoàn tác):

```powershell
sqlcmd -b -S .\SQLEXPRESS -E -d QLSV_BTL -f 65001 -i database/01_BaoCao/PhanChung/check.sql
```

`ud_daotao` gọi `usp_LuuLop` và `usp_XepLop`. Hai thủ tục dùng chung khóa giao dịch
`UniDesk.Lop` để tránh tranh chỗ và trùng lịch khi nhiều người thao tác đồng thời.
`usp_XepLop` lấy `MaTaiKhoan` từ `SESSION_CONTEXT`. `ghi_danh` xác nhận thủ công
khi lớp còn chỗ; `go` không tự động nhận người đang chờ.

Lớp mới ở trạng thái `dang_mo`. Khóa lớp (`da_khoa`) khi đạt sĩ số tối thiểu;
có thể mở lại hoặc kết thúc (`ket_thuc`) sau khi xử lý danh sách chờ.
Chỉ hủy (`da_huy`) khi lớp trống và không có người chờ. Hủy và kết thúc là trạng thái cuối.
Ngày ghi danh tính theo ngày máy chủ, gồm hai ngày biên; thời điểm lịch sử lưu theo UTC.
Mẫu `2026-HK1` mở ghi danh từ 30 ngày trước đến 60 ngày sau ngày cài lần đầu.
