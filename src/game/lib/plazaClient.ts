/**
 * Client Global Plaza Transport (`/api/plaza*` Cloudflare D1 + offline localStorage fallback).
 *
 * - Persists an opaque browser client token (`tohe_plaza_client_v1`) hashed server-side via SHA-256
 *   for reaction and daily completion deduplication.
 * - Uses live Cloudflare D1 when `/api/plaza` responds 200 OK; degrades gracefully to
 *   `localStorage` when offline or running local `next dev` without Wrangler D1.
 */
import {
  createDefaultDna,
  parseFigurineDna,
  serializeFigurineDna,
  type FigurineDNA,
  type FolkBaseId,
} from '@/atelier/engine/figurineDna';
import type { GameLangId } from '@/game/data/lexicon';
import type { PlazaReactionId } from '@/game/data/plazaStrings';
import { getWeeklyChallengeForDate, type WeeklyThemeId } from '@/lib/weeklyChallenge';

export type PlazaSortMode = 'newest' | 'reactions';
export type PlazaLangFilter = 'all' | GameLangId;

export interface PlazaFigurineEntry {
  id: string;
  dna: FigurineDNA;
  lang: GameLangId;
  country: string;
  parentId: string | null;
  weeklyThemeId: WeeklyThemeId | null;
  reactions: Record<PlazaReactionId, number>;
  totalReactions: number;
  remixCount: number;
  createdAt: number;
}

export interface PlazaRushEntry {
  id: string;
  weekId: string;
  score: number;
  served: number;
  lang: GameLangId;
  country: string;
  mascotId: FolkBaseId;
  createdAt: number;
}

export interface PlazaSnapshot {
  online: boolean;
  figurines: PlazaFigurineEntry[];
  viewerReactions: Record<string, PlazaReactionId[]>;
  dailyCount: number;
  dateKey: string;
  weekId: string;
  weeklyLeaderboard: PlazaRushEntry[];
  allTimeLeaderboard: PlazaRushEntry[];
}

interface OfflinePlazaCache {
  figurines: PlazaFigurineEntry[];
  viewerReactions: Record<string, PlazaReactionId[]>;
  rushScores: PlazaRushEntry[];
  dailyDates: Record<string, number>;
}

const CLIENT_TOKEN_KEY = 'tohe_plaza_client_v1';
const OFFLINE_CACHE_KEY = 'tohe_plaza_cache_v1';

let memoryToken = '';

export function getOrCreatePlazaClientToken(): string {
  if (typeof window === 'undefined') {
    if (!memoryToken) memoryToken = 'ssr_preview_token_0001';
    return memoryToken;
  }
  try {
    const existing = window.localStorage.getItem(CLIENT_TOKEN_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,80}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(16);
    if (typeof window.crypto?.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    let hex = 'th_';
    for (let i = 0; i < bytes.length; i += 1) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    window.localStorage.setItem(CLIENT_TOKEN_KEY, hex);
    return hex;
  } catch {
    if (!memoryToken) memoryToken = `th_mem_${Date.now().toString(36)}_0001`;
    return memoryToken;
  }
}

function buildStarterOfflineCache(): OfflinePlazaCache {
  const weekly = getWeeklyChallengeForDate();
  const now = Date.now();
  const samples: PlazaFigurineEntry[] = [
    {
      id: 'seed_vi_dragon_01',
      dna: createDefaultDna({
        baseId: weekly.theme.featuredBaseId,
        p1: weekly.theme.featuredP1,
        p2: weekly.theme.featuredP2,
        mix: 100,
        faceId: 'proud',
        accId: weekly.theme.featuredAccId,
        grooves: [[54, 130, 112, 154]],
        lang: 'vi',
        tier: 'respectful',
        seed: 20261201,
      }),
      lang: 'vi',
      country: 'VN',
      parentId: null,
      weeklyThemeId: weekly.theme.id,
      reactions: { clap: 6, heart: 9, lantern: 7, sparkle: 4 },
      totalReactions: 26,
      remixCount: 2,
      createdAt: now - 3_600_000 * 2,
    },
    {
      id: 'seed_jp_lotus_02',
      dna: createDefaultDna({
        baseId: 'lotus',
        p1: 'gac',
        p2: 'rice',
        mix: 100,
        faceId: 'smile',
        accId: 'sensu',
        grooves: [[76, 174, 180, 174]],
        lang: 'jp',
        tier: 'respectful',
        seed: 20261202,
      }),
      lang: 'jp',
      country: 'JP',
      parentId: null,
      weeklyThemeId: weekly.theme.id,
      reactions: { clap: 4, heart: 8, lantern: 3, sparkle: 5 },
      totalReactions: 20,
      remixCount: 1,
      createdAt: now - 3_600_000 * 4,
    },
    {
      id: 'seed_kr_phoenix_03',
      dna: createDefaultDna({
        baseId: 'phoenix',
        p1: 'gac',
        p2: 'hoe',
        mix: 100,
        faceId: 'awe',
        accId: 'hanbok',
        grooves: [[54, 130, 112, 154], [144, 154, 200, 130]],
        lang: 'kr',
        tier: 'friendly',
        seed: 20261203,
      }),
      lang: 'kr',
      country: 'KR',
      parentId: 'seed_vi_dragon_01',
      weeklyThemeId: weekly.theme.id,
      reactions: { clap: 5, heart: 6, lantern: 4, sparkle: 3 },
      totalReactions: 18,
      remixCount: 0,
      createdAt: now - 3_600_000 * 6,
    },
    {
      id: 'seed_en_carp_04',
      dna: createDefaultDna({
        baseId: 'carp',
        p1: 'gac',
        p2: 'hoe',
        mix: 100,
        faceId: 'wink',
        accId: 'nonla',
        grooves: [],
        lang: 'en',
        tier: 'friendly',
        seed: 20261204,
      }),
      lang: 'en',
      country: 'GB',
      parentId: null,
      weeklyThemeId: null,
      reactions: { clap: 3, heart: 5, lantern: 2, sparkle: 2 },
      totalReactions: 12,
      remixCount: 0,
      createdAt: now - 3_600_000 * 8,
    },
    {
      id: 'seed_fr_cat_05',
      dna: createDefaultDna({
        baseId: 'cat',
        p1: 'gac',
        p2: 'cham',
        mix: 100,
        faceId: 'smile',
        accId: 'beret',
        grooves: [[68, 96, 98, 120]],
        lang: 'fr',
        tier: 'friendly',
        seed: 20261205,
      }),
      lang: 'fr',
      country: 'FR',
      parentId: null,
      weeklyThemeId: null,
      reactions: { clap: 2, heart: 4, lantern: 1, sparkle: 3 },
      totalReactions: 10,
      remixCount: 0,
      createdAt: now - 3_600_000 * 10,
    },
    {
      id: 'seed_cn_monkey_06',
      dna: createDefaultDna({
        baseId: 'monkey',
        p1: 'gac',
        p2: 'hoe',
        mix: 100,
        faceId: 'proud',
        accId: 'lantern',
        grooves: [[54, 130, 112, 154]],
        lang: 'cn',
        tier: 'friendly',
        seed: 20261206,
      }),
      lang: 'cn',
      country: 'CN',
      parentId: null,
      weeklyThemeId: weekly.theme.id,
      reactions: { clap: 4, heart: 3, lantern: 6, sparkle: 2 },
      totalReactions: 15,
      remixCount: 0,
      createdAt: now - 3_600_000 * 12,
    },
    {
      id: 'seed_ru_rabbit_07',
      dna: createDefaultDna({
        baseId: 'rabbit',
        p1: 'hoe',
        p2: 'rice',
        mix: 100,
        faceId: 'smile',
        accId: 'ushanka',
        grooves: [],
        lang: 'ru',
        tier: 'respectful',
        seed: 20261207,
      }),
      lang: 'ru',
      country: 'RU',
      parentId: null,
      weeklyThemeId: null,
      reactions: { clap: 2, heart: 3, lantern: 2, sparkle: 1 },
      totalReactions: 8,
      remixCount: 0,
      createdAt: now - 3_600_000 * 14,
    },
  ];

  const todayKey = new Date().toISOString().slice(0, 10);
  const rushScores: PlazaRushEntry[] = [
    { id: 'rsh_seed_1', weekId: weekly.weekId, score: 940, served: 8, lang: 'vi', country: 'VN', mascotId: 'dragon', createdAt: now - 7_200_000 },
    { id: 'rsh_seed_2', weekId: weekly.weekId, score: 820, served: 7, lang: 'jp', country: 'JP', mascotId: 'phoenix', createdAt: now - 9_600_000 },
    { id: 'rsh_seed_3', weekId: weekly.weekId, score: 710, served: 6, lang: 'en', country: 'US', mascotId: 'carp', createdAt: now - 12_000_000 },
    { id: 'rsh_seed_4', weekId: weekly.weekId, score: 630, served: 5, lang: 'kr', country: 'KR', mascotId: 'cat', createdAt: now - 15_000_000 },
  ];

  return {
    figurines: samples,
    viewerReactions: {},
    rushScores,
    dailyDates: { [todayKey]: 14 },
  };
}

function readOfflineCache(): OfflinePlazaCache {
  if (typeof window === 'undefined') return buildStarterOfflineCache();
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) {
      const seeded = buildStarterOfflineCache();
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<OfflinePlazaCache>;
    const starter = buildStarterOfflineCache();
    return {
      figurines: Array.isArray(parsed.figurines) ? parsed.figurines : starter.figurines,
      viewerReactions:
        parsed.viewerReactions && typeof parsed.viewerReactions === 'object'
          ? parsed.viewerReactions
          : {},
      rushScores: Array.isArray(parsed.rushScores) ? parsed.rushScores : starter.rushScores,
      dailyDates:
        parsed.dailyDates && typeof parsed.dailyDates === 'object'
          ? parsed.dailyDates
          : starter.dailyDates,
    };
  } catch {
    return buildStarterOfflineCache();
  }
}

function writeOfflineCache(cache: OfflinePlazaCache): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore private-browsing quota errors
  }
}

/** Pure filter & sort helper used by offline fallback and unit tests. */
export function filterAndSortPlazaEntries(
  entries: readonly PlazaFigurineEntry[],
  opts: {
    lang: PlazaLangFilter;
    themeId: 'all' | WeeklyThemeId;
    sort: PlazaSortMode;
  },
): PlazaFigurineEntry[] {
  const filtered = entries.filter((item) => {
    if (opts.lang !== 'all' && item.lang !== opts.lang) return false;
    if (opts.themeId !== 'all' && item.weeklyThemeId !== opts.themeId) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (opts.sort === 'reactions' && b.totalReactions !== a.totalReactions) {
      return b.totalReactions - a.totalReactions;
    }
    return b.createdAt - a.createdAt;
  });
}

export async function fetchGlobalPlaza(opts: {
  lang: PlazaLangFilter;
  themeId: 'all' | WeeklyThemeId;
  sort: PlazaSortMode;
  weekId?: string;
  dateKey?: string;
}): Promise<PlazaSnapshot> {
  const weekly = getWeeklyChallengeForDate();
  const weekId = opts.weekId || weekly.weekId;
  const dateKey = opts.dateKey || new Date().toISOString().slice(0, 10);
  const clientToken = getOrCreatePlazaClientToken();

  if (typeof fetch !== 'undefined') {
    try {
      const qs = new URLSearchParams({
        lang: opts.lang,
        theme: opts.themeId,
        sort: opts.sort,
        weekId,
        dateKey,
        clientToken,
      });
      const res = await fetch(`/api/plaza?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          figurines?: PlazaFigurineEntry[];
          viewerReactions?: Record<string, PlazaReactionId[]>;
          dailyCount?: number;
          weeklyLeaderboard?: PlazaRushEntry[];
          allTimeLeaderboard?: PlazaRushEntry[];
        };
        if (data?.ok) {
          return {
            online: true,
            figurines: Array.isArray(data.figurines)
              ? data.figurines.map((f) => ({ ...f, dna: parseFigurineDna(f.dna) }))
              : [],
            viewerReactions: data.viewerReactions ?? {},
            dailyCount: Number(data.dailyCount) || 0,
            dateKey,
            weekId,
            weeklyLeaderboard: Array.isArray(data.weeklyLeaderboard) ? data.weeklyLeaderboard : [],
            allTimeLeaderboard: Array.isArray(data.allTimeLeaderboard)
              ? data.allTimeLeaderboard
              : [],
          };
        }
      }
    } catch {
      // Offline fallback below
    }
  }

  const cache = readOfflineCache();
  const filteredFigurines = filterAndSortPlazaEntries(cache.figurines, opts);
  const filteredRush = cache.rushScores.filter(
    (r) => opts.lang === 'all' || r.lang === opts.lang,
  );
  const weeklyLeaderboard = filteredRush
    .filter((r) => r.weekId === weekId)
    .sort((a, b) => b.score - a.score || a.createdAt - b.createdAt)
    .slice(0, 20);
  const allTimeLeaderboard = [...filteredRush]
    .sort((a, b) => b.score - a.score || a.createdAt - b.createdAt)
    .slice(0, 20);

  return {
    online: false,
    figurines: filteredFigurines,
    viewerReactions: cache.viewerReactions,
    dailyCount: cache.dailyDates[dateKey] ?? 0,
    dateKey,
    weekId,
    weeklyLeaderboard,
    allTimeLeaderboard,
  };
}

export async function publishToGlobalPlaza(input: {
  dna: FigurineDNA;
  parentId?: string | null;
  weeklyThemeId?: WeeklyThemeId | null;
}): Promise<{ ok: boolean; online: boolean; entry: PlazaFigurineEntry }> {
  const safeDna = parseFigurineDna(input.dna);
  const id = `plz_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const localEntry: PlazaFigurineEntry = {
    id,
    dna: safeDna,
    lang: safeDna.lang,
    country: 'XX',
    parentId: input.parentId ?? null,
    weeklyThemeId: input.weeklyThemeId ?? null,
    reactions: { clap: 0, heart: 0, lantern: 0, sparkle: 0 },
    totalReactions: 0,
    remixCount: 0,
    createdAt: Date.now(),
  };

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/plaza', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          dna: JSON.parse(serializeFigurineDna(safeDna)),
          ...(input.parentId ? { parentId: input.parentId } : {}),
          ...(input.weeklyThemeId ? { weeklyThemeId: input.weeklyThemeId } : {}),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; entry?: PlazaFigurineEntry };
        if (data?.ok && data.entry) {
          return { ok: true, online: true, entry: data.entry };
        }
      }
    } catch {
      // Fall through to offline cache
    }
  }

  const cache = readOfflineCache();
  cache.figurines = [localEntry, ...cache.figurines].slice(0, 60);
  if (input.parentId) {
    cache.figurines = cache.figurines.map((item) =>
      item.id === input.parentId ? { ...item, remixCount: item.remixCount + 1 } : item,
    );
  }
  writeOfflineCache(cache);
  return { ok: true, online: false, entry: localEntry };
}

export async function reactToPlazaFigurine(
  figurineId: string,
  reaction: PlazaReactionId,
): Promise<{
  ok: boolean;
  online: boolean;
  alreadyReacted: boolean;
  reactions?: Record<PlazaReactionId, number>;
  totalReactions?: number;
}> {
  const clientToken = getOrCreatePlazaClientToken();

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/plaza/react', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ figurineId, reaction, clientToken }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          alreadyReacted?: boolean;
          reactions?: Record<PlazaReactionId, number>;
          totalReactions?: number;
        };
        if (data?.ok) {
          return {
            ok: true,
            online: true,
            alreadyReacted: Boolean(data.alreadyReacted),
            reactions: data.reactions,
            totalReactions: data.totalReactions,
          };
        }
      }
    } catch {
      // Fall through to offline cache
    }
  }

  const cache = readOfflineCache();
  const existingForFig = cache.viewerReactions[figurineId] ?? [];
  const alreadyReacted = existingForFig.includes(reaction);
  let updatedReactions: Record<PlazaReactionId, number> | undefined;
  let updatedTotal: number | undefined;

  if (!alreadyReacted) {
    cache.viewerReactions[figurineId] = [...existingForFig, reaction];
    cache.figurines = cache.figurines.map((item) => {
      if (item.id !== figurineId) return item;
      const nextReactions = {
        ...item.reactions,
        [reaction]: (item.reactions[reaction] ?? 0) + 1,
      };
      updatedReactions = nextReactions;
      updatedTotal = item.totalReactions + 1;
      return { ...item, reactions: nextReactions, totalReactions: updatedTotal };
    });
    writeOfflineCache(cache);
  }

  return {
    ok: true,
    online: false,
    alreadyReacted,
    reactions: updatedReactions,
    totalReactions: updatedTotal,
  };
}

export async function submitRushLeaderboardScore(input: {
  score: number;
  served: number;
  lang: GameLangId;
  mascotId: FolkBaseId;
}): Promise<{ ok: boolean; online: boolean }> {
  const safeScore = Math.max(0, Math.round(input.score));
  if (safeScore < 1) return { ok: false, online: false };
  const safeServed = Math.max(0, Math.min(200, Math.round(input.served)));
  const weekId = getWeeklyChallengeForDate().weekId;
  const clientToken = getOrCreatePlazaClientToken();

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/plaza/rush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score: safeScore,
          served: safeServed,
          lang: input.lang,
          mascotId: input.mascotId,
          weekId,
          clientToken,
        }),
      });
      if (res.ok) return { ok: true, online: true };
    } catch {
      // Fall through to offline cache
    }
  }

  const cache = readOfflineCache();
  cache.rushScores = [
    ...cache.rushScores,
    {
      id: `rsh_loc_${Date.now().toString(36)}`,
      weekId,
      score: safeScore,
      served: safeServed,
      lang: input.lang,
      country: 'XX',
      mascotId: input.mascotId,
      createdAt: Date.now(),
    },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);
  writeOfflineCache(cache);
  return { ok: true, online: false };
}

export async function recordGlobalDailyCompletion(
  dateKey: string,
  lang: GameLangId,
): Promise<{ ok: boolean; online: boolean; globalCount?: number }> {
  const clientToken = getOrCreatePlazaClientToken();

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/plaza/daily', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dateKey, lang, clientToken }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; globalCount?: number };
        if (data?.ok) {
          return { ok: true, online: true, globalCount: data.globalCount };
        }
      }
    } catch {
      // Fall through to offline cache
    }
  }

  const cache = readOfflineCache();
  const nextCount = (cache.dailyDates[dateKey] ?? 0) + 1;
  cache.dailyDates[dateKey] = nextCount;
  writeOfflineCache(cache);
  return { ok: true, online: false, globalCount: nextCount };
}
