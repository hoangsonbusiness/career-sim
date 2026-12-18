---
id: BUG-012
spec: SPEC-038
ac: AC-038-04
status: fixed
reported: 2026-12-18
---

# BUG-012 — Điện thoại ở xa tai

## Tái hiện

Nhấc máy khi mẹ Linh gọi ở cảnh 6. Góc nhìn sau vai cho thấy bàn tay giơ ra bên phải.

## Mong đợi / Thực tế

Điện thoại phải được đưa lên tai. Ở bản thử đầu, lòng bàn tay cách xương đầu hơn 0,5 m.

## Test tái hiện

`tests/spec-038/bug-012.test.mjs` đo tâm điện thoại trong hệ tọa độ đầu trên khung xương của cô Minh khi nhận cuộc gọi.

## Nguyên nhân

Góc gập khuỷu tay chưa tính hướng xương cánh tay trong tư thế nghỉ của MakeHuman. Chỉnh đồng thời vai, khuỷu, cổ tay và hướng đạo cụ.
