# Báo cáo research — Pipeline Blender → glTF/GLB → three.js thay sprite 2D

- Ngày: 2026-11-08
- Người làm: agent (chế độ tự chủ)
- Trạng thái: **research, chưa chốt hướng**. Không có dòng code nào được sửa trong đợt này.
- ADR kèm theo: `specs/adr/ADR-009-pipeline-blender-thay-sprite-2d.md`
- Mọi con số "đo" ghi rõ lệnh đo; mọi con số "ước lượng" ghi rõ giả định. Nguồn ngoài ở mục 10.

---

## 1. Tóm tắt cho anh Son

1. Repo **đã có** đường 3D chạy được: three.js 0.187.0 + `WebGPURenderer` (tự lùi WebGL2), GLB của Kenney, `GLTFLoader` + `MeshoptDecoder`. Blender hiện **chưa** tham gia pipeline: toàn bộ model lấy từ bộ CC0 có sẵn.
2. Đường 3D mới phủ **1/22 nghề** (`content/worlds3d/giao-vien-thpt.json`); 21 nghề còn lại vẫn là Phaser 2D.
3. **Nút thắt hiệu năng không nằm ở dung lượng**: model đang dùng chỉ **255 KB** (ngân sách SPEC-031 là 12 MB/nghề). Nút thắt là **draw call: 332/lượt vẽ ở bản đồ trường** (bản đồ nhà 29) vì mỗi món đồ là một object riêng. Gom bằng `InstancedMesh` theo model → **33** (trường) và **26** (nhà), không cần đổi asset. *Đã thi hành xong ở SPEC-034.*
4. JS đường 3D: **264 KB gzip** (ngân sách 700 KB). Phaser: 354 KB gzip. Không có vấn đề tải trang.
5. Blender **4.5.15 LTS** có sẵn add-on `glTF 2.0 format` (bản 4.5.51) xuất GLB trực tiếp; kiểm chứng trong mã nguồn Blender (mục 3).
6. Chi phí: sprite 2D hiện tại gần như **0 giờ/nghề** về phần vẽ (4 tilesheet 33 KB dùng chung + bản đồ sinh bằng code/JSON). 3D mà **model riêng bằng Blender** tốn ước lượng **30–90 giờ/nghề**; 3D mà **tái dùng asset CC0 + chỉ dựng file thế giới** tốn **2–4 giờ/nghề** (đúng cách SPEC-031 đang làm).
7. Đề xuất: **không** đổi toàn bộ ngay. Làm pilot 1 nghề, 8–12 model Blender, có cổng đo (FPS, draw call, dung lượng) và **điều kiện dừng** rõ ràng. Chi tiết ở mục 8 và ADR-009.

---

## 2. Hiện trạng trong repo (số đo)

### 2.1 Engine và thư viện (`package.json`)

| Gói | Version | Ghi chú |
|---|---|---|
| `three` | 0.187.0 | bằng tag mới nhất `r187` của three.js (nguồn S15) |
| `phaser` | 4.2.1 | đường 2D, tải lười (ADR-004) |
| `next` | 16.4.4 | static export |
| `typescript` | 7.0.2 | strict |

### 2.2 Dung lượng tải thực tế (đo trên bản build có sẵn trong `out/`)

| Đo | Lệnh | Kết quả | Ngân sách |
|---|---|---|---|
| Chunk three | `gzip -9 -c $(grep -l __THREE__ out/_next/static/chunks/*.js)` | **264 486 B** gzip (985 170 B raw) | ≤ 716 800 B (SPEC-031 R-18) |
| Chunk Phaser | `gzip -9 -c $(grep -l Phaser out/_next/static/chunks/*.js)` | **354 147 B** gzip (1 376 240 B raw) | ≤ 600 KB (ADR-004) |

→ Đường 3D chỉ dùng **37 %** ngân sách JS. Dư địa để thêm KTX2 loader (~15–25 KB gzip ước lượng, chưa đo) là an toàn.

### 2.3 Asset

| Nhóm | Số file | Dung lượng | Ghi chú |
|---|---|---|---|
| GLB 3D (`public/game3d/`) | 36 | **2 859 828 B** (2,73 MiB) | nặng nhất `female-a.glb` 273 448 B |
| Sprite 2D (`public/game/`) | 4 PNG | **~34 KB** (indoor 22 169 B + chars 11 137 B + 2 file ≤ 500 B) | dùng chung cho cả 22 nghề |
| `content/worlds/` (2D) | 22 JSON | 352 KB | lưới 26×14 … 30×16, 4 layer |
| `content/worlds3d/` (3D) | **1 JSON** | 32 KB | 29 model khai báo, 21 model được dùng |

Tileset 2D dùng chung: `base`, `indoor`, `chars`, `site`. **Thêm một nghề 2D = thêm 1 file JSON, không thêm ảnh.**

### 2.4 Draw call — nút thắt thật

`src/game3d/scene3d.ts` (661 dòng) chỉ gom `InstancedMesh` cho **sàn, tường, nền đất**; mỗi prop và mỗi món cảnh trí vẫn là object riêng:

```ts
for (const p of m3.props)   this.mapGroup.add(this.instance(p.model, p, p.rot).root);   // dòng 277
for (const p of m3.scenery ?? []) this.mapGroup.add(this.instance(p.model, p, p.rot).root); // dòng 279
```

Đo bằng cách đếm primitive của từng GLB được dùng trong `content/worlds3d/giao-vien-thpt.json`:

| Bản đồ | Prop | Cảnh trí | Draw call hiện tại | Sau khi gom (`InstancedMesh`) | Model dùng |
|---|---|---|---|---|---|
| `truong` (trường) | 68 | 96 | **332** | **33** | 18 |
| `nha` (nhà) | 10 | 0 | **29** | **26** | 9 |

Mỗi lúc chỉ **một** bản đồ được dựng (`build()` xoá `mapGroup` rồi dựng lại), nên con số theo khung hình là **332**, không phải tổng hai bản đồ. Nếu gom theo model bằng `InstancedMesh` (three.js có sẵn lớp này — S14): trường **33** draw call và nhà **26**. Tức cùng asset, cùng hình ảnh, bản đồ trường giảm **10 lần**. Bản đồ nhà gần như không giảm vì chỉ có 10 món thuộc 9 model — đó là giới hạn của instancing, không phải lỗi.

> **Đính chính (2026-11-08, khi implement SPEC-034):** bản đầu của báo cáo ghi "361 draw call mỗi khung hình" và "47 sau khi gom". Đó là **tổng của hai bản đồ** (và tổng 21 model), không phải số của một khung hình. Số đúng theo từng bản đồ ở bảng trên.

### 2.5 Hiện trạng nén asset

Đọc chunk JSON của GLB:

| File | glTF | mesh | material | ảnh nhúng | animation | extension | Nén |
|---|---|---|---|---|---|---|---|
| `kenney-furniture/desk.glb` | 2 | 2 | 2 | 0 | 0 | `KHR_materials_unlit` | không |
| `kenney-mini/male-a.glb` | 2 | 2 | 1 | 1 | 32 | `KHR_texture_transform` | không |

Code **đã** import `MeshoptDecoder` và gắn vào loader (`scene3d.ts` dòng 7 và 178), tức hạ tầng đọc `EXT_meshopt_compression` có sẵn, nhưng **asset chưa được nén** — vì chúng là file gốc Kenney. Đây là chỗ pipeline Blender + `gltfpack` sẽ tạo ra khác biệt thật.

---

## 3. Blender: cái gì kiểm chứng được

| Sự kiện | Nguồn | Trích |
|---|---|---|
| Bản mới nhất là **5.2.3**, nhánh 4.5 đang ở **4.5.15** | S1 (API tags của kho Blender) | `v5.2.3`, `v4.5.15` |
| **4.5 là nhánh LTS** | S2 (Wikipedia, nguồn thứ cấp) | `branch2 = 4.5 LTS` |
| Blender **có sẵn** add-on xuất glTF 2.0, bản 4.5.51, xuất được `.glb` | S3 (mã nguồn `io_scene_gltf2/__init__.py` tại tag `v4.5.15`) | `'name': 'glTF 2.0 format'`, `"version": (4, 5, 51)`, `'description': 'Import-Export as glTF 2.0'`, `'.glb' if export_format == 'GLB'` |
| Blender là phần mềm tự do, giấy phép **GPL v2** | S4 (file `doc/license/GPL-license.txt` của kho Blender) | `GNU GENERAL PUBLIC LICENSE Version 2, June 1991` |

**Chưa kiểm chứng được** (ghi để anh biết, không đoán bừa):
- `docs.blender.org` và `blender.org` trả **HTTP 403** với mọi yêu cầu từ máy này (chặn bot), nên em **không** trích được trang manual chính thức về tuỳ chọn xuất glTF, cũng **không** trích được FAQ về việc "model do Blender tạo ra có bị GPL không". Kết luận "asset xuất ra không bị GPL lây" là **lập luận kỹ thuật**, không phải trích dẫn: GLB là dữ liệu đầu ra, không liên kết tĩnh với mã GPL. Trước khi ký hợp đồng/đăng báo cáo ra ngoài, nên mở lại 2 trang đó bằng trình duyệt thật.

---

## 4. Pipeline đề xuất: Blender → GLB → three.js

### 4.1 Công cụ và version (ghim)

| Vai trò | Công cụ | Version đề xuất | Vì sao |
|---|---|---|---|
| Dựng model | **Blender** | **4.5.15 LTS** | nhánh LTS (S2), add-on glTF 4.5.51 có sẵn (S3); 5.2.3 dùng khi cần tính năng mới, nhưng đổi version giữa dự án làm lệch kết quả xuất |
| Xuất | add-on `glTF 2.0 format` (bundled) | đi kèm Blender | không cài thêm, xuất `.glb` |
| Nén + tối ưu | **gltfpack** (thuộc meshoptimizer) | bản mới nhất trên Releases/npm | gộp mesh để **giảm draw call**, lượng tử hoá, `-cc` nén meshopt, `-tc` nén texture KTX2 (S7) |
| Kiểm định file | **glTF-Validator** (CLI/npm) | mới nhất | kiểm theo spec glTF 2.0, xuất báo cáo JSON kèm thống kê (S10) |
| Sửa hàng loạt (tuỳ chọn) | **glTF-Transform CLI** | mới nhất | thao tác mức thấp, tất định, không phá dữ liệu (S11) |
| Đọc trong app | `GLTFLoader` + `MeshoptDecoder` + `KTX2Loader` | three 0.187.0 | repo đã dùng 2 cái đầu; `KTX2Loader` có sẵn trong three (S13, S17) |

### 4.2 Quy trình 7 bước cho một model

1. **Dựng trong Blender**: low-poly, tâm ở gốc toạ độ, `+Y` hướng lên, áp dụng transform (`Ctrl+A`), 1 UV map, vật liệu phẳng (không normal map).
2. **Đơn vị**: 1 ô lưới game = **1 m** (khớp `tileToWorld` trong `src/game3d/layout.ts`); model bàn làm việc cao ~0,75 m.
3. **Đặt tên**: `<bộ>_<tên>.glb`, node gốc trùng tên file; hoạt cảnh đặt tên cố định `Idle`, `Walk` (repo đã chuẩn hoá 2 tên này khi chép Kenney).
4. **Xuất**: GLB, không kèm camera/đèn, không kèm animation thừa, `export_apply=True`.
5. **Tối ưu bằng gltfpack**: `gltfpack -i in.glb -o out.glb -cc -tc -kn` (`-kn` giữ tên node để code tham chiếu; `-tc` xuất KTX2, cần `KTX2Loader`).
6. **Kiểm định**: `gltf-validator out.glb` → 0 lỗi; cộng thêm 3 kiểm tra của repo (số primitive, kích thước texture, số byte).
7. **Vào repo**: chỉ commit `.glb` + `License.txt`/`CREDITS`; **không** commit `.blend` (file nhị phân lớn) trừ khi chốt dùng Git LFS. File `.blend` giữ ở kho asset ngoài repo, kèm tên + version Blender trong `CREDITS`.

### 4.3 Vì sao phải có bước 5 (gltfpack) chứ không xuất thẳng từ Blender

- gltfpack **gộp mesh để giảm draw call**, lượng tử hoá hình học, gộp animation (S7) — Blender không làm việc này.
- `-cc` cho nén meshopt, giải mã ~1 GB/s trên desktop, **byte-wise tương thích gzip** nên vẫn nén tiếp được ở server (S5).
- Codec đỉnh: **2–4×** so với dữ liệu đã lượng tử hoá; index ~**1–1,2 byte/tam giác** (tốt nhất 1 byte = nhỏ hơn 6× so với index 16-bit thô) (S6).
- `-tc` xuất KTX2/Basis Universal: **nhỏ hơn trong bộ nhớ GPU** và lấy mẫu nhanh hơn, đúng thứ MDN cảnh báo là "băng thông bộ nhớ texture quý trên mobile" (S8, S16). Lưu ý MDN: **không có định dạng nén nào được mọi hệ hỗ trợ**, nên cần kiểm trên thiết bị thật.

---

## 5. Ràng buộc hiệu năng (ngân sách đề xuất)

Bảng này là **quyết định kỹ thuật của dự án**, không phải trích dẫn. Cột "cơ sở" ghi cái đã đo hoặc nguồn đỡ lưng.

| Hạng mục | Ngân sách đề xuất | Cơ sở |
|---|---|---|
| Draw call / khung hình (đường 3D) | **≤ 100** | trước **332** (trường) / 29 (nhà); sau gom instancing còn **33** / 26 (SPEC-034) → 100 là mức dư cho nhân vật + marker + HUD 3D |
| Model tĩnh (đồ đạc) | ≤ 5 000 tam giác, ≤ **60 KB** GLB sau gltfpack | đo: `desk.glb` 15 KB / 2 mesh; furniture hiện ≤ 15 KB |
| Nhân vật | ≤ 15 000 tam giác, ≤ **8 clip** animation, ≤ **250 KB** | đo: `male-a.glb` 247 KB cho **32 clip** — quá nhiều cho nhu cầu `Idle`/`Walk` |
| Texture | ≤ **512×512**, 1 atlas mỗi bộ, KTX2 (`-tc`), không normal map | S8, S16; bộ Kenney hiện dùng 1 `colormap.png` chung |
| Tổng GLB tải lần đầu mỗi nghề | ≤ **1,5 MB** | đo: nghề giáo viên đang dùng 255 KB model; SPEC-031 cho phép tới 12 MB nên 1,5 MB là tự siết |
| Tổng GLB mỗi file | ≤ 2 MB (SPEC-031 R-4) | đang là luật cứng, giữ nguyên |
| JS tải lười đường 3D | ≤ 700 KB gzip (SPEC-031 R-18) | đo 264 KB |
| FPS trên thiết bị yếu | **≥ 30 FPS** ở mức `low` | đo được trên GPU desktop 57,0 FPS; sàn SwiftShader 5,6 / 3,7 FPS (mục 11). Số mobile: chưa có |
| Thiết bị không WebGL2 | lùi Phaser 2D (R-16) | `chooseRenderer` đã có |
| Thiết bị có WebGL2 nhưng không WebGPU | three tự lùi **WebGLBackend** | S12 (`forceWebGL`, fallback backend trong mã nguồn) |

**Cách đo, không phỏng đoán:** `renderer.info.render.calls` cho draw call, `renderer.info.memory` cho texture/geometry, và DevTools Performance cho FPS. Đề xuất thêm `npm run check:3d` (SPEC sau) để chặn hồi quy ngân sách bằng test, giống cách `validate:world3d` đang chặn dung lượng.

---

## 6. Chi phí và thời gian: Blender 3D so với sprite 2D hiện tại

### 6.1 Cái đang có (dòng ảnh/model là số đo; dòng chi phí là ước lượng, xem 6.2)

| | Sprite 2D (hiện tại) | 3D CC0 (hiện tại, 1 nghề) | 3D model riêng bằng Blender |
|---|---|---|---|
| Ảnh/model dùng chung | 4 tilesheet, ~34 KB | 36 GLB, 2,73 MB | chưa có |
| Nghề đang phủ | 22/22 | 1/22 | 0/22 |
| Chi phí thêm 1 nghề (phần hình) — *ước lượng* | **0** (dùng lại tilesheet) | **2–4 giờ** (dựng `worlds3d` JSON + gán model) | **30–90 giờ** (xem công thức 6.2) |
| Hình ảnh | ô 16×16, nhìn từ trên xuống | low-poly 3D, camera góc thứ ba | low-poly theo phong cách riêng |
| Rủi ro bản quyền | CC0 | CC0 (Kenney, có `License.txt`) | do mình tạo, sạch |

### 6.2 Ước lượng giờ công (có công thức, không phải số đo)

Giả định ghi rõ: model low-poly phẳng, không rig, không normal map; người làm đã quen Blender; chưa tính thời gian học.

```
giờ/nghề = (số model riêng × giờ/model) + (số nhân vật × giờ/nhân vật) + giờ dựng bản đồ
         = (20 × 1–3 h) + (0–2 × 8–16 h) + 2–4 h
         = 22–64 h  (không nhân vật mới)
         = 38–96 h  (có 2 nhân vật mới, có rig + 2 clip)
```

Nếu tái dùng bộ CC0 (Kenney) và chỉ dùng Blender để **chỉnh sửa/bổ sung 8–12 model thiếu** (đúng đề xuất pilot):

```
giờ/nghề = (10 × 1–3 h) + 2–4 h = 12–34 h  → làm 1 lần, dùng lại cho mọi nghề văn phòng
```

### 6.3 Kết luận chi phí

- **2D rẻ hơn**, gần như miễn phí khi thêm nghề, nhưng đó chính là lý do hình ảnh bị đánh giá là "quá đơn giản và xấu" (ADR-006).
- **3D dùng asset CC0** là mức chi phí hợp lý để giữ tốc độ ship: chỉ đắt ở **lần đầu** dựng bộ đồ đạc.
- **3D model riêng toàn bộ 22 nghề** là khoản đầu tư lớn (≈ 480–2 100 giờ nếu làm đủ 22 nghề × 22–96 h) — chỉ nên làm sau khi pilot chứng minh được chất lượng và hiệu năng.

---

## 7. Rủi ro và cách giảm

| Rủi ro | Mức | Cách giảm |
|---|---|---|
| Draw call phình khi thêm đồ đạc | **Đã xử lý ở B1** (đo được: 332 → 33) | gom `InstancedMesh` theo model (SPEC-034) + trần 100 trong test; `gltfpack -cc` gộp mesh khi làm asset mới |
| Nghẽn CPU/GPU trên Android tầm trung, máy nóng, tụt pin | **Cao** | đo trên thiết bị thật trước khi mở rộng; `chooseQuality` hạ `pixelRatio`, tắt bóng ở mức `low`; LOD bằng `gltfpack -si` |
| Không có người dựng 3D | **Cao** | giữ asset CC0 làm mặc định; Blender chỉ để bổ sung; nếu thuê ngoài thì chốt ngân sách theo model |
| Bản quyền asset | Trung bình | chỉ CC0/CC-BY + `License.txt`, đúng R-19 của SPEC-031; model tự dựng ghi `CREDITS` |
| `.blend` phình repo | Trung bình | không commit `.blend`; nếu buộc phải thì Git LFS + quy ước version |
| Lệch kết quả do đổi version Blender | Trung bình | ghim 4.5.15 LTS; ghi version vào `CREDITS`; xuất lại phải chạy `gltf-validator` + test ngân sách |
| Thẩm mỹ low-poly không đạt kỳ vọng | Trung bình | pilot trước, cho anh Son xem 8–12 model rồi mới làm tiếp |
| KTX2 không được hỗ trợ trên máy cũ | Thấp–TB | MDN: không có định dạng nén phổ quát (S16) → giữ nhánh WebP (`-tw`) hoặc PNG làm dự phòng; three có `KTX2Loader` tự dò định dạng |
| Nén meshopt làm hỏng animation/tên node | Thấp | `-kn` giữ tên; `gltf-validator` + test `validate:world3d` chặn |
| Hạ tầng test chưa đo được FPS | **Cao** | hạng mục E2E Playwright trong ROADMAP là điều kiện tiên quyết của B2 |

---

## 8. Lộ trình thay thế từng bước (đề xuất, mỗi bước cần một SPEC)

| Bước | Nội dung | Cổng đo được | Điều kiện dừng |
|---|---|---|---|
| **B0** (0,5 ngày) | Đo FPS thật: Chrome trên Linux cho cận trên; SwiftShader hoặc CPU throttle 6× cho cận dưới; thiết bị Android mượn được thì tốt nhất | ghi số vào `specs/research/` | nếu < 30 FPS ở cận dưới → hạ ngân sách texture/bóng trước khi làm asset mới |
| **B1** ✅ `SPEC-034` | Gom `InstancedMesh` cho prop + cảnh trí; **chưa** đụng Blender | 332 → **33** (trường), 29 → 26 (nhà); test chặn hồi quy ở 100 | đã xong 2026-11-08 |
| **B2** (SPEC mới) | Pilot Blender 4.5.15: dựng **8–12 model** thay/bổ sung Kenney cho nghề giáo viên; gltfpack `-cc -tc`; so sánh trước/sau | mỗi model ≤ 60 KB, ≤ 5 000 tam giác; ≥ 30 FPS mức `low`; tổng GLB ≤ 1,5 MB | nếu > 3 h/model hoặc FPS < 30 → **quay lại asset CC0 + instancing**, dừng pipeline Blender |
| **B3** | 3 nghề văn phòng dùng chung bộ nội thất → kiểm tính tái dùng | 0 model mới cho nghề thứ 2, thứ 3 | — |
| **B4** | Mở cho 22 nghề, mỗi nghề một bộ đồ nghề riêng | ngân sách mục 5 giữ nguyên | — |

**B1** đã xong ở SPEC-034 và có lợi ngay cả khi sau này không dùng Blender: nó sửa nút thắt thật (332 → 33 draw call ở bản đồ trường).

---

## 9. Điều em chưa làm được (nói thẳng)

- Chưa đo FPS trên **mobile** thật: máy này không có Android/iOS. Đã đo trên GPU desktop và hai mức SwiftShader (mục 11): 57,0 / 5,6 / 3,7 FPS. Ngưỡng "≥ 30 FPS mobile" vẫn là ngân sách.
- Chưa thử `gltfpack`/`gltf-validator`/`gltf-transform` chạy thật trên máy này (chưa cài). Chưa có số nén thực tế trên asset của repo — chỉ có con số lý thuyết từ README của chúng (S6, S7).
- Chưa kiểm chứng được giấy phép Blender ↔ asset bằng nguồn chính thức do 403 (mục 3).
- Chưa trích được manual glTF exporter của Blender (403). Các tuỳ chọn xuất ở 4.2 là **kinh nghiệm**, cần đối chiếu manual khi triển khai.

---

## 10. Nguồn (truy cập 2026-11-08)

| Mã | URL | Kiểm được gì ở đó |
|---|---|---|
| S1 | `https://api.github.com/repos/blender/blender/tags` | danh sách tag: `v5.2.3` mới nhất, `v4.5.15` nhánh 4.5 |
| S2 | `https://en.wikipedia.org/wiki/Blender_(software)` (wikitext) | `branch2 = 4.5 LTS` — nhãn LTS (nguồn thứ cấp) |
| S3 | `https://raw.githubusercontent.com/blender/blender/v4.5.15/scripts/addons_core/io_scene_gltf2/__init__.py` | add-on `glTF 2.0 format` v4.5.51, xuất `.glb` |
| S4 | `https://raw.githubusercontent.com/blender/blender/main/doc/license/GPL-license.txt` | Blender dùng GPL v2 |
| S5 | `https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md` | nén meshopt: giải mã ~1 GB/s, tương thích gzip, buffer dự phòng |
| S6 | `https://raw.githubusercontent.com/zeux/meshoptimizer/master/README.md` | vertex codec 2–4×, index 1–1,2 B/tam giác (tốt nhất 6× nhỏ hơn 16-bit) |
| S7 | `https://raw.githubusercontent.com/zeux/meshoptimizer/master/gltf/README.md` | gltfpack: gộp mesh giảm draw call, `-c/-cc`, `-tc` KTX2, `-tw` WebP, three r122+ cần `setMeshoptDecoder` |
| S8 | `https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/2.0/Khronos/KHR_texture_basisu/README.md` | KTX2 + Basis Universal, transcode lúc chạy, giảm bộ nhớ GPU |
| S9 | `https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/2.0/Khronos/KHR_mesh_quantization/README.md` | thuộc tính 8/16-bit, bắt buộc khai trong `extensionsRequired` |
| S10 | `https://raw.githubusercontent.com/KhronosGroup/glTF-Validator/main/README.md` | kiểm theo spec glTF 2.0, báo cáo JSON kèm thống kê |
| S11 | `https://raw.githubusercontent.com/donmccurdy/glTF-Transform/main/README.md` | SDK/CLI glTF 2.0, thao tác mức thấp không mất dữ liệu |
| S12 | `https://raw.githubusercontent.com/mrdoob/three.js/dev/src/renderers/webgpu/WebGPURenderer.js` | `forceWebGL`, tự lùi `WebGLBackend` |
| S13 | `https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/loaders/GLTFLoader.js` | `setMeshoptDecoder`, hỗ trợ `KHR_mesh_quantization`, xử lý `extensionsRequired` |
| S14 | `https://raw.githubusercontent.com/mrdoob/three.js/dev/src/objects/InstancedMesh.js` | three.js có lớp `InstancedMesh` để gom draw call |
| S15 | `https://api.github.com/repos/mrdoob/three.js/tags` | tag mới nhất `r187` (khớp `three@0.187.0` trong repo) |
| S16 | `https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/webgl_api/webgl_best_practices/index.md` | texture nén nhỏ hơn trong bộ nhớ GPU, "texture memory bandwidth, which is precious on mobile"; không có định dạng nén phổ quát |
| S17 | `https://api.github.com/repos/mrdoob/three.js/contents/examples/jsm/loaders/KTX2Loader.js?ref=dev` | three.js có sẵn `KTX2Loader` (37 513 B) |

Số liệu "đo trong repo" tái lập được bằng: `gzip -9 -c` trên chunk trong `out/`, `find public/game3d -name '*.glb' -printf '%s\n' | awk`, và đoạn Python đọc chunk JSON của GLB để đếm `primitives`/`images`/`animations`.

---

## 11. B0 — kết quả đo FPS thật (2026-11-08, SPEC-035)

Harness: `npm run fps` (`scripts/measure-fps.mjs`, SPEC-035). Dựng bản build tĩnh, phục vụ `out/`, lái **Chrome headless** qua DevTools Protocol, bấm "Bắt đầu ngày làm việc", lấy mẫu `requestAnimationFrame` 6 giây, **bỏ khung đầu**. Không thêm dependency nào (`WebSocket` có sẵn của Node).

Máy đo: AMD Radeon Vega 11 (iGPU), Mesa 25.2.8 / `radv`, Linux 6.14, Chrome ở 900×600, DPR 1.

| Lần đo | Backend thật (trường `gl_renderer`) | Đường chơi | fps_avg | fps_p5 | fps_min | khung dài | click→canvas |
|---|---|---|---|---|---|---|---|
| `high-vulkan` | AMD RADV RAVEN (GPU thật) | 3D — giáo viên THPT | **57,0** | 59,9 | 3,8 | 2 | 172 ms |
| `high-vulkan-2d-phong-kham` | AMD RADV RAVEN (GPU thật) | 2D Phaser — bác sĩ | **59,0** | 59,9 | 15,0 | 2 | 380 ms |
| `high-swiftshader` | SwiftShader (CPU), không throttle | 3D — giáo viên THPT | **5,6** | 2,5 | 1,0 | 3 | 192 ms |
| `low-swiftshader` | SwiftShader (CPU) + CPU throttle 6× | 3D — giáo viên THPT | **3,7** | 1,4 | 0,6 | 2 | 979 ms |

Dữ liệu thô: `specs/research/b0-fps/*.json` (mỗi file có `commit`, `date`, `gl_renderer`, `viewport`, `stats`).

### Đọc số này thế nào

1. **Trên GPU thật, đường 3D không phải nút thắt.** 57 FPS với `fps_p5` = 59,9 nghĩa là gần như mọi khung đạt vsync ~60; con số trung bình bị kéo xuống bởi 1–2 khung dài (biên dịch shader, đổi mức chất lượng). Đường 2D Phaser được 59 FPS → **chênh lệch 2D vs 3D chỉ ~2 FPS** trên cùng máy.
2. **SwiftShader không phải "máy điện thoại".** 5,6 FPS và 3,7 FPS là **sàn phần mềm** (CPU phải vẽ cả bóng + bloom ở 900×600). Nó nói rằng: nếu thiết bị không tăng tốc GPU, cảnh hiện tại không chơi được — nhưng **không** cho biết FPS trên mobile GPU, vì mobile GPU yếu hơn iGPU desktop nhưng mạnh hơn SwiftShader rất nhiều.
3. **Vì vậy cổng "≥ 30 FPS trên mobile" của ADR-009 vẫn chưa có số.** B0 đo được cận trên và sàn hồi quy; số mobile cần một máy Android thật trước B4.
4. **Việc giảm draw call 332 → 33 (SPEC-034) không phải để cứu GPU desktop** (máy này không bị nghẽn), mà để: (a) chừa đầu cho model Blender đẹp hơn ở B2 mà vẫn giữ trần 100; (b) giảm rủi ro trên GPU mobile yếu.

### Cách tái lập

```bash
npm run fps -- --tier high --seconds 6                      # GPU thật (tự dò backend)
npm run fps -- --tier high --angle swiftshader --seconds 6  # CPU render, không throttle
npm run fps -- --tier low --seconds 6                       # SwiftShader + CPU throttle 6×
npm run fps -- --path /nghe/bac-si-da-khoa/mot-ngay/ --seconds 6   # so với đường 2D
```

### Đề xuất dùng số này làm cổng

| Cổng | Ngưỡng đề xuất | Vì sao |
|---|---|---|
| GPU (Vega 11) | ≥ 55 FPS, `fps_p5` ≥ 55 | baseline 57,0; tụt dưới mức này là hồi quy thật |
| Sàn SwiftShader | fps_avg ≥ 4,5 và không giảm quá 20 % so với 5,6 | baseline 5,6; bắt hồi quy khi thêm model/bóng/bloom |
| CPU throttle 6× | fps_avg ≥ 3,0 | baseline 3,7; đo cảm giác "máy yếu" |
| Mobile GPU thật | ≥ 30 FPS ở mức `low` (ngưỡng ADR-009) | **chưa đo** — phải đo trước B4 |

Ghi chú: lần chạy đầu ở tier `high` vẫn rơi về SwiftShader vì headless Chrome mặc định không lấy GPU. Phát hiện này làm SPEC-035 phải lên v2: tên file kết quả và trường `gl_renderer` bắt buộc ghi backend thật, để không ai đọc nhầm số SwiftShader thành số GPU.

---

## 12. Môi trường Blender đã cài trên máy (2026-11-08)

Chọn cách **tarball chính thức vào `~/opt`** (không snap, không PPA) — lý do đã ghi trong ADR-009: ghim đúng phiên bản, không tự cập nhật, không sandbox, không đụng hệ thống.

| Mục | Giá trị |
|---|---|
| Đường dẫn | `~/opt/blender-4.5.15-linux-x64/blender` |
| Phiên bản (tự in) | `Blender 4.5.15 LTS (hash 5afeabba6097 built 2026-10-22)` |
| Dung lượng giải nén | 1,2 GB (tarball 361 MB, để nguyên trong `~/opt` nếu cần cài lại) |
| Nguồn tải | `https://mirrors.dotsrc.org/blender/release/Blender4.5/blender-4.5.15-linux-x64.tar.xz` (mirror chính thức; `download.blender.org` trả **403** từ máy này) |
| SHA-256 tarball | `0d2b8bb2efe97e6c8eb57de6b7322f8800e1984e3125b60decca5f6771e4773e` — **đã verify khớp** file `.sha256` chính thức |
| Add-on xuất | `glTF 2.0 format` **v4.5.51** (đọc từ `4.5/scripts/addons_core/io_scene_gltf2/__init__.py` của bản đã cài — khớp nguồn S3) |
| Chạy headless | ✅ `blender -b --factory-startup --python <script>` |

### Smoke test xuất GLB (đã chạy)

```bash
~/opt/blender-4.5.15-linux-x64/blender -b --factory-startup --python /tmp/export_test.py
# SMOKE {"size": 1944, "meshes": 1, "prims": 1, "extensions": []}
```

Kết quả: xuất GLB bằng `bpy.ops.export_scene.gltf(export_format="GLB", export_apply=True)` chạy được không cần màn hình; file 1 944 B, 1 mesh, 1 primitive, đọc lại chunk JSON hợp lệ. Tức **B2 khả thi về mặt công cụ** — chưa chứng minh được gì về chất lượng model hay hiệu năng.

### gltfpack đã cài (binary phát hành, không dùng bản npm)

Chọn **binary phát hành** vì bản npm không nén được texture (`-tc`/`-tw`), mà KTX2 nằm trong ngân sách ADR-009.

| Mục | Giá trị |
|---|---|
| Đường dẫn | `~/opt/gltfpack/gltfpack` |
| Phiên bản | `gltfpack 1.3` (release tag `v1.3` của `zeux/meshoptimizer`) |
| Nguồn | `https://github.com/zeux/meshoptimizer/releases/download/v1.3/gltfpack-ubuntu.zip` (1 977 681 B) |
| SHA-256 | `0666d9dc40d60fe5b9a45f3fc24f8e6ca87112974bd5de9ca57152aa13d06017` — **em tự tính**; release này **không công bố** file checksum, nên đây chỉ là dấu vân tay để phát hiện đổi file, không phải chữ ký của tác giả |
| Giấy phép | MIT (README của `gltfpack` và của meshoptimizer) |

### Đo nén thật trên asset của repo (`gltfpack -cc -tc -kn`)

| File | Trước | Sau | Giảm | Primitive | Ghi chú |
|---|---|---|---|---|---|
| `kenney-furniture/desk.glb` | 15 048 B | **4 820 B** | **68 %** | 3 → 3 | không có texture |
| `kenney-mini/male-a.glb` | 246 916 B | **74 064 B** | **70 %** | 2 → 2 | 32 animation giữ nguyên, texture PNG → **KTX2** |

`extensionsRequired` của file sau khi nén: `KHR_mesh_quantization`, `EXT_meshopt_compression`, và (với file có texture) `KHR_texture_basisu`.

Hệ quả kỹ thuật cho B2:
- `MeshoptDecoder` đã gắn trong `scene3d.ts` ✅; `KHR_mesh_quantization` được `GLTFLoader` đọc trực tiếp ✅.
- **`KTX2Loader` CHƯA gắn** → nếu thả file có `-tc` vào app ngay, tải model sẽ thất bại. B2 phải thêm `KTX2Loader` (kèm transcoder basis) trước khi dùng texture KTX2, và giữ nhánh `-tw` (WebP) hoặc PNG làm dự phòng vì MDN ghi rõ không có định dạng nén phổ quát.
- gltfpack **không gộp** primitive ở hai file này (primitive giữ nguyên) → draw call mỗi model không đổi; việc giảm draw call vẫn dựa vào `InstancedMesh` của SPEC-034.

---

## 13. B2 — pilot 10 model Blender cho nghề giáo viên (2026-11-08, SPEC-036)

Pipeline chạy một lệnh: `npm run assets:pilot` → Blender 4.5.15 LTS (`--factory-startup`, script `scripts/blender/build-pilot-assets.py`) → `gltfpack -cc -kn` → kiểm ngân sách.

### Asset

| Model | Tam giác | Byte (sau nén) | Primitive | Ảnh nhúng |
|---|---|---|---|---|
| rug | 12 | 1 992 | 1 | 0 |
| podium | 36 | 2 280 | 1 | 0 |
| cabinet | 60 | 2 424 | 1 | 0 |
| board | 72 | 2 568 | 1 | 0 |
| desk | 72 | 2 604 | 1 | 0 |
| chair | 72 | 2 620 | 1 | 0 |
| bin | 120 | 2 916 | 1 | 0 |
| bookcase | 108 | 2 932 | 1 | 0 |
| table | 148 | 3 180 | 1 | 0 |
| plant | 246 | 3 976 | 1 | 0 |

**Tổng: 27 492 byte cho 10 model** (trung bình 2,7 KB/model). Ngân sách SPEC-036 R-1: ≤ 61 440 B và ≤ 5 000 tam giác mỗi file → dùng **4,5 %** hạn mức byte, **4,9 %** hạn mức tam giác (model nặng nhất: plant 246/5 000).
Mọi file có `extensionsRequired = [KHR_mesh_quantization, EXT_meshopt_compression]`, **không** file nào có `images` → không cần `KTX2Loader` (đúng giả định ở SPEC-036 mục 6).

So sánh với bộ Kenney đang dùng cho cùng nghề: **255 280 B** (21 model) → **27 492 B** (10 model), tức **−89 %** dung lượng model.

### Hiệu năng (đo bằng `npm run fps`, cùng máy, cùng 900×600, 6 giây)

| Chỉ số | Trước B2 | Sau B2 | Cổng ADR-009 | Kết luận |
|---|---|---|---|---|
| FPS trên GPU (Vega 11, RADV) | 57,0 | **56,7** | ≥ 55 | đạt (chênh lệch trong nhiễu) |
| FPS sàn SwiftShader | 5,6 | **6,3** | ≥ 4,5 | đạt (+12 %) |
| fps_p5 (GPU) | 59,9 | 59,5 | ≥ 55 | đạt |
| click→canvas | 172 ms | **164 ms** | — | tốt hơn |
| Draw call bản đồ `truong` | 33 | **30** | ≤ 60 | đạt |
| Draw call bản đồ `nha` | 26 | **19** | — | tốt hơn |

Sàn SwiftShader **tăng** dù model đổi sang bộ mới: model tự dựng nhẹ hơn hẳn (2,7 KB so với 12 KB trung bình của Kenney), và mỗi model chỉ 1 primitive.

### Kiểm bằng mắt

Ảnh chụp cảnh đầu tiên (06:15, bản đồ `nha`) — `specs/research/b2-pilot-screenshot.png`, chụp bằng Chrome headless qua CDP Script (không commit script):

- Thấy rõ 7/10 model pilot: `desk` (bàn dài có hộc), `bookcase` (kệ 6 tầng), `cabinet` (tủ đứng), `plant` (chậu + 7 lá hình nón), `rug` (thảm đỏ), `chair`, `bin` (thùng rác trụ).
- `board` và `podium` nằm ở bản đồ `truong` nên chưa xuất hiện trong ảnh này.
- Giường và khung cửa vẫn là Kenney (đúng phạm vi: giữ Kenney cho thứ đã ổn).

**Đánh giá thẳng:** model nhận ra được và đúng tỉ lệ (1 ô = 1 m), nhưng **thô**: `chair` đọc thành "bàn nhỏ có tấm chắn", `cabinet` gần như hộp trơn, `plant` là chùm nón. Chúng đủ để chứng minh pipeline, **chưa đủ để gọi là đẹp hơn Kenney**. Khác biệt vật liệu cũng thấy được: Kenney dùng `KHR_materials_unlit`, model pilot dùng PBR có chiếu sáng → tông màu tối hơn.

### Kết luận B2

| Câu hỏi của B2 | Trả lời |
|---|---|
| Có nằm trong ngân sách 60 KB / 5 000 tam giác? | **Có**, dùng 4,5 % / 4,9 % |
| Thay model có làm FPS tụt dưới cổng? | **Không**, GPU 56,7 (cổng 55), SwiftShader 6,3 (cổng 4,5) |
| Pipeline có tái lập bằng một lệnh? | **Có**, `npm run assets:pilot`; kiểm nhanh bằng `--check` |

**Điều kiện dừng của ADR-009 không kích hoạt** (không quá 3 giờ/model, FPS không tụt). Vì vậy về kỹ thuật, pipeline Blender **được giữ**.

Nhưng có một kết luận cần anh Son quyết: **chất lượng thẩm mỹ chưa đạt**. Ba hướng cho B3:
1. **Đầu tư thêm thời gian dựng model** (bevel, chi tiết, thêm vật liệu) — vẫn trong ngân sách byte vì còn 95 % hạn mức.
2. **Đổi vật liệu sau khi tải**: chuyển material PBR của model thành `MeshToonMaterial` trong `scene3d.ts` để đồng bộ với sàn/tường và với tông Kenney unlit — sửa ~20 dòng, không đổi asset.
3. **Giữ Kenney cho đồ nội thất, chỉ dùng Blender cho thứ Kenney thiếu** (bếp, bệnh viện, công trường ở các nghề khác) — đúng tinh thần "pipeline bổ sung" của ADR-009.

Đề xuất của agent: làm (3) + (2) ở B3, và chỉ làm (1) khi có người dựng 3D thật; vì "đẹp hơn Kenney" là mục tiêu thẩm mỹ, không phải mục tiêu kỹ thuật mà pipeline này tự giải quyết được.
