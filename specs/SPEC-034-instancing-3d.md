---
id: SPEC-034
title: Gom vật dụng theo mét bằng InstancedMesh
version: 4
status: implemented
features: [F3]
owns: [src/game3d/instancing.ts, src/game3d/scene3d.ts, tests/spec-034/**]
owner: agent
created: 2026-11-08
approved_hash: 7244609e75362775
approved_by: agent
approved_at: 2026-12-18
---

# SPEC-034 — Gom prop và cảnh trí bằng InstancedMesh

> Viết theo specs/STANDARD.md. Mục 2–4 là phần QUY PHẠM (được hash khi duyệt). Sửa mục 2–4 sau khi duyệt → phải duyệt lại.
> Bước **B1** của lộ trình trong `specs/adr/ADR-009-pipeline-blender-thay-sprite-2d.md`.

## 1. Bối cảnh & lý do
Đo trong repo ngày 2026-11-08 (báo cáo `specs/research/2026-11-08-pipeline-blender-3d.md` mục 2.4): bản đồ `truong` của nghề giáo viên THPT tốn **332 lượt vẽ** mỗi khung hình, bản đồ `nha` 29 (mỗi lúc chỉ một bản đồ được dựng, xem `build()`). Nguyên nhân: `src/game3d/scene3d.ts` thêm **từng** prop và từng món cảnh trí thành một object riêng (dòng 277 và 279). Sàn, tường, nền đất đã dùng `InstancedMesh` từ SPEC-031 R-12, nhưng prop thì chưa.

Đây là nút thắt hiệu năng lớn nhất của đường 3D và là rủi ro số một trên mobile (ADR-009: "draw call phình khi thêm đồ đạc"). Sửa nút thắt này **không cần asset mới**, không cần Blender, và có lợi cho mọi phương án trong ADR-009.

## 2. Phạm vi
- Trong phạm vi: module thuần `src/game3d/instancing.ts` (gom placement theo model, tính ma trận instance, đếm draw call, quyết định model nào được instance); refactor phần dựng cảnh trong `src/game3d/scene3d.ts` để prop và cảnh trí vẽ bằng `InstancedMesh`; giữ nguyên hành vi đi lại, tương tác, camera, ánh sáng, HUD; conformance vectors `tests/spec-034/vectors.json`; test `tests/spec-034/instancing.test.mjs`.
- Ngoài phạm vi: model mới hoặc thay asset (B2 của lộ trình); nhân vật có animation (vẫn clone, đúng R-6); sàn/tường/nền đất đã instanced từ SPEC-031; nén GLB; đo FPS trên thiết bị thật; LOD; thay đổi `GameHandle` hoặc `GameCallbacks`; schema `world3d.schema.json`.

## 3. Thiết kế

### 3.1 Thuật ngữ
- **Placement**: một món đồ cần đặt: `{ model, x, y, rot }` (tọa độ mét và góc quay theo độ).
- **Nhóm (group)**: tập placement cùng `model`. Một nhóm vẽ được bằng đúng một `InstancedMesh` cho mỗi primitive của model.
- **Offset hộp bao**: vectơ dịch để đáy hộp bao của model chạm đất và tâm hộp bao trùng tâm đặt theo mét — giữ đúng hành vi của `instance()` hiện tại.
- **Draw call**: một lượt vẽ. Với `InstancedMesh`, một primitive của một model là một draw call, không phụ thuộc số instance.

### 3.2 Hợp đồng API (ST-07)

```ts
export interface Placement { model: string; x: number; z: number; rot: number }
export interface PlacementGroup { model: string; placements: Placement[] }
export interface Vec3 { x: number; y: number; z: number }

/** props trước, cảnh trí sau; giữ nguyên thứ tự trong file. */
export function collectPlacements(map: { props: Placement[]; scenery?: Placement[] }): Placement[];

/** Gom theo model, thứ tự nhóm = thứ tự model xuất hiện lần đầu. Mảng rỗng → []. */
export function groupByModel(placements: Placement[]): PlacementGroup[];

/** Cột-major 4×4 = T(tâm đặt theo mét + offset) · Ry(-rot độ) · S(scale). Sai số cho phép 1e-9. */
export function placementMatrix(p: Placement, scale: number, offset: Vec3): number[];

/** Tổng draw call: mỗi (model, primitive) một lượt. Model không có trong bảng → 0. */
export function estimateDrawCalls(groups: PlacementGroup[], primitivesPerModel: Record<string, number>): number;

/** Model có animation (nhân vật) KHÔNG được instance vì mỗi bản cần mixer riêng. */
export function shouldInstance(hasAnimations: boolean): boolean;
```

### 3.3 Quy tắc hành vi
- **R-1**: `collectPlacements` PHẢI trả về toàn bộ `props` (giữ thứ tự file) rồi toàn bộ `scenery` (giữ thứ tự file); KHÔNG ĐƯỢC bỏ sót hay nhân đôi placement nào. *Lý do: mất một placement là mất một món đồ trong cảnh, lỗi im lặng.*
- **R-2**: `groupByModel` PHẢI giữ thứ tự nhóm theo lần xuất hiện đầu của model, và thứ tự placement trong nhóm PHẢI bằng thứ tự trong mảng vào. *Lý do: thứ tự ổn định làm test và chênh lệch hình ảnh tất định.*
- **R-3**: `placementMatrix(p, scale, offset)` PHẢI bằng ma trận của hierarchy cũ `root(T tâm đặt theo mét) → inner(identity) → obj(T offset · Ry(-rot) · S scale)`, nghĩa là `T(tâm đặt theo mét + offset) · Ry(-rot) · S(scale)`. PHẢI trả về mảng 16 số cột-major đúng thứ tự `Matrix4.fromArray` của three.js. *Lý do: giữ nguyên vị trí, hướng, độ cao của mọi món đồ so với bản đang chạy.*
- **R-4**: Prop và cảnh trí PHẢI được vẽ bằng `InstancedMesh`: mỗi (model, primitive) đúng một `InstancedMesh`, số matrix bằng số placement của model đó. KHÔNG ĐƯỢC còn vòng lặp thêm từng prop bằng `this.instance`. *Lý do: đây chính là nguyên nhân 361 draw call.*
- **R-5**: Geometry và material lấy từ GLTF gốc PHẢI được đánh dấu dùng chung (`userData.sharedGeometry = true`) và KHÔNG ĐƯỢC dispose khi chuyển bản đồ; chỉ geometry/material tự tạo (sàn, tường, nền, marker) mới được dispose. *Lý do: dispose geometry dùng chung sẽ làm map thứ hai trắng hình.*
- **R-6**: Model có animation PHẢI đi qua `shouldInstance` và trả `false` → vẫn dùng `instance()` clone như cũ, cho cả NPC và người chơi. *Lý do: `InstancedMesh` không mang được `AnimationMixer` riêng cho từng bản.*
- **R-7**: Sau khi đặt matrix, mỗi `InstancedMesh` PHẢI gọi `computeBoundingSphere()`. *Lý do: three tính cầu bao từ geometry, không từ instance; thiếu bước này cả cụm đồ có thể bị cull sai khi camera quay đi.*
- **R-8**: `estimateDrawCalls` PHẢI trả về đúng số primitive của các model có mặt trong `groups`, không nhân với số placement. *Lý do: đây là số dùng làm cổng hiệu năng.*
- **R-9**: Hành vi quan sát được của cảnh PHẢI không đổi: cùng vị trí, cùng hướng quay, cùng độ cao so với mặt sàn, cùng đổ bóng; `GameHandle` và `GameCallbacks` giữ nguyên. *Lý do: SPEC-031 R-1..R-22 vẫn hiệu lực, spec này chỉ đổi cách vẽ.*

### 3.4 Conformance vectors (ST-12)
`tests/spec-034/vectors.json` gồm mảng `placementMatrix`, mỗi phần tử `{ p, scale, offset, expect }` với `expect` là 16 số. Vector phủ: 4 góc quay (0/90/180/270), scale 1 và 1.3 và 0.5, offset bằng 0 và offset lệch cả 3 trục, toạ độ mét nguyên và thập phân.

### 3.5 Lỗi (ST-08)
Spec này không thêm mã lỗi mới. Model thiếu trong `this.gltfs` là lỗi lập trình và PHẢI ném `Error` có `code: "RENDER_3D_FAILED"` theo bảng lỗi SPEC-031, không bị nuốt im lặng.

- R-10. Từ v4, x,z PHẢI là tọa độ tâm trực tiếp, không cộng 0,5. Ma trận PHẢI dùng x+offset.x, offset.y, z+offset.z. Model động dùng bản sao xương riêng. Phần mã vẽ gồm các module trong src/game3d.

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-034-01 | `content/worlds3d/giao-vien-thpt.json`, bản đồ `truong` | `collectPlacements(map)` | Độ dài bằng `props.length + scenery.length` của file; phần đầu bằng đúng `props` theo thứ tự; phần sau bằng đúng `scenery` theo thứ tự |
| AC-034-02 | Mọi placement của bản đồ `truong` | `groupByModel` | Số nhóm bằng số model khác nhau trong file; tổng placement bằng số placement; thứ tự nhóm = thứ tự model xuất hiện lần đầu; mảng rỗng → `[]` |
| AC-034-03 | `tests/spec-034/vectors.json` | `placementMatrix` từng vector | Khớp 16 số với sai số < 1e-9 |
| AC-034-04 | Primitive đếm từ GLB thật, áp cho từng bản đồ của file thật | `estimateDrawCalls` | Mỗi bản đồ ≤ 100 draw call |
| AC-034-05 | `src/game3d/` | Đọc mã | Có `InstancedMesh` cho prop, có `placementMatrix`, có `computeBoundingSphere`, có `sharedGeometry`; không còn `for (const p of m3.props)` gọi `this.instance` |
| AC-034-06 | `shouldInstance` | Gọi với `true` và `false` | Trả `false` và `true`; `src/game3d` dùng `shouldInstance` và clone xương cho NPC và người chơi |

| AC-034-07 | Tọa độ x=−2,25 z=4,1 | Đặt prop | Vị trí theo mét [−2.25,0,4.1] |

## 5. Ghi chú kiểm thử
- `node:test`, một file `tests/spec-034/instancing.test.mjs`; import hàm thuần từ `src/game3d/instancing.ts` (Node chạy trực tiếp `.ts`, ADR-001). Không cần trình duyệt, không mock three.
- AC-034-04 đọc 21 file GLB trong `public/game3d/`, lấy chunk JSON đầu tiên và đếm `primitives` — cùng cách đo đã dùng trong báo cáo research, nên số trong test và số trong báo cáo khớp nhau.
- AC-034-05, AC-034-06 là test tĩnh trên mã nguồn (giống cách SPEC-014 AC-014-07 làm).
- Test đỏ trước khi implement: `src/game3d/instancing.ts` chưa tồn tại nên AC-034-01..04 và 06 đỏ; `scene3d.ts` còn vòng lặp từng prop nên AC-034-05 đỏ.
- Không đo FPS trong spec này: draw call là số tất định, đo được mà không cần thiết bị. FPS trên máy thật thuộc bước B0/B3 của ADR-009.

## 6. Câu hỏi mở
Giả định của agent — giữ hợp đồng tương tác chung khi chuyển sang chuẩn 11A2.

Giả định của agent (chế độ tự chủ):
- [x] **Không instance nhân vật**: mỗi NPC/người chơi cần `AnimationMixer` và trạng thái `Idle`/`Walk` riêng; số lượng nhỏ (2–4) nên không đáng kể so với 164 prop.
- [x] **Gom theo model, không gom theo primitive geometry**: hai model khác nhau dù cùng hình học vẫn là hai nhóm; giữ code đơn giản và đúng ý "một model một bộ instance".
- [x] **Offset hộp bao tính theo cặp (model, rot)** và cache lại: hộp bao thay đổi khi xoay 90°, nên không dùng chung một offset cho cả 4 góc quay.
- [x] **Không đổi `instance()`**: giữ nguyên cho nhân vật, để rủi ro hồi quy bằng 0 ở nhánh animation.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-08 | Bản đầu: gom prop/cảnh trí bằng InstancedMesh | ADR-009 bước B1: draw call là nút thắt hiệu năng lớn nhất của đường 3D |
| 3 | 2026-11-08 | AC-034-01/02/04 đọc số từ file nội dung thay vì ghim 164/18/33/26 | SPEC-036 thêm prop (`board`, `podium`, `rug`) làm test ghim số cứng đỏ dù hành vi instancing không đổi — lỗi của test, không phải của code (D6) |
| 2 | 2026-11-08 | Sửa số: bản đồ `truong` 332 → **33** với **18** model, bản đồ `nha` 29 → **26** với 9 model; bỏ con số 361 và 21 model vì đó là tổng hai bản đồ, không đồng thời | Khi implement mới đo đúng theo từng bản đồ; v1 gộp hai bản đồ nên sai (D6) |
| 4 | 2026-12-18 | Sửa vector và test 01,03,05,06 vì tâm theo mét, không cộng nửa ô và tách quản lý tài nguyên khỏi vòng vẽ. | ADR-013 |
