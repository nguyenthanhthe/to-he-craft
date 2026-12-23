'use client';

import { useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { playGameSfx } from '@/game/audio/soundEngine';
import type { StudioLang } from './copy';
import { getStudioUi } from './studioI18n';

export const ONBOARDING_STORAGE_KEY = 'tohe_onboarded_v1';

export function isOnboarded(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return true;
  }
}

export function setOnboarded(value: boolean): void {
  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, String(value));
  } catch {}
}

export function StudioOnboarding({
  open,
  lang,
  onDone,
}: {
  open: boolean;
  lang: StudioLang;
  onDone: () => void;
}) {
  const ui = getStudioUi(lang).onboarding;
  const [step, setStep] = useState(0);

  if (!open) return null;
  const current = ui.steps[step] ?? ui.steps[0];
  const isLast = step >= ui.steps.length - 1;

  function dismiss() {
    setOnboarded(true);
    playGameSfx('sfx-bamboo-tap', 0.3);
    onDone();
  }

  function advance() {
    playGameSfx('sfx-bamboo-tap', 0.28);
    if (isLast) dismiss();
    else setStep((s) => s + 1);
  }

  return (
    <aside className="studio-onboarding-toast" role="dialog" aria-label={current.title}>
      <div className="studio-onboarding-head">
        <span className="studio-onboarding-badge">
          <Sparkles size={14} aria-hidden="true" />
          {`${step + 1} / ${ui.steps.length}`}
        </span>
        <button type="button" className="studio-onboarding-skip" onClick={dismiss} aria-label={ui.skip}>
          <X size={16} aria-hidden="true" />
          <span>{ui.skip}</span>
        </button>
      </div>
      <h3>{current.title}</h3>
      <p>{current.body}</p>
      <div className="studio-onboarding-foot">
        <span className="studio-onboarding-dots" aria-hidden="true">
          {ui.steps.map((s, i) => (
            <i key={s.title} data-active={i === step} />
          ))}
        </span>
        <button type="button" className="studio-onboarding-next" onClick={advance}>
          {isLast ? ui.done : ui.next}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
