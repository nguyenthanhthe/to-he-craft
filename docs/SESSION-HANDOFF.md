# Tò He Studio — Session Handoff

> **Last Updated:** 2026-12-24 (ULIS Innovation 2026 — Bảng B mentor demo ready)  
> **Release Commit:** `788ade7` (`feat(release): sunlit 3D Booth entry, 6-lang ULIS sync, reliable voice, StudioWardrobe & studio polish`)  
> **GitHub Repo:** `https://github.com/nguyenthanhthe/to-he-craft` (branch `main`, public)  
> **Live Production:** `https://tohe-ulis.pages.dev`  
> **Latest Production Deploy:** `ccdd6930-e097-44e8-8b3f-829550e31016` (`https://ccdd6930.tohe-ulis.pages.dev`, branch `main`)

---

## 1. Release Status & Verification (`788ade7`)

| Gate | Result |
| :--- | :--- |
| `npm test` | **139/139 PASS** (includes `sound-and-i18n`, `intro-3d`, `transparency-feedback`, naming guard) |
| `npm run lint` | **0 errors, 0 warnings** |
| `npx tsc --noEmit` | **0 errors** |
| `npm run build && node scripts/harden-out.mjs` | **PASS** (static export `out/`, 25 JS chunks hardened, secret scan clean) |
| PC Live (`127.0.0.1:4918`) | `PC_ULIS_RELEASE_OK` — 6 langs, 0 `<select>`, 22/22 real 3D thumbnails, 0 console errors |
| MuMu Android (`127.0.0.1:16608`) | `MUMU_ULIS_OK` — 0 `<select>`, 22 cards, 0 overflow, CTAs above fold on 360×560 |
| Cloudflare Pages Production | **HTTP 200** on `https://tohe-ulis.pages.dev` (deploy `ccdd6930`, source `788ade7`, branch `main`) |

---

## 2. Current Architecture

- **Default Entry (Living Sunlit 3D Booth):** Loads directly into the sunlit interactive 3D booth (`src/studio/FairEntry.tsx` / `StudioWorkshop.tsx`). The procedural 3D intro (`ToHeIntroScene.ts`) is preserved behind `?intro=1` and deferred for Finals polish.
- **6 Core ULIS Languages (`src/studio/studioI18n.ts`):** `vi`, `en`, `ja`, `ko`, `zh`, `fr` — synchronized across Booth, CarpDemo, CarpGift, FairEntry, Wardrobe, Settings, Onboarding, Transparency, Feedback, and ErrorBoundary.
  - Cultural accuracy verified: `KO` `"단짜인(Đàn tranh)"`, `ZH` `"越南古筝（đàn tranh）"` + anchored `"Tò He"`, `FR` `"Activer le son"` / `"Noir d’éclipte"`.
- **Audio & Voice (`src/studio/soundEngine.ts`):**
  - 6 disk voice directories under `public/audio/voice/{vi,en,jp,kr,cn,fr}/` (31 MP3s each; mapping `ja→jp`, `ko→kr`, `zh→cn`), plus `ru/`.
  - Web Speech TTS fallback when an MP3 is missing.
  - 3 independent volume channels (`bgm`, `sfx`, `voice`, allowing `0%`) respected across Howler, HTMLAudio, TTS, `silenceEffects()`, and BGM ducking/restore.
  - Checks `isContextResumable(ctx)` (`suspended || interrupted`).
- **Studio Wardrobe (`src/studio/StudioWardrobe.tsx`):**
  - Replaces all 6 legacy `<select>` dropdowns with visual cards powered by **32 rendered 3D WebP thumbnails** (`scripts/render-studio-assets.py` using Python Playwright + Pillow against `/qa/thumbs.html`).
  - Supports arrow-key focus navigation, filter chips, 3-column grid, and equipped finish badges.
- **Studio Shell & Polish:** `StudioBootLoader`, `StudioSettingsModal`, `StudioOnboarding`, `StudioErrorBoundary`, confetti + tò te whistle SFX, `TransparencyModal` (sources/licenses/AI disclosure), `FeedbackModal`, and `culturalGlossary.ts`.
- **Earlier Milestones Included in `main`:**
  - `a158c21`: Phases 4.2–4.4 craft notes, carp awakening, gift card.
  - `2a81ea2`: Deleted `docs/HANDOFF.html`, `CarpPrint.tsx`, legacy 2D Stitch AVIFs, `landing-village.webp`; added `ToHeIntroScene.ts`, `culturalGlossary.ts`, `TransparencyModal.tsx`, `FeedbackModal.tsx`.

---

## 3. Deferred Finals Backlog (Non-Blocking for Mentor Demo)

1. **Deep Catalog Localization (`worldCatalog.ts`):** UI chrome is 100% synced in 6 langs, but deep names/descriptions of the 22 figurines and 21 accessories still fall back to VI/EN in `JA/KO/ZH/FR`.
2. **CSS Cleanup:** Rename `CarpGift.module.css` → `CarpGift.css` (currently relies on the Next.js 16.4.6 Turbopack CSS caveat).
3. **Cinematic Intro (`?intro=1`):** Redesign with Blender/video or richer camera/lighting choreography for the Finals stage.
4. **Mobile Wardrobe Polish:** On 360×560 (`mumu-ulis-wardrobe`), thumbnail grid sits below the initial fold due to Chrome URL bar + header + 3D preview; PC filter chips (`ulis-4-wardrobe-vi`) wrap onto 2 rows.
5. **QA Script Timing:** `scripts/check-carp.py` needs a timing wait adjustment after the Booth travel animation if re-run in future sessions.

---

## 4. Repo Invariants & Gotchas (Do Not Break)

- **Naming Guard (`test_guard_zero_legacy_village_name_repo_wide` in `tests/atelier-engine.test.ts`):** Scans all tracked/text files outside `node_modules/.next/out` and `task/`. Never write legacy village names or old district names anywhere in code or docs.
- **Next.js 16.4.6 + Turbopack CSS (`next.config.ts`):** `*.css` routes through `@tailwindcss/turbopack`, bypassing `.module.css` scoping. Use semantic global classes in `src/studio/studio.css`.
- **Detached Eyes in `addClayFace()`:** `addClayFace()` returns `rigidEyes` detached from `built.group`. Any caller of `buildMascot3D` / `buildWorldMascot3D` must manually attach `eye.group` to its parent pivot.
- **Cloudflare Pages Branch:** Production branch is **`main`** (NOT `master`). Always deploy with `--branch=main`.
- **3D Thumbnail Generator:** Playwright is installed in **Python** (not Node). Run `scripts/render-studio-assets.py` against `/qa/thumbs.html` (static export).
- **Windows PowerShell 5.1:** Use `;` and `$LASTEXITCODE`, never `&&` or `||`.
- **MuMu Android Verification:** Always `am force-stop com.android.chromium` and close stale CDP tabs before capturing screenshots to avoid stale renders.

---

## 5. Key Commands

```powershell
# Quality gates
npm test; npm run lint; npx tsc --noEmit

# Production static export + hardening
npm run build; node scripts/harden-out.mjs

# Deploy to Cloudflare Pages (Production branch: main)
npx --yes wrangler pages deploy out --project-name=tohe-ulis --branch=main --commit-dirty=false

# Verify deployments
npx --yes wrangler pages deployment list --project-name=tohe-ulis
```
