# Verification Playbook (`pstack`-Style)

Every milestone pushed to `main` follows a repeatable, evidence-gated verification workflow so regressions are caught before code lands.

## 1. Sync & Baseline (`Doctor`)

Ensure local state matches GitHub `main` and dependencies are clean:

```bash
git fetch origin
git status -sb
```

## 2. Automated Checks (`Typecheck + Unit + Property Sweeps + Lint + Static Build`)

Run the full verification pipeline in one pass:

```bash
npm test          # Unit tests + deterministic property/invariant sweeps
npm run lint      # Next.js / ESLint checks (zero warnings)
npm run build     # TypeScript check + static Next.js export (`out/`) + secret scan
```

### Key Property & Invariant Sweeps
- **`tests/studio-invariants.test.ts`**
  - `studioEconomy`: 120 seeded state transitions verifying `coins >= 0`, `streak >= 0`, monotonic `completedOrders`, non-negative prices, and idempotent unlocks.
  - `?keepsake=` URL codec: round-trip integrity across all 22 figurines, 20 headwear/accessories, pigments, lighting, and fail-closed handling for malformed/oversized payloads.
  - `craftSession`: countdown never goes negative; WebGL `context-lost` pauses the Challenge timer cleanly.
- **`tests/studio-world.test.ts`**: Validates all 22 multicultural/folkloric figurines, 20 cultural headwear/props, baked `aThickness` attributes, rigid sesame eyes, and `shouldRebuildDoughGeometry` idle-frame guard.
- **`tests/clay-shader.test.ts`**: Custom GLSL clay PBR/SSS shader, `cavityShade` contour sharpness, 4 procedural clay finishes (`lotus_glaze`, `festival_gold`, `celadon_porcelain`, `lacquer_vermilion`), 8-channel tap-to-paint, soulful layered `addClayFace` eyes/eyelids/brows/mouths across all 4 `FaceId`s, Milestone 11 smooth `clay-neck-fillet` joints + anatomical folk details across all 10 Vietnamese figurines, Milestone 12 smooth neck fillets + signature cultural sculpt details across all 12 world & legendary figurines, and Milestone 13 cultural sculpt details across all 20 headwear/festival accessories + shared `ClayMaterialSet` disposal protection during rebuilds.
- **`tests/studio-entry.test.ts`**: 100% translation key parity across all 12 playable languages (`vi`, `en`, `ja`, `ko`, `zh`, `fr`, `es`, `de`, `th`, `id`, `pt`, `ar`), RTL metadata, and illustrated 4-act `CraftFilm` Breath-of-Life constraints (zero WebGL, zero photo frames, zero pixel-art).
- **`tests/studio-codex.test.ts`**: Cultural Heritage Codex chapters, 10 curated botanical dye recipes, 4 seasonal festival themes, and storage fallback invariants.
- **`tests/studio-sculpt-brushes.test.ts`**: 3D clay sculpting brush quantization/deformation (`push`, `inflate`, `pinch`, `smooth`, X-symmetry, thin-mesh clamping), bounding-sphere spatial culling & batched deterministic replay, `canIncrementallyCarveGrooves` incremental comb carving guard, landing-bundle decoupling guards (zero Three.js/Zod/`Buffer` in `clayTypes.ts`, `figurineDna.ts`, `studioKeepsakes.ts`), Phase 2 progressive clay-to-mascot emergence, DNA v2 strict validation, keepsake/share round-trip, and 12-language brush copy.
- **`tests/atelier-engine.test.ts`**: Core 3D clay, `2048px`/`1024px` adaptive shadow quality tiers, & heritage guards (including zero-legacy-name guard).

## 3. Mandatory Pre-Push Headless Chromium Web UI, `DESIGN.md` & Multi-Round EGM QA Gate

Every push to `main` auto-deploys `out/` to Cloudflare Pages (`tohe-ulis`). Before pushing any UI, intro, shader, or layout change, run the automated browser QA gate against the built static bundle (`out/`) and complete multi-round adversarial **Elephant-Goldfish Model (EGM)** visual evaluation (`google/elephant-goldfish-model`) against `DESIGN.md`:

```bash
npm run build
npm run verify:ui   # python3 scripts/verify-web-ui.py
# Verifies desktop (1440x900) & mobile (390x844) in headless Chromium:
# - DESIGN.md exists and is enforced across all screens, modals, HUD bars, and selects
# - Zero console errors or uncaught page errors
# - Zero broken <img> elements (naturalWidth > 0) and zero photo <img> in CraftFilm intro
# - Zero pure/bleached white bars or unstyled native <select> dropdowns
# - Zero horizontal overflow (scrollWidth <= innerWidth) and zero container overflow
# - Mobile Studio Bench header visible at top of viewport (rect.top >= 0)
# - Custom 12-language popover opens cleanly within viewport bounds
# - Interactive Shop & Codex modals open cleanly (strictly required, never skipped)
# - Captures /tmp/qa-{intro,modes,order-modal,studio,shop,codex}-{desktop,mobile}.png for multi-round EGM critic review
```

## 4. Evidence-Gated Reporting & Cloudflare Pages Deployment

Each landed milestone records:
1. Exact `main` commit SHA
2. Local `npm test` (99/99), `npx next typegen && npx tsc --noEmit`, `npm run lint`, `npm run build`, and `npm run verify:ui` pass counts
3. GitHub Actions CI (`test-and-build`) `success` status
4. Verified Cloudflare Pages Git auto-deployment of static `out/` to `tohe-ulis` (`https://tohe-ulis.pages.dev`) via `LIST_PAGES_DEPLOYMENTS`
