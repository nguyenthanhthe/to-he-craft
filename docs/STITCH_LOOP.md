# Tò He Studio · Hướng dẫn Stitch Loop

## Phạm vi

Workspace `f2c6a00d-321c-47a8-bcfd-3ace16729bfa` nhận một bản ghi kỹ thuật có tên nguồn `tohe-studio-local-qa`. Mỗi lần gửi thông thường cập nhật context `dc78f57b-be6f-42b5-9136-369e3f641ecf`. Bản ghi này chỉ phản ánh máy chạy lệnh. Không suy diễn số người chơi, mức độ yêu thích, lỗi ngoài thực tế hay tốc độ trên thiết bị thật từ kết quả đó.

## Thiết lập và vận hành

Chạy từ thư mục gốc bằng Node 20 trở lên. Môi trường đã kiểm tra dùng Node 24 và Stitch CLI 0.14.2. Trên Windows, script gọi điểm vào Node của bản npm toàn cục trong `%APPDATA%/npm` để giữ nguyên JSON qua PowerShell. Nếu đổi npm prefix cần cập nhật đường dẫn trong script. Trên Linux dùng `stitch` trong PATH.

```powershell
stitch --version
# Chỉ cài khi thiếu
npm install -g @google/stitch
stitch enable loop
stitch agent-skills add
stitch status --json
stitch config set workspace f2c6a00d-321c-47a8-bcfd-3ace16729bfa
stitch status --flow=loop --json
```

Nếu chưa xác thực, hỏi chủ tài khoản trước khi mở trình duyệt bằng `stitch login`. Máy chạy nền có thể nhận `STITCH_API_KEY` từ kho bí mật. Không ghi khóa vào repo, đối số lệnh hay log. Không đưa toàn bộ kết quả status vào context.

```powershell
npm run build
npm run stitch:loop
node scripts/stitch-loop.mjs --send
stitch get context dc78f57b-be6f-42b5-9136-369e3f641ecf --json
```

1. Build tạo `out/index.html`. Script không tự build. Nếu tệp thiếu, dừng và kiểm tra build. Đối chiếu trường modified để nhận ra bản xuất cũ.
2. Lệnh mặc định lấy schema, chạy bộ test và kiểm tra ảnh, in dữ liệu rồi dừng sau dry run. Lệnh gửi cũng luôn thực hiện lại bước kiểm tra này. Dùng Node trực tiếp khi truyền cờ vì một số bản npm.ps1 nuốt cờ sau dấu phân cách.
3. Chỉ `--send` mới ghi dữ liệu. Chạy `node scripts/stitch-loop.mjs --create` để thử tạo context riêng. Thêm `--send` sẽ tạo bản ghi mới, không tự đổi ID cập nhật. Không dùng chế độ tạo mới trong lịch định kỳ.
4. Đọc lại context và đối chiếu collectedAt, checks và files. Nếu mất mạng sau khi gửi, đọc lại trước khi thử lại. Lỗi xác thực, schema, timeout hoặc thiếu tệp cần được xử lý tại máy chạy. Một kiểm thử trả mã khác 0 vẫn được báo trong snapshot và lệnh kết thúc với mã lỗi.

## Quy tắc chạy nền

Script chạy một lần rồi thoát. Chưa bật lịch trên máy hoặc CI. Để cập nhật định kỳ, dùng một tác vụ sau build thành công trên nhánh tin cậy, đặt thư mục làm việc tại gốc repo và chạy lệnh gửi trên. Chỉ cho một lần chạy tại một thời điểm. Giới hạn quyền của tài khoản, tắt tác vụ khi cần dừng đồng bộ. Không cấp khóa cho mã từ PR chưa duyệt. Loop có thể phân tích dữ liệu gần nhất khi máy tắt nhưng sẽ không có số liệu mới nếu không có máy chạy script.

| Được phép | Giới hạn |
| --- | --- |
| Thu mã thoát hai lệnh kiểm tra, thời điểm UTC, đường dẫn tương đối, số byte và mốc sửa của sáu tệp cố định | Không đọc nội dung HTML, ảnh, log, SQL, hội thoại, phân tích hành vi, localStorage, bản lưu, ảnh người chơi, token hay URL chia sẻ để gửi |
| Phân tích lỗi, đề xuất cách tái hiện, viết đề nghị thay đổi có ảnh trước và sau | Không tự thay thiết kế, ghi đè tranh gốc, sửa luật tính điểm, bỏ kiểm thử, merge, push hoặc triển khai |
| So sánh bản dựng với hình tham chiếu, kiểm tra tràn màn hình, khả năng đọc và thời gian tải | Không tự tải ảnh chụp, tài liệu hay mã nguồn lên. Mở rộng luồng dữ liệu cần xác định trường, quyền truy cập, thời gian lưu và sự đồng ý trước |

Các giới hạn biên tập là hướng dẫn cho người vận hành và agent. Script chỉ thực hiện việc gửi theo danh sách trường trên. Nó không thay đổi quyền của các kết nối GitHub hoặc các Loop khác trong workspace.

## Bảo toàn mỹ thuật

Mốc đối chiếu là `docs/showcase/landing-v6.png`. Giữ mái hiên, đèn lồng, mẹt tre và biển gỗ. Bảo toàn hai chế độ chơi, từ điển văn hóa, ngôn ngữ, âm thanh, dữ liệu lưu và bàn nặn Three.js. Không dùng tranh thay thế dạng hình học sơ sài, chữ nằm trong ảnh, ảnh chụp tay người hay nền trắng khi chuyển cảnh.

Bốn tranh lấy từ dự án Stitch `11673422221021147263`, thư mục images. Bản JPG gốc ở `assets/stitch`. AVIF ở `public/art` dùng Sharp quality 70, giữ nguyên khung 1376 × 768. Tám ảnh ngang và dọc cũ trong manifest vẫn được kiểm tra riêng.

| Nguồn JPG | Tên AVIF | Nội dung |
| --- | --- | --- |
| panel_1_xuan_la_village | stitch-village | Cổng làng, ao sen |
| panel_2_rice_dough_trays | stitch-trays | Mẹt bột màu |
| panel_1_craft_art_hands | stitch-hands | Đôi tay vê bột |
| panel_3_artisan_shaping | stitch-artisan | Ánh sáng đi vào con gà trên tay người nghệ nhân |

Trước khi đề xuất thay đổi, chạy test, lint, build và `python scripts/verify-web-ui.py` với Playwright và Chromium. Có thể đặt QA_CHROME và QA_SCREENSHOT_DIR. Kiểm tra ảnh ngang, dọc, cả bốn cảnh, nút bỏ qua, xem lại, tắt tiếng, giảm chuyển động và xưởng. Mọi chỉnh sửa tranh hoặc bố cục cần được xem trước và duyệt riêng.
