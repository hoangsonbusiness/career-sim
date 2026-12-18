---
id: BUG-011
spec: SPEC-031
ac: AC-031-36
status: fixed
reported: 2026-12-18
---

# BUG-011 — Cột cửa kho chắn người và máy quay

## Tái hiện

Đi đến phần 5 ở bếp hoặc nhà thuốc. Sau khi đổi góc kể chuyện, một cột cửa nằm ngang tầm người chơi. Ở góc gần, cột che cả đầu nhân vật.

## Mong đợi / Thực tế

Hai cột là vật cản cao, người và máy chỉ được đi qua phần trống. Mô hình có cột nhưng bản đồ va chạm bỏ sót chúng. Tia kiểm tra ở AC-031-36 không phát hiện được vật che.

## Test tái hiện

`tests/spec-031/bug-011.test.mjs` kiểm tra cả hai cạnh và tâm cửa thật, cửa xoay 90 độ và tia nhìn ngang cột.

## Nguyên nhân

Tính kích thước vật cản chưa xét loại door. Đồng bộ kích thước và vị trí cột giữa vẽ hình và kiểm tra va chạm theo SPEC-031 R-5, R-7 và R-14.
