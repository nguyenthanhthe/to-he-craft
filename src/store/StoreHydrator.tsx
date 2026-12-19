'use client';

import { useEffect, type ReactNode } from 'react';
import { rehydrateStores } from './telemetry-store';

/** Rehydrates persisted zustand stores once on mount (SSR-safe). */
export function StoreHydrator({ children }: { children?: ReactNode }) {
  useEffect(() => {
    rehydrateStores();
  }, []);
  return <>{children}</>;
}
