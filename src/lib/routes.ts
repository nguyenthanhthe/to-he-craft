/**
 * Central static route registry for Tò He Craft & multi-language study routes.
 * Next.js `output: "export"` requires static routes with query-param handoffs.
 */
import { GAME_LANG_ORDER, type GameLangId } from '@/game/data/lexicon';

export const ROUTES = {
  HOME: '/',
  STAGE: '/stage',
  STUDY: '/study',
  REVIEW: '/review',
  ACCOUNT: '/account',
  PROFILES: '/profiles',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

export interface HomeSearchParams {
  wallCode: string;
  legacyPin: string;
  daily: boolean;
  lang: GameLangId | null;
}

/** Normalize a query-param language code into a supported `GameLangId` or `null`. */
export function normalizeGameLang(raw: string | null | undefined): GameLangId | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  return (GAME_LANG_ORDER as readonly string[]).includes(cleaned)
    ? (cleaned as GameLangId)
    : null;
}

/** Parse supported root (`/`) query parameters while preserving `?wall=` and `?pin=` contracts. */
export function parseHomeSearchParams(search: string): HomeSearchParams {
  const params = new URLSearchParams(search);
  const normWall = normalizeWallCode(params.get('wall') ?? '');
  const rawPin = (params.get('pin') ?? '').replace(/\D/g, '');
  const rawDaily = (params.get('daily') ?? '').trim().toLowerCase();
  return {
    wallCode: normWall.length === 6 ? normWall : '',
    legacyPin: rawPin.length === 6 ? rawPin : '',
    daily: rawDaily === '1' || rawDaily === 'true',
    lang: normalizeGameLang(params.get('lang')),
  };
}

/** Build localized share URL for `/` (optionally deep-linking into Daily Craft). */
export function buildShareUrl(
  origin: string,
  lang: GameLangId,
  options?: { daily?: boolean },
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const safeLang = normalizeGameLang(lang) ?? 'en';
  const query = options?.daily
    ? `daily=1&lang=${encodeURIComponent(safeLang)}`
    : `lang=${encodeURIComponent(safeLang)}`;
  return `${cleanOrigin}${ROUTES.HOME}?${query}`;
}

/** Normalize a live auditorium stage wall code into 6 uppercase alphanumeric chars (without ambiguous O/0/I/1). */
export function normalizeWallCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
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
