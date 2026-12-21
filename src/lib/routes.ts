/**
 * Central static route registry for Tò He Craft & multi-language study routes.
 * Next.js `output: "export"` requires static routes with query-param handoffs.
 */

import { encodeKeepsakeParam, type FigurineDNA } from '@/atelier/engine/figurineDna';

export const ROUTES = {
  HOME: '/',
  STAGE: '/stage',
  STUDY: '/study',
  REVIEW: '/review',
  ACCOUNT: '/account',
  PROFILES: '/profiles',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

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

/** Build stateless `#keepsake=` URL encoding validated FigurineDNA without server writes. */
export function buildKeepsakeUrl(origin: string, dna: FigurineDNA): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const token = encodeKeepsakeParam(dna);
  return `${cleanOrigin}${ROUTES.HOME}#keepsake=${token}`;
}

/** Extract raw keepsake parameter from `#keepsake=` hash (with `?keepsake=` fallback). */
export function extractKeepsakeParam(hash: string, search: string): string | null {
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  if (cleanHash) {
    const hashParams = new URLSearchParams(cleanHash);
    const fromHash = hashParams.get('keepsake');
    if (fromHash !== null) return fromHash;
    if (cleanHash.startsWith('keepsake=')) {
      return cleanHash.slice('keepsake='.length);
    }
  }
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  if (cleanSearch) {
    const searchParams = new URLSearchParams(cleanSearch);
    const fromSearch = searchParams.get('keepsake');
    if (fromSearch !== null) return fromSearch;
  }
  return null;
}
