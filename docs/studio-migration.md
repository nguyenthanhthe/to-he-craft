# Tò He Studio — S0 migration map

Status: Studio S0 candidate. Local branch only; no production release, no database change.
Base: `3455ad97277ec0bf8352986f1e691e82e5d9dec0` (#29, #2, #3, #11, CI preserved).
Reference ports: `ba855f13` (challenge/free session state) and `273250f` (Stitch film + live 3D bench).

## 1. Route and module table

| Current route / module | Decision for S0 | What moves / stays | Status |
| --- | --- | --- | --- |
| `/` (`src/app/page.tsx`, `ToHeGameRoot`) | **Extract → Studio entry** | `/` becomes `StudioEntry`: normal visit = Tò He Studio. `?wall=CODE` still lazily loads legacy Stage Express. `?pin=NNNNNN` still forwards to `/study?pin=`. Legacy craft landing/stall is no longer the default. | Studio S0 |
| `src/studio/*` (new) | **Extract** | `StudioApp` (film → mode picker → workshop), `CraftFilm` (4 Stitch cuts, Motion, silent), `StudioWorkshop` (Challenge/Free + live Three.js bench), `copy.ts` (VI/EN). | Studio S0 |
| `src/game/engine/craftSession.ts` (new) | **Extract from `ba855f13`** | Pure session contract: Challenge clock starts only on `ready`; Free ignores events; timeout retry keeps DNA; delivery grades only when greeting matches. | Studio S0 |
| `src/game/components/GameBenchCanvas.tsx` | **Keep + isolate** | Keeps Three.js scene, shapes, pigments, lights, hats, comb/glaze/plumpness, rotate/360. Adds opt-in `sounds` (legacy stall passes its own; Studio passes `null`) and `normalizedFolds` (Studio only). | Studio S0 |
| `src/game/engine/tohe3d/*`, `atelier/engine/*`, `atelier/data/atelierCatalog.ts`, `atelier/components/*` | **Keep as shared craft engine** | 10 shapes, 5 pigments, 4 faces, 6 accessories, 3 lights, DNA v1. Used by Studio and `/stage`. No data-shape change. | Shared |
| `/study` (`GameShell` → `LobbyScreen`/`BattleScreen`/`ResultScreen`) | **Keep compatible, legacy** | Classroom quiz/room runtime stays reachable for existing `?pin=` links. Gains its own legacy `StoreHydrator` (previously global). Not linked from Studio. | Not yet migrated |
| `/play/[campaignId]` | **Keep compatible, legacy** | Scenario campaigns + custom quest D1 read stay as-is for old links. Gains its own legacy `StoreHydrator`. Not linked from Studio. | Not yet migrated |
| `/profiles`, `/account` | **Keep compatible, legacy** | Profile D1 flow (`/api/profiles`) untouched. No entry link from Studio. | Not yet migrated |
| `/review` | **Keep compatible, legacy** | Mentor review D1 flow (`/api/reviews`) untouched. No entry link from Studio. | Not yet migrated |
| `/stage` (`StageWallView`) | **Keep compatible, legacy candidate** | Auditorium wall and `?wall=` join path untouched; owns its isolated `tohe-atelier-v1` store. | Not yet migrated |
| `/qa/anchors` | **Keep** | Internal QA route, no Studio entry. | Legacy |
| `LandingScreen`, `GameStallScreen`, lobby/battle/result, `PhrasebookModal`, `FeedbackModal`, `PhotoBoothModal` | **Retain for compatibility, no default entry** | Only reached through `/` `?wall=` compatibility or `/study`/`/play` legacy links. Candidate for retirement after old links are remapped. | Not yet retired |
| `StoreHydrator` + `telemetry-store` (`tohe-telemetry-v1`) | **Extract from global layout** | Removed from root layout so Studio never rehydrates old telemetry. Mounted only by legacy `/study` and `/play/[campaignId]` entry points. | Isolated |

## 2. Dependencies

- Existing packages only: Next 16.4.6 static export, React 19.3, framer-motion (film cuts), three (workshop), lucide-react, zustand, zod. No new dependency, no PR #30 merge, no #31 import.
- Studio loads the Three.js workshop with `next/dynamic` only after Challenge/Free is chosen; the film path has no WebGL and no three.js import.
- `CraftFilm`: 4 approved Stitch arts as deterministic 16:9 + 9:16 AVIF delivery derivatives (`public/stitch/`, recipe and SHA-256 provenance in `assets/stitch/manifest.json`; originals preserved outside `public/` in `assets/stitch/`). No text, buttons, controls, or audio visible; tap/click/Escape/Enter/Space skips; reduced motion removes camera drift.

## 3. Storage contract

| Key | Owner | S0 rule |
| --- | --- | --- |
| `tohe-game-v4` | Legacy craft (`game-ui-store`) | Not hydrated or written by Studio. Untouched for `?wall=` compatibility. |
| `tohe-game-v1` | Legacy quiz (`game-store`) | Hydrated only on `/study` and `/play/*`. |
| `tohe-telemetry-v1` | Legacy telemetry | Hydrated only on `/study` and `/play/*`. No new raw player analytics in Studio. |
| `tohe-profile-v1` | Legacy profiles | Only `/profiles`, `/account`. |
| `tohe-atelier-v1` | `/stage` wall | Untouched. |
| `tohe-mentor-reviews-v1`, `tohe-mentor-meta-v1` | `/review` | Untouched. |
| Studio S0 | Studio | No persistence, no save, no account, no share. Session lives in memory; closing/reloading starts fresh. Language choice is UI state only. Durable save/reopen/quota/session-only honesty is a later milestone. |

No existing key is renamed, deleted, or silently migrated. No player save or linked history is removed.

## 4. D1 / API boundary

- No database schema, D1 binding, or Cloudflare function changed.
- Studio S0 calls no `/api/*` endpoint: no telemetry, wall, profile, review, quest, evaluate, feedback, tts, or sculpt calls.
- Legacy endpoints and their contracts stay untouched: `/api/wall`, `/api/telemetry`, `/api/profiles`, `/api/reviews`, `/api/quests`, `/api/evaluate`, `/api/feedback`, `/api/tts`, `/api/sculpt`.
- Studio-local durable save/share and any server contract are explicitly **not** in S0.

## 5. Legacy deep-link strategy

| Incoming link | S0 behavior |
| --- | --- |
| `/` (no query) | Tò He Studio: silent 4-cut Stitch opening → Challenge / Free → live 3D workshop. |
| `/?pin=NNNNNN` | Keep existing silent forward to `/study?pin=NNNNNN` (classroom room modal). No Studio film on this path. |
| `/?wall=CODE` | Keep existing Stage Express join: lazily load legacy `ToHeGameRoot` with wall code (muted by default). No Studio film. |
| `/study?pin=...` | Unchanged legacy classroom route. |
| `/stage` | Unchanged wall/projector route; its QR still builds `/?wall=CODE`. |
| `/play/[campaignId]`, `/profiles`, `/account`, `/review` | Unchanged legacy routes, no Studio navigation to them. |

Unknown query strings on `/` fall through to Studio; no Studio entry link points to lobby, quiz, profile, or account routes.

## 6. Localization and verification boundary

- Studio S0 UI ships coherent **VI and EN** (default VI, switchable on the mode picker and workshop header). Legacy `uiStrings` for `vi`/`en` supply the bench HUD strings.
- The other five legacy languages remain untouched on legacy routes; they are **not** claimed as Studio-verified in S0.
- Verification is CLI/static only: unit tests (`npm test`), typecheck, full static export + secret scan (`npm run build`), and static assertions against `out/`. No listener, browser preview, or standalone HTML.
- #13 landing performance is intentionally not closed here; re-evaluate on the Studio route after S0.

## 7. Explicitly later (not S0 completion)

1. Studio-local durable save/reopen and consensual share, including quota and session-only honesty.
2. Migration rollback plan and old-link policy (legacy quiz/runtime retirement, Studio-only routes/assets).
3. Full Studio localization beyond VI/EN (only after each language is verified).
4. Separate advanced SDF bench (not merged into Studio).
