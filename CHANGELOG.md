# Changelog

All notable milestones and upgrades to **Tò He Studio** are documented in this file.

## Milestone 14 — Performance & Bundle Hardening (Landing Decoupling, Incremental Comb Carving & Clay Brush Spatial Culling)
- **Zero Three.js / Zod / Buffer on Initial `/` Landing Route:**
  - Extracted pure, zero-Three.js clay part channels, sculpt-brush constants, and quantized op codecs/validators into `src/game/engine/tohe3d/clayTypes.ts` (re-exported by `clayMaterials.ts` and `clayBrushEngine.ts`).
  - Replaced the sole `zod` schema dependency in `src/atelier/engine/figurineDna.ts` with a zero-dependency strict v1/v2 validator preserving exact key, range, groove-tuple, sculptOp, and UTF-8 byte-budget checks.
  - Switched `src/studio/studioKeepsakes.ts` to import from `clayTypes.ts` and use native Web `TextEncoder`/`TextDecoder` + `btoa`/`atob` instead of `Buffer.from`, eliminating Three.js, Zod, and Node `Buffer` polyfill chunks from the initial `/` landing bundle (`0` Three.js/Zod hits in `out/index.html` scripts).
- **Bounding-Sphere Spatial Culling & Batched Replay (`src/game/engine/tohe3d/clayBrushEngine.ts`):**
  - Added per-mesh bounding-sphere culling in `mascotGroup`-local space inside `applyClayBrushToMeshes` so out-of-range meshes skip vertex loops entirely.
  - Updated `replayClaySculptOps` to reuse precomputed carveable meshes and defer `posAttr.needsUpdate`, `computeVertexNormals()`, and `computeBoundingSphere()` to a single pass per modified mesh at the end of replay.
- **Incremental Comb Groove Carving (`src/game/engine/tohe3d/ToHe3DScene.ts`):**
  - Added `canIncrementallyCarveGrooves` and tracked `lastMascotCoreKey`, `lastAppliedGrooves`, and `lastGrooveSquash` in `syncFigurineModel` so appending comb grooves carves only newly added strokes in-place without tearing down the mascot or replaying all `sculptOps`.
- **Milestone 14 Unit Tests (`tests/studio-sculpt-brushes.test.ts`):**
  - Added tests covering bounding-sphere culling & 16-op batched replay determinism, `canIncrementallyCarveGrooves` prefix-append vs. undo/squash-change semantics, and source-level regression guards keeping Three.js, Zod, and `Buffer` out of lightweight DNA/keepsake modules (99/99 tests passing).

## Milestone 13 — 20 Cultural Headwear & Festival Accessories Sculpting Pass + Shared Clay Material Disposal Fix
- Completed a deep cultural detail & silhouette sculpting pass across all **20 headwear & festival accessories** (`src/game/engine/tohe3d/accessories3d.ts` [6 core] + `src/game/engine/tohe3d/worldAccessories3d.ts` [14 world & traditional Vietnamese]):
  - **Core 6 (`accessories3d.ts`):** `nonla` (radial bamboo spokes `nonla-spoke` & inner crown ring `nonla-crown-ring`), `hanbok` (golden `binyeo` hairpin `hanbok-binyeo` & pearl trim `hanbok-pearl-trim`), `beret` (golden artist enamel pin `beret-badge` & folded welt seam `beret-welt`), `ushanka` (quilted crown seam `ushanka-seam` & earflap tie cords `ushanka-cord`), `sensu` (golden outer arc rim `sensu-rim` & crimson silk tassel `sensu-tassel`), and `lantern` (golden hanging hoop `lantern-hook-ring` & crimson silk knot collar `lantern-knot`).
  - **World & Vietnamese 14 (`worldAccessories3d.ts`):** `khandong` (`khandong-crest-rim`, `khandong-pleat`), `quaithao` (`quaithao-ring`, `quaithao-bead`), `canhchuon` (`canhchuon-trim`, `canhchuon-pin`), `mulan` (`mulan-pom`, `mulan-brow`), `lotushalo` (`lotushalo-ray`, `lotushalo-pearl`), `gat` (`gat-top-rim`, `gat-tassel`), `kabuto` (`kabuto-mabizashi`, `kabuto-rivet`), `sombrero` (`sombrero-cord`, `sombrero-stitch`), `nemes` (`nemes-cobra-hood`, `nemes-tail`), `marigold` (`marigold-stamen`, `marigold-ribbon`), `kimco` (`kimco-plume`), `drum` (`drum-center`, `drum-cord`), `flute` (`flute-node`, `flute-embouchure`), and `feathered` (`feathered-ray`, `feathered-gem`).
- Fixed P1 shared clay material disposal bug in `src/game/engine/tohe3d/ToHe3DScene.ts` (`collectClayMaterialSet` + `disposeObjectTree(root, sharedMaterials)`): mascot, rigid eye, accessory, and drag-preview rebuilds now dispose owned geometries and cloned preview materials while preserving shared `activeClayMats` GPU shader programs (full `dispose()` still releases all materials on teardown).
- Added Milestone 13 unit tests in `tests/clay-shader.test.ts` validating `aThickness` and signature cultural details across all 20 accessories and verifying shared `ClayMaterialSet` preservation during `disposeObjectTree` rebuilds (96/96 tests passing).

## Milestone 12 — World & Legendary Figurine Sculpting Pass + Celadon Porcelain & Vermilion Lacquer Clay Finishes
- Shared the hand-pinched `addNeckFillet` helper (`src/game/engine/tohe3d/mascots3d.ts` -> `src/game/engine/tohe3d/worldMascots3d.ts`) across all jointed international & legendary figurines to eliminate hard sphere-to-torso seams.
- Completed a deep proportion, silhouette, and signature cultural sculpt pass across all **12 world & legendary figurines** in `src/game/engine/tohe3d/worldMascots3d.ts`:
  - **Maneki Neko (`maneki`)**: smooth neck fillet, embossed golden oval koban coin (`maneki-koban-emboss`), rosy raised paw pad (`maneki-paw-pad`), and curled clay tail (`maneki-tail`).
  - **Haetae (`haetae`)**: smooth neck fillet, sculpted curled brow tufts (`haetae-brow-tuft`), and upright guardian tail (`haetae-tail`).
  - **Panda (`panda`)**: smooth neck fillet, sculpted seated hind feet (`panda-foot`), and bamboo stalk leaf blades (`panda-bamboo-leaf`).
  - **Barcelos Rooster (`rooster`)**: smooth neck fillet, scalloped golden neck ruff (`rooster-ruff`), and sculpted heel spurs (`rooster-spur`).
  - **Matryoshka (`matryoshka`)**: ornamental golden shawl border (`matryoshka-shawl-trim`) and braided folk skirt hem (`matryoshka-hem`).
  - **Festival Elephant (`elephant`)**: smooth neck fillet, golden saddle-blanket border trim (`elephant-blanket-trim`), and sculpted toenail-rimmed feet (`elephant-foot`).
  - **Axolotl (`axolotl`)**: smooth neck fillet, translucent dorsal crest (`axolotl-dorsal-crest`), and curved swimming tail fin (`axolotl-tail-fin`).
  - **Bastet (`bastet`)**: smooth neck fillet, sculpted regal forepaws (`bastet-paw`), and twin golden anklets (`bastet-anklet`).
  - **Thánh Gióng (`giong`)**: smooth neck fillet, armored shoulder pauldrons (`giong-pauldron`), and riding boots (`giong-boot`).
  - **Rùa Vàng Hồ Gươm (`turtle`)**: smooth neck fillet and sculpted sacred turtle tail (`turtle-tail`).
  - **Daruma (`daruma`)**: auspicious golden belly stripes (`daruma-gold-stripe`) and golden collar trim (`daruma-collar-trim`).
  - **Andean Llama (`llama`)**: smooth neck fillet, sculpted standing legs (`llama-leg`), and fluffy curved tail (`llama-tail`).
- Expanded procedural clay finishes in `src/studio/studioEconomy.ts` and `src/game/engine/tohe3d/clayShader.ts` from 2 to **4 museum-grade finishes**, adding **Men Ngọc Lý–Trần (`celadon_porcelain`)** (jade-tinted crackle porcelain clearcoat) and **Sơn Mài Son Thếp (`lacquer_vermilion`)** (deep Vietnamese vermilion lacquer mirror gloss with warm gold sheen).
- Added Milestone 12 unit tests in `tests/clay-shader.test.ts` covering all 12 world figurines' `aThickness` + signature sculpted parts and the new `celadon_porcelain` & `lacquer_vermilion` shader finish profiles (94/94 tests passing).

## Milestone 11 — Deep Silhouette, Smooth Clay Neck Fillets & Folk Anatomical Sculpting Across All 10 Vietnamese Figurines
- Added a reusable hand-pinched `addNeckFillet` (`LatheGeometry` with baked thick `aThickness`) in `src/game/engine/tohe3d/mascots3d.ts` to eliminate hard sphere-to-torso seams across all jointed Vietnamese folk figurines.
- Completed a deep proportion, silhouette, and signature folk detail sculpting pass across all **10 Vietnamese folk figurines** in `src/game/engine/tohe3d/mascots3d.ts`:
  - **Carp (`carp`)**: sculpted crescent gill covers (`carp-gill`), golden forehead fortune pearl (`carp-forehead-pearl`), and golden tail-peduncle clay band (`carp-tail-band`).
  - **Lotus (`lotus`)**: jade stem-calyx collar (`clay-neck-fillet`) and 10-piece golden stamen halo (`lotus-stamen`).
  - **Dragon (`dragon`)**: smooth neck fillet, sculpted folk nostrils (`dragon-nostril`), 6 layered Lý/Trần cheek/nape mane tufts (`dragon-mane`), and golden paw claw-pads.
  - **Cat (`cat`)**: smooth neck fillet, golden auspicious forehead mark (`cat-forehead-mark`), and rosy toe-bean paw pad (`cat-paw-pad`) on the raised beckoning paw.
  - **Dragonfly (`dragonfly`)**: smooth neck fillet, curled golden antennae (`dragonfly-antenna`), and golden upper wing-spar ribs (`dragonfly-wing-rib`).
  - **Rabbit (`rabbit`)**: smooth neck fillet, festive Mid-Autumn crimson ribbon collar (`rabbit-collar`), and sculpted seated hind feet (`rabbit-foot`).
  - **Phoenix (`phoenix`)**: tapered graceful neck fillet, 6 scalloped golden neck-ruffle feathers (`phoenix-ruffle`), and secondary accent wing plumage (`phoenix-wing-secondary`).
  - **Buffalo (`buffalo`)**: smooth neck fillet, sculpted nostrils (`buffalo-nostril`), charcoal hoof caps (`buffalo-hoof`), and curved buffalo tail with tufted charcoal tip (`buffalo-tail`).
  - **Chú Tễu (`teu`)**: smooth cream neck fillet, festive golden neckline collar trim (`teu-collar`), and seated folk slipper feet (`teu-foot`).
  - **Monkey King (`monkey`)**: smooth neck fillet, golden shoulder pauldrons (`monkey-pauldron`), trailing crimson circlet ribbons (`monkey-circlet-ribbon`), and curled agile tail (`monkey-tail`).
- Added Milestone 11 unit test in `tests/clay-shader.test.ts` validating `aThickness` and all signature sculpted parts across all 10 `FOLK_BASE_IDS` (92/92 tests passing).

## Milestone 10 — Soulful 3D Figurine Faces, Illustrated Folkloric Intro, Tactile Cozy Game Order UI & Automated Web QA Gate
- Authored `docs/SPEC_3D_SOUL_AND_INTRO.md` establishing the 3D figurine soul & sharpness specification and the Milestones 10–12 roadmap.
- Upgraded `addClayFace` (`src/game/engine/tohe3d/mascots3d.ts`) across all **22 figurines** with multi-layered soulful eyes (warm amber lower iris crescent, primary + secondary specular catchlights, sculpted upper eyelid rim), expressive eyebrows tailored to all 4 `FaceId`s (`smile`, `proud`, `wink`, `awe`), upturned wink lash flicks, and sculpted mouths with corner dimples and lip warmth.
- Sharpened Three.js studio rendering (`webglQuality.ts`, `ToHe3DScene.ts`, `clayShader.ts`): upgraded shadow maps to **2048×2048** (desktop) / **1024×1024** (mobile, preserving the 75% mobile shadow-texel reduction), tightened the key-light shadow frustum (`±2.05`), tuned shadow bias/normalBias/radius, sharpened studio softbox focus, and added subtle screen-space curvature cavity shading (`cavityShade`) for crisp sculpted contours.
- Replaced photo-based `CraftFilm` (`src/studio/CraftFilm.tsx`, `src/studio/studio.css`) with a **4-act illustrated Vietnamese folkloric Stitch + `framer-motion` intro** inspired by `docs/showcase/landing-v6.png` (zero pixel-art, zero real human hands/photos, zero WebGL): sunset village eaves, swaying silk lanterns, woven `mẹt tre` tray with botanical clay mounds, stylized folk artisan silhouette sculpting the figurine, and a glowing golden-vermilion light stream swirling into the Tò He to breathe life into it.
- Replaced the native `<select>` language bar in `src/studio/StudioLangToggle.tsx` with a compact tactile icon button + accessible 12-language floating popover (auto-aligned to viewport bounds).
- Redesigned the Order Briefing & Mode Selection card (`src/studio/StudioWorkshop.tsx`, `src/studio/OrderTargetPreview.tsx`, `src/studio/studio.css`) as a tactile cozy casual game UI with zero overflow on desktop and mobile: wrapped top bar separating navigation from tactile gold coin/shop/utility pills, illustrated SVG target craft preview pedestal with botanical pigment chips, upgraded 2×2 Challenge Trial tiles with custom Lucide icons + duration pills + active glow & checkmark badge, juicy 3D pressable `Ready` CTA, and a golden secondary `Daily Mystery` reward banner.
- Locked the warm Vietnamese Tò He village craft design system in `DESIGN.md` (warm parchment `--cream: #FAF0D8`, lacquer ink `--ink: #2B170B`, bamboo borders, 3D tactile bevels, zero white bars, zero native white `<select>` controls, zero AI slop, zero overflow).
- Completed a full anti-white-bar & tactile craft sweep across `src/studio/studio.css`, `src/app/globals.css`, `src/game/components/GameBenchCanvas.tsx`, `src/studio/StudioApp.tsx`, and `src/studio/StudioWorkshop.tsx`: styled all `.stitch-tools select` dropdowns with custom parchment gradients and terracotta chevrons, upgraded `.teak-btn` and `GameBenchCanvas` overlay pills, unified `:focus-visible` to `2px solid var(--red)`, upgraded the Modes "Free" card and Shop/Codex modals to warm parchment gradients, and added scroll-to-top resets so mobile Studio Bench headers never clip.
- Added automated pre-push headless Chromium Web UI & layout QA gate (`scripts/verify-web-ui.py`, `npm run verify:ui`) plus multi-round adversarial **Elephant-Goldfish Model (EGM)** visual review (`google/elephant-goldfish-model`) verifying desktop (`1440×900`) and mobile (`390×844`) viewports against the static `out/` export (zero console/page errors, zero broken `<img>`, zero white/bleached bars, zero horizontal/container overflow, mandatory Shop & Codex modal verification, and `rect.top >= 0` mobile header visibility).
- Added Milestone 10 unit tests in `tests/clay-shader.test.ts` and updated `tests/studio-entry.test.ts` & `tests/atelier-engine.test.ts` (91/91 tests passing).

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
