# UniDesk · Quản lý sinh viên đại học

Bài tập lớn môn **Hệ quản trị cơ sở dữ liệu** (nhóm 5 người): website quản lý sinh viên dùng **Node.js/Express theo mô hình MVC** và **SQL Server**. Giảng viên đăng nhập theo một trong ba vai trò; sinh viên chỉ có hồ sơ, không có tài khoản.

> **Thành viên nhóm mới bắt đầu:** làm theo **mục 1 → 8** để cài, chạy web, mở CSDL và tạo sơ đồ quan hệ. Các mục **10 → 12** dành cho báo cáo và phát triển thêm.

---

## 1. Tổng Quan Thư Mục

| Nên gửi | Không nên gửi |
|---|---|
| Tệp `UniDesk-MVC-SQLServer.zip` | Thư mục `node_modules` (rất nặng, phụ thuộc từng máy) |
| Hoặc thư mục `UniDesk` đã giải nén từ ZIP (giữ nguyên cấu trúc) | Tệp `.env`, `.mdf`, `.ldf` |
| | Thư mục công cụ cá nhân bên ngoài |

- **Nếu nhận ZIP:** chuột phải → **Extract All…** → mở thư mục `UniDesk`.
- **Nếu nhận folder:** mở thư mục `UniDesk`. Bên trong phải có `Chay-Web.cmd`, `server.js`, `database/`, `public/`. Không kéo `Chay-Web.cmd` ra khỏi thư mục.

---

## 2. Cài đặt trên máy cá nhân (chỉ làm một lần)

| Thành phần | Yêu cầu | Dùng để |
|---|---|---|
| Windows | 64-bit | Hệ điều hành |
| Node.js | **22 trở lên** (kèm npm) — [nodejs.org](https://nodejs.org) | Chạy web |
| SQL Server Express LocalDB | Bản 2022 hoặc mới hơn — [hướng dẫn cài](https://learn.microsoft.com/sql/database-engine/configure-windows/sql-server-express-localdb) | Chứa CSDL `QLSV_BTL` |
| ODBC Driver for SQL Server | **17 hoặc 18** (x64) — [tải tại đây](https://learn.microsoft.com/sql/connect/odbc/download-odbc-driver-for-sql-server) | Kết nối web với SQL Server |
| SQL Server Management Studio (SSMS) | Bản mới (khuyên dùng SSMS 22) — [tải tại đây](https://learn.microsoft.com/ssms/download-sql-server-management-studio-ssms) | Xem bảng, chạy SQL, mở sơ đồ |

Kiểm tra nhanh trong PowerShell:

```powershell
node -v          # phải hiện v22.x trở lên
sqllocaldb info  # phải thấy dòng MSSQLLocalDB
```

---

## 3. Chạy web (3 bước)

1. Mở thư mục **`UniDesk`**.
2. Nhấp đúp **`Chay-Web.cmd`**.
3. Chờ đến khi cửa sổ lệnh hiện dòng cuối:

   ```text
   UniDesk: http://localhost:5186 · CSDL: QLSV_BTL
   ```

   Trình duyệt tự mở; nếu không, tự vào **http://localhost:5186**.

**`Chay-Web.cmd` tự làm hết các việc sau — không cần chạy tay tệp SQL nào:**

- Lần đầu: cài thư viện Node (cần Internet).
- Tạo CSDL `QLSV_BTL` trên `(localdb)\MSSQLLocalDB` nếu chưa có.
- Tạo 11 bảng và nạp dữ liệu mẫu (114 sinh viên, 7 lớp học phần, 159 ghi danh, 125 dòng điểm).
- Cài 5 đối tượng SQL (`TV1`–`TV5`) và phân quyền.
- Khởi động web. Các lần chạy sau **không ghi đè** dữ liệu đã nhập.

> **Lưu ý:** giữ cửa sổ lệnh mở trong lúc dùng web. Dừng web: nhấn `Ctrl+C` trong cửa sổ lệnh. Chạy lại: nhấp đúp `Chay-Web.cmd`.

---

## 4. Đăng nhập

Mở **http://localhost:5186**, dùng chung mật khẩu **`Uni!6146ead666a`**:

| Tài khoản | Vai trò | Làm được gì trên web |
|---|---|---|
| `GV01` → `GV04` | Giảng viên | Xem sinh viên, lớp, kết quả lớp được phân công; nhập/sửa điểm lớp mình dạy |
| `daotao` | Đào tạo | Thêm, sửa, tìm hồ sơ; mở lớp, phân công, ghi danh, gỡ, chuyển lớp và xem báo cáo toàn trường |
| `admin` | Quản trị | Tạo tài khoản kèm hồ sơ giảng viên, chọn vai trò khi tạo, khóa và mở khóa tài khoản |

Kiểm tra web đã nối đúng CSDL: mở **http://localhost:5186/api/health**, kết quả phải có `"database":"QLSV_BTL"`.

Dữ liệu và mật khẩu chỉ dùng để thực hành cục bộ. Mỗi máy có **CSDL riêng**; thay đổi dữ liệu trên một máy không tự đồng bộ sang máy khác.

---

## 5. Mở CSDL `QLSV_BTL` trong SQL Server (SSMS)

### 5.1. Kết nối

1. Mở **SSMS**.
2. Trong hộp **Connect to Server**:
   - **Server name:** `(localdb)\MSSQLLocalDB`
   - **Authentication:** `Windows Authentication`
3. Bấm **Connect**.

### 5.2. Xem bảng và đối tượng SQL

Ở khung **Object Explorer** bên trái, mở lần lượt:

```text
(localdb)\MSSQLLocalDB
└── Databases
    └── QLSV_BTL
        ├── Database Diagrams       ← sơ đồ quan hệ (xem mục 6)
        ├── Tables                  ← 11 bảng nghiệp vụ
        │   └── dbo.LopHocPhan → Triggers → trg_GiuSucChuaLop
        ├── Views                   ← dbo.vw_DanhSachLopHocPhan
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
  SELECT name FROM sys.tables ORDER BY name;
  ```

### 5.3. 11 bảng nghiệp vụ

| Bảng | Ý nghĩa | Số bản ghi mẫu |
|---|---|---:|
| `TaiKhoan` | Tài khoản đăng nhập | 6 |
| `GiangVien` | Giảng viên | 6 |
| `Khoa` | Khoa đào tạo | 5 |
| `Nganh` | Ngành đào tạo | 5 |
| `LopHanhChinh` | Lớp hành chính | 5 |
| `SinhVien` | Hồ sơ sinh viên | 114 |
| `MonHoc` | Môn học | 6 |
| `HocKy` | Học kỳ | 1 |
| `LopHocPhan` | Lớp học phần | 7 |
| `GhiDanh` | Sinh viên đăng ký lớp (bảng trung gian) | 159 |
| `KetQua` | Điểm quá trình, điểm thi | 125 |

### 5.4. Không thấy `QLSV_BTL` trong SSMS?

1. Chưa chạy `Chay-Web.cmd` lần nào → chạy một lần rồi quay lại SSMS nhấn **F5** ở Object Explorer.
2. Sai server → kiểm tra lại đang kết nối `(localdb)\MSSQLLocalDB`, `Windows Authentication`.

---

## 6. Tạo và mở sơ đồ quan hệ (Database Diagram)

> **Vì sao máy mới chưa có sẵn sơ đồ?** Sơ đồ `dbo.ERD_QLSV_BTL` được lưu **bên trong CSDL** trên máy tạo ra nó. Khi thành viên chạy web lần đầu, CSDL mới được tạo từ `schema.sql` + `seed.sql` nên chưa có sơ đồ. Mỗi máy chỉ cần **tạo một lần** (khoảng 1 phút), sau đó sơ đồ được lưu lại trong CSDL của máy đó.

### Các bước tạo (làm một lần)

1. Trong SSMS, mở `Databases → QLSV_BTL`.
2. Chuột phải **`Database Diagrams`** → chọn **`New Database Diagram`**.
3. Nếu SSMS hỏi *“This database does not have one or more of the support objects required to use database diagramming. Do you wish to create them?”* → bấm **`Yes`**, chờ vài giây.
4. Trong hộp **Add Table**: chọn **tất cả 11 bảng** (bấm bảng đầu, giữ `Shift`, bấm bảng cuối) → bấm **`Add`** → bấm **`Close`**.
5. SSMS tự vẽ 11 bảng và **10 đường quan hệ** dựa trên khóa ngoại có sẵn trong CSDL.
6. Chỉnh khung nhìn: ở thanh công cụ chọn **`Zoom...` → `To Fit`** để thấy toàn bộ; hoặc `75%` / `100%` để xem chi tiết. Có thể kéo các bảng để sắp xếp lại.
7. Lưu sơ đồ: nhấn **`Ctrl+S`** → đặt tên **`ERD_QLSV_BTL`** → **`OK`**.

Sau khi lưu, sơ đồ nằm tại `QLSV_BTL → Database Diagrams → dbo.ERD_QLSV_BTL` — lần sau chỉ cần nhấp đúp để mở.

### Cách đọc sơ đồ

- 🔑 **Biểu tượng chìa khóa:** khóa chính (Primary Key).
- **Đường nối:** quan hệ khóa ngoại (Foreign Key) giữa 2 bảng.
- **Ký hiệu `1` và `∞`:** một bên là 1, bên kia là nhiều. Ví dụ: một `Khoa` có nhiều `Nganh`; một `SinhVien` có nhiều `GhiDanh`; một `GhiDanh` có tối đa một `KetQua`.

### Sơ đồ mẫu

Mở tệp **`docs/ERD_QLSV_BTL.png`** (nhấp đúp) hoặc xem ngay trong Markdown:

![Sơ đồ quan hệ CSDL QLSV_BTL](docs/ERD_QLSV_BTL.png)

---

## 7. Chạy bằng VS Code (nếu không dùng `Chay-Web.cmd`)

Mở thư mục `UniDesk` trong VS Code → **Terminal → New Terminal** → chạy lần lượt:

```powershell
npm.cmd ci --ignore-scripts   # chỉ lần đầu, hoặc khi thay package-lock.json
node setup.js                 # tạo/cập nhật CSDL + 5 đối tượng SQL + phân quyền
npm.cmd start                 # chạy web tại http://localhost:5186
```

Dùng `npm.cmd` thay vì `npm` vì PowerShell có thể chặn `npm.ps1`. Chạy kiểm thử: `npm.cmd test` (dùng CSDL tạm, không ảnh hưởng dữ liệu chính).

---

## 8. Checklist xác nhận đã chạy đúng

- [ ] Web mở được tại `http://localhost:5186` và đăng nhập được bằng `GV01`.
- [ ] `http://localhost:5186/api/health` báo `"database":"QLSV_BTL"`.
- [ ] SSMS thấy `QLSV_BTL` với 11 bảng.
- [ ] `Database Diagrams → dbo.ERD_QLSV_BTL` mở được, có 11 bảng và 10 đường quan hệ.
- [ ] (Tuỳ chọn) `npm.cmd test` báo đạt tất cả ca kiểm thử.

---

## 9. Lỗi thường gặp và cách xử lý

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `'node' is not recognized` hoặc cmd báo *Cần Node.js 22 trở lên* | Chưa cài Node.js hoặc bản quá cũ | Cài Node.js bản LTS x64 từ nodejs.org, đóng rồi mở lại cửa sổ lệnh |
| Cửa sổ lệnh báo *Không thể khởi động* / lỗi ODBC | Thiếu LocalDB hoặc ODBC Driver | Cài LocalDB và ODBC Driver 17/18 x64 rồi chạy lại `Chay-Web.cmd` |
| Lỗi khi chạy vì `node_modules` | Đã chép thư mục `node_modules` từ máy khác | Xoá `node_modules`, chạy lại `Chay-Web.cmd` để tự cài thư viện theo máy |
| Cổng 5186 báo bận | Một chương trình khác hoặc cửa sổ UniDesk cũ còn chạy | Đóng cửa sổ UniDesk cũ hoặc chương trình đang giữ cổng 5186 rồi chạy lại |
| SSMS không thấy `QLSV_BTL` | Chưa chạy web lần nào, hoặc kết nối sai server | Chạy `Chay-Web.cmd` một lần; trong SSMS kiểm tra đúng `(localdb)\MSSQLLocalDB`, Windows Authentication, nhấn F5 |
| Không tạo được Diagram | Chưa bấm `Yes` khi SSMS hỏi tạo support objects | Làm lại mục 6, bước 3 |
| Máy chỉ có SQL Server Express, không có LocalDB | Cài khác bản LocalDB | Xem mục 11 phần cấu hình `.env` với `DB_SERVER=.\SQLEXPRESS` |

---

## 10. Trình bày 5 đối tượng SQL (khi báo cáo)

Mở SSMS, kết nối `(localdb)\MSSQLLocalDB` bằng **Windows Authentication**, chọn `QLSV_BTL`. Chạy [database/demo.sql](database/demo.sql) trước và sau các thao tác để đối chiếu. Tệp này chỉ đọc dữ liệu.

| Người | Tệp SQL | Thao tác trên web |
|---|---|---|
| TV1 · Transaction | [usp_ChuyenLop](database/TV1_Transaction.sql) | `daotao` mở **Lớp học phần → CSDL-01**. Chuyển `SV240001` sang `CSDL-02` có một chỗ. Thử chuyển tiếp `SV240006`: lớp đầy, giao dịch hoàn tác và giữ nguyên mã ghi danh cũ. |
| TV2 · View | [vw_DanhSachLopHocPhan](database/TV2_View.sql) | Xem danh sách lớp. Đối chiếu hai sinh viên trên và cả người chưa có điểm. |
| TV3 · Trigger | [trg_GiuSucChuaLop](database/TV3_Trigger.sql) | Chọn **Sửa lớp** ở `CSDL-01`, thử giảm sức chứa xuống 30 khi sĩ số lớn hơn 30. SQL Server từ chối. |
| TV4 · Stored Procedure | [usp_GhiDanhSinhVien](database/TV4_Procedure.sql) | `daotao` thêm hồ sơ `SVTEST`, chọn lớp hành chính `CNTT01`. Ghi danh vào `CSDL-01`. Sinh viên này không còn trong danh sách được ghi danh cùng môn và kỳ. |
| TV5 · Function | [fn_TinhTongKet](database/TV5_Function.sql) | `GV01` mở `CSDL-01` và lưu điểm `8` và `7` cho `SVTEST`. Xem **Kết quả học tập**: tổng kết `7,4`, trạng thái **Đạt**. `GV02` không xem hay sửa được điểm lớp này. |

SQL Server lưu giao dịch của TV1 trong thủ tục `usp_ChuyenLop`. Thủ tục này gọi phần ghi danh của TV4, `COMMIT` khi thành công và `ROLLBACK` nếu có lỗi. Như vậy có **1 View, 1 Function, 1 Trigger và 2 thủ tục**. [Phân quyền](database/permissions.sql) (3 vai trò SQL, quyền theo bảng/cột, `EXECUTE AS USER` + `SESSION_CONTEXT`) là phần chung.

---

## 11. Cấu trúc mã nguồn và thay đổi CSDL

| Vị trí | Trách nhiệm |
|---|---|
| `models/` | Truy vấn tham số hóa, gọi thủ tục, đọc View, lưu điểm, tổng hợp báo cáo. `query.js` đặt phạm vi giảng viên và thực thi dưới người dùng SQL tương ứng. |
| `controllers/` | Nhận yêu cầu HTTP, kiểm tra phiên, vai trò và dữ liệu; gọi Model và trả JSON. |
| `public/` | View của MVC: HTML, CSS, JavaScript thuần, biểu tượng và phông chữ cục bộ. Không cần build. |
| `server.js`, `db.js`, `setup.js` | Máy chủ, cấu hình kết nối, băm mật khẩu, kiểm tra đầu điểm và cài đặt CSDL. |
| `database/` | [11 bảng và ràng buộc](database/schema.sql), [dữ liệu mẫu](database/seed.sql), 5 tệp `TV*.sql`, quyền và truy vấn demo. |

Khởi tạo mới có 6 tài khoản, 6 hồ sơ giảng viên, 114 sinh viên, 6 môn, 7 lớp học phần, 159 ghi danh và 125 dòng điểm. Chỉnh khoa, ngành, lớp hành chính, môn và học kỳ trong SQL. Nếu cài thủ công trên CSDL trống, chạy lần lượt **schema → seed → TV5 → TV2 → TV3 → TV4 → TV1 → permissions**. Lưu các tệp dạng UTF-8.

Sau khi sửa `TV*.sql`, lưu thay đổi vào tệp và chạy `node setup.js`. Chạy lại bộ cài sẽ cập nhật định nghĩa 5 đối tượng từ mã nguồn và cấp quyền; dữ liệu đã nhập được giữ nguyên. `seed.sql` chỉ dành cho lần khởi tạo. Nếu sửa bảng hoặc dữ liệu mẫu, dùng CSDL mới để thử hoặc viết lệnh cập nhật riêng cho CSDL đã có. Với bản mẫu cũ có 6 lớp, `daotao` có thể mở thêm `CSDL-02` cùng môn và kỳ với `CSDL-01`, giao `GV02`, sức chứa 1.

Muốn diễn tập từ đầu mà vẫn giữ bản hiện tại, dừng web và tạo tệp `.env` cạnh `db.js` với tên CSDL mới, ví dụ:

```dotenv
DB_NAME=QLSV_Demo_Nhom
DB_SERVER=(localdb)\MSSQLLocalDB
PORT=5186
```

Nếu dùng SQL Server Express/Developer, đổi `DB_SERVER` thành tên instance, ví dụ `.\SQLEXPRESS`. Tài khoản Windows cần quyền tạo CSDL và quản lý đối tượng, người dùng, vai trò trong đó. Driver được chọn tự động; có thể đặt `DB_DRIVER=ODBC Driver 18 for SQL Server`. Nếu cổng bận, dừng máy chủ cũ hoặc đổi `PORT`. Không gửi `.env`, `node_modules`, `.mdf` hay `.ldf` cho nhóm.

---

## 12. Kiểm thử và tài liệu

`npm.cmd test` chạy kiểm thử đơn vị, HTTP và SQL trên CSDL tạm `QLSV_BTL_Test_<mã>` rồi dọn CSDL đó. Các ca kiểm tra gồm hai yêu cầu tranh chỗ cuối, một sinh viên đăng ký đồng thời hai lớp cùng môn/kỳ, phân quyền, giao dịch thất bại, điểm thiếu và điểm 0.

[Đề cương, ERD và nghiệm thu](docs/superpowers/specs/2026-12-20-quan-ly-sinh-vien-design.md) · [Phân công](tasks/plan.md) · [Checklist](tasks/todo.md) · [Bản đồ chức năng](spec/capability-map.md) · [Ghi chú kỹ thuật](docs/superpowers/plans/2026-12-20-quan-ly-sinh-vien.md) · [Ảnh sơ đồ ERD](docs/ERD_QLSV_BTL.png)
