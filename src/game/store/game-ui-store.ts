'use client';

/**
 * Unified Game UI & Progression Zustand Store (`tohe-game-v4`) for Tò He Craft.
 *
 * Single-source-of-truth language model:
 *  - `lang: GameLangId` (default `'en'`) drives 100% of UI, guest dialogue,
 *    browser title, and voice audio — eliminating legacy locale mismatch leaks.
 *  - `glossLang: 'off' | 'vi' | 'en'` defaults to `'off'` so non-VI sessions
 *    show ZERO Vietnamese unless the player explicitly enables gloss subtitles.
 *  - Persists under `'tohe-game-v4'` with a safe one-time migration (`migrateLegacyV3`)
 *    from `'tohe-game-v3'` for saved figurines, Rush records, daily stamps, phrasebook
 *    discoveries, and glaze toggle.
 */
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import {
  FOLK_BASE_IDS,
  parseFigurineDna,
  type FigurineDNA,
  type FolkBaseId,
} from '@/atelier/engine/figurineDna';
import { GAME_LANG_ORDER, type GameLangId } from '@/game/data/lexicon';
import {
  STARTER_MASCOTS,
  getUnlockedMascotsForProgress,
  type FestivalTimeOfDay,
} from '@/game/engine/craftLoopEngine';

export type GlossLang = 'off' | 'vi' | 'en';
export type AtmosphereOverride = 'auto' | FestivalTimeOfDay;
export type StorageStatus = 'persisted' | 'memory-fallback' | 'quota-exceeded';

export const STORE_STORAGE_KEY = 'tohe-game-v4';
export const LEGACY_V3_STORAGE_KEY = 'tohe-game-v3';
export const MAX_COLLECTION_ITEMS = 30;

export interface CollectedToHe {
  id: string;
  dna: FigurineDNA;
  lang: GameLangId;
  orderId: string;
  stars: 1 | 2 | 3;
  createdAt: number;
  /** Preserved per-figurine guest greeting so re-opening postcards keeps exact dialogue. */
  nativeLine?: string;
  phonetic?: string;
  glossVi?: string;
  glossEn?: string;
  culturalTitleVi?: string;
  culturalTitleEn?: string;
  voiceBadge?: boolean;
  /** Optional pin flag protecting favorite figurines from 30-item FIFO eviction. */
  pinned?: boolean;
}

export interface CraftRewardPayload {
  coinsEarned: number;
  nextStreak: number;
  orderId: string;
  newlyUnlockedMascots?: readonly FolkBaseId[];
  glazeUnlocked?: boolean;
}

export interface PersistedToHeGameState {
  lang: GameLangId;
  glossLang: GlossLang;
  atmosphereOverride: AtmosphereOverride;
  coachSeen: boolean;
  coins: number;
  streak: number;
  bestStreak: number;
  completedOrderIds: string[];
  unlockedMascots: FolkBaseId[];
  unlockedGlaze: boolean;
  glazeEnabled: boolean;
  collection: CollectedToHe[];
  completedKeys: string[];
  bestRushScore: number;
  dailyCompletedDates: string[];
  discoveredWordKeys: string[];
}

export interface ToHeGameStore extends PersistedToHeGameState {
  hasHydrated: boolean;
  storageStatus: StorageStatus;
  shelfEvictionNotice: boolean;
  setLang: (lang: GameLangId) => void;
  setGlossLang: (glossLang: GlossLang) => void;
  cycleGlossLang: () => void;
  setAtmosphereOverride: (override: AtmosphereOverride) => void;
  applyCraftReward: (reward: CraftRewardPayload) => void;
  markCoachSeen: () => void;
  setHasHydrated: (v: boolean) => void;
  setStorageStatus: (status: StorageStatus) => void;
  dismissShelfEvictionNotice: () => void;
  recordRushScore: (score: number) => void;
  markDailyCompleted: (dateKey: string) => void;
  markWordDiscovered: (lang: GameLangId, audioKey: string) => void;
  toggleGlaze: () => void;
  addCollectionItem: (item: Omit<CollectedToHe, 'id' | 'createdAt'>) => void;
  removeCollectionItem: (id: string) => void;
  togglePinCollectionItem: (id: string) => void;
}

const VALID_GLOSS_LANGS: readonly GlossLang[] = ['off', 'vi', 'en'];
const VALID_ATMOSPHERES: readonly AtmosphereOverride[] = [
  'auto',
  'morning',
  'golden',
  'lantern',
];

function isValidLang(v: unknown): v is GameLangId {
  return typeof v === 'string' && (GAME_LANG_ORDER as readonly string[]).includes(v);
}

function isValidGlossLang(v: unknown): v is GlossLang {
  return typeof v === 'string' && (VALID_GLOSS_LANGS as readonly string[]).includes(v);
}

function isValidAtmosphere(v: unknown): v is AtmosphereOverride {
  return typeof v === 'string' && (VALID_ATMOSPHERES as readonly string[]).includes(v);
}

function clampNonNegInt(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallback;
}

function sanitizeStringArray(raw: unknown, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

function sanitizeMascots(raw: unknown): FolkBaseId[] {
  const list = Array.isArray(raw)
    ? raw.filter(
        (v): v is FolkBaseId =>
          typeof v === 'string' && (FOLK_BASE_IDS as readonly string[]).includes(v),
      )
    : [];
  const merged = new Set<FolkBaseId>([...STARTER_MASCOTS, ...list]);
  return FOLK_BASE_IDS.filter((id) => merged.has(id));
}

function sanitizeCollection(raw: unknown): CollectedToHe[] {
  if (!Array.isArray(raw)) return [];
  const out: CollectedToHe[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const lang: GameLangId = isValidLang(obj.lang) ? obj.lang : 'en';
    const rawStars = clampNonNegInt(obj.stars, 3);
    const stars: 1 | 2 | 3 = rawStars >= 3 ? 3 : rawStars === 2 ? 2 : 1;
    const id =
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id
        : `tohe-migrated-${out.length}`;
    const orderId =
      typeof obj.orderId === 'string' && obj.orderId.trim().length > 0
        ? obj.orderId
        : 'ord-carp-sunset';
    const createdAt = clampNonNegInt(obj.createdAt, Date.now());
    out.push({
      id,
      dna: parseFigurineDna(obj.dna),
      lang,
      orderId,
      stars,
      createdAt,
      nativeLine: typeof obj.nativeLine === 'string' ? obj.nativeLine : undefined,
      phonetic: typeof obj.phonetic === 'string' ? obj.phonetic : undefined,
      glossVi: typeof obj.glossVi === 'string' ? obj.glossVi : undefined,
      glossEn: typeof obj.glossEn === 'string' ? obj.glossEn : undefined,
      culturalTitleVi:
        typeof obj.culturalTitleVi === 'string' ? obj.culturalTitleVi : undefined,
      culturalTitleEn:
        typeof obj.culturalTitleEn === 'string' ? obj.culturalTitleEn : undefined,
      voiceBadge: typeof obj.voiceBadge === 'boolean' ? obj.voiceBadge : undefined,
      pinned: typeof obj.pinned === 'boolean' ? obj.pinned : undefined,
    });
    if (out.length >= MAX_COLLECTION_ITEMS) break;
  }
  return out;
}

/**
 * Cap collection at `cap` items while preserving `pinned` keepsakes over older unpinned entries.
 */
export function applyCollectionCap(
  items: CollectedToHe[],
  cap = MAX_COLLECTION_ITEMS,
): { next: CollectedToHe[]; evicted: boolean } {
  if (items.length <= cap) {
    return { next: items, evicted: false };
  }
  const next = [...items];
  for (let i = next.length - 1; i >= 0 && next.length > cap; i -= 1) {
    if (!next[i].pinned) {
      next.splice(i, 1);
    }
  }
  if (next.length > cap) {
    next.length = cap;
  }
  return { next, evicted: true };
}

/** Serialize shelf keepsakes into a clean JSON backup for Private Mode / quota-exceeded fallback. */
export function serializeCollectionBackup(collection: readonly CollectedToHe[]): string {
  return JSON.stringify(
    {
      format: 'tohe-keepsake-backup-v1',
      exportedAt: new Date().toISOString(),
      count: collection.length,
      collection,
    },
    null,
    2,
  );
}

const DEFAULT_PERSISTED_STATE: PersistedToHeGameState = {
  lang: 'en',
  glossLang: 'off',
  atmosphereOverride: 'auto',
  coachSeen: false,
  coins: 0,
  streak: 0,
  bestStreak: 0,
  completedOrderIds: [],
  unlockedMascots: [...STARTER_MASCOTS],
  unlockedGlaze: false,
  glazeEnabled: false,
  collection: [],
  completedKeys: [],
  bestRushScore: 0,
  dailyCompletedDates: [],
  discoveredWordKeys: [],
};

const memFallback = new Map<string, string>();
let currentStorageStatus: StorageStatus = 'persisted';
const storageStatusListeners = new Set<(status: StorageStatus) => void>();

function classifyStorageError(err: unknown): StorageStatus {
  if (err && typeof err === 'object') {
    const e = err as { name?: unknown; code?: unknown };
    if (
      e.name === 'QuotaExceededError' ||
      e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      e.code === 22 ||
      e.code === 1014
    ) {
      return 'quota-exceeded';
    }
  }
  return 'memory-fallback';
}

function notifyStorageStatus(status: StorageStatus): void {
  if (currentStorageStatus === status) return;
  currentStorageStatus = status;
  for (const listener of storageStatusListeners) {
    listener(status);
  }
}

export function getStorageStatus(): StorageStatus {
  return currentStorageStatus;
}

export function subscribeStorageStatus(listener: (status: StorageStatus) => void): () => void {
  storageStatusListeners.add(listener);
  return () => {
    storageStatusListeners.delete(listener);
  };
}

export const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(k);
        return stored !== null ? stored : (memFallback.get(k) ?? null);
      }
      return memFallback.get(k) ?? null;
    } catch (err) {
      notifyStorageStatus(classifyStorageError(err));
      return memFallback.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(k, v);
        memFallback.delete(k);
        notifyStorageStatus('persisted');
      } else {
        memFallback.set(k, v);
      }
    } catch (err) {
      memFallback.set(k, v);
      notifyStorageStatus(classifyStorageError(err));
    }
  },
  removeItem: (k) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(k);
        memFallback.delete(k);
      } else {
        memFallback.delete(k);
      }
    } catch (err) {
      memFallback.delete(k);
      notifyStorageStatus(classifyStorageError(err));
    }
  },
};

export interface LegacyV3MigrationResult {
  collection: CollectedToHe[];
  bestRushScore: number;
  dailyCompletedDates: string[];
  discoveredWordKeys: string[];
  glazeEnabled: boolean;
  glossLang: 'off';
}

/**
 * Safe one-time migration helper from `'tohe-game-v3'` into `'tohe-game-v4'`.
 * Imports saved collection, Rush high score, daily stamps, discovered words, and
 * glaze preference while ALWAYS starting fresh with `lang: 'en'` and `glossLang: 'off'`.
 */
export function migrateLegacyV3(
  storage: StateStorage = safeStorage,
): LegacyV3MigrationResult | null {
  try {
    const existingV4 = storage.getItem(STORE_STORAGE_KEY);
    if (typeof existingV4 === 'string' && existingV4.length > 0) {
      return null;
    }

    const rawV3 = storage.getItem(LEGACY_V3_STORAGE_KEY);
    if (typeof rawV3 !== 'string' || rawV3.length === 0) {
      return null;
    }

    const parsed = JSON.parse(rawV3) as { state?: Record<string, unknown> } | Record<string, unknown>;
    const legacyState =
      parsed && typeof parsed === 'object' && 'state' in parsed && parsed.state && typeof parsed.state === 'object'
        ? (parsed.state as Record<string, unknown>)
        : parsed && typeof parsed === 'object'
          ? (parsed as Record<string, unknown>)
          : null;

    if (!legacyState) return null;

    const collection = sanitizeCollection(legacyState.collection);
    const bestRushScore = clampNonNegInt(legacyState.bestRushScore, 0);
    const dailyCompletedDates = sanitizeStringArray(legacyState.dailyCompletedDates, 90);
    const discoveredWordKeys = sanitizeStringArray(legacyState.discoveredWordKeys, 300);
    const glazeEnabled = Boolean(legacyState.glazeEnabled);

    const nextV4State: PersistedToHeGameState = {
      ...DEFAULT_PERSISTED_STATE,
      lang: 'en',
      glossLang: 'off',
      collection,
      bestRushScore,
      dailyCompletedDates,
      discoveredWordKeys,
      glazeEnabled,
      unlockedGlaze: glazeEnabled,
    };

    storage.setItem(
      STORE_STORAGE_KEY,
      JSON.stringify({ state: nextV4State, version: 0 }),
    );

    return {
      collection,
      bestRushScore,
      dailyCompletedDates,
      discoveredWordKeys,
      glazeEnabled,
      glossLang: 'off',
    };
  } catch {
    return null;
  }
}

const migratingV4Storage: StateStorage = {
  getItem: (key) => {
    const existing = safeStorage.getItem(key);
    if (existing !== null) return existing;
    if (key === STORE_STORAGE_KEY) {
      migrateLegacyV3(safeStorage);
      return safeStorage.getItem(key);
    }
    return null;
  },
  setItem: (key, value) => safeStorage.setItem(key, value),
  removeItem: (key) => safeStorage.removeItem(key),
};

function isDuplicateLatest(
  prev: CollectedToHe | undefined,
  nextDna: FigurineDNA,
  item: Omit<CollectedToHe, 'id' | 'createdAt'>,
): boolean {
  if (!prev) return false;
  return (
    prev.lang === item.lang &&
    prev.orderId === item.orderId &&
    prev.stars === item.stars &&
    Boolean(prev.voiceBadge) === Boolean(item.voiceBadge) &&
    (prev.nativeLine ?? '') === (item.nativeLine ?? '') &&
    JSON.stringify(prev.dna) === JSON.stringify(nextDna)
  );
}

export const useToHeGameStore = create<ToHeGameStore>()(
  persist(
    (set) => ({
      ...DEFAULT_PERSISTED_STATE,
      hasHydrated: false,
      storageStatus: currentStorageStatus,
      shelfEvictionNotice: false,

      setLang: (lang) =>
        set((s) => (isValidLang(lang) && s.lang !== lang ? { lang } : s)),

      setGlossLang: (glossLang) =>
        set((s) => (isValidGlossLang(glossLang) ? { glossLang } : s)),

      cycleGlossLang: () =>
        set((s) => ({
          glossLang:
            s.glossLang === 'off' ? 'vi' : s.glossLang === 'vi' ? 'en' : 'off',
        })),

      setAtmosphereOverride: (atmosphereOverride) =>
        set((s) => (isValidAtmosphere(atmosphereOverride) ? { atmosphereOverride } : s)),

      applyCraftReward: ({
        coinsEarned,
        nextStreak,
        orderId,
        newlyUnlockedMascots,
        glazeUnlocked,
      }) =>
        set((s) => {
          const safeEarned = clampNonNegInt(coinsEarned, 0);
          const nextCoins = s.coins + safeEarned;
          const safeStreak = clampNonNegInt(nextStreak, 0);
          const bestStreak = Math.max(s.bestStreak, safeStreak);
          const completedOrderIds =
            orderId && !s.completedOrderIds.includes(orderId)
              ? [...s.completedOrderIds, orderId]
              : s.completedOrderIds;

          const baseUnlocked = [
            ...s.unlockedMascots,
            ...(newlyUnlockedMascots ?? []),
          ];
          const unlockedMascots = getUnlockedMascotsForProgress(
            nextCoins,
            completedOrderIds.length,
            baseUnlocked,
          );

          return {
            coins: nextCoins,
            streak: safeStreak,
            bestStreak,
            completedOrderIds,
            unlockedMascots,
            unlockedGlaze: s.unlockedGlaze || Boolean(glazeUnlocked),
            coachSeen: true,
          };
        }),

      markCoachSeen: () => set({ coachSeen: true }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setStorageStatus: (storageStatus) => set({ storageStatus }),
      dismissShelfEvictionNotice: () => set({ shelfEvictionNotice: false }),

      recordRushScore: (score) =>
        set((s) => ({
          bestRushScore: Math.max(s.bestRushScore, clampNonNegInt(score, 0)),
        })),

      markDailyCompleted: (dateKey) =>
        set((s) =>
          !dateKey || s.dailyCompletedDates.includes(dateKey)
            ? s
            : { dailyCompletedDates: [dateKey, ...s.dailyCompletedDates].slice(0, 90) },
        ),

      markWordDiscovered: (lang, audioKey) =>
        set((s) => {
          if (!isValidLang(lang) || !audioKey) return s;
          const k = `${lang}:${audioKey}`;
          if (s.discoveredWordKeys.includes(k)) return s;
          return { discoveredWordKeys: [...s.discoveredWordKeys, k].slice(-300) };
        }),

      toggleGlaze: () => set((s) => ({ glazeEnabled: !s.glazeEnabled })),

      addCollectionItem: (item) =>
        set((s) => {
          const safeDna = parseFigurineDna(item.dna);
          if (isDuplicateLatest(s.collection[0], safeDna, item)) {
            return s;
          }
          const key = `${item.lang}:${item.orderId}`;
          const completedKeys = s.completedKeys.includes(key)
            ? s.completedKeys
            : [...s.completedKeys, key];
          const entry: CollectedToHe = {
            ...item,
            dna: safeDna,
            id: `tohe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            createdAt: Date.now(),
          };
          const { next, evicted } = applyCollectionCap([entry, ...s.collection]);
          return {
            completedKeys,
            collection: next,
            coachSeen: true,
            shelfEvictionNotice: evicted ? true : s.shelfEvictionNotice,
          };
        }),

      removeCollectionItem: (id) =>
        set((s) => ({
          collection: s.collection.filter((entry) => entry.id !== id),
        })),

      togglePinCollectionItem: (id) =>
        set((s) => ({
          collection: s.collection.map((entry) =>
            entry.id === id ? { ...entry, pinned: !entry.pinned } : entry,
          ),
        })),
    }),
    {
      name: STORE_STORAGE_KEY,
      storage: createJSONStorage(() => migratingV4Storage),
      partialize: (s): PersistedToHeGameState => ({
        lang: s.lang,
        glossLang: s.glossLang,
        atmosphereOverride: s.atmosphereOverride,
        coachSeen: s.coachSeen,
        coins: s.coins,
        streak: s.streak,
        bestStreak: s.bestStreak,
        completedOrderIds: s.completedOrderIds,
        unlockedMascots: s.unlockedMascots,
        unlockedGlaze: s.unlockedGlaze,
        glazeEnabled: s.glazeEnabled,
        collection: s.collection,
        completedKeys: s.completedKeys,
        bestRushScore: s.bestRushScore,
        dailyCompletedDates: s.dailyCompletedDates,
        discoveredWordKeys: s.discoveredWordKeys,
      }),
      merge: (persistedState, currentState) => {
        const raw =
          persistedState && typeof persistedState === 'object'
            ? (persistedState as Record<string, unknown>)
            : {};
        const coins = clampNonNegInt(raw.coins, currentState.coins);
        const completedOrderIds = sanitizeStringArray(raw.completedOrderIds, 200);
        return {
          ...currentState,
          lang: isValidLang(raw.lang) ? raw.lang : currentState.lang,
          glossLang: isValidGlossLang(raw.glossLang)
            ? raw.glossLang
            : currentState.glossLang,
          atmosphereOverride: isValidAtmosphere(raw.atmosphereOverride)
            ? raw.atmosphereOverride
            : currentState.atmosphereOverride,
          coachSeen: typeof raw.coachSeen === 'boolean' ? raw.coachSeen : currentState.coachSeen,
          coins,
          streak: clampNonNegInt(raw.streak, currentState.streak),
          bestStreak: Math.max(
            clampNonNegInt(raw.bestStreak, currentState.bestStreak),
            clampNonNegInt(raw.streak, currentState.streak),
          ),
          completedOrderIds,
          unlockedMascots: getUnlockedMascotsForProgress(
            coins,
            completedOrderIds.length,
            sanitizeMascots(raw.unlockedMascots),
          ),
          unlockedGlaze:
            typeof raw.unlockedGlaze === 'boolean'
              ? raw.unlockedGlaze
              : currentState.unlockedGlaze,
          glazeEnabled:
            typeof raw.glazeEnabled === 'boolean'
              ? raw.glazeEnabled
              : currentState.glazeEnabled,
          collection: sanitizeCollection(raw.collection),
          completedKeys: sanitizeStringArray(raw.completedKeys, 300),
          bestRushScore: clampNonNegInt(raw.bestRushScore, currentState.bestRushScore),
          dailyCompletedDates: sanitizeStringArray(raw.dailyCompletedDates, 90),
          discoveredWordKeys: sanitizeStringArray(raw.discoveredWordKeys, 300),
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        state?.setStorageStatus(getStorageStatus());
      },
    },
  ),
);

subscribeStorageStatus((status) => {
  useToHeGameStore.setState({ storageStatus: status });
});
