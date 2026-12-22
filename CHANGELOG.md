# Changelog

All notable milestones and upgrades to **Tò He Studio** are documented in this file.

## Milestone 9 — Folkloric & World 3D Figurine Expansion (22 Figurines, 20 Props) + Idle 3D Dough Performance Guard
- Expanded the 3D figurine catalog (`src/studio/worldCatalog.ts`, `src/game/engine/tohe3d/worldMascots3d.ts`) from 18 to **22 figurines** with 4 new hand-sculpted 3D folkloric & world archetypes: **Thánh Gióng** (Saint Gióng with golden bamboo staff), **Rùa Vàng Hồ Gươm** (Sacred Golden Turtle / Kim Quy), **Búp Bê Daruma** (Japanese Daruma Doll), and **Lạc Đà Andes** (Andean Festival Llama).
- Expanded 3D cultural headwear & festival props (`src/game/engine/tohe3d/worldAccessories3d.ts`) from 16 to **20 accessories** (21 total including `none`) with **Vòng Kim Cô** (Monkey King Golden Circlet), **Trống Bỏi Trung Thu** (Mid-Autumn Rattle Drum), **Sáo Trúc Đồng Quê** (Pastoral Bamboo Flute), and **Mão Lông Vũ Andes** (Andean Sun Crown).
- Eliminated idle per-frame 3D rice-dough vertex/normal/thickness buffer rebuilds in `ToHe3DScene.ts` (`shouldRebuildDoughGeometry` in `doughPlasticity.ts`) by animating idle breathing via transform scale and only recomputing dough geometry buffers when a plastic stamp or elastic dent is active.
- Updated `tests/studio-world.test.ts` and `tests/studio-invariants.test.ts` (90/90 tests passing).

## Milestone 8 — Direct 3D Clay Sculpting Brushes, Phase 2 Emergence & DNA v2 Persistence
- Added pure 3D clay sculpting brush engine (`src/game/engine/tohe3d/clayBrushEngine.ts`) with four tactile tools (**Push**, **Inflate**, **Pinch**, **Smooth**), Gaussian falloff, optional bilateral X-symmetry, thin-mesh `halfThickness` clamping, and deterministic replay across fresh mesh builds.
- Replaced uniform Phase 2 mascot scaling with progressive dyed-clay-blank-to-mascot emergence (`computePhase2SculptEmergence` + deformable `sculptBlankMesh` in `ToHe3DScene.ts`), revealing core body/head ahead of wings, ears, fins, and rigid sesame eyes.
- Extended `FigurineDNA` (`src/atelier/engine/figurineDna.ts`) to a backward-compatible v1/v2 discriminated union (`MAX_DNA_V2_BYTES = 2048`, `MAX_GROOVES_V2 = 24`, optional quantized 7-integer `ops?: ClaySculptOp[]`) with strict Zod validation.
- Persisted `sculptOps` through `StudioKeepsakeSnapshot`, compact `?keepsake=` share tokens, read-only 3D recipient viewer, and offscreen 3D postcard/snapshot exports (`studioKeepsakes.ts`, `postcardExporter.ts`).
- Added 12-language sculpt brush controls and copy (`src/studio/sculptBrushCopy.ts`, `StudioWorkshop.tsx`, `GameBenchCanvas.tsx`) with bounded undo/reset and surface-aligned 3D reticle.
- Added 7 new unit tests in `tests/studio-sculpt-brushes.test.ts` (89/89 tests passing).

## Milestone 7 — Direct 3D Tap-to-Paint Across All 8 Clay Channels & Tactile Audio/Haptics
- Added direct 3D raycast tap-to-paint across all 8 clay channels (`primary`, `accent`, `crimson`, `jade`, `cream`, `cobalt`, `plum`, `terracotta`) while preserving kneaded 3D marbling unless explicit solid primary override is selected.
- Shipped continuous procedural Web Audio tactile friction synthesis (`clayFrictionSynth.ts`) and bounded mobile haptics (`haptics.ts`) synchronized to kneading, sculpting, and bamboo-comb carving.
- Added zoom-compensated comb carving UV projection and 3D surface cursor reticle (`surfaceCursorMath.ts`).

## Milestone 6 — 12 Playable Languages, Cultural Codex & 4 Challenge Trials
- Expanded Studio localization to 12 complete languages (`vi`, `en`, `ja`, `ko`, `zh`, `fr`, `es`, `de`, `th`, `id`, `pt`, `ar`) with RTL metadata and 100% key parity.
- Added the Cultural Heritage Codex (`culturalCodex.ts`), 10 curated botanical dye blends, 4 seasonal festival themes, and 4 Challenge Trial modes (`challengeModes.ts`).
- Added deterministic `pstack`-style property/invariant sweeps (`tests/studio-invariants.test.ts`).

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
