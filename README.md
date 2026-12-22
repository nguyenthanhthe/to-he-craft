# Tò He Studio — 3D Vietnamese Folk Rice-Dough Sculpting Game

[![Play Live](https://img.shields.io/badge/Play%20Live-tohe--ulis.pages.dev-C93B2B?style=for-the-badge&logo=cloudflarepages&logoColor=white)](https://tohe-ulis.pages.dev)
[![License: AGPL-3.0-only](https://img.shields.io/badge/License-AGPL--3.0--only-FDBA49?style=for-the-badge)](./LICENSE)
[![3D Engine: Three.js](https://img.shields.io/badge/3D%20Workshop-Three.js%20WebGL-2E7D4F?style=for-the-badge)](#3d-clay-workshop)
[![Figurines: 10](https://img.shields.io/badge/Sculpted%20Figurines-10%20Folk%20Mascots-8F2418?style=for-the-badge)](#10-hand-sculpted-3d-folk-figurines)

> **Knead natural plant dyes into soft rice dough, shape 10 traditional Vietnamese folk Tò He figurines in a live Three.js 3D workshop, carve bamboo-comb grooves, toggle silk glaze shimmer, and hand over your creation.**

**Play instantly in any desktop or mobile browser — zero install, zero login:**
**[https://tohe-ulis.pages.dev](https://tohe-ulis.pages.dev)**

---

## Highlights

### 3D Clay Workshop
- **Opening Craft Film (`CraftFilm`):** Optimized AVIF photographic intro sequence with responsive portrait/landscape framing, reduced-motion support, and instant click/keyboard skip.
- **Real-Time Three.js PBR Bench (`GameBenchCanvas` + `ToHe3DStudio`):** Deformable marbled rice dough during kneading, guided 2-stroke shaping, interactive 360° turntable rotation, bamboo-comb 3D groove carving with undo, plumpness sculpting slider, ceramic glaze shimmer, and 3 festival lighting moods (*Morning*, *Golden Hour*, *Lantern Night*).
- **Explicit WebGL Recovery:** Studio requires a real WebGL/Three.js context and gracefully pauses the challenge timer and surfaces retry controls if WebGL is unavailable or context is lost.
- **Bilingual UI (`VI` / `EN`):** Switch cleanly between Vietnamese and English at any time.

### 10 Hand-Sculpted 3D Folk Figurines
Mounted on a bamboo skewer with a traditional crimson *còi tò te* whistle, customizable with 5 natural plant pigments (*Rice White*, *Gấc Red*, *Hoa Hòe Gold*, *Chàm Indigo*, *Nhọ Nồi Charcoal*), 4 clay expressions, and 6 cultural props (*Nón Lá*, *Sensu Fan*, *French Beret*, *Hanbok Crown*, *Festival Lantern*, *Ushanka*):

- **Classic 6:** Lucky Carp (*Cá Chép*) · Lotus (*Hoa Sen*) · Dragon (*Rồng*) · Lucky Cat (*Mèo May Mắn*) · Dragonfly (*Chuồn Chuồn*) · Moon Rabbit (*Thỏ Ngọc*)
- **Folk Legends:** Folk Phoenix (*Phượng Hoàng*) · Golden Buffalo (*Trâu Vàng*) · Chú Tễu (*Folk Jester*) · Monkey King (*Tôn Ngộ Không*)

### 2 Studio Modes
- **Challenge (60s):** Receive a two-dye folk order, knead the dough to readiness, sculpt and style the figurine, and hand it over with a warm greeting before the timer runs out.
- **Free Mode:** Untimed sandbox workshop to experiment freely with pigments, shapes, expressions, accessories, comb carving, glaze, and lighting.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, static export `output: "export"`), React 19, TypeScript 5, Tailwind CSS 4, Framer Motion
- **3D Sculpting Engine:** Three.js PBR WebGL (`src/game/engine/tohe3d/*`), spring-mass kneading physics (`src/atelier/engine/clayPhysics.ts`), deterministic figurine DNA (`src/atelier/engine/figurineDna.ts`), pigment blending (`src/atelier/engine/pigmentRecipes.ts`), and craft session state machine (`src/game/engine/craftSession.ts`, `src/game/engine/craftLoopEngine.ts`)
- **Audio & Keepsakes:** Web Audio API folk SFX/BGM (`src/game/audio/soundEngine.ts`, `src/atelier/engine/folkAudio.ts`) and PNG postcard snapshot exporter (`src/atelier/engine/postcardExporter.ts`)
- **Deployment:** Pure static export (`out/`) hosted on Cloudflare Pages (`wrangler.jsonc`), hardened with post-build secret scanning (`scripts/harden-out.mjs`)

---

## Quick Start (Local Development)

```bash
git clone https://github.com/nguyenthanhthe/to-he-craft.git
cd to-he-craft
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification Commands

```bash
npm test                               # Studio, 3D bench contract, craft session & clay engine tests
npx next typegen && npx tsc --noEmit   # Strict TypeScript check
npm run lint                           # ESLint check
npm run build                          # Production static export into out/ + secret scan
```

---

## Cultural Note & License

Tò He Studio is lovingly inspired by traditional Vietnamese folk rice-dough figurine artistry (*nặn tò he*). It is an independent open-source software project created by **Nguyễn Thanh Thế** ([`@nguyenthanhthe`](https://github.com/nguyenthanhthe)).

Licensed under **[GNU Affero General Public License v3.0 (`AGPL-3.0-only`)](./LICENSE)**. See [NOTICE](./NOTICE) for attribution and network-deployment requirements.
