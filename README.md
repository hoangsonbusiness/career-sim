# Bộ khởi động — Một Ngày Làm Nghề

Phát triển theo **SDD + TDD**, chế độ **tự chủ**: PRD → ROADMAP → Spec (chuẩn `specs/STANDARD.md`) → agent tự duyệt bằng hash → test đỏ → code xanh → `complete`.

## Bắt đầu
1. `npm i && npm run check`: validate ✓, spec lint ✓, test pass, truy vết OK.
2. `git init` và push lên GitLab. Bật protected branch `main` để **chỉ merge qua nhánh** (CI bắt buộc xanh), nhưng **không** bật Code Owner approval và **không** dùng `CODEOWNERS` — agent tự merge, không chờ người duyệt (ADR-008).
3. Copy `CLAUDE.md` → `AGENTS.md` cho Codex.
4. `npm run next` rồi tự xử lý mục **🤖 Chờ AGENT** (agent tự duyệt, tự implement, tự `complete`, tự merge).
   Review của anh Son là **hậu kiểm tuỳ chọn**, không phải cổng chặn.
5. Mở Claude Code tại thư mục này. Hook tự chạy `npm run next` đầu phiên. Prompt gợi ý:
   > Làm các việc trong mục "Chờ AGENT" theo CLAUDE.md, trên nhánh mới, chạy `npm run check` xanh rồi tự merge vào `main` (không chờ approve).

## Gọi agent cho việc mới
| Anh muốn | Nói với Claude Code |
|---|---|
| Tính năng mới | "Yêu cầu mới: …" → agent viết SPEC, tự duyệt, implement, `complete` |
| Làm tiếp theo roadmap | "Làm hạng mục gợi ý tiếp theo" |
| Nghề mới | "Thêm nghề Điều dưỡng" → research theo R1–R8, `npm run check` |
| Báo bug | "Bug: …" → BUG-NNN + test tái hiện trong file mới |

## Lệnh
| Lệnh | Ai | Việc |
|---|---|---|
| `npm run next` | Cả hai (hook tự chạy) | Việc chờ ai + gợi ý tiếp theo |
| `npm run check` | Cả hai, CI | Cổng trước commit |
| `npm run approve SPEC-NNN -- --by "agent"` | Agent | Tự duyệt spec, kể cả khi quy phạm đổi |
| `npm run complete SPEC-NNN` | Agent | Hoàn tất spec khi mọi AC có test và test xanh |
| `npm run scope [base]` | CI | Phát hiện sửa lan sang spec khác |
| `npm run spec:lint` / `trace` | Agent | Lint spec / sinh ma trận truy vết |
