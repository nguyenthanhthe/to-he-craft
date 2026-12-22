'use client';

import { useEffect, useRef, type RefObject } from 'react';

export const STICKY_HEADER_HEIGHT_VAR = '--sticky-header-height';

/**
 * Measures a sticky `<header>` element with `ResizeObserver` and syncs its
 * rounded pixel height to `--sticky-header-height` on `document.documentElement`.
 *
 * Updates the CSS custom property only when the rounded pixel value changes to
 * avoid layout thrashing, and removes the inline override on unmount so routes
 * without sticky headers revert to the `:root` CSS fallback (`4.5rem`).
 */
export function useStickyHeaderOffset<T extends HTMLElement = HTMLElement>(): RefObject<T | null> {
  const headerRef = useRef<T | null>(null);

  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof document === 'undefined') return;

    const rootStyle = document.documentElement.style;
    let lastHeight: number | null = null;

    const syncHeight = () => {
      const nextHeight = Math.round(header.getBoundingClientRect().height);
      if (nextHeight > 0 && nextHeight !== lastHeight) {
        lastHeight = nextHeight;
        rootStyle.setProperty(STICKY_HEADER_HEIGHT_VAR, `${nextHeight}px`);
      }
    };

    syncHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(syncHeight);
      observer.observe(header);
      return () => {
        observer.disconnect();
        rootStyle.removeProperty(STICKY_HEADER_HEIGHT_VAR);
      };
    }

    window.addEventListener('resize', syncHeight);
    return () => {
      window.removeEventListener('resize', syncHeight);
      rootStyle.removeProperty(STICKY_HEADER_HEIGHT_VAR);
    };
  }, []);

  return headerRef;
}
