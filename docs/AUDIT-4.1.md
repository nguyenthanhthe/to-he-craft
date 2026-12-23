# Audit 4.1 · Bàn nặn cá chép

**Kết luận** · Đạt phạm vi thử nghiệm cục bộ 4.1. Giữ nguyên production. Chưa duyệt phát hành. Mốc nền trước thay đổi là 72cc071. [Dashboard bàn giao](HANDOFF.html) chứa prompt cho bốn công cụ và một lần audit sau tích hợp.

## Bằng chứng đã thu trên bản dựng cục bộ

| Phép thử | Kết quả |
|---|---|
| Build tĩnh Next, kiểm tra TypeScript trong build, quét gói xuất, ESLint các tệp TS/TSX đã sửa | Đạt |
| npm test | 113/113, gồm 4 bài mới về chân đuôi, rãnh vảy, kiểm tra dữ liệu, lưu và chia sẻ |
| check-carp-marks.py | PC 1366×768 dùng chuột, MuMu 360×560 dùng sự kiện chạm qua ADB. Mỗi bên nặn hai cá màu gấc, kéo hai phía khác nhau, khắc ba vảy, lùi một nét, khắc lại, xoay, đổi tiếng, gắn nón và lưu. Mở lại cả bốn sau tải lại. Dữ liệu hình dạng khớp |
| check-carp.py | Lượt cũ 1366 và 390 hoàn tất, xuất thiệp, lưu và mở lại |
| check-22.py | 22/22 mẫu trên PC, 22/22 trên MuMu. Dùng dữ liệu thử, kiểm tra lệnh vẽ và ảnh. Chưa đánh giá nghệ thuật của 22 chuyển động |
| check-paired-film.py --quick --craft | Lần đầu PC thiếu bước hòa cảnh khi mở đơn. Lần chạy riêng đạt 8/8 PC và 8/8 MuMu, không có chớp ngược. Lần chậm nhất trong lần chạy lại trên MuMu đạt 27 FPS, cần đo trên máy thi |
| check-fair.py | Giải mã QR từ ảnh ở 1024, 1366 và 1920, mở đúng đường dẫn trên MuMu, giữ lượt riêng khi đặt lại PC. Tải PNG trên PC và kiểm tra dữ liệu PNG trước tải trên MuMu |
| Dashboard | Thử năm nút sao chép, ghi trạng thái, tải lại và kiểm tra chiều ngang ở 360 px. Trạng thái là tự ghi, không thể hiện kết quả bên ngoài |

Hai số đầu của mỗi bộ dưới đây là độ vươn và độ rủ bên trái, hai số sau là bên phải. Đơn vị bằng 1/100 đơn vị cảnh. Mỗi cá còn giữ ba bộ thông số khắc riêng. Khác biệt nhỏ giữa PC và MuMu do thao tác trên khung hình và độ phân giải khác nhau. So sánh trước và sau lưu trên từng thiết bị.

| Thiết bị | Kéo trái | Kéo phải |
|---|---|---|
| PC | 76, 55, 42, 36 | 42, 36, 76, 59 |
| MuMu | 74, 48, 42, 31 | 42, 31, 75, 53 |

Ảnh cục bộ nằm trong build/marks, không đưa vào Git. Xem các tệp có đuôi left-detail, right-detail và reopened. Chạy lại theo [QA-PC-MUMU](QA-PC-MUMU.md).

## Phạm vi và giới hạn

- Mô phỏng bột cục bộ có đàn hồi, phần dẻo và gờ theo hướng rê. Thân vẫn nặn theo mẫu. Hai thùy biến dạng độc lập, mỗi vảy là một rãnh cong có thể điều chỉnh vị trí, độ nghiêng và độ rộng. Đây là mô phỏng hình học, chưa đo bằng bút lực hay so sánh với vật liệu thật.
- Lưu hình dạng trong DNA v2, giữ cách vẽ cũ cho cá trước 4.1. Tối đa 12 vảy, 24 lượt sửa gần nhất trong phiên và 8 tác phẩm trên trình duyệt nếu đủ dung lượng. Không có tài khoản hay đồng bộ giữa thiết bị. Xóa dữ liệu trang có thể mất bộ sưu tập. Thiệp PNG không khôi phục được lưới 3D.
- Trong kiểm tra đã sửa hiện tượng răng cưa ở giao tuyến của bụng và thân bằng cách khắc trên bề mặt liền cho cá mới. Giữ yên cá khi dùng công cụ và đưa máy gần lúc khắc.
- Chưa có bản vá hoặc kết quả từ công cụ bên ngoài. Cần kiểm tra lại sau khi tích hợp 4.2–4.4, rà nguồn và quyền sử dụng, thử người mới, camera QR, máy chiếu, mạng hội trường và lưu ảnh trên Android/iPhone thật. Chưa có bằng chứng về thời gian hoàn thành của người mới. Không thay thế vòng duyệt cuối bằng kết quả 4.1.
