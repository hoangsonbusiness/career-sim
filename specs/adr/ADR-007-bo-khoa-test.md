# ADR-007 — Bỏ lớp khóa test khỏi quy trình SDD

- Ngày: 2026-11-08
- Trạng thái: đã chốt (anh Son yêu cầu "bỏ luôn cơ chế specs/lock", agent tự duyệt theo chế độ tự chủ)
- Liên quan: SPEC-032 (mới), SPEC-014 (v4 bỏ AC-014-11), BUG-001, D9–D11 trong `AGENTS.md`/`CLAUDE.md`.

## Bối cảnh
SPEC-014 thêm lớp **khóa test**: `npm run complete` ghi SHA-256 của từng file trong `tests/spec-NNN/` vào `specs/locks/SPEC-NNN.lock.json`; sửa hoặc xóa file đã khóa làm `npm run check` FAIL, kể cả khi test vẫn xanh. Mục đích: chặn "sửa test cho xanh" — hành vi phá TDD mà cổng `approved_hash` không bắt được, vì hash chỉ bảo vệ **văn bản** spec.

Trên thực tế lớp này gây ba vấn đề:

1. **Báo sai vì môi trường**: 31/31 file lock trong repo do `complete` chạy trên Windows sinh ra, khóa bản ghi dùng `\`. Trên Linux/macOS `verifyLock` ghép đường dẫn hỏng → mọi file bị báo "đã bị XÓA". `node scripts/trace.mjs --check` exit 1 với 40 vi phạm giả, dù SHA-256 của file thật khớp giá trị trong lock. Cổng chặn hợp lệ bị nhiễu bởi lỗi không liên quan tới hành vi.
2. **Không chặn được kẻ phá thật**: agent có quyền ghi mọi file thì ghi lại được `specs/locks/` và cả `scripts/lib/lock.mjs`. Lớp chặn thật nằm ở review của người và ở CI.
3. **Thuế vận hành**: mỗi lần sửa một chữ trong test cũ phải mở khóa, ghi lý do, `complete` lại. Trong khi repo đã chuyển sang chế độ tự chủ, agent tự mở khóa — nghĩa là lớp này chỉ còn tạo thủ tục, không còn tạo ràng buộc.

## Các phương án
1. **Giữ lock, sửa lỗi dấu `\`** (chuẩn hóa separator khi đọc/ghi). Rẻ nhất, nhưng vẫn còn vấn đề 2 và 3: một lớp không chặn được ai mà vẫn thu thuế mỗi lần sửa test.
2. **Đổi sang kiểm "test có bị sửa trong commit này không"** dựa trên `git diff` thay vì hash trong file. Bớt lỗi môi trường, nhưng vẫn đòi hỏi một bản ghi trạng thái và vẫn không chặn được người có quyền ghi.
3. **Bỏ hẳn lớp khóa** (chọn). Test thuộc về spec; hành vi được bảo vệ bởi `approved_hash` (văn bản) + `owns`/`scope` (phạm vi) + review diff `tests/`.

## Lựa chọn
Phương án 3:
- Xóa `scripts/lib/lock.mjs` và toàn bộ `specs/locks/`. `approve`, `complete`, `next`, `trace`, `scope` không còn đọc hay ghi bản ghi khóa. `complete` chỉ kiểm: status `approved`, hash khớp, mọi AC có test, `npm test` xanh.
- SPEC-014 bỏ AC-014-11 (AC định nghĩa đúng cơ chế bị bỏ) và lên v4; `tests/spec-014/story.test.mjs` bỏ phần `verifyLock`. `tests/tooling/bug-001.test.mjs` bỏ khẳng định tạo file lock, giữ khẳng định `complete` chạy được và ra `implemented`.
- Không thay bằng cơ chế khác (mutation testing, snapshot). Mở lại khi có bằng chứng test bị sửa ẩu.

## Hệ quả
- **Mất**: không còn phát hiện tự động việc sửa/xóa test cũ. Một commit sửa test cho xanh sẽ đi qua `npm run check` mà không bị chặn. `npm run scope` chỉ **cảnh báo** khi chạm file thuộc `owns` của spec khác.
- **Bù lại**: (a) review đọc diff `tests/`, `specs/`, `scripts/` trước — ghi trong `specs/README.md`; (b) `.gitlab-ci.yml` vẫn chạy `check` + `scope` trên server; (c) quy ước commit `Refs: AC-NNN-MM` để thấy ngay commit nào đổi hành vi kèm đổi test; (d) D4/D6 trong `AGENTS.md` buộc ghi lý do vào "Lịch sử thay đổi" của spec khi sửa test.
- **Được**: `npm run check` không còn đỏ vì lý do môi trường (Windows/Linux); bớt một thư mục trạng thái phải commit; `complete` không còn là lệnh ghi file ngoài frontmatter spec.
- **Rủi ro còn lại**: nếu sau này thấy test bị sửa ẩu trong lịch sử, mở lại phương án 2 (so `git diff`) chứ không quay lại hash trong file — lý do: tránh đúng lỗi dấu `\` đã gây 40 vi phạm giả.
