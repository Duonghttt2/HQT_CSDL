# UniDesk — Tổ chức lớp học phần và ghi danh sinh viên

Nhóm 10 · 66HTTT2 · Hệ quản trị cơ sở dữ liệu · Trường Đại học Thủy lợi

## Chạy trên Windows

1. Cài Node.js 22 trở lên (x64), SQL Server Express 2019/2022 hoặc mới hơn và Microsoft ODBC Driver 17 hoặc 18 for SQL Server (x64). Dịch vụ `SQL Server (SQLEXPRESS)` phải đang chạy. Bản thực hành dùng tài khoản Windows có quyền tạo CSDL, tạo đối tượng và `EXECUTE AS USER` trong CSDL này.
2. Mở thư mục `HQT` rồi nhấp đúp **`Chay-Web.cmd`**. Lần đầu cần Internet để tải thư viện npm. Không cần chạy SQL thủ công hoặc khôi phục file `.bak`.
3. Truy cập http://localhost:5186. Giữ cửa sổ chạy web mở. Nhấn Ctrl+C để dừng. Nếu cổng bận, đổi `PORT` trong `.env`. API `/api/health` phải báo `database: QLSV_BTL`.

Hoặc chạy trong thư mục có `package.json`:

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run setup
npm.cmd start
```

`setup.js` dùng CSDL **QLSV_BTL** trên `.\SQLEXPRESS`. Nếu CSDL chưa có, chương trình tạo mới 14 bảng, 21 khóa ngoại, 114 sinh viên, 7 lớp và 159 lượt ghi danh. Nếu `QLSV_BTL` đang là bản cũ của nhóm (lược đồ có bảng điểm), chương trình tự sao lưu vào thư mục Backup của SQL Server rồi nâng cấp lên 14 bảng, giữ nguyên sinh viên, lớp, ghi danh và tài khoản; dữ liệu hai bảng điểm cũ còn trong file `.bak`. Cài lại sau khi nâng cấp chỉ cập nhật đối tượng SQL và quyền, không đặt lại dữ liệu. Để dùng một CSDL mẫu mới hoàn toàn, đặt `DB_NAME` trong `.env` thành tên CSDL mới chưa tồn tại.

## Thành viên dùng SQL Server khác tên

Mỗi thành viên chạy **một CSDL riêng trên máy mình**. Cả nhóm bắt đầu với cùng dữ liệu mẫu; các thay đổi trên web không tự đồng bộ giữa các máy. Git chỉ chia sẻ mã và kịch bản tạo CSDL.

Nếu kết nối trong SSMS bằng `.\SQLEXPRESS`, giữ mặc định. Nếu khác, mở PowerShell tại thư mục `HQT`, chạy `Copy-Item .env.example .env` **chỉ khi chưa có `.env`**, rồi sửa `DB_SERVER` trong `.env`:

| SSMS trên máy bạn | Cấu hình |
|---|---|
| Phiên bản mặc định, không có phần sau dấu `\` | `DB_SERVER=localhost` |
| Ví dụ máy có instance tên SQLEXPRESS01 | `DB_SERVER=.\SQLEXPRESS01` |

Trong bài thực hành, giữ `DB_NAME=QLSV_BTL`. Nếu `.env` cũ đang ghi `DB_NAME=UniDesk14`, chương trình tự dùng `QLSV_BTL`; nên sửa lại thành `DB_NAME=QLSV_BTL`. Không gửi `.env` cho người khác. Cần khởi động lại web sau khi sửa.

## Đăng nhập demo

Mật khẩu chung: `Uni!6146ead666a`. Chỉ dùng với dữ liệu giả lập trên máy cá nhân.

| Tài khoản | Phạm vi |
|---|---|
| `admin` | Tạo tài khoản, gán khoa, khóa và mở khóa |
| `daotao` | Hồ sơ, tra cứu danh mục, mở và điều chỉnh lớp, ghi danh, danh sách chờ, lịch sử, báo cáo |
| `GV01` đến `GV04` | Xem sinh viên, lịch và lớp được phân công |

Sinh viên không đăng nhập. Danh mục môn, phòng, học kỳ và chuyên môn giảng viên được chuẩn bị qua SQL. Khi thêm giảng viên, cần khai báo cặp mã trong `GiangVienMonHoc` trước khi phân công. Mỗi lớp có một giảng viên phụ trách; biểu mẫu lưu một lịch tuần và sửa lịch đầu tiên nếu có nhiều lịch trong SQL. Không quản lý điểm.

## Trình diễn trong kỳ 2026-HK1

1. Đăng nhập `daotao`. Trong **Lớp học phần**, mở lớp thử môn `CSDL`, `GV01`, phòng `A101`, thứ 2 tiết 1–3 với lịch cả kỳ. Lớp trùng phòng với `CSDL-01` sẽ bị từ chối. Thử đổi sang Chủ nhật.
2. Trong `CSDL-01`, chuyển `SV240001` sang `CSDL-02`. Lớp đích từ 0/1 thành 1/1. Tại `CSDL-02` đưa `SV240100` vào danh sách chờ, gỡ `SV240001`, sau đó chọn **Ghi danh** ở dòng đang chờ. Đối chiếu **Lịch sử ghi danh** và **Báo cáo ghi danh**. Các thao tác trên web lưu thật.
3. Đăng nhập `GV01` để kiểm tra phạm vi lớp. Giảng viên không có chức năng ghi danh. Đăng nhập `admin` để quản lý tài khoản.

Đợt ghi danh mẫu kết thúc **60 ngày sau lần tạo CSDL đầu tiên** (với CSDL cũ được nâng cấp, tính từ lúc nâng cấp). Xem mốc cụ thể tại Danh mục đào tạo. Nếu cần thực hành lại sau hạn, dùng một CSDL demo mới. Lịch học mẫu bám theo ngày bắt đầu/kết thúc học kỳ trong CSDL (bản mới: 01/09/2026–31/01/2027).

## Kiểm tra

- `npm.cmd test`: tạo CSDL kiểm thử riêng, chạy kiểm thử SQL + HTTP và dọn CSDL tạm. Cần quyền tạo và xóa CSDL thử nghiệm.
- Chạy `database/01_BaoCao/PhanChung/check.sql` trong SSMS trên `QLSV_BTL` **trước** khi thay đổi dữ liệu mẫu. Kịch bản dùng giao dịch và hoàn tác; chi tiết trong `database/README.md`.
- Các đối tượng TV1–TV5 nằm trong `database/01_BaoCao/`. `setup.js` chạy theo thứ tự phụ thuộc. Khi dùng trình cài không chạy lại các tệp SQL thủ công.

## Tìm tệp trong HQT

- `docs/`: [báo cáo Word](docs/10_66HTTT2_BaoCao_HQTCSDL_KhoaMa.docx), [PDF](docs/10_66HTTT2_BaoCao_HQTCSDL_KhoaMa.pdf), [6 biểu đồ Draw.io](docs/10_66HTTT2_BieuDo.drawio) và [đối chiếu yêu cầu](docs/capability-map.md).
- `database/`: mã SQL gốc. Giữ nguyên đường dẫn và tên tệp vì `setup.js` đọc trực tiếp từ đây.
- `public/`, `controllers/`, `models/`: giao diện, điều khiển và truy vấn. `tests/`: kiểm thử.
- Khi chia sẻ bản mới, bỏ `node_modules`, `.env`, tệp nén và bản sao lưu. Giữ `.env.example`, `package-lock.json` và toàn bộ thư mục `database/`.
