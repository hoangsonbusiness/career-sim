# ADR-010 — Cảnh thu nhỏ và chuẩn bị bản đồ

> **Cập nhật ngày 17/12/2026.** [ADR-011](ADR-011-chuan-3d-11a2.md) thay thế hướng mỹ thuật cũ cho các cảnh 3D tiếp theo. Giữ tài liệu này để tra cứu quyết định kỹ thuật tại thời điểm viết.

## Bối cảnh
Nội thất đơn sắc và tường dày làm phòng khó đọc. Lần đầu vào trường có khung trễ dù đi bộ ổn định.

## Phương án và lựa chọn
Giữ Three.js, Blender, lưới, instancing và giới hạn GLB hiện có. Dùng màu đỉnh và vát cạnh thay cho nhiều vật liệu con. Tạo vân sàn và bóng tiếp xúc tại chỗ, tránh thêm lượt hậu kỳ toàn màn hình. Thêm cấu hình ghế và ánh sáng lúc trở về ở cấp bản đồ để dùng chung giữa các nghề.

Nạp tài nguyên trong mount, ưu tiên cảnh đầu, chuẩn bị sẵn nhóm đối tượng bản đồ. Cách này giữ được đường dự phòng Phaser khi thiếu GLB. Tách việc làm nóng khung hình khỏi lúc đổi bản đồ.

## Hệ quả
Giữ nhiều đối tượng hơn trong bộ nhớ, phải giải phóng cùng renderer. Đo cả thời gian vào game lẫn chuyển cảnh. Bản mẫu chỉ có hai bản đồ, cần đo lại bộ nhớ khi tăng số lượng.
