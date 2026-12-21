'use client';

/**
 * Isolated Zustand store (`tohe-atelier-v1`) for Global Tò He Atelier.
 * Completely independent from legacy `tohe-game-v1` and `tohe-profile-v1` stores.
 */
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { AtelierLangId, FigurineDNA } from '@/atelier/engine/figurineDna';
import { parseFigurineDna } from '@/atelier/engine/figurineDna';
import type { Locale } from '@/atelier/data/i18n';
import {
  detectBrowserGameLang,
  readClientLocaleCookie,
  readPersistedGameLangFromStorage,
  syncGameStorageLang,
  writeLocaleCookie,
} from '@/lib/locale';

export interface UnlockedPhraseEntry {
  orderId: string;
  lang: AtelierLangId;
  guestName: string;
  native: string;
  romanization: string;
  glossVi: string;
  glossEn: string;
  stars: 1 | 2 | 3;
  unlockedAt: number;
}

export interface SavedFigurineItem {
  id: string;
  dna: FigurineDNA;
  labelVi: string;
  labelEn: string;
  savedAt: number;
}

interface AtelierState {
  locale: Locale;
  completedOrderIds: string[];
  unlockedPhrases: UnlockedPhraseEntry[];
  savedCollection: SavedFigurineItem[];
  musicEnabled: boolean;
  onboardingSeen: boolean;
  hasHydrated: boolean;
  totalSculpted: number;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setMusicEnabled: (enabled: boolean) => void;
  markOnboardingSeen: () => void;
  setHasHydrated: (hydrated: boolean) => void;
  recordOrderComplete: (entry: UnlockedPhraseEntry, dna: FigurineDNA, labelVi: string, labelEn: string) => void;
  saveFigurine: (dna: FigurineDNA, labelVi: string, labelEn: string) => void;
}

const MAX_SAVED_FIGURINES = 24;

/**
 * Storage adapter resilient to blocked `localStorage` (Safari Private Mode / sandboxed classroom iframes).
 * Always provides a valid `StateStorage` so Zustand `persist` completes hydration cleanly without throwing.
 */
const ATELIER_STORAGE_KEY = 'tohe-atelier-v1';

function resolveFallbackAtelierLocale(): Locale {
  const fromGame = readPersistedGameLangFromStorage();
  if (fromGame) return fromGame === 'vi' ? 'vi' : 'en';
  const fromCookie = readClientLocaleCookie();
  if (fromCookie) return fromCookie === 'vi' ? 'vi' : 'en';
  if (typeof navigator !== 'undefined') {
    const detected = detectBrowserGameLang(navigator.languages, navigator.language);
    return detected === 'vi' ? 'vi' : 'en';
  }
  return 'en';
}

let hadPersistedAtelierOnBoot = false;

export function createSafeWebStorage(): StateStorage {
  const memoryFallback = new Map<string, string>();
  return {
    getItem: (name) => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const val = window.localStorage.getItem(name);
          if (name === ATELIER_STORAGE_KEY && val !== null) {
            hadPersistedAtelierOnBoot = true;
          }
          return val;
        }
      } catch {
        // Fallback to session memory when browser blocks storage access
      }
      return memoryFallback.get(name) ?? null;
    },
    setItem: (name, value) => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(name, value);
          return;
        }
      } catch {
        // Fallback to session memory when browser blocks storage access
      }
      memoryFallback.set(name, value);
    },
    removeItem: (name) => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(name);
          return;
        }
      } catch {
        // Fallback to session memory when browser blocks storage access
      }
      memoryFallback.delete(name);
    },
  };
}

export const useAtelierStore = create<AtelierState>()(
  persist(
    (set) => ({
      locale: 'vi',
      completedOrderIds: [],
      unlockedPhrases: [],
      savedCollection: [],
      musicEnabled: false,
      onboardingSeen: false,
      hasHydrated: false,
      totalSculpted: 0,

      setLocale: (locale) => {
        writeLocaleCookie(locale);
        syncGameStorageLang(locale);
        set({ locale });
      },
      toggleLocale: () =>
        set((s) => {
          const next: Locale = s.locale === 'vi' ? 'en' : 'vi';
          writeLocaleCookie(next);
          syncGameStorageLang(next);
          return { locale: next };
        }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
      markOnboardingSeen: () => set({ onboardingSeen: true }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),

      recordOrderComplete: (entry, dna, labelVi, labelEn) =>
        set((state) => {
          const safeDna = parseFigurineDna(dna);
          const completedOrderIds = state.completedOrderIds.includes(entry.orderId)
            ? state.completedOrderIds
            : [...state.completedOrderIds, entry.orderId];

          const existingIdx = state.unlockedPhrases.findIndex(
            (p) => p.orderId === entry.orderId,
          );
          const nextPhrases = [...state.unlockedPhrases];
          if (existingIdx >= 0) {
            nextPhrases[existingIdx] = {
              ...entry,
              stars: Math.max(nextPhrases[existingIdx].stars, entry.stars) as 1 | 2 | 3,
            };
          } else {
            nextPhrases.unshift(entry);
          }

          const savedItem: SavedFigurineItem = {
            id: `fig-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            dna: safeDna,
            labelVi,
            labelEn,
            savedAt: Date.now(),
          };

          return {
            completedOrderIds,
            unlockedPhrases: nextPhrases,
            savedCollection: [savedItem, ...state.savedCollection].slice(0, MAX_SAVED_FIGURINES),
            onboardingSeen: true,
            totalSculpted: state.totalSculpted + 1,
          };
        }),

      saveFigurine: (dna, labelVi, labelEn) =>
        set((state) => {
          const safeDna = parseFigurineDna(dna);
          const savedItem: SavedFigurineItem = {
            id: `fig-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            dna: safeDna,
            labelVi,
            labelEn,
            savedAt: Date.now(),
          };
          return {
            savedCollection: [savedItem, ...state.savedCollection].slice(0, MAX_SAVED_FIGURINES),
            totalSculpted: state.totalSculpted + 1,
          };
        }),
    }),
    {
      name: ATELIER_STORAGE_KEY,
      storage: createJSONStorage(createSafeWebStorage),
      version: 1,
      partialize: (state) => ({
        locale: state.locale,
        completedOrderIds: state.completedOrderIds,
        unlockedPhrases: state.unlockedPhrases,
        savedCollection: state.savedCollection,
        musicEnabled: state.musicEnabled,
        onboardingSeen: state.onboardingSeen,
        totalSculpted: state.totalSculpted,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (!hadPersistedAtelierOnBoot) {
            const fallback = resolveFallbackAtelierLocale();
            if (fallback !== state.locale) {
              useAtelierStore.setState({ locale: fallback });
            }
          }
          state.setHasHydrated(true);
        } else {
          // Ensure hydration gate unblocks even if localStorage is blocked or corrupted.
          queueMicrotask(() => {
            useAtelierStore.getState().setHasHydrated(true);
          });
        }
      },
    },
  ),
);
