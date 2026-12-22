# Changelog

All notable milestones and upgrades to **Tò He Studio** are documented in this file.

## Milestone 5 — 3D Keepsake Reopen, Safe Persistence & Shareable 3D Links
- Added full 3D snapshot persistence (`StudioKeepsakeSnapshot`) alongside keepsake thumbnails so saved figurines reopen directly onto the live 3D bench (from both the Workshop shelf and Modes screen).
- Added explicit `localStorage` error feedback (`quota` and `unavailable`) instead of silently falling back to memory.
- Added strict base64url `?keepsake=<token>` share URL codec with a 4 KiB payload cap, whitelisted IDs, and clamped groove validation.
- Added a read-only 3D recipient viewer (`?keepsake=...`) with 360° turntable orbit, lighting preview, cultural heritage info, and one-click **Remix in Studio**.
- Added `'vi'` to `ATELIER_LANG_IDS` and 5 new unit tests in `tests/studio-keepsakes.test.ts` (70/70 tests passing).

## Milestone 4 — Studio Coin Economy, Shop & Daily Mystery Orders
- Added persistent Studio Coin Economy (`src/studio/studioEconomy.ts`) with order rewards, streak multipliers, keepsake rewards, and Daily Mystery bonus crafts.
- Built bilingual **Tò He Studio Shop** modal (`src/studio/StudioShopModal.tsx`) for unlocking World Figurines, Cultural Headwear, and Special Finishes (*Pearl Glaze*, *Festival Gold*).
- Added rotating Challenge orders and 5 unit tests in `tests/studio-economy.test.ts`.

## Milestone 3 — 18 Multicultural 3D Figurines & 16 Cultural Headwear/Props
- Expanded the 3D catalog (`src/studio/worldCatalog.ts`, `worldFigurines.ts`, `worldAccessories.ts`) to 18 figurines (10 Vietnamese classics + 8 international folk figurines) and 16 cultural headwear/accessory styles.
- Added bilingual (`VI` / `EN`) cultural heritage captions for every figurine and prop.

## Milestone 2 — Three.js GLSL Clay PBR/SSS, Multi-Part Painting & Mobile Audio
- Upgraded `clayMaterials.ts` with custom GLSL warm subsurface scattering, procedural micro-grain, crisp 2048px PCF soft shadows, and studio 3-point lighting.
- Added 4-channel multi-part dough coloring (*Body*, *Accents*, *Crimson*, *Jade*).
- Added mobile-safe Web Audio API unlock toggle (`StudioAudioToggle.tsx`) and collapsible mobile tool drawer.

## Milestone 1 — Tò He Studio Core, Stitch + Motion Intro & WebGL Recovery
- Shipped the standalone Tò He Studio experience with Stitch + Motion AVIF opening film (`CraftFilm.tsx`), bilingual (`VI` / `EN`) UI, Challenge (60s) & Free Workshop modes, bamboo-comb 3D carving, and explicit WebGL loss/recovery handling.
