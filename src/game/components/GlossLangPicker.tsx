'use client';

/**
 * Compact, keyboard-accessible Gloss Language Selector Popover (`GlossLangPicker`).
 *
 * Allows learners on mobile and desktop headers to choose `Off` or any of the
 * 7 supported languages (`EN`, `KR`, `JP`, `FR`, `CN`, `RU`, `VI`) with native names.
 * Meets >=40px touch target guidelines, manages `aria-expanded`, supports Escape and
 * outside-click dismissal, and keyboard Arrow/Home/End navigation.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
  type GlossLang,
} from '@/game/data/lexicon';
import { formatGlossLabel, getUiStringsV6 } from '@/game/data/uiStringsV6';
import { playGameSfx } from '@/game/audio/soundEngine';
import { cn } from '@/lib/utils';

export interface GlossLangPickerProps {
  lang: GameLangId;
  glossLang: GlossLang;
  onSelectGlossLang: (next: GlossLang) => void;
  variant?: 'landing' | 'stall';
  buttonTestId?: string;
}

const ALL_GLOSS_OPTIONS: readonly GlossLang[] = ['off', ...GAME_LANG_ORDER];

export function GlossLangPicker({
  lang,
  glossLang,
  onSelectGlossLang,
  variant = 'stall',
  buttonTestId = 'gloss-toggle',
}: GlossLangPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  const ui6 = getUiStringsV6(lang);
  const glossLabel = formatGlossLabel(lang, glossLang);

  // Close on Escape (returning focus to trigger) or click outside.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const root = containerRef.current;
      if (root && !root.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  // Focus active option when popover opens.
  useEffect(() => {
    if (!open) return;
    const activeIdx = Math.max(0, ALL_GLOSS_OPTIONS.indexOf(glossLang));
    const raf = window.requestAnimationFrame(() => {
      optionRefs.current[activeIdx]?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, glossLang]);

  const handleToggle = () => {
    playGameSfx('sfx-bamboo-tap', 0.5);
    setOpen((prev) => !prev);
  };

  const handleSelect = (next: GlossLang) => {
    playGameSfx('sfx-bamboo-tap', 0.5);
    onSelectGlossLang(next);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleOptionKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const count = ALL_GLOSS_OPTIONS.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      optionRefs.current[(idx + 1) % count]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      optionRefs.current[(idx - 1 + count) % count]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      optionRefs.current[count - 1]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const triggerClass =
    variant === 'landing'
      ? cn(
          'bamboo-chip min-h-10 px-2.5 text-xs sm:min-h-11 sm:px-3',
          glossLang !== 'off' && 'is-active',
        )
      : cn(
          'teak-btn inline-flex min-h-10 items-center gap-1 rounded-xl px-2 text-[11px] font-bold',
          glossLang !== 'off' && 'is-active',
        );

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        data-testid={buttonTestId}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={`${ui6.glossToggleAria}: ${glossLabel}`}
        className={triggerClass}
      >
        <Languages
          className={cn('size-4 shrink-0', variant === 'landing' && 'text-[#916033]')}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{glossLabel}</span>
        <span className="font-mono sm:hidden">
          {glossLang === 'off' ? '—' : GAME_LANG_PROFILES[glossLang].code}
        </span>
        <ChevronDown
          className={cn('size-3.5 shrink-0 opacity-70 transition-transform duration-150', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ui6.glossToggleAria}
          data-testid="gloss-picker-popover"
          className="absolute right-0 top-full z-50 mt-1.5 w-52 max-w-[calc(100vw-1rem)] rounded-2xl border border-[#DFD2B8] bg-[#FFFDF8] p-1.5 text-[#1C140D] shadow-[0_12px_28px_-8px_rgba(42,28,16,0.28),0_2px_0_#CBB896]"
        >
          {ALL_GLOSS_OPTIONS.map((opt, idx) => {
            const selected = opt === glossLang;
            const prof = opt === 'off' ? null : GAME_LANG_PROFILES[opt];
            const isSameAsTarget = opt !== 'off' && opt === lang;
            return (
              <button
                key={opt}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={selected}
                data-gloss-option={opt}
                lang={
                  prof
                    ? prof.id === 'kr'
                      ? 'ko'
                      : prof.id === 'jp'
                        ? 'ja'
                        : prof.id === 'cn'
                          ? 'zh'
                          : prof.id
                    : undefined
                }
                onClick={() => handleSelect(opt)}
                onKeyDown={(e) => handleOptionKeyDown(e, idx)}
                className={cn(
                  'flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C93B2B]',
                  selected
                    ? 'bg-[#1C140D] text-[#FFFDF8]'
                    : 'text-[#1C140D] hover:bg-[#F3E7D0]',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex w-7 shrink-0 items-center justify-center rounded-md px-1 py-0.5 font-mono text-[10px] font-extrabold',
                      selected
                        ? 'bg-[#D7A764] text-[#1C140D]'
                        : 'bg-[#F3E7D0] text-[#5B4A3A]',
                    )}
                  >
                    {prof ? prof.code : '—'}
                  </span>
                  <span className={cn('truncate', isSameAsTarget && !selected && 'text-[#7A6652]')}>
                    {prof ? prof.nameNative : ui6.glossOffLabel}
                  </span>
                </span>
                {selected && <Check className="size-4 shrink-0 text-[#D7A764]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
