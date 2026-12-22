# DESIGN.md — Tò He Studio Craft Design System (LOCKED)

> **Status:** LOCKED (`v1.0`). Every screen, HUD bar, control, modal, card, and 3D bench overlay in `nguyenthanhthe/to-he-craft` **must** conform to this specification. Automated verification (`npm run verify:ui` / `scripts/verify-web-ui.py`) and multi-round Elephant-Goldfish Model (EGM) visual audits enforce these rules before any push to `main`.

---

## 1. Cultural & Aesthetic North Star

Tò He Studio is a warm, tactile, traditional Vietnamese folkloric village craft game rooted in hand-sculpted rice-dough figurines (*Tò He* — Xuân La heritage).

- **Feel:** Cozy, sunlit bamboo artisan bench, handmade *dó* parchment cards, carved lacquerware buttons, botanical pigments, and expressive 3D clay figurines with soulful eyes (*có hồn*).
- **Reference Visual Anchor:** `docs/showcase/landing-v6.png` — warm illustrated Vietnamese folkloric storytelling, never pixel-art, never sterile SaaS/Tailwind defaults, never real human hand photography.

---

## 2. Locked Color System (Warm Craft Palette)

All surfaces must live within the warm parchment-to-lacquer spectrum. **Pure white (`#FFFFFF` / `rgb(255, 255, 255)`) and bleached near-white (`#FFFDF6`–`#FFFFFF` where `R - B < 18` at `R > 245`) are strictly banned on UI bars, cards, buttons, pills, and `<select>` controls.**

| Token / Role | Hex / Gradient | Usage |
|---|---|---|
| **Bench Parchment Base** (`--cream`) | `#FAF0D8` | Primary warm surface, text on dark vermilion lacquer |
| **Card Parchment Gradient** | `linear-gradient(180deg, #FBF2DD 0%, #F4E4C3 100%)` | Modals, Order Briefing card, Studio Bench shell, Popovers |
| **Tactile Control Parchment** | `linear-gradient(180deg, #FAF0D8 0%, #EED9B0 100%)` | Secondary buttons, custom `<select>` controls, HUD pills, 3D tray overlays (`Quick Knead`, `360°`, `Swirl to Knead`) |
| **Subtle Inset Parchment** | `#F7E8C8` / `#F3E1BC` | Heritage notes, inner badges, inactive tabs, Shop/Codex cards |
| **Carved Bamboo Border** | `#C6A063` / `#D4AE72` | 1.5px–2px structural borders |
| **3D Press Lip Shadow** | `#B88F52` / `#CAA067` | Tactile 2px–5px bottom edge on elevated cards & buttons |
| **Vermilion Lacquer Primary** (`--red`) | `linear-gradient(180deg, #D44426 0%, #A82B15 100%)` | Primary CTAs (`Ready / Start`), active Challenge card, active tabs |
| **Lacquer Deep Lip** | `#6D2110` / `#75200E` | Primary CTA 3D bottom lip & active press depth |
| **Bamboo Gold Reward** | `linear-gradient(135deg, #FBE7A8 0%, #F4CE6A 100%)` | Coin counter badge, Daily Mystery reward banner, active checkmarks |
| **Jade Botanical Accent** | `#2D7A4F` / `#DFF0DC` | Equipped state, keepsake saved notice, foliage accents |
| **Lacquer Ink Text** (`--ink`) | `#2B170B` (primary), `#5B3820` (secondary) | High-contrast warm dark brown ink (never cold `#000` or cool gray `#64748b`) |

### Seasonal Festival Themes
Seasonal themes (`tet`, `midautumn`, `spring`) may shift accent hues (crimson, lantern amber, blossom jade) while preserving warm parchment surfaces, tactile depth, and zero white bars.

---

## 3. Tactile 3D Game Depth & Chrome Rules

1. **Tactile Elevation:** Interactive pills, cards, and CTAs use a subtle warm top bevel (`inset 0 1px 0 rgba(255, 246, 224, 0.85)`), crisp 1.5px–2px bamboo/lacquer border, and a 2px–5px bottom press lip (`box-shadow: 0 3px #B88F52`). Active press translates `translateY(2px)` and compresses the lip.
2. **Focus Accessibility (No Browser-Blue Rings):** All focusable controls inside `.stitch-studio` use `:focus-visible { outline: 2px solid var(--red); outline-offset: 2px; }` — never generic browser-blue focus outlines.
3. **Typography:**
   - Display & body copy use the warm Studio sans/serif stack in `--ink` (`#2B170B`).
   - Timers, coin counts, duration chips (`60s`), and mix percentages (`0%`–`100%`) use tabular monospace (`var(--font-mono), monospace`).
4. **No Native White `<select>` Bars:**
   - Language switcher is a compact tactile pill (`<Globe>` + code + caret) opening a custom floating parchment listbox (`role="listbox"`) that auto-aligns left/right to stay inside the viewport on mobile (`390×844`) and desktop (`1440×900`).
   - Studio Bench selectors (`Pigment 1`, `Pigment 2`, `Shape`, `Face`, `Accessory`, `Lighting`) must use `appearance: none` with the **Tactile Control Parchment** gradient, carved bamboo border, 3D bottom lip, and custom terracotta chevron icon—never browser-default white `<select>` chrome.
5. **Order & Mode Selection Hierarchy:**
   - **Top Bar:** Navigation (`Modes`) separated on the left; player stats (gold coin pill) + Shop pill + Sound + compact Language pill grouped on the right with wrapping support.
   - **Target Preview Pedestal:** Dedicated illustrated woven-tray SVG pedestal showing target figurine, accessory, and botanical pigment blend chips.
   - **2×2 Challenge Mode Cards:** Custom Lucide icon per mode, separate duration pill (`60s` / `90s` / `75s` / `45s`, never duplicated inside the title), generous padding, and active vermilion + golden glow + checkmark badge.
   - **Action Hierarchy:** Juicy pressable 3D vermilion primary CTA (`Ready`) above a solid golden `Daily Mystery` reward banner (never a plain dashed box).
6. **Intro / CraftFilm (`src/studio/CraftFilm.tsx`):**
   - Wordless 4-act illustrated Vietnamese folkloric Stitch + `framer-motion` SVG animation (village workshop -> artisan sculpting -> swirling golden spirit light stream -> living Tò He awakening).
   - Zero `<img>` photos, zero pixel-art, zero WebGL in intro.

---

## 4. Explicitly Banned Patterns (Hard Fail in QA)

1. **Zero White Bars:** No pure-white `#FFFFFF` or bleached near-white (`R >= 252, G >= 252, B >= 246`) backgrounds on any button, pill, `<select>`, header, card, or modal.
2. **Zero AI Slop:** No generic flat gray/white Tailwind cards, no mismatched fonts/chrome, no dashed placeholder boxes for primary/reward actions, no unstyled browser defaults.
3. **Zero Overflow:** `document.documentElement.scrollWidth <= window.innerWidth` and zero child elements protruding outside outer cards/modals on both desktop (`1440×900`) and mobile (`390×844`).
4. **Zero Console/Page Errors or Broken Images:** Zero runtime console errors, uncaught exceptions, or `<img>` elements with `naturalWidth === 0`.

---

## 5. Mandatory Multi-Round Verification Gate

Before any UI change is committed to `main` (which auto-deploys to `https://tohe-ulis.pages.dev`):

1. Run full automated suite:
   ```bash
   npm test
   npx next typegen && npx tsc --noEmit
   npm run lint
   npm run build
   npm run verify:ui
   ```
2. Visually inspect all generated headless Chromium screenshots (`intro`, `modes`, `order-modal`, `studio`, `shop`, `codex` across desktop `1440×900` and mobile `390×844`).
3. Run an adversarial **Elephant-Goldfish Model (EGM)** multi-round review: a fresh, isolated Goldfish critic audits `DESIGN.md` compliance against the rendered screenshots and source files, reporting any Blocker/Major/Nit findings. Fix all Blockers and Majors and re-verify in a subsequent round until clean.
