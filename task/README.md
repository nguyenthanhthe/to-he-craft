# Bàn giao song song · Tò He 4.1 → 4.4

Mở [dashboard](../docs/HANDOFF.html) trên máy đã chuẩn bị bản sao. Toàn bộ các gói 4.2, 4.3, 4.4 và tiêu chuẩn UI 48px đã được tích hợp và kiểm chứng vào repo chính.

| Công cụ | Thư mục mở | Đầu ra | Trạng thái |
|---|---|---|---|
| Google Stitch | D:/Project/ToHe-Tasks-6fece8b/01-Stitch | Áp dụng trực tiếp chuẩn UI 48px/PC/mobile vào `src/studio/studio.css` | Đã tích hợp & kiểm tra ảnh |
| Gemini Web | D:/Project/ToHe-Tasks-6fece8b/02-Gemini | `task/gemini/CULTURE.md`, `SOURCES.md` (L01–L05 + 3 sổ nghề) | Đã tích hợp 4.2 |
| Antigravity | D:/Project/ToHe-Tasks-6fece8b/03-Antigravity | `HANDOFF/results/awakening.patch` (38,317 B) & `REPORT.md` | Đã tích hợp 4.3 & audit EGM |
| OpenCode Free | D:/Project/ToHe-Tasks-6fece8b/04-OpenCode | `HANDOFF/results/gift.patch` (28,964 B) & `REPORT.md` | Đã tích hợp 4.4 & audit EGM |
| Codex | D:/Project/ToHe-Tasks-6fece8b/05-Codex | `HANDOFF/results/FINAL-AUDIT.md` + ảnh bằng chứng PC & MuMu | Đã kiểm chứng sau tích hợp |

Stitch có ảnh trong references, Gemini có BRIEF.md riêng. Nếu dịch vụ không thể ghi xuống máy, lưu kết quả thủ công vào results của đúng công cụ. Không tải cả thư mục tổng hoặc checkout lên dịch vụ web.

Ba bản mã là clone độc lập tại 6fece8b, không có remote. Antigravity và OpenCode có lệnh python HANDOFF/export.py riêng. Mỗi lệnh chỉ xuất đúng nhóm tệp cho phép, bao gồm file mới. Codex đọc kết quả khi bốn bên đã xong. Không chạy kiểm thử ADB đồng thời trên cùng tab. Không phát hành tự động.
