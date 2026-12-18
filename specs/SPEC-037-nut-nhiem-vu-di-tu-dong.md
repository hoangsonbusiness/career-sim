---
id: SPEC-037
title: Bấm nhiệm vụ để đi tới sự kiện trong cả 2D và 3D
version: 2
status: implemented
features: [F3]
owns: [src/game/grid.ts, src/game/scene.ts, src/game/GamePlayer.tsx, src/game3d/scene3d.ts, tests/spec-037/**]
owner: agent
created: 2026-11-08
approved_hash: b3482ce40c7ae50a
approved_by: agent
approved_at: 2026-12-18
---

# SPEC-037 — Bấm dòng nhiệm vụ để tự đi tới chỗ sự kiện

> Viết theo specs/STANDARD.md. Mục 2–4 là phần QUY PHẠM (được hash khi duyệt). Sửa mục 2–4 sau khi duyệt → phải duyệt lại.
> Bug gốc: `specs/bugs/BUG-007-bam-nhiem-vu-khong-di.md`.

## 1. Bối cảnh & lý do
Người chơi thấy dòng nhiệm vụ `▶ Ngồi vào bàn, xem lại giáo án` ở giữa phía trên màn hình và bấm vào đó, mong nhân vật tự đi tới chỗ làm việc. Hiện tại không có gì xảy ra (BUG-007): dòng đó là `div` chỉ để đọc, còn logic "đi tới chỗ đứng cạnh điểm việc" chỉ chạy khi bấm trúng đúng ô của điểm việc — gần như không thể, vì ô đó bị đồ đạc che và nằm khuất.

Đo bằng Chrome (dev server, đọc `window.__world3d`): sự kiện chuột tới canvas đủ (`pointerdown`/`pointerup`/`onTap` = 1) nhưng `route.length` vẫn 0. Tức lỗi ở logic, không ở tầng sự kiện, và **không phải riêng Firefox**.

## 2. Phạm vi
- Trong phạm vi: hàm thuần `routeToTarget` trong `src/game/grid.ts`; thêm `walkTo` vào `GameHandle`; dùng chung helper trong `onTap` của cả hai cảnh (`src/game/scene.ts` 2D Phaser, `src/game3d/scene3d.ts` 3D); dòng nhiệm vụ ở `src/game/GamePlayer.tsx` thành `<button>` gọi `walkTo`.
- Ngoài phạm vi: đổi cách chọn đường (BFS giữ nguyên); phản hồi khi bấm vào vùng không có sàn (giữ im lặng như hiện tại); camera (`focusOn` giữ nguyên); bản đồ, nội dung nghề; 2D/3D vẫn giữ hai lớp render riêng.

## 3. Thiết kế

### 3.1 Thuật ngữ

Từ v2, các quy định về ô, BFS, hướng đứng và hợp đồng grid.ts bên dưới chỉ áp dụng cho Phaser. Cả hai đường hiển thị dùng chung GameHandle.

- **Điểm việc (target)**: ô của sự kiện, do `setTarget` đặt; có mũi tên nhấp nháy.
- **Chỗ đứng (stand spot)**: ô đi được, kề target; đứng đó và quay mặt vào target thì mở được việc.

### 3.2 Hợp đồng API (ST-07)

```ts
/** Chỗ đứng đầu tiên (theo thứ tự up, right, down, left) có đường đi từ `pos`. */
export function routeToTarget(
  g: Grid,
  from: Pos,
  target: Pos,
  blocked: Pos[],
): { route: Pos[]; face: Dir } | null;
```

- `route` là kết quả của `findPath` (không gồm `from`, gồm chỗ đứng).
- `face` là hướng quay mặt vào target (`OPPOSITE` của hướng từ chỗ đứng tới target), đúng như `standSpots` trả.
- Không có chỗ đứng nào đi được → `null`.
- `from` đã ở chỗ đứng → `{ route: [], face }` (đứng yên, chỉ quay mặt).

`GameHandle` thêm:

```ts
/** Đi tới chỗ đứng cạnh `target` rồi tự mở việc; null hoặc không có đường thì không đổi gì. */
walkTo: (target: Pos | null) => void;
```

### 3.3 Quy tắc hành vi
- **R-1**: `routeToTarget` PHẢI thử các chỗ đứng theo đúng thứ tự `up, right, down, left` (thứ tự của `standSpots`) và trả chỗ đứng **đầu tiên** có đường. *Lý do: hai cảnh phải chọn cùng một chỗ đứng cho cùng một đầu vào.*
- **R-2**: `routeToTarget` PHẢI trả `null` khi không có chỗ đứng nào đi được, và KHÔNG ĐƯỢC ném lỗi. *Lý do: người chơi bấm vào chỗ bí vẫn phải chơi tiếp được.*
- **R-3**: `walkTo(target)` PHẢI dùng `routeToTarget`; khi `target` là `null`, hoặc helper trả `null`, hoặc `walkEnabled` đang tắt, PHẢI không đổi `route`, `pos`, `autoInteract`. *Lý do: không được để cú bấm lạ làm nhân vật đi lung tung.*
- **R-4**: `walkTo` PHẢI đặt `autoInteract = { face }` khi helper trả kết quả, để nhân vật tự mở việc khi tới nơi. *Lý do: đây là điều người chơi mong đợi khi bấm dòng nhiệm vụ.*
- **R-5**: `onTap` của cả hai cảnh PHẢI dùng `routeToTarget` cho nhánh "bấm đúng ô target"; KHÔNG ĐƯỢC còn vòng lặp `standSpots` + `findPath` lặp lại trong mỗi cảnh. *Lý do: một nguồn sự thật, tránh 2D và 3D lệch nhau.*
- **R-6**: Dòng nhiệm vụ ở mode đi lại PHẢI là `<button type="button">` có `onClick` gọi `walkTo` với điểm việc hiện tại, và phần tử bọc ngoài KHÔNG ĐƯỢC có `pointer-events-none`. *Lý do: đây chính là chỗ người chơi bấm.*
- **R-7**: Nút nhiệm vụ PHẢI giữ nội dung chữ hiện tại (`▶ {quest}`), giữ vị trí, và không được chặn thao tác kéo xoay camera ở phần còn lại của màn hình. *Lý do: không đổi giao diện đã chốt ở SPEC-031 R-21/R-22.*
- **R-8**: Hành vi cũ PHẢI giữ nguyên: bấm vào ô đi được thì đi tới đó (không tự tương tác), bấm vào ô target thì đi tới chỗ đứng và tự tương tác. *Lý do: không phá hành vi đang dùng.*

- R-9. Bản 3D PHẢI dùng routeToTarget theo SPEC-031 R-5. showMap nhận thêm mã phân đoạn và giờ. walkTo của nút và thao tác chạm PHẢI dùng at, look của cùng phân đoạn, ngay cả khi trùng tọa độ 2D. Không có đường giữ nguyên trạng thái. Đã đứng tại điểm thì tự mở việc sau khi dừng. Lý do: giữ động tác tới nơi trong không gian mét.

### 3.4 Bảng chuyển trạng thái của `walkTo`

| `walkEnabled` | `target` | `routeToTarget` | Kết quả |
|---|---|---|---|
| `false` | bất kỳ | — | Không đổi gì |
| `true` | `null` | — | Không đổi gì |
| `true` | có | `null` | Không đổi gì |
| `true` | có | `{ route: [], face }` | `face` được áp khi tới bước kế tiếp, không di chuyển |
| `true` | có | `{ route: [...], face }` | Đi theo `route`, `autoInteract = { face }` |

### 3.5 Lỗi (ST-08)
Không thêm mã lỗi. Mọi trường hợp không đi được đều trả `null` và không đổi trạng thái (R-2, R-3).

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-037-01 | Lưới 5×5 trống, `from = (0,0)`, `target = (2,2)`, `blocked = []` | `routeToTarget` | Trả `face = "down"`, `route` kết thúc ở `(2,1)`, mọi bước liền kề nhau |
| AC-037-02 | Target bị vây kín 4 phía bởi ô `solid = 1` | `routeToTarget` | Trả `null`, không ném |
| AC-037-03 | Chip nhiệm vụ trong `GamePlayer.tsx` | Đọc mã | Là `<button` có `onClick` gọi `walkTo`; khối bọc không còn `pointer-events-none` |
| AC-037-04 | `src/game/scene.ts` và `src/game3d/scene3d.ts` | Đọc mã | Cả hai có `walkTo(` và đều gọi `routeToTarget(`; không còn `for (const s of standSpots(` |
| AC-037-05 | `src/game/scene.ts`, `src/game3d/scene3d.ts` | Tìm chuỗi | `walkTo` có kiểm `walkEnabled` trước khi đổi `route` (R-3) |

| AC-037-06 | Hai nhiệm vụ cùng target 2D | Liên kết id phân đoạn | Lấy đúng 2 vị trí theo mét và tự tương tác kể cả đường rỗng |

## 5. Ghi chú kiểm thử
- `node:test`, `tests/spec-037/nhiem-vu.test.mjs`: AC-037-01..02 là unit test hàm thuần (dựng lưới trong test, không cần ba cảnh); AC-037-03..05 là test tĩnh trên mã nguồn.
- Kiểm bằng mắt sau khi sửa: dùng Chrome headless qua CDP bấm vào nút nhiệm vụ rồi đọc `window.__world3d.pos` (bản dev) — phải thấy `pos` đổi về phía target và `autoInteract` khác `null`.
- Test đỏ trước khi implement: `routeToTarget` chưa tồn tại (AC-037-01/02 đỏ); chip nhiệm vụ còn là `div` (AC-037-03 đỏ); hai cảnh chưa có `walkTo` (AC-037-04/05 đỏ).

## 6. Câu hỏi mở
Giả định của agent — giữ hợp đồng tương tác chung khi chuyển sang chuẩn 11A2.

Giả định của agent (chế độ tự chủ):
- [x] **Chỉ dòng nhiệm vụ thành nút**, không biến cả HUD thành nút: các khung khác vẫn `pointer-events-none` để không chặn kéo xoay camera.
- [x] **Không thêm phản hồi khi bấm vào vùng không có sàn** (ví dụ rung hay thông báo): ngoài phạm vi bug này; nếu anh muốn thì làm ở spec khác.
- [x] **`focusOn` giữ nguyên** (chỉ tiến camera khi mở việc), không gộp vào `walkTo`.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-08 | Bản đầu: `routeToTarget` + `walkTo` + nút nhiệm vụ | BUG-007: bấm dòng nhiệm vụ không di chuyển; đo bằng CDP thấy lỗi ở logic, không riêng Firefox |
| 2 | 2026-12-18 | Bổ sung đường theo mét, 2D giữ thứ tự BFS. Chỗ đứng 3D theo từng phân đoạn dù cùng ô. | ADR-013 |
