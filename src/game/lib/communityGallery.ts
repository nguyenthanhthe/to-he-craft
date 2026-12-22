/**
 * Client transport for `/api/community`:
 *  - Global per-date Daily Craft completion counter (non-blocking, once per browser per day).
 *  - Persistent featured figurine gallery (newest 100 entries, all 7 languages, zero free text).
 *
 * All network failures degrade cleanly to `null` / `{ ok: false }` so gameplay is never blocked.
 */
import {
  parseFigurineDna,
  serializeFigurineDna,
  type AtelierLangId,
  type FigurineDNA,
} from '@/atelier/engine/figurineDna';

export interface CommunityGalleryEntry {
  id: string;
  dna: FigurineDNA;
  lang: AtelierLangId;
  country: string;
  createdAt: number;
}

export interface CommunitySnapshot {
  dateKey: string;
  dailyCount: number;
  entries: CommunityGalleryEntry[];
  serverTime: number;
}

const DAILY_REPORTED_STORAGE_KEY = 'tohe-daily-reported-v1';
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const inFlightDailyKeys = new Set<string>();

function readReportedDates(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DAILY_REPORTED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === 'string' && DATE_KEY_RE.test(v));
  } catch {
    return [];
  }
}

function markDateReported(dateKey: string): void {
  if (typeof window === 'undefined' || !DATE_KEY_RE.test(dateKey)) return;
  try {
    const existing = readReportedDates();
    if (existing.includes(dateKey)) return;
    const next = [dateKey, ...existing].slice(0, 30);
    window.localStorage.setItem(DAILY_REPORTED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Strictly read-only fetch of today's global Daily Craft count + persistent featured gallery.
 * Returns `null` on offline / HTTP error so callers can gracefully hide the counter.
 */
export async function fetchCommunitySnapshot(
  dateKey: string = getTodayUtcKey(),
): Promise<CommunitySnapshot | null> {
  if (typeof fetch !== 'function') return null;
  const safeDate = DATE_KEY_RE.test(dateKey) ? dateKey : getTodayUtcKey();
  try {
    const res = await fetch(`/api/community?date=${encodeURIComponent(safeDate)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      ok?: boolean;
      dateKey?: string;
      dailyCount?: number;
      entries?: Array<{
        id?: string;
        dna?: unknown;
        lang?: string;
        country?: string;
        createdAt?: number;
      }>;
      serverTime?: number;
    };
    if (!json?.ok) return null;
    const entries: CommunityGalleryEntry[] = Array.isArray(json.entries)
      ? json.entries
          .map((item) => {
            if (!item || typeof item.id !== 'string') return null;
            const dna = parseFigurineDna(item.dna);
            return {
              id: item.id,
              dna,
              lang: dna.lang,
              country: typeof item.country === 'string' ? item.country : '',
              createdAt: typeof item.createdAt === 'number' ? item.createdAt : 0,
            };
          })
          .filter((e): e is CommunityGalleryEntry => e !== null)
      : [];

    return {
      dateKey: typeof json.dateKey === 'string' ? json.dateKey : safeDate,
      dailyCount:
        typeof json.dailyCount === 'number' && Number.isFinite(json.dailyCount)
          ? Math.max(0, Math.floor(json.dailyCount))
          : 0,
      entries,
      serverTime: typeof json.serverTime === 'number' ? json.serverTime : Date.now(),
    };
  } catch {
    return null;
  }
}

/**
 * Non-blocking global Daily Craft counter increment, deduplicated once per browser per day.
 * Never throws; returns the updated global dailyCount if the server responded, else `null`.
 */
export async function reportDailyCraftCompletion(
  dateKey: string = getTodayUtcKey(),
): Promise<number | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  const safeDate = DATE_KEY_RE.test(dateKey) ? dateKey : getTodayUtcKey();
  if (readReportedDates().includes(safeDate) || inFlightDailyKeys.has(safeDate)) {
    return null;
  }

  inFlightDailyKeys.add(safeDate);
  try {
    const res = await fetch('/api/community', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'daily_complete', dateKey: safeDate }),
      keepalive: true,
    });
    if (!res.ok) return null;
    markDateReported(safeDate);
    const json = (await res.json()) as { ok?: boolean; dailyCount?: number };
    if (json?.ok && typeof json.dailyCount === 'number' && Number.isFinite(json.dailyCount)) {
      return Math.max(0, Math.floor(json.dailyCount));
    }
    return null;
  } catch {
    return null;
  } finally {
    inFlightDailyKeys.delete(safeDate);
  }
}

/**
 * Appends a crafted figurine's strict enum-only FigurineDNA to the persistent global gallery.
 * Never throws; returns `{ ok: false }` on network/server failure.
 */
export async function submitFigurineToGallery(
  dna: FigurineDNA,
): Promise<{ ok: true; entry: CommunityGalleryEntry } | { ok: false }> {
  if (typeof fetch !== 'function') return { ok: false };
  const safeDna = parseFigurineDna(dna);
  const serialized = serializeFigurineDna(safeDna);
  const id = `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    const res = await fetch('/api/community', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'submit_figurine',
        id,
        dna: JSON.parse(serialized),
      }),
    });
    if (!res.ok) return { ok: false };
    const json = (await res.json()) as {
      ok?: boolean;
      id?: string;
      dna?: unknown;
      country?: string;
      createdAt?: number;
    };
    if (!json?.ok) return { ok: false };
    const parsedDna = parseFigurineDna(json.dna ?? safeDna);
    return {
      ok: true,
      entry: {
        id: typeof json.id === 'string' ? json.id : id,
        dna: parsedDna,
        lang: parsedDna.lang,
        country: typeof json.country === 'string' ? json.country : '',
        createdAt: typeof json.createdAt === 'number' ? json.createdAt : Date.now(),
      },
    };
  } catch {
    return { ok: false };
  }
}
