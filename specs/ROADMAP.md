# Roadmap

Danh sách mọi hạng mục cần làm cho bản demo, sinh từ `PRD.md` mục 5. `npm run next` đọc bảng này để gợi ý **hạng mục tiếp theo**: ưu tiên cao nhất, đã đủ phụ thuộc, chưa có spec.

Quy ước:
- **Mã** 2–5 chữ in hoa, cố định suốt dự án.
- **Phụ thuộc**: mã các hạng mục phải `implemented` trước. `—` = không phụ thuộc.
- **Spec**: điền `SPEC-NNN` khi đã tạo spec; `—` = chưa có.
- Hạng mục **xong** khi spec của nó ở trạng thái `implemented`.
- Thêm hoặc đổi thứ tự hạng mục là quyết định của anh Son; agent chỉ được đề xuất.

### SIM · F3 · Chuẩn hình ảnh 3D

[ADR-012](adr/ADR-012-nhap-vai-theo-kich-ban.md) bổ sung hướng nhập vai theo kịch bản trong SPEC-014. Tập Giáo viên THPT dùng chung luồng cho 2D và 3D. Mốc tích hợp hình ảnh 11A2 vẫn tính riêng.

[ADR-011](adr/ADR-011-chuan-3d-11a2.md) ghi quyết định ngày 17/12/2026. Khi tiếp tục SIM, lấy [lớp 11A2](research/2026-12-17-lop-11a2/README.md) làm mẫu. Đối chiếu SPEC-031 v7 trước khi cập nhật hành vi camera và di chuyển. Giữ luồng kể chuyện SPEC-014, tự đi tới nhiệm vụ SPEC-037 và dự phòng 2D. Mốc tiếp theo của 3D là chơi trọn bảy phân đoạn Giáo viên THPT theo hướng mới.

| Mã | Hạng mục | Feature | Ưu tiên | Phụ thuộc | Spec |
|---|---|---|---|---|---|
| CNT | Kiểm tra tự động nội dung nghề | F2, F5 | P0 | — | SPEC-001 |
| ENG | Engine mô phỏng (logic) | F3 | P0 | — | SPEC-002 |
| APP | Khung app: Next.js, routing, nạp content JSON, sinh type từ schema | — | P0 | — | SPEC-003 |
| CAT | Danh mục nghề: lưới thẻ, lọc, tìm kiếm | F1 | P0 | APP | — |
| PRO | Trang hồ sơ nghề + popover nguồn trích dẫn | F2, F5 | P0 | APP, CNT | SPEC-004 |
| SIM | Màn chơi 3D theo mẫu 11A2 (ADR-011), kể chuyện và dự phòng 2D | F3 | P0 | APP, ENG | SPEC-005, SPEC-006, SPEC-014, SPEC-031, SPEC-037 |
| LAD | Lộ trình thăng tiến (đồ thị) | F4 | P0 | PRO | — |
| REF | Tổng kết sau mô phỏng + lưu tín hiệu hành vi | F7 | P1 | SIM | — |
| HOL | Trắc nghiệm Holland + gợi ý top 3 nghề | F6 | P1 | REF, CAT | — |
| ABT | Trang "Về dữ liệu" | F8 | P1 | PRO | — |
| E2E | Test E2E Playwright cho luồng chính | F1–F5 | P1 | CAT, PRO, SIM | — |
