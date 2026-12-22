'use client';

import { useEffect, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { LegacyPinGate } from '@/components/LegacyPinGate';
import { useToHeGameStore } from '@/game/store/game-ui-store';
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
  return () => window.removeEventListener('popstate', onChange);
}

export function StudioEntry() {
  const url = useSyncExternalStore(subscribeToUrl, readClientUrl, readServerUrl);
  const location = url ? new URL(url) : null;
  const target = location ? resolveStudioEntry(location.search, location.origin) : null;
  const pinHref = target?.kind === 'pin' ? target.href : null;
  const pinCode =
    target?.kind === 'pin' && location
      ? (new URLSearchParams(location.search).get('pin') ?? '').replace(/\D/g, '')
      : '';

  const lang = useToHeGameStore((s) => s.lang);
  const hasHydrated = useToHeGameStore((s) => s.hasHydrated);

  useEffect(() => {
    if (pinHref && hasHydrated && lang === 'vi') {
      window.location.replace(pinHref);
    }
  }, [pinHref, hasHydrated, lang]);

  if (!target) {
    return <div style={{ position: 'fixed', inset: 0, background: '#301c11' }} aria-hidden="true" />;
  }
  if (target.kind === 'pin') {
    if (!hasHydrated || lang === 'vi') {
      return <div style={{ position: 'fixed', inset: 0, background: '#301c11' }} aria-hidden="true" />;
    }
    return <LegacyPinGate pin={pinCode} studyUrl={target.href} />;
  }
  if (target.kind === 'wall') return <LegacyWallJoin />;
  return <StudioApp />;
}
