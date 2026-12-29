# UniDesk — đối chiếu yêu cầu

Tệp hiện hành: `10_66HTTT2_BaoCao_HQTCSDL_KhoaMa.docx`, PDF cùng tên và `10_66HTTT2_BieuDo.drawio`.

| Mục | Minh chứng |
|---|---|
| 1.1, 1.2.1.1 | Phạm vi; hai làn bơi mở lớp và ghi danh (trang Draw.io 1–2) |
| 1.2.1.2, 1.2.1.3 | Ba tác nhân; luồng màn hình theo vai trò (trang 3–4) |
| 1.2.1.4 | ERD trang 6; từ điển 14 bảng, 85 cột, 21 FK trong báo cáo |
| 1.2.1.5 | Tuần tự chuyển lớp trang 5: POST `/api/enroll` → `controllers/classes.js` → `models/classes.js` → `usp_XepLop` |
| 2 | `controllers/accounts.js`, `controllers/common.js`, `models/query.js`, `database/01_BaoCao/PhanChung/permissions.sql` |
| 3.1 | TV2: `vw_LopHocPhan`, `vw_DanhSachLopHocPhan`, `vw_LichDay` → `/api/workspace` |
| 3.2 | TV4: `usp_LuuLop` → POST `/api/classes` |
| 3.3 | TV5: `fn_TrungLich`, dùng trong hai thủ tục |
| 3.4 | TV3: `trg_GhiDanh_SiSo` kiểm tra tập `inserted` |
| 3.5 | TV1: `usp_XepLop` kiểm tra quyền, khóa giao dịch, ghi lịch sử, hoàn tác |
| 3.6 | `public/js/`, `tests/flow.test.js`, `database/01_BaoCao/PhanChung/check.sql` |
