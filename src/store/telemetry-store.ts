'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TelemetryLog } from '@/types';
import { SEED_TELEMETRY } from '@/lib/telemetrySeed';
import { useGameStore } from './game-store';
import { useToHeGameStore } from '@/game/store/game-ui-store';
import { useAtelierStore } from '@/atelier/store/atelier-store';

interface TelemetryState {
  logs: TelemetryLog[];
  addLog: (log: TelemetryLog) => void;
  resetToSeed: () => void;
}

export const useTelemetryStore = create<TelemetryState>()(
  persist(
    (set) => ({
      logs: SEED_TELEMETRY,
      addLog: (log) =>
        set((s) => ({
          logs: [...s.logs.filter((existing) => existing.id !== log.id), log],
        })),
      resetToSeed: () => set({ logs: SEED_TELEMETRY }),
    }),
    {
      name: 'tohe-telemetry-v1',
      partialize: (s) => ({ logs: s.logs }),
      skipHydration: true,
    },
  ),
);

/**
 * Rehydrate persisted stores exactly once on the client.
 * skipHydration keeps SSR HTML identical to the first client render
 * (avoids React hydration mismatches with localStorage data).
 */
let rehydrated = false;
export function rehydrateStores(): void {
  if (rehydrated || typeof window === 'undefined') return;
  rehydrated = true;
  try {
    void useGameStore.persist?.rehydrate?.();
    void useTelemetryStore.persist?.rehydrate?.();
    void useToHeGameStore.persist?.rehydrate?.();
    void useAtelierStore.persist?.rehydrate?.();
  } catch {
    // Gracefully ignore when browser privacy sandbox blocks localStorage
  }
}
