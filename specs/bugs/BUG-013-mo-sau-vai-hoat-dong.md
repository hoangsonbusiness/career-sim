---
id: BUG-013
spec: SPEC-031
ac: AC-031-38
status: fixed
reported: 2026-12-18
---

# BUG-013 — Hình 3D nhòe sau vài hoạt động

## Tái hiện

Mở bản xuất tĩnh tại `/nghe/giao-vien-thpt/mot-ngay/` bằng Chrome, khung 1920 × 1080, DPR 1. Theo dõi width, height và clientWidth, clientHeight của canvas từ nhà vào trường. Khi tốc độ khung hình xuống dưới ngưỡng R-12, đọc lại bốn số trên.

## Mong đợi và thực tế

Cảnh giữ độ nét ban đầu khi khung nhìn không đổi. Trên AMD Radeon Vega 11, ảnh lúc ở nhà là 1920 × 1080. Khi vào 11A2, vùng vẽ chỉ còn 840 × 472 trong khi kích thước hiển thị vẫn là 1920 × 1080. Lớp chuyển cảnh đã về opacity 0 và canvas không có bộ lọc CSS.

## Test tái hiện

`tests/spec-031/bug-013.test.mjs` kiểm tra chuyển mức hiệu ứng, giới hạn độ phân giải, tỉ lệ màn hình và đường gọi trong vòng lặp vẽ.

## Nguyên nhân và cách sửa

Cơ chế tự hạ chất lượng đặt cùng giới hạn 840 × 640 cho cả GPU và renderer phần mềm. Ở 1080p chỉ còn 19% số điểm ảnh, sau đó trình duyệt phóng to cho đầy màn hình. Tách ngân sách điểm ảnh khỏi mức hiệu ứng theo ADR-015.

## Kết quả kiểm tra

Chơi lại từ đầu qua bảy hoạt động trên cùng GPU, cùng khung 1920 × 1080. Bản cũ hạ xuống 840 × 472 từ hoạt động thứ hai tới cuối. Bản sửa giữ 1920 × 1080 ở cả bảy điểm và tới màn tổng kết. Khi giới hạn nhịp vẽ ở nửa tần số màn hình rồi đổi cửa sổ qua 1366 × 768, 390 × 844 và trở về 1920 × 1080 ở DPR 1, kích thước vùng vẽ luôn khớp khung hiển thị.

[Ảnh bảng 10A5 trước và sau khi sửa](../research/2026-12-18-3d/bug-013-10a5.png). Hai ảnh được cắt cùng tọa độ, giữ nguyên tỉ lệ. Nửa trên là bản cũ, nửa dưới là bản sửa.
