## 21:50 ICT — kiểm bản Studio gửi review
- GitHub Actions [50825860393](https://github.com/nguyenthanhthe/to-he-craft/actions/runs/50825860393) `test-and-build` SUCCESS trên draft #59, head `6c7ac48`; không có review, chưa merge hay deploy. Main vẫn `3455ad9`.
- Insight mới của Loop mỹ thuật về thiếu ảnh dọc/Motion dựa trên main cũ và Canvas, không dựa trên draft Studio. #59 có bốn ảnh AVIF dọc và Motion; không tạo PR trùng chỉ từ insight này. Phần liên tục thị giác còn là đầu mục kiểm trực quan riêng.
- Tác vụ Windows 21:43 exit 0; Stitch đọc lại main cùng SHA lúc 21:43:41.

## Studio S0 gửi review
- [Draft PR #59](https://github.com/nguyenthanhthe/to-he-craft/pull/59) head `6c7ac48eaa88390b1906d21e0a769cce60067c5c` vào main `3455ad9`. Hai commit dùng GitHub noreply; cây nguồn trùng từng bước với ứng viên local đã kiểm, lịch sử local không đổi. Kiểm Windows độc lập: 43/43 test, build 25 trang, TypeScript và secret scan đạt. Chờ CI/review trên PR; không merge, deploy hay mở localhost.

## 21:30 ICT: local Studio và hàng nghiệm thu
- Studio quality worker hoàn thành local `d078aa766bf776e9b2820ac955fde2f43fe8ec8c`, chưa đưa lên GitHub main hay deploy. Bộ ảnh 16:9 402.899 B, 9:16 322.148 B, giảm khoảng 87–89%; không phải số đo thời gian tải. Hai chế độ yêu cầu renderer 3D thật, có trạng thái lỗi/thử lại ngoài phim. Cần kiểm độc lập trên commit mới.
- Loop nghiệm thu trả phát hiện đầu tiên: #36 `c201874` và #38 `a17cdef` cùng sửa hai tệp render Wall và đều chưa có review trên GitHub; CI có kết quả xanh nhưng để hold, không gộp. Tổng 42 PR mở tại lần chụp; không khởi động thêm để chạy đua số PR.
- CodeRabbit App đã hiện check repo thật. #56 bot tác giả chưa đủ điều kiện nên check skipped; không tự merge. CLI theo SHA đang rà bổ sung. GitHub main vẫn `3455ad9`. Không localhost, deploy hay thay quyền.

## 21/12: hàng PR Studio và chạy Loop theo từng mục tiêu

- [Sổ vận hành Studio](HANDOFF.md) ghi chung quy tắc dự án. [Kết quả rà](PR-QUEUE.md): 25 diff đọc tuần tự; #5, #6, #7, #8, #12, #14, #15, #22 đã đóng, không merge. Các PR còn lại giữ để kiểm hoặc trích phần cần thiết. Không deploy.
- Studio S0 `0a26a26` qua kiểm Windows độc lập: 36/36 test, build 25/25 trang, TypeScript và quét bí mật đạt. Chưa phát hành. Một worker đang tối ưu ảnh intro (gần 3 MB mỗi hướng) và xử lý lỗi WebGL; không có localhost. Không đổi baseline Stitch thành commit local chưa công bố.
- Đã xác minh workspace liên kết đúng repo. Batch gọi bốn mục tiêu bị API từ chối; bốn lần gửi riêng được chấp nhận vào hàng đợi. Sau Start ở giao diện, API cho thấy 10 đề xuất đã tạo tác vụ; đây không phải xác nhận đã hoàn tất hoặc đã sinh PR. CLI 0.14.2 và skill đã được xác minh ngay trong checkout, git sạch. Không gửi vòng lặp trùng khi trạng thái chưa rõ; kiểm đầu ra có thể xác minh, không tính lệnh đã gửi là một vòng xong.

# Cloud checkpoint

- GitHub, Windows main, and Stitch source baseline are now `3455ad97277ec0bf8352986f1e691e82e5d9dec0`, including reviewed #29, #2, #3, #32 and #11. Source sync read-back succeeded at 20:23 ICT. Production unchanged.
- The separate Stitch+Motion opening + real Three.js workshop review `273250f` passed the separate local phase checks before the owner disabled local previews. Do not open localhost or share standalone HTML unless the owner explicitly requests it. Independent headless Chromium smoke passed 24 scenarios across desktop/portrait, including real WebGL with pixel response to drag. It is not merged; no on-device GPU or Safari claim. Older Antigravity and 2D mockups must not be used.
- R&D `e6e7d87` is a separate Node SDF benchmark and dirty-region optimization on PR #30 only. Remaining face winding/undo issues keep #30 out of the release train. No physical-phone performance claim.
- Four suggestion-only Stitch loops track intro visuals, transition to Three.js, mobile 3D response, and save/reopen/share. Use current branch evidence; do not use old village/caption insight.
- CI PR #32 exact review head `b0abec8`: CodeRabbit no findings; GitHub Actions PR run [50808991733](https://github.com/nguyenthanhthe/to-he-craft/actions/runs/50808991733) passed. Merged only the tested workflow. First main push run [50809467341](https://github.com/nguyenthanhthe/to-he-craft/actions/runs/50809467341) passed; no branch protection change or deploy.
- [PR queue](PR-QUEUE.md): #11 merged after CodeRabbit no findings, Windows + Linux fresh installs, 25/25 tests, build/typecheck and secret scan. Raw chunk total for 31 files fell 7,030,528 → 3,015,519 bytes in comparable Windows builds; not a network transfer or load-time claim. Latest main run [50810176008](https://github.com/nguyenthanhthe/to-he-craft/actions/runs/50810176008) passed. Next #13 landing performance review; rerun using the new non-obfuscated baseline, no localhost. PR #4 awaits mentor configuration verification before release (secret not listed; not a proof that every configuration source lacks it). Keep competing analytics, sculpt/serialization, rooms, locale and share branches separate. Stitch added mobile 3D leads and an intro-continuity insight evaluated on old public `9d9b47e`, not local `273250f`. Keep simulated CPU benchmarking separate from real handset timing; no attributable solution at 19:10. First keepsake insight remains a separate phase. No automatic merge or deploy.

## 19:30 PR intake
- PR #31 is CLOSED without merging on owner authorization. WebGL-at-start and visible intro controls conflict with the approved silent Stitch + Motion opening. Keep the approved Three.js workshop after the final cut.
- PRs #15, #16, #17 and #22 show recent activity; #16 has a verified new head. Re-pin all four, inspect overlap, and test on current main before relying on any earlier review.

## Owner pivot: Tò He Studio as the sole product
- Rebase the release plan on Tò He Studio, not a renamed legacy classroom game. Studio entry and modes, genuine Three.js craft and post-craft retention are the product. Keep reused shared code only if it serves that product; language learning only where it explains craft. Separate or retire legacy lobby/study/battle/account features by verified dependencies and explicit route/data contracts, with no deletion of player saves, public data, or historical Git records.
- Review one change at a time. Close a proposal only when verified obsolete, incompatible or redundant; preserve useful nonoverlapping ideas and record the decision. Performance PR #13 is now gated against the accepted Studio landing rather than optimized for the legacy screen by default. No localhost, standalone HTML or automatic release.
