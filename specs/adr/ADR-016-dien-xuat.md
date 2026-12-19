# ADR-016 — Diễn xuất theo lượt thoại và thao tác

Ngày 19/12/2026, anh Son yêu cầu thay phần đọc kịch bản bằng hành động tại chỗ. Trước đây trang biết tên hiển thị của người nói, mô hình chỉ biết một NPC cho cả cảnh. Một tiết học có nhiều người trả lời.

Dùng chỉ dẫn beat trên từng trang của SPEC-014 và xương hiện có của SPEC-031. Không dò tên tiếng Việt hoặc gắn diễn xuất vào mã nghề. Phương án video dựng sẵn không phản ánh câu hỏi do người chơi viết. Chọn đồng hồ hiển thị chung cho hai renderer để nét bút, tiến độ và quyền tiếp tục khớp nhau. Góc cận chỉ dùng khi đã khóa di chuyển. Khi đi giữ nguyên ADR-011. Phaser dùng động tác sprite rút gọn. Nguồn được mở ngay trong cảnh, không che người nói khi đóng.

SPEC-039 quy định hành động. SPEC-038 vẫn xác định kết quả thao tác và nhánh. Cảnh chấm bài bắt đầu sau khi chọn lời phê để nét bút có nội dung. Mười giây là thời lượng hoạt ảnh trong trò chơi.
