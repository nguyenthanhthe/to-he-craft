/**
 * Canonical locale registry, BCP 47 mapping, Accept-Language parser,
 * cookie preference helpers, and SEO metadata builder for Tò He Craft.
 *
 * Pure TypeScript module (no Next.js/React/DOM-only imports at module scope)
 * so it can be shared across Next.js Server/Client components, Cloudflare Pages
 * `functions/_middleware.ts`, and Node unit tests.
 */
import type { GameLangId } from '@/game/data/lexicon';

export const SUPPORTED_LOCALES = ['en', 'ko', 'ja', 'fr', 'zh', 'ru', 'vi'] as const;
export type LocaleSlug = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: LocaleSlug = 'en';
export const DEFAULT_GAME_LANG: GameLangId = 'en';

export const LOCALE_COOKIE_NAME = 'tohe_locale';
export const LOCALE_BYPASS_COOKIE_NAME = 'tohe_no_redirect';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

const GAME_STORE_KEY = 'tohe-game-v4';
const ATELIER_STORE_KEY = 'tohe-atelier-v1';

/** URL prefix slug -> internal GameLangId (preserves `/audio/voice/{lang}/` paths). */
export const LOCALE_TO_GAME_LANG: Record<LocaleSlug, GameLangId> = {
  en: 'en',
  ko: 'kr',
  ja: 'jp',
  fr: 'fr',
  zh: 'cn',
  ru: 'ru',
  vi: 'vi',
};

/** Internal GameLangId -> URL prefix slug. */
export const GAME_LANG_TO_LOCALE: Record<GameLangId, LocaleSlug> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh',
  ru: 'ru',
  vi: 'vi',
};

/** Canonical BCP 47 HTML `lang` attribute per URL locale slug. */
export const LOCALE_TO_BCP47: Record<LocaleSlug, string> = {
  en: 'en',
  ko: 'ko',
  ja: 'ja',
  fr: 'fr',
  zh: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

/** Canonical BCP 47 HTML `lang` attribute per internal GameLangId. */
export const GAME_LANG_TO_BCP47: Record<GameLangId, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

/** OpenGraph `og:locale` identifier per URL locale slug. */
export const LOCALE_TO_OG_LOCALE: Record<LocaleSlug, string> = {
  en: 'en_US',
  ko: 'ko_KR',
  ja: 'ja_JP',
  fr: 'fr_FR',
  zh: 'zh_CN',
  ru: 'ru_RU',
  vi: 'vi_VN',
};

export interface LocaleSeoMetadata {
  title: string;
  description: string;
  bcp47: string;
  ogLocale: string;
}

export const LOCALE_SEO_METADATA: Record<LocaleSlug, LocaleSeoMetadata> = {
  en: {
    title: 'Tò He Craft — Vietnamese Folk Clay & 7-Language Studio',
    description:
      'Interactive Vietnamese folk Tò He rice-dough sculpting game: blend natural plant dyes, shape 10 handcrafted figurines, hear 217 native voices across 7 languages, and snap AR Photo Booth keepsakes.',
    bcp47: 'en',
    ogLocale: 'en_US',
  },
  ko: {
    title: '또헤 크래프트 — 베트남 전통 쌀점토 & 7개국어 공방',
    description:
      '베트남 전통 쌀점토 또헤(Tò He) 빚기 게임: 천연 식물 염료를 섞어 10가지 민속 인형을 만들고, 7개국어 217개 원어민 음성과 AR 포토부스를 체험해 보세요.',
    bcp47: 'ko',
    ogLocale: 'ko_KR',
  },
  ja: {
    title: 'トーヘ工房 — ベトナム伝統米粉細工 & 7言語スタジオ',
    description:
      'ベトナム伝統の米粉細工トーヘ（Tò He）作りゲーム：天然植物の色素を練り、10種類の民芸人形を形づくり、7言語217種のネイティブ音声とARフォトブースを楽しもう。',
    bcp47: 'ja',
    ogLocale: 'ja_JP',
  },
  fr: {
    title: 'Tò He Craft — Atelier de Pâte de Riz & 7 Langues',
    description:
      'Jeu interactif de modelage Tò He en pâte de riz vietnamienne : mélangez des teintures végétales naturelles, façonnez 10 figurines folkloriques, écoutez 217 voix natives en 7 langues et créez des souvenirs photo AR.',
    bcp47: 'fr',
    ogLocale: 'fr_FR',
  },
  zh: {
    title: '面人匠坊 Tò He — 越南传统米粉工艺与七国语言',
    description:
      '越南传统米粉面人 Tò He 互动手作游戏：调配天然植物染料，亲手捏制10款民俗公仔，聆听7国语言217条原生语音，体验AR手掌合影纪念。',
    bcp47: 'zh-CN',
    ogLocale: 'zh_CN',
  },
  ru: {
    title: 'Мастерская То Хе — Вьетнамская лепка и 7 языков',
    description:
      'Интерактивная игра о вьетнамской народной лепке То Хе из рисового теста: смешивайте природные красители, лепите 10 фигурок, слушайте 217 фраз на 7 языках и делайте AR-фото.',
    bcp47: 'ru',
    ogLocale: 'ru_RU',
  },
  vi: {
    title: 'Tò He Craft — Xưởng Nặn Tò He & 7 Ngôn Ngữ',
    description:
      'Trò chơi nặn Tò He bột gạo dân gian Việt Nam: pha 5 màu thảo mộc tự nhiên, tạo hình 10 linh vật thủ công, nghe 217 giọng bản ngữ 7 ngôn ngữ và chụp ảnh kỷ niệm AR.',
    bcp47: 'vi',
    ogLocale: 'vi_VN',
  },
};

/** Type guard for canonical URL locale slugs. */
export function isLocaleSlug(value: unknown): value is LocaleSlug {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Canonical BCP 47 HTML `lang` attribute for either a GameLangId or a LocaleSlug. */
export function getBcp47Lang(lang: GameLangId | LocaleSlug): string {
  if (lang in GAME_LANG_TO_BCP47) {
    return GAME_LANG_TO_BCP47[lang as GameLangId];
  }
  if (lang in LOCALE_TO_BCP47) {
    return LOCALE_TO_BCP47[lang as LocaleSlug];
  }
  return 'en';
}

/** Convert an internal GameLangId to its localized URL path prefix (e.g., `kr` -> `/ko/`). */
export function getLocalePath(langOrLocale: GameLangId | LocaleSlug): string {
  const slug = isLocaleSlug(langOrLocale)
    ? langOrLocale
    : (GAME_LANG_TO_LOCALE[langOrLocale] ?? DEFAULT_LOCALE);
  return `/${slug}/`;
}

/**
 * Parse any BCP 47 tag, URL slug, or internal `GameLangId` alias into a canonical `LocaleSlug`.
 * Examples:
 *  - `'ko-KR'`, `'ko'`, `'kr'` -> `'ko'`
 *  - `'ja-JP'`, `'ja'`, `'jp'` -> `'ja'`
 *  - `'zh-CN'`, `'zh-Hans'`, `'zh-TW'`, `'zh'`, `'cn'` -> `'zh'`
 *  - `'en-US'`, `'en'` -> `'en'`
 */
export function parseLocaleInput(raw: string | null | undefined): LocaleSlug | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!cleaned || cleaned === '*') return null;

  // Primary subtag before any region/script separator
  const primary = cleaned.split('-')[0];

  switch (primary) {
    case 'en':
      return 'en';
    case 'ko':
    case 'kr':
      return 'ko';
    case 'ja':
    case 'jp':
      return 'ja';
    case 'fr':
      return 'fr';
    case 'zh':
    case 'cn':
      return 'zh';
    case 'ru':
      return 'ru';
    case 'vi':
      return 'vi';
    default:
      return null;
  }
}

/** Parse any BCP 47 tag, URL slug, or internal `GameLangId` alias into `GameLangId`. */
export function parseGameLangInput(raw: string | null | undefined): GameLangId | null {
  const slug = parseLocaleInput(raw);
  return slug ? LOCALE_TO_GAME_LANG[slug] : null;
}

/**
 * RFC 7231 / BCP 47 `Accept-Language` header parser.
 * Respects `q` quality weights (ignoring `q <= 0`), preserves original order on ties,
 * and returns the highest-priority supported `LocaleSlug`, or `null` if none match.
 */
export function parseAcceptLanguage(header: string | null | undefined): LocaleSlug | null {
  if (typeof header !== 'string' || header.trim().length === 0) return null;

  const candidates: Array<{ locale: LocaleSlug; q: number; index: number }> = [];
  const parts = header.split(',');

  for (let i = 0; i < parts.length; i += 1) {
    const segment = parts[i].trim();
    if (!segment) continue;

    const [rawTag, ...params] = segment.split(';');
    const locale = parseLocaleInput(rawTag);
    if (!locale) continue;

    let q = 1;
    let invalidQ = false;
    for (const param of params) {
      const trimmed = param.trim().toLowerCase();
      if (trimmed.startsWith('q=')) {
        const parsed = Number(trimmed.slice(2));
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
          invalidQ = true;
        } else {
          q = parsed;
        }
        break;
      }
    }

    if (invalidQ || q <= 0) continue;
    candidates.push({ locale, q, index: i });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (b.q !== a.q) return b.q - a.q;
    return a.index - b.index;
  });

  return candidates[0].locale;
}

/** Detect preferred `GameLangId` from browser navigator language list, defaulting to `'en'`. */
export function detectBrowserGameLang(
  languages?: readonly string[] | null,
  language?: string | null,
): GameLangId {
  if (Array.isArray(languages)) {
    for (const entry of languages) {
      const parsed = parseGameLangInput(entry);
      if (parsed) return parsed;
    }
  }
  const single = parseGameLangInput(language);
  if (single) return single;
  return DEFAULT_GAME_LANG;
}

/** Read a specific cookie value from a raw `Cookie` header or `document.cookie` string. */
export function readCookieValue(
  cookieString: string | null | undefined,
  name: string,
): string | null {
  if (typeof cookieString !== 'string' || cookieString.length === 0) return null;
  const pairs = cookieString.split(';');
  for (const pair of pairs) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx).trim();
    if (key === name) {
      const rawVal = pair.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

/** Parse explicit user locale preference cookie (`tohe_locale`) from a cookie header string. */
export function parseLocaleCookie(cookieString: string | null | undefined): LocaleSlug | null {
  return parseLocaleInput(readCookieValue(cookieString, LOCALE_COOKIE_NAME));
}

/** Check if the redirect bypass cookie (`tohe_no_redirect=1`) is set. */
export function hasRedirectBypassCookie(cookieString: string | null | undefined): boolean {
  const val = readCookieValue(cookieString, LOCALE_BYPASS_COOKIE_NAME);
  return val === '1' || val === 'true';
}

/** Safely read the client's `tohe_locale` cookie in the browser (returns `null` on SSR or if blocked). */
export function readClientLocaleCookie(): GameLangId | null {
  try {
    if (typeof document === 'undefined') return null;
    const slug = parseLocaleCookie(document.cookie);
    return slug ? LOCALE_TO_GAME_LANG[slug] : null;
  } catch {
    return null;
  }
}

/** Safely write the `tohe_locale` cookie in the browser (silently no-ops when cookies are blocked). */
export function writeLocaleCookie(lang: GameLangId | LocaleSlug): void {
  try {
    if (typeof document === 'undefined') return;
    const slug = isLocaleSlug(lang) ? lang : (GAME_LANG_TO_LOCALE[lang] ?? DEFAULT_LOCALE);
    const secureFlag =
      typeof window !== 'undefined' && window.location?.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(slug)}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie errors in private browsing or sandboxed iframes
  }
}

/**
 * Safely read persisted `lang` from `tohe-game-v4` in `localStorage` without importing the store.
 * Returns `null` if unavailable, blocked, or not yet persisted.
 */
export function readPersistedGameLangFromStorage(): GameLangId | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(GAME_STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { lang?: unknown } };
    return parseGameLangInput(typeof parsed?.state?.lang === 'string' ? parsed.state.lang : null);
  } catch {
    return null;
  }
}

/**
 * Sync the `/stage` (`tohe-atelier-v1`) persisted `locale` (`'vi' | 'en'`) when language changes on `/`.
 * Avoids circular imports between Zustand stores and fails gracefully when `localStorage` is blocked.
 */
export function syncAtelierStorageLocale(lang: GameLangId): void {
  const nextLocale: 'vi' | 'en' = lang === 'vi' ? 'vi' : 'en';
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(ATELIER_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Record<string, unknown>; version?: number };
      if (parsed && typeof parsed === 'object' && parsed.state && typeof parsed.state === 'object') {
        if (parsed.state.locale === nextLocale) return;
        parsed.state.locale = nextLocale;
        window.localStorage.setItem(ATELIER_STORE_KEY, JSON.stringify(parsed));
        return;
      }
    }
    window.localStorage.setItem(
      ATELIER_STORE_KEY,
      JSON.stringify({ state: { locale: nextLocale }, version: 1 }),
    );
  } catch {
    // Ignore storage errors in private browsing or sandboxed iframes
  }
}

/**
 * Sync `tohe-game-v4` persisted `lang` when the VI/EN toggle is clicked on `/stage`.
 * Avoids circular imports between Zustand stores and fails gracefully when `localStorage` is blocked.
 */
export function syncGameStorageLang(locale: 'vi' | 'en'): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(GAME_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Record<string, unknown>; version?: number };
      if (parsed && typeof parsed === 'object' && parsed.state && typeof parsed.state === 'object') {
        if (parsed.state.lang === locale) return;
        parsed.state.lang = locale;
        window.localStorage.setItem(GAME_STORE_KEY, JSON.stringify(parsed));
        return;
      }
    }
    window.localStorage.setItem(
      GAME_STORE_KEY,
      JSON.stringify({ state: { lang: locale }, version: 0 }),
    );
  } catch {
    // Ignore storage errors in private browsing or sandboxed iframes
  }
}

/** Build `hreflang` alternates map for Next.js `Metadata.alternates.languages`. */
export function buildHreflangAlternates(): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const slug of SUPPORTED_LOCALES) {
    languages[LOCALE_TO_BCP47[slug]] = `/${slug}/`;
  }
  languages['x-default'] = '/';
  return languages;
}
