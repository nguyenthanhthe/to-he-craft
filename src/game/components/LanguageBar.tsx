'use client';

import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import { cn } from '@/lib/utils';

export type LanguageBarVariant = 'stall' | 'landing' | 'phrasebook';

export interface LanguageBarProps {
  value: GameLangId;
  onChange: (lang: GameLangId) => void;
  variant: LanguageBarVariant;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
}

function toBcp47Lang(id: GameLangId): string {
  if (id === 'kr') return 'ko';
  if (id === 'jp') return 'ja';
  if (id === 'cn') return 'zh';
  return id;
}

/**
 * Shared 7-language selector bar (EN, KR, JP, FR, CN, RU, VI).
 * Renders the visible language code first followed by a `.sr-only` native name
 * instead of an `aria-label` override, satisfying WCAG 2.2 SC 2.5.3 (G208).
 */
export function LanguageBar({
  value,
  onChange,
  variant,
  ariaLabel,
  ariaLabelledBy,
  className,
}: LanguageBarProps) {
  if (variant === 'stall') {
    return (
      <nav
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={cn(
          'no-scrollbar order-last flex w-full min-w-0 items-center justify-between gap-0.5 overflow-x-auto rounded-full border border-[#DFD2B8] bg-[#FFFDF8]/92 p-0.5 lg:order-none lg:mx-auto lg:w-auto',
          className,
        )}
      >
        {GAME_LANG_ORDER.map((l) => {
          const p = GAME_LANG_PROFILES[l];
          const active = l === value;
          return (
            <button
              key={l}
              type="button"
              data-lang-id={l}
              lang={toBcp47Lang(p.id)}
              title={p.nameNative}
              onClick={() => onChange(l)}
              aria-pressed={active}
              className={cn(
                'min-h-8 flex-1 shrink-0 cursor-pointer rounded-full px-2 font-mono text-[11px] font-extrabold transition-all sm:px-2.5 sm:text-xs lg:flex-none',
                active
                  ? 'bg-[#C93B2B] text-white shadow-[0_2px_0_#8F2217]'
                  : 'text-[#5C4A38] hover:bg-[#F3E7D0] hover:text-[#1C140D]',
              )}
            >
              {p.code}
              <span className="sr-only">{` ${p.nameNative}`}</span>
            </button>
          );
        })}
      </nav>
    );
  }

  const isLanding = variant === 'landing';

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn('paper-inset grid grid-cols-7 gap-1 rounded-2xl p-1', className)}
    >
      {GAME_LANG_ORDER.map((code) => {
        const p = GAME_LANG_PROFILES[code];
        const active = code === value;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            lang={toBcp47Lang(p.id)}
            title={p.nameNative}
            data-landing-lang={isLanding ? code : undefined}
            onClick={() => onChange(code)}
            className={cn(
              isLanding
                ? 'min-h-10 cursor-pointer rounded-xl font-mono text-xs font-extrabold transition-[background-color,color,box-shadow,transform] duration-150 active:translate-y-px'
                : 'min-h-9 cursor-pointer rounded-xl font-mono text-[11px] font-extrabold transition-colors',
              active
                ? isLanding
                  ? 'bg-[#1C140D] text-[#FFFDF8] shadow-[0_2px_0_#000,0_0_0_2px_#D7A764]'
                  : 'bg-[#1C140D] text-[#FFFDF8] shadow-[0_0_0_2px_#D7A764]'
                : isLanding
                  ? 'text-[#5B4A3A] hover:bg-[#FFFDF8] hover:text-[#1C140D] hover:shadow-[0_1px_0_#CBB896]'
                  : 'text-[#5B4A3A] hover:bg-[#FFFDF8] hover:text-[#1C140D]',
            )}
          >
            {p.code}
            <span className="sr-only">{` ${p.nameNative}`}</span>
          </button>
        );
      })}
    </div>
  );
}
