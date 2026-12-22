import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { GAME_LANG_ORDER } from '@/game/data/lexicon';
import { UI_STRINGS_V6 } from '@/game/data/uiStringsV6';
import {
  DEFAULT_SEO_LOCALE,
  SEO_DEFAULT_OG_IMAGE_PATH,
  SEO_LOCALE_LIST,
  SEO_LOCALE_TABLE,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
  SEO_RUSH_OG_IMAGE_PATH,
  SEO_SITE_URL,
  buildCanonicalUrl,
  buildHeadSeoMarkup,
  buildHreflangAlternates,
  buildVideoGameJsonLd,
  detectUrlGameLang,
  resolveRequestLocale,
} from '@/lib/seoLocales';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import manifest from '@/app/manifest';
import {
  onRequest as middlewareOnRequest,
  shouldBypassMiddleware,
} from '../functions/_middleware';

const repoRoot = process.cwd();

test('seoLocales: 7-language titles stay in exact sync with UI_STRINGS_V6.docTitle', () => {
  assert.equal(SEO_LOCALE_LIST.length, 7);
  for (const gameLang of GAME_LANG_ORDER) {
    const entry = SEO_LOCALE_TABLE[gameLang];
    assert.ok(entry, `Missing SEO_LOCALE_TABLE entry for ${gameLang}`);
    assert.equal(
      entry.title,
      UI_STRINGS_V6[gameLang].docTitle,
      `SEO title drifted from UI_STRINGS_V6[${gameLang}].docTitle`,
    );
    assert.ok(entry.description.trim().length >= 40, `Description too short for ${gameLang}`);
    assert.ok(entry.ogImageAlt.trim().length >= 15, `ogImageAlt too short for ${gameLang}`);
  }
});

test('seoLocales: resolves locale paths, ?lang= aliases, and defaults without Accept-Language cloaking', () => {
  const cases: Array<[string, string, 'path' | 'query' | 'default', boolean]> = [
    ['https://tohe-ulis.pages.dev/', 'en', 'default', false],
    ['https://tohe-ulis.pages.dev/en/', 'en', 'path', true],
    ['https://tohe-ulis.pages.dev/ko/', 'kr', 'path', true],
    ['https://tohe-ulis.pages.dev/ko', 'kr', 'path', true],
    ['https://tohe-ulis.pages.dev/ja/', 'jp', 'path', true],
    ['https://tohe-ulis.pages.dev/fr/', 'fr', 'path', true],
    ['https://tohe-ulis.pages.dev/zh/', 'cn', 'path', true],
    ['https://tohe-ulis.pages.dev/ru/', 'ru', 'path', true],
    ['https://tohe-ulis.pages.dev/vi/', 'vi', 'path', true],
    ['https://tohe-ulis.pages.dev/?lang=ko', 'kr', 'query', false],
    ['https://tohe-ulis.pages.dev/?lang=kr', 'kr', 'query', false],
    ['https://tohe-ulis.pages.dev/?lang=jp', 'jp', 'query', false],
    ['https://tohe-ulis.pages.dev/?lang=ja', 'jp', 'query', false],
    ['https://tohe-ulis.pages.dev/?lang=zh-CN', 'cn', 'query', false],
    ['https://tohe-ulis.pages.dev/?lang=cn&wall=AB12CD', 'cn', 'query', false],
    ['https://tohe-ulis.pages.dev/?wall=AB12CD', 'en', 'default', false],
    ['https://tohe-ulis.pages.dev/?pin=123456', 'en', 'default', false],
  ];

  for (const [rawUrl, expectedGameLang, expectedSource, expectedIsLocalePath] of cases) {
    const resolved = resolveRequestLocale(new URL(rawUrl));
    assert.equal(resolved.entry.gameLang, expectedGameLang, rawUrl);
    assert.equal(resolved.source, expectedSource, rawUrl);
    assert.equal(resolved.isLocalePath, expectedIsLocalePath, rawUrl);
  }

  assert.equal(detectUrlGameLang('/ko/', ''), 'kr');
  assert.equal(detectUrlGameLang('/', '?lang=jp&wall=AB12CD'), 'jp');
  assert.equal(detectUrlGameLang('/en/', '?lang=vi'), 'vi');
  assert.equal(detectUrlGameLang('/', '?pin=123456'), null);
});

test('seoLocales: builds canonical URLs, reciprocal hreflang links, OG/Twitter tags, and VideoGame JSON-LD', () => {
  const ko = SEO_LOCALE_TABLE.kr;
  assert.equal(buildCanonicalUrl(ko, 'path'), `${SEO_SITE_URL}/ko/`);
  assert.equal(buildCanonicalUrl(ko, 'query'), `${SEO_SITE_URL}/ko/`);
  assert.equal(buildCanonicalUrl(DEFAULT_SEO_LOCALE, 'default'), `${SEO_SITE_URL}/`);

  const alternates = buildHreflangAlternates();
  assert.equal(Object.keys(alternates).length, 8);
  assert.equal(alternates['x-default'], `${SEO_SITE_URL}/`);
  assert.equal(alternates.ko, `${SEO_SITE_URL}/ko/`);
  assert.equal(alternates.ja, `${SEO_SITE_URL}/ja/`);
  assert.equal(alternates['zh-CN'], `${SEO_SITE_URL}/zh/`);

  const jsonLd = buildVideoGameJsonLd(ko, `${SEO_SITE_URL}/ko/`);
  assert.equal(jsonLd['@type'], 'VideoGame');
  assert.equal(jsonLd.inLanguage, 'ko');
  assert.equal(jsonLd.url, `${SEO_SITE_URL}/ko/`);
  assert.equal(jsonLd.image, `${SEO_SITE_URL}${SEO_DEFAULT_OG_IMAGE_PATH}`);

  const markup = buildHeadSeoMarkup(ko, 'query');
  assert.ok(markup.includes(`rel="canonical" href="${SEO_SITE_URL}/ko/"`));
  assert.ok(markup.includes('property="og:locale" content="ko_KR"'));
  assert.ok(markup.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(markup.includes('application/ld+json'));
  assert.ok(markup.includes('window.__TOHE_INITIAL_LANG__='));
});

test('middleware: bypasses /api/*, static asset directories, non-HTML files, and non-GET requests', async () => {
  const bypassedPaths = [
    '/api/wall',
    '/api/feedback',
    '/api',
    '/_next/static/chunks/main.js',
    '/art/bg.webp',
    '/game-art/clay-carp.webp',
    '/audio/voice/en/carp.mp3',
    '/og/tohe-landing-1200x630.jpg',
    '/stitch/shot1-16x9.avif',
    '/sitemap.xml',
    '/robots.txt',
    '/manifest.webmanifest',
    '/favicon.ico',
  ];

  for (const p of bypassedPaths) {
    assert.equal(shouldBypassMiddleware(p, 'GET'), true, `Expected bypass for ${p}`);
  }
  assert.equal(shouldBypassMiddleware('/', 'POST'), true);
  assert.equal(shouldBypassMiddleware('/', 'GET'), false);
  assert.equal(shouldBypassMiddleware('/ko/', 'GET'), false);

  let nextCalls = 0;
  let assetsCalls = 0;
  const assetResponse = new Response('binary-bytes', {
    status: 200,
    headers: {
      'content-type': 'image/jpeg',
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });

  const res = await middlewareOnRequest({
    request: new Request('https://tohe-ulis.pages.dev/og/tohe-landing-1200x630.jpg'),
    env: {
      ASSETS: {
        fetch: async () => {
          assetsCalls += 1;
          return new Response('should-not-call');
        },
      },
    },
    next: async () => {
      nextCalls += 1;
      return assetResponse;
    },
  });

  assert.equal(nextCalls, 1);
  assert.equal(assetsCalls, 0);
  assert.equal(res.headers.get('cache-control'), 'public, max-age=31536000, immutable');
});

test('middleware: locale path fetches static root asset and fails open if HTMLRewriter throws', async () => {
  const originalHtml = '<!doctype html><html lang="en"><head><title>Base</title></head><body>ok</body></html>';
  let fetchedUrl = '';

  const globalObj = globalThis as unknown as { HTMLRewriter?: unknown };
  const prevRewriter = globalObj.HTMLRewriter;
  globalObj.HTMLRewriter = class ThrowingRewriter {
    on() {
      return this;
    }
    transform() {
      throw new Error('simulated rewriter failure');
    }
  };

  try {
    const res = await middlewareOnRequest({
      request: new Request('https://tohe-ulis.pages.dev/ja/'),
      env: {
        ASSETS: {
          fetch: async (input) => {
            fetchedUrl = input instanceof Request ? input.url : String(input);
            return new Response(originalHtml, {
              status: 200,
              headers: { 'content-type': 'text/html; charset=utf-8' },
            });
          },
        },
      },
      next: async () => new Response('unexpected', { status: 404 }),
    });

    assert.equal(fetchedUrl, 'https://tohe-ulis.pages.dev/');
    assert.equal(res.status, 200);
    assert.equal(await res.text(), originalHtml);
  } finally {
    if (prevRewriter === undefined) {
      delete globalObj.HTMLRewriter;
    } else {
      globalObj.HTMLRewriter = prevRewriter;
    }
  }
});

test('public/og social preview images exist with exact 1200x630 dimensions and immutable cache header', async () => {
  for (const relPath of [SEO_DEFAULT_OG_IMAGE_PATH, SEO_RUSH_OG_IMAGE_PATH]) {
    const fullPath = path.join(repoRoot, 'public', relPath.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(fullPath), `Missing OG image ${fullPath}`);
    const meta = await sharp(fullPath).metadata();
    assert.equal(meta.width, SEO_OG_IMAGE_WIDTH, `${relPath} width`);
    assert.equal(meta.height, SEO_OG_IMAGE_HEIGHT, `${relPath} height`);
  }

  const headers = fs.readFileSync(path.join(repoRoot, 'public', '_headers'), 'utf8');
  assert.match(headers, /^\/og\/\*\r?\n[ \t]+Cache-Control:\s*public,\s*max-age=31536000,\s*immutable/m);
});

test('sitemap, robots, and manifest cover localized URLs, /qa/ disallow, and aligned default locale', () => {
  const entries = sitemap();
  const urls = new Set(entries.map((e) => e.url));
  assert.ok(urls.has(`${SEO_SITE_URL}/`));
  for (const loc of SEO_LOCALE_LIST) {
    assert.ok(urls.has(`${SEO_SITE_URL}/${loc.urlSlug}/`), `sitemap missing /${loc.urlSlug}/`);
  }
  for (const route of ['/study', '/stage', '/account', '/profiles', '/review']) {
    assert.ok(urls.has(`${SEO_SITE_URL}${route}`), `sitemap missing ${route}`);
  }
  assert.equal([...urls].some((u) => u.includes('/qa')), false, 'sitemap must exclude /qa');

  const robotsConfig = robots();
  const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules[0] : robotsConfig.rules;
  const disallow = Array.isArray(rules?.disallow) ? rules.disallow : [rules?.disallow];
  assert.ok(disallow.includes('/qa/'));
  assert.equal(robotsConfig.sitemap, `${SEO_SITE_URL}/sitemap.xml`);

  const manifestConfig = manifest();
  assert.equal(manifestConfig.lang, DEFAULT_SEO_LOCALE.htmlLang);
});
