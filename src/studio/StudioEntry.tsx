'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { resolveStudioEntry } from './entry';
import { StudioApp } from './StudioApp';

// Legacy Stage Express join stays lazy: Studio and the film never load its runtime.
const LegacyWallJoin = dynamic(
  () => import('@/game/components/ToHeGameRoot').then((mod) => mod.ToHeGameRoot),
  { ssr: false },
);

type Gate = 'gate' | 'pin' | 'wall' | 'studio';

export function StudioEntry() {
  const [gate, setGate] = useState<Gate>('gate');

  useEffect(() => {
    const target = resolveStudioEntry(window.location.search, window.location.origin);
    if (target.kind === 'pin') {
      setGate('pin');
      window.location.replace(target.href);
      return;
    }
    setGate(target.kind === 'wall' ? 'wall' : 'studio');
  }, []);

  // Neutral surface until the URL query is known, so legacy links never flash the film.
  if (gate === 'gate' || gate === 'pin') {
    return <div style={{ position: 'fixed', inset: 0, background: '#301c11' }} aria-hidden="true" />;
  }
  if (gate === 'wall') return <LegacyWallJoin />;
  return <StudioApp />;
}
