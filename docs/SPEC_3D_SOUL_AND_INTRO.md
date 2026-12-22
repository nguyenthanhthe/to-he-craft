# Specification: 3D Figurine Soul, Studio Rendering Sharpness & Illustrated Folkloric Intro

> **Status:** Active (Milestones 10–14 complete; Milestone 15 queued)  
> **Owner Directive:** *"Tạo hình 3D chuẩn chỉnh, đúng nhân vật, có hồn và sắc nét; Intro mang phong cách minh họa dân gian ấm áp như `docs/showcase/landing-v6.png` (KHÔNG pixel-art, KHÔNG bàn tay người thật), có luồng ánh sáng uốn lượn bay vào Tò He để thổi hồn."*

---

## 1. Artistic North Star

Every screen in **Tò He Studio** should feel like stepping into a sun-drenched, lantern-lit Vietnamese folk craft stall in Xuân La village — hand-illustrated warmth in the intro, transitioning seamlessly into crisp, museum-grade 3D clay sculpture in the interactive studio.

- **Visual Reference:** `docs/showcase/landing-v6.png`
  - **Palette:** Warm vermilion (`#C93B2B`), lacquer crimson (`#972D1B`), apricot-gold sunset (`#F5B95B` / `#FFE1A8`), steamed rice-dough cream (`#FFF8E8`), bamboo ochre (`#D29449`), dark timber ink (`#3A2013`), jade leaf (`#2E7D5B`).
  - **Motifs:** Curved village wooden eaves, swaying red-and-gold silk lanterns (`đèn lồng`), braided bamboo tray (`mẹt tre`), botanical dye bowls, rice-clay mounds, bamboo skewers & carving combs.

---

## 2. Track A — 3D Figurine Soul & Studio Rendering Sharpness

### 2.1 Soulful Layered Faces & Eyes (`src/game/engine/tohe3d/mascots3d.ts`)
Previously, `addClayFace` rendered flat black spheres with a single white dot and minimal brows/mouths, making figurines look static. To give all **22 figurines** (10 Vietnamese folk + 12 world/legendary) unmistakable *"có hồn"* (soulful, expressive presence):

1. **Recessed Eye Socket & Upper Eyelid Rim:**
   - Add a subtle sculpted clay eyelid arc hugging the upper hemisphere of each sesame eye, creating natural facial depth and soft self-shadowing so eyes sit *inside* the clay face rather than floating on the surface.
2. **Multi-Layered Expressive Sesame Eyes:**
   - Base glossy obsidian cornea (`mats.eye`, physical clearcoat) slightly taller than wide (`scale(1, 1.08, 0.74)`) for warm folk appeal.
   - Subtle warm dark-amber lower iris crescent glow embedded inside the lower rim for depth under studio key light.
   - **Dual Specular Catchlights:**
     - Primary crisp upper-left highlight orb (`r * 0.30`).
     - Secondary soft lower-right bounce sparkle (`r * 0.14`) — gives immediate lifelike eye contact from every turntable angle.
3. **Expressive Eyebrows Across All 4 `FaceId`s:**
   - `smile`: soft, gently arched friendly brows.
   - `proud`: confident angled hero brows.
   - `wink`: playful asymmetric raised brow over the open eye + smooth upturned clay wink crease with tiny lash flick.
   - `awe`: lifted surprised brows + enlarged sparkling eyes (`1.26×`).
4. **Sculpted Mouths & Rosy Cheeks:**
   - `smile` / `wink`: smooth curved smile with tiny cheek-corner dimple beads and a soft rosy lower-lip warmth accent.
   - `proud`: confident slightly wider upturned folk grin.
   - `awe`: sculpted rosy O-mouth with dark inner depth sphere so it reads cleanly in 3D from side angles.

### 2.2 Crisp Studio Shadows, Lighting & Clay PBR/SSS (`webglQuality.ts`, `ToHe3DScene.ts`, `clayShader.ts`)
1. **Sharper Shadow Maps (`webglQuality.ts`):**
   - **Desktop:** `maxDpr: 2`, `shadowMapSize: 2048`, `shadowFilter: 'pcf-soft'`, `antialias: true`.
   - **Mobile:** `maxDpr: 1.25`, `shadowMapSize: 1024`, `shadowFilter: 'pcf'`, `antialias: true` (retains the exact 75% mobile shadow-texel reduction and ≥40% pixel fill-rate savings while doubling shadow crispness on both tiers).
2. **Tighter Studio Shadow Frustum & 3-Point Separation (`ToHe3DScene.ts`):**
   - Tighten `keyLight.shadow.camera` frustum from `[-2.5, 2.5]` to `[-2.05, 2.05]` around the figurine stage so every shadow texel maps densely onto clay contours, hats, and accessories.
   - Refine `shadow.bias = -0.00022`, `shadow.normalBias = 0.018`, `shadow.radius = 1.8` to eliminate shadow-acne and soft-blur haloing.
   - Sharpen 3-point studio contrast across Morning, Golden Hour, and Lantern Night (`keyLight` punch + crisp `rimLight` silhouette separation + balanced `hemiLight` fill).
3. **Contour & Micro-Detail Polish (`clayShader.ts`):**
   - Add subtle screen-space curvature / crevice contrast (`cavityFactor`) so sculpted folds, carved comb grooves, scales, and limb seams stay crisp without darkening pastel highlights.
   - Refine studio softbox specular focus (`keyFocus`, `rimFocus`) and grazing Fresnel rim clarity for clean anti-aliased silhouettes.

---

## 3. Track B — Illustrated Folkloric `CraftFilm` Intro (`src/studio/CraftFilm.tsx`)

### 3.1 Hard Constraints
- **NO pixel-art.** Warm, hand-illustrated Vietnamese folkloric vector artwork matching `docs/showcase/landing-v6.png`.
- **NO real human hands or photographic stock frames.**
- **NO WebGL / Three.js imports** in `CraftFilm.tsx` (keeps initial load instant and lightweight).
- **Wordless visual storytelling** (only the accessible skip pill & 4-act progress indicator).
- **Accessible & responsive:** honors `prefers-reduced-motion`, full portrait & landscape framing, keyboard (`Escape` / `Enter` / `Space`) & tap-anywhere skip that unlocks mobile Web Audio BGM.

### 3.2 Four-Act "Breath of Life" Motion Choreography (`framer-motion`)
| Act | ID | Duration | Visual Narrative |
| --- | --- | --- | --- |
| **1** | `village-clay` | `1550ms` | Warm sunset village eaves, swaying crimson silk lanterns, misty bamboo hills, and the woven `mẹt tre` tray holding 5 vibrant botanical clay dough mounds & bamboo skewer. |
| **2** | `artisan-sculpt` | `1850ms` | Stylized illustrated folk artisan silhouette & bamboo shaping comb gently sculpting the rice-dough form atop the skewer as warm clay ribbons & golden motes rise. |
| **3** | `spirit-stream` | `2050ms` | A luminous golden-vermilion stream of light (animated SVG path stroke + glowing halo + trailing firefly sparks) swirls gracefully around the sculpted Tò He figurine. |
| **4** | `breath-of-life` | `2350ms` | The glowing light stream spirals into the figurine's heart and eyes — a warm sun-gold aura blooms, the Tò He's dual-catchlight eyes open alive with rosy cheeks, and it gives a joyful spring bounce before smoothly opening the Studio. |

---

## 4. Multi-Milestone Execution Plan

- **Milestone 10 (Completed):**
  - Core 3D Soul & Sharpness Engine (`addClayFace` layered soulful eyes/eyelids/brows/mouths for all 22 figurines, `webglQuality.ts` `2048`/`1024` crisp shadows, `ToHe3DScene.ts` tight studio shadow frustum & 3-point lighting, `clayShader.ts` crisp contour & softbox polish).
  - Illustrated Folkloric `CraftFilm` v2 (`src/studio/CraftFilm.tsx` + `src/studio/studio.css`) with 4-act Motion choreography and swirling Breath-of-Life light stream.
  - Full unit test coverage, `CHANGELOG.md`, `docs/VERIFICATION.md`, direct commit to `main`, CI + Cloudflare Pages `tohe-ulis` live verification.
- **Milestone 11 (Completed):**
  - Deep silhouette, proportion, and smooth part-joint sculpting pass (`addNeckFillet` + signature anatomical folk details) across all **10 Vietnamese folk figurines** (`src/game/engine/tohe3d/mascots3d.ts`: carp, lotus, dragon, cat, dragonfly, rabbit, phoenix, buffalo, teu, monkey), verified by `tests/clay-shader.test.ts` (92/92 tests).
- **Milestone 12 (Completed):**
  - Deep proportion, `addNeckFillet`, and signature cultural sculpt pass across all **12 international & legendary figurines** (`src/game/engine/tohe3d/worldMascots3d.ts`) + expanded procedural clay finishes (`celadon_porcelain` Men Ngọc Lý–Trần & `lacquer_vermilion` Sơn Mài Son Thếp in `studioEconomy.ts` & `clayShader.ts`), verified by `tests/clay-shader.test.ts` (94/94 tests).
- **Milestone 13 (Completed):**
  - Deep cultural detail & silhouette sculpting pass across all **20 headwear & festival accessories** (`src/game/engine/tohe3d/accessories3d.ts` & `worldAccessories3d.ts`) + P1 shared `ClayMaterialSet` disposal fix (`collectClayMaterialSet` + `disposeObjectTree`) in `src/game/engine/tohe3d/ToHe3DScene.ts`, verified by `tests/clay-shader.test.ts` (96/96 tests).
- **Milestone 14 (Completed):**
  - Performance & Bundle Hardening: decoupled Three.js, Zod, and `Buffer` polyfill from the initial `/` landing route via `clayTypes.ts` + zero-dependency strict DNA validation, added bounding-sphere spatial culling and batched normal/sphere updates in `clayBrushEngine.ts`, and added incremental comb groove carving (`canIncrementallyCarveGrooves`) in `ToHe3DScene.ts` without full mascot rebuilds, verified by `tests/studio-sculpt-brushes.test.ts` (99/99 tests).
- **Milestone 15 (Next):**
  - Mobile GPU & Runtime Polish: mobile shader quality tier (`uQualityTier`) in `clayShader.ts`, shadow-caster culling for tiny details/particles, and removal of dead 2D canvas fallback code paths.
