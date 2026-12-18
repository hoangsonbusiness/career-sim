# ADR-015 — Giữ độ phân giải 3D khi hạ hiệu ứng

Ngày 18/12/2026, theo [BUG-013](../bugs/BUG-013-mo-sau-vai-hoat-dong.md).

## Bối cảnh

Một lần chậm khi có nhiều học sinh và bàn ghế khiến chữ trên bảng bị nhòe đến hết ngày. Đổi kích thước vùng vẽ cũng làm mất nội dung bộ đệm ngay sau khung vừa vẽ.

## Phương án và quyết định

Giữ nguyên tiêu chí 120 khung của SPEC-031. Khi chậm, tắt bóng động và bỏ ánh sáng môi trường từ ảnh bầu trời. Không đổi kích thước vùng vẽ trong bước hạ hiệu ứng. Khôi phục độ phân giải sau mỗi đoạn chậm sẽ làm độ nét dao động, còn tắt hoàn toàn việc giảm tải dễ gây giật.

## Hệ quả

Giữ giới hạn ban đầu của từng loại renderer để tránh tăng tải với máy dùng CPU vẽ hình. Trên GPU, chế độ giảm hiệu ứng cần vẽ nhiều điểm hơn bản cũ. Đo lại ở hành lang, lớp học và lúc về nhà. Mọi nghề sử dụng cùng quy tắc.
