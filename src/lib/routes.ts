/**
 * Central static route registry for Tò He Craft & multi-language study routes.
 * Next.js `output: "export"` requires static routes with query-param handoffs.
 */
import {
  decodeFigurineDnaUrl,
  encodeFigurineDnaUrl,
  type FigurineDNA,
} from '@/atelier/engine/figurineDna';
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

export const MIN_RUSH_BEAT = 1;
export const MAX_RUSH_BEAT = 99999;
export const MAX_RUSH_SERVED = 999;

export interface RushBeatTarget {
  score: number;
  served: number | null;
}

export interface ParsedGameDeepLink {
  wallCode: string;
  legacyPin: string;
  lang: GameLangId | null;
  dna: FigurineDNA | null;
  mode: 'rush' | 'daily' | null;
  rushTarget: RushBeatTarget | null;
}

export function isValidGameLang(raw: string | null | undefined): raw is GameLangId {
  return typeof raw === 'string' && (GAME_LANG_ORDER as readonly string[]).includes(raw);
}

function clampPositiveInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function parseStrictBoundedInt(raw: string | null, min: number, max: number): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d{1,7}$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return null;
  return parsed;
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

/** Build interactive FigurineDNA showcase & remix deep link (`/?dna=<base64url>&lang=<lang>`). */
export function buildFigurineShareUrl(
  origin: string,
  dna: FigurineDNA,
  lang?: GameLangId,
  options?: { trimGrooves?: boolean },
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const encoded = encodeFigurineDnaUrl(dna, options);
  const params = new URLSearchParams();
  params.set('dna', encoded);
  if (lang && isValidGameLang(lang)) {
    params.set('lang', lang);
  }
  return `${cleanOrigin}${ROUTES.HOME}?${params.toString()}`;
}

/** Build 60s Festival Rush "Beat My Score" deep link (`/?mode=rush&beat=<int>&served=<int>&lang=<lang>`). */
export function buildRushChallengeUrl(
  origin: string,
  score: number,
  served = 0,
  lang?: GameLangId,
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('mode', 'rush');
  const safeBeat = clampPositiveInt(score, MIN_RUSH_BEAT, MAX_RUSH_BEAT);
  params.set('beat', String(safeBeat));
  if (Number.isFinite(served) && served > 0) {
    params.set('served', String(clampPositiveInt(served, 1, MAX_RUSH_SERVED)));
  }
  if (lang && isValidGameLang(lang)) {
    params.set('lang', lang);
  }
  return `${cleanOrigin}${ROUTES.HOME}?${params.toString()}`;
}

/** Build Daily Craft deep link (`/?mode=daily&lang=<lang>`). */
export function buildDailyChallengeUrl(origin: string, lang?: GameLangId): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('mode', 'daily');
  if (lang && isValidGameLang(lang)) {
    params.set('lang', lang);
  }
  return `${cleanOrigin}${ROUTES.HOME}?${params.toString()}`;
}

/**
 * Deterministically parse root (`/`) deep-link query parameters with safe degradation.
 * Precedence: `?pin=` -> `?wall=` -> `?dna=` -> `?mode=rush` -> `?mode=daily` / `?daily=1`.
 * Malformed DNA payloads or out-of-range numeric targets are ignored silently.
 */
export function parseGameDeepLink(search: string): ParsedGameDeepLink {
  const params = new URLSearchParams(search);
  const normWall = normalizeWallCode(params.get('wall') ?? '');
  const wallCode = normWall.length === 6 ? normWall : '';
  const rawPin = (params.get('pin') ?? '').replace(/\D/g, '');
  const legacyPin = rawPin.length === 6 ? rawPin : '';
  const rawLang = params.get('lang');
  const lang: GameLangId | null = isValidGameLang(rawLang) ? rawLang : null;

  // Preserve ?pin= and ?wall= precedence over game deep links.
  if (legacyPin || wallCode) {
    return { wallCode, legacyPin, lang, dna: null, mode: null, rushTarget: null };
  }

  const rawDna = params.get('dna');
  if (rawDna) {
    const decoded = decodeFigurineDnaUrl(rawDna);
    if (decoded.ok) {
      return { wallCode: '', legacyPin: '', lang, dna: decoded.dna, mode: null, rushTarget: null };
    }
    // Malformed or tampered ?dna= degrades silently to normal landing.
    return { wallCode: '', legacyPin: '', lang, dna: null, mode: null, rushTarget: null };
  }

  const rawMode = (params.get('mode') ?? '').trim().toLowerCase();
  if (rawMode === 'rush') {
    const beat = parseStrictBoundedInt(params.get('beat'), MIN_RUSH_BEAT, MAX_RUSH_BEAT);
    const served = parseStrictBoundedInt(params.get('served'), 1, MAX_RUSH_SERVED);
    return {
      wallCode: '',
      legacyPin: '',
      lang,
      dna: null,
      mode: 'rush',
      rushTarget: beat !== null ? { score: beat, served } : null,
    };
  }

  const rawDaily = (params.get('daily') ?? '').trim().toLowerCase();
  if (rawMode === 'daily' || rawDaily === '1' || rawDaily === 'true') {
    return { wallCode: '', legacyPin: '', lang, dna: null, mode: 'daily', rushTarget: null };
  }

  return { wallCode: '', legacyPin: '', lang, dna: null, mode: null, rushTarget: null };
}
