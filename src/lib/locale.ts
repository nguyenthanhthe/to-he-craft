import type { GameLangId } from '@/game/data/lexicon';
import type { Locale } from '@/atelier/data/i18n';

export const GAME_STORE_STORAGE_KEY = 'tohe-game-v4';

/**
 * Canonical mapping from internal `GameLangId` values (used for audio asset paths
 * `/audio/voice/{lang}/{audioKey}.mp3`) to standard BCP 47 HTML `lang` attributes.
 */
export const GAME_LANG_TO_BCP47: Readonly<Record<GameLangId, string>> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

const BCP47_SHAPE_RE = /^[a-z]{2}(?:-[a-z0-9]+)*$/;

const PRIMARY_TO_GAME_LANG: Readonly<Record<string, GameLangId>> = {
  en: 'en',
  ko: 'kr',
  kr: 'kr',
  ja: 'jp',
  jp: 'jp',
  fr: 'fr',
  zh: 'cn',
  cn: 'cn',
  ru: 'ru',
  vi: 'vi',
};

export interface ReadableStorage {
  getItem: (key: string) => string | null | PromiseLike<string | null>;
}

export interface BrowserLocaleEnv {
  languages?: readonly string[] | null;
  language?: string | null;
}

export interface ResolveLocaleOptions {
  search?: string | URLSearchParams | null;
  storage?: ReadableStorage | null;
  storageKey?: string;
  navigatorLanguages?: readonly string[] | null;
  navigatorLanguage?: string | null;
  fallback?: GameLangId;
}

/** Convert an internal `GameLangId` to its canonical BCP 47 language tag. */
export function toBcp47Lang(lang: GameLangId): string {
  return GAME_LANG_TO_BCP47[lang] ?? 'en';
}

/**
 * Normalize either an internal `GameLangId` (`en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`)
 * or a standard BCP 47 language tag (`en-*`, `ko`, `ko-*`, `ja`, `ja-*`, `fr-*`,
 * `zh`, `zh-*`, `ru-*`, `vi-*`) into a `GameLangId`, returning `null` if unsupported.
 */
export function normalizeGameLang(raw: unknown): GameLangId | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!cleaned || !BCP47_SHAPE_RE.test(cleaned)) return null;
  const primary = cleaned.split('-')[0];
  return PRIMARY_TO_GAME_LANG[primary] ?? null;
}

/** Parse and normalize the `?lang=` query parameter from a search string or `URLSearchParams`. */
export function parseLangQueryParam(
  search?: string | URLSearchParams | null,
): GameLangId | null {
  let effectiveSearch = search;
  if (effectiveSearch === undefined) {
    effectiveSearch = typeof window !== 'undefined' ? window.location.search : null;
  }
  if (effectiveSearch === null) return null;
  const params =
    typeof effectiveSearch === 'string'
      ? new URLSearchParams(effectiveSearch)
      : effectiveSearch;
  return normalizeGameLang(params.get('lang'));
}

/**
 * Detect the first supported `GameLangId` from `navigator.languages` (with `navigator.language` fallback).
 */
export function detectBrowserGameLang(env?: BrowserLocaleEnv): GameLangId | null {
  const candidates: string[] = [];

  if (env) {
    if (Array.isArray(env.languages)) {
      for (const entry of env.languages) {
        if (typeof entry === 'string') candidates.push(entry);
      }
    }
    if (typeof env.language === 'string') {
      candidates.push(env.language);
    }
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      for (const entry of navigator.languages) {
        if (typeof entry === 'string') candidates.push(entry);
      }
    }
    if (typeof navigator.language === 'string') {
      candidates.push(navigator.language);
    }
  }

  for (const tag of candidates) {
    const matched = normalizeGameLang(tag);
    if (matched) return matched;
  }
  return null;
}

/**
 * Safely read a saved `GameLangId` preference from Zustand's persisted `tohe-game-v4` entry.
 * Never throws when `localStorage` is blocked (Safari Private Mode / sandboxed iframes).
 */
export function readStoredGameLang(
  storage?: ReadableStorage | null,
  storageKey: string = GAME_STORE_STORAGE_KEY,
): GameLangId | null {
  try {
    let targetStorage = storage;
    if (targetStorage === undefined) {
      targetStorage =
        typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
    }
    if (!targetStorage) return null;

    const raw = targetStorage.getItem(storageKey);
    if (typeof raw !== 'string' || raw.length === 0) return null;

    const parsed = JSON.parse(raw) as
      | { state?: { lang?: unknown }; lang?: unknown }
      | null;
    if (!parsed || typeof parsed !== 'object') return null;

    const candidate =
      parsed.state && typeof parsed.state === 'object' ? parsed.state.lang : parsed.lang;
    return normalizeGameLang(candidate);
  } catch {
    return null;
  }
}

/**
 * Resolve the initial `GameLangId` in strict priority order:
 *   1. Valid `?lang=` query parameter
 *   2. Saved preference in `tohe-game-v4`
 *   3. First supported entry in `navigator.languages` / `navigator.language`
 *   4. Fallback (`'en'`)
 */
export function resolveInitialGameLang(options?: ResolveLocaleOptions): GameLangId {
  const queryLang = parseLangQueryParam(options?.search);
  if (queryLang) return queryLang;

  const storedLang = readStoredGameLang(options?.storage, options?.storageKey);
  if (storedLang) return storedLang;

  const hasCustomNavigator =
    options !== undefined &&
    (options.navigatorLanguages !== undefined || options.navigatorLanguage !== undefined);
  const browserLang = hasCustomNavigator
    ? detectBrowserGameLang({
        languages: options.navigatorLanguages,
        language: options.navigatorLanguage,
      })
    : detectBrowserGameLang();
  if (browserLang) return browserLang;

  return options?.fallback ?? 'en';
}

/** Map a 7-language `GameLangId` to the `/stage` bilingual `'vi' | 'en'` locale. */
export function toAtelierLocale(lang: GameLangId): Locale {
  return lang === 'vi' ? 'vi' : 'en';
}

/** Resolve the `/stage` `'vi' | 'en'` locale using the unified locale resolver. */
export function resolveStageLocale(options?: ResolveLocaleOptions): Locale {
  return toAtelierLocale(resolveInitialGameLang(options));
}
