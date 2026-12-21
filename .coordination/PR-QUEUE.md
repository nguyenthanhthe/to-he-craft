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
