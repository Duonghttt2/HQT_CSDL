# UniDesk · Quản lý sinh viên đại học

Bài tập lớn môn **Hệ quản trị cơ sở dữ liệu** (nhóm 5 người): website quản lý sinh viên dùng **Node.js/Express theo mô hình MVC** và **SQL Server**. Giảng viên đăng nhập theo một trong ba vai trò; sinh viên chỉ có hồ sơ, không có tài khoản.

> **Thành viên nhóm mới bắt đầu:** làm theo **mục 1 → 8** để cài, chạy web, mở CSDL và tạo sơ đồ quan hệ. Các mục **10 → 12** dành cho báo cáo và phát triển thêm.

> **Ôn vấn đáp:** mở [hướng dẫn 13 tệp SQL và câu hỏi cho 5 thành viên](HQT/database/README.md), [sơ đồ quan hệ](HQT/docs/10_66HTTT2_CSDL_UniDesk.pdf) và [10 truy vấn đối chiếu](HQT/database/01_BaoCao/PhanChung/demo.sql).

---

## 1. Tổng Quan Thư Mục

| Nên gửi | Không nên gửi |
|---|---|
| Thư mục `HQT` (giữ nguyên cấu trúc) và `README.md` | Thư mục `node_modules` (rất nặng, phụ thuộc từng máy) |
| | Tệp `.env`, `.mdf`, `.ldf`, `.bak` và thư mục `backups/` |
| | Thư mục công cụ cá nhân bên ngoài |

- **Làm việc trực tiếp trong thư mục `HQT`.** Mỗi thành viên dùng SQL Server trên máy mình. Git chỉ đồng bộ mã nguồn và các tệp SQL; không cần nén ZIP.
- **Nếu clone từ GitHub**, mở thư mục `HQT` trong dự án.
- **Nếu nhận folder:** mở thư mục `HQT`. Bên trong phải có `Chay-Web.cmd`, `server.js`, `database/`, `public/`. Không kéo `Chay-Web.cmd` ra khỏi thư mục.

---

## 2. Cài đặt trên máy cá nhân (chỉ làm một lần)

| Thành phần | Yêu cầu | Dùng để |
|---|---|---|
| Windows | 64-bit | Hệ điều hành |
| Node.js | **22 trở lên** (kèm npm) — [nodejs.org](https://nodejs.org) | Chạy web |
| SQL Server Express | [Tải SQL Server Express](https://www.microsoft.com/sql-server/sql-server-downloads), cài Database Engine với tên instance `SQLEXPRESS` | Chứa CSDL `QLSV_BTL` |
| ODBC Driver for SQL Server | **17 hoặc 18** (x64) — [tải tại đây](https://learn.microsoft.com/sql/connect/odbc/download-odbc-driver-for-sql-server) | Kết nối web với SQL Server |
| SQL Server Management Studio (SSMS) | Bản mới (khuyên dùng SSMS 22) — [tải tại đây](https://learn.microsoft.com/ssms/download-sql-server-management-studio-ssms) | Xem bảng, chạy SQL, mở sơ đồ |

Kiểm tra nhanh trong PowerShell:

```powershell
node -v                           # v22.x trở lên
Get-Service -Name 'MSSQL$SQLEXPRESS'  # trạng thái Running
```

Mặc định web dùng **Windows Authentication** với `.\SQLEXPRESS`. Dấu `.` chỉ máy đang chạy web. Nếu dịch vụ trên đang chạy và tài khoản Windows có quyền tạo CSDL, bạn có thể chạy ngay mà không cần tạo `.env` hay sửa tên máy trong mã nguồn. Nếu dùng instance khác, xem mục 11.

---

## 3. Chạy web (3 bước)

1. Mở thư mục **`HQT`** chứa `Chay-Web.cmd`.
2. Nhấp đúp **`Chay-Web.cmd`**.
3. Chờ đến khi cửa sổ lệnh hiện dòng cuối:

   ```text
   UniDesk: http://localhost:5186 · SQL Server: .\SQLEXPRESS · CSDL: QLSV_BTL
   ```

   Trình duyệt tự mở; nếu không, tự vào **http://localhost:5186**.

**`Chay-Web.cmd` tự làm hết các việc sau — không cần chạy tay tệp SQL nào:**

- Lần đầu: cài thư viện Node (cần Internet).
- Tạo CSDL `QLSV_BTL` trên `.\SQLEXPRESS` nếu chưa có.
- Tạo 11 bảng và nạp dữ liệu mẫu (114 sinh viên, 7 lớp học phần, 159 ghi danh, 125 dòng điểm).
- Cài 5 phần SQL (`TV1`–`TV5`) và phân quyền.
- Khởi động web. Các lần chạy sau **không ghi đè** dữ liệu đã nhập.

> **Lưu ý:** giữ cửa sổ lệnh mở trong lúc dùng web. Dừng web: nhấn `Ctrl+C` trong cửa sổ lệnh. Chạy lại: nhấp đúp `Chay-Web.cmd`.

**Nếu đã dùng LocalDB**, hãy đóng web cũ trước khi chạy bản mới. Hai instance lưu dữ liệu riêng, kể cả khi CSDL trùng tên. Việc đổi server không tự sao chép dữ liệu hoặc sơ đồ từ LocalDB. Để tiếp tục dùng bản cũ, đặt `DB_SERVER=(localdb)\MSSQLLocalDB` trong `HQT\.env`. Để dùng Express, kiểm tra xem `.env` có còn trỏ đến LocalDB không.

**Nâng cấp sang khóa theo mã.** Đóng web cũ, kiểm tra `DB_SERVER` và `DB_NAME` rồi chạy `HQT\Chay-Web.cmd`. Bộ cài tạo và kiểm tra bản sao lưu `*_before_codes_*.bak` trong thư mục Backup của SQL Server trước khi đổi cấu trúc. Nếu không sao lưu được, quá trình chuyển đổi sẽ dừng.

[Script chuyển đổi](HQT/database/02_CaiDat/migrate-codes.sql) tra mã từ các liên kết hiện có, kiểm tra dữ liệu và thay khóa trong cùng giao dịch với các đối tượng SQL. Nếu có lỗi, giao dịch được hoàn tác. Khi cần quay về bản cũ, khôi phục bản sao vào CSDL riêng và dùng mã nguồn tương ứng. Đăng nhập lại sau khi nâng cấp, mở lớp từ danh sách để lấy đường dẫn mới như `#/class/2026-HK1~CSDL-01`.

Với bản còn lớp hành chính, [script rút gọn](HQT/database/02_CaiDat/simplify.sql) lấy ngành của từng sinh viên từ lớp cũ rồi bỏ `LopHanhChinh` và `NganhMonHoc`. Thông tin lớp hành chính, năm nhập học và chương trình môn theo ngành còn trong bản sao lưu. Các lượt ghi danh, tài khoản và điểm được giữ nguyên. Bộ cài cập nhật cấu trúc, đối tượng SQL và phân quyền trong cùng giao dịch. Không chạy riêng script chuyển đổi hoặc nạp lại dữ liệu mẫu.

Trong SSMS, làm mới **Tables** rồi tạo sơ đồ 11 bảng theo mục 6. Sơ đồ đã lưu trước đây chỉ chứa bố cục cũ. [Xem ngay sơ đồ 11 bảng](HQT/docs/10_66HTTT2_CSDL_UniDesk.pdf).

---

## 4. Đăng nhập

Mở **http://localhost:5186**, dùng chung mật khẩu **`Uni!6146ead666a`**:

| Tài khoản | Vai trò | Làm được gì trên web |
|---|---|---|
| `GV01` → `GV04` | Giảng viên | Xem sinh viên, lớp, kết quả lớp được phân công; nhập/sửa điểm lớp mình dạy |
| `daotao` | Đào tạo | Quản lý hồ sơ, xem danh mục, mở và khóa lớp, phân công, ghi danh, chuyển lớp, xem lịch sử điểm và báo cáo toàn trường |
| `admin` | Quản trị | Tạo tài khoản kèm hồ sơ giảng viên, chọn vai trò, cập nhật khoa, khóa và mở khóa tài khoản |

Mở **http://localhost:5186/api/health** để kiểm tra kết nối. Theo mặc định, JSON có `"server":".\\SQLEXPRESS"` và `"database":"QLSV_BTL"`. Trong SSMS chỉ nhập một dấu `\`.

Dữ liệu và mật khẩu chỉ dùng để thực hành cục bộ. Mỗi máy có **CSDL riêng**; thay đổi dữ liệu trên một máy không tự đồng bộ sang máy khác.

---

## 5. Mở CSDL `QLSV_BTL` trong SQL Server (SSMS)

### 5.1. Kết nối

1. Mở **SSMS**.
2. Trong hộp **Connect to Server**:
   - **Server name:** `.\SQLEXPRESS` (hoặc giá trị `DB_SERVER` nếu đã tùy chỉnh)
   - **Authentication:** `Windows Authentication`
3. Bấm **Connect**.

### 5.2. Xem bảng và đối tượng SQL

Ở khung **Object Explorer** bên trái, mở lần lượt:

```text
.\SQLEXPRESS
└── Databases
    └── QLSV_BTL
        ├── Database Diagrams       ← sơ đồ quan hệ (xem mục 6)
        ├── Tables                  ← 11 bảng nghiệp vụ
        │   ├── dbo.LopHocPhan → Triggers → trg_GiuSucChuaLop
        │   └── dbo.KetQuaHocTap → Triggers → trg_LichSuSuaDiem
        ├── Views                   ← dbo.vw_DanhSachLopHocPhan, dbo.vw_LichSuSuaDiem
        ├── Programmability
        │   ├── Stored Procedures   ← dbo.usp_GhiDanhSinhVien, dbo.usp_ChuyenLop
        │   └── Functions → Scalar-valued Functions → dbo.fn_TinhTongKet
        └── Security                ← vai trò và người dùng SQL
```

- Xem dữ liệu một bảng: chuột phải bảng → **Select Top 1000 Rows**.
- Xem cấu trúc cột/khóa: chuột phải bảng → **Design**.
- Muốn xem nhanh danh sách bảng bằng SQL, mở **New Query** và chạy:

  ```sql
  USE QLSV_BTL;
  SELECT name FROM sys.tables WHERE is_ms_shipped = 0 AND name <> N'sysdiagrams' ORDER BY name;
  ```

### 5.3. 11 bảng nghiệp vụ

**Khóa chính (PK)** xác định duy nhất một dòng trong bảng. **Khóa ngoại (FK)** tham chiếu đến một khóa của bảng khác. Trong UniDesk, hai đầu mỗi liên kết dùng cùng tên cột. Ví dụ: `GhiDanh.MaSinhVien` tham chiếu `SinhVien.MaSinhVien`. SQL Server dùng ràng buộc `FOREIGN KEY` để bảo đảm liên kết này.

| Bảng | Ý nghĩa | Khóa chính (PK) | Khóa ngoại (FK) → bảng được tham chiếu | Số dòng mẫu |
|---|---|---|---|---:|
| `TaiKhoan` | Tài khoản đăng nhập | `MaTaiKhoan` | — | 6 |
| `GiangVien` | Hồ sơ giảng viên | `MaGiangVien` | `MaTaiKhoan` → `TaiKhoan`<br>`MaKhoa` → `Khoa` | 6 |
| `Khoa` | Khoa đào tạo | `MaKhoa` | — | 5 |
| `Nganh` | Ngành đào tạo | `MaNganh` | `MaKhoa` → `Khoa` | 5 |
| `SinhVien` | Hồ sơ sinh viên | `MaSinhVien` | `MaNganh` → `Nganh` | 114 |
| `MonHoc` | Môn học | `MaMonHoc` | `MaKhoa` → `Khoa` | 6 |
| `HocKy` | Học kỳ | `MaHocKy` | — | 1 |
| `LopHocPhan` | Lớp mở cho một môn trong một học kỳ | `(MaHocKy, MaLopHocPhan)` | `MaMonHoc` → `MonHoc`<br>`MaHocKy` → `HocKy`<br>`MaGiangVien` → `GiangVien` | 7 |
| `GhiDanh` | Phòng đào tạo xếp một sinh viên vào lớp | `(MaSinhVien, MaHocKy, MaLopHocPhan)` | `MaSinhVien` → `SinhVien`<br>`(MaHocKy, MaLopHocPhan)` → `LopHocPhan` | 159 |
| `KetQuaHocTap` | Điểm của một lượt ghi danh | `(MaSinhVien, MaHocKy, MaLopHocPhan)` | `(MaSinhVien, MaHocKy, MaLopHocPhan)` → `GhiDanh` | 125 |
| `LichSuSuaDiem` | Những lần sửa điểm | `(MaSinhVien, MaHocKy, MaLopHocPhan, ThoiDiemSua)` | `(MaSinhVien, MaHocKy, MaLopHocPhan)` → `KetQuaHocTap`<br>`MaTaiKhoan` → `TaiKhoan` | 0 |

- `MaSinhVien` là khóa chính dạng chuỗi, ví dụ `SV240001`. `MaTaiKhoan` chính là tên đăng nhập, `MaHocKy` có dạng `2026-HK1`.
- `GhiDanh` dùng khóa chính `(MaSinhVien, MaHocKy, MaLopHocPhan)` để ngăn ghi danh trùng. Khi đổi mã sinh viên hoặc mã lớp, SQL Server cập nhật các tham chiếu tới ghi danh, kết quả và lịch sử.
- `KetQuaHocTap` dùng cùng bộ ba làm PK và FK tới `GhiDanh`. Mỗi lượt có tối đa một dòng kết quả. `ThoiDiemSua` phân biệt các lần sửa cùng kết quả.
- `GiangVien.MaTaiKhoan` là FK có ràng buộc `UNIQUE`: mỗi giảng viên có một tài khoản và mỗi tài khoản gắn với tối đa một hồ sơ giảng viên.

### Quy tắc sử dụng nội bộ

- `SinhVien` chỉ lưu hồ sơ. Chỉ ba vai trò `admin`, `daotao`, `giangvien` được đăng nhập. Phòng đào tạo thực hiện ghi danh. Tên `GhiDanh` được giữ để khớp với nghiệp vụ và thủ tục `usp_GhiDanhSinhVien`.
- Chỉ sinh viên có `TrangThaiHocTap = 'dang_hoc'` mới được xếp hoặc chuyển lớp. Bảo lưu, thôi học, tốt nghiệp và ngừng học đều giữ lịch sử cũ. Trạng thái cũ `DangHoc = 0` được chuyển thành `ngung_hoc` vì chưa biết lý do cụ thể.
- Mã lớp học phần duy nhất trong từng kỳ theo `(MaHocKy, MaLopHocPhan)`. Lớp đang mở cho phép ghi danh, gỡ, chuyển và nhập điểm. Lớp khóa ghi danh vẫn cho nhập điểm. Lớp đã kết thúc hoặc đã hủy chỉ cho xem danh sách và điểm. Chỉ hủy được lớp trống.
- Học kỳ có `NamBatDau`, `SoHocKy`, `NgayBatDau`, `NgayKetThuc` và `HanNhapDiem`. Hạn nhập điểm tùy chọn tính đến hết ngày theo giờ Việt Nam. Ngày kết thúc học kỳ không tự đóng nhập điểm.
- **Danh mục đào tạo** liệt kê ngành, môn học và lịch học kỳ. Mỗi sinh viên thuộc một ngành và có thể ghi danh nhiều lớp học phần, kể cả lớp có sinh viên từ nhiều ngành.
- Trong lớp, **Lịch sử sửa điểm** cho biết điểm trước và sau, người sửa và thời điểm. Giảng viên chỉ xem lớp được giao, phòng đào tạo xem toàn trường. Lưu lần đầu hoặc lưu lại cùng giá trị không sinh lịch sử. Cập nhật trực tiếp từ SSMS không gắn tài khoản web. Điểm cũ chưa biết thời gian sửa giữ `NgayCapNhat = NULL`.
- Các cột mã và tên dùng tên đầy đủ như `MaGiangVien`, `TenMonHoc`, `MaLopHocPhan`. Cột điểm là `DiemQuaTrinh` và `DiemThi`. Hồ sơ sinh viên dùng `maNganh` để chọn ngành.

### 5.4. Không thấy `QLSV_BTL` trong SSMS?

1. Chưa chạy `Chay-Web.cmd` lần nào → chạy một lần rồi quay lại SSMS nhấn **F5** ở Object Explorer.
2. Kiểm tra tên server và CSDL trong cửa sổ lệnh khi chạy web. Trong SSMS, chọn đúng server (mặc định `.\SQLEXPRESS`) và `Windows Authentication`.

---

## 6. Tạo và mở sơ đồ quan hệ (Database Diagram)

> **Vì sao máy mới chưa có sẵn sơ đồ?** Sơ đồ `dbo.ERD_QLSV_BTL` được lưu **bên trong CSDL** trên máy tạo ra nó. Khi thành viên chạy web lần đầu, CSDL mới được tạo từ `schema.sql` + `seed.sql` + `catalog-sample.sql` nên chưa có sơ đồ. Mỗi máy chỉ cần **tạo một lần** (khoảng 1 phút), sau đó sơ đồ được lưu lại trong CSDL của máy đó.

Nếu đã có sơ đồ cũ, có thể lưu sơ đồ mới với tên `ERD_QLSV_BTL_11` để giữ bố cục cũ. Bảng `sysdiagrams` do SSMS quản lý, không tính vào 11 bảng nghiệp vụ.

### Các bước tạo (làm một lần)

1. Trong SSMS, mở `Databases → QLSV_BTL`.
2. Chuột phải **`Database Diagrams`** → chọn **`New Database Diagram`**.
3. Nếu SSMS hỏi *“This database does not have one or more of the support objects required to use database diagramming. Do you wish to create them?”* → bấm **`Yes`**, chờ vài giây.
4. Trong hộp **Add Table**: chọn **11 bảng nghiệp vụ** trong mục 5.3, bỏ qua `sysdiagrams` nếu thấy → bấm **`Add`** → bấm **`Close`**.
5. SSMS tự vẽ 11 bảng và **13 đường quan hệ** dựa trên khóa ngoại có sẵn trong CSDL.
6. Chỉnh khung nhìn: ở thanh công cụ chọn **`Zoom...` → `To Fit`** để thấy toàn bộ; hoặc `75%` / `100%` để xem chi tiết. Có thể kéo các bảng để sắp xếp lại.
7. Lưu sơ đồ: nhấn **`Ctrl+S`** → đặt tên **`ERD_QLSV_BTL`** → **`OK`**.

Sau khi lưu, sơ đồ nằm tại `QLSV_BTL → Database Diagrams → dbo.ERD_QLSV_BTL` — lần sau chỉ cần nhấp đúp để mở.

### Cách đọc sơ đồ

- 🔑 **Biểu tượng chìa khóa:** khóa chính (Primary Key).
- **Đường nối:** quan hệ khóa ngoại (Foreign Key) giữa 2 bảng.
- **Ký hiệu `1` và `∞`:** một bên là 1, bên kia là nhiều. Ví dụ: một `Khoa` có nhiều `Nganh`; một `SinhVien` có nhiều `GhiDanh`; một `GhiDanh` có tối đa một `KetQuaHocTap`.

### Sơ đồ mẫu

[Tổng quan 11 bảng và các cột khóa của UniDesk](HQT/docs/10_66HTTT2_CSDL_UniDesk.pdf)

Xem [sơ đồ quan hệ và tên cột khóa](HQT/docs/superpowers/specs/2026-12-20-quan-ly-sinh-vien-design.md#4-mô-hình-dữ-liệu). Để đối chiếu với CSDL trên máy, chạy [demo.sql](HQT/database/01_BaoCao/PhanChung/demo.sql) trong SSMS. Bảng kết quả thứ hai liệt kê 13 liên kết theo chiều **bảng tham chiếu · khóa ngoại → bảng được tham chiếu · khóa chính**.

---

## 7. Chạy bằng VS Code (nếu không dùng `Chay-Web.cmd`)

Mở thư mục `HQT` trong VS Code → **Terminal → New Terminal** → chạy lần lượt:

```powershell
npm.cmd ci --ignore-scripts   # chỉ lần đầu, hoặc khi thay package-lock.json
node setup.js                 # tạo/cập nhật CSDL + 5 phần SQL + phân quyền
npm.cmd start                 # chạy web tại http://localhost:5186
```

Dùng `npm.cmd` thay vì `npm` vì PowerShell có thể chặn `npm.ps1`. Chạy kiểm thử: `npm.cmd test` (dùng CSDL tạm, không ảnh hưởng dữ liệu chính).

---

## 8. Checklist xác nhận đã chạy đúng

- [ ] Web mở được tại `http://localhost:5186` và đăng nhập được bằng `GV01`.
- [ ] `http://localhost:5186/api/health` báo đúng `server` và `database` như trong cửa sổ lệnh.
- [ ] SSMS thấy `QLSV_BTL` với 11 bảng.
- [ ] `Database Diagrams → dbo.ERD_QLSV_BTL` mở được, có 11 bảng và 13 đường quan hệ.
- [ ] (Tuỳ chọn) `npm.cmd test` báo đạt tất cả ca kiểm thử.

---

## 9. Lỗi thường gặp và cách xử lý

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `'node' is not recognized` hoặc cmd báo *Cần Node.js 22 trở lên* | Chưa cài Node.js hoặc bản quá cũ | Cài Node.js bản LTS x64 từ nodejs.org, đóng rồi mở lại cửa sổ lệnh |
| Lỗi kết nối SQL Server / ODBC | Dịch vụ chưa chạy, sai instance hoặc thiếu driver | Kiểm tra `SQL Server (SQLEXPRESS)` trong `services.msc`, tên instance và ODBC Driver 17/18 x64 |
| Lỗi khi chạy vì `node_modules` | Đã chép thư mục `node_modules` từ máy khác | Xoá `node_modules`, chạy lại `Chay-Web.cmd` để tự cài thư viện theo máy |
| Cổng 5186 báo bận | Một chương trình khác hoặc cửa sổ UniDesk cũ còn chạy | Đóng cửa sổ UniDesk cũ hoặc chương trình đang giữ cổng 5186 rồi chạy lại |
| SSMS không thấy `QLSV_BTL` | Chưa chạy web lần nào hoặc kết nối sai server | Chạy `Chay-Web.cmd` một lần rồi kết nối `.\SQLEXPRESS` bằng Windows Authentication và nhấn F5 |
| Không tạo được Diagram | Chưa bấm `Yes` khi SSMS hỏi tạo support objects | Làm lại mục 6, bước 3 |
| SSMS kết nối được nhưng web báo sai instance | Tên instance trên máy khác `SQLEXPRESS` | Ghi tên server đang dùng trong SSMS vào `DB_SERVER` theo mục 11 rồi khởi động lại web |

---

## 10. Trình bày 5 phần SQL (khi báo cáo)

Mở SSMS, kết nối đúng server và CSDL tại [api/health](http://localhost:5186/api/health), mặc định `.\SQLEXPRESS` → `QLSV_BTL`. Chạy [HQT/database/01_BaoCao/PhanChung/demo.sql](HQT/database/01_BaoCao/PhanChung/demo.sql) trước và sau các thao tác để đối chiếu. Tệp này chỉ đọc dữ liệu. Xem [câu hỏi và kịch bản diễn tập theo thứ tự](HQT/database/README.md) để biết từng bước làm thay đổi số liệu nào.

| Người | Tệp SQL | Thao tác trên web |
|---|---|---|
| TV1 · Transaction | [usp_ChuyenLop](HQT/database/01_BaoCao/TV1_Transaction.sql) | `daotao` mở **Lớp học phần → CSDL-01**. Chuyển `SV240001` sang `CSDL-02` có một chỗ. Thử chuyển tiếp `SV240006`: lớp đầy, giao dịch hoàn tác và giữ nguyên lượt ghi danh cũ. |
| TV2 · View | [vw_DanhSachLopHocPhan](HQT/database/01_BaoCao/TV2_View.sql) | Xem danh sách lớp. Đối chiếu hai sinh viên trên và cả người chưa có điểm. |
| TV3 · Trigger | [trg_GiuSucChuaLop](HQT/database/01_BaoCao/TV3_Trigger.sql) | Chọn **Sửa lớp** ở `CSDL-01`, thử giảm sức chứa xuống 30 khi sĩ số lớn hơn 30. SQL Server từ chối. |
| TV4 · Stored Procedure | [usp_GhiDanhSinhVien](HQT/database/01_BaoCao/TV4_Procedure.sql) | `daotao` thêm hồ sơ `SVTEST`, chọn ngành `CNTT`. Ghi danh vào `CSDL-01`. Sinh viên này không còn trong danh sách được ghi danh cùng môn và kỳ. |
| TV5 · Function | [fn_TinhTongKet](HQT/database/01_BaoCao/TV5_Function.sql) | `GV01` mở `CSDL-01` và lưu điểm `8` và `7` cho `SVTEST`. Xem **Kết quả học tập**: tổng kết `7,4`, trạng thái **Đạt**. `GV02` không xem hay sửa được điểm lớp này. |

TV1 đặt các lệnh điều khiển giao dịch trong thủ tục `usp_ChuyenLop`. Thủ tục này gọi phần ghi danh của TV4, `COMMIT` khi thành công và `ROLLBACK` nếu có lỗi. Ngoài 5 phần chính, TV2 có thêm `vw_LichSuSuaDiem` và TV3 có thêm `trg_LichSuSuaDiem`. Tổng cộng có **2 View, 2 Function, 2 Trigger và 2 thủ tục** của UniDesk. [Phân quyền](HQT/database/01_BaoCao/PhanChung/permissions.sql) (3 vai trò SQL, quyền theo bảng/cột, `EXECUTE AS USER` + `SESSION_CONTEXT`) là phần chung.

---

## 11. Cấu trúc mã nguồn và thay đổi CSDL

| Vị trí | Trách nhiệm |
|---|---|
| `models/` | Truy vấn tham số hóa, gọi thủ tục, đọc View, lưu điểm, tổng hợp báo cáo. `query.js` đặt phạm vi giảng viên và thực thi dưới người dùng SQL tương ứng. |
| `controllers/` | Nhận yêu cầu HTTP, kiểm tra phiên, vai trò và dữ liệu; gọi Model và trả JSON. |
| `public/` | View của MVC: HTML, CSS, JavaScript thuần, biểu tượng và phông chữ cục bộ. Không cần build. |
| `server.js`, `db.js`, `setup.js` | Máy chủ, cấu hình kết nối, băm mật khẩu, kiểm tra đầu điểm và cài đặt CSDL. |
| `database/` | [11 bảng và ràng buộc](HQT/database/02_CaiDat/schema.sql), [dữ liệu mẫu](HQT/database/02_CaiDat/seed.sql), 5 tệp `TV*.sql`, quyền và truy vấn demo. |

Khởi tạo mới có 6 tài khoản, 6 hồ sơ giảng viên, 114 sinh viên, 6 môn, 7 lớp học phần, 159 ghi danh và 125 dòng điểm. Chỉnh danh mục khoa, ngành, môn và học kỳ trong SQL. [Dữ liệu danh mục minh họa](HQT/database/02_CaiDat/catalog-sample.sql) chỉ được bổ sung khi cài mới hoặc nâng cấp bộ mẫu. Với dữ liệu ngoài bộ mẫu, bổ sung khoa và ngày học kỳ còn trống theo thực tế. Trên CSDL trống, `setup.js` chạy lần lượt **schema → TV5 → TV2 → TV3 → TV4 → TV1 → permissions → seed → catalog-sample**. Lưu các tệp dạng UTF-8.

Sau khi sửa `TV*.sql`, lưu thay đổi vào tệp và chạy `node setup.js`. Bộ cài cập nhật định nghĩa đối tượng SQL và phân quyền, giữ nguyên dữ liệu đã nhập. Các tệp dùng `CREATE` như trong sách; khi chạy lại, `setup.js` tự đổi thành `CREATE OR ALTER`. `seed.sql` chỉ dành cho lần khởi tạo. Nếu sửa bảng hoặc dữ liệu mẫu, dùng CSDL mới để thử hoặc viết lệnh cập nhật riêng cho CSDL đã có. Với bản mẫu cũ có 6 lớp, `daotao` có thể mở thêm `CSDL-02` cùng môn và kỳ với `CSDL-01`, giao `GV02`, sức chứa 1.

### Cấu hình riêng cho từng máy

Nếu cần thay đổi, dừng web, sao chép [HQT/.env.example](HQT/.env.example) thành `HQT\.env` nếu chưa có, sửa các dòng cần thiết rồi chạy lại `Chay-Web.cmd`. Git bỏ qua `.env` riêng của bạn. Các giá trị mặc định là

```dotenv
DB_SERVER=.\SQLEXPRESS
DB_NAME=QLSV_BTL
PORT=5186
```

| SQL Server trên máy | `DB_SERVER` và Server name trong SSMS |
|---|---|
| Express tên `SQLEXPRESS` | `.\SQLEXPRESS` |
| Instance mặc định | `localhost` |
| Instance tên khác, ví dụ `SQLEXPRESS01` | `.\SQLEXPRESS01` |
| LocalDB | `(localdb)\MSSQLLocalDB` |

Để diễn tập từ đầu trên CSDL riêng, đặt `DB_NAME=QLSV_Demo_Nhom`. Tài khoản Windows cần quyền tạo CSDL và quản lý đối tượng, người dùng, vai trò trong đó. Web tự chọn driver, bạn cũng có thể đặt `DB_DRIVER=ODBC Driver 18 for SQL Server`. Nếu cổng bận, dừng máy chủ cũ hoặc đổi `PORT`. Không gửi `.env`, `node_modules`, `.mdf` hay `.ldf` cho nhóm.

---

## 12. Kiểm thử và tài liệu

`npm.cmd test` chạy kiểm thử đơn vị, HTTP và SQL trên CSDL tạm `QLSV_BTL_Test_<mã>` rồi dọn CSDL đó. Các ca kiểm tra gồm hai yêu cầu tranh chỗ cuối, hai yêu cầu ghi danh cùng sinh viên vào hai lớp cùng môn/kỳ, phân quyền, giao dịch thất bại, điểm thiếu và điểm 0.

[Đề cương, ERD và nghiệm thu](HQT/docs/superpowers/specs/2026-12-20-quan-ly-sinh-vien-design.md) · [Phân công](HQT/tasks/plan.md) · [Checklist](HQT/tasks/todo.md) · [Bản đồ chức năng](HQT/spec/capability-map.md) · [Ghi chú kỹ thuật](HQT/docs/superpowers/plans/2026-12-20-quan-ly-sinh-vien.md)
