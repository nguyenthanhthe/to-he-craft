# Tò He Studio — sổ vận hành dự án

Quy tắc mới nhất được ưu tiên. Nhánh này chỉ để điều phối; không merge vào main. Không ghi token, đường dẫn máy cá nhân, chat, log thô hoặc dữ liệu người chơi.

## Sản phẩm
- Tò He Studio là sản phẩm duy nhất, không chỉ đổi tên Game Sắc Thái. Chỉ dùng lại mã phục vụ nghệ thuật tò he; không đưa thêm lớp học, Rush/Daily hoặc analytics của game cũ. Bảo toàn dữ liệu và đường dẫn đang dùng bằng hợp đồng tương thích riêng; không xóa dữ liệu, lịch sử Git hay thay hostname để đổi thương hiệu.
- Mở đầu: bốn tranh Stitch toàn khung (nhào bột, phối màu, tạo hình trên que tre, tác phẩm), dọc và ngang. Motion nối như phim không lời, có giảm chuyển động/bỏ qua dễ tiếp cận; không video, WebGL, chữ, menu nổi, nhạc, lời thoại, Xuân La hay gán làng nghề. Không HTML demo riêng, không Antigravity. Giọng Việt tự nhiên nếu làm, chỉ sau intro; dùng phụ đề sau intro nếu chưa đạt.
- Sau intro, cả Thử thách và Tự do vào xưởng Three.js thật có chiều sâu, sáng tối, bóng và tương tác. Thử thách chỉ đếm giờ sau Sẵn sàng và có gợi ý pha màu; Tự do không giờ, không điểm. Mở rộng màu, mẫu, phụ kiện và các bước craft. Kiểm VI/EN trước, không công bố ngôn ngữ chưa kiểm.
- Phân pha: S0 trang Studio + hai chế độ; S1 lưu/mở lại/chia sẻ có chủ ý (không báo lưu thành công nếu chưa ghi bền vững); S2 cô lập rồi gỡ phần legacy không còn phục vụ Studio, kiểm cả import động và bundle đã xuất. Xu/cửa hàng, mẫu và hiệu ứng thêm không được làm hỏng đường craft chính. R&D SDF/WebGPU tách riêng, chỉ nhập khi có số đo và QA thực.
- Khi kiểm tương thích, tách Wall/Stage khỏi PIN lớp học; không đổi khóa lưu chỉ vì rebrand. Dùng các trường hợp URL thường, wall, pin, và wall+pin để kiểm định tuyến. Chỉ công bố đã chuyển 100% khi đã kiểm đường chạy thực sự và mã phát hành.

## Điều phối và phát hành
- GitHub là nguồn phối hợp Windows/Orca ↔ Stitch; cập nhật checkpoint với SHA thật. Một người viết mỗi phần; chuyển giao khi xác minh worker dừng hoặc giới hạn thật, giữ worktree và commit cũ. Không vòng tài khoản né quota, không tự mua quota. Dot điều phối và nghiệm thu; agent viết mã. QA đa góc nhìn dùng dữ liệu tổng hợp, không tính là người dùng thực.
- Rà từng PR tuần tự: chốt head/base; kiểm diff và độ phù hợp Studio; chỉ close khi chứng minh sai hướng/trùng và head chưa đổi. Giữ ý tưởng hữu ích để trích riêng. Trước merge: CI, test/build/typecheck và review độc lập đúng cây mã; không bỏ qua bảo mật, dữ liệu hay tương thích. Không xóa nhánh, auto-merge, force push, hoặc đẩy production. Không localhost, không giao HTML hoặc demo nếu chưa được yêu cầu.
- Báo cáo khi có commit, test, PR đóng/merge, đầu ra Loop, hay vướng cần tháo. Khi công việc vẫn chạy mà không có mốc, tối đa một cập nhật gọn mỗi giờ. Không coi worker mất kết nối là thất bại hay tuyên bố đã có kết quả chỉ vì job đã gửi.

## Chu kỳ Stitch Loop
- Giữ bốn mục tiêu đề xuất độc lập: mỹ thuật intro, chuyển sang xưởng, hiệu năng 3D mobile, lưu/mở lại/chia sẻ. Chỉ gửi trạng thái CI/deploy công khai đã kiểm, không analytics thô, phiên thật, dữ liệu khách hay bí mật. Các mục tiêu chỉ đề xuất; không tự mở/merge PR hoặc deploy.
- Xác nhận workspace, GitHub main và baseline bằng đọc lại. Khi cần chạy, gọi mục tiêu **riêng lẻ** (batch bốn mục tiêu bị API từ chối dù dry-run hợp lệ 21/12). Ghi mốc theo mục tiêu/SHA và kết quả trả về. Trạng thái QUEUED chỉ là đã nhận, chưa phải phát hiện mới.
- Kiểm đầu ra trong các lịch hiện có. Chỉ khởi động vòng mới khi có baseline/bằng chứng mới hoặc lượt trước thực sự thất bại; không bắn lặp khi còn hàng đợi hoặc chưa biết kết quả. Nếu gặp 429, lùi theo giới hạn; nếu máy tạm mất kết nối, đọc GitHub và kiểm Stitch ở lượt sau. Không cam kết dịch vụ Google không bao giờ trễ.
- Xem [trạng thái cloud](CLOUD-STATUS.md), [trạng thái local](LOCAL-STATUS.json) và [hàng PR](PR-QUEUE.md). Bảng PR có ghi thời điểm chụp; trạng thái GitHub mới nhất là nguồn xác nhận.

### Feed CI/Pages đã kiểm
- Tác vụ Windows sẵn có chạy 10 phút/lần khi máy hoạt động. Một script duy nhất đọc GitHub Actions và Cloudflare Pages, lọc SHA/trạng thái/thời gian/môi trường công khai, rồi cập nhật **cùng một** context Stitch. Không đổi nội dung thì không ghi; lỗi đọc giữ trạng thái cũ. Không gửi log, người chơi, SQL hay transcript.
- 21/12: 5 kiểm thử đạt; xác thực lược đồ và dry-run trước khi edit; lần cập nhật thật đọc lại được **15 dòng CI, 2 dòng Pages**. SHA mã nguồn và SHA deploy là hai trường khác nhau; cập nhật context không phải deploy. Lượt 21:33 đã tự chạy thành công (exit 0); GitHub nhận checkpoint và Stitch đọc lại đúng SHA `3455ad9` lúc 21:33:48 ICT. Tác vụ tiếp tục theo lịch riêng, không deploy. 

### Điều phối nghiệm thu độc lập
- [Studio Release Readiness](STITCH-RELEASE-LOOP.md), mục tiêu Stitch `a12tds1hjDs`, chỉ tổng hợp điều kiện phát hành theo SHA và xử lý một ứng viên mỗi nhịp, không thay bốn loop sản phẩm. Đã đọc lại trạng thái tạo và khởi động lượt đầu; chưa coi là xong khi còn `QUEUED`.
- Chat Stitch chỉ dùng khi cần điều tra một trường hợp cụ thể. Loop có nhiệm vụ dài hạn; Dot đọc lại kết quả và giữ cổng merge. Không cần tích hợp Cloudflare bằng Global API Key cho feed hiện có. Phương án auto-merge chỉ là thử nghiệm nhánh tách khỏi deploy với quyền tối thiểu và kiểm tra bắt buộc, chưa bật cho main.
