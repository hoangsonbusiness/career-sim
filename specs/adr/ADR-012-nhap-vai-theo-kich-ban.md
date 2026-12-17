# ADR-012 — Nhập vai theo kịch bản có lựa chọn

Anh Son duyệt hướng kể chuyện và tập mẫu [Câu em gạch đi](../research/2026-12-17-kich-ban-nghe/giao-vien.md) ngày 17/12/2026. Quyết định này cập nhật phần chỉ xem trong ADR-005. Giữ nguyên việc bỏ quiz, chuẩn hình ảnh ADR-011 và dự phòng 2D.

## Bối cảnh

Người chơi cần được thử một việc trong nghề ngay cả khi chưa có kiến thức chuyên môn. Việc kiểm chứng hồ sơ đầy đủ kéo dài thời gian thử ý tưởng. [Bản đánh giá](../research/2026-12-17-kich-ban-nghe/README.md) ghi lại hiện trạng trước quyết định.

## Các phương án

- Tuyến tính như trước. Ít công viết nhưng người chơi chưa có cơ hội tác động tới công việc.
- Viết trước một lựa chọn với hai hệ quả trên cùng tuyến. Tác giả kiểm soát tính thực tế và thử được toàn bộ đường đi.
- Phân nhánh tự do hoặc NPC tạo lời thoại trực tiếp. Khó kiểm tra từng tình huống, vượt phạm vi demo.

## Quyết định và hệ quả

Chọn phương án thứ hai. Mỗi tập theo một vai cụ thể, một việc còn vướng, một vật dụng và lời thoại có hệ quả. Người chơi giúp nhân vật hoàn thành việc trong ngày rồi tự nhìn lại. Không tính điểm, không dùng lựa chọn để kết luận năng lực hay nhóm Holland.

Nghiên cứu nhiệm vụ, người thực hiện và giới hạn trách nhiệm trước. Được viết bản thảo khi hồ sơ còn thiếu. Hư cấu nhân vật, hội thoại và thời gian minh họa. Thiếu căn cứ cho hành động thì đổi cảnh hoặc giữ ở đề cương. Tách nghiên cứu về lương, đào tạo và quy định khỏi việc viết truyện. Khi đưa vào ứng dụng vẫn áp dụng R1–R9, SPEC-001, SPEC-008 và SPEC-033 cho toàn bộ hồ sơ. Duyệt kịch bản không thay thế kiểm chứng dữ kiện.

Tập đầu dùng bảy điểm đến đã có. Dữ liệu cảnh nằm cùng phân đoạn để dùng chung thẻ nguồn, kiểm tra schema và kiểu được sinh. Chỉ thêm nhịp đọc và nhánh cho tập khai báo kịch bản. Các gói còn lại tiếp tục chạy tuyến tính. Giữ dữ liệu bài tập cũ để các công cụ cũ vẫn đọc được. Việc bỏ yêu cầu viết bài tập cho gói mới và tích hợp toàn cảnh 3D theo 11A2 là các thay đổi riêng.

## Tương thích quy trình

AC-032-10 cũ kiểm chính xác phiên bản 4 và mười tiêu chí của SPEC-014 nên thất bại ngay khi thêm tiêu chí về lời phê. SPEC-032 v2 sửa phép kiểm này để giữ mười mã gốc và cấm yêu cầu khóa test ở mọi dòng. AC-014-11 từ v5 kiểm chuyển trang, khác tiêu chí khóa đã xóa ở v4.
