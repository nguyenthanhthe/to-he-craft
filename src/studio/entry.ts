import { buildStudyPinUrl, extractKeepsakeParam, normalizeWallCode } from '@/lib/routes';

export type StudioEntryTarget =
  | { kind: 'pin'; href: string }
  | { kind: 'wall'; wallCode: string }
  | { kind: 'keepsake' }
  | { kind: 'studio' };

/**
 * Decide what `/` renders for an incoming query string / hash.
 * - `?pin=NNNNNN` keeps the classroom handoff to `/study?pin=`.
 * - `?wall=CODE` keeps the live Stage Express join (legacy runtime, lazy loaded).
 * - `#keepsake=...` or `?keepsake=...` opens the stateless keepsake viewer (lazy loaded).
 * - Everything else is Tò He Studio.
 */
export function resolveStudioEntry(search: string, origin: string, hash = ''): StudioEntryTarget {
  const params = new URLSearchParams(search);
  const pin = (params.get('pin') ?? '').replace(/\D/g, '');
  if (pin.length === 6) {
    return { kind: 'pin', href: buildStudyPinUrl(origin, pin) };
  }
  const wallCode = normalizeWallCode(params.get('wall') ?? '');
  if (wallCode.length === 6) {
    return { kind: 'wall', wallCode };
  }
  if (extractKeepsakeParam(hash, search) !== null) {
    return { kind: 'keepsake' };
  }
  return { kind: 'studio' };
}
