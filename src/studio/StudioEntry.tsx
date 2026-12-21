'use client';

import { useEffect, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { resolveStudioEntry } from './entry';
import { StudioApp } from './StudioApp';

// Legacy Stage Express join stays lazy: Studio and the film never load its runtime.
const LegacyWallJoin = dynamic(
  () => import('@/game/components/ToHeGameRoot').then((mod) => mod.ToHeGameRoot),
  { ssr: false },
);

// A neutral server snapshot prevents flashing the intro on bookmarked legacy URLs.
function readServerUrl() { return ''; }
function readClientUrl() { return window.location.href; }
function subscribeToUrl(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('hashchange', onChange);
  };
}

export function StudioEntry() {
  const url = useSyncExternalStore(subscribeToUrl, readClientUrl, readServerUrl);
  const location = url ? new URL(url) : null;
  const target = location ? resolveStudioEntry(location.search, location.origin, location.hash) : null;
  const pinHref = target?.kind === 'pin' ? target.href : null;

  useEffect(() => {
    if (pinHref) window.location.replace(pinHref);
  }, [pinHref]);

  if (!target || target.kind === 'pin') {
    return <div style={{ position: 'fixed', inset: 0, background: '#301c11' }} aria-hidden="true" />;
  }
  if (target.kind === 'wall' || target.kind === 'keepsake') return <LegacyWallJoin />;
  return <StudioApp />;
}
