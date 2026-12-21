## 21:50, ưu tiên Studio S0

- #59 `6c7ac48` là draft Studio, CI đạt trên đúng head, chưa có review. #40 `5aaa99a`, #42 `bb81188` và #49 `ca1c5bc` cũng đều mở và cùng sửa `src/app/layout.tsx`, chưa có review. Để Stitch tuần tự chọn ứng viên/cách trích phần cần thiết; không gộp song song hoặc tạo PR mới vì một insight theo main cũ.

## 21:33, canary và trùng phạm vi

- #56 `6f91004`: CodeRabbit App bỏ qua tác giả bot. CodeRabbit CLI hoàn tất độc lập trên đúng head/base, 6 file và 3 góp ý minor; không dùng credits. Không coi CLI là GitHub check đã đạt. Giữ PR ngoài hàng merge: Ready thuộc Rush cũ; khả năng phục hồi renderer chưa đủ. Giữ riêng các tiêu chí timer, reduced motion và thu báo cáo khi kiểm thất bại cho Studio.
- #36 `c201874`, #38 `a17cdef`: đều chưa có review trên head dù CI đạt và cùng sửa phần dựng hình Wall. Không merge nối tiếp cho đến khi đã chọn phương án và kiểm tương thích trên base chung.

## 21/12, PR đến sau lượt rà đầu

- #33 `330a138`: giữ riêng cho bảo vệ phòng học, phải chứng minh phòng đang mở vẫn hoạt động qua nâng cấp/rollback; không chặn Studio.
- #34 `e2ab9f1`: đã đóng, không merge. Giữ riêng ý tưởng thống kê tổng hợp; không nhập cache công khai cho đường trả dữ liệu chi tiết.
- #35 `2058a9e`: giữ để xét bảo trì phần lớp học cũ, không coi là nghiệm thu accessibility của Studio.

## 21/12, rà theo phạm vi Tò He Studio

25 diff đã được đọc tuần tự trên head kiểm được. Sau khi so lại head ngay trước khi thao tác, 8 PR đã đóng **không merge**: #15, #5, #6, #14, #8, #22, #7, #12. Không xóa nhánh hay dữ liệu. Có 17 PR còn mở tại mốc này; đây là rà tĩnh, không đồng nghĩa CI hoặc CodeRabbit đã chạy trên 25 PR.

| PR | Kết luận |
|---|---|
| #15, #22, #12 | Đóng: nhập lại tuyến Daily/Rush/chia sẻ cũ. Trích QR Studio về sau nếu cần. #12 đã rà lại tại `87a2ad5`. |
| #5, #6, #8 | Đóng: mở rộng analytics ngoài phạm vi. Tách riêng nhu cầu hạn chế truy cập dữ liệu thô; không thêm luồng thu thập. |
| #14 | Đóng: đề xuất thay lưu trữ phòng học, chưa chứng minh di trú phòng hiện có. #21 giữ để tham chiếu, không nhập Studio. |
| #7 | Đóng: redirect locale thay đường vào Studio. #9 giữ để trích hỗ trợ VI/EN nếu phù hợp. |
| #13 | Rà lại lazy-load trên entry Studio, không nhập bản tối ưu trang cũ. |
| #4 | Hoãn đến khi xác minh cấu hình mentor đúng, không thêm phụ thuộc cho Studio. |
| #16, #25 | Ứng viên: nhào bột và vật liệu 3D. Kiểm độc lập, không nhập cùng lúc. |
| #17, #18, #19 | Giữ để chọn hợp đồng lưu độc nhất; kiểm dữ liệu cũ/Wall trước. |
| #10, #23 | Hai phương án rãnh, chọn sau khi chốt hợp đồng lưu và thử tái hiện. |
| #20, #24, #26 | Ba ứng viên tạo hình theo hướng dẫn; kiểm trên cùng mẫu và cùng quy tắc tính giờ. |
| #27, #28 | Cân nhắc trích nhãn/tương tác bàn phím; không nhập toàn bộ HUD/luật tiền cũ. |
| #30 | Nghiên cứu SDF độc lập; không đưa vào đường phát hành khi còn sai sót hình học/undo hoặc thiếu số đo thiết bị. |

Quy tắc hiện hành: [sổ vận hành Studio](HANDOFF.md). Phần bên dưới là lịch sử hàng đợi, không phải số đếm hiện tại.

# Tò He Craft pull-request queue

Inventory at 20:15 ICT on 21 Dec: 27 previously open product PRs, plus coordinator CI PR #32. Already merged: #29, #2, #3. Source baseline at inventory: `d4ac33f`. This is a review order, not merge approval.

| Stage | PRs | Acceptance / hold |
| --- | --- | --- |
| Cloud build gate | #32 (new) | Exact pinned workflow, GitHub Actions test/build succeeds on its actual PR head, no production deploy. |
| Build and landing performance | #11, #13 | Review #11 first, ensure secret scan and npm lock remain effective, measure like-for-like output. Verify #13 separately against the intended intro and mode routing, not the obsolete WebGL opening. |
| Mentor approval | #4 | Check configuration by presence only before production promotion; preserve fail-closed behavior. |
| Analytics alternatives | #5, #6, #8 | Choose one owner and minimal data feed. Preserve #3 record integrity. Never approve extra player/feedback data capture without scope; verify aggregate/raw boundaries. |
| Locale alternatives | #7, #9 | Agree route precedence once. Check explicit language, saved preference, browser language, stage/share preservation. |
| Keepsake and links | #12, #15, #22 | One canonical link scheme; prove save/reload (including storage failure) and recipient viewer with synthetic records. Test QR target, daily links and old URLs; don't confuse postcard export with durable save. |
| Room alternatives | #14, #21 | Do not stack. #21 keeps old JSON storage and is lower risk for existing rooms; both need rebase and exact write/legacy compatibility checks. #14 is a migration choice, not the same fix. |
| Accessibility | #27, #28 | #27 label fixes require keyboard radiogroup traversal; #28 scoring/accessibility parity is a distinct gate. #29 contrast already merged. |
| Art, sculpting and persisted format | #10, #16, #17, #18, #19, #20, #23, #24, #25, #26, #30 | Separate render-only changes, carving routes and save schema. #10/#23 overlap; #17/#18 persist competing formats; #30 remains experimental pending winding and undo correctness. Round-trip legacy saves and verify real handset cost separately. |
| Superseded visual | #31 | Do not merge. Silent stitched art only before the cut; WebGL and controls belong in actual gameplay afterward. |

Before individual merges: verify current base and head, CodeRabbit/independent review as applicable, exact merged-tree test/build and production-impact check. Never auto-merge, deploy, or run localhost/send standalone HTML without the relevant owner instruction. After each reviewed merge verify the GitHub SHA, local sync, and approved Stitch metadata; that SHA is not a production deployment.
