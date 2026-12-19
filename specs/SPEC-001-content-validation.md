---
id: SPEC-001
title: Kiểm tra tự động nội dung nghề (schema + luật trích nguồn)
version: 4
status: implemented
features: [F2, F5]
owns: [scripts/validate.mjs, schema/profession.schema.json]
owner: anh Son
created: 2026-11-02
approved_hash: 410b8e2eb3260367
approved_by: agent
approved_at: 2026-12-19
---

# SPEC-001 — Kiểm tra tự động nội dung nghề

## 1. Bối cảnh & lý do
App hướng nghiệp chỉ có giá trị khi dữ kiện đúng. Agent AI có thể "bịa" số liệu một cách rất tự tin, nên mọi file nghề phải qua một cổng kiểm tra bằng máy trước khi được merge. Cổng này hiện thực hóa các luật R1–R7 trong `CLAUDE.md`.

## 2. Phạm vi
- Trong phạm vi: `content/professions/*.json`.
- Ngoài phạm vi: kiểm tra nội dung URL (Codex làm thủ công), chính tả.

## 3. Thiết kế
- R-1. CLI `node scripts/validate.mjs [file...]`. Không truyền tham số thì PHẢI quét toàn bộ `content/professions/*.json`.
- R-2. Mỗi file PHẢI in đúng một dòng `✓ <path>` hoặc `✗ <path>` kèm danh sách lỗi, mỗi lỗi một dòng bắt đầu bằng `   - `.
- R-3. Exit code PHẢI là `0` khi mọi file hợp lệ, `1` khi có ít nhất một lỗi.
- R-4. Cảnh báo (`⚠`, ví dụ nguồn mồ côi) KHÔNG ĐƯỢC làm exit code khác `0`.
- R-5. Các luật nội dung là R1–R7 trong `CLAUDE.md`; mỗi thông báo lỗi PHẢI chứa mã luật tương ứng trong ngoặc, ví dụ `(R1)`, khi lỗi đó thuộc một luật R.


- R-6. Theo ADR-012, day_simulation.episode (tên tập) và segments[].pages PHẢI cùng vắng hoặc tên tập và mọi mảng trang đều có. Mỗi mảng PHẢI có ít nhất một trang. Với tập có tên, mỗi basis PHẢI có nguồn để tách truyện khỏi dữ kiện.
- R-7. Trang PHẢI là đối tượng đóng gồm text dạng chuỗi, các trường không bắt buộc speaker, paper, crossed, action dạng chuỗi, choices và variants dạng cặp chuỗi. Các chuỗi kể cả tên tập PHẢI chứa ký tự khác dấu cách, tab và xuống dòng. Mỗi cặp PHẢI gồm hai chuỗi khác nhau. Nhờ đó lời phê và hệ quả phân biệt được.
- R-8. Theo thứ tự cảnh rồi trang, tập PHẢI có đúng một trang choices và ít nhất một trang variants ở cảnh sau. KHÔNG ĐƯỢC có variants trước hoặc ngay trên trang chọn, hay action cùng choices. Lỗi cấu trúc PHẢI báo schema, lỗi liên kết PHẢI có mã INVALID_EPISODE, exit 1 để tránh hiển thị nhánh thiếu dữ liệu.

- R-9. Page được thêm work không bắt buộc theo ADR-014. Nếu có, work PHẢI là đối tượng đóng gồm đúng kind thuộc revise, file, underline, compose, annotate, call, schedule, title theo Line và items theo Pair. Để tránh nhánh lệch, annotate PHẢI đi cùng choices và hai items PHẢI trùng choices theo thứ tự. Các loại khác KHÔNG ĐƯỢC đi cùng choices. Sai cấu trúc báo schema, sai quan hệ báo INVALID_EPISODE.

- R-10. Page được thêm beat theo ADR-016. Beat PHẢI là đối tượng đóng có kind thuộc speak, ask, answer, phone, desk, grade, board, work hoặc read, npc không bắt buộc theo Line. Sai hình dạng báo schema. answer thiếu npc, trang speak, ask, answer, phone thiếu speaker hoặc grade không liền sau annotate trong cùng cảnh PHẢI báo INVALID_EPISODE để tránh mất người nói hoặc bỏ qua lựa chọn.

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-001-01 | File mẫu `giao-vien-thpt.json` | Chạy validate | Exit 0, in `✓` |
| AC-001-02 | File không phải JSON hợp lệ | Chạy validate | Exit 1, báo "JSON không hợp lệ" |
| AC-001-03 | File thiếu trường bắt buộc của schema | Chạy validate | Exit 1, báo lỗi `schema` |
| AC-001-04 | Một `fact` có `source_ids: []` và confidence ≠ `needs_verification` | Chạy validate | Exit 1, báo vi phạm R1 |
| AC-001-05 | Một item trỏ tới source id không tồn tại | Chạy validate | Exit 1, báo "không tồn tại" |
| AC-001-06 | Nguồn `type: law` thiếu `effective_date` | Chạy validate | Exit 1, báo R2 |
| AC-001-07 | Fact `verified` chỉ có 1 nguồn `press` | Chạy validate | Exit 1, báo R3 |
| AC-001-08 | Fact `needs_verification` không có `note` | Chạy validate | Exit 1 |
| AC-001-09 | Item `advice` chứa con số tiền/tiết/% hoặc tên văn bản luật | Chạy validate | Exit 1, báo R1 |
| AC-001-10 | `downsides` có ít hơn 3 fact | Chạy validate | Exit 1, báo R7 |
| AC-001-11 | Edge của `career_ladder` trỏ tới node không tồn tại | Chạy validate | Exit 1 |
| AC-001-12 | Effect trong mini-game dùng stat chưa khai báo | Chạy validate | Exit 1 |
| AC-001-13 | Một nguồn không được item nào dùng | Chạy validate | Exit 0, in cảnh báo "mồ côi" |
| AC-001-14 | Segment có `basis.kind = advice` | Chạy validate | Exit 1, báo R6 |
| AC-001-15 | Bản sao hồ sơ có tập theo R-6..8 | Chạy CLI rồi thử cặp thiếu, trùng, chữ trắng, thêm effect | Mẫu đạt exit 0, từng biến thể exit 1 có schema |
| AC-001-16 | Tập thiếu trang, thiếu tên, thiếu nguồn, thiếu hay lặp lựa chọn, sai thứ tự hoặc thiếu hệ quả, action cạnh choices | Chạy từng ca | Exit 1 có INVALID_EPISODE |
| AC-001-17 | Trang có work | Thử kind sai, thiếu title, cặp sai và lựa chọn lệch | Mẫu hợp lệ exit 0, lỗi exit 1 theo R-9 |
| AC-001-18 | Trang có beat | Kiểm hình dạng và thứ tự | Mẫu đạt, lỗi trả exit 1 theo R-10 |

## 5. Ghi chú kiểm thử
Integration test: tạo bản sao file mẫu, làm hỏng đúng một chỗ theo từng AC, ghi ra thư mục tạm, chạy CLI, kiểm tra exit code + nội dung stderr. File: `tests/spec-001/validate.test.mjs`.

## 6. Câu hỏi mở
Giả định của agent — giữ dữ liệu cũ cho gói tuyến tính và dùng chung lựa chọn cho hai cách hiển thị.

Không có.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do |
|---|---|---|---|
| 1 | 2026-11-02 | Viết spec bù cho validator đã có; bổ sung test cho 14 AC | Áp dụng SDD/TDD cho repo |
| 1 | 2026-11-02 | Sửa: luật "số liệu chỉ dựa trên testimony" báo nhầm khi `source_ids` rỗng | Phát hiện khi test thủ công (nay được AC-001-04 bao phủ) |
| 2 | 2026-12-17 | Kiểm tra dữ liệu tập và quan hệ lựa chọn với hệ quả | ADR-012 |
| 3 | 2026-12-18 | Thêm thao tác tự chọn theo trang của SPEC-038 | ADR-014 |
| 4 | 2026-12-19 | Hỗ trợ diễn xuất theo SPEC-039 | ADR-016 |
