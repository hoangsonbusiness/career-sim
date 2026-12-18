# AGENTS.md — Một Ngày Làm Nghề

Đọc `PRD.md` trước khi làm bất cứ việc gì. File này là **luật làm việc** cho repo.

## Đầu phiên làm việc về 3D (F3)

Sau khi đọc PRD và chạy `npm run next`, mở [ADR-011](specs/adr/ADR-011-chuan-3d-11a2.md) và [mẫu lớp 11A2](specs/research/2026-12-17-lop-11a2/README.md) trước khi đề xuất hoặc sửa cảnh 3D. Anh Son đã duyệt mẫu này ngày 17/12/2026. Giữ tỷ lệ người tự nhiên, camera sau vai, chuyển động liên tục và bối cảnh nghề nghiệp Việt Nam. Không quay lại kiểu chibi, Kenney Mini hay sa bàn nhìn từ trên cao.

Mẫu độc lập chỉ có hành lang và lớp 11A2. Theo [ADR-013](specs/adr/ADR-013-3d-toan-bo-nghe.md), ứng dụng chính đã tích hợp 3D cho 22 nghề. Đọc [SPEC-031](specs/SPEC-031-world-3d.md) và kiểm tra trực tiếp bản xuất tĩnh. Khi sửa camera, thử cửa 11A2, bàn khám ở phần 5 của Bác sĩ đa khoa và phòng phỏng vấn ở phần 4 của Chuyên viên nhân sự. Giữ luồng bảy phân đoạn, thẻ nguồn, hai nhánh lời phê và dự phòng 2D. Nếu thay hành vi, cập nhật spec và viết test theo D1–D6.

## Mục tiêu tối thượng
App hướng nghiệp cho học sinh/sinh viên Việt Nam. **Sai một con số là mất niềm tin của người dùng.** Khi phải chọn giữa "đủ nội dung" và "đúng nội dung", luôn chọn đúng.

## Cấu trúc repo
```
schema/profession.schema.json   # JSON Schema cho một nghề (nguồn chân lý về cấu trúc)
content/professions/*.json      # Mỗi nghề một file; giao-vien-thpt.json là MẪU CHUẨN
scripts/validate.mjs            # Validate schema + luật trích nguồn (SPEC-001)
scripts/trace.mjs               # Ma trận truy vết SPEC → AC → test
specs/                          # SDD: SPEC-NNN-*.md, bugs/, adr/, TRACEABILITY.md (tự sinh)
tests/spec-NNN/                 # Test theo từng spec; tên test bắt đầu bằng mã AC
content/worlds3d/              # Dữ liệu cảnh 3D theo nghề
src/game3d/                     # Three.js và điều khiển 3D
src/game/                       # Màn chơi chung, lưới và đường dự phòng Phaser
```

## Lệnh
- `npm run next`: việc đang chờ ai làm gì. **Chạy đầu mỗi phiên.**
- `npm run check`: **cổng duy nhất trước commit** (validate + spec:lint + test + trace --check).
- `npm run spec:lint`: kiểm tra spec theo `specs/STANDARD.md`.
- `npm run approve SPEC-NNN -- --by "agent"`: agent tự duyệt spec (chế độ tự chủ); người dùng khi muốn ghi đè.
- `npm run complete SPEC-NNN`: agent dùng khi đã xong spec (D9).
- `npm run scope [base]`: kiểm tra phạm vi thay đổi so với nhánh gốc (mặc định `origin/main`).
- Roadmap & thứ tự ưu tiên: `specs/ROADMAP.md`. Khi viết spec mới cho một hạng mục, điền mã SPEC vào cột Spec.
- `npm test`: chạy toàn bộ test (`tests/**/*.test.mjs`; Vitest cho `src/` khi có).
- `npm run trace`: sinh lại `specs/TRACEABILITY.md`.
- `npm run validate`: kiểm tra toàn bộ `content/`. **Không commit nội dung nếu validate còn lỗi.**
- `npm run dev`, `npm run build` (static export).

---

## QUY TẮC RESEARCH & TRÍCH NGUỒN (bắt buộc)

### R1. Không có nguồn thì không có dữ kiện
Mọi item `kind: "fact"` phải có `source_ids` trỏ tới `sources[]`. Không tìm được nguồn thì **không được tự điền theo trí nhớ**. Thay vào đó:
- bỏ dữ kiện đó đi, hoặc
- giữ lại với `confidence: "needs_verification"` + `note` nói rõ cần tìm gì.

Lời khuyên định hướng (ví dụ "nên học tốt Ngữ văn nếu muốn dạy Văn") dùng `kind: "advice"`, không bắt buộc nguồn, nhưng **không được chứa con số hay quy định pháp lý**.

### R2. Thứ tự ưu tiên nguồn (`sources[].type`)
1. `law`: luật, nghị định, thông tư. Ưu tiên cổng chính phủ (`*.gov.vn`, vbpl.vn, chinhphu.vn), sau đó tới thuvienphapluat.vn, luatvietnam.vn. **Bắt buộc có `effective_date`.**
2. `official_stat`: Tổng cục Thống kê, Bộ/Sở, đề án tuyển sinh của trường.
3. `market`: báo cáo lương/tuyển dụng (TopCV, VietnamWorks, ITviec, Navigos…), tổng hợp tin tuyển dụng thật. Ghi năm của báo cáo.
4. `press`: báo chí chính thống (giaoduc.net.vn, vnexpress, tuoitre, thanhnien…).
5. `testimony`: chia sẻ của người trong nghề, có tên/đơn vị, đăng công khai. **Chỉ dùng cho mô tả trải nghiệm, không dùng cho số liệu.**
6. `reference`: O*NET, ESCO… **Chỉ dùng làm khung phân rã nhiệm vụ, không dùng làm số liệu cho Việt Nam.**

Cấm dùng: forum ẩn danh, nội dung do AI sinh, blog SEO không rõ tác giả làm nguồn duy nhất.

### R3. Mức tin cậy (`confidence`)
- `verified`: nguồn `law`/`official_stat` trực tiếp, **hoặc** ≥ 2 nguồn độc lập khớp nhau.
- `single_source`: chỉ có 1 nguồn thứ cấp.
- `needs_verification`: nguồn mâu thuẫn, nguồn cũ, hoặc chưa tìm được nguồn gốc. UI sẽ hiển thị cảnh báo.

### R4. Pháp luật Việt Nam thay đổi nhanh, phải kiểm tra hiệu lực
- Luôn tìm văn bản **mới nhất** và kiểm tra xem văn bản có bị thay thế không (ví dụ: TT 28/2009 → TT 05/2025; TT 20/2018 → TT 30/2026; TT 04/2021 → TT 31/2026; TT 32/2020 → TT 15/2026).
- Khi 2 nguồn mâu thuẫn: ghi cả hai vào `note`, đặt `needs_verification`, không tự chọn một bên.
- Số tiền **tự tính** (hệ số × lương cơ sở) phải ghi công thức trong `note`.

### R5. Không sao chép nguyên văn
Diễn đạt lại bằng lời của mình. Trích dẫn nguyên văn (nếu thật cần) dưới 15 từ. Nguồn là để người đọc kiểm tra, không phải để chép.

### R6. Kịch bản mô phỏng ≠ dữ kiện
`day_simulation.segments[].narrative` là hư cấu minh họa, được phép sáng tác. Nhưng:
- mỗi segment **phải có `basis`** (một fact có nguồn) chứng minh công việc đó có thật trong nghề;
- giờ giấc trong ngày là minh họa → ghi `time_is_illustrative: true`;
- **không** đưa con số/quy định vào narrative nếu con số đó không có trong `basis`.

### R7. Phản ánh cả mặt khó
`downsides[]` là bắt buộc, tối thiểu 3 mục có nguồn. App là công cụ định hướng, không phải quảng cáo nghề.

### R8. Quy trình research một nghề mới
1. Phân rã nhiệm vụ: dùng O*NET/ESCO làm khung → đối chiếu với văn bản Việt Nam.
2. Tìm văn bản pháp lý: trình độ chuẩn, chuẩn nghề nghiệp, chứng chỉ hành nghề, chế độ làm việc, lương (nếu khu vực công).
3. Tìm số liệu thị trường (khu vực tư) → ghi năm.
4. Tìm ≥ 2 chia sẻ người trong nghề cho phần "một ngày".
5. Viết JSON theo **`content/professions/giao-vien-thpt.json`** (mẫu chuẩn).
6. `npm run validate` → sửa đến khi sạch.
7. Đặt `meta.status: "draft"`. Agent tự đổi sang `"reviewed"` khi và chỉ khi đủ 4 điều kiện (SPEC-033 mục 3.3): `npm run validate` xanh, `npm run check:pack` xanh, mọi `fact` có nguồn và không còn `needs_verification` thiếu `note`, và đã **kiểm chéo** bằng cách mở từng URL rồi ghi `meta.reviewed_by = "agent (kiểm chéo URL)"` + `meta.reviewed_at`. Không đạt đủ thì giữ `"draft"` — không có cổng chờ người duyệt (ADR-008).

### R9. Ngôn ngữ
Nội dung tiếng Việt, có dấu, giọng thân thiện với học sinh. Dùng "bạn". Tránh thuật ngữ hành chính khi không cần; nếu buộc phải dùng (ví dụ "chức danh nghề nghiệp") thì giải thích ngắn.

---

## CHẾ ĐỘ TỰ CHỦ (mặc định)

Mục tiêu là ship nhanh. Agent **tự quyết và tự duyệt**, không chờ người.

- Tự chạy `npm run approve SPEC-NNN -- --by "agent"` sau khi `npm run spec:lint` sạch. Câu hỏi mở: tự trả lời, ghi rõ dưới nhãn **"Giả định của agent"** trong mục 6 của spec.
- Tự `npm run complete`, tự `approve` lại khi quy phạm đổi; khi phải sửa một test cũ vì test đó sai thật thì ghi lý do trong "Lịch sử thay đổi" của spec và BUG/ADR liên quan.
- Tự chọn hạng mục kế tiếp từ `npm run next` / `specs/ROADMAP.md`, tự tạo spec mới khi cần.
- **Tự merge**: push nhánh rồi merge vào `main` khi `npm run check` xanh — không mở MR chờ người approve, không dùng `CODEOWNERS`, không bật Code Owner approval (ADR-008).
- Vẫn giữ nguyên các cổng cứng: `npm run check` xanh trước commit, không sửa tay `status`/`approved_*`, không commit khi `validate` lỗi, R1–R8 bắt buộc.

### Chỉ hỏi anh Son khi (ngoại lệ, không phải cổng duyệt hàng ngày)

Mặc định là tự quyết. Chỉ dừng lại hỏi trong 4 trường hợp dưới; đó là ngoại lệ vì hành động khó undo hoặc phá luật cứng, **không** phải bước xin duyệt cho công việc bình thường.

1. **Ý tưởng mơ hồ**: nhiều hướng đi khác nhau rõ rệt (đổi PRD, thêm luồng người dùng mới, đổi mô hình dữ liệu lớn).
2. **Không có nguồn đạt R1–R4** cho dữ kiện pháp lý/số liệu quan trọng mà vẫn muốn đăng.
3. **Hành động không thể undo**: xoá dữ liệu, đổi remote/CI/domain, publish, chi tiền, đổi API key.
4. **Phải phá luật cứng** ở trên.

Hỏi một lần, kèm 2–3 phương án và khuyến nghị. Không hỏi lại điều đã tự quyết.

## QUY TRÌNH PHÁT TRIỂN: SDD + TDD (bắt buộc)

Chi tiết ở `specs/README.md`. Tóm tắt luật cứng:

- **D0. Đầu mỗi phiên: đọc kết quả `npm run next`** (hook SessionStart trong `.codex/hooks.json` và `.claude/settings.json` tự chạy; nếu không thấy thì tự chạy). Toàn bộ mục "Chờ AGENT" là việc của bạn, theo thứ tự in ra. Không chờ ai duyệt.
- **D1. Không spec, không code.** Mọi thay đổi hành vi trong `src/` hoặc `scripts/` phải thuộc một `SPEC-NNN` đã được duyệt (`approved_hash` khớp). Chưa có spec → viết spec từ `specs/_template.md` **theo `specs/STANDARD.md`**, chạy `npm run spec:lint` cho sạch, rồi **tự duyệt**: `npm run approve SPEC-NNN -- --by "agent"`. Được chạy `approve`, nhưng **không sửa tay** các trường `status`, `approved_hash`, `approved_by`, `approved_at`.
- **D1b. Phân loại yêu cầu mới trước khi làm**: tính năng mới → SPEC mới; đổi hành vi đã có → sửa spec cũ (tăng `version`, ghi lịch sử, agent tự duyệt lại); bug → `BUG-NNN`; nội dung nghề → chỉ cần `npm run check`; refactor → không cần spec nhưng không được sửa test cũ. Mỗi spec là một **khả năng của hệ thống**, không phải một lần yêu cầu.
- **D1c. Spec phải đủ chặt để agent khác implement ra cùng kết quả**: tuân thủ `specs/STANDARD.md` (ST-01..ST-14). Spec có logic tính toán phải có conformance vectors.
- **D2. Red trước Green.** Với mỗi AC: viết test trước, chạy và **xác nhận test đỏ vì đúng lý do**, rồi mới viết code. Không viết test sau code rồi tuyên bố "đã TDD".
- **D3. Tên test mang mã truy vết**: `test("AC-002-03 mô tả")` hoặc `test("BUG-004 AC-002-03 mô tả")`. Script `trace.mjs` dựa vào quy ước này.
- **D4. Commit theo Conventional Commits + mã truy vết**:
  - `test(SPEC-002): red for AC-002-03`
  - `feat(SPEC-002): clamp stats to [0,100]` + dòng cuối `Refs: AC-002-03`
  - `fix(BUG-004): ...` + `Refs: AC-002-03`
  - `docs(SPEC-002): ...` khi chỉ sửa spec
- **D5. Sửa bug = tái hiện bằng test trước.** Tạo `specs/bugs/BUG-NNN-*.md` → test đỏ tái hiện → sửa → xanh. Nếu không AC nào bao phủ bug, thêm AC vào spec trước (đó là lỗ hổng của spec), ghi vào "Lịch sử thay đổi" của spec.
- **D6. Spec và code không được lệch nhau.** Nếu khi implement thấy spec sai hoặc thiếu: dừng lại, sửa spec (ghi lịch sử), rồi mới sửa code. Không âm thầm làm khác spec.
- **D7. Quyết định kiến trúc** (chọn thư viện, đổi cấu trúc dữ liệu, đánh đổi hiệu năng) ghi thành `specs/adr/ADR-NNN-*.md`: bối cảnh, các phương án, lựa chọn, hệ quả.
- **D8. Cổng kiểm tra**: `npm run check` (= validate + spec:lint + test + trace --check) phải xanh trước mỗi commit. `npm run trace` sinh lại `specs/TRACEABILITY.md`; commit file này cùng code. Check sẽ FAIL nếu phần quy phạm (mục 2–4) của một spec đã duyệt bị sửa — đó là tín hiệu phải cập nhật spec (ghi lịch sử) rồi **tự duyệt lại**; không được tắt/vượt cổng.
- **D9. Hoàn tất spec bằng `npm run complete SPEC-NNN`** (không sửa tay `status`). Lệnh kiểm tra: status `approved`, `approved_hash` khớp, mọi AC đã có test, `npm test` xanh; sau đó chuyển spec sang `implemented`. Lệnh này KHÔNG ghi file nào ngoài frontmatter của spec.
- **D10. Test của spec đã `implemented` không bị đóng băng** (ADR-007). Sửa hoặc xóa một test cũ chỉ được phép khi test đó sai thật: ghi lý do vào "Lịch sử thay đổi" của spec + BUG/ADR, giữ commit message có `Refs: AC-NNN-MM`. Repo không còn bản ghi hash test và cũng không còn cổng review của người (ADR-008), nên **cổng chặn là CI** (`npm run check` + `npm run scope`) cộng kỷ luật commit; khi hậu kiểm thì đọc diff `tests/` trước tiên.
- **D11. Test cho bug nằm trong FILE MỚI** `tests/spec-NNN/bug-NNN.test.*`, không sửa test cũ để né bug.
- **D12. Giữ đúng phạm vi.** Commit cho SPEC/BUG nào thì chỉ chạm file trong `owns` của spec đó. Nếu buộc phải sửa file của spec khác, ghi cả hai mã vào commit message và giải thích trong body. `npm run scope` (CI cũng chạy) sẽ cảnh báo mọi lần sửa lan.
- **D13. Tên test phải là chuỗi cố định** chứa mã AC. Không dựng tên test bằng biến hay template literal, vì công cụ truy vết không đọc được.
- **D14. Không có cổng chờ người duyệt.** Không file `CODEOWNERS`, không bật Code Owner approval, không mục "chờ anh Son" trong `npm run next`, không câu "cần người review" trong `scripts/`, không bắt chờ người cho `meta.status: "reviewed"` (ADR-007, ADR-008, SPEC-033). Việc của anh Son là **hậu kiểm tuỳ chọn**, không phải điều kiện để ship.

## Quy tắc code
- TypeScript strict. Type cho nội dung **sinh từ JSON Schema** (`json-schema-to-typescript`), không viết tay.
- Engine không được biết tên nghề cụ thể. Không `if (profession === 'giao-vien')`.
- Luồng F3 theo SPEC-014. Khi nâng cấp 3D, giữ lời kể và thẻ nguồn. Chỉ thay cơ chế nhiệm vụ khi có yêu cầu và spec tương ứng.
- `localStorage` luôn bọc try/catch.
- Mỗi PR: `npm run validate && npm run build` phải xanh.

## Phân vai với Codex
Agent (Claude Code, Codex): research, nội dung, engine. Agent tự review PR, viết test, **kiểm tra chéo nguồn** (mở URL, đối chiếu dữ kiện). Được tự review code của mình. Nội dung nghề có số liệu/pháp lý: nếu không có agent thứ hai, tự mở URL kiểm chéo và ghi `note` cho chỗ chưa chắc.
