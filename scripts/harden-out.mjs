/**
 * harden-out.mjs — post-build secret-leak scanner, obfuscation guard, and
 * landing-page bundle budget gate for static export (out/).
 *
 * Thứ tự chạy: `next build && node scripts/harden-out.mjs` (script "build").
 *
 * Việc làm:
 *  1. Quét secret-pattern trên toàn bộ file .js trong out/ — build THẤT BẠI
 *     nếu phát hiện giá trị key thật (AIza…, sk-…, AKIA…, GitHub token,
 *     private key PEM).
 *  2. Chặn obfuscated chunks (`_0x...` hex identifiers) quay trở lại bundle.
 *  3. Giữ nguyên bản minify chuẩn của Next.js trong out/_next/static/chunks/
 *     (không obfuscate để tránh phình bundle và tăng thời gian parse).
 *  4. Khi có `out/index.html`, phân tích toàn bộ `<script src="...">` hiện đại
 *     (bỏ qua `<script nomodule>`), tính tổng dung lượng gzip (level 9) và làm
 *     THẤT BẠI build nếu vượt quá 250 KiB gzipped.
 */
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const outDir = join(root, 'out');
const indexHtmlPath = join(outDir, 'index.html');
const MAX_LANDING_JS_GZIP_BYTES = 250 * 1024; // 250 KiB gzipped

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{20,}/, // Google API key
  /sk-[0-9A-Za-z]{20,}/, // OpenAI-style key
  /AKIA[0-9A-Z]{16}/, // AWS access key id
  /gh[pousr]_[0-9A-Za-z]{30,}/, // GitHub token
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, // PEM private key
];

// javascript-obfuscator emits repeated hex-prefixed identifiers such as _0x1a2b3c.
const OBFUSCATED_ID_PATTERN = /\b_0x[0-9a-f]{4,}\b/gi;
const OBFUSCATION_HIT_THRESHOLD = 5;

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

async function scanJsOutputs() {
  const files = await walkJsFiles(outDir);
  const secretHits = [];
  const obfuscatedHits = [];
  for (const file of files) {
    const code = await readFile(file, 'utf8');
    const rel = relative(root, file);
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(code)) secretHits.push(rel);
    }
    const obfMatches = code.match(OBFUSCATED_ID_PATTERN);
    if (obfMatches && obfMatches.length >= OBFUSCATION_HIT_THRESHOLD) {
      obfuscatedHits.push(`${rel} (${obfMatches.length} _0x identifiers)`);
    }
  }
  return {
    scannedCount: files.length,
    secretHits: [...new Set(secretHits)],
    obfuscatedHits,
  };
}

function extractModernScriptSrcs(html) {
  const srcs = [];
  const scriptTagPattern = /<script\b([^>]*)>/gi;
  for (const match of html.matchAll(scriptTagPattern)) {
    const attrs = match[1] ?? '';
    if (/\bnomodule\b/i.test(attrs)) continue;
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
    const src = srcMatch?.[1] ?? srcMatch?.[2];
    if (!src) continue;
    if (/^https?:\/\//i.test(src) || src.startsWith('//')) continue;
    srcs.push(src);
  }
  return [...new Set(srcs)];
}

async function checkLandingBundleBudget() {
  if (!existsSync(indexHtmlPath)) {
    return null;
  }

  const html = await readFile(indexHtmlPath, 'utf8');
  const srcs = extractModernScriptSrcs(html);
  const resolvedOut = resolve(outDir);
  const chunks = [];
  let totalRawBytes = 0;
  let totalGzipBytes = 0;

  for (const src of srcs) {
    const cleanRel = src.split(/[?#]/)[0].replace(/^\/+/, '');
    const chunkPath = resolve(resolvedOut, cleanRel);
    if (chunkPath !== resolvedOut && !chunkPath.startsWith(`${resolvedOut}${sep}`)) {
      throw new Error(`Script path escapes out/: ${src}`);
    }
    const buf = await readFile(chunkPath);
    const gzipBytes = gzipSync(buf, { level: 9 }).length;
    totalRawBytes += buf.length;
    totalGzipBytes += gzipBytes;
    chunks.push({ src, rawBytes: buf.length, gzipBytes });
  }

  return { chunks, totalRawBytes, totalGzipBytes };
}

const { scannedCount, secretHits, obfuscatedHits } = await scanJsOutputs();
if (secretHits.length > 0) {
  console.error('[harden] SECRET VALUE FOUND in build output:');
  for (const hit of secretHits) console.error(`  - ${hit}`);
  process.exit(1);
}

if (obfuscatedHits.length > 0) {
  console.error('[harden] OBFUSCATED JS CHUNKS DETECTED in build output:');
  for (const hit of obfuscatedHits) console.error(`  - ${hit}`);
  process.exit(1);
}

console.log(
  `[harden] scanned ${scannedCount} JS files — secret scan clean (out/).`,
);

const budget = await checkLandingBundleBudget();
if (budget) {
  const totalGzKiB = (budget.totalGzipBytes / 1024).toFixed(1);
  const totalRawKiB = (budget.totalRawBytes / 1024).toFixed(1);
  const limitKiB = (MAX_LANDING_JS_GZIP_BYTES / 1024).toFixed(0);
  console.log(
    `[harden] landing modern JS (${budget.chunks.length} chunks in out/index.html): ${totalGzKiB} KiB gzipped (${totalRawKiB} KiB raw) / ${limitKiB} KiB budget`,
  );
  for (const chunk of budget.chunks) {
    console.log(
      `  - ${chunk.src}: ${(chunk.gzipBytes / 1024).toFixed(1)} KiB gz (${(chunk.rawBytes / 1024).toFixed(1)} KiB raw)`,
    );
  }
  if (budget.totalGzipBytes > MAX_LANDING_JS_GZIP_BYTES) {
    console.error(
      `[harden] BUNDLE BUDGET EXCEEDED: ${totalGzKiB} KiB gzipped exceeds ${limitKiB} KiB limit for out/index.html.`,
    );
    process.exit(1);
  }
}
