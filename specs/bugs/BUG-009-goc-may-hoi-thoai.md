---
id: BUG-009
spec: SPEC-031
ac: AC-031-35
status: fixed
reported: 2026-12-18
---

# BUG-009 — Máy quay sát lưng khi mở lời kể

## Tái hiện

1. Chơi Bác sĩ đa khoa ở khung 1120 × 660, đi theo nhiệm vụ đến phần 5.
2. Kiểm tra thêm cảnh phỏng vấn của Chuyên viên nhân sự và cửa lớp 11A2.

## Mong đợi / Thực tế

Ở bàn khám, lưng bác sĩ che màn hình máy tính và đầu bị cắt khỏi hình. Trong phòng phỏng vấn, nhân vật biến mất do vách kính sau lưng. Gần cửa, máy quay có lúc nằm bên kia mép cửa so với người. Cần giữ tầm nhìn từ người chơi tới máy và tận dụng phía vai còn trống.

## Test tái hiện

`tests/spec-031/bug-009.test.mjs` dùng các cảnh thật cùng một góc tường dựng trong kiểm thử.

## Nguyên nhân

Máy chỉ thử lùi từ vai phải. Khi mở lời kể, góc xoay cố định không xét người hoặc vách ngăn sau vai. Tia lùi từ vai cũng có thể thông trong khi đoạn nối từ nhân vật đến máy cắt góc tường.

## Cách sửa

Thử hai vai và các hướng lệch khi bắt đầu hội thoại. Kiểm tra đường nhìn chéo lúc đi. AC-031-32 trước đây tìm lời gọi cameraBack ngay trong scene3d.ts nên báo lỗi sau khi chuyển phép đo sang hàm thuần. Kiểm tra cả chỗ gọi trong cảnh và tia lùi trong navigation.ts, kèm các phép thử hình học AC-031-35 và AC-031-36.
