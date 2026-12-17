# Bản mẫu 3D lớp 11A2 được duyệt ngày 17/12/2026

Anh Son đã duyệt hướng hình ảnh của bản chạy ở cổng 3001. Dùng mẫu này để đối chiếu tỷ lệ người trưởng thành, góc nhìn thứ ba sau vai, chuyển động khi đi bộ, ánh sáng và vật liệu trong trường THPT Việt Nam.

Bản mẫu độc lập có một giáo viên và tuyến hành lang tầng 2 đến lớp 11A2. Ứng dụng chính với bảy phân đoạn vẫn chạy riêng. Tệp nén bao gồm mã mẫu, tài nguyên hiển thị, giấy phép và kiểm tra di chuyển.

## Hình ảnh đối chiếu

Xem [quyết định ADR-011](../../adr/ADR-011-chuan-3d-11a2.md) trước khi triển khai. Ba ảnh dưới đây chụp từ bản thử trong Chrome. Bản mẫu và ứng dụng chính có thể chạy ở các cổng khác nhau.

| Hành lang và góc máy sau vai | Tỷ lệ nhân vật | Phòng học |
|---|---|---|
| [![Góc nhìn sau vai](hanh-lang.png)](hanh-lang.png) | [![Giáo viên](giao-vien.png)](giao-vien.png) | [![Bảng và bàn ghế lớp 11A2](lop-hoc.png)](lop-hoc.png) |

## Mở lại trên máy

Chạy từ thư mục gốc của repo trên Linux. Dùng cổng khác nếu 3001 đang bận. Bản giải nén nằm trong thư mục tạm riêng, có thể tạo lại qua các phiên.

```sh
set -e
cd specs/research/2026-12-17-lop-11a2
sha256sum -c SHA256SUMS
dest=$(mktemp -d)
unzip -q lop-11a2-3d.zip -d "$dest"
node "$dest/test.mjs"
python3 -m http.server 3001 --bind 127.0.0.1 --directory "$dest/demo"
```

Mở [bản mẫu](http://127.0.0.1:3001/), bấm **Đi tới lớp** hoặc dùng WASD. Kéo chuột để nhìn quanh, nhấn V để đổi góc máy và R để về điểm xuất phát. Xem nguồn tài nguyên trong `demo/CREDITS.txt` và `demo/THREE-LICENSE.txt`.
