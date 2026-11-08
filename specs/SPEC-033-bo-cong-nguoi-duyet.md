---
id: SPEC-033
title: Bỏ mọi cổng chờ người duyệt — agent tự duyệt spec, tự kiểm nội dung, tự merge
version: 1
status: implemented
features: [F1, F2, F3]   # PRD mục 11: cổng quy trình, áp cho mọi tính năng
owns: [specs/_template.md, specs/STANDARD.md, specs/SPEC-008-deep-profession-pack.md, specs/SPEC-015-duoc-si.md, specs/SPEC-016-luat-su.md, specs/SPEC-018-giao-dich-vien-ngan-hang.md, specs/SPEC-032-bo-khoa-test.md, specs/adr/ADR-008-bo-cong-approve-nguoi.md, specs/adr/ADR-006-three-3d-world.md, scripts/scope.mjs, scripts/spec.mjs, AGENTS.md, CLAUDE.md, README.md, specs/README.md, PRD.md, .gitlab-ci.yml]
owner: agent
created: 2026-11-08
approved_hash: eeb5f8b09f14e0f5
approved_by: agent
approved_at: 2026-11-08
---

# SPEC-033 — Bỏ mọi cổng chờ người duyệt

> Viết theo specs/STANDARD.md. Mục 2–4 là phần QUY PHẠM (được hash khi duyệt). Sửa mục 2–4 sau khi duyệt → phải duyệt lại.

## 1. Bối cảnh & lý do
ADR-007 bỏ lớp khóa test; ADR-008 bỏ `CODEOWNERS` và Code Owner approval. Nhưng cổng chờ người vẫn còn nằm rải rác:

1. **Quy trình spec**: `specs/_template.md` vẫn khai `owner: <người duyệt>`; `specs/STANDARD.md` đánh dấu 7 quy tắc (ST-07..ST-12, ST-14) bằng giá trị `Review`, tức chờ người đọc; `scripts/scope.mjs` cảnh báo "cần người review kỹ"; comment trong `scripts/spec.mjs` gọi lần duyệt lại là "làm mới người duyệt".
2. **Quy trình nội dung**: `PRD.md` mục 8 bước 3 là "Review người"; `AGENTS.md`/`CLAUDE.md` R8 bước 7 ghi "Chỉ con người mới được đổi sang `reviewed`"; SPEC-008 R-6 và R-12 buộc "người duyệt" đổi trạng thái; SPEC-015/016/018 mục 5 ghi việc kiểm chéo do "người duyệt và Codex". Với cả 22 hồ sơ nghề đang `draft`, cổng này làm nội dung không bao giờ được đánh dấu đã kiểm chứng.

Hệ quả: agent chạy xong nhưng vẫn phải dừng ở người, đúng như điều ADR-008 muốn bỏ. SPEC này hoàn thiện ADR-008 cho toàn repo và thay cổng "chờ người" bằng cổng **máy kiểm được** ở mọi chỗ.

## 2. Phạm vi
- Trong phạm vi: xóa mọi câu chữ và nhánh mã bắt chờ người duyệt trong `AGENTS.md`, `CLAUDE.md`, `README.md`, `specs/README.md`, `specs/STANDARD.md`, `specs/_template.md`, `PRD.md`, `.gitlab-ci.yml`, `scripts/scope.mjs`, `scripts/spec.mjs`, hook `.claude/settings.json` và `.codex/hooks.json` (chỉ xác nhận hook không có cổng); đổi SPEC-008 lên v2 (R-6, R-12, bảng 3.4, mục 5) và mục 5 của SPEC-015/016/018; ghi bổ sung vào ADR-008; sửa dòng trạng thái cũ trong ADR-006; cập nhật mục 6 của SPEC-032.
- Ngoài phạm vi: `CODEOWNERS` (đã xóa ở ADR-008, chỉ kiểm lại); quy tắc R1–R7 về nguồn và trung thực dữ kiện (giữ nguyên); luật `owns` của `npm run scope`; cổng `approved_hash`; nội dung nghề trong `content/**` (không sửa file nào); luồng CI; cấu hình GitLab.

## 3. Thiết kế

### 3.1 Thuật ngữ
- **Cổng máy kiểm**: điều kiện do script/test quyết định, cho ra exit code hoặc chuỗi cố định.
- **Cổng chờ người**: điều kiện chỉ thoả khi một người đọc và bấm duyệt. SPEC này xóa loại cổng này khỏi repo.
- **Kiểm chéo**: mở từng URL nguồn, đối chiếu dữ kiện với nội dung, ghi `note` cho chỗ chưa chắc.

### 3.2 Quy tắc hành vi
- **R-1**: Repo KHÔNG ĐƯỢC chứa file `CODEOWNERS` ở ba vị trí: gốc repo, `.gitlab/CODEOWNERS`, `docs/CODEOWNERS`. *Lý do: còn file là còn cổng chặn merge theo ADR-008.*
- **R-2**: Mọi dòng trong `.gitlab-ci.yml`, `README.md`, `specs/README.md` chứa chuỗi `Code Owner approval` PHẢI chứa `KHÔNG`. *Lý do: bài học từ ADR-008 — hướng dẫn setup từng dạy bật đúng cổng cần bỏ.*
- **R-3**: Mọi file `scripts/**/*.mjs` KHÔNG ĐƯỢC chứa các chuỗi `người duyệt`, `người review`, `chờ người`, `CHỈ CON NGƯỜI`; danh sách `INFRA` trong `scripts/scope.mjs` KHÔNG ĐƯỢC chứa `CODEOWNERS`. *Lý do: thông điệp của công cụ là thứ agent đọc mỗi phiên; còn câu "cần người review" là còn hiểu nhầm.*
- **R-4**: `specs/_template.md` KHÔNG ĐƯỢC chứa `người duyệt` và PHẢI khai `owner: agent`. *Lý do: template là khuôn cho mọi spec mới.*
- **R-5**: `specs/STANDARD.md` KHÔNG ĐƯỢC dùng giá trị ô bảng đúng bằng `Review`; cột kiểm tra PHẢI ghi `Agent tự kiểm`. *Lý do: nhãn "Review" khiến agent hiểu phải chờ người.*
- **R-6**: `AGENTS.md` và `CLAUDE.md` KHÔNG ĐƯỢC chứa `Chỉ con người mới được đổi sang`; R8 bước 7 PHẢI nêu điều kiện máy kiểm được để agent đổi `meta.status` sang `reviewed`, gồm `kiểm chéo`. *Lý do: giữ nguyên yêu cầu trung thực dữ kiện, bỏ yêu cầu chờ người.*
- **R-7**: `PRD.md` mục 8 KHÔNG ĐƯỢC chứa `Review người`; bước đổi trạng thái PHẢI nêu `kiểm chéo` và điều kiện `validate` xanh. *Lý do: PRD là nguồn luật, tài liệu phải khớp SPEC-008.*
- **R-8**: SPEC-008 PHẢI lên `version: 2`; R-6, R-12, mục 3.4 và mục 5 KHÔNG ĐƯỢC chứa `người duyệt`; R-12 PHẢI nêu `kiểm chéo`; bảng 3.4 KHÔNG ĐƯỢC chứa `(chỉ con người`. *Lý do: D6 — spec và code không được lệch nhau.*
- **R-9**: Mục 5 của SPEC-015, SPEC-016, SPEC-018 KHÔNG ĐƯỢC chứa `do người duyệt`. *Lý do: mô tả kiểm thử phải khớp quy trình mới.*
- **R-10**: `.claude/settings.json` và `.codex/hooks.json` PHẢI tồn tại, chứa `npm run -s next`, và KHÔNG ĐƯỢC chứa `approve` hay `CODEOWNERS`. *Lý do: hook chỉ được nhắc việc, không được dựng lại cổng duyệt.*
- **R-11**: `npm run next` KHÔNG ĐƯỢC in nhãn `Chờ ANH SON`, `Cần ANH SON`, và KHÔNG ĐƯỢC in dòng nào mở đầu bằng `⏳` hoặc `🚩`. *Lý do: đó là mục chờ người duy nhất từng có. Tên spec có chữ "chờ người" là chuyện của tiêu đề, không phải mục chờ việc.*
- **R-12**: Các file `scripts/**/*.mjs`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `specs/README.md`, `.gitlab-ci.yml` KHÔNG ĐƯỢC chứa `specs/locks`, `verifyLock`, `lock.mjs`; thư mục `specs/locks` KHÔNG ĐƯỢC tồn tại. Ngoại lệ được phép: `specs/SPEC-032*`, `specs/adr/ADR-007*`, `tests/spec-032/**`, `specs/TRACEABILITY.md` (hồ sơ lịch sử). *Lý do: xác nhận SPEC-032/ADR-007 không còn dấu vết chức năng.*
- **R-13**: `ADR-008` PHẢI được giữ và bổ sung mục `## Ghi lúc implement`, nêu `SPEC-033`. *Lý do: quyết định kiến trúc phải truy được về spec đã thi hành (D7).*
- **R-14**: Dòng `- Trạng thái:` của ADR-006 KHÔNG ĐƯỢC chứa `chờ anh Son`. *Lý do: SPEC-031 đã `implemented`, trạng thái đó là thông tin sai.*
- **R-15**: Mục 6 của `specs/SPEC-032-bo-khoa-test.md` KHÔNG ĐƯỢC chứa `agent phải chờ người`; PHẢI trỏ tới ADR-008 hoặc SPEC-033. *Lý do: câu đó đã bị ADR-008 vô hiệu.*

### 3.3 Điều kiện để agent đổi `meta.status` sang `reviewed` (thay cổng người duyệt)
Bốn điều kiện, tất cả kiểm được bằng máy hoặc bằng chứng ghi trong file:

| # | Điều kiện | Kiểm bằng |
|---|---|---|
| 1 | `npm run validate` exit 0 cho hồ sơ đó | script |
| 2 | `npm run check:pack` exit 0 | script |
| 3 | Mọi `fact` có `source_ids`; không còn `confidence: "needs_verification"` chưa có `note` | script + đọc file |
| 4 | Đã kiểm chéo: mở từng URL, ghi `meta.reviewed_by = "agent (kiểm chéo URL)"` và `meta.reviewed_at` | `check:pack` cảnh báo nếu `reviewed_by` trống |

Không đạt đủ bốn điều kiện thì hồ sơ PHẢI giữ `draft`. Cơ chế kiểm tra không đổi (SPEC-008 R-6 đã cảnh báo khi thiếu `reviewed_by`), chỉ bỏ yêu cầu "phải là người".

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-033-01 | Repo | Kiểm `CODEOWNERS`, `.gitlab/CODEOWNERS`, `docs/CODEOWNERS` | Cả 3 không tồn tại |
| AC-033-02 | `.gitlab-ci.yml`, `README.md`, `specs/README.md` | Tìm `Code Owner approval` theo từng dòng | Mọi dòng khớp đều chứa `không` (không phân biệt hoa thường); 0 dòng vi phạm |
| AC-033-03 | Mọi file `scripts/**/*.mjs` | Tìm `người duyệt`, `người review`, `chờ người`, `CHỈ CON NGƯỜI` | 0 kết quả; `scripts/scope.mjs` không chứa `CODEOWNERS` |
| AC-033-04 | `specs/_template.md` | Đọc file | Không chứa `người duyệt`; có dòng `owner: agent` |
| AC-033-05 | `specs/STANDARD.md` | Đọc bảng quy tắc | 0 ô đúng bằng `Review`; có `Agent tự kiểm` |
| AC-033-06 | `AGENTS.md`, `CLAUDE.md` | Tìm chuỗi | Không có `Chỉ con người mới được đổi sang`; có `kiểm chéo`; có `Tự merge` |
| AC-033-07 | `PRD.md` mục 8 | Đọc mục 8 | Không chứa `Review người`; có `kiểm chéo` |
| AC-033-08 | `specs/SPEC-008-*.md` | Đọc frontmatter và mục 3 | `version: 2`; 0 lần `người duyệt` trong mục 3 và 5; mục 3 có `kiểm chéo`; không có `(chỉ con người` |
| AC-033-09 | `specs/SPEC-015`, `specs/SPEC-016`, `specs/SPEC-018` | Tìm `do người duyệt` | 0 kết quả ở cả 3 file |
| AC-033-10 | `.claude/settings.json`, `.codex/hooks.json` | Đọc file | Cả 2 tồn tại, chứa `npm run -s next`, không chứa `approve` và `CODEOWNERS` |
| AC-033-11 | Repo hiện tại | Chạy `node scripts/spec.mjs next` | Exit 0; stdout không chứa `Chờ ANH SON`, `Cần ANH SON`; 0 dòng mở đầu bằng `⏳` hoặc `🚩` |
| AC-033-12 | `scripts/**/*.mjs`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `specs/README.md`, `.gitlab-ci.yml` | Tìm `specs/locks`, `verifyLock`, `lock.mjs` | 0 kết quả; `specs/locks` không tồn tại |
| AC-033-13 | `specs/adr/ADR-008-bo-cong-approve-nguoi.md` | Đọc file | Tồn tại; có `## Hệ quả`; có `## Ghi lúc implement`; nêu `SPEC-033` |
| AC-033-14 | `specs/adr/ADR-006-three-3d-world.md` | Đọc dòng `- Trạng thái:` | Không chứa `chờ anh Son` |

## 5. Ghi chú kiểm thử
- `node:test`, một file `tests/spec-033/bo-cong-nguoi.test.mjs`. Toàn bộ AC là test tĩnh: đọc file, so chuỗi, chạy `scripts/spec.mjs next` bằng `spawnSync`. Không cần build, không cần `node_modules`.
- AC-033-12 loại trừ `specs/SPEC-032*`, `specs/adr/ADR-007*`, `tests/spec-032/**`, `specs/TRACEABILITY.md`: đó là hồ sơ lịch sử của việc bỏ khóa, phải giữ lại để truy vết.
- Test đỏ trước khi implement: `specs/_template.md` còn `người duyệt` (AC-033-04), `STANDARD.md` còn `Review` (AC-033-05), `scope.mjs` còn `cần người review kỹ` và `CODEOWNERS` (AC-033-03), R8 còn `Chỉ con người` (AC-033-06), PRD còn `Review người` (AC-033-07), SPEC-008 còn `người duyệt` (AC-033-08), SPEC-015/016/018 còn `do người duyệt` (AC-033-09), ADR-008 chưa có mục ghi lúc implement (AC-033-13), ADR-006 còn `chờ anh Son` (AC-033-14).

## 6. Câu hỏi mở
Giả định của agent (chế độ tự chủ):
- [x] **Cổng nội dung đổi từ "người duyệt" sang "kiểm chéo + máy kiểm"** thay vì bỏ luôn yêu cầu kiểm chứng. Lý do: R1–R7 trong `AGENTS.md` vẫn là luật trung thực dữ kiện; bỏ hẳn yêu cầu kiểm chứng là phá luật cứng, không nằm trong yêu cầu "bỏ chờ approve".
- [x] **Chỉ agent đổi `reviewed` khi đủ 4 điều kiện** mục 3.3; không đạt thì giữ `draft`. Không có ngoại lệ cho "anh Son đọc nhanh".
- [x] **Không migrate `owner:` của 32 spec cũ** (vẫn là `anh Son`): đó là dữ kiện lịch sử, không phải cổng chặn. Template mới dùng `owner: agent`.
- [x] **Không sửa `content/**`** trong spec này: 22 hồ sơ đang `draft` là đúng theo điều kiện 3.3 cho tới khi agent kiểm chéo từng hồ sơ.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-08 | Bản đầu: bỏ mọi cổng chờ người duyệt còn lại trên repo | Anh Son: "bỏ hoàn toàn việc phải chờ anh approve"; hoàn thiện ADR-008 (commit 3c8c3cf mới sửa tài liệu) |
