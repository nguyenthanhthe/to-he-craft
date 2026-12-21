/**
 * Central static route registry for Tò He Craft & multi-language study routes.
 * Next.js `output: "export"` requires static routes with query-param handoffs.
 */

import type { GameLangId } from '@/game/data/lexicon';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const ROUTES = {
  HOME: '/',
  STAGE: '/stage',
  STUDY: '/study',
  REVIEW: '/review',
  ACCOUNT: '/account',
  PROFILES: '/profiles',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

export type ShareablePlayMode = 'orders' | 'rush' | 'daily' | 'free';

export const SHAREABLE_PLAY_MODES: readonly ShareablePlayMode[] = [
  'orders',
  'rush',
  'daily',
  'free',
];

const VALID_GAME_LANGS: ReadonlySet<string> = new Set([
  'en',
  'kr',
  'jp',
  'fr',
  'cn',
  'ru',
  'vi',
]);

const VALID_SHAREABLE_MODES: ReadonlySet<string> = new Set(SHAREABLE_PLAY_MODES);

export interface ParsedRootQueryParams {
  wallCode: string;
  legacyPin: string;
  mode: ShareablePlayMode | null;
  lang: GameLangId | null;
}

/** Validate a `lang` query param into a supported `GameLangId`, returning `null` if invalid. */
export function parseGameLangParam(raw: string | null | undefined): GameLangId | null {
  if (!raw) return null;
  const norm = raw.trim().toLowerCase();
  return VALID_GAME_LANGS.has(norm) ? (norm as GameLangId) : null;
}

/** Validate a `mode` query param into a supported `ShareablePlayMode`, returning `null` if invalid. */
export function parsePlayModeParam(raw: string | null | undefined): ShareablePlayMode | null {
  if (!raw) return null;
  const norm = raw.trim().toLowerCase();
  return VALID_SHAREABLE_MODES.has(norm) ? (norm as ShareablePlayMode) : null;
}

/** Normalize a live auditorium stage wall code into 6 uppercase alphanumeric chars (without ambiguous O/0/I/1). */
export function normalizeWallCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

/**
 * Parse `/` query parameters (`wall`, `pin`, `mode`, legacy `daily=1`, `lang`) safely.
 * Invalid `mode` or `lang` values are ignored cleanly without throwing.
 */
export function parseRootQueryParams(search: string): ParsedRootQueryParams {
  try {
    const params = new URLSearchParams(search);
    const normWall = normalizeWallCode(params.get('wall') ?? '');
    const rawPin = (params.get('pin') ?? '').replace(/\D/g, '');
    const explicitMode = parsePlayModeParam(params.get('mode'));
    const dailyRaw = (params.get('daily') ?? '').trim().toLowerCase();
    const isLegacyDaily = dailyRaw === '1' || dailyRaw === 'true';
    const lang = parseGameLangParam(params.get('lang'));

    return {
      wallCode: normWall.length === 6 ? normWall : '',
      legacyPin: rawPin.length === 6 ? rawPin : '',
      mode: explicitMode ?? (isLegacyDaily ? 'daily' : null),
      lang,
    };
  } catch {
    return { wallCode: '', legacyPin: '', mode: null, lang: null };
  }
}

/**
 * Build a canonical static-export share URL on `/` with optional `mode` and `lang` query params.
 * Example: `https://tohe-ulis.pages.dev/?mode=rush&lang=jp` or `https://tohe-ulis.pages.dev/?lang=kr`.
 */
export function buildGameShareUrl(
  origin: string = SITE_CONFIG.url,
  opts?: { mode?: ShareablePlayMode; lang?: GameLangId },
): string {
  const cleanOrigin = (origin.trim() || SITE_CONFIG.url).replace(/\/+$/, '');
  const params = new URLSearchParams();
  const validMode = parsePlayModeParam(opts?.mode);
  const validLang = parseGameLangParam(opts?.lang);
  if (validMode) params.set('mode', validMode);
  if (validLang) params.set('lang', validLang);
  const qs = params.toString();
  return qs ? `${cleanOrigin}${ROUTES.HOME}?${qs}` : `${cleanOrigin}${ROUTES.HOME}`;
}

/** Build phone join URL scanned from `/stage` projector QR. */
export function buildWallJoinUrl(origin: string, code: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanCode = normalizeWallCode(code);
  if (!cleanCode) return `${cleanOrigin}${ROUTES.HOME}`;
  return `${cleanOrigin}${ROUTES.HOME}?wall=${encodeURIComponent(cleanCode)}`;
}

/** Build legacy classroom quiz QR URL pointing to `/study?pin=XXXXXX`. */
export function buildStudyPinUrl(origin: string, pin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const digits = pin.replace(/\D/g, '').slice(0, 6);
  if (!digits) return `${cleanOrigin}${ROUTES.STUDY}`;
  return `${cleanOrigin}${ROUTES.STUDY}?pin=${encodeURIComponent(digits)}`;
}
