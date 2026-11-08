# ADR-008 — Bỏ cổng "chờ người approve": agent tự merge

- Ngày: 2026-11-08
- Trạng thái: đã chốt (anh Son yêu cầu "bỏ hoàn toàn việc chờ anh approve")
- Liên quan: ADR-007, `CODEOWNERS` (xóa), `.gitlab-ci.yml`, D10 trong `AGENTS.md`/`CLAUDE.md`, `specs/README.md`, `README.md`.

## Bối cảnh
Repo đang ở **chế độ tự chủ**: agent tự viết spec, tự `approve`, tự implement, tự `complete`. Nhưng vẫn còn ba chỗ buộc phải chờ người:

1. `CODEOWNERS` khai báo `/specs/ /tests/ /scripts/ /schema/ AGENTS.md CLAUDE.md .gitlab-ci.yml` thuộc về một tài khoản người duy nhất.
2. Hướng dẫn setup (`README.md`, `specs/README.md`, comment đầu `.gitlab-ci.yml`) khuyến nghị bật *Code Owner approval* trên GitLab.
3. Vì (1)+(2), trên server agent tạo được merge request nhưng **không merge được**: mọi thứ đáng kể trong repo đều nằm dưới `CODEOWNERS`, nên MR nào cũng chờ anh Son bấm approve. Tự chủ chỉ đúng ở máy local.

Kết quả thực tế: agent chạy xong, commit xong, rồi dừng — việc ship vẫn treo ở người. Đây là cổng chặn duy nhất còn lại sau khi ADR-007 bỏ lớp khóa test.

## Các phương án
1. **Giữ `CODEOWNERS`, chỉ tắt Code Owner approval trong Settings GitLab.** Không sửa file, nhưng cấu hình sống ngoài repo: clone mới, fork, hay lần bật lại setting là cổng tự quay về. Tài liệu vẫn dạy người mới bật nó → cấu hình và văn bản lệch nhau.
2. **Thu hẹp `CODEOWNERS`** còn những đường dẫn thật sự nguy hiểm (`.gitlab-ci.yml`, `CODEOWNERS`). Vẫn còn một cổng chờ người, chỉ ít lần hơn; agent vẫn không merge được MR đụng CI.
3. **Bỏ hẳn `CODEOWNERS` + không bật Code Owner approval** (chọn). Agent tự merge khi `npm run check` xanh.

## Lựa chọn
Phương án 3:
- Xóa `CODEOWNERS` khỏi repo.
- `.gitlab-ci.yml`: bỏ yêu cầu Code Owner approval khỏi phần hướng dẫn cấu hình; giữ nguyên job `check` + `scope` (chúng là cổng server-side, không phụ thuộc người).
- `README.md`, `specs/README.md`: bỏ bước "sửa `CODEOWNERS`, bật Code Owner approval"; ghi rõ agent tự merge, review của anh Son là **hậu kiểm tuỳ chọn**.
- `AGENTS.md`/`CLAUDE.md`: thêm luật "**Tự merge**" trong mục CHẾ ĐỘ TỰ CHỦ; sửa D10 — lớp chặn là CI, không phải review.
- Vẫn giữ protected branch `main` (chỉ merge, không push thẳng) và "Pipelines must succeed": agent phải đi qua nhánh + CI xanh, nhưng không phải qua người.

## Hệ quả
- **Được**: agent ship trọn vòng không cần người; không còn MR treo chờ approve; tài liệu khớp với cách repo thật sự vận hành.
- **Mất**: không còn ai đọc diff `tests/` trước khi code vào `main`. Sau ADR-007, đó là lớp chặn duy nhất chống "sửa test cho xanh"; nay lớp đó chỉ còn là hậu kiểm tự nguyện.
- **Rủi ro còn lại**: một commit sửa/xóa test cũ để né bug có thể vào `main` mà không bị chặn tự động. Bù lại: (a) `npm run check` vẫn bắt spec/AC/test khớp nhau và trace phải sạch; (b) `npm run scope` cảnh báo khi chạm `owns` của spec khác; (c) commit message buộc có `Refs: AC-NNN-MM`; (d) lịch sử Git vẫn truy được ai đổi test nào.
- **Điều kiện để giữ quyết định này**: nếu sau này thấy test bị sửa ẩu trong lịch sử, mở lại phương án 2 (thu hẹp `CODEOWNERS` về `.gitlab-ci.yml`) trước khi nghĩ tới việc khôi phục review toàn bộ.
- **Việc ngoài repo**: nếu GitLab/GitHub của repo còn bật *Settings → Merge requests → Approvals required* (hoặc branch protection đòi review), phải tắt ở đó thì agent mới merge được; xóa `CODEOWNERS` không tự tắt các setting đó.

## Ghi lúc implement (2026-11-08, SPEC-033)
Bản đầu (commit 3c8c3cf) mới sửa tài liệu, chưa đủ: còn 5 cổng chờ người nằm ngoài `CODEOWNERS` — `specs/_template.md` khai `owner: <người duyệt>`, `specs/STANDARD.md` đánh 7 quy tắc bằng nhãn `Review`, `scripts/scope.mjs` cảnh báo "cần người review kỹ", R8 bước 7 của `AGENTS.md`/`CLAUDE.md` cấm agent đổi `meta.status` sang `reviewed`, và `PRD.md` mục 8 bước 3 là "Review người". SPEC-033 thi hành ADR này cho toàn repo:
- Bỏ `Review` → `Agent tự kiểm` trong `STANDARD.md`; template dùng `owner: agent`; `scope.mjs` bỏ `CODEOWNERS` khỏi `INFRA` và đổi câu cảnh báo sang "cần hậu kiểm kỹ".
- Cổng nội dung đổi từ "chờ người duyệt" sang **4 điều kiện kiểm chéo** (SPEC-033 mục 3.3): `validate` xanh, `check:pack` xanh, mọi `fact` có nguồn, đã kiểm chéo + ghi `meta.reviewed_by`. Yêu cầu trung thực dữ kiện R1–R7 giữ nguyên.
- Thêm luật **D14** ("không có cổng chờ người duyệt") vào `AGENTS.md`/`CLAUDE.md` để lần sau không dựng lại.
- Hook `.claude/settings.json` và `.codex/hooks.json` chỉ chạy `npm run next`; test của SPEC-033 chặn việc thêm `approve`/`CODEOWNERS` vào hook.
