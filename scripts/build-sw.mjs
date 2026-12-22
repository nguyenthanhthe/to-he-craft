/**
 * build-sw.mjs — post-build Workbox Service Worker generator for Next.js static export (`out/`).
 *
 * Execution order: `next build && node scripts/build-sw.mjs && node scripts/harden-out.mjs`.
 *
 * Strategy:
 *  - Generates `out/sw.js` with an inlined Workbox runtime and a revision-hashed precache
 *    manifest covering core HTML shells, `/_next/static/*` JS/CSS/font assets, icons, and
 *    core UI art (`/art/*`).
 *  - Explicitly excludes `/audio/*` (3.7 MB across 217 voice files + 8 SFX), `/game-art/*`,
 *    and `/stitch/*` from eager precaching so first-visit transfer payload stays under 2 MB.
 *  - Applies runtime `CacheFirst` with expiration for `/audio/*` and `/game-art/*`,
 *    `StaleWhileRevalidate` for `/stitch/*`, and `NetworkOnly` for `/api/*`.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { generateSW } from 'workbox-build';

const root = process.cwd();
const outDir = join(root, 'out');
const swDest = join(outDir, 'sw.js');

const MAX_TRANSFER_BYTES = 2 * 1024 * 1024; // 2 MB gzipped transfer budget
const precachedUrls = [];

const { count, size, warnings, filePaths } = await generateSW({
  globDirectory: outDir,
  swDest,
  inlineWorkboxRuntime: true,
  sourcemap: false,
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  ignoreURLParametersMatching: [/.*/],
  maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
  manifestTransforms: [
    async (manifestEntries) => {
      for (const entry of manifestEntries) {
        if (entry.url.startsWith('audio/') || entry.url.startsWith('/audio/')) {
          throw new Error(`Refusing to eagerly precache audio asset: ${entry.url}`);
        }
        precachedUrls.push(entry.url);
      }
      return { manifest: manifestEntries, warnings: [] };
    },
  ],
  globPatterns: [
    '*.html',
    'play/*.html',
    '_next/static/chunks/*.{js,css}',
    '_next/static/media/*.woff2',
    'art/**/*.{png,svg,webp,jpg,jpeg}',
    'manifest.webmanifest',
    'icon.svg',
    'icon-192.png',
    'icon-512.png',
    'icon-512-maskable.png',
    'apple-touch-icon.png',
    'favicon.ico',
  ],
  globIgnores: [
    'audio/**',
    'game-art/**',
    'stitch/**',
    'qa/**',
    '_not-found.html',
    'sw.js',
    'workbox-*.js',
  ],
  runtimeCaching: [
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
      handler: 'NetworkOnly',
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/audio/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'tohe-audio-runtime-v1',
        cacheableResponse: {
          statuses: [0, 200],
        },
        expiration: {
          maxEntries: 250,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
          purgeOnQuotaError: true,
        },
      },
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/game-art/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'tohe-game-art-runtime-v1',
        cacheableResponse: {
          statuses: [0, 200],
        },
        expiration: {
          maxEntries: 80,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
          purgeOnQuotaError: true,
        },
      },
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/stitch/'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'tohe-stitch-runtime-v1',
        cacheableResponse: {
          statuses: [0, 200],
        },
        expiration: {
          maxEntries: 24,
          maxAgeSeconds: 14 * 24 * 60 * 60, // 14 days
          purgeOnQuotaError: true,
        },
      },
    },
  ],
});

for (const warning of warnings) {
  console.warn(`[sw] warning: ${warning}`);
}

if (precachedUrls.length === 0) {
  console.error('[sw] ERROR: Precache manifest is empty.');
  process.exit(1);
}

let gzippedBytes = 0;
for (const relUrl of precachedUrls) {
  const cleanRel = relUrl.replace(/^\//, '');
  const buf = await readFile(join(outDir, cleanRel));
  gzippedBytes += gzipSync(buf).length;
}

if (gzippedBytes > MAX_TRANSFER_BYTES) {
  console.error(
    `[sw] ERROR: Eager precache transfer size ${(gzippedBytes / 1024 / 1024).toFixed(2)} MB exceeds 2.00 MB budget.`,
  );
  process.exit(1);
}

console.log(
  `[sw] generated ${filePaths.length} file(s): precached ${count} assets (${(size / 1024 / 1024).toFixed(2)} MB raw, ${(gzippedBytes / 1024 / 1024).toFixed(2)} MB gzipped).`,
);
