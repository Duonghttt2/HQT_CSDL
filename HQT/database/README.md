# Ôn vấn đáp UniDesk · Nhóm 5 người

**Câu mở đầu:** “Phòng đào tạo xếp sinh viên vào lớp học phần. Mỗi lần xếp tạo một lượt ghi danh. Giảng viên được phân công nhập điểm cho lượt đó. Khi sinh viên học lại ở kỳ sau, hệ thống tạo lượt ghi danh mới nên vẫn giữ được điểm cũ.”

Để tự kiểm tra, hãy giải thích được **vì sao 114 sinh viên lại có 159 lượt ghi danh nhưng chỉ có 125 dòng điểm**. Mở [sơ đồ 11 bảng](../docs/10_66HTTT2_CSDL_UniDesk.pdf) bên cạnh [schema.sql](02_CaiDat/schema.sql) và lần theo một sinh viên đến kết quả học tập.

## 1. Vì sao có 13 tệp SQL?

Các tệp là mã nguồn dùng chung cho một CSDL. `Chay-Web.cmd` gọi [setup.js](../setup.js) để chọn tệp cần chạy. Khi người dùng bấm nút, web gọi truy vấn hoặc đối tượng đã cài trong SQL Server. Nhóm có thể sửa riêng một thủ tục mà không phải tạo lại bảng hay nạp lại dữ liệu.

| Tệp | Công việc | Cần học đến đâu? |
|---|---|---|
| [schema.sql](02_CaiDat/schema.sql) | Tạo bảng, khóa, ràng buộc và chỉ mục | **Cả nhóm:** chỉ được PK, FK và giải thích quan hệ |
| [seed.sql](02_CaiDat/seed.sql) | Thêm hồ sơ, tài khoản, lớp, ghi danh và điểm mẫu | Xem các câu `INSERT` và thứ tự thêm bảng cha trước bảng con |
| [catalog-sample.sql](02_CaiDat/catalog-sample.sql) | Điền khoa cho giảng viên, môn học và ngày học kỳ của bộ mẫu | Hiểu vì sao cần dữ liệu mẫu trước khi bổ sung |
| [TV1_Transaction.sql](01_BaoCao/TV1_Transaction.sql) | Thủ tục chuyển lớp có giao dịch | TV1: chứng minh hoàn tác |
| [TV2_View.sql](01_BaoCao/TV2_View.sql) | Hai view: danh sách lớp và lịch sử điểm | TV2: giải thích phép nối và phạm vi xem |
| [TV3_Trigger.sql](01_BaoCao/TV3_Trigger.sql) | Hai trigger: bảo vệ lớp và ghi lịch sử sửa điểm | TV3: phân biệt dữ liệu cũ, mới |
| [TV4_Procedure.sql](01_BaoCao/TV4_Procedure.sql) | Thủ tục ghi danh | TV4: điều kiện và xử lý hai yêu cầu đồng thời |
| [TV5_Function.sql](01_BaoCao/TV5_Function.sql) | Hai hàm: tính điểm tổng kết và xếp loại | TV5: tính tay, giải thích `NULL` và ngưỡng 5 |
| [permissions.sql](01_BaoCao/PhanChung/permissions.sql) | Tạo vai trò, người dùng CSDL và cấp quyền | **Cả nhóm:** ai được làm gì, giới hạn ở đâu |
| [demo.sql](01_BaoCao/PhanChung/demo.sql) | Mười truy vấn chỉ đọc để đối chiếu với web | **Cả nhóm:** chạy trước và sau thao tác |
| [upgrade.sql](02_CaiDat/upgrade.sql) | Nâng cấp bản còn bảng `KetQua` sang `KetQuaHocTap` và các cột mới | Biết mục đích; để bộ cài xử lý |
| [migrate-codes.sql](02_CaiDat/migrate-codes.sql) | Chuyển khóa cũ sang mã sau khi sao lưu | Để bộ cài xử lý, không chạy riêng |
| [simplify.sql](02_CaiDat/simplify.sql) | Chuyển sinh viên sang ngành, bỏ lớp hành chính và bảng môn theo ngành cũ | Biết nguy cơ mất thông tin cũ; không chạy riêng |

**Cần phân biệt:** 5 tệp TV tạo **8 đối tượng nghiệp vụ**: 2 thủ tục, 2 view, 2 trigger, 2 hàm. `TRANSACTION` là một nhóm thao tác được hoàn tất hoặc hoàn tác cùng nhau. TV1 đặt giao dịch trong thủ tục `usp_ChuyenLop`. SSMS còn có thể tạo `sysdiagrams` và các thủ tục hỗ trợ sơ đồ; chúng không thuộc bài của nhóm.

**Trình tự cài mới** trong `setup.js`: `schema` → `TV5` → `TV2` → `TV3` → `TV4` → `TV1` → `permissions` → `seed` → `catalog-sample`. TV2 gọi hàm TV5. TV1 gọi thủ tục TV4. Khi chạy lại, bộ cài cập nhật đối tượng và quyền; dữ liệu mẫu chỉ được nạp khi CSDL chưa có bảng nghiệp vụ. `demo.sql` do nhóm tự chạy trong SSMS.

### Bám sát sách Murach

| Tệp | Chương | Khái niệm cần nói |
|---|---|---|
| TV5 | 15 · Stored Procedures, Functions, and Triggers | `CREATE FUNCTION`, kiểu trả về, `CASE`, `NULL` lan truyền qua phép tính |
| TV2 | 13 · How to Work with Views | `CREATE VIEW`, `JOIN`/`LEFT JOIN`, view tự lọc theo người xem |
| TV3 | 15 · Stored Procedures, Functions, and Triggers | `AFTER UPDATE`, `inserted`/`deleted`, `UPDATE()`, `THROW` |
| TV4 | 15 + 16 · Transactions and Locking | tham số, `IF EXISTS`, `BEGIN TRANSACTION`, `TRY/CATCH`, `UPDLOCK`/`HOLDLOCK` |
| TV1 | 16 + 15 · Transactions and Locking | `BEGIN`/`COMMIT`/`ROLLBACK`, `XACT_STATE()`, `@@TRANCOUNT`, gọi thủ tục lồng |
| permissions | 17 · How to Manage Database Security | `CREATE ROLE`, `CREATE USER`, `GRANT`, quyền theo cột |

Các tệp TV dùng `CREATE` trần như ví dụ trong sách. Khi cài lại, `setup.js` tự đổi thành `CREATE OR ALTER` để cập nhật đối tượng mà không phải xóa hay cấp lại quyền. Không bấm Execute lặp lại một tệp `CREATE` trong SSMS trên CSDL đã cài; muốn cài lại thì chạy `node setup.js`.

`SESSION_CONTEXT` là biến phiên của SQL Server 2016, dùng để view biết giảng viên nào đang đăng nhập. Sách không đi sâu phần này; có thể giải thích ngắn: web đặt mã giảng viên vào phiên SQL trước khi truy vấn.


## 2. Phần cả năm người phải nói được

Đọc bảng dưới đây theo chiều **khóa ngoại → bảng được tham chiếu**. Trên [sơ đồ](../docs/10_66HTTT2_CSDL_UniDesk.pdf), các cột cùng ghi PK trong một bảng tạo thành một khóa ghép.

| Bảng có khóa ngoại | Tham chiếu đến | Ý nghĩa |
|---|---|---|
| `Nganh` | `Khoa` | Một ngành thuộc một khoa. |
| `SinhVien` | `Nganh` | Một sinh viên thuộc một ngành. Bản hiện tại dùng trực tiếp `MaNganh`. |
| `GiangVien` | `TaiKhoan`, `Khoa` | Mỗi giảng viên dùng một tài khoản riêng, khoa có thể chưa gán. |
| `MonHoc` | `Khoa` | Khoa phụ trách môn có thể chưa gán. |
| `LopHocPhan` | `MonHoc`, `HocKy`, `GiangVien` | Một lần mở môn trong một kỳ, do một giảng viên dạy. |
| `GhiDanh` | `SinhVien`, `LopHocPhan` | Bảng trung gian cho quan hệ nhiều–nhiều giữa sinh viên và lớp học phần. |
| `KetQuaHocTap` | `GhiDanh` | Mỗi lượt ghi danh có 0 hoặc 1 dòng kết quả. |
| `LichSuSuaDiem` | `KetQuaHocTap`, `TaiKhoan` | Một kết quả có thể được sửa nhiều lần. Người sửa có thể trống khi sửa trực tiếp bằng SQL. |

Đếm các ràng buộc tham chiếu, mỗi khóa ghép tính một lần: **1 + 1 + 2 + 1 + 3 + 2 + 1 + 2 = 13 khóa ngoại**. Ba bảng không chứa FK là `Khoa`, `HocKy`, `TaiKhoan`.

### Câu hỏi chung và cách trả lời

1. **Vì sao mã sinh viên có thể làm khóa chính?** `MaSinhVien` bắt buộc, duy nhất và được lưu dưới dạng chuỗi để giữ các số 0 ở đầu. Khi đổi mã, các liên kết được cập nhật theo `ON UPDATE CASCADE`.
2. **Điểm gắn với sinh viên hay môn học?** Điểm gắn với lượt ghi danh `(MaSinhVien, MaHocKy, MaLopHocPhan)`. Cả ba cột cùng làm PK và FK của `KetQuaHocTap`, ngăn nhập hai kết quả cho cùng một lượt.
3. **Vì sao tách `MonHoc` và `LopHocPhan`?** Môn CSDL có tên và số tín chỉ chung. Hai lớp `CSDL-01` và `CSDL-02` có thể khác giảng viên, sức chứa và danh sách. Mã lớp chỉ duy nhất trong một kỳ: `PRIMARY KEY (MaHocKy, MaLopHocPhan)`.
4. **Đã có khóa chính còn cần TV4 làm gì?** Khóa ghép của `GhiDanh` chặn trùng đúng một lớp. Hai lớp khác nhau có thể cùng môn, cùng kỳ. TV4 phải nối với `LopHocPhan` để kiểm tra quy tắc đó.
5. **`CHECK` khác trigger thế nào?** `CHECK` kiểm tra điều kiện trên dòng, ví dụ `SiSoToiDa > 0`. Để biết 30 chỗ có đủ hay không còn phải đếm ghi danh của lớp. Trigger TV3 thực hiện phép kiểm tra đó khi sửa lớp.
6. **Tại sao không lưu sẵn sĩ số và tổng kết?** Sĩ số đếm từ `GhiDanh`; điểm tổng kết tính bằng hàm. Như vậy không phải cập nhật thêm một bản sao khi chuyển lớp hay sửa điểm. Đổi lại, lúc đọc cần đếm hoặc tính lại. Chỉ mục `IX_GhiDanh_Lop` hỗ trợ tìm các lượt theo lớp.
7. **Ai được làm gì?** `admin` quản lý tài khoản; `daotao` quản lý hồ sơ, lớp và ghi danh; `giangvien` xem và nhập điểm lớp được phân công. Sinh viên chỉ có hồ sơ. `ud_xacthuc` là người dùng SQL phục vụ xác thực, không phải vai trò web thứ tư.
8. **Nếu sửa thẳng trong SSMS thì sao?** Tài khoản có quyền cao có thể bỏ qua các bước kiểm tra ở web hoặc thủ tục. Ví dụ, trigger sức chứa chạy khi sửa `LopHocPhan`, không chạy khi thêm thẳng vào `GhiDanh`. Vì vậy `rl_DaoTao` được `EXECUTE` thủ tục ghi danh và không được cấp `INSERT` trực tiếp vào bảng đó.

### Tự viết một truy vấn không dùng view

Đọc từ `GhiDanh`, nối tới sinh viên và lớp, sau đó lấy điểm nếu đã có. Trước khi chạy, đoán xem thay `LEFT JOIN` bằng `INNER JOIN` thì ai biến mất.

```sql
SELECT s.MaSinhVien, l.MaLopHocPhan, gd.MaHocKy,
       k.DiemQuaTrinh, k.DiemThi,
       dbo.fn_TinhTongKet(k.DiemQuaTrinh, k.DiemThi) AS TongKet
FROM dbo.GhiDanh AS gd
JOIN dbo.SinhVien AS s ON s.MaSinhVien = gd.MaSinhVien
JOIN dbo.LopHocPhan AS l ON l.MaHocKy = gd.MaHocKy AND l.MaLopHocPhan = gd.MaLopHocPhan
LEFT JOIN dbo.KetQuaHocTap AS k ON k.MaSinhVien = gd.MaSinhVien
    AND k.MaHocKy = gd.MaHocKy AND k.MaLopHocPhan = gd.MaLopHocPhan
WHERE l.MaHocKy = N'2026-HK1' AND l.MaLopHocPhan = N'CSDL-01'
  AND s.MaSinhVien IN (N'SV240001', N'SV240005')
ORDER BY s.MaSinhVien;
```

Trên bộ mẫu ban đầu, `SV240001` chưa có dòng điểm, `SV240005` có 8 và 7. `LEFT JOIN` trả cả hai; `INNER JOIN` chỉ trả `SV240005`. Nếu có dòng điểm nhưng còn thiếu điểm thi thì cả hai kiểu nối đều giữ dòng ấy.

## 3. Mỗi người tập trả lời trong một phút

### TV1 · Chuyển lớp: vì sao xóa trước mà không mất ghi danh?

Mở [TV1](01_BaoCao/TV1_Transaction.sql). Chỉ lần lượt vào `BEGIN TRANSACTION`, `DELETE`, `EXEC`, `COMMIT`, `CATCH`. Hai lớp phải khác nhau, đang mở, cùng môn và kỳ. Sinh viên phải có ghi danh ở lớp cũ và chưa có dòng điểm. Xóa lượt cũ trước để kiểm tra trùng môn của TV4 không vướng chính lượt đó. TV4 kiểm tra lại sinh viên đang học và lớp còn chỗ. Nếu thất bại, `ROLLBACK` khôi phục lượt ghi danh và thời điểm cũ. Nếu thành công, lượt mới mang mã lớp đích.

**Hỏi sâu:** TV4 có tự `COMMIT` khi TV1 gọi không? `@@TRANCOUNT` đã lớn hơn 0, nên `@TuMo = 0`. TV4 báo lỗi bằng `THROW` để TV1 quyết định hoàn tác. `XACT_STATE()` bằng 0 là không còn giao dịch; 1 là còn có thể commit; −1 là chỉ có thể rollback toàn bộ. Ca lớp đầy minh họa **tính nguyên tử**.

### TV2 · View: mỗi dòng đại diện cho gì?

Mở [TV2](01_BaoCao/TV2_View.sql). `vw_DanhSachLopHocPhan` trả một dòng cho một lượt ghi danh. Một người có thể xuất hiện ở nhiều lớp. View lấy điểm bằng `LEFT JOIN` và gọi hàm TV5. `vw_LichSuSuaDiem` nối lại view này để dùng cùng phạm vi xem. Một lượt có nhiều lần sửa nên nếu nối lịch sử vào báo cáo sĩ số trước khi đếm, số lượt có thể bị nhân lên.

**Hỏi sâu:** Vì sao SSMS thấy nhiều lớp hơn `GV01`? [Model truy vấn](../models/query.js) đặt `SESSION_CONTEXT('MaGiangVien')` và chuyển ngữ cảnh bằng `EXECUTE AS USER`. View lọc khi người dùng SQL là `ud_giangvien`. `REVERT` trả lại ngữ cảnh. Tài khoản quản trị CSDL trong SSMS có thể xem toàn trường.

### TV3 · Trigger: chuyện gì xảy ra khi sửa nhiều dòng?

Mở [TV3](01_BaoCao/TV3_Trigger.sql). Trigger `AFTER UPDATE` chạy theo câu lệnh. `deleted` chứa tập dòng cũ; `inserted` chứa tập dòng mới. `trg_GiuSucChuaLop` nhóm theo lớp, dùng `HAVING` tìm lớp vượt sức chứa. Chỉ cần một lớp sai thì `THROW` làm cả lệnh cập nhật thất bại. Trigger cũng chặn hủy hoặc đổi môn/kỳ của lớp đã có ghi danh.

**Hỏi sâu:** Vì sao bấm lưu hai lần mà lịch sử chỉ tăng một lần? `trg_LichSuSuaDiem` so sánh từng cặp điểm bằng `ISNULL(..., -1)`. Điểm hợp lệ nằm trong 0..10 nên `-1` đại diện cho "chưa có điểm", và hai giá trị `NULL` được coi là bằng nhau. Nhập lần đầu là `INSERT`; lưu lại y nguyên không có chênh lệch. Chỉ lần `UPDATE` thực sự thay đổi điểm mới ghi lịch sử.

### TV4 · Thủ tục: hai người tranh chỗ cuối thì sao?

Mở [TV4](01_BaoCao/TV4_Procedure.sql). `usp_GhiDanhSinhVien` nhận `@MaSinhVien`, `@MaHocKy` và `@MaLopHocPhan`. Nó kiểm tra sinh viên đang học, lớp tồn tại và đang mở, chưa trùng môn trong kỳ và còn chỗ, rồi mới thêm vào `GhiDanh`.

**Hỏi sâu:** Vì sao cần khóa cả sinh viên lẫn lớp? `UPDLOCK` yêu cầu khóa cập nhật khi đọc, `HOLDLOCK` áp dụng cách ly `SERIALIZABLE` cho bảng được chỉ định trong giao dịch. Khóa theo sinh viên giúp hai yêu cầu xếp cùng người vào hai lớp không cùng vượt qua kiểm tra trùng môn. Khóa theo lớp giúp hai sinh viên không cùng lấy chỗ cuối. Yêu cầu chờ sẽ kiểm tra lại dữ liệu sau khi yêu cầu trước hoàn tất. Xem hai ca chạy đồng thời trong [flow.test.js](../tests/flow.test.js).

### TV5 · Hai hàm: vì sao điểm 0 khác thiếu điểm?

Mở [TV5](01_BaoCao/TV5_Function.sql). `fn_TinhTongKet` là hàm vô hướng nhận hai số `DECIMAL(4,2)`, trả một số `DECIMAL(3,1)` hoặc `NULL`. Công thức `ROUND(0.4 × quá trình + 0.6 × thi, 1)`: 8 và 7 cho 7,4; 0 và 10 cho 6,0; 8 và `NULL` cho `NULL`. Với 4,95 và 4,95, kết quả làm tròn là 5,0.

`fn_XepLoaiKetQua` nhận tổng kết và trả `chuaDu` khi `NULL`, `dat` khi từ 5 trở lên, còn lại `chuaDat`. Hàm thứ hai chỉ là một `CASE`, nhưng giúp web và báo cáo dùng chung một ngưỡng đỗ.

**Hỏi sâu:** Hàm nào quyết định đỗ/trượt? `fn_TinhTongKet` chỉ tính điểm; `fn_XepLoaiKetQua` xét ngưỡng 5 trên kết quả đã làm tròn. [Model báo cáo](../models/reports.js) gọi cả hai trong một câu `SELECT`. `AVG(TongKet)` bỏ qua `NULL` nhưng tính cả 0. Thay `NULL` bằng 0 sẽ làm sai trung bình và số lượt chưa đạt.

## 4. Diễn tập trên web và SSMS

1. Xem [API kiểm tra kết nối](http://localhost:5186/api/health). Chọn đúng **server và tên CSDL** trong SSMS, mặc định `.\SQLEXPRESS` → `QLSV_BTL`. `QLSV` hoặc LocalDB có thể chứa bản cũ. Mở [demo.sql](01_BaoCao/PhanChung/demo.sql), bấm **Execute**. Tệp này chỉ đọc. Các thao tác trên web sẽ ghi dữ liệu, nên dùng [CSDL diễn tập riêng](../../README.md#11-cấu-trúc-mã-nguồn-và-thay-đổi-csdl) nếu muốn giữ nguyên bộ mẫu chính.
2. Đọc kết quả theo thứ tự: **1** đối tượng, **2** khóa ngoại, **3** hàm tính tổng kết, **4** hàm xếp loại, **5** sinh viên mẫu, **6** sĩ số, **7** quyền, **8** số hồ sơ theo ngành, **9** lịch sử, **10** thống kê. Bảng 9 trống lúc mới cài là đúng. Bảng 1, 2 và 7 đọc danh mục hệ thống (`sys.*`) để kiểm tra đối tượng, khóa ngoại và quyền; không cần thuộc cú pháp, chỉ cần đọc kết quả.
3. Trên bộ mẫu mới, dùng tài khoản có quyền xem toàn trường trong SSMS. Bảng 10 có **114 sinh viên đã ghi danh, 159 lượt, 125 lượt đủ điểm, 34 lượt chưa đủ**. Kiểm tra `105 đạt + 20 chưa đạt = 125`. Số người đã ghi danh có thể thấp hơn số hồ sơ nếu có người chưa vào lớp nào. Nếu đã thao tác thử, các số này thay đổi; hãy kiểm tra `Đạt + Chưa đạt = Dư điểm` thay vì nhớ số cố định.

| Bước | Thao tác trên bản diễn tập | Dự đoán rồi chạy lại `demo.sql` |
|---|---|---|
| TV2 + TV5 | Xem `SV240001` và `SV240005` ở `CSDL-01` | Bảng 5: một người chưa có điểm, người kia 7,4. Bảng 6: lớp 34/40, `CSDL-02` là 0/1. |
| TV1 | `daotao` chuyển `SV240001` sang `CSDL-02`, thử chuyển tiếp `SV240006` | Bảng 5–6: lần hai báo đầy, `SV240006` vẫn thuộc lớp `CSDL-01`. Sĩ số 33 và 1. Tổng lượt vẫn 159. |
| TV3 | `daotao` giảm sức chứa `CSDL-01` xuống 30 | Bị từ chối vì 33 > 30. Bảng 6 vẫn ghi sức chứa 40. |
| TV4 | `daotao` thêm sinh viên `SVTEST`, ngành CNTT, rồi ghi danh vào `CSDL-01` | Bảng 6: 34/40. Bảng 10: 160 lượt, 35 chưa đủ điểm. |
| TV5 + TV3 | `GV01` nhập quá trình 8 cho `SVTEST`, lưu; sau đó nhập thi 7, lưu và lưu lại y nguyên | Lần đầu có thêm dòng điểm nhưng chưa thêm tổng kết. Lần sau tổng kết 7,4. Bảng 9 chỉ có một lần sửa cho thao tác bổ sung điểm thi. |

**Câu nối web với SQL:** “Khi bấm chuyển lớp, [giao diện](../public/js/classes.js) gọi `POST /api/classes/:id/transfer`. [Controller](../controllers/classes.js) kiểm tra quyền và đầu vào. [Model](../models/classes.js) gọi `usp_ChuyenLop`, thủ tục này gọi `usp_GhiDanhSinhVien`. Em dùng bảng 5 và 6 trong `demo.sql` để chứng minh kết quả.”

## 5. Ôn trong ba buổi

- **Buổi 1 · 45 phút:** cả nhóm tự vẽ 11 bảng, nối 13 FK, viết lại truy vấn ở mục 2 và dự đoán kết quả khi đổi kiểu `JOIN`.
- **Buổi 2 · 60 phút:** mỗi người mở tệp TV của mình, diễn giải một ca đúng, một ca lỗi và một ca biên. Đổi vai để TV1 giải thích TV4, TV2 giải thích TV5, TV3 giải thích lịch sử qua view TV2.
- **Buổi 3 · 45 phút:** một người thao tác, một người mở SSMS, ba người hỏi chéo rồi đổi vai. Mỗi câu trả lời cần có **quy tắc nghiệp vụ → đoạn SQL thực hiện → kết quả quan sát được**. Chạy `npm.cmd test` từ `HQT` để xem các kiểm thử trên CSDL tạm.

**Tự chấm:** nếu bỏ `ROLLBACK`, bỏ `LEFT JOIN`, bỏ khóa lớp, lưu lại điểm cũ hoặc đổi `NULL` thành 0 thì điều gì thay đổi? Mỗi thành viên cần giải thích được cả năm tình huống và chỉ ra chỗ kiểm chứng.
