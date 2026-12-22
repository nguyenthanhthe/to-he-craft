# Tò He Craft · Quà hội làng

Tài liệu lượt chơi thử thuộc giai đoạn 4. Theo thứ tự phát triển trong [CINEMATIC-PLAN.md](CINEMATIC-PLAN.md).

Quyết định ngày 23/12/2026, nhánh `craft/sculta-cinematic`. Chưa có hạn chót cụ thể. Mốc 60–90 giây là thời lượng nhắm tới cho một lượt trình diễn, không phải đồng hồ ép người chơi hoàn thành.

## Định hướng và phạm vi

Tò He Craft là xưởng nặn tò he 3D trên web. Người chơi khám phá văn hóa Việt Nam qua việc chọn bột, nặn, trang trí rồi giữ lại món quà của mình. Ngôn ngữ giúp hiểu thao tác và câu chuyện. Không đưa bài kiểm tra từ vựng vào lượt này.

Đây là hướng phát triển thử nghiệm cho buổi trình diễn web và intro. Chưa có xác nhận của BTC ULIS Hackathon 2026 về việc đổi đề tài. Giữ nguyên hồ sơ sơ tuyển, mã cũ và mọi mốc quay lại Nuance. Chưa xác định được tên nhánh hay đường dẫn Nuance từ checkout hiện tại. Không dùng bản thử này thay cho hồ sơ đã nộp. Không tự mở localhost, push, deploy hoặc chạy thêm agent khi chưa được yêu cầu.

## Kịch bản trình diễn khoảng 80 giây

| Thời điểm | Việc người chơi làm | Điều cần nhìn thấy |
| --- | --- | --- |
| 0–14 giây | Xem phim Stitch tự chạy từ cổng làng đến gian hàng | Ánh sáng hội tụ trên món tò he. Câu hỏi “Bạn sẽ nặn tò he tặng ai?” dẫn vào xưởng. Nút Bỏ qua hoặc Esc để vào ngay. |
| 14–24 giây | Chọn Thử thách rồi chọn màu quả gấc | Bột đổi màu ngay trên khay. Thử màu khác trước khi nhào nếu muốn. |
| 24–38 giây | Giữ chuột hoặc ngón tay, rê tròn trên bột tới ít nhất 80% | Bột biến dạng, phần trăm tăng, nút Tạo hình cá mở. Đổi màu sẽ bắt đầu nhào lại. |
| 38–51 giây | Chọn Tạo hình cá, vuốt theo nét gợi ý rồi thả. Đổi VI sang EN sau nét đầu và vuốt thêm một nét | Hình cá hiện dần. Nét đã làm được giữ nguyên. Chạm một điểm không thay được nét vuốt. |
| 51–60 giây | Xoay cá rồi chọn Attach the hat | Cá đã có que tre. Người chơi gắn nón lá. Ánh sáng chuyển sang sắc vàng. |
| 60–80 giây | Đổi về VI, đọc Quà hội làng, xoay và lưu | Câu chuyện giải thích vì sao cháu làm chiếc nón cho cá. Về làng, chạm ảnh cá để mở lại trong Chơi tự do. |

Đoạn kể là truyện ngắn sáng tác cho mẫu cá, không phải tư liệu lịch sử. Người dẫn có thể đọc thành tiếng. Nếu muốn nghe hiệu ứng ngay từ phim, bật âm thanh bằng thao tác người dùng. Trình duyệt có thể chặn âm thanh khi vừa mở trang.

## Ghi chú kỹ thuật

- `src/studio/CraftFilm.tsx` dùng lại bốn khung Stitch, Motion và hiệu ứng ánh sáng. Năm cảnh tự nối tiếp đến menu. Three.js bắt đầu ở bàn nặn. Câu hỏi cuối có bản Việt và Anh.
- `src/studio/StudioApp.tsx` tải `CarpDemo` khi vào Thử thách bằng VI/EN. Đơn hàng tính giờ có nút riêng. Các ngôn ngữ còn lại giữ đường vào thử thách cũ. Chuyển sang ngôn ngữ khác khi đang nặn cá sẽ dùng tiếng Anh cho phần chữ mới ngoài VI/EN.
- `src/studio/CarpDemo.tsx` dùng lại mô hình carp, bảng màu, GameBenchCanvas, bộ xử lý nét và âm thanh hiện có. Không chấm điểm trong bài đầu. Vuốt ít nhất 18 px và bám theo hướng dẫn. Kéo lệch sẽ hiện gợi ý thử lại, giữ nguyên nét trước. Mẫu có sẵn quyết định hình cuối. Hai nét điều khiển tiến trình tạo hình, không lưu hình học riêng của từng nét.
- `manualOnly` trên GameBenchCanvas chỉ ẩn nhào nhanh ở bài này. Trạng thái nằm trong component khi đổi ngôn ngữ. Rời xưởng trước khi lưu hoặc tải lại trang sẽ mất lượt đang làm.
- Lưu dùng `saveStudioKeepsakeWithStatus` cho ảnh và dữ liệu mẫu trong bộ nhớ trình duyệt. Lỗi lưu có thông báo và cho thử lại. Việc lưu không công khai tác phẩm. Mở lại bằng xưởng tự do hiện có, không giới hạn thời gian.

## Kiểm tra lại

Chạy tại thư mục gốc, dùng Python có Playwright và Chromium đã cài. Không cần máy chủ web.

```sh
npm test
npx tsc --noEmit
npm run lint
npm run build
python scripts/check-film.py
python scripts/check-carp.py
```

Kết quả phiên này đạt 105/105 kiểm thử, TypeScript, lint và build tĩnh. Script chặn mạng, trả tệp từ `out/` cho địa chỉ giả lập, dùng Chromium SwiftShader. Hai lượt 1366 × 768 (chuột, VI → EN → VI) và 390 × 844 (mô phỏng cảm ứng, EN → VI → EN) đều hoàn tất. Có kiểm tra phim tự kết thúc, xem lại và bỏ qua, đổi tiếng sau nét đầu, câu chuyện, lưu, mở lại và không có đồng hồ trong Chơi tự do. Ảnh đối chiếu nằm tại `build/carp/` sau mỗi lần chạy.

Chưa đo thời lượng với người chơi mới. Chưa nghe thử loa, đo FPS trên máy trình chiếu, thử điện thoại thật hoặc xác minh đường quay lại Nuance. Trước khi trình diễn, thử trên thiết bị sẽ dùng, kiểm tra tiếng khi mở mới và khi xem lại, đo từ lúc tải trang tới lúc lưu rồi mở lại ảnh. Không suy ra hiệu năng thiết bị từ SwiftShader.
