---
id: BUG-007
spec: SPEC-037
ac: "MỚI: AC-037-01..05 (SPEC-037) — trước bug này chưa có AC nào nói về việc bấm dòng nhiệm vụ"
status: fixed
reported: 2026-11-08
---

# BUG-007 — Bấm vào dòng nhiệm vụ không đưa nhân vật tới chỗ sự kiện

## Tái hiện
1. Mở `/nghe/giao-vien-thpt/mot-ngay/`, bấm "Bắt đầu ngày làm việc".
2. Ở mode đi lại, bấm vào dòng nhiệm vụ ở giữa phía trên: `▶ Ngồi vào bàn, xem lại giáo án`.
3. Nhân vật không di chuyển. Bấm `E`/`Space` cũng không tự đi.

Đo bằng Chrome qua DevTools Protocol (bản dev nên `window.__world3d` đọc được):

| Bước | `walkEnabled` | `route.length` | `pos` |
|---|---|---|---|
| Trước khi bấm | `true` | 0 | `{x:6, y:5}` |
| Bấm vào dòng nhiệm vụ | `true` | **0** | `{x:6, y:5}` |
| Bấm xuống sàn (85 % chiều cao canvas) | `true` | 0 | `{x:6, y:5}` |

Bộ đếm gắn trên canvas xác nhận sự kiện **có** tới nơi: `pointerdown: 1`, `pointerup: 1`, `onTap: 1` → lỗi nằm **bên trong** `onTap`, không phải ở tầng sự kiện. Vì vậy bug **không phải riêng Firefox**: Chrome cũng vậy.

## Mong đợi / Thực tế
- Mong đợi: bấm dòng nhiệm vụ → nhân vật tự đi tới chỗ đứng cạnh điểm việc và mở việc đó (giống R-14 của bản 2D: "chạm vào điểm việc → đi tới chỗ đứng đầu tiên có đường, quay mặt, tự tương tác").
- Thực tế: dòng nhiệm vụ là một `div` chỉ để đọc, có `pointer-events-none`. Cú bấm rơi xuống canvas ở **vùng trời/phía xa** phía trên, tia không cắt mặt sàn trong lưới → `pickTile` trả `null` → `onTap` thoát ngay, không có phản hồi nào.

## Nguyên nhân
1. Không có API "đi tới điểm việc" trong `GameHandle`; chỉ có `focusOn(target)` (chỉ tiến camera, không đi).
2. Logic "đi tới chỗ đứng cạnh target" nằm **lặp** trong `onTap` của cả hai cảnh (`src/game/scene.ts`, `src/game3d/scene3d.ts`), chỉ chạy khi người chơi bấm **đúng ô của target** — gần như không thể bấm trúng vì target nhỏ và bị đồ đạc che.
3. Dòng nhiệm vụ không phải nút, nên không có đường nào khác để kích hoạt việc đó.

## Cách sửa (SPEC-037)
- Tách logic thành hàm thuần `routeToTarget(map, pos, target, blocked)` trong `src/game/grid.ts`: trả `{ route, face }` của chỗ đứng đầu tiên có đường, hoặc `null`.
- Thêm `walkTo(target)` vào `GameHandle`, dùng chung helper; `onTap` của cả hai cảnh cũng dùng helper đó (hết lặp).
- Dòng nhiệm vụ thành `<button>` gọi `walkTo(ws.target)`.

## Test tái hiện
`tests/spec-037/nhiem-vu.test.mjs`: `routeToTarget` trả/chặn đúng, và test tĩnh chặn việc chip nhiệm vụ quay lại thành `div`.

## Ghi chú
Test đỏ có trước khi sửa: `routeToTarget` chưa tồn tại nên AC-037-01/02 đỏ; chip nhiệm vụ chưa phải `<button>` nên AC-037-03 đỏ.
