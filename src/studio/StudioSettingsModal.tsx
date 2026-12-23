'use client';

import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Settings2, Volume2, X } from 'lucide-react';
import {
  getAudioVolumes,
  playGameSfx,
  setAudioVolume,
  type AudioChannel,
  type AudioVolumes,
} from '@/game/audio/soundEngine';
import type { StudioLang } from './copy';
import { getStudioUi } from './studioI18n';

export type GraphicsQuality = 'auto' | 'high' | 'low';

export const GRAPHICS_STORAGE_KEY = 'tohe_studio_graphics_v1';
export const REDUCED_MOTION_KEY = 'tohe_studio_reduced_motion_v1';

export function loadGraphicsQuality(): GraphicsQuality {
  try {
    const val = window.localStorage.getItem(GRAPHICS_STORAGE_KEY);
    if (val === 'high' || val === 'low' || val === 'auto') return val;
  } catch {}
  return 'auto';
}

export function loadReducedMotionOverride(): boolean {
  try {
    return window.localStorage.getItem(REDUCED_MOTION_KEY) === 'true';
  } catch {}
  return false;
}

export function StudioSettingsModal({
  open,
  lang,
  onClose,
  onResetOnboarding,
}: {
  open: boolean;
  lang: StudioLang;
  onClose: () => void;
  onResetOnboarding?: () => void;
}) {
  const ui = getStudioUi(lang).settings;
  const [vols, setVols] = useState<AudioVolumes>(() => getAudioVolumes());
  const [quality, setQuality] = useState<GraphicsQuality>(() =>
    typeof window !== 'undefined' ? loadGraphicsQuality() : 'auto',
  );
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' ? loadReducedMotionOverride() : false,
  );
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    queueMicrotask(() => {
      setVols(getAudioVolumes());
      closeRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      openerRef.current?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-graphics', quality);
      document.documentElement.setAttribute('data-reduced-motion', String(reduced));
    } catch {}
  }, [quality, reduced]);

  if (!open) return null;

  function changeVolume(channel: AudioChannel, pct: number) {
    const ratio = Math.max(0, Math.min(1, pct / 100));
    setAudioVolume(channel, ratio);
    setVols((prev) => ({ ...prev, [channel]: ratio }));
    if (channel === 'sfx') playGameSfx('sfx-bamboo-tap', 0.35, 120);
  }

  function changeQuality(next: GraphicsQuality) {
    setQuality(next);
    try {
      window.localStorage.setItem(GRAPHICS_STORAGE_KEY, next);
    } catch {}
  }

  function changeReduced(next: boolean) {
    setReduced(next);
    try {
      window.localStorage.setItem(REDUCED_MOTION_KEY, String(next));
    } catch {}
  }

  return (
    <div
      className="info-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="info-modal-card studio-settings-card">
        <header className="info-modal-head">
          <div>
            <p className="info-modal-eyebrow">
              <Settings2 size={15} aria-hidden="true" />
              Tò He Studio
            </p>
            <h2 id="settings-modal-title">{ui.title}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="info-modal-close"
            aria-label={ui.closeAria}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="info-modal-body studio-settings-body">
          <section className="info-section">
            <h3>
              <Volume2 size={16} aria-hidden="true" />
              {ui.volumeHeading}
            </h3>
            <div className="settings-slider-list">
              {(
                [
                  ['bgm', ui.bgmVolume],
                  ['sfx', ui.sfxVolume],
                  ['voice', ui.voiceVolume],
                ] as const
              ).map(([channel, label]) => {
                const pct = Math.round(vols[channel] * 100);
                return (
                  <label key={channel} className="settings-slider-row">
                    <span>
                      <strong>{label}</strong>
                      <em>{pct}%</em>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={pct}
                      onChange={(e) => changeVolume(channel, Number(e.target.value))}
                    />
                  </label>
                );
              })}
            </div>
          </section>

          <section className="info-section">
            <h3>{ui.graphics}</h3>
            <div className="settings-seg-group" role="group" aria-label={ui.graphics}>
              {(
                [
                  ['auto', ui.graphicsAuto],
                  ['high', ui.graphicsHigh],
                  ['low', ui.graphicsLow],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={quality === id}
                  onClick={() => changeQuality(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          <label className="info-checkbox settings-toggle-row">
            <input
              type="checkbox"
              checked={reduced}
              onChange={(e) => changeReduced(e.target.checked)}
            />
            <span>{ui.reducedMotion}</span>
          </label>

          {onResetOnboarding && (
            <button
              type="button"
              className="info-btn-secondary"
              onClick={() => {
                onResetOnboarding();
                onClose();
              }}
            >
              <RotateCcw size={16} aria-hidden="true" />
              {ui.resetOnboarding}
            </button>
          )}
          <p className="info-footnote">{ui.savedNote}</p>
        </div>
      </div>
    </div>
  );
}
