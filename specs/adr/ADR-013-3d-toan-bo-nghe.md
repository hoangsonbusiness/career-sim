# ADR-013 — Thế giới 3D theo mẫu 11A2 cho toàn bộ nghề

Ngày 18/12/2026, anh Son yêu cầu bỏ hoàn toàn cảnh 3D cũ và dùng hướng [ADR-011](ADR-011-chuan-3d-11a2.md) cho tất cả nghề. Thay các quyết định sa bàn trong ADR-006 và ADR-010. Giữ [ADR-012](ADR-012-nhap-vai-theo-kich-ban.md).

## Phương án và quyết định

- Đổi góc máy trên lưới cũ không giải quyết được tỷ lệ, lối qua cửa, chuyển động chéo và khoảng trống cho vai.
- Nhúng mẫu độc lập vào iframe sẽ mất liên kết nhiệm vụ, lời phê, nguồn và cơ chế dự phòng.
- Chọn một cảnh Three.js thay hẳn renderer 3D cũ. Dùng cùng thước mét cho hình học và va chạm, bộ xương MakeHuman từ nguồn CC0 của mẫu, chất liệu Poly Haven và ánh sáng theo giờ. Tái dựng đồ đạc cho người có tỷ lệ tự nhiên. Môi trường, vị trí người, công việc, trang phục do dữ liệu quy định. Mã dựng cảnh chỉ biết bộ phận kiến trúc và loại dụng cụ. Cùng một phòng vẫn dùng được cho nhiều nghề.

Bản đồ và NPC giữ mã định danh. Mỗi việc có điểm đứng và điểm nhìn riêng, gắn với mã phân đoạn. Tìm đường và tránh vật theo mét trong 3D, còn Phaser giữ BFS theo ô. Hai đường dùng chung GameHandle, dòng nhiệm vụ, diễn tiến, lựa chọn, suy ngẫm và nguồn. Hình ảnh 3D dùng khung rộng khi chơi. Chỉ nạp Three.js và mô hình khi bắt đầu. Nếu khởi tạo lỗi hoặc không có WebGL2, chuyển về 2D.

## Hệ quả và kiểm thử

Dữ liệu 3D nhiều hơn bản thu nhỏ. Hạn chế số lượt vẽ bằng ghép hình tĩnh theo vật liệu, instancing nội thất, chỉ vẽ người trong tầm nhìn. Kiểm tra tệp, tuyến đi, ngân sách và giấy phép trước build. Chơi ở hai khổ màn hình, thử đổi bản đồ, kéo sát tường, giảm chuyển động và mất tài nguyên. Đo riêng tải, chuyển cảnh và FPS trong bản xuất tĩnh.

Cập nhật các kiểm thử đã sai theo yêu cầu mới. SPEC-031 thay các tọa độ bàn ghế theo ô, góc máy cố định, ánh sáng sa bàn, tên clip và tệp Kenney bằng tuyến mét, khung xương, kiểm tra dừng chân và tia chắn thực. SPEC-034 chuyển phép đặt nội thất và dự toán lượt vẽ sang thước mét. SPEC-036 đổi bộ dựng Blender và kiểm tra lại kích thước cùng cách dùng của nội thất mới. SPEC-037 tách tìm đường liên tục khỏi BFS, vẫn kiểm nút chung, trạng thái khóa, đường trống và tự mở việc. Không giữ tài nguyên cũ trong bản build để phục vụ kiểm thử. Mẫu 11A2 độc lập được giữ nguyên làm mốc đối chiếu.
