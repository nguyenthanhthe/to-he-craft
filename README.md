# Tò He Craft — Interactive Vietnamese Folk Clay & 7-Language Web Game

[![Play Live](https://img.shields.io/badge/Play%20Live-tohe--ulis.pages.dev-C93B2B?style=for-the-badge&logo=cloudflarepages&logoColor=white)](https://tohe-ulis.pages.dev)
[![License: AGPL-3.0-only](https://img.shields.io/badge/License-AGPL--3.0--only-FDBA49?style=for-the-badge)](./LICENSE)
[![Languages: 7](https://img.shields.io/badge/Languages-EN%20%7C%20KR%20%7C%20JP%20%7C%20FR%20%7C%20CN%20%7C%20RU%20%7C%20VI-2E7D4F?style=for-the-badge)](#7-languages-with-217-native-neural-voices)
[![Mascots: 10](https://img.shields.io/badge/Sculpted%20Mascots-10%20Folk%20Figurines-8F2418?style=for-the-badge)](#10-hand-sculpted-folk-clay-mascots)

> **Sculpt Vietnamese folk rice-dough figurines on a woven bamboo tray, blend 5 natural plant dyes, carve bamboo-comb patterns, toggle silk glaze shimmer, and play across 7 languages with 217 studio-mastered neural voice clips.**

**Play instantly in any desktop or mobile browser — zero install, zero login:**
**[https://tohe-ulis.pages.dev](https://tohe-ulis.pages.dev)**

![Tò He Craft v6 Landing](docs/showcase/landing-v6.png)

---

## Highlights (v6 Studio Release)

### 10 Hand-Sculpted Folk Clay Mascots
Sculpt and dynamically dye 10 folk figurines mounted on bamboo skewers with traditional crimson *còi tò te* whistles, paired with 6 cultural props (*Nón Lá*, *Sensu Fan*, *French Beret*, *Hanbok Crown*, *Festival Lantern*, *Ushanka*) and toggleable **Clay Glaze Shimmer**:

| Classic 6 Mascots | New in v6 (4 Folk Legends) |
| :--- | :--- |
| Lucky Carp (*Cá Chép*) · Lotus (*Hoa Sen*) · Dragon (*Rồng*) · Lucky Cat (*Mèo May Mắn*) · Dragonfly (*Chuồn Chuồn*) · Moon Rabbit (*Thỏ Ngọc*) | **Folk Phoenix** (*Phượng Hoàng*) · **Golden Buffalo** (*Trâu Vàng*) · **Chú Tễu** (*Folk Jester*) · **Monkey King** (*Tôn Ngộ Không*) |

![4 New Clay Mascots](docs/showcase/mascots-v6.png)

### 4 Playable Game Modes
- **Village Orders (Story Mode):** Serve 7 international guests, decode their natural-dye + mascot + prop requests, unlock **7-language Cultural Bridge folklore cards**, and collect keepsake postcards.
- **60s Festival Rush (Arcade Mode):** Beat a real 60-second clock with fast-serve combos (`×1` → `×4 FEVER!`) and persistent personal high scores.
- **Daily Mystery Tò He:** A deterministic UTC daily folk order shared by all players worldwide, with daily completion stamps and streak tracking.
- **Free Sculpt & Live Auditorium Stage Wall (`/stage`):** Create freely, take **MediaPipe Hand-Tracked AR Photo Booth** snapshots holding your figurine in your palm, export crisp PNG postcards, or plant your creation onto a real-time Cloudflare D1 Stage Wall.

| 60s Festival Rush — Folk Phoenix (Desktop) | Mobile 60s Rush — Japanese (`孫悟空`) |
| :---: | :---: |
| ![Festival Rush Desktop](docs/showcase/rush-phoenix-v6.png) | ![Festival Rush Mobile](docs/showcase/mobile-rush-v6.png) |

### 7 Languages with 217 Native Neural Voices
Switch seamlessly between **English (`EN`)**, **Korean (`KR`)**, **Japanese (`JP`)**, **French (`FR`)**, **Chinese (`CN`)**, **Russian (`RU`)**, and **Vietnamese (`VI`)** with full 100%-localized UI (`AUTO / VI / EN` toggle), phonetic guides, and **217 pre-baked neural MP3 voice clips** played through a low-latency **Web Audio API** engine with pentatonic folk SFX.

Browse every mascot, natural dye, prop, and greeting anytime in the built-in **7-Language Artisan Phrasebook & Audio Mastery Passport** (`31` words per language × `7` languages):

| 7-Language Artisan Phrasebook | 5-Star Zero-PII GitHub Feedback |
| :---: | :---: |
| ![7-Language Phrasebook](docs/showcase/phrasebook-v6.png) | ![5-Star Feedback Modal](docs/showcase/feedback-v6.png) |

### Built-in 5-Star Player Rating → GitHub Issues
Players can rate Tò He Craft (1–5★) and report bugs, translation tweaks, audio feedback, or new mascot ideas directly from inside the game (`functions/api/feedback.js`):
- **Zero login, zero personal data collected** (strict same-origin check, honeypot field, per-IP rate limit, automated zero-PII sanitizer).
- Persists to **Cloudflare D1** and automatically opens a labeled issue (`user-feedback`, `cat:*`, `rating:1..5`) in [`nguyenthanhthe/to-he-craft/issues`](https://github.com/nguyenthanhthe/to-he-craft/issues) when `GITHUB_FEEDBACK_TOKEN` is configured, with a guaranteed one-click pre-filled GitHub Issue fallback.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, static export `output: "export"`), React 19, TypeScript 5, Tailwind CSS 4, Framer Motion, Zustand
- **2D Clay & Physics Engine:** HTML5 Canvas (`claySpriteRenderer.ts`, `figurineRenderer.ts`, spring-mass squash/stretch kneading, bamboo-comb groove carving, dynamic glaze shimmer)
- **Audio Engine:** Pure Web Audio API (`soundEngine.ts`) decoding 217 static neural MP3 voice clips + pentatonic folk sound effects
- **AR Hand Tracking:** `@mediapipe/tasks-vision` live webcam hand-landmark overlay (`PhotoBoothModal.tsx`)
- **Edge Backend:** Cloudflare Pages Functions (`functions/api/wall.js`, `functions/api/feedback.js`, `functions/api/tts.js`) + Cloudflare D1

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
npm test            # 19 unit & integrity tests (DNA, 7-lang zero-leak i18n, audio/art assets, D1 wall & feedback API)
npx tsc --noEmit    # Strict TypeScript check
npm run lint        # ESLint + React Compiler hooks check
npm run build:plain # Production static export into out/
```

### Enabling Automatic GitHub Issue Creation on Cloudflare Pages

Create a **Fine-Grained Personal Access Token** on GitHub scoped strictly to **this repository only** with **`Issues: Read and write`** permission, then bind it as a Cloudflare Pages secret:

```bash
npx wrangler pages secret put GITHUB_FEEDBACK_TOKEN --project-name <your-pages-project>
```

---

## Cultural Note & License

Tò He Craft is lovingly inspired by traditional Vietnamese folk rice-dough figurine artistry (*nặn tò he*). It is an independent open-source software project created by **Nguyễn Thanh Thế** ([`@nguyenthanhthe`](https://github.com/nguyenthanhthe)).

Licensed under **[GNU Affero General Public License v3.0 (`AGPL-3.0-only`)](./LICENSE)**. See [NOTICE](./NOTICE) for attribution and network-deployment requirements.
