'use client';

import { useEffect, useState } from 'react';
import type { StudioLang } from './copy';
import { getStudioUi } from './studioI18n';

const PRELOAD_IMAGES = [
  '/game-art/bg-fair-16x9.webp',
  '/game-art/carp-studio.webp',
  '/game-art/clay-carp.webp',
  '/game-art/clay-lotus.webp',
  '/game-art/clay-dragon.webp',
];

export function StudioBootLoader({ lang }: { lang: StudioLang }) {
  const ui = getStudioUi(lang).loader;
  const [progress, setProgress] = useState(20);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    let loaded = 0;
    const total = PRELOAD_IMAGES.length;

    const finish = () => {
      if (!active) return;
      setProgress(100);
      window.setTimeout(() => {
        if (active) setDone(true);
      }, 160);
    };

    const maxTimer = window.setTimeout(finish, 900);

    for (const src of PRELOAD_IMAGES) {
      const img = new Image();
      img.onload = img.onerror = () => {
        loaded += 1;
        if (!active) return;
        setProgress(Math.min(100, Math.round(20 + (loaded / total) * 80)));
        if (loaded >= total) {
          window.clearTimeout(maxTimer);
          finish();
        }
      };
      img.src = src;
    }

    return () => {
      active = false;
      window.clearTimeout(maxTimer);
    };
  }, []);

  if (done) return null;

  return (
    <div className="studio-boot-loader" role="status" aria-live="polite" aria-label={ui.label}>
      <div className="studio-boot-card">
        <p className="studio-boot-eyebrow">TÒ HE STUDIO</p>
        <p className="studio-boot-label">{ui.label}</p>
        <div className="studio-boot-bar" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="studio-boot-sub">{ui.sublabel}</p>
      </div>
    </div>
  );
}
