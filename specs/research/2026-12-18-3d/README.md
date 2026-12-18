# Kiểm thử bản 3D tích hợp ngày 18/12/2026

Đối chiếu [mẫu 11A2](../2026-12-17-lop-11a2/README.md) và [ADR-013](../../adr/ADR-013-3d-toan-bo-nghe.md). Ảnh dưới đây chụp trong Chrome từ bản xuất tĩnh chạy trên localhost.

## Chơi trọn ngày

Playwright mở một trang mới cho mỗi nghề ở 1120 × 660. Sau khi bấm bắt đầu, lượt kiểm tra xác nhận Three.js được chọn, bấm từng nhiệm vụ và chờ mở cảnh. Mỗi cảnh phải có thẻ “Ngoài đời thật” và có mục nguồn. Lượt chơi đi qua các trang thoại, chọn lời phê thứ nhất nếu có và bấm tiếp qua phần suy ngẫm. Màn kết phải liệt kê đúng tiêu đề và thứ tự trong kịch bản.

- **22/22 nghề, 154/154 phân đoạn** đến được màn tổng kết. Không có ngoại lệ trang hay lỗi console trong các lượt bình thường. Đã xem ảnh ở từng điểm đến. Kiểm tra này xác nhận mục nguồn xuất hiện, không đánh giá nội dung từng URL.
- **Sáu nghề dùng chung khung cửa** đã chơi lại đủ 42 phân đoạn sau BUG-011, gồm Đầu bếp, Dược sĩ, Giao dịch viên ngân hàng, Bác sĩ đa khoa, Giáo viên mầm non và Nhân viên logistics.
- **Giáo viên THPT** đi từ nhà qua [hành lang](hanh-lang.png), [lớp 11A2](bang-lop.jpg), lớp 10A5 và phòng giáo viên rồi [về nhà](buoi-toi.jpg). Đã thử phím V, đặt lại bằng R, đi tay, xoay sát tường và qua cửa.
- **Giả lập cảm ứng** bật giảm chuyển động, chạm dấu chỉ đường, mở [thẻ nguồn](nguon.png), chọn [lời phê thứ hai](loi-phe.png), bỏ qua phần suy ngẫm và đến [màn kết](tong-ket.png). Các khổ dọc đã thử gồm 320 × 568, 360 × 740 và 390 × 844. Khổ ngang gồm 568 × 320, 640 × 360 và 812 × 375. Chữ trên bảng lớp có phần nằm ngoài khung khi nhìn dọc. Nội dung đọc và lựa chọn có trên thẻ riêng.
- **Dự phòng 2D** thử riêng khi không tạo được WebGL và khi chủ động chặn tệp GLB nhân vật. Cả hai trường hợp đều có một canvas Phaser và mở được hai phân đoạn đầu. Lỗi tải có chủ đích chỉ xuất hiện trong phép thử mất tài nguyên.

## Đối chiếu hình ảnh

| Tình huống | Trước | Sau |
|---|---|---|
| [BUG-009](../../bugs/BUG-009-goc-may-hoi-thoai.md) · Máy quay ở phần 5 của Bác sĩ đa khoa | [Cắt mất đầu](ban-kham-truoc.jpg) | [Lùi qua vai còn trống](ban-kham.jpg) |
| [BUG-010](../../bugs/BUG-010-the-nhan-vien.md) · Dây đeo trong cảnh phỏng vấn | [Dây rời áo](phong-van-truoc.jpg) | [Dây theo thân áo](phong-van.jpg) |
| [BUG-011](../../bugs/BUG-011-cot-cua-kho.md) · Cột kho lạnh | [Cột chắn người](kho-truoc.jpg) | [Thấy cả hai người](kho-sau.jpg) |

## Hiệu năng quan sát được

Linux, Chrome 142.0.7444.175 headless, ANGLE OpenGL 4.6, AMD Radeon Vega 11 Graphics, canvas 1280 × 720. Đo riêng ở nghề Giáo viên THPT với cửa sổ Chrome mới, mức chất lượng tự động. Mỗi cột là một lượt chơi. Dùng thời gian giữa các callback `requestAnimationFrame` và hàm `summarize` của SPEC-035.

| Phép đo | Đang chạy kiểm thử khác | Không chạy build |
|---|---:|---:|
| Từ thao tác Bắt đầu tới trạng thái đi được | 2,357 s | 2,355 s |
| FPS trung bình khi đứng ở nhà trong 5,2 s | 60,0 | 59,6 |
| Từ nút cuối ở nhà tới khi nút nhiệm vụ ở trường mở lại | 190 ms | 190 ms |
| Khung dài nhất trong lần đầu chuyển sang trường | 367 ms | 317 ms |
| FPS trung bình từ khi bấm đến 11A2 tới khi mở lời kể, xấp xỉ 10 s | 50,9 | 56,1 |
| Phân vị 5% FPS trên đường tới 11A2 | 29,9 | 30,0 |

Còn một nhịp khựng ở lần đầu vào trường ngay cả khi không chạy build. Thời gian nút mở lại phản ánh trạng thái giao diện. Độ trễ giữa hai khung liên tiếp phản ánh phần người chơi nhìn thấy. Các số đo chỉ áp dụng cho cấu hình trên và không cho biết hiệu năng trên điện thoại thật.
