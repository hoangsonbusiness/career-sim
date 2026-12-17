# ADR-011 — Chuẩn hình ảnh 3D góc nhìn thứ ba theo mẫu lớp 11A2

**Anh Son duyệt hướng hình ảnh ngày 17/12/2026.** Áp dụng khi thiết kế và nâng cấp cảnh 3D cho F3. [Mẫu 11A2 và hướng dẫn mở](../research/2026-12-17-lop-11a2/README.md) là mốc đối chiếu, kể cả khi máy chủ cục bộ đã tắt.

## Bối cảnh và quyết định

Bản thu nhỏ đã cải thiện nội thất, ánh sáng và tốc độ đổi cảnh. Tỷ lệ đầu lớn, tay chân ngắn và góc nhìn từ trên cao vẫn làm giáo viên trông như đồ chơi. Anh Son chọn bản thử có giáo viên trưởng thành đi dọc hành lang vào lớp 11A2. GTA là tham chiếu về tỷ lệ, góc nhìn và cảm giác di chuyển. Nhân vật, kiến trúc và câu chuyện bám vào đời sống Việt Nam, dùng tài nguyên có quyền sử dụng.

| Thành phần | Dấu hiệu cần giữ khi làm cảnh mới |
|---|---|
| Nhân vật | Tỷ lệ giải phẫu tự nhiên theo độ tuổi. Trang phục, tóc, dáng đứng và cử chỉ phù hợp nghề. Tránh đầu lớn kiểu chibi, thân hình đồ chơi và bộ Kenney Mini làm hình mẫu. |
| Camera | Mặc định nhìn từ sau lưng, lệch nhẹ qua vai. Thấy hướng đi và điểm đến. Có thể xoay nhìn quanh. Tránh camera trên cao bao quát cả phòng như sa bàn. |
| Di chuyển | Bước chân theo quãng đường, phối hợp tay và vai, quay và dừng êm. Không giậm chân lúc hội thoại, xuyên bàn ghế hoặc bị tường che khuất. |
| Không gian | Dùng cùng tỷ lệ cho người, cửa, lan can, bàn ghế và lối đi. Chọn chi tiết nhận diện đúng môi trường nghề ở Việt Nam. |
| Vật liệu và ánh sáng | Phân biệt vải, gỗ, kim loại, sàn và tường. Có chiều sâu, bóng tiếp xúc và nắng theo hướng. Thời điểm trong ngày phải đọc được qua ánh sáng. |
| Giao diện | Giữ mục tiêu dễ tìm, chữ dễ đọc và tầm nhìn thông thoáng. Đối chiếu phần kể chuyện và nguồn trong ứng dụng chính. |

## Phạm vi đã duyệt

- **Mẫu độc lập** có một giáo viên, hành lang tầng 2 và lớp 11A2. Bản lưu có thể mở ở cổng 3001. Mẫu thể hiện phong cách và cách điều khiển, chưa có đủ nội dung một ngày.
- **Ứng dụng chính** tại `/nghe/giao-vien-thpt/mot-ngay/` đã có bảy phân đoạn ở nhà và trường. Tại thời điểm duyệt, ứng dụng vẫn dùng phong cách thu nhỏ. Các nghề thiếu thế giới 3D và thiết bị không hỗ trợ vẫn có đường dự phòng Phaser.
- **Công việc 3D tiếp theo** là đưa phong cách này vào trọn ngày Giáo viên THPT. Ưu tiên kiểm tra lối từ hành lang vào lớp trước, sau đó đối chiếu các cảnh ở trường và ở nhà buổi sáng, buổi tối. Chưa có quyết định chuyển đồng loạt mọi nghề hay thay engine.

## Hệ quả cho triển khai

Quyết định này thay hướng mỹ thuật stylized và diorama trong [ADR-006](ADR-006-three-3d-world.md) và [ADR-010](ADR-010-diorama.md). [ADR-009](ADR-009-pipeline-blender-thay-sprite-2d.md) lưu lịch sử thử nghiệm Blender. Có thể tiếp tục dùng Three.js, Blender, glTF, gom lượt vẽ và nạp trước. Phong cách đã duyệt không buộc dùng đúng mô hình, thư viện, số đo camera hoặc phím tắt của mẫu.

1. Trước khi đổi hành vi, đối chiếu [SPEC-031](../SPEC-031-world-3d.md), nhất là R-5 đến R-10, R-12 đến R-19. Giải quyết khác biệt giữa bước theo ô và đi liên tục, góc máy cố định và camera sau vai, ngân sách tải và tài nguyên mẫu. Cập nhật spec liên quan theo D1, D2 và D6 rồi mới sửa mã. Giữ nguyên cổng kiểm tra hiện hành.
2. Giữ logic nghề trong dữ liệu, hợp đồng `GameHandle`, tự đi tới nhiệm vụ theo [SPEC-037](../SPEC-037-nut-nhiem-vu-di-tu-dong.md), chế độ giảm chuyển động và dự phòng 2D. Giữ lời kể cùng thẻ “Ngoài đời thật” có nguồn theo [ADR-005](ADR-005-story-mode-no-quiz.md). Tách tài nguyên và giấy phép phù hợp trước khi đưa vào ứng dụng.
3. Đánh giá trong bản build bằng ảnh cùng vị trí và video chuyển động hoặc chơi thử. Kiểm tra đi bộ, xoay máy sát tường, qua cửa, dừng trước bảng, đổi cảnh và hoàn thành cả bảy phân đoạn. Báo riêng thời gian vào game, độ khựng đổi cảnh, tốc độ khung hình và thiết bị đã đo. Không suy ra hiệu năng bản tích hợp từ bản mẫu.
4. Khi trạng thái tích hợp thay đổi, cập nhật PRD, roadmap và hướng dẫn đầu phiên. Giữ bản đã duyệt làm mốc lịch sử. Nếu có thay đổi định hướng sau này, ghi ngày và liên kết tới quyết định thay thế.
