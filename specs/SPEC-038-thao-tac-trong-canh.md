---
id: SPEC-038
title: Thực hành trên đạo cụ trong kịch bản, thử với Giáo viên THPT
version: 1
status: implemented
features: [F3]
owns: [src/game/practice/**, src/game/GamePlayer.tsx, src/game/scene.ts, src/game3d/**, content/professions/giao-vien-thpt.json, src/types/profession.d.ts, tests/spec-038/**, specs/research/2026-12-18-thuc-hanh/**]
owner: agent
created: 2026-12-18
approved_hash: 40965f93bbecae54
approved_by: agent
approved_at: 2026-12-18
---

# SPEC-038 — Thực hành trong cảnh

## 1. Bối cảnh & lý do

Theo ADR-014, học sinh cần trực tiếp làm những việc được kể và nhìn thấy kết quả trong ngày của cô Minh.

## 2. Phạm vi

Thử trên bảy cảnh Câu em gạch đi, dùng chung điều khiển HTML cho 2D và 3D. Giữ di chuyển, nguồn, nhánh, suy ngẫm và các nghề khác. Không chấm điểm.

## 3. Thiết kế

### 3.1 Hợp đồng

Dữ liệu Page theo SPEC-001. Work có kind, title và items là cặp chuỗi. Hàm thuần resolveWork(work: Work, draft: Draft) trả về null khi thiếu thao tác, nếu đủ trả về {value:string, choice:0|1|null}. Draft = {marked:boolean, text:string, picks:number[]}. Mỗi trang bắt đầu với false, chuỗi rỗng và mảng rỗng. Chỉ chấp nhận chỉ số nguyên 0 hoặc 1 không trùng nhau. Khi dùng text, PHẢI trim và giới hạn 80 đơn vị UTF-16. Không sửa đầu vào.

### 3.2 Hành vi

- R-1. PHẢI cho thao tác trên giấy, bảng hoặc điện thoại bằng chạm và bàn phím. Trang work không có phím tắt đi tiếp. Chỉ thao tác xác nhận sau khi có kết quả mới gọi advancePage. Không chiếm phím nhập. Bài làm chỉ ở bộ nhớ trong lượt này để giữ riêng tư.
- R-2. Cảnh 1 revise PHẢI kéo ngang hoặc bấm gạch câu items[0] rồi viết câu mới khác câu cũ, hoặc lấy gợi ý items[1]. Kết quả là câu mới. Cảnh 2 file PHẢI lật úp tờ items[0], kéo thả hoặc bấm bỏ vào bìa items[1]. Kết quả là tên bìa. Dùng marked cho thao tác đầu, picks [0] cho thao tác bỏ bìa.
- R-3. Cảnh 3 underline PHẢI hiện câu hỏi đã soạn, chạm hoặc kéo phấn dưới một trong hai cụm items trên bảng. Cảnh 4 compose PHẢI ghép hai câu items vào phiếu theo thứ tự bấm, cho gỡ. Kết quả là các cụm đã chọn nối bằng dấu cách. Cảnh 5 annotate PHẢI đánh dấu câu bị gạch rồi chọn một lời phê từ choices, cho xem lại trên lề và sửa lựa chọn trước khi chốt. Kết quả là items[0] hoặc items[1] tương ứng với nhánh, choice là chỉ số đã chọn. Đây là loại duy nhất trả choice khác null.
- R-4. Cảnh 6 call PHẢI nhấc máy (marked) rồi chọn một câu mở lời, hiện câu ấy và tiếp tục hội thoại theo nhánh. Cảnh 7 schedule PHẢI bớt mục ví dụ trên giáo án (marked) rồi chọn một mục items thay thế. Hai loại trả chuỗi đã chọn. Lúc cuối PHẢI có công tắc đèn. Để người chơi nhìn lại công việc, màn kết PHẢI hiện câu hỏi, lời phê và kế hoạch đã chốt.
- R-5. 3D PHẢI hiện đạo cụ trên tay khi thao tác, nhấc điện thoại khi nhận cuộc gọi, cập nhật câu hỏi và gạch phấn trên bảng theo thao tác, hạ sáng khi tắt đèn. Khi đi tiếp PHẢI hạ tay và ẩn đạo cụ. Tôn trọng giảm chuyển động. 2D không yêu cầu API 3D. Không rẽ nhánh theo mã nghề.
- R-6. underline, annotate, call, schedule PHẢI dùng đúng một chỉ số. compose dùng hai. annotate, call, schedule, file và revise PHẢI có marked. Đầu vào khác quy tắc trả null. Không có công việc PHẢI giữ luồng cũ.

### 3.3 Trạng thái

| Trước | Sự kiện | Sau |
|---|---|---|
| Đi | Mở trang work | Đứng, bản nháp trống |
| Đang làm | Thiếu thao tác | Giữ trang, khóa nút xác nhận |
| Đang làm | Đủ thao tác | Xem kết quả, cho xác nhận |
| Đủ thao tác | Xác nhận | Lưu trong lượt, sang trang hoặc cảnh kế |
| Mọi trạng thái | Tải lại | Xóa bản nháp và kết quả |

### 3.4 Vector

Dùng tests/spec-038/vectors.json, mảng gồm kind, marked, text, picks, kết quả mong đợi với items là A và B. Không ném khi chưa đủ thao tác.

## 4. Tiêu chí chấp nhận

| ID | Given | When | Then |
|---|---|---|---|
| AC-038-01 | Bộ vector và bản nháp bất biến | Gọi resolveWork | Khớp 100% và không sửa bản nháp |
| AC-038-02 | Tập giáo viên | Đọc bảy cảnh và thử hai nhánh | Đúng bảy loại theo R-2..4, nhánh trùng lời phê, cảnh khác không có work |
| AC-038-03 | Màn chơi | Kiểm tra UI | Có xác nhận, gõ, kéo, công tắc, lưu kết quả trong lượt, chặn phím tắt và giữ nguồn |
| AC-038-04 | 3D và Phaser | Kiểm kết nối | Có cập nhật bảng, đạo cụ, ánh sáng và API tùy chọn |

## 5. Ghi chú kiểm thử

Dùng node:test, chơi trọn ngày bằng Chrome và thử cảm ứng, bàn phím, 2D.

## 6. Câu hỏi mở

Giả định của agent — thử nghề Giáo viên THPT trước, chỉ thêm vào tập đã có nguồn.

## 7. Lịch sử thay đổi

| Version | Ngày | Thay đổi | Lý do |
|---|---|---|---|
| 1 | 2026-12-18 | Thao tác trực tiếp trên đạo cụ theo trang | ADR-014 |
