import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import manifest from '@/app/manifest';
import { GAME_LANG_ORDER } from '@/game/data/lexicon';
import { PWA_COPY, getPwaCopy, resolvePwaLang } from '@/lib/pwaCopy';
import {
  PWA_DISMISS_STORAGE_KEY,
  isIosSafari,
  isStandaloneMode,
  persistInstallDismissed,
  readInstallDismissed,
} from '@/lib/pwaState';

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  // PNG 8-byte signature
  assert.deepEqual(
    [...buf.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    `${path.basename(filePath)} must have a valid PNG header`,
  );
  // IHDR width and height are big-endian uint32 at byte offsets 16 and 20
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('pwa icons: generated PNGs exist with exact required dimensions', () => {
  const publicDir = path.join(process.cwd(), 'public');
  const expected: Array<[string, number, number]> = [
    ['icon-192.png', 192, 192],
    ['icon-512.png', 512, 512],
    ['icon-512-maskable.png', 512, 512],
    ['apple-touch-icon.png', 180, 180],
  ];

  for (const [filename, width, height] of expected) {
    const full = path.join(publicDir, filename);
    assert.equal(fs.existsSync(full), true, `public/${filename} must exist`);
    assert.deepEqual(readPngDimensions(full), { width, height });
  }
});

test('pwa manifest: aligned theme_color #1E1008, any orientation, and raster/maskable PNG icons', () => {
  const data = manifest();
  assert.equal(data.theme_color, '#1E1008');
  assert.equal(data.orientation, 'any');
  assert.equal(data.display, 'standalone');

  const icons = data.icons ?? [];
  assert.ok(
    icons.some((i) => i.src === '/icon-192.png' && i.sizes === '192x192' && i.type === 'image/png'),
    'manifest must declare 192x192 PNG icon',
  );
  assert.ok(
    icons.some((i) => i.src === '/icon-512.png' && i.sizes === '512x512' && i.type === 'image/png'),
    'manifest must declare 512x512 PNG icon',
  );
  assert.ok(
    icons.some(
      (i) =>
        i.src === '/icon-512-maskable.png' &&
        i.sizes === '512x512' &&
        i.type === 'image/png' &&
        i.purpose === 'maskable',
    ),
    'manifest must declare 512x512 maskable PNG icon',
  );
});

test('pwa headers: /sw.js uses no-cache, no-store, must-revalidate', () => {
  const headers = fs.readFileSync(path.join(process.cwd(), 'public', '_headers'), 'utf8');
  assert.match(
    headers,
    /\/sw\.js\s*\n\s*Cache-Control:\s*no-cache,\s*no-store,\s*must-revalidate/,
  );
});

test('pwa copy: all 7 languages populated with zero Vietnamese leaks in non-VI locales', () => {
  // Vietnamese-only characters (excludes French accents like à, é, è, ê, ô, ù)
  const vietnameseDiacriticGuard = /[ăđơưĂĐƠƯảãạấầẩẫậắằẳẵặẻẽẹếềểễệỉĩịỏõọốồổỗộớờởỡợủũụứừửữựỷỹỵ]/;

  for (const lang of GAME_LANG_ORDER) {
    const entry = PWA_COPY[lang];
    assert.ok(entry, `missing PWA_COPY for ${lang}`);
    for (const [key, val] of Object.entries(entry)) {
      assert.equal(typeof val, 'string', `${lang}.${key} must be a string`);
      assert.ok(val.trim().length > 0, `${lang}.${key} must be non-empty`);
      if (lang !== 'vi') {
        // Brand name "Tò He Craft" is allowed in installTitle, strip it before checking for Vietnamese leaks.
        const withoutBrand = val.replace(/Tò He Craft/g, '');
        assert.equal(
          vietnameseDiacriticGuard.test(withoutBrand),
          false,
          `${lang}.${key} leaked Vietnamese text: ${val}`,
        );
      }
    }
  }

  assert.equal(resolvePwaLang('ko'), 'kr');
  assert.equal(resolvePwaLang('ja'), 'jp');
  assert.equal(resolvePwaLang('zh-CN'), 'cn');
  assert.equal(resolvePwaLang('fr'), 'fr');
  assert.equal(resolvePwaLang('ru'), 'ru');
  assert.equal(resolvePwaLang('en'), 'en');
  assert.equal(resolvePwaLang('vi'), 'vi');
  assert.equal(getPwaCopy('ja').offlineTitle, PWA_COPY.jp.offlineTitle);
});

test('pwa state: iOS Safari detection, standalone detection, and dismissal storage', () => {
  assert.equal(
    isIosSafari({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      platform: 'iPhone',
      maxTouchPoints: 5,
    }),
    true,
  );
  // Chrome on iOS should not show Safari-specific Share guide
  assert.equal(
    isIosSafari({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.0.0 Mobile/15E148 Safari/604.1',
      platform: 'iPhone',
      maxTouchPoints: 5,
    }),
    false,
  );
  // Android Chrome is not iOS Safari
  assert.equal(
    isIosSafari({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Mobile Safari/537.36',
      platform: 'Linux armv81',
      maxTouchPoints: 5,
    }),
    false,
  );

  assert.equal(isStandaloneMode({ matchMediaStandalone: true }), true);
  assert.equal(isStandaloneMode({ matchMediaStandalone: false, navigatorStandalone: true }), true);
  assert.equal(isStandaloneMode({ matchMediaStandalone: false, navigatorStandalone: false }), false);

  const backing = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem: (k: string, v: string) => {
      backing.set(k, v);
    },
  };
  assert.equal(readInstallDismissed(mockStorage), false);
  assert.equal(persistInstallDismissed(mockStorage), true);
  assert.equal(backing.get(PWA_DISMISS_STORAGE_KEY), '1');
  assert.equal(readInstallDismissed(mockStorage), true);
});
