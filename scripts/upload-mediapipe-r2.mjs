#!/usr/bin/env node
/**
 * Release upload script for version-matched MediaPipe assets in Cloudflare R2.
 *
 * Uploads:
 *  - `node_modules/@mediapipe/tasks-vision/wasm/*.{wasm,js}` -> `<version>/wasm/<file>`
 *  - `hand_landmarker.task` -> `models/hand_landmarker-v1.task`
 *
 * Usage:
 *   node scripts/upload-mediapipe-r2.mjs [--bucket <name>] [--model <path>] [--local] [--dry-run]
 */
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';

const DEFAULT_BUCKET_NAME = 'tohe-mediapipe-assets';
const DEFAULT_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const MODEL_OBJECT_KEY = 'models/hand_landmarker-v1.task';
const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const CONTENT_TYPES = {
  '.wasm': 'application/wasm',
  '.js': 'application/javascript',
  '.task': 'application/octet-stream',
};

function parseArgs(argv) {
  const opts = {
    bucket: '',
    modelPath: '',
    modelUrl: DEFAULT_MODEL_URL,
    local: false,
    dryRun: false,
    skipModel: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--bucket' && argv[i + 1]) {
      opts.bucket = argv[++i];
    } else if (arg === '--model' && argv[i + 1]) {
      opts.modelPath = argv[++i];
    } else if (arg === '--model-url' && argv[i + 1]) {
      opts.modelUrl = argv[++i];
    } else if (arg === '--local') {
      opts.local = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--skip-model') {
      opts.skipModel = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: node scripts/upload-mediapipe-r2.mjs [options]',
          '',
          'Options:',
          '  --bucket <name>      R2 bucket name (default: from wrangler.jsonc)',
          '  --model <path>       Local path to hand_landmarker.task (downloads if omitted)',
          '  --model-url <url>    Override upstream download URL for hand_landmarker.task',
          '  --local              Seed local Wrangler R2 persistence instead of remote R2',
          '  --skip-model         Only upload WASM/JS files from node_modules',
          '  --dry-run            Print planned uploads without invoking wrangler',
        ].join('\n'),
      );
      process.exit(0);
    }
  }
  return opts;
}

async function resolveBucketFromWrangler(root) {
  try {
    const raw = await readFile(resolve(root, 'wrangler.jsonc'), 'utf8');
    const match = raw.match(
      /"binding"\s*:\s*"MEDIAPIPE_ASSETS"[\s\S]*?"bucket_name"\s*:\s*"([^"]+)"/,
    );
    return match?.[1] ?? DEFAULT_BUCKET_NAME;
  } catch {
    return DEFAULT_BUCKET_NAME;
  }
}

async function readInstalledMediaPipeVersion(root) {
  const pkgPath = resolve(root, 'node_modules', '@mediapipe', 'tasks-vision', 'package.json');
  const raw = await readFile(pkgPath, 'utf8');
  const pkg = JSON.parse(raw);
  if (typeof pkg.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    throw new Error(`Invalid @mediapipe/tasks-vision version: ${String(pkg.version)}`);
  }
  return pkg.version;
}

function uploadObject({ bucket, key, filePath, contentType, local, dryRun }) {
  const target = `${bucket}/${key}`;
  const args = [
    'wrangler',
    'r2',
    'object',
    'put',
    target,
    '--file',
    filePath,
    '--content-type',
    contentType,
    '--cache-control',
    IMMUTABLE_CACHE_CONTROL,
    local ? '--local' : '--remote',
  ];

  if (dryRun) {
    console.log(`[dry-run] npx ${args.join(' ')}`);
    return;
  }

  console.log(`[r2-upload] ${target} (${contentType})`);
  const res = spawnSync('npx', args, { stdio: 'inherit' });
  if (res.status !== 0) {
    throw new Error(`wrangler r2 object put failed for ${target} (exit ${res.status ?? 1})`);
  }
}

async function downloadModelToTemp(modelUrl) {
  const tempDir = await mkdtemp(join(tmpdir(), 'tohe-mediapipe-model-'));
  const destPath = join(tempDir, 'hand_landmarker.task');
  console.log(`[r2-upload] Downloading ${modelUrl}...`);
  const response = await fetch(modelUrl);
  if (!response.ok) {
    await rm(tempDir, { recursive: true, force: true });
    throw new Error(`Failed to download hand_landmarker.task: HTTP ${response.status}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  await writeFile(destPath, bytes);
  return { tempDir, destPath };
}

async function main() {
  const root = process.cwd();
  const opts = parseArgs(process.argv.slice(2));
  const bucket = opts.bucket || (await resolveBucketFromWrangler(root));
  const version = await readInstalledMediaPipeVersion(root);
  const wasmDir = resolve(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');

  const entries = (await readdir(wasmDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => Object.hasOwn(CONTENT_TYPES, extname(name).toLowerCase()))
    .sort();

  if (entries.length === 0) {
    throw new Error(`No MediaPipe WASM/JS artifacts found in ${wasmDir}`);
  }

  console.log(
    `[r2-upload] Syncing @mediapipe/tasks-vision@${version} (${entries.length} wasm/js files) to bucket "${bucket}" (${opts.local ? 'local' : 'remote'})`,
  );

  for (const filename of entries) {
    const ext = extname(filename).toLowerCase();
    uploadObject({
      bucket,
      key: `${version}/wasm/${filename}`,
      filePath: join(wasmDir, filename),
      contentType: CONTENT_TYPES[ext],
      local: opts.local,
      dryRun: opts.dryRun,
    });
  }

  if (!opts.skipModel) {
    let tempDir = '';
    try {
      let modelFile = opts.modelPath ? resolve(root, opts.modelPath) : '';
      if (!modelFile) {
        if (opts.dryRun) {
          modelFile = '<downloaded:hand_landmarker.task>';
        } else {
          const downloaded = await downloadModelToTemp(opts.modelUrl);
          tempDir = downloaded.tempDir;
          modelFile = downloaded.destPath;
        }
      }
      uploadObject({
        bucket,
        key: MODEL_OBJECT_KEY,
        filePath: modelFile,
        contentType: CONTENT_TYPES['.task'],
        local: opts.local,
        dryRun: opts.dryRun,
      });
    } finally {
      if (tempDir) {
        await rm(tempDir, { recursive: true, force: true });
      }
    }
  }

  console.log('[r2-upload] Done.');
}

main().catch((err) => {
  console.error('[r2-upload] Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
