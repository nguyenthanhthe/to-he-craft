/**
 * harden-out.mjs — post-build secret-leak scanner for static export (out/).
 *
 * Thứ tự chạy: `next build && node scripts/harden-out.mjs` (script "build").
 *
 * Việc làm:
 *  1. Quét secret-pattern trên toàn bộ file .js trong out/ — build THẤT BẠI
 *     nếu phát hiện giá trị key thật (AIza…, sk-…, AKIA…, GitHub token,
 *     private key PEM).
 *  2. Giữ nguyên bản minify chuẩn của Next.js trong out/_next/static/chunks/
 *     (không obfuscate để tránh phình bundle và tăng thời gian parse).
 *  3. Báo cáo số lượng file đã quét và trạng thái secret scan.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = process.cwd();
const outDir = join(root, 'out');

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{20,}/, // Google API key
  /sk-[0-9A-Za-z]{20,}/, // OpenAI-style key
  /AKIA[0-9A-Z]{16}/, // AWS access key id
  /gh[pousr]_[0-9A-Za-z]{30,}/, // GitHub token
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, // PEM private key
];

async function walkJsFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkJsFiles(full)));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(full);
    }
  }
  return files;
}

async function scanSecrets() {
  const files = await walkJsFiles(outDir);
  const hits = [];
  for (const file of files) {
    const code = await readFile(file, 'utf8');
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(code)) hits.push(relative(root, file));
    }
  }
  return { scannedCount: files.length, hits: [...new Set(hits)] };
}

// Initial scripts and styles load before the first service worker controls the page.
// Include their hashed URLs in the exported worker before scanning the finished output.
async function prepareOfflineShell() {
  if (!(await readdir(outDir)).includes('sw.js')) return;
  const worker = join(outDir, 'sw.js');
  const source = await readFile(worker, 'utf8');
  const paths = await readdir(outDir, { recursive: true });
  const assets = paths
    .map((file) => '/' + file.replaceAll('\\', '/'))
    .filter((url) => /^\/_next\/static\/.+\.(?:css|js|woff2)$/.test(url)
      || /^\/game-art\/(?:thumbs\/[^/]+|clay-[^/]+|bg-fair-16x9|carp-studio)\.webp$/.test(url)
      || /^\/audio\/sfx\/[^/]+\.mp3$/.test(url))
    .sort();
  if (!assets.length || !source.includes('const BUILD_ASSETS = ')) {
    throw new Error('Missing offline assets or service worker asset list');
  }
  await writeFile(worker, source.replace(/^const BUILD_ASSETS = .*;$/m, () => `const BUILD_ASSETS = ${JSON.stringify(assets)};`));
}

await prepareOfflineShell();
const { scannedCount, hits: secretHits } = await scanSecrets();
if (secretHits.length > 0) {
  console.error('[harden] SECRET VALUE FOUND in build output:');
  for (const hit of secretHits) console.error(`  - ${hit}`);
  process.exit(1);
}

console.log(
  `[harden] scanned ${scannedCount} JS files — secret scan clean (out/).`,
);
