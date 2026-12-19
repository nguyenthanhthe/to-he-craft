/**
 * harden-out.mjs — lớp chống dịch ngược hậu-build cho static export (out/).
 *
 * Thứ tự chạy: `next build && node scripts/harden-out.mjs` (script "build").
 *
 * Việc làm:
 *  1. Obfuscate string mọi chunk JS trong out/_next/static/chunks (best-effort:
 *     chunk nào obfuscator không parse được thì giữ nguyên bản minify — an toàn
 *     hơn là vỡ production).
 *  2. Quét secret-pattern trên toàn bộ out/ — build THẤT BẠI nếu phát hiện giá
 *     trị key thật (AIza…, sk-…, AKIA…, private key PEM).
 *  3. Báo cáo kích thước trước/sau.
 *
 * Giới hạn đã biết (không che giấu): logic game heuristic là client-side theo
 * thiết kế (PRODUCT.md — offline-first), nên thuật toán luôn đọc được; lớp này
 * chỉ làm tăng chi phí phân tích và loại bỏ artifact dễ đọc.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import JavaScriptObfuscator from 'javascript-obfuscator';

const root = process.cwd();
const chunksDir = join(root, 'out', '_next', 'static', 'chunks');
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
  return [...new Set(hits)];
}

const chunkFiles = await walkJsFiles(chunksDir);
let hardened = 0;
let skipped = 0;
let bytesBefore = 0;
let bytesAfter = 0;

for (let idx = 0; idx < chunkFiles.length; idx += 1) {
  const file = chunkFiles[idx];
  const code = await readFile(file, 'utf8');
  bytesBefore += code.length;
  try {
    const result = JavaScriptObfuscator.obfuscate(code, {
      compact: true,
      // Không dùng các tuỳ chọn nặng/ma thuật — ưu tiên hiệu năng classroom:
      selfDefending: false,
      controlFlowFlattening: false,
      deadCodeInjection: false,
      debugProtection: false,
      disableConsoleOutput: false,
      transformObjectKeys: false,
      // Chỉ làm rối chuỗi + tên cục bộ:
      stringArray: true,
      stringArrayThreshold: 0.8,
      stringArrayEncoding: ['none'],
      stringArrayRotate: true,
      stringArrayShuffle: true,
      splitStrings: true,
      splitStringsChunkLength: 10,
      unicodeEscapeSequence: false,
      identifierNamesGenerator: 'hexadecimal',
      // Mỗi chunk Next.js chạy trong global scope chung — bắt buộc tách prefix
      // để các hàm string-array (_0x....) giữa các chunk không bao giờ ghi đè nhau.
      identifiersPrefix: `c${idx}_`,
      renameGlobals: false, // bắt buộc false — chunk dùng registry toàn cục
    }).getObfuscatedCode();
    await writeFile(file, result);
    bytesAfter += result.length;
    hardened += 1;
  } catch (error) {
    // Giữ nguyên bản minify gốc cho chunk không dịch được.
    skipped += 1;
    bytesAfter += code.length;
    console.warn(
      `[harden] skip (parser): ${relative(root, file)} — ${String(error).slice(0, 120)}`,
    );
  }
}

const secretHits = await scanSecrets();
if (secretHits.length > 0) {
  console.error('[harden] SECRET VALUE FOUND in build output:');
  for (const hit of secretHits) console.error(`  - ${hit}`);
  process.exit(1);
}

console.log(
  `[harden] obfuscated ${hardened}/${chunkFiles.length} chunks ` +
    `(skipped ${skipped}) — ${Math.round(bytesBefore / 1024)} KiB → ` +
    `${Math.round(bytesAfter / 1024)} KiB; secret scan clean (out/).`,
);
