<div align="center">

# Tò He Studio

### 3D Vietnamese Folk Rice-Dough Sculpting Game & Cultural Craft Workshop

[![CI: Test & Build](https://github.com/nguyenthanhthe/to-he-craft/actions/workflows/test-and-build.yml/badge.svg?branch=main)](https://github.com/nguyenthanhthe/to-he-craft/actions/workflows/test-and-build.yml)
[![Play Live](https://img.shields.io/badge/Play%20Live-tohe--ulis.pages.dev-C93B2B?style=flat-square&logo=cloudflarepages&logoColor=white)](https://tohe-ulis.pages.dev)
[![Three.js WebGL](https://img.shields.io/badge/3D%20Engine-Three.js%20GLSL%20PBR-2E7D4F?style=flat-square&logo=threedotjs&logoColor=white)](#3d-clay-workshop)
[![Next.js 16 + React 19](https://img.shields.io/badge/Stack-Next.js%2016%20%C2%B7%20React%2019%20%C2%B7%20TS%205-1F2937?style=flat-square&logo=nextdotjs&logoColor=white)](#tech-stack--architecture)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-D97706?style=flat-square)](./LICENSE)

**Knead natural plant dyes into soft glutinous rice dough, sculpt 18 multicultural 3D Tò He figurines with 16 traditional headwear & cultural props, carve bamboo-comb textures, toggle silk glaze shimmer, earn Studio coins, and share live 3D keepsake links — all in your browser with zero install.**

[Play Live](https://tohe-ulis.pages.dev) · [Live 3D Demo](#live-3d-showcase) · [Architecture](docs/ARCHITECTURE.md) · [Cultural Heritage](docs/CULTURAL_HERITAGE.md) · [Contributing](CONTRIBUTING.md)

</div>

---

## Live 3D Showcase

<div align="center">
  <img src="docs/showcase/studio-demo.svg" alt="Tò He Studio animated 3D showcase cycling through Mode Selector, 3D Sculpting Bench, Golden Hour Phoenix, Lantern Night Monkey King with Silk Glaze, Keepsake Shelf, and Multicultural Studio Shop" width="840" />
  <br />
  <sub><em>Live headless WebGL captures from <code>main</code> — real-time Three.js GLSL clay subsurface scattering, soft studio shadows, multi-dough part coloring, and bilingual Vietnamese/English Studio UI.</em></sub>
</div>

---

## Screenshot Gallery

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/showcase/studio-bench.svg" alt="Tò He Studio 3D Sculpting Bench — Spring Dragon with Nón Lá" width="100%" />
      <br />
      <sub><strong>3D Sculpting Bench</strong> — GLSL clay shader, bamboo skewer &amp; <em>còi tò te</em> whistle, multi-part dough palette, heritage captions</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/showcase/studio-shop.svg" alt="Tò He Studio Shop — Multicultural Figurines & Cultural Headwear" width="100%" />
      <br />
      <sub><strong>Studio Coin Shop</strong> — Unlock 8 world figurines, 10 cultural headwear/props, and special glaze finishes</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/showcase/studio-modes.svg" alt="Tò He Studio Mode Selector" width="100%" />
      <br />
      <sub><strong>Studio Entry &amp; Modes</strong> — Stitch + Motion opening film into 60s Challenge &amp; Free Workshop</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/showcase/studio-mobile.svg" alt="Tò He Studio Mobile 3D Touch Workshop" width="230" />
      <br />
      <sub><strong>Mobile Touch Workshop</strong> — Responsive 360° touch turntable, Web Audio unlock, collapsible tool drawer</sub>
    </td>
  </tr>
</table>

---

## Highlights & Feature Matrix

### 3D Clay Workshop
- **Custom GLSL Clay Material & Subsurface Scattering (`clayMaterials.ts`):** Soft warm-rim translucent rice-dough shading, crisp 2048px PCF soft shadows, studio 3-point lighting, procedural bump grain, and optional **Silk Glaze** clearcoat sheen.
- **Multi-Part Dough Coloring:** Independently paint **Body**, **Accents**, **Crimson**, and **Jade** channels across 5 traditional natural plant pigments (*Rice White*, *Gấc Red*, *Hoa Hòe Gold*, *Chàm Indigo*, *Nhọ Nồi Charcoal*).
- **Tactile Sculpting & Carving:** Spring-mass kneading simulation (`clayPhysics.ts`), guided 2-stroke shaping in Challenge mode, 360° interactive turntable, plumpness slider, bamboo-comb 3D groove carving with undo, and 3 festival lighting moods (*Morning*, *Golden Hour*, *Lantern Night*).
- **Stitch + Motion Opening Sequence (`CraftFilm.tsx`):** Optimized AVIF photography with responsive portrait/landscape art direction, reduced-motion support, and instant click/keyboard skip.
- **Explicit WebGL Recovery:** Studio requires a real WebGL/Three.js context, pauses the Challenge clock on context loss, and surfaces immediate retry controls.

### 18 Multicultural 3D Figurines & 16 Cultural Headwear/Props
Every figurine is mounted on a bamboo skewer with a traditional crimson *còi tò te* clay whistle and accompanied by bilingual (`VI` / `EN`) cultural heritage captions. See [docs/CULTURAL_HERITAGE.md](docs/CULTURAL_HERITAGE.md) for the full catalog.

- **10 Vietnamese Folk Classics (Unlocked Free):** Lucky Carp (*Cá Chép*), Lotus (*Hoa Sen*), Spring Dragon (*Rồng Xuân*), Lucky Cat (*Mèo May Mắn*), Dragonfly (*Chuồn Chuồn*), Moon Rabbit (*Thỏ Ngọc*), Folk Phoenix (*Phượng Hoàng*), Golden Buffalo (*Trâu Vàng*), Folk Jester (*Chú Tễu*), and Monkey King (*Tôn Ngộ Không*).
- **8 World Folk Figurines (Unlockable via Studio Coins):** Maneki-neko (Japan), Guardian Haetae (Korea), Bamboo Panda (China), Gallic Rooster (France), Matryoshka Doll (Russia), Festival Elephant (India), Smiling Axolotl (Mexico), and Royal Bastet (Egypt).
- **16 Cultural Headwear & Props:** *Nón Lá*, *Khăn Đóng* Turban, *Nón Quai Thao*, *Mũ Cánh Chuồn*, *Mũ Lân* Lion Mask, *Lotus Halo*, Japanese *Sensu* Fan & *Kabuto*, Parisian *Beret*, Korean *Jokduri* & *Gat*, *Festival Lantern*, Russian *Ushanka*, Mexican *Sombrero* & *Marigold Crown*, and Egyptian *Nemes*.

### Game Loop, Economy & Shareable 3D Keepsakes
- **Challenge Mode (60s) & Daily Mystery Orders:** Rotating festival orders with two-dye recipes, star ratings, streak multipliers, and a daily bonus mystery craft.
- **Studio Coin Economy & Shop (`studioEconomy.ts`, `StudioShopModal.tsx`):** Earn coins from orders, streaks, and saved keepsakes to unlock world figurines, cultural headwear, and special studio finishes (*Pearl Glaze*, *Festival Gold*).
- **3D Keepsake Shelf & Shareable 3D Links (`studioKeepsakes.ts`):** Save snapshots with full 3D state (figurine, headwear, part colors, grooves, glaze, lighting) safely to `localStorage` with explicit quota/unavailable error feedback, reopen any keepsake onto the live 3D bench (from both the bench shelf and Modes screen), or copy a self-contained base64url `?keepsake=...` link that opens in a read-only 3D viewer with one-click **Remix in Studio**.

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router, pure static export `output: "export"`), React 19, TypeScript 5, Tailwind CSS 4, Motion (`motion/react`)
- **3D Engine:** Three.js WebGL (`src/game/engine/tohe3d/*`), custom GLSL clay shaders, procedural world figurines & cultural headwear builders, spring-mass kneading physics (`src/atelier/engine/clayPhysics.ts`)
- **State & Audio:** Pure TypeScript craft session reducer (`src/game/engine/craftSession.ts`), deterministic figurine DNA (`src/atelier/engine/figurineDna.ts`), procedural Web Audio API folk SFX & pentatonic BGM (`src/game/audio/soundEngine.ts`)
- **Security & Build Hardening:** Zero server secrets, strict URL payload validation, post-build static bundle secret scan (`scripts/harden-out.mjs`), and GitHub Actions CI (`test-and-build.yml`)

Read the full technical deep dive in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

---

## Quick Start (Local Development)

Requires **Node.js 22+** and **npm 10+**.

```bash
git clone https://github.com/nguyenthanhthe/to-he-craft.git
cd to-he-craft
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in any WebGL-capable browser.

### Verification & Build Commands

```bash
npm test                               # 70 unit & contract tests (atelier, 3D bench, economy, keepsakes, security)
npx next typegen && npx tsc --noEmit   # Strict TypeScript type checking
npm run lint                           # ESLint check (0 errors / 0 warnings)
npm run build                          # Production static export into out/ + secret scan
```

---

## Documentation

| Document | Description |
| :--- | :--- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, Three.js 3D pipeline, state machines, economy & keepsake URL codec |
| [docs/CULTURAL_HERITAGE.md](docs/CULTURAL_HERITAGE.md) | Authentic Vietnamese Tò He craft heritage, natural botanical pigments, and 18-figurine + 16-headwear catalog |
| [docs/stitch-delivery.md](docs/stitch-delivery.md) | Stitch visual design delivery & art-direction notes |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to set up locally, run checks, add figurines/headwear, and submit clean contributions |
| [CHANGELOG.md](CHANGELOG.md) | Milestone-by-milestone release history |
| [SECURITY.md](SECURITY.md) | Static-export security model, URL payload validation, and vulnerability reporting |

---

## Cultural Note & License

Tò He Studio is lovingly inspired by traditional Vietnamese folk rice-dough figurine artistry (*nặn tò he*). It is an independent open-source software project created by **Nguyễn Thanh Thế** ([`@nguyenthanhthe`](https://github.com/nguyenthanhthe)).

Project-authored source code is licensed under **[Apache License 2.0 (`Apache-2.0`)](./LICENSE)**. See [NOTICE](./NOTICE) for attribution and scope. Artwork, audio, fonts and third-party materials are not relicensed by this change.
