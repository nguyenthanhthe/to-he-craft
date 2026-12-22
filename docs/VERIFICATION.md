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
- **`tests/studio-entry.test.ts`**: 100% translation key parity across all 12 playable languages (`vi`, `en`, `ja`, `ko`, `zh`, `fr`, `es`, `de`, `th`, `id`, `pt`, `ar`) + RTL metadata.
- **`tests/studio-codex.test.ts`**: Cultural Heritage Codex chapters, 10 curated botanical dye recipes, 4 seasonal festival themes, and storage fallback invariants.
- **`tests/studio-sculpt-brushes.test.ts`**: 3D clay sculpting brush quantization/deformation (`push`, `inflate`, `pinch`, `smooth`, X-symmetry, thin-mesh clamping), deterministic replay, Phase 2 progressive clay-to-mascot emergence, DNA v2 strict validation, keepsake/share round-trip, and 12-language brush copy.
- **`tests/atelier-engine.test.ts`**: Core 3D clay & heritage guards (including zero-legacy-name guard).

## 3. Live WebGL Smoke Check (When Visual / 3D / Layout Changes Land)

When modifying 3D shaders, camera framing, or major UI layouts:

```bash
npm run dev
# Verify desktop (1280x800) & mobile (390x844) in headless Chromium:
# - Zero console errors or uncaught page errors
# - Three.js WebGL canvas renders active 3D clay figurine with soft shadows
# - Interactive controls (Codex, Shop, Language Switcher, Keepsake save/reopen, Sculpt Brushes) respond cleanly
```

## 4. Evidence-Gated Reporting & Cloudflare Pages Deployment

Each landed milestone records:
1. Exact `main` commit SHA
2. Local `npm test` (90/90), `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass counts
3. GitHub Actions CI (`test-and-build`) `success` status
4. Verified Cloudflare Pages deployment of static `out/` to `tohe-ulis` (`https://tohe-ulis.pages.dev`) with deployment ID and live HTTP/status check
