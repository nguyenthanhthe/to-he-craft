'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import type { GameLangId } from '@/game/data/lexicon';
import { resolveSecondaryRouteKey, ROUTE_TITLES } from './routeTitles';

const HTML_LANG: Record<GameLangId, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

/**
 * Shared document locale synchronizer mounted in RootLayout.
 *
 * Lazily subscribes to `useToHeGameStore` (`tohe-game-v4`) ONLY on secondary
 * routes so the home route `/` initial JS bundle does not grow.
 */
export function LocaleDocumentSync() {
  const pathname = usePathname() ?? '/';

  useEffect(() => {
    const routeKey = resolveSecondaryRouteKey(pathname);
    if (!routeKey) return;

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    let titleObserver: MutationObserver | null = null;

    const applyLang = (lang: GameLangId) => {
      if (typeof document === 'undefined') return;
      const expectedLang = HTML_LANG[lang] ?? 'en';
      const expectedTitle = ROUTE_TITLES[routeKey][lang] ?? ROUTE_TITLES[routeKey].en;
      if (document.documentElement.lang !== expectedLang) {
        document.documentElement.lang = expectedLang;
      }
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };

    void import('@/game/store/game-ui-store').then(({ useToHeGameStore }) => {
      if (cancelled) return;
      applyLang(useToHeGameStore.getState().lang);

      unsubscribe = useToHeGameStore.subscribe((state, prev) => {
        if (state.lang !== prev.lang || state.hasHydrated !== prev.hasHydrated) {
          applyLang(state.lang);
        }
      });

      const titleEl = document.querySelector('title');
      if (titleEl && typeof MutationObserver !== 'undefined') {
        titleObserver = new MutationObserver(() => {
          applyLang(useToHeGameStore.getState().lang);
        });
        titleObserver.observe(titleEl, {
          childList: true,
          characterData: true,
          subtree: true,
        });
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
      titleObserver?.disconnect();
    };
  }, [pathname]);

  return null;
}
