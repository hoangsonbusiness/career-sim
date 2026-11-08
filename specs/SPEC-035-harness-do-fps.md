---
id: SPEC-035
title: Harness đo FPS cảnh 3D trên máy local — bước B0 của ADR-009
version: 2
status: implemented
features: [F3]
owns: [scripts/measure-fps.mjs, scripts/lib/fps-stats.mjs, tests/spec-035/**, specs/research/**]
owner: agent
created: 2026-11-08
approved_hash: 78c9db143f2924a4
approved_by: agent
approved_at: 2026-11-08
---

# SPEC-035 — Harness đo FPS cảnh 3D (B0)

> Viết theo specs/STANDARD.md. Mục 2–4 là phần QUY PHẠM (được hash khi duyệt). Sửa mục 2–4 sau khi duyệt → phải duyệt lại.
> Bước **B0** của lộ trình trong `specs/adr/ADR-009-pipeline-blender-thay-sprite-2d.md`.

## 1. Bối cảnh & lý do
ADR-009 đặt cổng hiệu năng cho đường 3D (≥ 30 FPS ở mức chất lượng `low`, ≤ 100 draw call) nhưng toàn bộ ngưỡng FPS hiện là **ngân sách, không phải số đo**: báo cáo research ngày 2026-11-08 ghi rõ "chưa đo FPS trên thiết bị thật" vì máy làm việc là Linux, không có Android.

Người dùng không có thiết bị Android, nhưng có **Chrome trên Linux** (`/usr/bin/google-chrome`). Ba loại số cần phân biệt:

1. **Draw call, dung lượng**: tất định, không phụ thuộc thiết bị — đã đo bằng test (SPEC-034: trường 332 → 33).
2. **FPS cận trên**: Chrome thật trên máy khỏe — đo được ngay trên Linux.
3. **FPS cận dưới**: render bằng CPU (SwiftShader) + CPU throttle — đo được ngay trên Linux, là **sàn hồi quy**, không phải lời tuyên bố về mobile.

Thiếu một harness thì mọi quyết định asset (B2 trở đi) đều dựa trên cảm tính. Spec này tạo harness đó, không thêm dependency, không cần thiết bị.

## 2. Phạm vi
- Trong phạm vi: module thuần `scripts/lib/fps-stats.mjs` (thống kê khung hình: trung bình, phân vị 5, nhỏ nhất, số khung dài, độ dài phiên); script `scripts/measure-fps.mjs` (dựng/serve bản build tĩnh, mở Chrome headless, bấm "Bắt đầu ngày làm việc", lấy mẫu `requestAnimationFrame`, in bảng, ghi JSON); lệnh `npm run fps`; chế độ `high` và `low`; conformance vectors + test.
- Ngoài phạm vi: chạy trên thiết bị di động thật (Firebase Test Lab, BrowserStack); E2E Playwright đầy đủ cho luồng người dùng (hạng mục E2E trong ROADMAP); tối ưu hiệu năng (SPEC-034 đã xong, B2 là việc của `SPEC-035` kế tiếp); thay đổi `src/**`; đo trên CI (CI không có Chrome và không cần số FPS).

## 3. Thiết kế

### 3.1 Thuật ngữ
- **Khung (frame)**: một lần gọi `requestAnimationFrame`. **Delta**: số ms giữa hai khung liên tiếp.
- **Cận trên**: chế độ `high` — Chrome dùng GPU của máy.
- **Cận dưới**: chế độ `low` — Chrome render bằng CPU (`--use-angle=swiftshader`, `--enable-unsafe-swiftshader`) cộng `Emulation.setCPUThrottlingRate = 6`.
- **Khung dài**: delta lớn hơn 2 lần trung vị delta của phiên.

### 3.2 Hợp đồng API (ST-07)

```js
/** Phân vị nội suy tuyến tính trên mảng đã sắp xếp tăng dần. p ∈ [0,100]. Mảng rỗng → 0. */
export function percentile(values, p): number;

/** Input: mảng delta ms. Bỏ mọi delta <= 0 và NaN. */
export function summarize(deltasMs): {
  count: number;        // số delta hợp lệ
  duration_s: number;   // tổng delta / 1000
  fps_avg: number;      // count / duration_s (0 nếu count = 0)
  fps_p5: number;       // phân vị 5 của 1000/delta (0 nếu count = 0)
  fps_min: number;      // min(1000/delta) (0 nếu count = 0)
  long_frames: number;  // số delta > 2 × trung vị delta
};
```

Thứ tự tính (ST-09): lọc trước, rồi tính tổng, rồi mới chia; **không** làm tròn trung gian; `count = 0` thì mọi trường số bằng 0 (không ném).

`scripts/measure-fps.mjs` nhận tham số dòng lệnh:

| Cờ | Mặc định | Ý nghĩa |
|---|---|---|
| `--tier high\|low` | `high` | chế độ đo (mục 3.1) |
| `--seconds N` | `6` | thời gian lấy mẫu, N ≥ 3 |
| `--no-build` | tắt | dùng `out/` sẵn có, không chạy `npm run build` |
| `--path /...` | `/nghe/giao-vien-thpt/mot-ngay/` | đường dẫn trang màn chơi |

### 3.3 Quy tắc hành vi
- **R-1**: `npm run fps` PHẢI chạy được trên máy Linux không có thiết bị di động, không cần cài thêm package nào ngoài `node_modules` hiện có, và KHÔNG ĐƯỢC thêm dependency mới vào `package.json`. *Lý do: harness không được là lý do để CI phải tải browser.*
- **R-2**: Script PHẢI phục vụ thư mục `out/` bằng server HTTP nội bộ (module `node:http`), dựng bản build bằng `npm run build` trừ khi có `--no-build`. *Lý do: đo trên bản production, không đo trên dev server (dev server thêm HMR và không đại diện).*
- **R-3**: Script PHẢI lái Chrome qua DevTools Protocol bằng `WebSocket` có sẵn của Node, mở ở chế độ `--headless=new`, cổng động (`--remote-debugging-port=0`) và thư mục hồ sơ tạm. KHÔNG ĐƯỢC dùng Puppeteer/Playwright. *Lý do: cùng R-1.*
- **R-4**: Ở chế độ `low`, script PHẢI dùng cờ `--use-angle=swiftshader` và `--enable-unsafe-swiftshader`, và PHẢI gọi `Emulation.setCPUThrottlingRate` với giá trị `6`. *Lý do: hai cờ này là điều kiện để WebGL chạy được khi không có GPU; thiếu cờ thứ hai Chrome từ chối tạo context.*
- **R-5**: Phép đo PHẢI bấm nút có nhãn chứa `Bắt đầu ngày làm việc`, chờ tới khi trong DOM có `canvas`, rồi mới bắt đầu lấy mẫu `requestAnimationFrame` trong `--seconds` giây; mẫu đầu tiên (khung khởi động) PHẢI bị bỏ. *Lý do: FPS của khung đầu phản ánh compile shader, không phải cảnh đang chạy.*
- **R-6**: Kết quả PHẢI gồm: `tier`, `seconds`, `viewport`, `path`, `commit` (git short hash), `date` (ISO), `ms_click_to_canvas`, và object `stats` từ `summarize`. Script PHẢI in một dòng `fps_avg=… fps_p5=… fps_min=… long_frames=…` để dễ chép vào báo cáo.
- **R-7**: Script PHẢI ghi JSON vào `specs/research/b0-fps/<YYYY-MM-DD>-<tier>-<angle>.json` (`angle` là backend thật dùng cho lần đo), ghi cả trường `gl_renderer` để biết lần đo chạy trên GPU hay SwiftShader và KHÔNG ĐƯỢC ghi file khi thất bại. Khi không mở được Chrome, không thấy nút bắt đầu, hoặc hết thời gian chờ canvas: exit 1 kèm một dòng lỗi nói rõ bước nào hỏng. *Lý do: số đo giả còn tệ hơn không có số.*
- **R-8**: `summarize` và `percentile` KHÔNG ĐƯỢC đọc giờ hệ thống, không ngẫu nhiên, không I/O (ST-10). Mọi ngưỡng là tham số đầu vào. *Lý do: test phải tất định.*
- **R-9**: Script KHÔNG ĐƯỢC chạy trong `npm run check` và KHÔNG ĐƯỢC được gọi từ test tự động. *Lý do: CI không có Chrome; thêm vào check sẽ làm đỏ CI.*

### 3.4 Conformance vectors (ST-12)
`tests/spec-035/vectors.json`:
- `percentile`: mảng có thứ tự cho trước, các `p` = 0, 5, 50, 95, 100, gồm cả trường hợp 1 phần tử và mảng rỗng.
- `summarize`: 4 bộ delta: đều 16.67 ms (60 FPS), có 1 khung dài, dao động mạnh, và rỗng/lẫn delta âm.

### 3.5 Lỗi (ST-08)
| Mã | Điều kiện | Trạng thái |
|---|---|---|
| `E_NO_CHROME` | Không tìm thấy `google-chrome`/`chromium` trong PATH và không có `--chrome` | exit 1, không ghi file |
| `E_NO_START` | Sau 20 s không bấm được nút "Bắt đầu ngày làm việc" | exit 1, không ghi file |
| `E_NO_CANVAS` | Sau 20 s không có `canvas` trong DOM | exit 1, không ghi file |
| `E_BUILD` | `npm run build` exit khác 0 (khi không có `--no-build`) | exit 1, không ghi file |

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-035-01 | `tests/spec-035/vectors.json` mục `percentile` | Gọi `percentile` từng vector | Bằng `expect` với sai số < 1e-9 |
| AC-035-02 | `tests/spec-035/vectors.json` mục `summarize` | Gọi `summarize` từng vector | `count`, `duration_s`, `fps_avg`, `fps_p5`, `fps_min`, `long_frames` khớp, sai số < 1e-9 |
| AC-035-03 | Mảng rỗng và mảng chỉ có delta âm | `summarize` | `count = 0` và cả 5 trường số còn lại `= 0`; không ném |
| AC-035-04 | Mã nguồn `scripts/measure-fps.mjs` | Đọc mã | Có `--use-angle=swiftshader`, `--enable-unsafe-swiftshader`, `Emulation.setCPUThrottlingRate`, `--remote-debugging-port=0`, `requestAnimationFrame`; không có `import` nào ngoài tiền tố `node:` và 2 file nội bộ |
| AC-035-05 | `package.json` | Đọc `scripts` | Có `"fps": "node scripts/measure-fps.mjs"`; chuỗi `check` KHÔNG chứa `fps` |
| AC-035-06 | Mã nguồn `scripts/measure-fps.mjs` | Tìm chuỗi | Có `E_NO_CHROME`, `E_NO_START`, `E_NO_CANVAS`, `E_BUILD`; có `ms_click_to_canvas`; có `specs/research/b0-fps`; tên file kết quả chứa `${angle}` và có trường `gl_renderer` |
| AC-035-07 | Script chạy với `--tier low --seconds 3 --help` | In trợ giúp | Exit 0, in ra đường dẫn trang mặc định `/nghe/giao-vien-thpt/mot-ngay/` |

## 5. Ghi chú kiểm thử
- `node:test`, một file `tests/spec-035/fps-stats.test.mjs`. AC-035-01..03 là unit test hàm thuần; AC-035-04..07 là test tĩnh trên mã nguồn + `package.json`; AC-035-07 chạy `node scripts/measure-fps.mjs --help` bằng `spawnSync` (không mở Chrome).
- Không chạy Chrome trong test. Lần đo thật làm thủ công trên máy Linux, kết quả ghi vào `specs/research/b0-fps/`.
- Test đỏ trước khi implement: `scripts/lib/fps-stats.mjs` và `scripts/measure-fps.mjs` chưa tồn tại nên AC-035-01..07 đỏ.

## 6. Câu hỏi mở
Giả định của agent (chế độ tự chủ):
- [x] **Không dùng Playwright/Puppeteer**: thêm dependency và (với Playwright) tải browser; `WebSocket` của Node 22+ đủ để nói CDP. Hạng mục E2E Playwright vẫn để riêng cho luồng người dùng.
- [x] **Đo trên bản build tĩnh (`out/`)** chứ không đo dev server: số của dev server không đại diện.
- [x] **Không thêm `window.__world3d` vào bản production** chỉ để đọc `renderer.info`: draw call đã được khoá bằng test SPEC-034; FPS đo được chỉ bằng `requestAnimationFrame`.
- [x] **Không chạy trong CI**: CI không có Chrome; harness là công cụ đo tay, kết quả commit dưới dạng JSON + báo cáo.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-08 | Bản đầu: harness đo FPS hai mức (high/low) trên máy Linux, không thêm dependency | ADR-009 bước B0: ngưỡng FPS hiện là ngân sách, chưa có số đo nào |
| 2 | 2026-11-08 | R-7: tên file kết quả thêm `<angle>`; bắt buộc ghi `gl_renderer`; thêm cờ `--angle` | Lần chạy đầu ở tier `high` vẫn rơi về SwiftShader (headless Chrome mặc định không lấy GPU), nên chỉ dựa vào `tier` là ghi sai nguồn số liệu (D6) |
