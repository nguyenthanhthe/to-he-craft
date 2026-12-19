'use client';

/**
 * Isolated Pure-Game Zustand Store (`tohe-game-v3`) for Tò He: Làng Nghề Folk Clay.
 * Stores UI locale, active learning language (`en|kr|jp|fr|cn|ru|vi`), coach state,
 * and a rich per-figurine collection preserving each figurine's exact guest greeting,
 * Cultural Bridge story, and optional Voice Mic "Giọng Bản Ngữ" medal (Codex upgrade).
 */
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { parseFigurineDna } from '@/atelier/engine/figurineDna';
import type { GameLangId, UiLocale } from '@/game/data/lexicon';

export type UiLangMode = 'match' | 'vi' | 'en';

export function resolveUiLang(learningLang: GameLangId, mode: UiLangMode): GameLangId {
  return mode === 'match' ? learningLang : mode;
}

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
}

interface ToHeGameStore {
  uiLocale: UiLocale;
  uiLangMode: UiLangMode;
  learningLang: GameLangId;
  coachSeen: boolean;
  hasHydrated: boolean;
  collection: CollectedToHe[];
  completedKeys: string[];
  bestRushScore: number;
  dailyCompletedDates: string[];
  discoveredWordKeys: string[];
  glazeEnabled: boolean;
  setUiLocale: (locale: UiLocale) => void;
  toggleUiLocale: () => void;
  setUiLangMode: (mode: UiLangMode) => void;
  cycleUiLangMode: () => void;
  setLearningLang: (lang: GameLangId) => void;
  markCoachSeen: () => void;
  setHasHydrated: (v: boolean) => void;
  recordRushScore: (score: number) => void;
  markDailyCompleted: (dateKey: string) => void;
  markWordDiscovered: (lang: GameLangId, audioKey: string) => void;
  toggleGlaze: () => void;
  addCollectionItem: (item: Omit<CollectedToHe, 'id' | 'createdAt'>) => void;
}

const memFallback = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(k) : memFallback.get(k) ?? null;
    } catch {
      return memFallback.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(k, v);
      else memFallback.set(k, v);
    } catch {
      memFallback.set(k, v);
    }
  },
  removeItem: (k) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(k);
      else memFallback.delete(k);
    } catch {
      memFallback.delete(k);
    }
  },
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
      uiLocale: 'vi',
      uiLangMode: 'match',
      learningLang: 'jp',
      coachSeen: false,
      hasHydrated: false,
      collection: [],
      completedKeys: [],
      bestRushScore: 0,
      dailyCompletedDates: [],
      discoveredWordKeys: [],
      glazeEnabled: false,

      setUiLocale: (uiLocale) => set({ uiLocale }),
      toggleUiLocale: () => set((s) => ({ uiLocale: s.uiLocale === 'vi' ? 'en' : 'vi' })),
      setUiLangMode: (uiLangMode) => set({ uiLangMode }),
      cycleUiLangMode: () =>
        set((s) => ({
          uiLangMode:
            s.uiLangMode === 'match' ? 'vi' : s.uiLangMode === 'vi' ? 'en' : 'match',
        })),
      setLearningLang: (learningLang) => set({ learningLang }),
      markCoachSeen: () => set({ coachSeen: true }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      recordRushScore: (score) =>
        set((s) => ({ bestRushScore: Math.max(s.bestRushScore, Math.max(0, Math.round(score))) })),
      markDailyCompleted: (dateKey) =>
        set((s) =>
          s.dailyCompletedDates.includes(dateKey)
            ? s
            : { dailyCompletedDates: [dateKey, ...s.dailyCompletedDates].slice(0, 90) },
        ),
      markWordDiscovered: (lang, audioKey) =>
        set((s) => {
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
          return {
            completedKeys,
            collection: [entry, ...s.collection].slice(0, 30),
            coachSeen: true,
          };
        }),
    }),
    {
      name: 'tohe-game-v3',
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        uiLocale: s.uiLocale,
        uiLangMode: s.uiLangMode,
        learningLang: s.learningLang,
        coachSeen: s.coachSeen,
        collection: s.collection,
        completedKeys: s.completedKeys,
        bestRushScore: s.bestRushScore,
        dailyCompletedDates: s.dailyCompletedDates,
        discoveredWordKeys: s.discoveredWordKeys,
        glazeEnabled: s.glazeEnabled,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
