# DESIGN SPECIFICATION & ANTI-SLOP MANIFESTO — TÒ HE
<!-- Impeccable Design Layer: System Tokens, Aesthetic Voice, Anti-Patterns, Motion, Tactile Guidelines -->

## 1. Triết lý Thiết kế: Swiss Bento meets Vietnamese Folk Craft
Thiết kế của **Tò He** là sự giao thoa độc đáo giữa:
- **Hồn thủ công dân gian Việt Nam (Folk Craft Soul):** Tinh thần tạo hình tò he — mộc mạc, đậm chất văn hóa, ấm áp, giàu sắc thái cảm xúc.
- **Cấu trúc Hiện đại Swiss Bento (Swiss Precision Grid):** Bố cục dạng khay Bento chuẩn xác của Thụy Sĩ — rõ ràng, tối giản, phân tầng trật tự, tập trung cao độ vào nội dung học tập.

---

## 2. Hệ Thống Token Thiết Kế (Design Tokens)

### 2.1. Bảng Màu Ngữ Nghĩa (Color Palette)
- **Nền giấy dó ấm (Paper Ground):** `#F7F5EE` (Tạo cảm giác như mặt giấy thủ công ấm áp, bảo vệ mắt khi học lâu).
- **Mực in tương phản cao (Ink Text):** `#0F172A` (Slate 900 — Tương phản tối ưu theo tiêu chuẩn WCAG AAA trên nền giấy).
- **Màu phụ & Viền (Muted & Borders):** `#475569` (Slate 600) và viền `#E2DFD5`.
- **Đỏ son Tò He (Primary Accent):** `#E11D48` (Rose 600 — Sắc son rực rỡ của bột tò he truyền thống).
- **Xanh học thuật Festival (Academic Accent):** `#1D4ED8` (Blue 700 — Tượng trưng cho tri thức và chiều sâu ngôn ngữ).
- **Xanh lục hoàn thành (Success Green):** `#059669` (Emerald 600) và nền `#ECFDF5`.

### 2.2. Hệ Thống Kiểu Chữ 3 Lớp (Typographic Hierarchy)
1. **Tiêu đề & Thương hiệu:** `Fraunces` (Editorial Serif — kiểu chữ có chân cổ điển sang trọng, tạo cảm giác văn chương biên tập).
2. **Nội dung giao diện:** `Plus Jakarta Sans` (Humanist Geometric Sans — sắc nét, dễ đọc trên mọi kích thước màn hình).
3. **Chỉ số, IPA & Mã số:** `JetBrains Mono` với thuộc tính `tabular-nums` (Cố định độ rộng chữ số, không bị nhảy giật khi hiển thị điểm hoặc đồng hồ đếm giây).

---

## 3. Bản Tuyên Ngôn Chống Giao Diện AI-Slop (Anti-Slop Invariants)

Mọi thành phần giao diện được xây dựng cho Tò He PHẢI tuân thủ các quy tắc sắt sau:

| Hiện tượng AI-Slop (CẤM) | Chuẩn mực Tò He & Impeccable (BẮT BUỘC) |
| :--- | :--- |
| **Default Font Slop:** Mặc định dùng Inter, Roboto hoặc Arial không qua tinh chỉnh. | Sử dụng bộ 3 font có chủ đích: `Fraunces` + `Plus Jakarta Sans` + `JetBrains Mono`. |
| **Purple/Cyan Gradient Slop:** Nền dải màu tím xanh neon công nghiệp tối tăm hoặc phát sáng mờ. | Nền giấy dó ấm `#F7F5EE` sạch sẽ, sáng rõ, kết hợp sắc đỏ son `#E11D48` và xanh `#1D4ED8`. |
| **Card-in-card Hell:** Lồng thẻ trong thẻ vô tội vạ tạo cảm giác bí bách. | Cấu trúc **Bento khay đơn tầng (`.bento-card`)**, chia ngăn khoa học bằng đường viền mảnh `1px solid #E2DFD5`. |
| **Low Contrast Grey-on-Grey:** Dùng chữ màu xám nhạt khó đọc. | Mọi chữ hiển thị phải đạt độ tương phản tối thiểu **4.5:1 (WCAG AA)**, ưu tiên **7:1 (WCAG AAA)**. |
| **Emoji Icon Laziness:** Dùng icon cảm xúc emoji (😀, 🚀, 📚) làm nút bấm giao diện. | **100% SVG Lucide Icons**, đường nét `stroke-width: 2px`, tỉ lệ đồng nhất `16px / 20px / 24px`. |
| **Flat Clickless Void:** Nút bấm phẳng lì, rê chuột không có cảm giác gì. | Nút bấm **Tactile 3D (`.tactile-btn`)**: viền dày, bóng đáy 3px, khi click thụt xuống 2px tạo cảm giác cơ học thật. |

---

## 4. Quy Chuẩn Đa Giác Quan (Sensory Guidelines: Motion & Audio)

### 4.1. Quy chuẩn Chuyển động (Motion with Framer Motion)
- **Tốc độ:** Micro-interactions không vượt quá **250ms**.
- **Tính chất:** Sử dụng mô phỏng vật lý lò xo (Spring Physics) với `damping: 24, stiffness: 300` thay vì chuyển động tuyến tính thô.
- **Khả năng tiếp cận:** Luôn hỗ trợ `prefers-reduced-motion` cho người dùng nhạy cảm với chuyển động thị giác.

### 4.2. Quy chuẩn Âm thanh (Tactile Earcons)
- Âm thanh phản hồi xúc giác phải ngắn gọn (dưới 150ms).
- Luôn có nút bật/tắt âm thanh (Mute Toggle) và ghi nhớ lựa chọn của người dùng trong bộ nhớ trình duyệt (LocalStorage).
- Âm sắc mô phỏng chất liệu tự nhiên: gỗ, tre, gốm sành, chuông đồng, không dùng âm thanh điện tử chói tai.
