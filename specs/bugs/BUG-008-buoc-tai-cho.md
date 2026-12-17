---
id: BUG-008
spec: SPEC-031
ac: AC-031-24
status: fixed
reported: 2026-12-16
---

# BUG-008 — Đi tại chỗ và che nhân vật ở trường

## Tái hiện
Bấm nhiệm vụ tới lớp rồi đứng yên khi hội thoại mở. Quan sát chân và tán cây khi vừa tới trường.

## Mong đợi / Thực tế
Idle khi tới nơi, điểm xuất hiện thông thoáng. Hiện Walk tiếp tục, cây che và bảng đặt ngoài lớp.

## Test tái hiện
tests/spec-031/bug-008.test.mjs

## Nguyên nhân & cách sửa
Nhánh tự tương tác bỏ qua continueWalking. Dừng bước ở nhánh này và khi khóa điều khiển. Chỉnh vị trí đồ đạc theo lưới gốc.
