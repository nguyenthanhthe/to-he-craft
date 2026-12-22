'use client';

import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  getGameAudioState,
  isMusicRequested,
  setGameBgmEnabled,
  setGameMuted,
  subscribeGameAudio,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';

function getServerAudioSnapshot(): boolean {
  return false;
}

export function StudioAudioToggle({ lang, buttonRef }: { lang: StudioLang; buttonRef?: React.Ref<HTMLButtonElement> }) {
  const copy = STUDIO_COPY[lang];
  const soundActive = useSyncExternalStore(
    subscribeGameAudio,
    isMusicRequested,
    getServerAudioSnapshot,
  );

  function handleToggle() {
    if (soundActive) {
      setGameMuted(true, true);
    } else {
      const current = getGameAudioState();
      if (current.muted) setGameMuted(false, true);
      if (!current.bgm) {
        setGameBgmEnabled(true);
      }
      if (!isMusicRequested()) unlockAndStartBgm();
    }
  }

  return (
    <button
      type="button"
      ref={buttonRef}
      data-audio-toggle=""
      className="stitch-audio-toggle"
      aria-pressed={soundActive}
      aria-label={soundActive ? copy.soundOn : copy.soundOff}
      title={soundActive ? copy.soundOn : copy.soundOff}
      onClick={handleToggle}
    >
      {soundActive ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
      <span>{soundActive ? copy.soundOnShort : lang === 'vi' ? 'Bật âm thanh' : lang === 'en' ? 'Sound on' : copy.soundOffShort}</span>
    </button>
  );
}
