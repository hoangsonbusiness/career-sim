---
id: SPEC-036
title: Nội thất Blender theo tỷ lệ người thật, nén gltfpack
version: 5
status: implemented
features: [F3]
owns: [scripts/build-pilot-assets.mjs, scripts/blender/build-pilot-assets.py, public/game3d/fittings/**, content/worlds3d/giao-vien-thpt.json, tests/spec-036/**, specs/research/**]
owner: agent
created: 2026-11-08
approved_hash: 97e44df6cecd7adc
approved_by: agent
approved_at: 2026-12-18
---

# SPEC-036 — Pilot B2: model Blender cho nghề giáo viên

> Viết theo specs/STANDARD.md. Mục 2–4 là phần QUY PHẠM (được hash khi duyệt). Sửa mục 2–4 sau khi duyệt → phải duyệt lại.
> Bước **B2** của lộ trình trong `specs/adr/ADR-009-pipeline-blender-thay-sprite-2d.md`.

## 1. Bối cảnh & lý do
ADR-009 (anh Son chốt phương án 4) đặt B2 là **pilot có điều kiện dừng**: dựng 8–12 model bằng Blender, nén bằng gltfpack, thay bộ Kenney cho **một** nghề, rồi đo lại. Môi trường đã sẵn (báo cáo research mục 12): Blender **4.5.15 LTS** (add-on glTF 4.5.51) ở `~/opt/blender-4.5.15-linux-x64`, gltfpack **1.3** ở `~/opt/gltfpack`. Đo nén thật trên asset Kenney: desk −68 %, male-a −70 %.

Pilot phải trả lời được ba câu, bằng số: (1) model tự dựng có nằm trong ngân sách 60 KB và 5 000 tam giác không; (2) thay model có làm FPS tụt dưới cổng không (GPU ≥ 55, sàn SwiftShader ≥ 4,5); (3) pipeline có tái lập được bằng một lệnh không.

## 2. Phạm vi
- Trong phạm vi: script Python dựng 10 model nội thất low-poly bằng Blender (chạy `--factory-startup`, tất định, không texture); script Node `assets:pilot` chạy Blender rồi `gltfpack -cc -kn`, kiểm ngân sách, in bảng; 10 file GLB trong `public/game3d/fittings/`; `License.txt` + `CREDITS.md` của bộ pilot; trỏ 8–10 model pilot vào `content/worlds3d/giao-vien-thpt.json`; test ngân sách + test nội dung.
- Ngoài phạm vi: texture/Vật liệu PBR phức tạp và `KTX2Loader` (pilot dùng màu phẳng nên **không** phát sinh `KHR_texture_basisu` — xem R-4); model có animation/rig; nhân vật; cây cỏ ngoài trời (giữ Kenney); 21 nghề còn lại (B3/B4); sửa `scene3d.ts` (đường instancing của SPEC-034 dùng nguyên); đo trên thiết bị mobile thật.

## 3. Thiết kế

### 3.1 Thuật ngữ
- **Bộ pilot**: thư mục `public/game3d/fittings/` chứa 10 GLB tự dựng + giấy phép.
- **Ngân sách model**: giới hạn cứng cho mỗi file GLB sau khi nén.
- **Tam giác**: tổng số tam giác của mọi primitive; đếm bằng `indices.count / 3`, nếu primitive không có `indices` thì dùng `attributes.POSITION.count / 3`.

### 3.2 Hợp đồng pipeline

| Lối vào | Việc | Ra |
|---|---|---|
| `npm run assets:pilot` | chạy Blender 4.5.15 → `gltfpack -cc -kn` cho từng model, rồi kiểm ngân sách | 10 GLB + bảng in ra; exit 1 nếu vượt ngân sách |
| `node scripts/build-pilot-assets.mjs --check` | chỉ kiểm ngân sách trên file đã có, không chạy Blender | exit 0/1 |
| `npm run validate:world3d` | kiểm schema + dung lượng + đường dẫn model (đã có từ SPEC-031) | exit 0 |

Danh sách 10 model PHẢI đúng bộ sau (tên file = tên model): `desk`, `chair`, `table`, `bookcase`, `cabinet`, `board`, `podium`, `plant`, `rug`, `bin`.

### 3.3 Quy tắc hành vi
- **R-1**: Mỗi GLB trong bộ pilot PHẢI ≤ **61 440 byte** (60 KB) và ≤ **5 000 tam giác**. *Lý do: ngân sách ADR-009; đo trên Kenney cho thấy 15 KB/model; 60 KB là mức trần rộng rãi cho model tự dựng.*
- **R-2**: Mỗi GLB PHẢI qua `gltfpack -cc -kn`, tức `extensionsRequired` chứa cả `EXT_meshopt_compression` và `KHR_mesh_quantization`, và file PHẢI giữ tên node gốc (`-kn`). *Lý do: app đã có `MeshoptDecoder`; giữ tên node để `worlds3d` tham chiếu ổn định.*
- **R-3**: Bộ pilot KHÔNG ĐƯỢC chứa ảnh (`images` rỗng ở mọi file). *Lý do: tránh phát sinh `KHR_texture_basisu` khi chưa gắn `KTX2Loader`; pilot dùng màu phẳng.*
- **R-4**: Mỗi file PHẢI có ít nhất một primitive và mọi material PHẢI có `pbrMetallicRoughness.baseColorFactor` (4 số) — tức màu phẳng, không texture. *Lý do: kiểm được bằng máy rằng model không phụ thuộc file ảnh ngoài.*
- **R-5**: Script Python PHẢI chạy được với `--factory-startup` (không đọc preference người dùng), không dùng số ngẫu nhiên, không dựa vào asset ngoài, và xuất bằng `export_format="GLB"`, `export_apply=True`. *Lý do: kết quả phải tái lập được trên máy khác.*
- **R-6**: `assets:pilot` PHẢI tìm Blender theo thứ tự: `--blender <file>`, biến môi trường `BLENDER`, rồi `~/opt/blender-4.5.15-linux-x64/blender`, rồi `blender` trong PATH; không thấy thì exit 1 kèm `E_NO_BLENDER`. Tương tự gltfpack với `E_NO_GLTFPACK`. *Lý do: máy dev và CI khác nhau; lỗi phải rõ ràng.*
- **R-7**: `assets:pilot` KHÔNG ĐƯỢC nằm trong `npm run check` và test tự động KHÔNG ĐƯỢC gọi Blender. *Lý do: CI không có Blender; test chỉ đọc GLB đã commit.*
- **R-8**: `content/worlds3d/giao-vien-thpt.json` PHẢI khai 10 model pilot trong `models` với `license: "/game3d/fittings/License.txt"`; bản đồ `truong` PHẢI dùng **ít nhất 8** model pilot trong `props`, bản đồ `nha` PHẢI dùng **ít nhất 5**. *Lý do: pilot chỉ có nghĩa nếu model thật sự vào cảnh; bản đồ nhà là cảnh đầu tiên người chơi thấy, phải kiểm được bằng mắt ngay.*
- **R-9**: `public/game3d/fittings/License.txt` PHẢI tồn tại (điều kiện của SPEC-031 R-19 và test AC-031-17) và `CREDITS.md` PHẢI ghi: `Blender 4.5.15 LTS`, sha256 của tarball Blender, `gltfpack 1.3`, ngày dựng. *Lý do: tái lập được asset, đúng D7/ADR-009.*
- **R-10**: Tổng draw call ước tính của bản đồ `truong` (dùng `estimateDrawCalls` của SPEC-034, đếm primitive thật) PHẢI ≤ **60** sau khi thay model. *Lý do: 10 model pilot có ít primitive hơn bộ Kenney; vượt 60 là hồi quy so với 33 hiện tại.*

- **R-11**: Mỗi mẫu PHẢI có đúng một primitive với COLOR_0 và ít nhất hai màu đỉnh. Bàn có vở và bút đỏ, bảng có nét phấn, kệ có sách, cạnh gỗ bo vát. Giữ ngân sách lượt vẽ.

### 3.4 Conformance kiểm bằng máy
Không có logic tính toán mới ngoài phép đếm tam giác/primitive; các ngưỡng ở 3.3 là hằng số, test đọc GLB và tính trực tiếp.

### 3.5 Lỗi (ST-08)
| Mã | Điều kiện | Ghi chú |
|---|---|---|
| `E_NO_BLENDER` | không tìm thấy Blender | exit 1, không ghi file |
| `E_NO_GLTFPACK` | không tìm thấy gltfpack | exit 1, không ghi file |
| `E_BUDGET` | một file vượt byte hoặc tam giác | exit 1, in file vi phạm |
| `E_BLENDER` | Blender exit khác 0 | exit 1, in 40 dòng cuối |

- R-12. Bộ mới PHẢI dùng kích thước mét, mặt bàn làm việc 0,72–0,80 m, chỗ ngồi 0,42–0,48 m, bảng đứng rộng ≥3 m. Lý do: đồng bộ tỷ lệ của mẫu. Bỏ tài nguyên pilot khỏi public.

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-036-01 | `public/game3d/fittings/` | Liệt kê GLB | Đúng 10 file: `bin cabinet board chair desk plant podium rug table bookcase`; mỗi file ≤ 61 440 B và ≤ 5 000 tam giác |
| AC-036-02 | Mỗi GLB pilot | Đọc chunk JSON | `extensionsRequired` chứa `EXT_meshopt_compression` và `KHR_mesh_quantization`; `images` rỗng |
| AC-036-03 | Mỗi GLB pilot | Đọc material | Mỗi material có `pbrMetallicRoughness.baseColorFactor` với đúng 4 số; mỗi file có ≥ 1 primitive |
| AC-036-04 | `content/worlds3d/giao-vien-thpt.json` | Đọc `models`, `maps.truong.props`, `maps.nha.props` | 10 model pilot có `license = /game3d/fittings/License.txt`; ≥ 8 model pilot trong props của `truong`; ≥ 5 trong props của `nha`; `npm run validate:world3d` exit 0 |
| AC-036-05 | `public/game3d/fittings/` | Đọc `License.txt` và `CREDITS.md` | Cả hai tồn tại; `CREDITS.md` chứa `Blender 4.5.15 LTS`, `gltfpack 1.3`, chuỗi sha256 `0d2b8bb2efe97e6c8eb57de6b7322f8800e1984e3125b60decca5f6771e4773e` |
| AC-036-06 | `scripts/build-pilot-assets.mjs`, `scripts/blender/build-pilot-assets.py`, `package.json` | Đọc mã | Script Node có `--factory-startup`, `gltfpack`, `-cc`, `E_NO_BLENDER`, `E_NO_GLTFPACK`, `E_BUDGET`; script Python có `export_format` và `export_apply=True`, không có `import random`; `package.json` có `assets:pilot` và chuỗi `check` KHÔNG chứa `assets:pilot`; import của script Node chỉ từ `node:` hoặc nội bộ |
| AC-036-07 | Bản đồ `truong` sau khi thay model | `estimateDrawCalls` + đếm primitive thật | ≤ 60 |
| AC-036-08 | 10 GLB | Giải nén thuộc tính | Mỗi file một primitive, ít nhất hai màu đỉnh |

| AC-036-09 | Mẫu nội thất mới | Đo kích thước GLB | Bảng ≥3 m, ghế rộng <0,6 m, bàn cao 0,72–0,9 m kể cả giấy |

## 5. Ghi chú kiểm thử
- `node:test`, `tests/spec-036/pilot-assets.test.mjs`: đọc GLB đã commit (không gọi Blender), đếm primitive/tam giác/images/material, chạy `validate:world3d` và tính draw call bằng `groupByModel` + `estimateDrawCalls` của SPEC-034.
- Không có test nào chạy Blender hay gltfpack. Lần dựng asset là thao tác một lần, kết quả commit kèm `CREDITS.md`.
- Số đo hiệu năng (GPU/SwiftShader) làm tay bằng `npm run fps`, ghi vào báo cáo research; không phải AC vì phụ thuộc máy.
- Test đỏ trước khi implement: thư mục `public/game3d/fittings/` chưa có nên AC-036-01..05 đỏ; `scripts/build-pilot-assets.mjs` chưa có nên AC-036-06 đỏ.

## 6. Câu hỏi mở
Giả định của agent — giữ hợp đồng tương tác chung khi chuyển sang chuẩn 11A2.

Giả định của agent (chế độ tự chủ):
- [x] **Pilot dùng màu phẳng, không texture** → không phát sinh `KHR_texture_basisu`, nên `KTX2Loader` **chưa** cần trong spec này. Thêm loader khi có model cần texture thật (B3), tránh thêm 20–30 KB JS và một transcoder chưa dùng.
- [x] **Không đổi `scene3d.ts`**: model pilot không có animation nên đi đúng nhánh `InstancedMesh` của SPEC-034; nếu phải sửa code thì spec này sai phạm vi.
- [x] **Giữ Kenney cho nhân vật, cây cỏ, hoa** (chúng đã đẹp và đúng gu stylized); pilot chỉ thay đồ nội thất — đúng tinh thần "Blender là pipeline bổ sung" của ADR-009.
- [x] **Không commit file `.blend`**: script Python là nguồn chân lý, chạy lại được bằng `npm run assets:pilot`.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-08 | Bản đầu: 10 model pilot + pipeline Blender→gltfpack + thay vào nghề giáo viên | ADR-009 bước B2 (anh Son chốt phương án 4) |
| 2 | 2026-11-08 | AC-036-06 kiểm thêm script Python (`export_format`, `export_apply`, không `random`) | v1 đòi `export_format` trong file Node, nhưng việc xuất GLB nằm ở script Python — AC v1 kiểm sai chỗ (D6) |
| 3 | 2026-11-08 | R-8/AC-036-04: bản đồ `nha` phải dùng ≥ 5 model pilot | Ảnh chụp đầu tiên của game là cảnh ở nhà (06:15); nếu chỉ thay `truong` thì không kiểm được bằng mắt ở cảnh đầu (D6) |
| 4 | 2026-12-16 | Thêm màu đỉnh, chi tiết và bo cạnh | ADR-010 |
| 5 | 2026-12-18 | Dựng lại 10 mẫu nội thất. Sửa đường dẫn trong test vì không còn bộ pilot cũ. | ADR-013 |
