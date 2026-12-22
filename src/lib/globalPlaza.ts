/**
 * Client transport for Global Plaza Gallery (`/api/plaza`), Daily Craft Counter (`/api/daily`),
 * and 60s Rush Leaderboards (`/api/rush`) with instant `localStorage` fallback.
 *
 * Offline / failed network requests NEVER throw or block gameplay.
 */
import {
  parseFigurineDna,
  serializeFigurineDna,
  type FigurineDNA,
} from '@/atelier/engine/figurineDna';
import type { GameLangId } from '@/game/data/lexicon';

const DEVICE_ID_KEY = 'tohe-plaza-device-v1';
const PLAZA_CACHE_KEY = 'tohe-plaza-gallery-cache-v1';
const DAILY_CACHE_KEY = 'tohe-plaza-daily-cache-v1';
const DAILY_SYNCED_KEY = 'tohe-plaza-daily-synced-v1';
const RUSH_CACHE_KEY = 'tohe-plaza-rush-cache-v1';

let memDeviceId: string | null = null;

export interface GlobalPlazaEntry {
  id: string;
  dna: FigurineDNA;
  lang: GameLangId;
  country: string | null;
  createdAt: number;
}

export interface GlobalPlazaResponse {
  ok: boolean;
  offline?: boolean;
  entries: GlobalPlazaEntry[];
  totalCount: number;
  langCounts: Record<GameLangId, number>;
  serverTime: number;
}

export interface DailyCounterResponse {
  ok: boolean;
  offline?: boolean;
  dateKey: string;
  todayCount: number;
  totalCount: number;
  byLang: Record<GameLangId, number>;
  byCountry: Array<{ country: string; count: number }>;
  serverTime: number;
}

export interface RushLeaderboardEntry {
  id: string;
  score: number;
  ordersServed: number;
  lang: GameLangId;
  country: string | null;
  dateKey: string;
  createdAt: number;
}

export interface RushLeaderboardResponse {
  ok: boolean;
  offline?: boolean;
  dateKey: string;
  daily: RushLeaderboardEntry[];
  allTime: RushLeaderboardEntry[];
  serverTime: number;
}

function emptyLangCounts(): Record<GameLangId, number> {
  return { en: 0, kr: 0, jp: 0, fr: 0, cn: 0, ru: 0, vi: 0 };
}

function canUseNetwork(): boolean {
  return typeof window !== 'undefined' && typeof fetch === 'function';
}

function safeReadJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private browsing — ignore cleanly
  }
}

/** Anonymous random per-browser token (hashed server-side via SHA-256 for daily deduplication). */
export function getOrCreatePlazaDeviceId(): string {
  if (memDeviceId) return memDeviceId;
  if (typeof window !== 'undefined') {
    try {
      const existing = window.localStorage.getItem(DEVICE_ID_KEY);
      if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
        memDeviceId = existing;
        return existing;
      }
    } catch {
      // Fall through to ephemeral ID
    }
  }
  const randA = Math.random().toString(36).slice(2, 10);
  const randB = Math.random().toString(36).slice(2, 10);
  const generated = `dev_${Date.now().toString(36)}_${randA}${randB}`.slice(0, 36);
  memDeviceId = generated;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEVICE_ID_KEY, generated);
    } catch {
      // Ignore storage failures
    }
  }
  return generated;
}

/** Convert an ISO 3166-1 alpha-2 country code (e.g. "VN", "JP") to its regional indicator flag. */
export function countryCodeToFlag(code: string | null | undefined): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '';
  const base = 0x1f1e6;
  const first = code.charCodeAt(0) - 65 + base;
  const second = code.charCodeAt(1) - 65 + base;
  return String.fromCodePoint(first, second);
}

export async function fetchGlobalPlaza(
  lang: GameLangId | 'all' = 'all',
  limit = 36,
): Promise<GlobalPlazaResponse> {
  const cached = safeReadJson<GlobalPlazaResponse>(PLAZA_CACHE_KEY);
  if (!canUseNetwork()) {
    return (
      cached ?? {
        ok: false,
        offline: true,
        entries: [],
        totalCount: 0,
        langCounts: emptyLangCounts(),
        serverTime: Date.now(),
      }
    );
  }

  try {
    const params = new URLSearchParams({ lang, limit: String(limit) });
    const res = await fetch(`/api/plaza?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      ok?: boolean;
      entries?: Array<Record<string, unknown>>;
      totalCount?: number;
      langCounts?: Partial<Record<GameLangId, number>>;
      serverTime?: number;
    };
    const entries: GlobalPlazaEntry[] = Array.isArray(data.entries)
      ? data.entries.map((row) => {
          const parsedDna = parseFigurineDna(row.dna);
          return {
            id: typeof row.id === 'string' ? row.id : `gp_${Math.random().toString(36).slice(2, 8)}`,
            dna: parsedDna,
            lang: (typeof row.lang === 'string' ? row.lang : parsedDna.lang) as GameLangId,
            country: typeof row.country === 'string' && /^[A-Z]{2}$/.test(row.country) ? row.country : null,
            createdAt: typeof row.createdAt === 'number' ? row.createdAt : Date.now(),
          };
        })
      : [];
    const result: GlobalPlazaResponse = {
      ok: Boolean(data.ok),
      offline: false,
      entries,
      totalCount: typeof data.totalCount === 'number' ? data.totalCount : entries.length,
      langCounts: { ...emptyLangCounts(), ...(data.langCounts ?? {}) },
      serverTime: typeof data.serverTime === 'number' ? data.serverTime : Date.now(),
    };
    if (lang === 'all') {
      safeWriteJson(PLAZA_CACHE_KEY, result);
    }
    return result;
  } catch {
    if (cached) {
      const filtered =
        lang === 'all' ? cached.entries : cached.entries.filter((e) => e.lang === lang);
      return { ...cached, entries: filtered, offline: true };
    }
    return {
      ok: false,
      offline: true,
      entries: [],
      totalCount: 0,
      langCounts: emptyLangCounts(),
      serverTime: Date.now(),
    };
  }
}

export async function submitToGlobalPlaza(
  dna: FigurineDNA,
): Promise<{ ok: boolean; id?: string; country?: string | null; offline?: boolean }> {
  const cleanJson = serializeFigurineDna(dna);
  const cleanDna = parseFigurineDna(cleanJson);
  const id = `gp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  if (!canUseNetwork()) {
    return { ok: false, offline: true };
  }

  try {
    const res = await fetch('/api/plaza', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, dna: cleanDna }),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      ok?: boolean;
      id?: string;
      country?: string | null;
      createdAt?: number;
    };
    if (data.ok) {
      const cached = safeReadJson<GlobalPlazaResponse>(PLAZA_CACHE_KEY);
      if (cached) {
        const entry: GlobalPlazaEntry = {
          id: data.id ?? id,
          dna: cleanDna,
          lang: cleanDna.lang,
          country: data.country ?? null,
          createdAt: data.createdAt ?? Date.now(),
        };
        const nextCounts = { ...cached.langCounts };
        nextCounts[cleanDna.lang] = (nextCounts[cleanDna.lang] ?? 0) + 1;
        safeWriteJson(PLAZA_CACHE_KEY, {
          ...cached,
          entries: [entry, ...cached.entries].slice(0, 36),
          totalCount: cached.totalCount + 1,
          langCounts: nextCounts,
        });
      }
      return { ok: true, id: data.id ?? id, country: data.country ?? null };
    }
    return { ok: false };
  } catch {
    return { ok: false, offline: true };
  }
}

export async function fetchDailyCounter(dateKey?: string): Promise<DailyCounterResponse> {
  const targetDate = dateKey || new Date().toISOString().slice(0, 10);
  const cached = safeReadJson<DailyCounterResponse>(DAILY_CACHE_KEY);

  if (!canUseNetwork()) {
    return (
      cached ?? {
        ok: false,
        offline: true,
        dateKey: targetDate,
        todayCount: 0,
        totalCount: 0,
        byLang: emptyLangCounts(),
        byCountry: [],
        serverTime: Date.now(),
      }
    );
  }

  try {
    const res = await fetch(`/api/daily?date=${encodeURIComponent(targetDate)}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<DailyCounterResponse>;
    const result: DailyCounterResponse = {
      ok: Boolean(data.ok),
      offline: false,
      dateKey: typeof data.dateKey === 'string' ? data.dateKey : targetDate,
      todayCount: typeof data.todayCount === 'number' ? data.todayCount : 0,
      totalCount: typeof data.totalCount === 'number' ? data.totalCount : 0,
      byLang: { ...emptyLangCounts(), ...(data.byLang ?? {}) },
      byCountry: Array.isArray(data.byCountry) ? data.byCountry : [],
      serverTime: typeof data.serverTime === 'number' ? data.serverTime : Date.now(),
    };
    safeWriteJson(DAILY_CACHE_KEY, result);
    return result;
  } catch {
    if (cached && cached.dateKey === targetDate) {
      return { ...cached, offline: true };
    }
    return {
      ok: false,
      offline: true,
      dateKey: targetDate,
      todayCount: 0,
      totalCount: 0,
      byLang: emptyLangCounts(),
      byCountry: [],
      serverTime: Date.now(),
    };
  }
}

export async function submitDailyCompletion(params: {
  dateKey: string;
  lang: GameLangId;
  mode?: 'craft' | 'nuance';
}): Promise<DailyCounterResponse | null> {
  if (!canUseNetwork()) return null;
  const mode = params.mode ?? 'craft';
  const syncTag = `${params.dateKey}:${mode}`;
  const synced = safeReadJson<string[]>(DAILY_SYNCED_KEY) ?? [];
  if (synced.includes(syncTag)) {
    return null;
  }

  try {
    const res = await fetch('/api/daily', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dateKey: params.dateKey,
        deviceId: getOrCreatePlazaDeviceId(),
        lang: params.lang,
        mode,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<DailyCounterResponse>;
    if (data.ok) {
      safeWriteJson(DAILY_SYNCED_KEY, [syncTag, ...synced].slice(0, 60));
      const summary: DailyCounterResponse = {
        ok: true,
        offline: false,
        dateKey: typeof data.dateKey === 'string' ? data.dateKey : params.dateKey,
        todayCount: typeof data.todayCount === 'number' ? data.todayCount : 1,
        totalCount: typeof data.totalCount === 'number' ? data.totalCount : 1,
        byLang: { ...emptyLangCounts(), ...(data.byLang ?? {}) },
        byCountry: Array.isArray(data.byCountry) ? data.byCountry : [],
        serverTime: typeof data.serverTime === 'number' ? data.serverTime : Date.now(),
      };
      safeWriteJson(DAILY_CACHE_KEY, summary);
      return summary;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchRushLeaderboard(params?: {
  dateKey?: string;
  lang?: GameLangId | 'all';
  limit?: number;
}): Promise<RushLeaderboardResponse> {
  const targetDate = params?.dateKey || new Date().toISOString().slice(0, 10);
  const lang = params?.lang ?? 'all';
  const limit = params?.limit ?? 20;
  const cached = safeReadJson<RushLeaderboardResponse>(RUSH_CACHE_KEY);

  if (!canUseNetwork()) {
    return (
      cached ?? {
        ok: false,
        offline: true,
        dateKey: targetDate,
        daily: [],
        allTime: [],
        serverTime: Date.now(),
      }
    );
  }

  try {
    const query = new URLSearchParams({
      date: targetDate,
      lang,
      limit: String(limit),
    });
    const res = await fetch(`/api/rush?${query.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<RushLeaderboardResponse>;
    const result: RushLeaderboardResponse = {
      ok: Boolean(data.ok),
      offline: false,
      dateKey: typeof data.dateKey === 'string' ? data.dateKey : targetDate,
      daily: Array.isArray(data.daily) ? data.daily : [],
      allTime: Array.isArray(data.allTime) ? data.allTime : [],
      serverTime: typeof data.serverTime === 'number' ? data.serverTime : Date.now(),
    };
    if (lang === 'all') {
      safeWriteJson(RUSH_CACHE_KEY, result);
    }
    return result;
  } catch {
    if (cached) {
      const filterLang = (rows: RushLeaderboardEntry[]) =>
        lang === 'all' ? rows : rows.filter((r) => r.lang === lang);
      return {
        ...cached,
        daily: filterLang(cached.daily),
        allTime: filterLang(cached.allTime),
        offline: true,
      };
    }
    return {
      ok: false,
      offline: true,
      dateKey: targetDate,
      daily: [],
      allTime: [],
      serverTime: Date.now(),
    };
  }
}

export async function submitRushScore(params: {
  score: number;
  ordersServed?: number;
  lang: GameLangId;
  dateKey?: string;
}): Promise<{ ok: boolean; id?: string; offline?: boolean }> {
  const safeScore = Math.round(params.score);
  if (!Number.isFinite(safeScore) || safeScore <= 0) {
    return { ok: false };
  }
  if (!canUseNetwork()) {
    return { ok: false, offline: true };
  }

  const id = `rs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const dateKey = params.dateKey || new Date().toISOString().slice(0, 10);

  try {
    const res = await fetch('/api/rush', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        score: safeScore,
        ordersServed:
          typeof params.ordersServed === 'number' && Number.isFinite(params.ordersServed)
            ? Math.max(0, Math.round(params.ordersServed))
            : 0,
        lang: params.lang,
        dateKey,
      }),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { ok?: boolean; id?: string };
    return { ok: Boolean(data.ok), id: data.id ?? id };
  } catch {
    return { ok: false, offline: true };
  }
}
