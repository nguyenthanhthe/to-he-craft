import { buildStudyPinUrl, normalizeWallCode } from '@/lib/routes';

export type StudioEntryTarget =
  | { kind: 'pin'; href: string }
  | { kind: 'wall'; wallCode: string }
  | { kind: 'studio' };

/**
 * Decide what `/` renders for an incoming query string.
 * - `?pin=NNNNNN` keeps the classroom handoff to `/study?pin=`.
 * - `?wall=CODE` keeps the live Stage Express join (legacy runtime, lazy loaded).
 * - Everything else is Tò He Studio.
 */
export function resolveStudioEntry(search: string, origin: string): StudioEntryTarget {
  const params = new URLSearchParams(search);
  const pin = (params.get('pin') ?? '').replace(/\D/g, '');
  if (pin.length === 6) {
    return { kind: 'pin', href: buildStudyPinUrl(origin, pin) };
  }
  const wallCode = normalizeWallCode(params.get('wall') ?? '');
  if (wallCode.length === 6) {
    return { kind: 'wall', wallCode };
  }
  return { kind: 'studio' };
}
