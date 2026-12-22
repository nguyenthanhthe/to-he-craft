# Architecture — Tò He Studio

Tò He Studio is a pure client-side **Next.js 16 + React 19 + Three.js WebGL** application exported statically to `out/` (`output: "export"`). All 3D sculpting, physics, audio synthesis, coin economy, keepsake persistence, and shareable 3D links run locally in the browser with zero backend dependencies.

---

## High-Level System Overview

```text
src/
├── app/
│   ├── layout.tsx              # Root layout, fonts (Display, Sans, Mono), metadata
│   ├── page.tsx                # Renders <StudioApp />
│   └── globals.css             # Base tokens & focus-ring accessibility styles
├── studio/
│   ├── StudioApp.tsx           # Top-level state: opening film -> modes -> workshop / shared 3D viewer
│   ├── CraftFilm.tsx           # Stitch + Motion AVIF opening sequence with reduced-motion & skip
│   ├── StudioWorkshop.tsx      # 3D bench UI: Challenge & Free modes, keepsake shelf, share & viewer
│   ├── StudioShopModal.tsx     # Bilingual Studio Shop modal (Figurines / Headwear / Finishes)
│   ├── StudioAudioToggle.tsx   # Mobile-safe Web Audio unlock & mute toggle
│   ├── StudioLangToggle.tsx    # VI / EN language toggle
│   ├── studioEconomy.ts        # Coin balance, streaks, daily mystery, shop unlocks (localStorage)
│   ├── studioKeepsakes.ts      # Full 3D snapshot persistence & strict base64url URL share codec
│   ├── worldCatalog.ts         # 18 figurines (10 VN + 8 World) & 16 cultural headwear/props metadata
│   ├── copy.ts                 # Bilingual UI copy dictionary
│   └── studio.css              # Warm traditional craft-paper styling & responsive mobile drawer
├── game/
│   ├── components/
│   │   └── GameBenchCanvas.tsx # React host for Three.js WebGL canvas, pointer/touch gestures & snapshot capture
│   ├── engine/
│   │   ├── benchRenderer.ts    # Explicit WebGL lifecycle ('initializing' | 'active' | 'context-lost' | 'unavailable')
│   │   ├── craftSession.ts     # Pure Challenge/Free session state machine (timer pause/resume on WebGL loss)
│   │   ├── craftLoopEngine.ts  # Festival orders, kneading readiness, guided 2-stroke sculpt accuracy, grading
│   │   └── tohe3d/
│   │       ├── ToHe3DStudio.ts # Three.js scene, PCF soft shadows, 3 lighting moods, turntable, comb carving
│   │       ├── clayMaterials.ts# Custom GLSL clay PBR + subsurface scattering, procedural grain, silk glaze
│   │       ├── folkFigurines.ts# Procedural 3D builders for classic Vietnamese figurines
│   │       ├── worldFigurines.ts# Procedural 3D builders for 8 international folk figurines
│   │       └── worldAccessories.ts # Procedural 3D builders for 16 Vietnamese & world cultural headwear/props
│   └── audio/
│       └── soundEngine.ts      # Web Audio API folk SFX, tactile drag sound, pentatonic BGM
└── atelier/
    ├── data/atelierCatalog.ts  # Core folk bases, faces, classic accessories
    └── engine/
        ├── figurineDna.ts      # Canonical FigurineDNA schema & groove limits
        ├── pigmentRecipes.ts   # 5 natural botanical pigments & pairwise blending recipes
        ├── clayPhysics.ts      # Spring-mass deformable dough kneading simulation
        └── postcardExporter.ts # Keepsake PNG snapshot helper
```

---

## Core Subsystems

### 1. Three.js 3D Sculpting Pipeline (`src/game/engine/tohe3d/`)
- **Material & Shading (`clayMaterials.ts`):** Uses `MeshPhysicalMaterial` enhanced via `onBeforeCompile` with custom GLSL warm subsurface scattering (SSS) rim glow and subtle procedural micro-grain, plus clearcoat silk glaze toggle.
- **Multi-Part Color Channels:** Figurines map geometry meshes onto four independent channels (`primary`, `secondary`, `red`, `jade`), allowing players to recolor individual sections with any of the 5 natural botanical pigments without rebuilding the entire scene.
- **Lighting & Shadows (`ToHe3DStudio.ts`):** 3-point studio lighting rig with 2048×2048 `PCFSoftShadowMap` shadows across three moods (`morning`, `golden`, `lantern`), subtle floating atmosphere particles, and a woven bamboo tray + *còi tò te* whistle skewer.
- **Explicit WebGL Recovery (`benchRenderer.ts`):** Studio enforces real 3D WebGL (`require3D`). If WebGL is unavailable or triggers `webglcontextlost`, `applyCraftRendererState` pauses the Challenge countdown cleanly and exposes a retry action rather than falling back to a degraded stub.

### 2. Craft Session & Challenge Engine (`craftSession.ts`, `craftLoopEngine.ts`)
- **Pure State Transitions:** All order timers, renderer pause/resume transitions, groove edits/undo, and delivery scoring are pure TypeScript functions covered by unit tests (`tests/atelier-engine.test.ts`).
- **Rotating Orders & Daily Mystery:** `FESTIVAL_ORDERS` rotates across orders via `orderCursor` persisted in `studioEconomy.ts`, while `getDailyMysteryOrderIndex` deterministically selects one bonus Daily Mystery craft per calendar day.

### 3. Studio Economy (`studioEconomy.ts`)
- Tracks coin balance (starting with 120 coins), active streak, completed order count, daily mystery completion date, and unlocked figurines, headwear, and finishes.
- All state is validated and clamped on read from `localStorage` (`tohe_studio_economy_v1`) so malformed or stale storage never crashes the UI.

### 4. Keepsake Persistence & Shareable 3D Links (`studioKeepsakes.ts`)
- **Full 3D Snapshots:** Each saved keepsake stores both a rendered thumbnail (`dataUrl`) and a `StudioKeepsakeSnapshot` (`v: 1` containing `dna`, `studioBaseId`, `studioAccId`, `partColors`, `glaze`, `light`, `activeFinish`), enabling instant 3D reopening onto the bench.
- **Explicit Storage Error Handling:** `saveStudioKeepsakeWithStatus` detects `QuotaExceededError` (`quota`) and disabled/blocked storage (`unavailable`) and returns structured status so `StudioWorkshop` shows clear bilingual feedback instead of failing silently.
- **Strict Share URL Codec:** `encodeStudioSharePayload` / `decodeStudioSharePayload` serializes snapshots as compact base64url JSON in `?keepsake=<token>` (also supporting `#keepsake=`). Decoding enforces a strict 4 KiB token limit, whitelisted enum IDs for bases/accessories/pigments/faces/lights/finishes, clamped groove coordinates, and rejects arbitrary or oversized payloads cleanly.

---

## Build & Verification Pipeline

1. `npm test` — Runs `scripts/run-atelier-tests.mjs` across all 70 unit & contract tests (clay physics, DNA, craft session, 3D catalog, economy, keepsake codec, security guardrails).
2. `npx next typegen && npx tsc --noEmit` — Strict TypeScript type safety across app, studio, and 3D engine.
3. `npm run lint` — ESLint (Next.js core-web-vitals + TypeScript rules, 0 warnings/errors).
4. `npm run build` — Static Next.js export into `out/` followed by `scripts/harden-out.mjs` scanning every emitted JS bundle for accidental secrets or obfuscated artifacts.
