---
id: BUG-006
spec: none          # next.config.mjs thuộc SPEC-003 (owns), nhưng đây là lỗi của Next.js tự sửa file tài liệu của repo
ac: "MỚI: chưa có AC — hành vi do framework tự thêm, không do code của repo (xem Ghi chú)"
status: fixed
reported: 2026-11-08
---

# BUG-006 — `next dev` tự chèn block lạ vào `AGENTS.md`

## Tái hiện
1. `git status` sạch.
2. Chạy `npm run dev` (Next.js 16.4.4, Turbopack).
3. Log in ra: `✓ Generated AGENTS.md for AI agents. Set agentRules: false in next.config to disable.`
4. `git status` → `M AGENTS.md`, diff là một khối `<!-- BEGIN:nextjs-agent-rules -->` được thêm vào cuối file, nói về "This is NOT the Next.js you know".

## Mong đợi / Thực tế
- Mong đợi: chạy dev server không sửa file nào trong repo.
- Thực tế: `AGENTS.md` — file **luật làm việc** của dự án, do con người viết và đã có nội dung riêng — bị framework ghi thêm, làm bẩn cây làm việc ngay khi chỉ chạy dev.

## Nguyên nhân
Next.js 16 có tính năng "agent rules": khi `next dev` khởi động, nó ghi/khôi phục một khối hướng dẫn vào `AGENTS.md` ở thư mục gốc dự án. Tính năng bật mặc định.

## Cách sửa
Đặt `agentRules: false` trong `next.config.mjs` (đúng như thông điệp của Next gợi ý). Đây là cấu hình của dự án, ghim trong repo, nên không phụ thuộc biến môi trường hay máy dev.

## Test tái hiện
`tests/tooling/bug-006.test.mjs`: đọc `next.config.mjs` phải có `agentRules: false`, và `AGENTS.md` không được chứa `nextjs-agent-rules`. Test này chặn việc bật lại tính năng (kể cả khi ai đó nâng version Next).

## Ghi chú
Đây không phải lỗi logic của repo mà là tác dụng phụ của framework lên tài liệu dự án. Vẫn ghi thành BUG vì nó (a) làm bẩn cây làm việc, (b) có thể ghi đè nội dung luật của dự án, và (c) cần một test để không tái diễn khi nâng Next.
