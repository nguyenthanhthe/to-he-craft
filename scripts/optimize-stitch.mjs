/**
 * Deterministic Tò He Studio Stitch delivery optimizer.
 *
 * Source art stays outside `public/` in `assets/stitch/` with pinned SHA-256
 * hashes. This script encodes the eight approved compositions into single-format
 * AVIF delivery derivatives in `public/stitch/`, then writes a provenance +
 * offline decoded fidelity manifest at `assets/stitch/manifest.json`.
 *
 * Usage:
 *   node scripts/optimize-stitch.mjs          # regenerate derivatives + manifest
 *   node scripts/optimize-stitch.mjs --check  # verify shipped bytes and decoded quality
 *   node scripts/optimize-stitch.mjs --check-bit-exact  # require identical re-encoding
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(ROOT, 'assets', 'stitch');
const OUT_DIR = path.join(ROOT, 'public', 'stitch');
const MANIFEST_PATH = path.join(SOURCE_DIR, 'manifest.json');
const BIT_EXACT = process.argv.includes('--check-bit-exact');
const CHECK = BIT_EXACT || process.argv.includes('--check');

const RECIPE = {
  encoder: 'sharp',
  sharpVersion: JSON.parse(
    fs.readFileSync(path.join(ROOT, 'node_modules', 'sharp', 'package.json'), 'utf8'),
  ).version,
  format: 'avif',
  options: { quality: 70, effort: 6 },
  resize: 'none',
  crop: 'none',
  color: 'unchanged',
};

const BUDGETS = {
  maxTotalDerivativeBytes: 1_000_000,
  maxOrientationDerivativeBytes: 500_000,
  minPsnrDb: 39,
  maxAvgMae: 2,
};

const SOURCES = [
  {
    shot: 'shot_01_white_dough',
    orientation: '16x9',
    file: 'shot_01_white_dough_16x9.jpg',
    width: 1376,
    height: 768,
    bytes: 829121,
    sha256: 'ba9e220be1c884d69225e17f6c1ac178606f300948a66e96aff80f15af7b8e33',
  },
  {
    shot: 'shot_01_white_dough',
    orientation: '9x16',
    file: 'shot_01_white_dough_9x16.jpg',
    width: 768,
    height: 1376,
    bytes: 771789,
    sha256: 'dea31b03f3ab3f740052028eb05d9b3d38e16c8040336aa694127f2db502f3d0',
  },
  {
    shot: 'shot_02_vermilion_gold_pinch',
    orientation: '16x9',
    file: 'shot_02_vermilion_gold_pinch_16x9.jpg',
    width: 1376,
    height: 768,
    bytes: 830069,
    sha256: 'd28250cc6bda6c2dba49cbef1250605b8b09eec157dbee609e4ffd42c060dee8',
  },
  {
    shot: 'shot_02_vermilion_gold_pinch',
    orientation: '9x16',
    file: 'shot_02_vermilion_gold_pinch_9x16.jpg',
    width: 768,
    height: 1376,
    bytes: 737413,
    sha256: '5fb5a26becbc51398a22c67cc0a8ad491a0be19198f6018d2420ca8f15aaffda',
  },
  {
    shot: 'shot_03_rooster_on_stick',
    orientation: '16x9',
    file: 'shot_03_rooster_on_stick_16x9.jpg',
    width: 1376,
    height: 768,
    bytes: 735603,
    sha256: '637a568dab6265fdecaf57064436196b75791d2c9bdbf9ff464ea1cb2fa19844',
  },
  {
    shot: 'shot_03_rooster_on_stick',
    orientation: '9x16',
    file: 'shot_03_rooster_on_stick_9x16.jpg',
    width: 768,
    height: 1376,
    bytes: 693570,
    sha256: '91c91949e307267aacd8f57f608da10076e0004ca17b42a9bb78fd08118792e5',
  },
  {
    shot: 'shot_04_finished_rooster_lineup',
    orientation: '16x9',
    file: 'shot_04_finished_rooster_lineup_16x9.jpg',
    width: 1376,
    height: 768,
    bytes: 803832,
    sha256: '9ad8987d36b0f49b1f6582b6e5dfabd73b095d29fd8896c3c6b7bbbe33301278',
  },
  {
    shot: 'shot_04_finished_rooster_lineup',
    orientation: '9x16',
    file: 'shot_04_finished_rooster_lineup_9x16.jpg',
    width: 768,
    height: 1376,
    bytes: 742937,
    sha256: '03928a6b0151017bee3cb0323f5b67fb39df1dc03b7e8f4b258ed5982becb591',
  },
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function round(value, digits) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

async function decodeRgb(buffer) {
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.channels !== 3) {
    throw new Error(`Expected 3 decoded RGB channels, got ${info.channels}`);
  }
  return { data, width: info.width, height: info.height };
}

function measureFidelity(source, derivative) {
  if (source.width !== derivative.width || source.height !== derivative.height) {
    throw new Error(
      `Decoded dimensions differ: ${source.width}x${source.height} vs ${derivative.width}x${derivative.height}`,
    );
  }
  const length = source.data.length;
  let squaredError = 0;
  let absoluteError = 0;
  let maxChannelDiff = 0;
  for (let i = 0; i < length; i += 1) {
    const diff = source.data[i] - derivative.data[i];
    const abs = Math.abs(diff);
    squaredError += diff * diff;
    absoluteError += abs;
    if (abs > maxChannelDiff) maxChannelDiff = abs;
  }
  const mse = squaredError / length;
  const psnrDb = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
  return {
    psnrDb: round(psnrDb, 2),
    mae: round(absoluteError / length, 3),
    maxChannelDiff,
  };
}

async function encode(sourceBuffer) {
  return sharp(sourceBuffer).avif(RECIPE.options).toBuffer();
}

async function main() {
  if (!CHECK) fs.mkdirSync(OUT_DIR, { recursive: true });
  const recorded = CHECK ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : null;

  const assets = [];
  const measured = [];
  const totals = {
    sourceBytes: { '16x9': 0, '9x16': 0, all: 0 },
    derivativeBytes: { '16x9': 0, '9x16': 0, all: 0 },
  };

  for (const entry of SOURCES) {
    const sourcePath = path.join(SOURCE_DIR, entry.file);
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Missing source original: assets/stitch/${entry.file}`);
    }
    const sourceBuffer = fs.readFileSync(sourcePath);
    const sourceSha = sha256(sourceBuffer);
    if (sourceSha !== entry.sha256 || sourceBuffer.length !== entry.bytes) {
      throw new Error(
        `Source provenance mismatch for ${entry.file}: bytes=${sourceBuffer.length} sha256=${sourceSha}`,
      );
    }
    const sourceMeta = await sharp(sourceBuffer).metadata();
    if (sourceMeta.width !== entry.width || sourceMeta.height !== entry.height) {
      throw new Error(
        `Source dimension mismatch for ${entry.file}: ${sourceMeta.width}x${sourceMeta.height}`,
      );
    }

    const derivativeName = entry.file.replace(/\.jpg$/, '.avif');
    const derivativePath = path.join(OUT_DIR, derivativeName);
    const derivativeBuffer = CHECK ? fs.readFileSync(derivativePath) : await encode(sourceBuffer);
    const derivativeSha = sha256(derivativeBuffer);

    if (BIT_EXACT && !(await encode(sourceBuffer)).equals(derivativeBuffer)) {
      throw new Error(`Derivative is not bit-exact with the current encoder: public/stitch/${derivativeName}`);
    }
    if (!CHECK) fs.writeFileSync(derivativePath, derivativeBuffer);

    const derivativeMeta = await sharp(derivativeBuffer).metadata();
    if (
      derivativeMeta.width !== entry.width ||
      derivativeMeta.height !== entry.height ||
      derivativeMeta.mediaType !== 'image/avif'
    ) {
      throw new Error(
        `Derivative contract mismatch for ${derivativeName}: ` +
          `${derivativeMeta.mediaType ?? derivativeMeta.format} ` +
          `${derivativeMeta.width}x${derivativeMeta.height}`,
      );
    }

    const fidelity = measureFidelity(
      await decodeRgb(sourceBuffer),
      await decodeRgb(derivativeBuffer),
    );
    measured.push(fidelity);
    const expectedFidelity = recorded?.assets?.[assets.length]?.derivative?.fidelity;
    // Native JPEG/AVIF decoders can round individual channel values differently.
    // Keep exact artifact hashes/geometry, and independently enforce the
    // original decoded quality floors on the checked-in derivatives.
    if (CHECK && !BIT_EXACT && (
      !expectedFidelity ||
      !['psnrDb', 'mae', 'maxChannelDiff'].every((key) => Number.isFinite(expectedFidelity[key])) ||
      Math.abs(expectedFidelity.psnrDb - fidelity.psnrDb) > 0.05 ||
      Math.abs(expectedFidelity.mae - fidelity.mae) > 0.02 ||
      Math.abs(expectedFidelity.maxChannelDiff - fidelity.maxChannelDiff) > 2
    )) {
      throw new Error(`Recorded fidelity differs from decoded result: ${derivativeName}`);
    }

    const orientation = entry.orientation;
    totals.sourceBytes[orientation] += sourceBuffer.length;
    totals.sourceBytes.all += sourceBuffer.length;
    totals.derivativeBytes[orientation] += derivativeBuffer.length;
    totals.derivativeBytes.all += derivativeBuffer.length;

    assets.push({
      shot: entry.shot,
      orientation,
      source: {
        path: `assets/stitch/${entry.file}`,
        sha256: sourceSha,
        bytes: sourceBuffer.length,
        width: entry.width,
        height: entry.height,
      },
      derivative: {
        path: `public/stitch/${derivativeName}`,
        url: `/stitch/${derivativeName}`,
        sha256: derivativeSha,
        bytes: derivativeBuffer.length,
        width: derivativeMeta.width,
        height: derivativeMeta.height,
        format: RECIPE.format,
        fidelity: CHECK && !BIT_EXACT ? expectedFidelity : fidelity,
      },
    });
  }

  // Keep only the expected derivatives in public/stitch so originals or stale
  // variants can never leak into the static export.
  const expected = new Set(SOURCES.map((entry) => entry.file.replace(/\.jpg$/, '.avif')));
  for (const name of fs.readdirSync(OUT_DIR)) {
    if (!expected.has(name)) {
      const stale = path.join(OUT_DIR, name);
      if (CHECK) {
        throw new Error(`Unexpected file in public/stitch: ${name}`);
      }
      fs.rmSync(stale, { recursive: true, force: true });
    }
  }

  const minPsnrDb = Math.min(...measured.map(({ psnrDb }) => psnrDb));
  const avgMae = round(measured.reduce((sum, { mae }) => sum + mae, 0) / measured.length, 3);

  if (minPsnrDb < BUDGETS.minPsnrDb) {
    throw new Error(`Minimum PSNR ${minPsnrDb} dB is below budget ${BUDGETS.minPsnrDb} dB`);
  }
  if (avgMae > BUDGETS.maxAvgMae) {
    throw new Error(`Average MAE ${avgMae} exceeds budget ${BUDGETS.maxAvgMae}`);
  }
  for (const orientation of ['16x9', '9x16']) {
    if (totals.derivativeBytes[orientation] > BUDGETS.maxOrientationDerivativeBytes) {
      throw new Error(
        `${orientation} derivatives ${totals.derivativeBytes[orientation]} B exceed ` +
          `budget ${BUDGETS.maxOrientationDerivativeBytes} B`,
      );
    }
  }
  if (totals.derivativeBytes.all > BUDGETS.maxTotalDerivativeBytes) {
    throw new Error(
      `Total derivatives ${totals.derivativeBytes.all} B exceed ` +
        `budget ${BUDGETS.maxTotalDerivativeBytes} B`,
    );
  }

  const reductionPercent = Object.fromEntries(
    ['16x9', '9x16', 'all'].map((key) => [
      key,
      round(
        (1 - totals.derivativeBytes[key] / totals.sourceBytes[key]) * 100,
        1,
      ),
    ]),
  );

  const manifest = {
    schema: 1,
    generator: 'scripts/optimize-stitch.mjs',
    recipe: RECIPE,
    budgets: BUDGETS,
    totals: {
      sourceBytes: totals.sourceBytes,
      derivativeBytes: totals.derivativeBytes,
      reductionPercent,
      minPsnrDb: Math.min(...assets.map(({ derivative }) => derivative.fidelity.psnrDb)),
      avgMae: round(assets.reduce((sum, { derivative }) => sum + derivative.fidelity.mae, 0) / assets.length, 3),
    },
    assets,
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;

  if (CHECK) {
    if (!isDeepStrictEqual(recorded, manifest)) {
      throw new Error('assets/stitch/manifest.json is out of date');
    }
  } else {
    fs.writeFileSync(MANIFEST_PATH, manifestText, 'utf8');
  }

  console.log(
    `[stitch] ${CHECK ? 'verified' : 'encoded'} ${assets.length} AVIF derivatives: ` +
      `16x9=${totals.derivativeBytes['16x9']} B (${reductionPercent['16x9']}% smaller), ` +
      `9x16=${totals.derivativeBytes['9x16']} B (${reductionPercent['9x16']}% smaller), ` +
      `total=${totals.derivativeBytes.all} B (${reductionPercent.all}% smaller), ` +
      `min PSNR=${round(minPsnrDb, 2)} dB, avg MAE=${avgMae}`,
  );
}

main().catch((error) => {
  console.error(`[stitch] ${error.message}`);
  process.exit(1);
});
