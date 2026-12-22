'use client';

import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  getGameAudioState,
  hydrateGameAudioPrefs,
  setGameBgmEnabled,
  setGameMuted,
  subscribeGameAudio,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';

function getAudioSnapshot(): boolean {
  const state = hydrateGameAudioPrefs();
  return !state.muted && state.bgm;
}

function getServerAudioSnapshot(): boolean {
  return true;
}

export function StudioAudioToggle({ lang }: { lang: StudioLang }) {
  const copy = STUDIO_COPY[lang];
  const soundActive = useSyncExternalStore(
    subscribeGameAudio,
    getAudioSnapshot,
    getServerAudioSnapshot,
  );

  function handleToggle() {
    if (soundActive) {
      setGameMuted(true, true);
    } else {
      const current = getGameAudioState();
      setGameMuted(false, true);
      if (!current.bgm) {
        setGameBgmEnabled(true);
      }
      unlockAndStartBgm();
    }
  }

  return (
    <button
      type="button"
      className="stitch-audio-toggle"
      aria-pressed={soundActive}
      aria-label={soundActive ? copy.soundOn : copy.soundOff}
      title={soundActive ? copy.soundOn : copy.soundOff}
      onClick={handleToggle}
    >
      {soundActive ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
      <span>{soundActive ? copy.soundOnShort : copy.soundOffShort}</span>
    </button>
  );
}
