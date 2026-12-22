/**
 * Shared 7-Language SEO Metadata Table & Locale Resolution Helpers.
 *
 * Zero `@/` imports so both Next.js (`src/app/*`) and Cloudflare Pages Functions
 * (`functions/_middleware.ts`) can import this module directly without alias drift.
 *
 * Every `title` is kept in exact 1:1 sync with `UI_STRINGS_V6[lang].docTitle`
 * (verified by automated tests in `tests/seo-middleware.test.ts`).
 */

export type SeoGameLangId = 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru' | 'vi';

export type SeoLocaleSlug = 'en' | 'ko' | 'ja' | 'fr' | 'zh' | 'ru' | 'vi';

export interface SeoLocaleEntry {
  readonly gameLang: SeoGameLangId;
  readonly urlSlug: SeoLocaleSlug;
  readonly htmlLang: string;
  readonly hreflang: string;
  readonly ogLocale: string;
  readonly siteName: string;
  readonly title: string;
  readonly description: string;
  readonly ogImagePath: string;
  readonly ogImageAlt: string;
  readonly aliases: readonly string[];
}

export const SEO_SITE_URL = 'https://tohe-ulis.pages.dev';
export const SEO_DEFAULT_OG_IMAGE_PATH = '/og/tohe-landing-1200x630.jpg';
export const SEO_RUSH_OG_IMAGE_PATH = '/og/tohe-rush-phoenix-1200x630.jpg';
export const SEO_OG_IMAGE_WIDTH = 1200;
export const SEO_OG_IMAGE_HEIGHT = 630;

export const SEO_LOCALE_TABLE: Record<SeoGameLangId, SeoLocaleEntry> = {
  en: {
    gameLang: 'en',
    urlSlug: 'en',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    siteName: 'Tò He Craft',
    title: 'Tò He Craft — Vietnamese Folk Clay & 7-Language Studio',
    description:
      'Sculpt Vietnamese folk rice-dough figurines on a woven bamboo tray, blend 5 natural plant dyes, carve bamboo-comb patterns, and play across 7 languages with 217 neural voice clips.',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: 'Tò He Craft — Interactive Vietnamese folk rice-dough figurine studio across 7 languages',
    aliases: ['en', 'en-us', 'en-gb'],
  },
  kr: {
    gameLang: 'kr',
    urlSlug: 'ko',
    htmlLang: 'ko',
    hreflang: 'ko',
    ogLocale: 'ko_KR',
    siteName: '또헤 크래프트',
    title: '또헤 크래프트 — 베트남 전통 쌀점토 & 7개국어 공방',
    description:
      '대나무 쟁반 위에서 베트남 전통 쌀점토 인형 또헤를 빚고 5가지 천연 식물 염료를 섞어 7개국어 217개 네이티브 음성과 함께 즐기는 인터랙티브 웹 게임입니다.',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: '또헤 크래프트 — 베트남 전통 쌀점토 민속 공예 7개국어 웹 게임',
    aliases: ['ko', 'kr', 'ko-kr'],
  },
  jp: {
    gameLang: 'jp',
    urlSlug: 'ja',
    htmlLang: 'ja',
    hreflang: 'ja',
    ogLocale: 'ja_JP',
    siteName: 'トーヘ工房',
    title: 'トーヘ工房 — ベトナム伝統米粉細工 & 7言語スタジオ',
    description:
      '竹ざるの上でベトナム伝統の米粉細工「トーヘ」をこねて5種の天然染料を調合し、7言語217種のネイティブ音声とともに遊べるインタラクティブWebゲーム。',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: 'トーヘ工房 — ベトナム伝統米粉細工と7言語インタラクティブWebゲーム',
    aliases: ['ja', 'jp', 'ja-jp'],
  },
  fr: {
    gameLang: 'fr',
    urlSlug: 'fr',
    htmlLang: 'fr',
    hreflang: 'fr',
    ogLocale: 'fr_FR',
    siteName: 'Tò He Craft',
    title: 'Tò He Craft — Atelier de Pâte de Riz & 7 Langues',
    description:
      'Modelez des figurines folkloriques vietnamiennes en pâte de riz sur un plateau de bambou, mélangez 5 teintures végétales naturelles et jouez en 7 langues avec 217 voix natives.',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: 'Tò He Craft — Atelier interactif de figurines vietnamiennes en pâte de riz en 7 langues',
    aliases: ['fr', 'fr-fr', 'fr-ca'],
  },
  cn: {
    gameLang: 'cn',
    urlSlug: 'zh',
    htmlLang: 'zh-CN',
    hreflang: 'zh-CN',
    ogLocale: 'zh_CN',
    siteName: '面人匠坊 Tò He',
    title: '面人匠坊 Tò He — 越南传统米粉工艺与七国语言',
    description:
      '在竹编托盘上亲手捏制越南传统糯米面人 Tò He，调配5种天然植物染料，畅玩覆盖7种语言与217条原生语音的互动文化网页游戏。',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: '面人匠坊 Tò He — 越南传统糯米面塑民间艺术七国语言互动网页游戏',
    aliases: ['zh', 'cn', 'zh-cn', 'zh-hans'],
  },
  ru: {
    gameLang: 'ru',
    urlSlug: 'ru',
    htmlLang: 'ru',
    hreflang: 'ru',
    ogLocale: 'ru_RU',
    siteName: 'Мастерская То Хе',
    title: 'Мастерская То Хе — Вьетнамская лепка и 7 языков',
    description:
      'Лепите традиционные вьетнамские фигурки То Хе из рисовой пасты на бамбуковом подносе, смешивайте 5 природных красителей и играйте на 7 языках с 217 озвученными фразами.',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: 'Мастерская То Хе — Вьетнамская народная лепка из рисовой пасты на 7 языках',
    aliases: ['ru', 'ru-ru'],
  },
  vi: {
    gameLang: 'vi',
    urlSlug: 'vi',
    htmlLang: 'vi',
    hreflang: 'vi',
    ogLocale: 'vi_VN',
    siteName: 'Tò He Craft',
    title: 'Tò He Craft — Xưởng Nặn Tò He & 7 Ngôn Ngữ',
    description:
      'Nặn Tò He bột gạo dân gian Việt Nam trên mẹt tre, pha 5 màu thảo mộc tự nhiên, khắc lược tre, phủ men bóng và chơi xuyên suốt 7 ngôn ngữ với 217 giọng đọc bản xứ.',
    ogImagePath: SEO_DEFAULT_OG_IMAGE_PATH,
    ogImageAlt: 'Tò He Craft — Xưởng nặn Tò He bột gạo dân gian Việt Nam 7 ngôn ngữ',
    aliases: ['vi', 'vn', 'vi-vn'],
  },
};

export const SEO_LOCALE_LIST: readonly SeoLocaleEntry[] = [
  SEO_LOCALE_TABLE.en,
  SEO_LOCALE_TABLE.kr,
  SEO_LOCALE_TABLE.jp,
  SEO_LOCALE_TABLE.fr,
  SEO_LOCALE_TABLE.cn,
  SEO_LOCALE_TABLE.ru,
  SEO_LOCALE_TABLE.vi,
];

export const DEFAULT_SEO_LOCALE: SeoLocaleEntry = SEO_LOCALE_TABLE.en;

const SLUG_TO_LOCALE = new Map<string, SeoLocaleEntry>(
  SEO_LOCALE_LIST.map((entry) => [entry.urlSlug, entry]),
);

const ALIAS_TO_LOCALE = new Map<string, SeoLocaleEntry>();
for (const entry of SEO_LOCALE_LIST) {
  ALIAS_TO_LOCALE.set(entry.gameLang, entry);
  ALIAS_TO_LOCALE.set(entry.urlSlug, entry);
  for (const alias of entry.aliases) {
    ALIAS_TO_LOCALE.set(alias.toLowerCase(), entry);
  }
}

const LOCALE_PATH_RE = /^\/(en|ko|ja|fr|zh|ru|vi)\/?$/i;

export function resolveLocaleFromPath(pathname: string): SeoLocaleEntry | null {
  const match = LOCALE_PATH_RE.exec(pathname);
  if (!match) return null;
  return SLUG_TO_LOCALE.get(match[1].toLowerCase()) ?? null;
}

export function resolveLocaleFromParam(langParam: string | null | undefined): SeoLocaleEntry | null {
  if (!langParam) return null;
  const normalized = langParam.trim().toLowerCase();
  if (!normalized) return null;
  return ALIAS_TO_LOCALE.get(normalized) ?? null;
}

export interface ResolvedRequestLocale {
  entry: SeoLocaleEntry;
  source: 'path' | 'query' | 'default';
  isLocalePath: boolean;
}

/**
 * Resolve requested locale strictly from explicit URL path or `?lang=` query parameter.
 * Never uses `Accept-Language` cloaking so search engines see stable, distinct URLs.
 */
export function resolveRequestLocale(url: URL): ResolvedRequestLocale {
  const fromPath = resolveLocaleFromPath(url.pathname);
  if (fromPath) {
    const fromQuery = resolveLocaleFromParam(url.searchParams.get('lang'));
    if (fromQuery) {
      return { entry: fromQuery, source: 'query', isLocalePath: true };
    }
    return { entry: fromPath, source: 'path', isLocalePath: true };
  }

  const fromQuery = resolveLocaleFromParam(url.searchParams.get('lang'));
  if (fromQuery) {
    return { entry: fromQuery, source: 'query', isLocalePath: false };
  }

  return { entry: DEFAULT_SEO_LOCALE, source: 'default', isLocalePath: false };
}

/**
 * Browser-safe helper for `ToHeGameRoot` / `StudioApp` hydration to detect
 * an explicit language from the current pathname or `?lang=` query parameter.
 */
export function detectUrlGameLang(pathname: string, search: string): SeoGameLangId | null {
  const params = new URLSearchParams(search);
  const fromQuery = resolveLocaleFromParam(params.get('lang'));
  if (fromQuery) return fromQuery.gameLang;
  const fromPath = resolveLocaleFromPath(pathname);
  if (fromPath) return fromPath.gameLang;
  return null;
}

export function buildCanonicalUrl(
  entry: SeoLocaleEntry,
  source: 'path' | 'query' | 'default',
  siteUrl = SEO_SITE_URL,
): string {
  const base = siteUrl.replace(/\/+$/, '');
  if (source === 'default') {
    return `${base}/`;
  }
  return `${base}/${entry.urlSlug}/`;
}

export function buildHreflangAlternates(siteUrl = SEO_SITE_URL): Record<string, string> {
  const base = siteUrl.replace(/\/+$/, '');
  const map: Record<string, string> = {};
  for (const entry of SEO_LOCALE_LIST) {
    map[entry.hreflang] = `${base}/${entry.urlSlug}/`;
  }
  map['x-default'] = `${base}/`;
  return map;
}

export function buildVideoGameJsonLd(
  entry: SeoLocaleEntry,
  canonicalUrl: string,
  siteUrl = SEO_SITE_URL,
): Record<string, unknown> {
  const base = siteUrl.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: entry.siteName,
    headline: entry.title,
    description: entry.description,
    url: canonicalUrl,
    inLanguage: entry.htmlLang,
    image: `${base}${entry.ogImagePath}`,
    genre: ['Cultural Simulation', 'Casual', 'Educational'],
    gamePlatform: ['Web Browser', 'Mobile Web'],
    applicationCategory: 'Game',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    availableLanguage: SEO_LOCALE_LIST.map((loc) => loc.htmlLang),
    author: {
      '@type': 'Person',
      name: 'Nguyễn Thanh Thế',
      url: 'https://github.com/nguyenthanhthe',
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
  };
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function serializeJsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function buildHeadSeoMarkup(
  entry: SeoLocaleEntry,
  source: 'path' | 'query' | 'default',
  siteUrl = SEO_SITE_URL,
): string {
  const base = siteUrl.replace(/\/+$/, '');
  const canonicalUrl = buildCanonicalUrl(entry, source, base);
  const ogImageUrl = `${base}${entry.ogImagePath}`;
  const alternates = buildHreflangAlternates(base);
  const jsonLd = buildVideoGameJsonLd(entry, canonicalUrl, base);

  const lines: string[] = [
    `<meta name="description" content="${escapeHtmlAttr(entry.description)}">`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}">`,
    ...Object.entries(alternates).map(
      ([hreflang, href]) =>
        `<link rel="alternate" hreflang="${escapeHtmlAttr(hreflang)}" href="${escapeHtmlAttr(href)}">`,
    ),
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(entry.siteName)}">`,
    `<meta property="og:locale" content="${escapeHtmlAttr(entry.ogLocale)}">`,
    ...SEO_LOCALE_LIST.filter((loc) => loc.ogLocale !== entry.ogLocale).map(
      (loc) => `<meta property="og:locale:alternate" content="${escapeHtmlAttr(loc.ogLocale)}">`,
    ),
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}">`,
    `<meta property="og:title" content="${escapeHtmlAttr(entry.title)}">`,
    `<meta property="og:description" content="${escapeHtmlAttr(entry.description)}">`,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}">`,
    `<meta property="og:image:width" content="${SEO_OG_IMAGE_WIDTH}">`,
    `<meta property="og:image:height" content="${SEO_OG_IMAGE_HEIGHT}">`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(entry.ogImageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(entry.title)}">`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(entry.description)}">`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}">`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(entry.ogImageAlt)}">`,
    `<script type="application/ld+json">${serializeJsonLdScript(jsonLd)}</script>`,
  ];

  if (source !== 'default') {
    const hydrationPayload = JSON.stringify({
      gameLang: entry.gameLang,
      htmlLang: entry.htmlLang,
      urlSlug: entry.urlSlug,
      source,
    }).replace(/</g, '\\u003c');
    lines.push(`<script>window.__TOHE_INITIAL_LANG__=${hydrationPayload};</script>`);
  }

  return lines.join('\n');
}
