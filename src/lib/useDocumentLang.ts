'use client';

import { useEffect } from 'react';
import { toBcp47, type AppLangId } from '@/lib/bcp47';

export interface UseDocumentLangOptions {
  /** Optional document title to keep in sync alongside `<html lang>`. */
  title?: string;
  /** Optional key to re-sync when external view/hydration state changes. */
  syncKey?: string;
}

/**
 * Synchronizes `document.documentElement.lang` (and optionally `document.title`)
 * to the canonical BCP-47 tag for the active application language.
 */
export function useDocumentLang(
  lang: AppLangId,
  options?: UseDocumentLangOptions,
): void {
  const title = options?.title;
  const syncKey = options?.syncKey;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const expectedLang = toBcp47(lang);

    const apply = () => {
      if (document.documentElement.lang !== expectedLang) {
        document.documentElement.lang = expectedLang;
      }
      if (title !== undefined && document.title !== title) {
        document.title = title;
      }
    };

    apply();

    if (title === undefined) return;

    const rafId = window.requestAnimationFrame(apply);
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [lang, title, syncKey]);
}
