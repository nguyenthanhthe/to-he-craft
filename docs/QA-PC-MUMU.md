# Tò He Studio · Kiểm thử ngày 23/12/2026

## Kết quả

Kiểm thử đồng thời trên Chromium PC 1440 × 900 với SwiftShader và Chromium 110 trong MuMu Android 12. Màn hình MuMu có 1080 × 1920 pixel vật lý, vùng trang trong lần thử là 360 × 560 CSS pixel. Máy ảo nhận sự kiện chạm qua Chrome DevTools Protocol và nút Home qua ADB.

| Tình huống | Kết quả quan sát |
| --- | --- |
| Bật tiếng ngay trong intro, bỏ qua, tắt, bật lại và xem lại phim | Cả hai máy có tín hiệu ở đầu ra Web Audio, về 0 khi tắt |
| Phủ men, xoay mô hình, đổi ánh sáng | Cả hai vẽ dải sáng 3D, phát năm nốt với hai thành phần mỗi nốt. Khi tắt tiếng, chỉ hiệu ứng hình ảnh hoạt động |
| Làm mất và khôi phục WebGL bằng WEBGL_lose_context | Cả hai hiển thị thông báo, khôi phục và tiếp tục chỉnh tác phẩm |
| Nặn bằng cọ, lưu và mở lại | PC nhận 3 thao tác cọ, MuMu nhận 2. Cả hai khôi phục men, màu đặc và góc xoáy 4,75 radian |
| Bấm Home trong Thử thách, chờ 4 giây rồi mở lại Chromium | Trước sửa, bộ đếm giảm 59 → 55. Sau sửa, lần cuối giữ 58 → 58. AudioContext chuyển running → suspended → running |
| Nhào nhanh, nặn bằng nút hỗ trợ, chọn lời chào và giao hàng | Cả hai nhận thưởng và trở về màn chính. Mẫu thử đạt 1/3 sao, chưa kiểm chứng mọi công thức bằng thao tác tay |

Không có lỗi console, ngoại lệ trang hoặc phản hồi HTTP từ 400 trở lên trong hai lượt chạy cuối của cặp trình duyệt. Bộ kiểm tra bố cục riêng đã qua ở 1440 × 900 và 390 × 844. Kiểm tra bổ sung 12 ngôn ngữ ở chiều rộng 320 px đã phát hiện chữ tràn ở tiếng Đức và Bồ Đào Nha. Sau chỉnh sửa, không còn tràn ở các nút, tiêu đề và ô chọn trong màn chính và xưởng Tự do đã thử.

Tất cả 225 MP3 trong public/audio giải mã được với OfflineAudioContext trên Chromium PC và có tín hiệu ở kênh đầu. Chưa đánh giá loa vật lý, độ trễ Bluetooth, thiết bị iOS, điện thoại Android thật hay tải kéo dài nhiều giờ. Các số đo không chứng minh mọi thiết bị đều chạy không lỗi.

## Ảnh từ bản dựng

| Cảnh | Máy tính | MuMu |
| --- | --- | --- |
| Phủ men | [PC](showcase/paired-2026-12-23/pc-glaze.jpg) | [Android](showcase/paired-2026-12-23/mumu-glaze.jpg) |
| Đèn lồng và cọ | [PC](showcase/paired-2026-12-23/pc-lantern.jpg) | [Android](showcase/paired-2026-12-23/mumu-lantern.jpg) |
| Nhận thưởng | [PC](showcase/paired-2026-12-23/pc-delivery.jpg) | [Android](showcase/paired-2026-12-23/mumu-delivery.jpg) |

[Nút nghe tên Cá Chép bằng tiếng Việt trong giao diện tiếng Anh](showcase/paired-2026-12-23/mumu-voice.jpg)

## Chạy lại

Cần Node, Python với Playwright và Chromium, ADB và MuMu có Chromium hỗ trợ gỡ lỗi. Dùng riêng cổng 4923 trên máy ảo cho bản lưu kiểm thử. Script thêm tác phẩm thử và nhận xu tại địa chỉ này. Không dùng địa chỉ có dữ liệu chơi cá nhân. Tác vụ Home chuyển máy ảo về màn chính rồi mở lại com.android.chromium.

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
python -m http.server 4918 --bind 127.0.0.1 --directory out
```

Để máy chủ chạy và dùng cửa sổ PowerShell khác. Thay số hiệu máy ảo bằng giá trị thực tế từ MuMu nếu cổng ADB thay đổi.

```powershell
$env:MUMU_SERIAL = '127.0.0.1:16608'
adb connect $env:MUMU_SERIAL
adb -s $env:MUMU_SERIAL reverse tcp:4918 tcp:4918
adb -s $env:MUMU_SERIAL reverse tcp:4923 tcp:4918
adb -s $env:MUMU_SERIAL forward tcp:4921 localabstract:chrome_devtools_remote
# Mở http://127.0.0.1:4918/ ở một tab Chromium riêng trên MuMu
$env:QA_SCREENSHOT_DIR = $env:TEMP
python scripts/verify-paired.py
adb -s $env:MUMU_SERIAL forward --remove tcp:4921
adb -s $env:MUMU_SERIAL reverse --remove tcp:4923
python scripts/verify-web-ui.py
```

Nếu dùng Chromium cài riêng cho bài kiểm tra bố cục, đặt QA_CHROME thành đường dẫn tệp thực thi. Chỉ giữ chuyển tiếp 4918 khi còn dùng bản xem thử. Có thể gỡ bằng `adb -s $env:MUMU_SERIAL reverse --remove tcp:4918`.

## Giai đoạn 3 · QR và trình chiếu

Dùng bản tĩnh trong `out` sau khi build. Cần Python, Playwright với Chromium, OpenCV và Chrome MuMu đang mở trang thử ở 4918. Bài thử chuyển tạm tab này sang 4923 rồi trả lại địa chỉ ban đầu. Dùng tab thử không có lượt nặn dở. Mở một máy chủ PC thứ hai trên 4923 phục vụ cùng bản dựng để tách dữ liệu thử.

```powershell
python -m http.server 4923 --bind 127.0.0.1 --directory out
```

Ở cửa sổ khác, thay mã thiết bị nếu cần.

```powershell
adb -s 127.0.0.1:16608 forward tcp:4921 localabstract:chrome_devtools_remote
adb -s 127.0.0.1:16608 reverse tcp:4923 tcp:4923
python scripts/check-fair.py
```

Ảnh trong `build/fair`. Máy tính giải mã QR từ ảnh màn hình bằng OpenCV. Chrome MuMu nhận địa chỉ vừa giải mã qua ADB. Bài thử giữ lượt điện thoại khi PC đặt lại, gửi thao tác chạm nặn cá, đổi ngôn ngữ, kiểm tra dữ liệu PNG trước khi tải trên Android và tải thiệp thật trên PC. Vẫn cần thử máy chiếu, camera quét từ cuối phòng và lưu vào thư viện trên điện thoại thật.

## Giai đoạn 4.1 · Hai cá cùng màu

Giữ máy chủ tĩnh 4918, Chrome MuMu mở đúng http://127.0.0.1:4918/ và cổng CDP 4921 như trên. Cổng 4924 dành cho dữ liệu thử. Đóng lượt nặn còn dở trước khi đổi trang.

```powershell
adb -s 127.0.0.1:16608 reverse tcp:4924 tcp:4918
python scripts/check-carp-marks.py
```

Bài thử dừng nếu bộ sưu tập tại địa chỉ thử đã có dữ liệu. Không chạy song song với các script khác dùng cùng tab. Kiểm tra ảnh tại build/marks, đối chiếu cá kéo đuôi trái và phải, dấu vảy trên ảnh trước và sau khi mở lại. Trên PC thử hủy kéo trước nét thật. Trên MuMu mở bộ sưu tập từ màn hình QR. Để thử lại toàn bộ 22 mẫu, chạy riêng check-22.py sau bài này.
