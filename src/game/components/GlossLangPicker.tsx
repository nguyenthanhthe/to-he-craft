'use client';

/**
 * Compact header gloss language selector (`Off` + all 7 `GAME_LANG_ORDER` languages).
 * Replaces the legacy 3-state VI/EN/Off cycle button in both `LandingScreen` and `GameStallScreen`.
 */
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import { GLOSS_ONBOARDING_COPY } from '@/game/data/glossLocale';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { GlossLang } from '@/game/store/game-ui-store';
import { playGameSfx } from '@/game/audio/soundEngine';
import { cn } from '@/lib/utils';

export interface GlossLangPickerProps {
  lang: GameLangId;
  glossLang: GlossLang;
  onSelectGlossLang: (next: GlossLang) => void;
  testId: string;
  variant?: 'bamboo' | 'teak';
}

export function GlossLangPicker({
  lang,
  glossLang,
  onSelectGlossLang,
  testId,
  variant = 'bamboo',
}: GlossLangPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const ui6 = getUiStringsV6(lang);
  const copy = GLOSS_ONBOARDING_COPY[lang];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeProfile = glossLang === 'off' ? null : GAME_LANG_PROFILES[glossLang];
  const buttonLabel = activeProfile
    ? `${activeProfile.code} · ${activeProfile.nameNative}`
    : ui6.glossOffLabel;

  const handlePick = (next: GlossLang) => {
    playGameSfx('sfx-bamboo-tap', 0.5);
    onSelectGlossLang(next);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        data-testid={testId}
        onClick={() => {
          playGameSfx('sfx-bamboo-tap', 0.45);
          setOpen((v) => !v);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${ui6.glossToggleAria}: ${buttonLabel}`}
        className={cn(
          variant === 'bamboo'
            ? 'bamboo-chip min-h-10 gap-1.5 px-2.5 text-xs sm:min-h-11 sm:px-3'
            : 'teak-btn inline-flex min-h-9 items-center gap-1 rounded-xl px-2 text-[11px] font-bold sm:min-h-10',
          glossLang !== 'off' && 'is-active',
        )}
      >
        <Languages
          className={cn(
            'size-4 shrink-0',
            variant === 'bamboo' ? 'text-[#916033]' : '',
          )}
          aria-hidden="true"
        />
        <span className="hidden max-w-[110px] truncate sm:inline">{buttonLabel}</span>
        <span className="font-mono sm:hidden">
          {activeProfile ? activeProfile.code : '—'}
        </span>
        <ChevronDown
          className={cn(
            'size-3 shrink-0 opacity-70 transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={copy.menuTitle}
          data-testid={`${testId}-menu`}
          className="paper-card absolute right-0 top-[calc(100%+6px)] z-50 w-48 rounded-2xl p-1.5 text-[#1C140D] shadow-xl"
        >
          <div className="px-2.5 pb-1 pt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
            {copy.menuTitle}
          </div>

          <button
            type="button"
            role="menuitemradio"
            aria-checked={glossLang === 'off'}
            data-gloss-option="off"
            onClick={() => handlePick('off')}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors',
              glossLang === 'off'
                ? 'bg-[#1C140D] text-[#FFFDF8]'
                : 'text-[#3F3024] hover:bg-[#F3E7D0]',
            )}
          >
            <span className="truncate">{copy.offOption}</span>
            {glossLang === 'off' && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
          </button>

          <div className="my-1 h-px bg-[#DFD2B8]" role="separator" />

          {GAME_LANG_ORDER.map((code) => {
            const p = GAME_LANG_PROFILES[code];
            const selected = glossLang === code;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                data-gloss-option={code}
                onClick={() => handlePick(code)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors',
                  selected
                    ? 'bg-[#1C140D] text-[#FFFDF8]'
                    : 'text-[#3F3024] hover:bg-[#F3E7D0]',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      'w-6 shrink-0 font-mono text-[10px] font-extrabold',
                      selected ? 'text-[#F7E2B8]' : 'text-[#916033]',
                    )}
                  >
                    {p.code}
                  </span>
                  <span className="truncate">{p.nameNative}</span>
                </span>
                {selected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
