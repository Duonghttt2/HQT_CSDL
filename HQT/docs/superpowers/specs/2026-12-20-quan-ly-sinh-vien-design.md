# Website quản lý sinh viên đại học — Đề cương và thiết kế

**20/12/2026 · UniDesk · MVC với Node.js, HTML/CSS/JS thuần và SQL Server**
Môn Hệ quản trị cơ sở dữ liệu · Nhóm 5 sinh viên cùng ca thực hành · Báo cáo đề cương: **thứ Năm, tuần 7**. [Danh sách thành viên và ca thực hành](../../../tasks/plan.md).

## 1. Mục tiêu và phạm vi

Nhóm xây mới bằng **HTML/CSS/JavaScript thuần + Node.js/Express + SQL Server**. Nhà trường cần quản lý hồ sơ, tổ chức giảng dạy và tra cứu kết quả. Giảng viên cần xem lớp được giao và nhập điểm. Sinh viên không đăng nhập, không tự đăng ký học hoặc tra cứu điểm. Giao diện chỉ cần hiển thị dữ liệu và biểu mẫu đơn giản, không dùng framework frontend hay bước build.

**Phương án đã chọn:** giao diện UniDesk có menu trái xanh lá, bốn thẻ tổng quan, biểu đồ và bảng lớp. SQL Server cung cấp số liệu theo phạm vi tài khoản. Nhóm chuẩn bị các danh mục ít thay đổi bằng SQL. Mỗi thành viên có một tệp SQL cho phần việc ở mục 7. MVC tách truy vấn, xử lý HTTP và hiển thị; mỗi máy chạy bằng `Chay-Web.cmd`.

**Mốc thành công:** trên một CSDL mới, tạo một sinh viên, xếp vào lớp học phần, nhập điểm bằng đúng tài khoản giảng viên, đăng nhập lại bằng tài khoản phòng đào tạo và đọc đúng kết quả đã lưu. Thử thêm một giảng viên khác để chứng minh giới hạn truy cập.

Mỗi bản cài phục vụ một trường, giao diện tiếng Việt, chạy cục bộ với dữ liệu giả lập. Học phí, xếp thời khóa biểu, điểm danh, xét tốt nghiệp và nhập Excel nằm ngoài phạm vi bài tập.

## 2. Danh sách công việc của nhóm

Các mốc dưới đây theo thứ tự phụ thuộc. Mỗi thành viên phụ trách dữ liệu, xử lý trên máy chủ, giao diện và kiểm thử của phần mình. [Bản đồ chức năng](../../../spec/capability-map.md) ghi rõ quan hệ giữa các phần.

| Mốc | Người phụ trách | Đầu việc | Điều kiện hoàn thành |
|---|---|---|---|
| A. Đề cương | Cả nhóm | Điền tên, mã SV, ca thực hành; chốt vai trò, quy tắc điểm và kịch bản báo cáo | Có phạm vi, bảng phân công, ma trận quyền và sơ đồ dữ liệu sơ bộ để trình bày tuần 7 |
| B. Dữ liệu chung | TV2 chủ trì; TV1–5 cùng duyệt | Chốt bảng, thuộc tính, khóa, kiểu dữ liệu, quy ước mã; TV4 chuẩn bị ca ghi danh, TV5 tính trước kết quả mẫu | Một bộ dữ liệu mẫu dùng xuyên suốt 5 phần; xác định được khóa nối từ sinh viên đến điểm |
| C. Nền tảng | TV1 | Tạo máy chủ Node.js/Express phục vụ giao diện HTML/CSS/JS tĩnh, kết nối CSDL riêng, đăng nhập, đăng xuất, cấp và khóa tài khoản, kiểm tra quyền | Ba vai trò đăng nhập đúng; tài khoản bị khóa không dùng được; truy cập sai quyền bị chặn tại máy chủ |
| D1. Hồ sơ | TV2 | Chuẩn bị khoa và ngành bằng SQL; thêm, sửa, tra cứu theo mã/tên, lọc theo ngành và cập nhật trạng thái sinh viên | Từ chối trùng mã SV, tìm đúng tên tiếng Việt, giữ lịch sử khi ngừng học |
| D2. Giảng dạy | TV3 | Chuẩn bị môn, học kỳ bằng SQL; mở lớp học phần, đặt sức chứa và phân công | Cùng môn mở được hai lớp; mỗi giảng viên chỉ thấy lớp mình được giao |
| E. Ghi danh | TV4 và TV1 | Ghi danh, gỡ, chuyển lớp, hiển thị danh sách và số chỗ | Chặn trùng, quá sức chứa, sai trạng thái; chuyển thất bại giữ nguyên ghi danh cũ |
| F. Điểm và báo cáo | TV5 | Nhập và sửa điểm, tính tổng kết, tra cứu theo sinh viên/học kỳ, thống kê theo lớp học phần | Kết quả khớp phép tính tay; điểm trống khác 0; giảng viên khác không thể đọc hay sửa |
| G. Tích hợp | Cả nhóm | Chạy lại từ CSDL trống, kiểm tra chéo quyền và dữ liệu, viết hướng dẫn cài đặt, diễn tập | Một thành viên khác chạy được theo hướng dẫn `Chay-Web.cmd` và hoàn thành kịch bản mục 6 |

**Thứ tự:** A → B → C → (D1 và D2 song song) → E → F → G. Trong C, TV2–TV5 có thể chuẩn bị biểu mẫu, dữ liệu và ca kiểm thử. Trước mốc G, mỗi người kiểm thử chéo phần của người kế tiếp, TV5 kiểm tra TV1.

## 3. Người dùng và quyền

Quản trị viên và phòng đào tạo trong tài liệu này lần lượt chỉ **giảng viên quản trị** và **giảng viên phụ trách đào tạo**. Mỗi tài khoản có đúng một vai trò. Chỉ tài khoản `giangvien` được phân công giảng dạy. Mục “Sinh viên của tôi” chỉ hiển thị sinh viên của các lớp được phân công.

| Tác vụ | Quản trị viên | Phòng đào tạo | Giảng viên |
|---|---|---|---|
| Cấp, khóa tài khoản; gán vai trò | Có | Không | Không |
| Hồ sơ SV | Không | Thêm, sửa, tìm, cập nhật trạng thái | Xem mã, tên, ngành trong danh sách lớp được giao |
| Mở lớp học phần và phân công | Không | Mở, sửa và phân công | Xem phân công của mình |
| Ghi danh | Không | Thêm, gỡ, chuyển, xem | Xem danh sách lớp được giao |
| Danh mục đào tạo | Không | Tra cứu ngành, môn học, lịch học kỳ | Không |
| Lịch sử sửa điểm | Không | Xem toàn trường | Xem lớp được giao |
| Điểm và báo cáo | Không | Xem toàn trường | Xem và nhập/sửa điểm lớp được giao |

Giảng viên quản trị tạo tài khoản và hồ sơ giảng viên cùng giao dịch, chọn vai trò lúc cấp tài khoản. Tài khoản thiếu hồ sơ không đăng nhập được. Không cho đăng ký công khai hay tự khóa tài khoản. Khi nhập điểm, máy chủ đối chiếu tài khoản hiện tại với phân công và bản ghi ghi danh, kể cả khi thay mã trên URL hoặc trong biểu mẫu.

## 4. Mô hình dữ liệu

[Sơ đồ 11 bảng và 13 liên kết](../../10_66HTTT2_CSDL_UniDesk.pdf)

Mỗi sinh viên thuộc một **ngành**. Một **lớp học phần** (ví dụ CSDL-01) mở cho một môn trong một học kỳ và có thể nhận sinh viên từ nhiều ngành. Điểm gắn với từng lượt ghi danh để lưu được kết quả học lại.

```mermaid
erDiagram
    Khoa ||--o{ Nganh : MaKhoa
    Khoa |o--o{ GiangVien : MaKhoa
    Khoa |o--o{ MonHoc : MaKhoa
    Nganh ||--o{ SinhVien : MaNganh
    TaiKhoan ||--o| GiangVien : MaTaiKhoan
    GiangVien ||--o{ LopHocPhan : MaGiangVien
    MonHoc ||--o{ LopHocPhan : MaMonHoc
    HocKy ||--o{ LopHocPhan : MaHocKy
    SinhVien ||--o{ GhiDanh : MaSinhVien
    LopHocPhan ||--o{ GhiDanh : "MaHocKy, MaLopHocPhan"
    GhiDanh ||--o| KetQuaHocTap : "MaSinhVien, MaHocKy, MaLopHocPhan"
    KetQuaHocTap ||--o{ LichSuSuaDiem : "MaSinhVien, MaHocKy, MaLopHocPhan"
    TaiKhoan |o--o{ LichSuSuaDiem : MaTaiKhoan
```

Mỗi đường nối ghi tên cột khóa chính ở bảng bên trái và khóa ngoại cùng tên ở bảng bên phải. Ví dụ: `SinhVien.MaSinhVien` được tham chiếu bởi `GhiDanh.MaSinhVien`. Xem các ràng buộc trong [schema.sql](../../../database/02_CaiDat/schema.sql). `TaiKhoan` lưu tên đăng nhập, mật khẩu đã băm bằng scrypt, vai trò và tình trạng khóa.

| Thực thể | Dữ liệu và ràng buộc chính |
|---|---|
| Khoa, Nganh | Mỗi khoa và ngành có mã duy nhất và tên. Mỗi ngành thuộc một khoa |
| SinhVien | Mã SV duy nhất, họ tên, ngày sinh, email, ngành, trạng thái đang học, bảo lưu, thôi học, đã tốt nghiệp hoặc ngừng học |
| GiangVien | Mã GV duy nhất, họ tên, email, mã tài khoản duy nhất, khoa công tác |
| MonHoc, HocKy | Mã môn duy nhất, tên, số tín chỉ dương và khoa phụ trách. Học kỳ duy nhất theo cặp năm bắt đầu và số học kỳ, có ngày bắt đầu, kết thúc và hạn nhập điểm tùy chọn |
| LopHocPhan | Mã lớp duy nhất trong từng học kỳ, môn, một giảng viên, trạng thái và sĩ số tối đa không dưới số đã ghi danh |
| GhiDanh | Khóa chính `(MaSinhVien, MaHocKy, MaLopHocPhan)` ngăn ghi danh trùng; lưu thời điểm ghi danh |
| KetQuaHocTap | `(MaSinhVien, MaHocKy, MaLopHocPhan)` vừa là khóa chính vừa là khóa ngoại; điểm quá trình và điểm thi kiểu `decimal(4,2)`, mỗi điểm từ 0 đến 10, phải có ít nhất một điểm |
| LichSuSuaDiem | Khóa chính gồm ba mã của kết quả và `ThoiDiemSua`; lưu tài khoản sửa trên web, điểm cũ và mới |

**Quy tắc nghiệp vụ dùng để demo**

- Phòng đào tạo xem ngành và môn học và chủ động xếp lớp. Không có tài khoản hay thao tác tự phục vụ cho sinh viên.
- Chỉ lớp đang mở cho phép thêm, gỡ, chuyển ghi danh. Lớp đã khóa ghi danh vẫn cho phép nhập điểm. Lớp đã kết thúc hoặc hủy đóng cả hai thao tác. Chỉ được hủy lớp trống. Hạn nhập điểm nếu có tính đến cuối ngày theo giờ Việt Nam.
- Chỉ xếp sinh viên đang học. Một sinh viên học tối đa một lớp của cùng môn trong một học kỳ; học lại ở kỳ khác tạo lần ghi danh mới. Chỉ gỡ khi chưa có điểm thành phần. Đếm sĩ số từ ghi danh. Kiểm tra chỗ và ghi danh trong cùng giao dịch có kiểm soát đồng thời, kể cả hai yêu cầu tranh chỗ cuối.
- Ngừng học chặn ghi danh mới và chuyển lớp. Ghi danh cũ vẫn tính vào sĩ số và thống kê, giảng viên vẫn được hoàn tất hoặc sửa điểm. Phòng đào tạo có thể chủ động gỡ ghi danh chưa có điểm. Điểm đã nhập được sửa thành giá trị hợp lệ khác, không được xóa về trống.
- Chỉ chuyển sinh viên chưa có điểm sang lớp khác cùng môn và kỳ. Khi chuyển thành công, lớp mới có một ghi danh mới. Nếu thủ tục ghi danh thất bại, SQL Server khôi phục dòng cũ cùng mã và thời điểm.
- Khi đã ghi danh, cố định môn và kỳ của lớp. Nếu đổi giảng viên, quyền theo phân công mới. Không xóa dây chuyền hồ sơ hoặc kết quả. Mã và khóa ngoại được ràng buộc trong SQL Server.
- Tổng kết thang 10 = `ROUND(0.4 × quá trình + 0.6 × thi, 1)`. Từ 5,0 sau làm tròn là đạt. Thiếu một trong hai điểm thì hiển thị “Chưa đủ điểm”. Thống kê tách đạt, chưa đạt, chưa đủ điểm; không tính bản ghi thiếu vào điểm trung bình. Công thức và ngưỡng đạt là quy ước của nhóm.

## 5. Phương án kỹ thuật

Chạy trên Windows x64 với Node.js 22 trở lên, Express 5, SQL Server Express (mặc định `.\SQLEXPRESS`) và ODBC Driver 17/18. Chi tiết cài đặt trong [README](../../../../README.md).

- **MVC:** `public/` hiển thị dữ liệu và gửi yêu cầu HTTP. `controllers/` kiểm tra đầu vào, phiên và quyền. `models/` dùng truy vấn tham số hóa, View, Function và thủ tục SQL. `server.js` khởi tạo Express, `db.js` giữ cấu hình, băm mật khẩu và chuẩn hóa điểm.
- **Phiên:** cookie `HttpOnly`, `SameSite=Lax`; phiên trong bộ nhớ máy chủ tối đa 4 giờ. Từ chối yêu cầu ghi khác nguồn khi có `Origin`. Chính sách CSP giới hạn tài nguyên cùng nguồn. Sai mật khẩu 5 lần khóa 15 phút; khóa thủ công hoặc tạm thời đều thu hồi phiên.
- **Phân quyền SQL Server:** `permissions.sql` tạo `rl_QuanTri`, `rl_DaoTao`, `rl_GiangVien` và các người dùng `WITHOUT LOGIN`. `ud_xacthuc` chỉ phục vụ xác thực. `models/query.js` chọn một người dùng cố định theo vai trò, chạy `EXECUTE AS USER`, rồi `REVERT`. Tài khoản web không phải tài khoản đăng nhập SQL Server.
- **Phạm vi lớp:** Model đặt `SESSION_CONTEXT('MaGiangVien')` từ phiên đã xác thực trên từng truy vấn. View lọc danh sách cho `ud_giangvien`; lệnh lưu điểm kiểm tra lại phân công, lớp và khóa ghi danh trong cùng giao dịch. Quyền `INSERT`/`UPDATE` trên `KetQuaHocTap` áp dụng ở mức bảng/cột. Không cấp người dùng SQL của ứng dụng cho giảng viên truy cập trực tiếp.
- **Đồng thời:** `usp_GhiDanhSinhVien` giữ khóa `UPDLOCK, HOLDLOCK` trên sinh viên và lớp trong giao dịch. Khóa sinh viên ngăn nhận cùng người vào hai lớp cùng môn/kỳ. Khóa lớp bảo vệ chỗ cuối. Tài khoản đào tạo có quyền thực thi thủ tục, không được chèn trực tiếp vào `GhiDanh`.
- **Cài đặt:** `node setup.js` tạo `QLSV_BTL` nếu cần, nạp mẫu khi khởi tạo và cập nhật đối tượng SQL. `npm.cmd test` dùng CSDL tạm riêng. Danh sách API và cách kiểm tra nằm trong [ghi chú kỹ thuật](../plans/2026-12-20-quan-ly-sinh-vien.md).

## 6. Kịch bản nghiệm thu chung

Dùng một bản mẫu mới: 114 sinh viên, 7 lớp học phần, 159 ghi danh và 125 dòng điểm. `CSDL-01` do `GV01` phụ trách có 34/40 sinh viên. `CSDL-02` của `GV02` có 0/1 sinh viên, cùng môn và học kỳ. Chạy [demo.sql](../../../database/01_BaoCao/PhanChung/demo.sql) trước và sau khi thao tác để đối chiếu.

| Bước | Thao tác | Kết quả mong đợi |
|---|---|---|
| 1 | `GV01` xem Tổng quan và mở `CSDL-01` | 56 sinh viên, 56 lượt ghi danh, 2 lớp, 44 đủ điểm. Có 37 đạt, 7 chưa đạt và 12 chưa đủ điểm. `SV240005` trong `CSDL-01` được 7,4. |
| 2 | `daotao` chuyển `SV240001` từ `CSDL-01` sang `CSDL-02`, rồi thử chuyển `SV240006` theo | Lần đầu thành công; lần sau báo hết chỗ. Sĩ số lần lượt 33 và 1. `SV240006` vẫn ở lớp cũ. |
| 3 | `daotao` sửa sức chứa `CSDL-01` thành 30 | Trigger từ chối, sức chứa vẫn là 40. |
| 4 | Thêm sinh viên `SVTEST`, thử tạo trùng, sau đó ghi danh vào `CSDL-01` | Chỉ tạo một hồ sơ, sĩ số lớp trở lại 34. Không thể ghi danh trùng môn trong kỳ. |
| 5 | `GV01` nhập cho `SVTEST` điểm quá trình 8, để trống điểm thi rồi lưu. Tiếp tục nhập thi 7, thử xóa điểm về trống | Lần đầu chưa đủ điểm và chưa tính trung bình; lần sau đạt 7,4. Không được xóa điểm đã lưu. |
| 6 | `GV02` thử mở `#/class/2026-HK1~CSDL-01`. `daotao` lọc báo cáo của `SVTEST`, rồi chuyển sinh viên sang ngừng học | `GV02` bị từ chối. Báo cáo vẫn giữ ghi danh, tổng kết 7,4; sinh viên ngừng học không thể ghi danh môn mới. |
| 7 | `admin` khóa `GV02` khi giảng viên đang đăng nhập ở cửa sổ riêng, sau đó mở khóa | Yêu cầu tiếp theo từ phiên cũ bị từ chối. Sau khi mở khóa, `GV02` phải đăng nhập lại. |

Kiểm tra phần bổ sung bằng cách mở **Lịch sử sửa điểm**. Lần bổ sung điểm thi 7 phải hiện tên người sửa và thay đổi từ trống sang 7. Lưu lại cùng điểm không tạo bản ghi mới. Mở **Danh mục đào tạo** bằng tài khoản `daotao` để xem các ngành, các môn cùng khoa phụ trách và các mốc thời gian của học kỳ.

Chạy `npm.cmd test` để kiểm tra thêm các trường hợp đồng thời, sửa nhiều dòng, đổi mã sinh viên và lớp và quyền SQL trong CSDL tạm. Lệnh này không thay đổi dữ liệu diễn tập.

## 7. Phân công 5 phần SQL

**Mỗi thành viên phụ trách một trong 5 phần chính.** Hai đối tượng bổ sung phục vụ kiểm tra lịch sử điểm. TV3 dùng `trg_LichSuSuaDiem` để ghi các thay đổi thực sự và cập nhật `NgayCapNhat`. TV2 dùng `vw_LichSuSuaDiem` để giới hạn lịch sử theo lớp. Các phần cùng minh họa quy trình quản lý lớp học phần.

| Người | Loại | Nhiệm vụ | Cách chứng minh khi báo cáo |
|---|---|---|---|
| TV1 | Transaction | `usp_ChuyenLop` — chuyển sinh viên chưa có điểm giữa hai lớp cùng môn, cùng kỳ | Chuyển thành công thì `COMMIT`. Nếu ghi danh lớp mới thất bại do hết chỗ, `ROLLBACK` khôi phục ghi danh cũ. |
| TV2 | View | `vw_DanhSachLopHocPhan` — danh sách sinh viên theo lớp học phần | Lọc theo mã lớp, đối chiếu mã SV, họ tên, ngành và sĩ số với web. |
| TV3 | Trigger | `trg_GiuSucChuaLop` — chặn giảm sức chứa dưới sĩ số | Thử giảm sức chứa `CSDL-01` xuống 30. Thử cả lệnh cập nhật nhiều lớp. |
| TV4 | Stored Procedure | `usp_GhiDanhSinhVien` — ghi danh sinh viên đang học khi lớp còn chỗ | Thử ghi danh hợp lệ, trùng môn trong kỳ, lớp đầy và hai yêu cầu tranh chỗ cuối. |
| TV5 | Function | `fn_TinhTongKet` — tính điểm 40% quá trình và 60% thi, làm tròn một chữ số | Điểm 8 và 7 cho 7,4; hai điểm 0 cho 0; thiếu một điểm trả `NULL`. |

**Cách tính Transaction:** SQL Server không lưu Transaction như một đối tượng độc lập. TV1 đóng gói giao dịch trong `usp_ChuyenLop`. TV4 kiểm tra `@@TRANCOUNT`; nếu được TV1 gọi, TV4 để giao dịch ngoài quyết định hoàn tất hoặc hoàn tác. Nhóm cần xác nhận cách tính này với giảng viên.

**Phần chung:** cài [permissions.sql](../../../database/01_BaoCao/PhanChung/permissions.sql) sau 5 tệp nghiệp vụ; dùng `demo.sql` để trình bày quyền trên từng đối tượng và kiểm tra chéo với quyền trên web.
