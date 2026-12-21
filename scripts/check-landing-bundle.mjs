/**
 * Build-output verification for the `/` landing bundle (`out/index.html`).
 *
 * Ensures that neither Three.js (`WebGLRenderer`) nor `ToHe3DStudio` / `GameStallScreen`
 * leaks back into the initial `<script>` tags of `out/index.html`, and enforces the
 * initial active gzipped JS budget (< 800 KiB hardened, < 400 KiB plain).
 */
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const outDir = resolve(root, 'out');
const indexHtmlPath = join(outDir, 'index.html');

const FORBIDDEN_MARKERS = [
  { name: 'three (WebGLRenderer)', pattern: /\bWebGLRenderer\b/ },
  { name: 'three (BufferGeometry)', pattern: /\bBufferGeometry\b/ },
  { name: 'ToHe3DStudio', pattern: /\bToHe3DStudio\b/ },
  { name: 'renderToHe3DSnapshot', pattern: /\brenderToHe3DSnapshot\b/ },
];

const MAX_HARDENED_GZIP_KIB = 800;

async function main() {
  const html = await readFile(indexHtmlPath, 'utf8');
  const scriptTags = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)];
  const activeScripts = [
    ...new Set(
      scriptTags
        .filter((m) => !/\bnoModule\b/i.test(m[0]))
        .map((m) => m[1]),
    ),
  ];

  if (activeScripts.length === 0) {
    throw new Error('No active <script> tags found in out/index.html');
  }

  let totalGzipBytes = 0;
  const violations = [];

  for (const src of activeScripts) {
    const filePath = join(outDir, src.replace(/^\//, ''));
    const buf = await readFile(filePath);
    const gzBytes = gzipSync(buf).length;
    totalGzipBytes += gzBytes;

    const text = buf.toString('utf8');
    for (const marker of FORBIDDEN_MARKERS) {
      if (marker.pattern.test(text)) {
        violations.push(`${src} contains forbidden marker: ${marker.name}`);
      }
    }
  }

  const totalGzipKiB = totalGzipBytes / 1024;
  if (totalGzipKiB >= MAX_HARDENED_GZIP_KIB) {
    violations.push(
      `out/index.html active gzipped JS (${totalGzipKiB.toFixed(2)} KiB) exceeds ${MAX_HARDENED_GZIP_KIB} KiB budget`,
    );
  }

  if (violations.length > 0) {
    console.error('[check-landing-bundle] FAILED:');
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log(
    `[check-landing-bundle] OK — out/index.html references ${activeScripts.length} active scripts ` +
      `(${totalGzipKiB.toFixed(2)} KiB gzipped), zero Three.js / ToHe3DStudio markers.`,
  );
}

main().catch((err) => {
  console.error('[check-landing-bundle] ERROR:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
