---
id: SPEC-031
title: Thế giới 3D sau vai theo mẫu 11A2 cho mọi nghề
version: 12
status: implemented
features: [F3]
owns: [src/game3d/**, content/worlds3d/**, schema/world3d.schema.json, scripts/validate-world3d.mjs, public/game3d/**, public/fonts/**, scripts/build-actors.mjs, tests/spec-031/**, src/game/GamePlayer.tsx, src/game/scene.ts, src/app/globals.css, src/app/icon.svg, src/types/world3d.d.ts, specs/research/2026-12-18-3d/**]
owner: anh Son
created: 2026-11-05
approved_hash: 3e21c75bf6fdfe3a
approved_by: agent
approved_at: 2026-12-19
---

# SPEC-031 — Thế giới 3D sau vai và giao diện chơi

## 1. Bối cảnh & lý do

Anh Son đã duyệt lớp 11A2 (ADR-011), sau đó yêu cầu thay hoàn toàn bản thu nhỏ cho mọi nghề (ADR-013). Duy trì kịch bản SPEC-014, API chung cho hai renderer và các tiêu chí hiệu năng.

## 2. Phạm vi

- Toàn bộ gói sâu trong content/worlds, hiện có 22 nghề, 154 việc. Thay cảnh cũ, dữ liệu, nhân vật, điều khiển, giao diện 3D và cách xác thực.
- Không đổi kịch bản, nguồn, điều kiện qua cảnh, câu suy ngẫm hay logic Phaser. Giữ bản độc lập ở specs/research.

## 3. Thiết kế

### 3.1 Hợp đồng

Đơn vị mét. X sang phải, Y lên, Z về phía người xem ở yaw 0. Góc trong JSON là độ. Các cặp [x,z] đặt tại tâm. Schema world3d và kiểu sinh từ schema là hợp đồng tệp. Đối tượng đóng, mã trùng bị từ chối theo R-2. Dạng rút gọn:

```ts
type Point = [number, number]
type Actor = {id:string, x:number, z:number, yaw:number, pose?:'sit'|'stand'}
type Feature = {kind:string, x:number, z:number, rot:number, label?:string}
type Placement = {model:string, x:number,z:number,rot:number}
type Target = {at:Point, look:Point, name:string, rain?:boolean}
type Level = {
  style:string, title:string, accent:string, spawn:Point, yaw:number,
  bounds:[number,number,number,number], lighting:string, return_lighting?:'evening',
  props:Placement[], scenery:Placement[], features:Feature[], people:Actor[],
  targets:Record<string,Target>, outfit?:string
}
type World3D = {profession_id:string, models:Record<string,{file:string,license:string,scale:number,tint?:string,gear?:string}>,
 player_model:string, npc_models:Record<string,string>, maps:Record<string,Level>}
type Rect = {x:number,z:number,w:number,d:number,h:number}
type V = {x:number,z:number}
type Plan = {bounds:number[], blocks:Rect[]}
mountGame3D(host:HTMLElement,world:WorldData,world3d:World3D,cb:GameCallbacks):Promise<GameHandle>
showMap(mapId:string, segmentId?:string, time?:string):Promise<void>
canStand(plan:Plan,p:V):boolean
routeToTarget(plan:Plan,start:V,end:V):V[]|null
move(plan:Plan,p:V,dx:number,dz:number):V
relativeMove(yaw:number,right:number,forward:number):V
shoulderView(plan:Plan, pos:V, yaw:number, pitch:number, zoom:number, lift:number, side:1|-1):{look:V, distance:number}
focusView(plan:Plan, pos:V, angle:number, offset:number, pitch:number, zoom:number, lift:number):{yaw:number, side:1|-1}
cameraBack(plan:Plan,look:V,yaw:number,pitch:number,zoom:number,lift:number):number
```

### 3.2 Dữ liệu và xác thực

- R-1. Chạy validate:world3d không đối số PHẢI kiểm cả hai chiều tệp 3D và tệp 2D. File cụ thể chỉ kiểm chính file đó. Tên tệp PHẢI khớp profession_id. KHÔNG ĐƯỢC nạp hoặc phân phối cảnh sa bàn cũ, Kenney 3D hay nhân vật Mini.
- R-2. Mã bản đồ, NPC và nhiệm vụ PHẢI khớp tập mã trong gói 2D, kể cả bản đồ chứa mỗi điểm. Mỗi NPC xuất hiện đúng một lần ở map tương ứng. Màu áo tint dạng #rrggbb, phụ kiện gear lấy từ enum của schema. Mã nhân vật, nội thất, trang phục thay đổi PHẢI trỏ đến model có thật. Tên phòng và tên điểm viết tiếng Việt để giúp định hướng.
- R-3. Điểm xuất phát, vị trí NPC và tâm vật dụng PHẢI trong biên. Điểm đứng PHẢI không vướng vật cản. Từ spawn PHẢI đi được qua mọi nhiệm vụ theo thứ tự, kể cả khi trở lại map cũ. Scenery PHẢI nằm ngoài biên, không xa quá 12 m. Không nhận cạnh biên đảo, hướng nhìn trùng điểm đứng, vị trí người trùng hoặc người đứng lọt vào đồ.
- R-4. Tệp GLB PHẢI trong public/game3d, có License.txt, tối đa 2 MiB mỗi file, tổng GLB duy nhất ≤ 12 MiB/nghề. Model người PHẢI có skin MakeHuman 56 khớp, xương đầu, tay và chân. Kiểm tra cả ngồi khi có khai báo sit. Hoạt ảnh dựa trên khung xương theo mẫu 11A2. Ghi công nguồn CC0 ở cuối game. Dùng lại vật liệu cục bộ của mẫu. Chỉ nạp model trong nghề. Kiểu dữ liệu 3D PHẢI sinh lại được, validate bắt kiểu cũ.

### 3.3 Quy tắc hành vi

- R-5. Bán kính người 0,28 m. Kiểm định tâm trong biên thu vào bán kính, ngoài hộp chữ nhật nới mỗi cạnh 0,28 m. Đoạn đi PHẢI kiểm va chạm giữa hai đầu. Bước thủ công chia nhỏ tối đa 0,08 m, thử X rồi Z để trượt dọc tường. Đường tự động tìm trên lưới phụ 0,2 m, rút đường khi nhìn thẳng thông, vị trí cuối chính xác theo mét. Tốc độ thường 1,55 m/s, tự đi 2,25 m/s, Shift 2,65 m/s. Hoạt ảnh đi PHẢI tăng theo độ dài thực đi, dừng trước callback, giữ đứng khi đọc. Không giậm chân lúc bị chặn.
- R-6. Phím theo code và createKeyTracker như vectors-keys, xử lý cả keyup thiếu keydown, xóa khi mất focus/visibilitychange. Phím lên đi theo hướng nhìn, phải đi ngang với camera. Vectơ đầu vào PHẢI chia cho max(1, độ dài), xoay theo (right cos − forward sin, −right sin − forward cos) để đi chéo không nhanh hơn. Chạm sàn đi tới, chạm điểm việc hoặc bấm nhiệm vụ thực hiện SPEC-037. E, Space, Enter tương tác khi đứng gần điểm. Hỗ trợ cảm ứng để đi và kéo xoay.
- R-7. Camera phối cảnh 53°, lệch phải 0,32 m khi đủ chỗ, mặc định lùi 2,52 m, pitch 0,195 rad, xoay ngang tự do, pitch giới hạn [−0,16,0,57]. PHẢI tránh tường và vật cao bằng tia lùi từ vai, thu độ lệch nếu sát tường. Khi máy sát đầu PHẢI ẩn nhân vật. V và bánh xe đổi tầm nhìn. Không nhìn từ trên cao xuống như sa bàn. R đặt lại ở spawn mà vẫn giữ tiến độ.
- R-8. Tia chạm PHẢI cắt sàn phía trước và trong biên đi được. Không đi xuyên tường hoặc người. Chạm khi quãng dịch <8 px và thời gian <300 ms. Kéo không kích hoạt tương tác. Đi tay PHẢI hủy đường tự đi.
- R-9. Tại điểm việc, PHẢI quay mặt về look, giữ chế độ kể chuyện, nguồn, lựa chọn và tương tác trang không bị phím game chiếm. Điểm có NPC dùng góc lệch theo vectors-dialogue khi hội thoại để giảm che khuất. Mất điều khiển PHẢI xóa thao tác đang chờ.
- R-10. PHẢI có dấu hướng tới việc, hiện địa điểm, nhiệm vụ, giờ minh họa, tiến độ và gợi ý thao tác. Game 3D dùng khung rộng khi chơi. Thẻ nguồn và lời kể phải đọc được ở màn hình hẹp, không nằm ngoài khung. Phần 2D giữ Lora và màu HUD hiện có.
- R-11. Mỗi nghề PHẢI có bản đồ 3D với bối cảnh làm việc, đồ đặc trưng và vai theo dữ liệu, không rẽ nhánh theo id nghề trong engine. Giữ hành lang, bảng, bục, lớp 11A2, 10A5 và phòng làm việc của giáo viên. Ánh sáng PHẢI đổi theo giờ, nhà sáng và tối khác nhau. Bản đồ đổi phải reset vị trí, cùng bản đồ giữ vị trí.
- R-12. Khi bật prefers-reduced-motion PHẢI bỏ tween camera, chuyển cảnh và nảy dấu chỉ đường. Giữ logic đi, tư thế và đường điều khiển. Hoạt ảnh theo mẫu 11A2, mỗi chu kỳ 1,27 m. Bám máy, góc, pha bước theo vectors-motion. Chất lượng PHẢI hạ khi trung vị 120 khung cuối dưới 45 fps, giữ low tới khi tải lại. Ở mức thấp PHẢI tắt bóng động và đặt scene.environment = null. Đổi mức hiệu ứng KHÔNG ĐƯỢC đổi tỉ lệ điểm ảnh hay kích thước vùng vẽ để tránh phóng ảnh mờ (BUG-013). Khi khởi tạo hoặc đổi kích thước, hàm renderPixelRatio(width:number,height:number,dpr:number,software:boolean):number PHẢI trả min(dpr,1.6,2000/width) khi dùng GPU và min(1,840/width,640/height) với SwiftShader hay llvmpipe. Từng đầu vào số không hữu hạn hoặc không dương thay bằng 1 trước khi tính. Không làm tròn tỉ lệ. Kiểm tra theo vectors-resolution.json.
- R-13. PHẢI tải động Three.js sau khi bấm bắt đầu và chỉ khi có thế giới 3D cùng WebGL2. Khi thiếu, hoặc khởi tạo thất bại, PHẢI chạy Phaser đúng một lần. Không ghép Three.js và Phaser vào cùng chunk. Trên trang đầu JS gzip ≤ 300 KiB, phần Three.js và mã cảnh nạp lười ≤ 700 KiB. PHẢI thu hồi tài nguyên GPU, listener và vòng lặp khi rời game.

- R-14. Lúc đi, sau khi đo tia lệch vai và tia lùi theo R-7, nếu đoạn từ tâm nhân vật ở độ cao lift đến máy bị hộp cản che thì PHẢI thu lệch về 0 và đo lại tia lùi từ tâm. Dùng cùng biên an toàn 0,10 m ngang và 0,08 m dọc để tránh nhìn qua mép cửa. Khi mở cảnh PHẢI chọn góc một lần theo hướng đến look (angle), giữ pitch và zoom của người chơi. Thử lần lượt độ lệch tính bằng radian [offset, −offset, 0, 0.42, −0.42, π/2, −π/2]. offset là kết quả dialogueOffset đổi từ độ sang radian và nhân 0,56 như bản v8. Mỗi góc thử vai cùng dấu trước (0 chọn phải), rồi vai đối diện. Chọn phương án đầu tiên lùi được ít nhất min(zoom, 2.1) m. Nếu không đạt thì chọn phương án lùi xa nhất, khi bằng nhau giữ phương án trước. PHẢI trả về vai phải khi rời cảnh. Không sửa tọa độ người, va chạm, zoom hay tốc độ đi để né góc khuất. Vector ở vectors-camera.json dùng để kiểm thứ tự lựa chọn.

- R-15. Thẻ nhân viên PHẢI gắn xương spine01. Dùng đường cong từ hai vai cho dây. Trong tư thế nghỉ, tâm thẻ tại y = −0,157 m trong hệ xương ngực PHẢI nằm ngoài bề mặt áo 0,006 đến 0,018 m. Đo z lớn nhất của đỉnh vải với |x| < 0,03 và |y + 0,157| < 0,022. Đường bên phải do badgePath(file:string) trả về dạng [number,number,number][] từ vai đến thẻ, đối xứng qua mặt x = 0 cho bên trái. Đầu dây ở vai PHẢI lùi so với tâm thẻ ít nhất 0,05 m để dây chạm áo. Mốc theo vectors-badge.json, tên áo lạ dùng mẫu shirt.

### 3.4 Trạng thái

| Trước | Sự kiện | Sau |
|---|---|---|
| Chưa tải | Bắt đầu | Đang nạp, chuyển 2D nếu lỗi |
| Đã nạp | showMap, đặt target | Đứng tại spawn nếu đổi map, điều khiển mở khi sẵn sàng |
| Đi được | Chọn việc | Theo đường tới điểm, chuyển đứng yên trước khi tương tác |
| Tự đi | Đi tay | Hủy tự động |
| Đi được | Mở cảnh | Dừng và khóa, hiện lời thoại theo SPEC-014 |
| Tất cả | destroy | Tháo canvas, tài nguyên và bộ lắng nghe |

### 3.5 Lỗi và vector

validate:world3d báo tên tệp kèm lỗi, exit 1 nếu có lỗi, 0 nếu sạch. Mount lỗi trả reject code RENDER_3D_FAILED sau dọn dẹp. Đường bị chặn trả null, cùng điểm trả mảng rỗng, không đổi đầu vào. Các vector trong tests/spec-031 là mốc cho phép tính thuần, sai số tối đa 1e-6.

- R-16. Sau khi khóa đi và chọn góc theo R-9, trang có beat PHẢI chuyển sang diễn xuất theo SPEC-039 và góc cận của người đang hành động. Tư thế đứng ở R-5 và góc R-14 áp dụng lại khi rời diễn xuất. Giữ va chạm khi đi.

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-031-01 | vectors.json | Chạy mọi vector | Khớp 100% |
| AC-031-02 | Plan giới hạn 0..10 | Kiểm tra mép 0,27 và 0,29 | false và true |
| AC-031-03 | yaw π/2 | Đi trước và đi chéo | (−1,0) và độ dài 1 |
| AC-031-04 | Tia song song sàn hoặc hướng lên | Chạm | null |
| AC-031-05 | FPS | So R-12 | Ngưỡng 45 sau 120 mẫu |
| AC-031-06 | Có và thiếu WebGL2, file | Chọn renderer | Chỉ three khi đủ cả 2 |
| AC-031-07 | Dịch 5,5 hoặc 8,0 hay giữ 300 ms | isTap | true, false, false |
| AC-031-08 | Tệp mẫu | validate | Exit 0 |
| AC-031-09 | Sai mã, bản đồ, NPC, hướng nhìn, model, biên, vị trí hoặc giấy phép | validate | Exit 1 kèm tên tệp |
| AC-031-10 | GLB sai khung hoặc >2097152 byte | validate | Exit 1 |
| AC-031-11 | Giáo viên | validate và đối chiếu | Exit 0, trùng map và NPC |
| AC-031-12 | package | Đọc check | Có validate:world3d sau check:pack, Three ghim ≥ 0.187 |
| AC-031-13 | Trang ngày | Đọc HTML và script ban đầu | Không chứa __THREE__ |
| AC-031-14 | JS 3D | Gzip | ≤716800 byte |
| AC-031-15 | Chunks | Kiểm cả hai renderer | 0 tệp chứa cả hai |
| AC-031-16 | CSS và font | Đọc | 7 biến HUD và Lora tự host |
| AC-031-17 | Model và giấy phép | Duyệt tất cả tệp | 100% đường dẫn tồn tại |
| AC-031-18 | mountGame3D | Typecheck | Promise<GameHandle>, không định nghĩa lại |
| AC-031-19 | Nội dung thật | Tìm đường từ spawn qua từng cảnh | Mọi điểm đến được, ít nhất 154 |
| AC-031-20 | Scenery | Thử trong map, quá viền 12 m, model lạ | Từ chối cả 3 |
| AC-031-21 | Phím vật lý | keyAction | Giữ mã WASD, mũi tên, tương tác và null |
| AC-031-22 | vectors-keys | Theo dõi bộ gõ | 100% đạt |
| AC-031-23 | Cả hai cảnh | Đọc mã | 2 tracker và có gợi ý Unikey |
| AC-031-24 | Tự đi và khóa điều khiển | Mở hội thoại | Idle trước callback và khi khóa |
| AC-031-25 | Nhà và trường | Đếm vị trí | 2 lớp, 2 bục, 5 học sinh ngồi, 1 bàn nhà |
| AC-031-26 | vectors-motion | Tính bám máy, góc và bước | Sai số ≤1e-6 |
| AC-031-27 | Dữ liệu thật | Đọc model | Có 56 khớp, chỉ model có dùng |
| AC-031-28 | Hai lượt vào nhà, tia qua tường | Kiểm ánh sáng và camera | indoor rồi evening, camera dừng trước tường |
| AC-031-29 | NPC sai tư thế hoặc sai map | validate | Exit 1 |
| AC-031-30 | vectors-dialogue | Tính lệch góc | Khớp 100% |
| AC-031-31 | Toàn bộ gói và public | Đối chiếu | Ít nhất 22 thế giới, không model Mini, không sa bàn, không mã nghề trong engine |
| AC-031-32 | Bấm bắt đầu | Kiểm hợp đồng vận hành | Có WebGL2, Phaser dự phòng, tên điểm, giảm chuyển động, dọn tài nguyên |
| AC-031-33 | Lối vào 11A2 | Tìm đường và di chuyển chéo qua cửa | Qua cửa, không cắt tường, không xuyên bàn |
| AC-031-34 | Thẻ và điều khiển | Kiểm tích hợp | Kịch bản, thẻ nguồn, chọn nhánh và giao diện theo khung rộng còn trong GamePlayer |
| AC-031-35 | Vectors-camera, bàn khám, phòng họp và các điểm thật | Chọn vai khi mở cảnh với zoom 2,52 m, pitch 0,195 và lift 1,04 | Khớp 100% vector và lùi được ít nhất 1,5 m tại từng điểm |
| AC-031-36 | Mép cửa chắn đường nhìn từ tâm nhưng tia vai phải thông | Đặt camera sau vai | Độ lệch về 0, máy dừng trước mép cửa |
| AC-031-37 | Bốn mẫu áo có thẻ | Đo bề mặt vải và hai đầu dây | 100% khớp vectors-badge và độ hở trong [0,006..0,018] m |
| AC-031-38 | Khung 1920 × 1080 DPR 1 trên GPU và vectors-resolution | Chuyển high sang low sau 120 mẫu 30 FPS, đổi khổ và thử phần mềm | Giữ 1920 × 1080 khi hạ mức, khớp 100% vector, không gọi resize khi hạ hiệu ứng |

## 5. Ghi chú kiểm thử

Chạy test thuần, lệnh validate, bản xuất tĩnh và kiểm tra trực tiếp trên trình duyệt theo ADR-011. Phân biệt FPS phần mềm và GPU thật.

## 6. Câu hỏi mở

Giả định của agent — chỉ đổi 3D. Các nghề chưa có dữ liệu trong tương lai và thiết bị thiếu WebGL2 vẫn vào 2D. Không sửa nguồn nghề. Câu hỏi và phương án trước v8 xem lịch sử git.

## 7. Lịch sử thay đổi
| Version | Ngày | Thay đổi | Lý do (BUG/ADR nếu có) |
|---|---|---|---|
| 1 | 2026-11-05 | Bản nháp đầu | Anh Son: giao diện 2D quá đơn giản, muốn theo mẫu duyentu.io.vn; ADR-006 |
| 2 | 2026-11-05 | Lệnh `validate:world3d` chạy ngay sau `check:pack` thay vì ngay sau `validate:world` (mục 3.2, AC-031-12) | Xung đột với test đã khóa AC-008-09 phát hiện khi chạy `npm run check` |
| 3 | 2026-11-05 | Thêm `scenery` (cảnh nền ngoài lưới, R-3b), nền đất phủ vùng viền (R-12), AC-031-20 | Anh Son: muốn trồng cây bao quanh trường như trang mẫu; R-3 v2 chỉ cho đặt đồ trong lưới |
| 4 | 2026-11-05 | R-6b: phím đọc theo `KeyboardEvent.code`, nhả phím khi mất focus/ẩn trang; hàm `keyAction`; AC-031-21 | BUG-005: Unikey bật làm WASD trễ, đi quá, sai hướng |
| 5 | 2026-11-05 | R-6c: tracker bắt lần bấm bị bộ gõ nuốt qua keyup; R-6d: gợi ý tắt bộ gõ; AC-031-22, AC-031-23 | BUG-005 chưa hết: đo phím thật qua Unikey thấy keydown bị nuốt, chỉ keyup còn `code` |
| 6 | 2026-12-16 | Diorama, chuyển động, nạp trước và tư thế NPC | BUG-008, ADR-010 |
| 7 | 2026-12-17 | Góc máy cho hội thoại thẳng hàng, AC-031-30 | Khi gặp tổ trưởng, NPC che người chơi trong cảnh cận |
| 8 | 2026-12-18 | Thay sa bàn, bỏ kiểm ô, góc cố định, clip và fixture Kenney trong test 01–04, 08–10, 19–20, 24–29 vì sai hệ tọa độ và bộ xương. Thêm kiểm 31–34 cho đủ nghề. | ADR-011, ADR-013 |
| 9 | 2026-12-18 | Chọn góc còn chỗ lùi khi mở lời kể và kiểm tia từ tâm qua mép cửa. Thêm AC-031-35, 36. AC-031-32 kiểm qua shoulderView và focusView vì tia cameraBack nay nằm trong navigation.ts. | BUG-009, ADR-013 |
| 10 | 2026-12-18 | Khớp dây đeo và thẻ với bề mặt áo ở góc ngang. | BUG-010 |
| 11 | 2026-12-18 | Giữ độ phân giải theo màn hình và renderer khi giảm hiệu ứng. | BUG-013, ADR-015 |
| 12 | 2026-12-19 | Hỗ trợ diễn xuất theo SPEC-039 | ADR-016 |
