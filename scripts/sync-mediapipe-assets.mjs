/**
 * sync-mediapipe-assets.mjs — copies version-matched @mediapipe/tasks-vision WASM
 * runtime files from node_modules into public/mediapipe/<version>/wasm/ so Next.js
 * static export serves them from same-origin Cloudflare Pages assets.
 */
import { copyFile, mkdir, readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = process.cwd();
const pkgRoot = resolve(root, 'node_modules', '@mediapipe', 'tasks-vision');
const pkgJsonPath = join(pkgRoot, 'package.json');
const srcWasmDir = join(pkgRoot, 'wasm');

const pkgJson = JSON.parse(await readFile(pkgJsonPath, 'utf8'));
const version = typeof pkgJson.version === 'string' ? pkgJson.version.trim() : '';
if (!version) {
  throw new Error(`Could not determine @mediapipe/tasks-vision version from ${pkgJsonPath}`);
}

const destWasmDir = resolve(root, 'public', 'mediapipe', version, 'wasm');
await mkdir(destWasmDir, { recursive: true });

const entries = await readdir(srcWasmDir, { withFileTypes: true });
let copiedCount = 0;

for (const entry of entries) {
  if (!entry.isFile()) continue;
  const srcPath = join(srcWasmDir, entry.name);
  const destPath = join(destWasmDir, entry.name);

  let shouldCopy = true;
  try {
    const [srcStat, destStat] = await Promise.all([stat(srcPath), stat(destPath)]);
    if (srcStat.size === destStat.size && srcStat.mtimeMs <= destStat.mtimeMs) {
      shouldCopy = false;
    }
  } catch {
    shouldCopy = true;
  }

  if (shouldCopy) {
    await copyFile(srcPath, destPath);
    copiedCount += 1;
  }
}

console.log(
  `[mediapipe] synced @mediapipe/tasks-vision@${version} WASM assets (${copiedCount} updated, ${entries.filter((e) => e.isFile()).length} total) -> public/mediapipe/${version}/wasm/`,
);
