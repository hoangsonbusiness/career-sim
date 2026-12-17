# ADR-009 — Pipeline Blender → glTF/GLB → three.js thay dần sprite 2D

- Ngày: 2026-11-08
- Trạng thái: **đề xuất — chưa chốt, chưa code.** Chờ anh Son chọn phương án ở mục "Lựa chọn".
- Liên quan: ADR-004 (Phaser 2D), ADR-006 (three.js 3D), SPEC-006 (thế giới 2D), SPEC-031 (thế giới 3D, ngân sách R-4/R-18), ROADMAP hạng mục SIM/E2E.
- Báo cáo đầy đủ kèm số đo và 17 nguồn: `specs/research/2026-11-08-pipeline-blender-3d.md`. ADR này chỉ ghi quyết định và hệ quả, không lặp lại bảng số.

> **Cập nhật ngày 17/12/2026.** [ADR-011](ADR-011-chuan-3d-11a2.md) thay thế hướng mỹ thuật cũ cho các cảnh 3D tiếp theo. Giữ tài liệu này để tra cứu quyết định kỹ thuật tại thời điểm viết.

## Bối cảnh

Repo có hai đường hiển thị song song: Phaser 4.2.1 (thế giới 2D, 22/22 nghề) và three.js 0.187.0 (thế giới 3D, 1/22 nghề — `content/worlds3d/giao-vien-thpt.json`). Toàn bộ model 3D hiện là asset CC0 của Kenney (36 GLB, 2,73 MB); **Blender chưa tham gia pipeline**.

Ba số đo quyết định phạm vi ADR này:

1. **Draw call 332/lượt vẽ ở bản đồ trường** (bản đồ nhà 29) cho nghề giáo viên, vì mỗi prop là một object riêng. Gom `InstancedMesh` theo model → **33** và **26** — đã thi hành ở **SPEC-034** (2026-11-08). Nút thắt hiệu năng nằm ở đây, không ở dung lượng.
2. **Dung lượng model chỉ 255 KB** trên ngân sách 12 MB/nghề (SPEC-031). Dư địa để thay bằng model đẹp hơn là rất lớn.
3. **Chi phí 2D gần bằng 0 mỗi nghề** (4 tilesheet 33 KB dùng chung + file thế giới JSON). Đó cũng là lý do hình ảnh bị đánh giá là quá đơn giản (ADR-006).

## Các phương án

1. **Giữ nguyên 2D + 3D-CC0 như hiện tại.** Rẻ nhất, không rủi ro. Nhưng không giải quyết yêu cầu chất lượng hình ảnh; nợ draw call nay đã được trả ở SPEC-034.
2. **Bỏ 2D, chuyển 22 nghề sang 3D dùng asset CC0.** Đồng nhất một đường render, bỏ được Phaser (354 KB gzip). Nhưng 36 model Kenney (15 nội thất, 10 nhân vật, 11 cây cỏ) không đủ cho 22 nghề đặc thù (bếp, bệnh viện, công trường, đội chữa cháy); hình ảnh vẫn "đồ chơi" và không giải quyết draw call.
3. **Blender làm pipeline chính, model riêng cho từng nghề, thay dần sprite 2D.** Chất lượng cao nhất, kiểm soát bản quyền và phong cách. Chi phí ước lượng 22–96 giờ/nghề; cần người biết dựng 3D; rủi ro hiệu năng mobile cao nếu không gom draw call.
4. **Blender là pipeline bổ sung, có lộ trình: sửa nút thắt trước, pilot 8–12 model sau** (đề xuất). Giữ asset CC0 làm nền, dùng Blender cho mô hình thiếu và cho phong cách riêng; mỗi bước có cổng đo và điều kiện dừng.

## Lựa chọn

**Đề xuất phương án 4** (chưa chốt — cần anh Son quyết định). Nội dung nếu chốt:

- **Công cụ ghim**: Blender **4.5.15 LTS** (nhánh LTS, add-on `glTF 2.0 format` 4.5.51 xuất GLB có sẵn — nguồn S1/S2/S3 trong báo cáo), `gltfpack -cc -tc -kn`, `gltf-validator`, `gltf-transform` khi cần. three.js giữ 0.187.0 với `GLTFLoader` + `MeshoptDecoder` + `KTX2Loader`.
- **Quy ước asset**: 1 ô = 1 m; tâm ở gốc; áp dụng transform; 1 UV; không normal map; tên node trùng file; clip chuẩn hoá `Idle`/`Walk`; chỉ commit `.glb` + `License.txt`, không commit `.blend`.
- **Ngân sách** (chi tiết ở báo cáo mục 5): draw call ≤ 100; model tĩnh ≤ 60 KB và ≤ 5 000 tam giác; nhân vật ≤ 250 KB và ≤ 8 clip; texture ≤ 512², KTX2; tổng GLB tải lần đầu mỗi nghề ≤ 1,5 MB; JS tải lười ≤ 700 KB gzip (giữ SPEC-031 R-18); ≥ 30 FPS ở mức `low`.
- **Thứ tự thi hành**: B0 đo FPS ✅ **đã xong ở SPEC-035** (57,0 FPS trên GPU, sàn SwiftShader 5,6/3,7) → B1 gom `InstancedMesh` ✅ **đã xong ở SPEC-034** (332 → 33 draw call) → B2 pilot 8–12 model Blender ✅ **đã xong ở SPEC-036** (10 model, 27 492 B, GPU 56,7 FPS, sàn SwiftShader 6,3 FPS, draw call trường 30) → B3 tái dùng cho 3 nghề văn phòng → B4 mở 22 nghề (cần một máy Android thật để chốt cổng ≥ 30 FPS).
- **Điều kiện dừng**: pilot B2 vượt 3 giờ/model **hoặc** dưới 30 FPS ở mức `low` → dừng pipeline Blender, quay lại asset CC0 + instancing.

## Hệ quả

- **Được**: (a) nút thắt 332 → 33 draw call (bản đồ trường) đã được sửa ở B1/SPEC-034, độc lập với quyết định Blender; (b) chất lượng hình ảnh nâng dần mà không phải viết lại engine (chỉ thay asset, giữ `GameHandle`); (c) asset tự dựng → sạch bản quyền, không phụ thuộc bộ CC0; (d) có ngân sách đo được thay vì cảm tính.
- **Mất**: (a) thêm một chuỗi công cụ ngoài Node (Blender, gltfpack) phải ghim version và cài trên máy dev/CI; (b) chi phí giờ công tăng mạnh so với sprite 2D (báo cáo mục 6); (c) `.blend` không vào repo → phải có kho asset ngoài và kỷ luật `CREDITS`; (d) thời gian tải lần đầu tăng (hiện 255 KB model).
- **Rủi ro còn lại**: hiệu năng trên Android tầm trung **chưa đo** (máy này không có thiết bị thật). B0 đã đo được (SPEC-035, báo cáo mục 11): GPU desktop 57,0 FPS, đường 2D 59,0 FPS, sàn SwiftShader 5,6 FPS và 3,7 FPS khi throttle CPU 6×; `gltfpack`/`KTX2` chưa chạy thử trên asset của repo nên con số nén vẫn là lý thuyết; kết luận "asset xuất từ Blender không bị GPL" là lập luận kỹ thuật, chưa trích được FAQ chính thức (blender.org trả 403 từ máy này).
- **Việc phải làm trước khi thi hành**: (1) ✅ anh Son đã chốt phương án 4 (2026-11-08); (2) ✅ `SPEC-034` thi hành B1; (3) còn lại: đo FPS thật (B0) và tạo `SPEC-035` cho B2 (pilot Blender) — mỗi bước một spec có AC đo được, theo D1. **Không code B2 trước khi có số FPS thật.**
- **Nếu sau này thấy pipeline Blender không hiệu quả**: quay lại phương án 2 (asset CC0) — không mất gì ở phần code, vì B1 (instancing) vẫn cần cho mọi phương án.

## Ghi lúc implement B2 (2026-11-08, SPEC-036)

Pilot chạy được và **không kích hoạt điều kiện dừng**: 10 model tự dựng bằng Blender 4.5.15 LTS, nén `gltfpack -cc`, tổng **27 492 B** (ngân sách 60 KB/model → dùng 4,5 %), mỗi model 12–246 tam giác và đúng 1 primitive, không texture nên **chưa cần `KTX2Loader`**. Hiệu năng sau khi thay: GPU **56,7 FPS**, sàn SwiftShader **6,3 FPS** (trước 5,6), draw call trường **30** (trước 33), nhà **19** (trước 26). Ảnh chụp cảnh đầu: `specs/research/b2-pilot-screenshot.png`.

Kết luận trung thực: pipeline **đúng về kỹ thuật**, nhưng chất lượng thẩm mỹ của model tự dựng **chưa vượt Kenney** — `chair`/`cabinet`/`plant` còn thô, và vật liệu PBR trông tối hơn đồ Kenney unlit. Vì vậy B3 nên: (a) dùng Blender cho thứ Kenney **thiếu** (bếp, bệnh viện, công trường) thay vì thay hàng loạt; (b) chuyển material của GLB sang `MeshToonMaterial` để đồng bộ tông; (c) chỉ đầu tư dựng model chi tiết khi có người làm 3D thật.
