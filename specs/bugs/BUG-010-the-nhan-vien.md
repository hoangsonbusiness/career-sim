---
id: BUG-010
spec: SPEC-031
ac: AC-031-37
status: fixed
reported: 2026-12-18
---

# BUG-010 — Thẻ nhân viên rời khỏi áo

## Tái hiện

Mở phần phỏng vấn ở nghề Chuyên viên nhân sự. Nhìn ngang theo cửa kính thấy dây và thẻ cách hẳn thân áo. Đối chiếu áo sơ mi ở phòng khám, thẻ có thể chìm vào áo.

## Mong đợi / Thực tế

Thẻ nằm ngay bên ngoài áo và hai nhánh dây đi từ vai xuống thẻ. Dây cũ thẳng đứng trong mặt phẳng cách xương ngực 0,201 m, kể cả khi áo ở độ sâu 0,138 m.

## Test tái hiện

`tests/spec-031/bug-010.test.mjs` đo trực tiếp bề mặt bốn mẫu GLB tại vị trí đeo thẻ.

## Nguyên nhân

Dùng chung độ sâu cho các áo có hình học khác nhau và hai thanh thẳng không theo đường cong của vải.

## Cách sửa

Đo lại các mốc vải trong hệ xương ngực. Hai nhánh dây bám theo đường cong từ vai xuống điểm treo thẻ của từng kiểu áo. Cùng mốc này xác định mặt sau của máy ảnh. Đã đối chiếu ảnh phỏng vấn khi đứng ngang.
