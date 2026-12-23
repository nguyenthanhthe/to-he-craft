# Tò He · Kế hoạch bản thi

Ưu tiên bản thi ULIS Hackathon, sau đó phát triển sản phẩm văn hóa quốc tế. Ngày nộp chưa được cung cấp. Giữ nhánh riêng, không tự chi phí, đẩy production hay cho Loop ghi đè thiết kế.

1. Kiểm tra tài sản, giấy phép và hiệu năng. Đã thử Sculta 0.4.7 (GPL-3.0-or-later) làm công cụ ngoại tuyến. Chạy `npm run art:lantern` để dựng, xuất GLB, ảnh xem trước và kiểm tra bằng Three.js. Chưa đo đối chứng Blender.
2. Mở đầu bằng tranh giấy Stitch và Motion. Phim tự chuyển cảnh rồi vào menu. Giữ nút bỏ qua riêng. Không bật bản thử intro 3D khi mở web hay khi xem lại.
3. Giữ camera trong gian hàng 3D. Mẹt bột, sổ đơn, sách văn hóa, giá trưng bày, hòm đồ, radio và địa cầu là điểm tương tác có điều khiển thay thế trên màn hình.
4. Nặn theo mẫu, theo hướng dẫn hoặc tự do. Từng tác phẩm có chuyển động thức tỉnh và âm thanh riêng. Giữ tương thích bản lưu.
5. Gánh Tò He vòng quanh thế giới kết hợp đơn hàng, ngoại ngữ, nghệ thuật dân gian và trao tặng. Âm thanh gồm nhạc dân gian, môi trường, thao tác nặn và chuyển nhạc theo cảnh.
6. Thử MediaPipe Hands tùy chọn, xử lý cục bộ khi có sự đồng ý. Kiểm tra độ ổn định và chuẩn bị demo.

Mỗi thay đổi quan trọng cần thử song song PC và MuMu theo [quy trình QA](QA-PC-MUMU.md), ghi FPS, thời gian tải, bộ nhớ, ảnh và lỗi. Mục tiêu 60 FPS trên PC và 30–60 FPS trên mobile. Không nghiệm thu nếu còn lỗi nghiêm trọng.

## Trạng thái ngày 23/12/2026

Đây là kế hoạch chính của bản thi. Sáu giai đoạn là trình tự phát triển. Theo quyết định mới nhất, dùng Stitch cho phần mở và Three.js cho gameplay. Tài liệu [DEMO-CRAFT.md](DEMO-CRAFT.md) chỉ mô tả một lượt chơi thử đã có. Ưu tiên xác minh giai đoạn 1 và 2 trước khi mở rộng gian hàng.

### 1 · Công cụ, tài sản và hiệu năng

- Đã kiểm tra metadata gói cài cục bộ. Sculta 0.4.7 ghi GPL-3.0-or-later. Three.js 0.187.0 ghi MIT. Sculta chạy ở bước dựng ngoại tuyến. Đây là thử nghiệm cho cảnh 3D đã tạm dừng.
- Chạy `npm run art:lantern` để dựng từ `assets/sculta/lantern.pipe`. Script đọc lại GLB bằng GLTFLoader, kiểm tra số mesh và kích thước trước khi chép vào `public/art/lantern.glb`. Bản thử có 9 mesh, 148.352 byte. Intro Stitch hiện tại không tải GLB.
- Chưa hoàn tất rà soát giấy phép toàn bộ kho hình và âm thanh, chưa đo FPS, bộ nhớ, thời gian tải trên thiết bị đích. Kết quả MuMu của phim cũ không đại diện cho phim mới.

### 2 · Phim Stitch tự chạy

Bản thử `OpeningFilm.tsx`, `soulShot.ts` và `villageFilm.ts` được giữ riêng. StudioApp chỉ gọi `CraftFilm.tsx` khi vào web và khi chọn xem lại. Không cần nhấn phát hay chạm để sang cảnh. Chạm vào tranh không làm mất đoạn đang xem. Có thể bỏ qua bằng nút hoặc bàn phím. Bật âm thanh là tùy chọn do trình duyệt hạn chế tự phát tiếng.

| Thời gian dự kiến | Cảnh |
| --- | --- |
| 0–2,10 giây | Tiến từ hồ sen vào cổng làng |
| 2,10–3,75 giây | Lùi khỏi kệ tò he |
| 3,75–5,45 giây | Nhìn chếch xuống mẹt bột |
| 5,45–7,40 giây | Cận tay vê bột đỏ, đốm sáng đầu tiên |
| 7,40–9,05 giây | Bám theo ánh sáng đến con giống bên mép mẹt |
| 9,05–10,70 giây | Ánh sáng hắt lên mắt nghệ nhân |
| 10,70–12,30 giây | Đặc tả món tò he trên tay |
| 12,30–16,70 giây | Lùi ra toàn gian hàng, vòng sáng, tiếng chuông khi bật âm và lời mời |

Bốn tranh gốc có chung phong cách. Kệ và toàn cảnh dùng hai góc nhìn của tranh nghệ nhân. Giải mã tranh tiếp theo trong khi giữ tranh cũ. Khi chuyển cảnh, lớp dưới vẫn đục trong lúc lớp trên hiện dần trong 520 ms. Màn hình dọc dùng nền mở rộng từ chính tranh. Chế độ giảm chuyển động giữ hình tĩnh, phim vẫn tự chuyển. Đồng hồ thực tế có thể dài hơn nếu tải tài sản chậm.

### Kiểm tra ngoại tuyến

Sau `npm run build`, chạy `python scripts/check-film.py` để kiểm tra cả tám cảnh tự chạy đến menu ở 960 × 540 và 390 × 844. Script kiểm tra lớp ảnh chuyển tiếp, bật/tắt/bật lại Web Audio trên lượt xem lại, phím Esc và bỏ qua khi giảm chuyển động. Ảnh mới nằm trong `build/cinema/stitch-*.jpg`. Chạy `python scripts/check-carp.py` để thử tiếp bàn nặn Three.js. Kết quả PC và MuMu qua ADB ở phần sau. Chưa nghe qua loa thật.

### Kiểm tra đồng thời qua ADB

Chạy `python scripts/check-paired-film.py --booth` sau khi thiết lập các cổng và tab Chromium theo [QA-PC-MUMU.md](QA-PC-MUMU.md). Dùng `--quick` để thử riêng gian hàng. Ảnh và số đo JSON nằm ở `build/paired-film/`. Bài thử dùng tab riêng của MuMu ở cổng 4923 để tách bộ nhớ khỏi bản xem thử 4918.

| Môi trường | Tự chạy | Phát lại | Nhịp khung hình ước tính | Tải trang |
| --- | --- | --- | --- | --- |
| PC Chromium SwiftShader 1440 × 900 | 16,770 s | 16,686 s | 54 / 56 FPS | 116 ms |
| MuMu Chromium 360 × 560 CSS px | 17,112 s | 17,277 s | 35 / 36 FPS | 717 ms |

Hai lượt ở mỗi máy đều đạt 8 cảnh, 7 lần chuyển có lớp nền đục, vệt sáng đi hết đường và quầng sáng xuất hiện. Không ghi nhận khung thiếu ảnh hoặc lỗi JavaScript. Lượt đầu tự vào menu, tín hiệu âm thanh bằng 0. Phát lại đã thử bật, tắt về 0 và bật lại bằng AnalyserNode ở đầu ra Web Audio. Số FPS tính từ requestAnimationFrame trong intro, không đại diện tốc độ dựng bàn nặn. Thời gian tải đo trên mạng nội bộ. Không suy ra chất lượng loa hay hiệu năng điện thoại thật.

#### Kiểm tra menu trước và sau khi phát hành

Chạy `python scripts/check-menu.py http://127.0.0.1:4918/` trên thư mục xuất rồi chạy lại với URL Pages. Bài thử tải lại trang với từng giá trị mặc định, Tết, Trung thu và Hội làng ở 1440 × 900, 390 × 600 và 320 × 560. Ảnh làng phải giải mã được và xuất hiện trong CSS thực tế. Giữ màu chữ và nút theo chủ đề. Không để chủ đề ghi đè tranh hoặc yêu cầu xóa dữ liệu người chơi.

### 3 · Gian hàng tương tác

Từ menu chọn **Ghé gian hàng**. Giữ lối nhanh vào Thử thách để trình diễn. `Booth.tsx` và `boothScene.ts` dùng một camera trực giao cho quầy. Mô hình và nút chữ dùng chung vùng nhấn. Bố cục 2 hàng trên PC, 3 hàng trên màn hình hẹp. Mất WebGL vẫn còn nút chữ.

- Mẹt bột mở Thử thách. Sổ đơn vào các đơn hàng tính giờ. Hòm đồ mở cửa hàng trong xưởng tự do.
- Sách văn hóa mở bộ sưu tập kiến thức. Giá trưng bày mở các bản lưu trên máy. Radio điều khiển âm thanh. Địa cầu mở danh sách ngôn ngữ.
- Đã thử cả bảy vùng nhấn trên PC và MuMu, thử quay lại, mở Chơi tự do và kiểm tra không có đồng hồ.

#### Chuyển cảnh hai chiều

Vào **Ghé gian hàng** và chọn mẹt bột, sổ đơn, hòm đồ hoặc một món đã lưu. Chơi tự do xuất phát từ mẹt bột. Nút quay lại đưa người chơi về vị trí ban đầu. Lối nhanh ngoài menu giữ nguyên. Chế độ giảm chuyển động bỏ qua toàn bộ đoạn di chuyển.

- `boothScene.ts` chiếu điểm 3D trên món đồ sang tọa độ màn hình bằng camera trực giao. `boothTravel.ts` dùng phép dời và phóng tương ứng trên lớp hiển thị của quầy, phối với khung bàn nặn. Hai camera riêng được giữ lại vì phép chiếu của bàn nặn là phối cảnh.
- Chờ khung bàn nặn đã vẽ, giữ nguyên khung đó và để trình duyệt ghép cảnh trong 840 ms khi vào, 690 ms khi ra. Thời gian chờ khởi tạo WebGL nằm ngoài hai mốc này. Giới hạn chờ 4,2 giây cho toàn bộ quá trình, sau đó hiện giao diện đích. Khi đang chơi, quầy được giữ ẩn và ngừng nhận thao tác.
- `python scripts/check-paired-film.py --booth --craft` kiểm tra đồng thời từ intro qua gian hàng, hai chiều của đơn hàng, Thử thách, cửa hàng và Chơi tự do. Kết quả trong `build/paired-film/*-trips.json`. Trường ms gồm cả thời gian nạp và dựng khung đầu. Trường steps đếm số mẫu có độ mờ giữa 0 và 1, flashes đếm số lần độ mờ đổi chiều ngoài dự kiến.

Kết quả lần chạy đồng thời với `--booth --craft` sau khi giữ lại quầy. Số liệu là một lượt trên mỗi cấu hình, bao gồm khởi tạo, không phải cam kết hiệu năng.

| Thiết bị | Vào cá chép | Về quầy | Số mẫu hòa hình vào / ra | Đảo chiều ngoài dự kiến |
| --- | --- | --- | --- | --- |
| PC SwiftShader | 2.667 ms | 767 ms | 22 / 25 | 0 |
| MuMu ADB | 2.450 ms | 817 ms | 20 / 21 | 0 |

Cả 8 lượt chuyển của mỗi máy đạt điều kiện có ít nhất 6 mẫu hòa hình và không đổi chiều. Các đường vào còn chờ dựng khung đầu. Thời gian lâu nhất là 2.833 ms vào Chơi tự do trên MuMu. Bài này chưa mở tác phẩm từ giá trưng bày, chưa đo trên điện thoại thật.

### 4 · Nặn theo hướng dẫn và thức tỉnh

- Lượt cá chép yêu cầu rê theo hướng dẫn ở đuôi và lưng. Vuốt trượt được thử lại. Chạm vào một điểm không thay được nét vuốt.
- `src/game/engine/awakening.ts` khai báo 22 câu nhạc năm nốt và tham số quay, nhấc, nghiêng cho các mẫu. Khi phủ men lần đầu trong một lượt hoặc gắn nón cho cá, chuyển động bám theo vệt sáng 1,45 giây. Không ghi tư thế động vào dữ liệu mẫu. Không tự phát lại khi mở một bản đã phủ men. Công cụ nặn, kéo và chế độ giảm chuyển động được ưu tiên.
- Bài thử cá chép kiểm tra đường sai, hai nét đúng, nón và 10 bộ dao động cho 5 nốt cùng lệnh vẽ vệt sáng. Kiểm thử logic bao phủ 22 mẫu. Chưa nghiệm thu hình và tiếng từng mẫu trên thiết bị thật.

### 5 · Gánh Tò He vòng quanh thế giới

- Bắt đầu bằng một đơn quà song ngữ Việt – Anh. Người chơi chọn lời chào, xem ý nghĩa của mẫu, nặn, tặng và mở lại món quà từ giá trưng bày. Ghi nguồn cho từng câu chuyện trước khi dịch thêm.
- Thử đổi ngôn ngữ giữa lượt, tải lại sau khi tặng và mở bản lưu cũ. Nghiệm thu khi không mất tiến độ, không thưởng hai lần và tắt âm có hiệu lực xuyên suốt lượt.
- Mở rộng lần lượt theo từng mẫu đã kiểm chứng. Kiểm tra chữ dài, bố cục phải sang trái và lời mời cuối phim ở từng ngôn ngữ.

### 6 · Điều khiển tùy chọn và tổng duyệt

- Thử nghiệm MediaPipe riêng sau khi luồng chạm ổn định. Chỉ mở camera khi người chơi chọn, xử lý trên máy và dừng luồng khi thoát. Thử từ chối quyền, mất dấu và quay lại thao tác chạm trong cùng lượt.
- Tổng duyệt từ tải lạnh đến trao cá chép trên PC, MuMu và điện thoại thật. Đo riêng intro và lượt nặn 60–90 giây, ghi FPS, bộ nhớ, thời gian vào xưởng và lỗi. Chạy lại khi giảm chuyển động và khi mất WebGL.
- Trước bản thi, đối chiếu tài sản và giấy phép, xác nhận hồ sơ với nhóm, lưu URL bản ổn định trước đó để quay lại nếu có lỗi. Hồ sơ sơ tuyển giữ nguyên.

## Thứ tự sau bản tạm

1. Hoàn tất kiểm kê tài sản và đo lại trên điện thoại thật. Ưu tiên cảnh cận và thời gian chờ khung đầu của xưởng.
2. Thử mở lại tác phẩm từ giá, kiểm tra đủ 22 chuyển động và âm thanh. Giữ đường vào nhanh cho demo cá chép.
3. Chạy trọn đơn quà song ngữ trước khi nhân rộng. Nếu camera làm chậm lượt chơi, giữ thao tác chạm làm đường trình diễn.
