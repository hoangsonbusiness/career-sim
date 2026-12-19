---
id: SPEC-039
title: Nhân vật hành động tại chỗ và đối thoại trong cảnh nghề
version: 1
status: implemented
features: [F3]
owns: [src/game/practice/**, src/game/GamePlayer.tsx, src/game/scene.ts, src/game3d/**, src/types/profession.d.ts, content/worlds/giao-vien-thpt.json, content/worlds3d/giao-vien-thpt.json, content/professions/giao-vien-thpt.json, tests/spec-039/**]
owner: agent
created: 2026-12-19
approved_hash: 414b7a911d88ac7d
approved_by: agent
approved_at: 2026-12-19
---

# SPEC-039 — Nhân vật hành động tại chỗ

## 1. Bối cảnh & lý do

Anh Son muốn thấy giáo viên dạy, học sinh đứng trả lời và giáo viên ngồi viết. Theo ADR-016, lời và việc diễn ra trong cùng không gian.

## 2. Phạm vi

Tập Giáo viên THPT, cả hai bản đồ, phần hiển thị chung và nhân vật. Giữ bảy phần, lời phê hai nhánh, thao tác và nguồn. Không đổi engine tính điểm hoặc trang không có chỉ dẫn.

## 3. Thiết kế

### 3.1 Hợp đồng

Page.beat theo SPEC-001. GameHandle.setBeat?(beat: Beat | null, elapsed: number, writing: string): void nhận mili giây đã hiển thị và lời phê trong lượt. Null PHẢI hủy động tác. gradeState(ms: number): {fraction:number, remaining:number, done:boolean} PHẢI thay đầu vào không hữu hạn hoặc âm bằng 0, chặn trên 10000, chia 10000 để lấy tiến độ, làm tròn lên số giây còn lại, done chỉ ở mốc cuối. Vectors trong tests/spec-039/vectors.json. Không ném lỗi khi thiếu NPC lúc chạy, PHẢI dùng vị trí dự phòng giữa khung cho lời thoại.

### 3.2 Quy tắc

- R-1. Tập PHẢI có beat cho cả bảy phần. 11A2 trao đổi riêng với Linh. 10A5 PHẢI có cô giảng (speak), hỏi (ask, dùng kết quả revise thay text khi có), hai học sinh khác nhau đứng đáp (answer), cô gạch bảng (board) và kết luận. Cảnh tổ chuyên môn nói theo lượt. Tại điện thoại PHẢI giữ máy theo SPEC-038. Mỗi npc PHẢI có trên đúng bản đồ của hai renderer. Dùng ghế tại bàn ở nhà và bàn chấm, vị trí đứng trống bên cạnh ghế để còn lối đi.
- R-2. speak, ask, answer và phone PHẢI hiện một bong bóng có tên, lời kèm biến thể theo nhánh, neo vào nhân vật đang nói, dùng người chơi khi không có npc. Giữ trong khung khi đổi kích thước, có aria-live. PHẢI tách nút hành động và thẻ nguồn khỏi lời nói để giữ tầm nhìn.
- R-3. Trong 3D, PHẢI xoay cô về phía lớp khi giảng, cử động tay, đầu khi nói và quay về bảng khi gạch. Khi answer PHẢI nâng hông và duỗi chân đúng học sinh trên ghế, hạ lại khi hết lượt. PHẢI dùng góc cận trong cảnh có beat, khôi phục góc đi bộ khi rời cảnh. 2D PHẢI nâng sprite khi đáp, hạ người khi ngồi và có bút chuyển động khi chấm. Giảm chuyển động PHẢI giữ tư thế đích và tiến độ, bỏ dao động.
- R-4. desk PHẢI ngồi tại ghế gần điểm việc. Sau khi chốt annotate, grade PHẢI tiếp tục ngồi, cúi nhìn, dùng tay cầm bút đỏ đưa ngòi trên giấy và hiện dần nét đỏ trong 10000 ms hiển thị. PHẢI hiện tiến độ, lời phê đã chọn và thời gian còn lại. KHÔNG ĐƯỢC vượt qua bằng bấm hay phím khi chưa đủ giờ. Giữ trang đến khi xác nhận, PHẢI trả quyền đi sau khi rời bàn, không giữ bộ đếm khi rời cảnh.

### 3.3 Trạng thái

| Trước | Sự kiện | Sau |
|---|---|---|
| Đi | Vào trang | Hiện beat, thời gian 0 |
| Diễn | Ẩn tab | Dừng tính thời gian đến khi hiện lại |
| Chấm | Chưa đủ 10000 ms | Khóa tiến trang |
| Chấm | Đủ 10000 ms | Mở nút khép bìa |
| Diễn | Đổi trang hoặc thoát | Dọn vòng lặp, dùng beat mới hoặc null |

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-039-01 | Tập và hai bản đồ | Đọc trang, ghế và NPC | Bảy phần có hành động, hai học sinh đáp, ghế tại mỗi bàn, grade sau annotate |
| AC-039-02 | Dữ liệu lời nói | Dùng câu tự viết và hai nhánh | Đúng lời theo R-2 và có neo, tên, aria-live |
| AC-039-03 | Học sinh ngồi, giáo viên đứng | Đổi người nói và gọi renderer | Tư thế hông, tay, chân đổi, 2D và 3D nhận chỉ dẫn |
| AC-039-04 | Đồng hồ chấm | Chạy toàn bộ vector, thử đi tiếp | Khớp 100% vector, khóa cả nút và phím, dừng khi ẩn |
| AC-039-05 | Khung xương thật ở bàn | Lấy mẫu trong lúc viết | Ngòi chạm giấy sai số dưới 5 mm, chuyển vị trên 2 cm, giữ ngồi |

## 5. Ghi chú kiểm thử

Dùng node:test, GLB thật và thử bản xuất tĩnh trong Chromium.

## 6. Câu hỏi mở

Giả định của agent — giữ lựa chọn của người chơi, popup dùng chữ, hoạt ảnh viết bắt đầu khi chốt lời phê.

## 7. Lịch sử thay đổi

| Version | Ngày | Thay đổi | Lý do |
|---|---|---|---|
| 1 | 2026-12-19 | Diễn xuất từng lượt | ADR-016 |
