/**
 * Central static route registry for Tò He Craft & multi-language study routes.
 * Next.js `output: "export"` requires static routes with query-param handoffs.
 */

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
