# Tò He Studio Stitch delivery derivatives

The four approved silent opening compositions are delivered as eight
orientation-specific AVIF derivatives: one 16:9 and one 9:16 file per shot.
The original JPEGs are preserved outside `public/` in `assets/stitch/`; only
the optimized derivatives are copied into the static export at
`public/stitch/` → `out/stitch/`.

Fixed filenames are revalidated (not immutable), so a correction or rollback
can replace the bytes at the same public URL.

## Provenance

The project owner supplied eight JPEGs generated for Tò He in Google Stitch
from the local `tohe-stitch-shot-v3` folder (contact sheet excluded). Each
portrait is a separate composition. Originals were moved from `public/stitch/`
to `assets/stitch/` without re-encoding so their bytes stay auditable.

| Source file (`assets/stitch/`) | Pixels | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `shot_01_white_dough_16x9.jpg` | 1376 × 768 | 829121 | `ba9e220be1c884d69225e17f6c1ac178606f300948a66e96aff80f15af7b8e33` |
| `shot_01_white_dough_9x16.jpg` | 768 × 1376 | 771789 | `dea31b03f3ab3f740052028eb05d9b3d38e16c8040336aa694127f2db502f3d0` |
| `shot_02_vermilion_gold_pinch_16x9.jpg` | 1376 × 768 | 830069 | `d28250cc6bda6c2dba49cbef1250605b8b09eec157dbee609e4ffd42c060dee8` |
| `shot_02_vermilion_gold_pinch_9x16.jpg` | 768 × 1376 | 737413 | `5fb5a26becbc51398a22c67cc0a8ad491a0be19198f6018d2420ca8f15aaffda` |
| `shot_03_rooster_on_stick_16x9.jpg` | 1376 × 768 | 735603 | `637a568dab6265fdecaf57064436196b75791d2c9bdbf9ff464ea1cb2fa19844` |
| `shot_03_rooster_on_stick_9x16.jpg` | 768 × 1376 | 693570 | `91c91949e307267aacd8f57f608da10076e0004ca17b42a9bb78fd08118792e5` |
| `shot_04_finished_rooster_lineup_16x9.jpg` | 1376 × 768 | 803832 | `9ad8987d36b0f49b1f6582b6e5dfabd73b095d29fd8896c3c6b7bbbe33301278` |
| `shot_04_finished_rooster_lineup_9x16.jpg` | 768 × 1376 | 742937 | `03928a6b0151017bee3cb0323f5b67fb39df1dc03b7e8f4b258ed5982becb591` |

## Reproducible recipe

- Encoder: existing `sharp` 0.35.5 (installed through Next.js; no new dependency).
- Format: `avif({ quality: 70, effort: 6 })`, one delivery format only to avoid
  shipping duplicate bytes.
- Geometry/color: no resize, no crop, no color transform; decoded dimensions
  match each source exactly.
- Determinism: fixed source order, fixed encoder options, and no timestamps in
  the manifest. `npm run optimize:stitch` rewrites derivatives and
  `assets/stitch/manifest.json`. `npm run check:stitch` verifies the checked-in
  files' hashes, manifest, format, dimensions, byte budgets and decoded quality
  without re-encoding. The decoder comparison tolerates at most 0.05 dB PSNR,
  0.02 MAE and 2 maximum channel values of variance; the original quality
  budgets still apply. `npm run check:stitch:exact` additionally requires
  bit-identical output and fidelity in the pinned authoring encoder environment;
  native AVIF builds can encode different bytes on different platforms.
- The script verifies each source JPEG's bytes, dimensions and SHA-256 before
  encoding, removes any unexpected file from `public/stitch/`, and rejects a
  derivative whose decoded dimensions or media type differ from the contract.

`assets/stitch/manifest.json` is the machine-readable record of the recipe,
source provenance, derivative SHA-256/bytes/dimensions, and offline decoded
fidelity measurements (raw RGB decode compared against the decoded source).

## Measured delivery

| Orientation | Source bytes | Derivative bytes | Reduction |
| --- | ---: | ---: | ---: |
| 16:9 | 3,198,625 | 402,899 | 87.4% |
| 9:16 | 2,945,709 | 322,148 | 89.1% |
| All eight | 6,144,334 | 725,047 | 88.2% |

Fidelity budget: minimum per-file PSNR ≥ 39 dB, average MAE ≤ 2.0,
16:9 total ≤ 500,000 B, 9:16 total ≤ 500,000 B, all ≤ 1,000,000 B.
Measured: minimum PSNR **39.22 dB**, average MAE **1.785** across all eight
decoded derivatives.

| Derivative (`public/stitch/`) | Bytes | SHA-256 | PSNR (dB) | MAE |
| --- | ---: | --- | ---: | ---: |
| `shot_01_white_dough_16x9.avif` | 112813 | `091e97dcbf260fb15cfd97410bd5205a89831747dd3c7f5951b575d420b2570b` | 39.33 | 1.972 |
| `shot_01_white_dough_9x16.avif` | 95586 | `d0368b88a4e97fcc11354fbe0f6f2073da86be2024dc96395f9d3e12ba773844` | 40.57 | 1.762 |
| `shot_02_vermilion_gold_pinch_16x9.avif` | 116545 | `d5f545e7f342a1f03ff6a66ccd5408b1fda0ea917aab76b7fd9512be18941b9f` | 39.22 | 2.151 |
| `shot_02_vermilion_gold_pinch_9x16.avif` | 82909 | `35fb84520a9bbb741c746624d1aa7b2418b5936bb58167ef6375cba6c85684ba` | 41.18 | 1.652 |
| `shot_03_rooster_on_stick_16x9.avif` | 80722 | `5256cbaefc2597fba499d8e580eec2e9f3a59b698359b3b0a834c8da88d51600` | 41.19 | 1.643 |
| `shot_03_rooster_on_stick_9x16.avif` | 66984 | `418a89f12b84010e9a1b8ea68451204309fabf19712c77ba44a93fdefe5023ca` | 41.73 | 1.509 |
| `shot_04_finished_rooster_lineup_16x9.avif` | 92819 | `36757d45c501f59b5e2622bae4946699165841a5ba9fbcfdbf8f198448461b3a` | 40.01 | 1.938 |
| `shot_04_finished_rooster_lineup_9x16.avif` | 76669 | `e16981379b972be6aaa9e92a8fe21cb88968e701b13ab0c4230435e2e37a8a14` | 40.92 | 1.649 |

## Verification and limits

- `tests/studio-entry.test.ts` checks the manifest hashes, bytes, dimensions,
  decoded fidelity, totals/budgets, and that `public/stitch/` contains only the
  eight AVIF derivatives (no originals).
- `npm run check:stitch` verifies the committed artifact on each platform;
  `npm run check:stitch:exact` checks byte-for-byte regeneration in the
  authoring environment.
- Delivery uses AVIF only; browsers without AVIF decoding cannot show the film
  and `CraftFilm` falls through on image error to the mode picker. A second
  format is intentionally omitted here to keep the static export lean.
- The film remains silent, full-frame, with no text or controls; optimized files
  keep the original 1376 × 768 / 768 × 1376 framing and composition.
