'use client';

import { MotionConfig } from 'framer-motion';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type MotionPreference = 'system' | 'reduce' | 'full';

export interface MotionPreferencesContextValue {
  /** Persisted user preference: follow OS ('system'), force reduced ('reduce'), or force full ('full'). */
  preference: MotionPreference;
  /** Current OS `prefers-reduced-motion: reduce` state (synced after mount). */
  systemPrefersReduced: boolean;
  /** Effective reduced-motion flag used across Framer Motion, CSS, SVG, and canvas loops. */
  reducedMotion: boolean;
  /** True after client-side localStorage and media-query sync has run. */
  hydrated: boolean;
  setPreference: (next: MotionPreference) => void;
  toggleReducedMotion: () => void;
}

export const MOTION_PREFERENCE_STORAGE_KEY = 'tohe_motion_preference';

function isValidMotionPreference(value: string | null): value is MotionPreference {
  return value === 'system' || value === 'reduce' || value === 'full';
}

function readStoredPreference(): MotionPreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(MOTION_PREFERENCE_STORAGE_KEY);
    return isValidMotionPreference(raw) ? raw : 'system';
  } catch {
    return 'system';
  }
}

function writeStoredPreference(pref: MotionPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOTION_PREFERENCE_STORAGE_KEY, pref);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const DEFAULT_CONTEXT: MotionPreferencesContextValue = {
  preference: 'system',
  systemPrefersReduced: false,
  reducedMotion: false,
  hydrated: false,
  setPreference: () => {},
  toggleReducedMotion: () => {},
};

const MotionPreferencesContext = createContext<MotionPreferencesContextValue>(DEFAULT_CONTEXT);

export function MotionPreferencesProvider({ children }: { children: ReactNode }) {
  // Match SSR and initial client render to prevent React hydration mismatches;
  // sync localStorage and matchMedia after mount (matching SoundControl.tsx).
  const [preference, setPreferenceState] = useState<MotionPreference>('system');
  const [systemPrefersReduced, setSystemPrefersReduced] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncInitial = () => {
      if (syncedRef.current) return;
      syncedRef.current = true;
      setPreferenceState(readStoredPreference());
      setSystemPrefersReduced(Boolean(mq?.matches));
      setHydrated(true);
    };

    queueMicrotask(syncInitial);

    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystemPrefersReduced(event.matches);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== MOTION_PREFERENCE_STORAGE_KEY) return;
      setPreferenceState(isValidMotionPreference(event.newValue) ? event.newValue : 'system');
    };

    if (mq) {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleMediaChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(handleMediaChange);
      }
    }
    window.addEventListener('storage', handleStorage);

    return () => {
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleMediaChange);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(handleMediaChange);
        }
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const reducedMotion =
    preference === 'reduce' ? true : preference === 'full' ? false : systemPrefersReduced;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (reducedMotion) {
      root.setAttribute('data-reduced-motion', 'true');
    } else {
      root.removeAttribute('data-reduced-motion');
    }
  }, [reducedMotion]);

  const setPreference = useCallback((next: MotionPreference) => {
    setPreferenceState(next);
    writeStoredPreference(next);
  }, []);

  const toggleReducedMotion = useCallback(() => {
    const next: MotionPreference = reducedMotion ? 'full' : 'reduce';
    setPreferenceState(next);
    writeStoredPreference(next);
  }, [reducedMotion]);

  const value = useMemo<MotionPreferencesContextValue>(
    () => ({
      preference,
      systemPrefersReduced,
      reducedMotion,
      hydrated,
      setPreference,
      toggleReducedMotion,
    }),
    [preference, systemPrefersReduced, reducedMotion, hydrated, setPreference, toggleReducedMotion],
  );

  return (
    <MotionPreferencesContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
        {children}
      </MotionConfig>
    </MotionPreferencesContext.Provider>
  );
}

export function useMotionPreferences(): MotionPreferencesContextValue {
  return useContext(MotionPreferencesContext);
}
