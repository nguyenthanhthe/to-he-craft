'use client';

/**
 * React hook for lazy-loading and caching the active editorial gloss dictionary.
 * Only dynamically imports the selected `glossLang` chunk; unused languages are never fetched.
 */
import { useEffect, useState } from 'react';
import {
  getCachedGlossDictionary,
  loadGlossDictionary,
} from '@/game/data/glossDictionaries/loader';
import type { GlossDictionary } from '@/game/data/glossDictionaries/types';
import type { GlossLang } from '@/game/store/game-ui-store';

export interface UseGlossDictionaryResult {
  dictionary: GlossDictionary | null;
  loading: boolean;
}

export function useGlossDictionary(glossLang: GlossLang): UseGlossDictionaryResult {
  const [loaded, setLoaded] = useState<GlossDictionary | null>(() =>
    getCachedGlossDictionary(glossLang),
  );
  const [failedLang, setFailedLang] = useState<GlossLang | null>(null);

  const cachedNow = getCachedGlossDictionary(glossLang);
  const activeDict =
    glossLang === 'off'
      ? null
      : cachedNow ?? (loaded && loaded.lang === glossLang ? loaded : null);

  useEffect(() => {
    if (glossLang === 'off') return;
    const cached = getCachedGlossDictionary(glossLang);
    if (cached) {
      return;
    }

    let cancelled = false;
    void loadGlossDictionary(glossLang).then((dict) => {
      if (cancelled) return;
      if (dict) {
        setLoaded(dict);
        setFailedLang(null);
      } else {
        setFailedLang(glossLang);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [glossLang]);

  const loading =
    glossLang !== 'off' && activeDict === null && failedLang !== glossLang;

  return { dictionary: activeDict, loading };
}
