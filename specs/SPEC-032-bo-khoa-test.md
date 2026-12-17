---
id: SPEC-032
title: Bỏ cơ chế khóa test — quy trình SDD còn cổng hash và phạm vi sở hữu
version: 2
status: implemented
features: [F1, F2, F3]   # PRD mục 11: cổng quy trình, áp cho mọi tính năng
owns: [scripts/lib/lock.mjs, scripts/spec.mjs, scripts/trace.mjs, scripts/scope.mjs, specs/locks/**, specs/SPEC-014-story-mode.md, tests/spec-014/story.test.mjs, tests/tooling/bug-001.test.mjs, AGENTS.md, CLAUDE.md, README.md, specs/README.md]
owner: anh Son
created: 2026-11-08
approved_hash: 650860107f016d8e
approved_by: agent
approved_at: 2026-12-17
---

# SPEC-032 — Bỏ cơ chế khóa test

> Viết theo specs/STANDARD.md. Mục 2–4 là phần QUY PHẠM (được hash khi duyệt). Sửa mục 2–4 sau khi duyệt → phải duyệt lại.

## 1. Bối cảnh & lý do
SPEC-014 thêm lớp **khóa test**: `npm run complete` ghi SHA-256 của mọi file trong `tests/spec-NNN/` vào `specs/locks/SPEC-NNN.lock.json`; sửa hoặc xóa file đã khóa làm `npm run check` FAIL. Mục đích là chặn "sửa test cho xanh".

Lớp này có ba vấn đề đã thấy trên thực tế:

1. **Sai vì lý do kỹ thuật, không phải vì hành vi**: 31/31 file lock trong repo do `complete` chạy trên Windows sinh ra, nên khóa bản ghi dùng dấu `\` (`tests\spec-018\giao-dich-vien-ngan-hang.test.mjs`). Trên Linux/macOS `verifyLock` ghép đường dẫn sai → mọi file bị báo "đã bị XÓA". `node scripts/trace.mjs --check` exit 1 với 40 vi phạm giả, dù SHA-256 của file thật khớp đúng giá trị trong lock.
2. **Không chặn được thứ đáng chặn**: agent có quyền ghi mọi file thì ghi lại được cả `specs/locks/`, cả `scripts/lib/lock.mjs`. Lớp chặn thật nằm ở review của người và ở CI.
3. **Thuế vận hành**: mỗi lần sửa một chữ trong test cũ phải mở khóa, ghi lý do, `complete` lại — trong khi chính sách của repo đã là chế độ tự chủ, agent tự mở khóa.

Vì vậy bỏ hẳn lớp khóa test; giữ nguyên hai cổng còn lại là **hash phần quy phạm** (`approved_hash`) và **phạm vi sở hữu** (`owns` + `npm run scope`). Đánh đổi được ghi ở `specs/adr/ADR-007-bo-khoa-test.md`.

## 2. Phạm vi
- Trong phạm vi: xóa `scripts/lib/lock.mjs` và toàn bộ `specs/locks/`; bỏ mọi nhánh dùng khóa trong `scripts/spec.mjs` (`approve`, `complete`, `next`), `scripts/trace.mjs`, `scripts/scope.mjs`; bỏ AC-014-11 của SPEC-014 và phần test tương ứng; bỏ khẳng định "có file lock" trong `tests/tooling/bug-001.test.mjs`; cập nhật `AGENTS.md`, `CLAUDE.md`, `README.md`, `specs/README.md`; thêm ADR-007; sửa hai lỗi văn bản trong `AGENTS.md` (đường dẫn hook, dòng phân vai).
- Ngoài phạm vi: cổng `approved_hash` (giữ nguyên); `npm run scope` với luật `owns` (giữ nguyên, chỉ bỏ nhánh dựa trên lock); cấu hình GitLab, `CODEOWNERS` (chỉ sửa phần mô tả trong tài liệu); nội dung nghề; `src/**`.

## 3. Thiết kế

### 3.1 Thuật ngữ
- **Khóa test**: bản ghi SHA-256 từng file test của một spec trong `specs/locks/`. Spec này xóa khái niệm này khỏi repo.
- **Cổng hash**: `approved_hash` trong frontmatter, tính trên mục 2–4 của spec.
- **Phạm vi sở hữu**: danh sách `owns` trong frontmatter, dùng bởi `npm run scope`.

### 3.2 Hợp đồng công cụ (ST-07)
`scripts/spec.mjs` giữ nguyên 4 lệnh, bỏ mọi tham số liên quan khóa. Mã thoát: `0` khi thành công, `1` khi vi phạm điều kiện, `2` khi sai cách gọi.

| Lệnh | Tiền điều kiện | Hậu điều kiện | Mã thoát |
|---|---|---|---|
| `approve SPEC-NNN [--by Tên]` | Lint sạch, không còn `- [ ]` ở mục 6 | Ghi `approved_hash`, `approved_by`, `approved_at`; nếu status là `implemented` và hash không đổi thì status giữ `implemented`, ngược lại status thành `approved` | 0 / 1 |
| `complete SPEC-NNN` | Status `approved`, `approved_hash` khớp hash hiện tại, mọi AC có test, `npm test` exit 0 | Status thành `implemented`; KHÔNG tạo file nào ngoài frontmatter của spec | 0 / 1 |
| `next` | — | In mục `🤖 Chờ AGENT` và `✅ Đã xong`, sau đó gợi ý ROADMAP | 0 |
| `lint` | — | In từng file spec kèm lỗi lint | 0 / 1 |

`scripts/trace.mjs --check` và `scripts/scope.mjs` không đọc, không ghi `specs/locks/`.

### 3.3 Quy tắc hành vi
- **R-1**: `scripts/lib/lock.mjs` PHẢI bị xóa khỏi repo; KHÔNG ĐƯỢC còn file `*.mjs` nào import `lock.mjs` hay gọi `verifyLock`, `writeLock`, `readLock`, `removeLock`. *Lý do: để lớp khóa không thể quay lại qua một import còn sót.*
- **R-2**: Thư mục `specs/locks/` PHẢI không còn tồn tại. `npm run complete` KHÔNG ĐƯỢC tạo lại nó. *Lý do: một thư mục rỗng còn sót sẽ bị hiểu là cơ chế vẫn hoạt động.*
- **R-3**: `npm run complete` PHẢI chỉ kiểm 4 điều kiện ở bảng 3.2 và KHÔNG ĐƯỢC đọc hay ghi bất kỳ file nào ngoài `specs/SPEC-NNN-*.md`. *Lý do: `complete` không được là lệnh ghi dữ liệu quy trình.*
- **R-4**: `npm run trace --check` PHẢI chỉ báo lỗi cho 4 nhóm: thiếu `approved_hash`, hash lệch, AC chưa có test, test trỏ tới AC không tồn tại. KHÔNG ĐƯỢC báo lỗi dựa trên hash của file test. *Lý do: đây chính là nguyên nhân 40 vi phạm giả.*
- **R-5**: `npm run scope` PHẢI giữ nguyên cảnh báo khi commit chạm file thuộc `owns` của spec khác, và KHÔNG ĐƯỢC còn nhánh lỗi cứng dựa trên `specs/locks/`. Danh sách `INFRA` PHẢI bỏ mục `specs/locks/`. *Lý do: giữ cổng phạm vi, bỏ phần phụ thuộc lớp khóa.*
- **R-6**: SPEC-014 PHẢI bỏ tiêu chí kiểm khóa test từ phiên bản 4. Bảng AC PHẢI giữ mười mã gốc AC-014-01 đến AC-014-10, phiên bản 4 chỉ gồm mười mã đó. Từ phiên bản 5 các mã tiếp theo dùng cho tính năng mới. KHÔNG ĐƯỢC có tiêu chí kiểm khóa từ phiên bản 4. Lý do: giữ nguyên mục tiêu bỏ khóa khi phát triển trò chơi (ADR-012).
- **R-7**: `tests/tooling/bug-001.test.mjs` PHẢI bỏ khẳng định có `specs/locks/SPEC-002.lock.json`, vẫn giữ khẳng định `status: implemented` và exit 0. *Lý do: giữ nguyên giá trị hồi quy của BUG-001 (chạy `complete` được trên Windows), bỏ phần phụ thuộc lớp khóa.*
- **R-8**: `AGENTS.md`, `CLAUDE.md`, `README.md`, `specs/README.md` PHẢI không còn chuỗi `specs/locks`, `lock.json`, `khóa test`. *Lý do: tài liệu còn nhắc cơ chế đã xóa là lỗi D6.*
- **R-9**: `AGENTS.md` PHẢI trỏ hook SessionStart tới `.codex/hooks.json` và `.claude/settings.json`, KHÔNG ĐƯỢC chứa `.Codex/` (sai hoa thường, không tồn tại trên Linux). Dòng phân vai PHẢI đọc `Agent (Claude Code, Codex): research, nội dung, engine.` và chỉ xuất hiện một lần. *Lý do: bản copy từ CLAUDE.md bị hỏng hai chỗ.*
- **R-10**: `specs/README.md` PHẢI mô tả đúng 2 lớp chống sửa test (phạm vi sở hữu, chốt ngoài tầm tay agent) và PHẢI không nhắc mục "Cần ANH SON" vì `next` không còn in mục đó. *Lý do: tài liệu phải khớp mã nguồn.*
- **R-11**: Quyết định bỏ khóa PHẢI được ghi thành `specs/adr/ADR-007-bo-khoa-test.md` với bối cảnh, phương án, lựa chọn, hệ quả. *Lý do: D7.*

### 3.4 Bảng chuyển trạng thái của `approve`

| Status trước | Hash sau khi duyệt | Hành động | Status sau |
|---|---|---|---|
| `draft` | bất kỳ | ghi hash | `approved` |
| `approved` | khác hash cũ | ghi hash | `approved` |
| `approved` | bằng hash cũ | ghi hash | `approved` |
| `implemented` | bằng hash cũ | ghi hash, không đụng file test | `implemented` |
| `implemented` | khác hash cũ | ghi hash | `approved` |
| `deprecated` | bất kỳ | ghi hash | `approved` |

### 3.5 Lỗi (ST-08)
| Mã | Điều kiện | Trạng thái có bị đổi |
|---|---|---|
| `E_NOT_APPROVED` | `complete` gọi trên spec không phải `approved` | Không |
| `E_STALE_HASH` | `complete` gọi khi `approved_hash` khác hash hiện tại | Không |
| `E_MISSING_TESTS` | `complete` gọi khi còn AC chưa có test | Không |
| `E_RED_TESTS` | `complete` gọi khi `npm test` exit khác 0 | Không |

Mã hiện được in dưới dạng thông điệp tiếng Việt; SPEC này KHÔNG ĐƯỢC đổi định dạng thông điệp, chỉ bỏ phần nhắc khóa.

### 3.6 Conformance vectors
Không có: spec này không chứa logic tính toán, chỉ bỏ một lớp file và nhánh mã. Kiểm chứng bằng test tích hợp trên bản chép repo (mục 5).

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-032-01 | Mọi file `scripts/**/*.mjs` | Tìm chuỗi `lock.mjs`, `verifyLock`, `writeLock`, `readLock`, `removeLock` | 0 kết quả; `scripts/lib/lock.mjs` không tồn tại |
| AC-032-02 | Repo sau khi bỏ khóa | Kiểm thư mục `specs/locks` | Không tồn tại (0 mục) |
| AC-032-03 | 32 spec hiện có | Chạy `node scripts/trace.mjs --check` | Exit 0, stderr rỗng |
| AC-032-04 | Bản chép repo trong thư mục tạm, SPEC-006 `status: implemented`, `approved_hash` khớp | Chạy `node scripts/spec.mjs approve SPEC-006 -- --by agent` | Exit 0; frontmatter vẫn `status: implemented`; `specs/locks` không được tạo |
| AC-032-05 | Bản chép repo trong thư mục tạm | Chạy `node scripts/spec.mjs next` | Exit 0; stdout không chứa `test đã khóa` và không chứa `Cần ANH SON` |
| AC-032-06 | Bản chép repo trong thư mục tạm, chỉ giữ `tests/spec-002`, `tests/fixtures`, `tests/lib`; SPEC-002 `approved`; biến `NODE_TEST_CONTEXT` bị xóa khỏi môi trường tiến trình con | Chạy `node scripts/spec.mjs complete SPEC-002` | Exit 0; `status: implemented`; `specs/locks` không được tạo |
| AC-032-07 | 4 file `AGENTS.md`, `CLAUDE.md`, `README.md`, `specs/README.md` | Tìm chuỗi `specs/locks`, `lock.json`, `khóa test` | 0 kết quả ở cả 4 file |
| AC-032-08 | `AGENTS.md` | Tìm chuỗi | Có `.codex/hooks.json` và `.claude/settings.json`; không có `.Codex/`; `Agent (Claude Code, Codex): research, nội dung, engine.` xuất hiện đúng 1 lần |
| AC-032-09 | `specs/README.md` | Đếm mục trong phần chống "sửa test cho xanh" | Đúng 2 mục; không chứa `Cần ANH SON` |
| AC-032-10 | SPEC-014 | Đọc phiên bản và bảng AC | Phiên bản ≥ 4, đủ 10 mã gốc, v4 chỉ 10 mã, không có tiêu chí kiểm khóa |
| AC-032-11 | `tests/spec-014/story.test.mjs` và `tests/tooling/bug-001.test.mjs` | Tìm chuỗi `verifyLock`, `lock.mjs`, `locks/` | 0 kết quả |
| AC-032-12 | `specs/adr/ADR-007-bo-khoa-test.md` | Kiểm file | Tồn tại, chứa `## Bối cảnh`, `## Các phương án`, `## Lựa chọn`, `## Hệ quả` |

## 5. Ghi chú kiểm thử
- `node:test`, một file `tests/spec-032/bo-khoa.test.mjs`.
- AC-032-04..06 chạy trên **bản chép** repo sang `mkdtempSync`, cùng cách `tests/tooling/bug-001.test.mjs` đang làm, để không đổi trạng thái spec thật. Bản chép bỏ `.git`, `node_modules`, `out`, `.next`.
- AC-032-06 phải chạy `npm test` thật bên trong bản chép (đó là tiền điều kiện của `complete`), nên bản chép chỉ giữ `tests/spec-002`, `tests/fixtures`, `tests/lib` để suite lồng nhau chạy nhanh và không cần `node_modules`. Test PHẢI xóa `NODE_TEST_CONTEXT` khỏi môi trường tiến trình con: Node đặt biến này cho tiến trình test và tiến trình `node --test` lồng nhau sẽ bỏ qua việc chạy test, làm phép kiểm thành vô nghĩa.
- AC-032-01..03, 07..12 là test tĩnh: đọc file và so chuỗi, không cần build.
- Test đỏ trước khi implement: `scripts/lib/lock.mjs` còn tồn tại nên AC-032-01, 02, 03 đỏ; `AGENTS.md` còn `.Codex/` nên AC-032-08 đỏ; `specs/README.md` còn 3 mục nên AC-032-09 đỏ.

## 6. Câu hỏi mở
Giả định của agent (chế độ tự chủ):
- [x] **Bỏ hẳn, không giữ "khóa mềm"**: anh Son yêu cầu "bỏ luôn cơ chế specs/lock", nên không giữ một bản ghi hash chỉ để tham khảo. Bù lại: `owns` + `scope` + review diff `tests/` vẫn còn, ghi ở ADR-007.
- [x] **Không thay bằng cơ chế khác** (mutation testing, snapshot test): thêm thuế vận hành mà chưa có nhu cầu; mở lại khi có bằng chứng test bị sửa ẩu.
- [x] **`CODEOWNERS` không sửa trong spec này**: quyền merge là cấu hình GitLab, ngoài repo. Việc bỏ `CODEOWNERS`, Code Owner approval và mọi cổng chờ approve còn lại đã được làm ở ADR-008 + SPEC-033.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-08 | Bản đầu: bỏ lớp khóa test, sửa 2 lỗi văn bản trong AGENTS.md | Anh Son yêu cầu bỏ `specs/locks`; 31/31 lock sinh trên Windows gây 40 vi phạm giả trên Linux (ADR-007) |
| 2 | 2026-12-17 | Sửa AC-032-10 và test vốn buộc mọi phiên bản sau v4 phải giữ nguyên v4 và đúng 10 AC. Kiểm tiêu chí cấm khóa trên mọi dòng thay vì cấm số thứ tự đã tái sử dụng. | ADR-012, SPEC-014 v5 bổ sung 3 AC |
