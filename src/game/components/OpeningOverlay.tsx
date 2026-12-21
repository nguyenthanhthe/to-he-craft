'use client';

/**
 * Real-time 3D/2D Stall Opening Overlay (`OpeningOverlay`).
 *
 * Anchored cleanly over the persistent live `GameBenchCanvas` from `t = 0.0s`:
 *  - Immediate `Play` and `Skip` controls (>= 44x44 CSS px, >= 4.5:1 contrast, WCAG 2.5.3/2.5.8).
 *  - Compact 7-language switcher and `Free Sculpt` entry without obscuring the stall center.
 *  - Gesture-gated sound toggle (silent by default until user interacts).
 */
import { Play, SkipForward, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { GAME_LANG_ORDER, GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { OPENING_DURATION_SEC, type OpeningShotId } from '@/game/engine/openingStoryboard';
import { cn } from '@/lib/utils';

export interface OpeningOverlayProps {
  lang: GameLangId;
  shot: OpeningShotId;
  elapsedSec: number;
  hudOpacity: number;
  reducedMotion: boolean;
  soundActive: boolean;
  onPlay: () => void;
  onSkip: () => void;
  onSelectLang: (next: GameLangId) => void;
  onStartFree: () => void;
  onToggleAudio: () => void;
}

export function OpeningOverlay({
  lang,
  shot,
  elapsedSec,
  hudOpacity,
  reducedMotion,
  soundActive,
  onPlay,
  onSkip,
  onSelectLang,
  onStartFree,
  onToggleAudio,
}: OpeningOverlayProps) {
  const ui = getUiStrings(lang);
  const overlayOpacity = Math.max(0, 1 - hudOpacity * 1.15);

  return (
    <div
      data-testid="opening-overlay"
      data-opening-shot={shot}
      style={{ opacity: overlayOpacity }}
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5 transition-opacity duration-200"
    >
      {/* Top safe-area bar: localized title eyebrow on left, controls in top-right */}
      <header className="flex flex-nowrap items-center justify-between gap-2">
        {/* Title eyebrow badge */}
        <div className="pointer-events-auto inline-flex min-w-0 items-center gap-2 rounded-2xl border border-[#DFD2B8] bg-[#FFFDF8]/95 px-2.5 py-1.5 text-[#1C140D] shadow-[0_3px_0_#CBB896] sm:gap-2.5 sm:px-3.5 sm:py-2">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 rotate-[-5deg] items-center justify-center rounded-lg border border-[#8F2217] bg-[#C93B2B] font-serif text-[9px] font-extrabold text-white shadow-[0_2px_0_#8F2217]"
          >
            TÒ HE
          </span>
          <div className="min-w-0 leading-tight">
            <p className="hidden truncate text-[10px] font-bold uppercase tracking-[0.16em] text-[#7C4D22] sm:block">
              {ui.villageEyebrow}
            </p>
            <h1 className="truncate font-serif text-sm font-extrabold tracking-tight text-[#1C140D] sm:text-lg">
              TÒ HE CRAFT
            </h1>
          </div>
        </div>

        {/* Top-right safe area: Audio toggle + Skip button (both >= 44x44px) */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="opening-audio-btn"
            onClick={onToggleAudio}
            aria-label={soundActive ? ui.openingAudioOffAria : ui.openingAudioOnAria}
            aria-pressed={soundActive}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#CBB896] bg-[#FFFDF8]/95 px-2.5 text-[#1C140D] shadow-[0_2px_0_#CBB896] transition-transform hover:bg-[#FAF6EE] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {soundActive ? (
              <Volume2 className="size-5 text-[#1C140D]" aria-hidden="true" />
            ) : (
              <VolumeX className="size-5 text-[#8F2217]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid="opening-skip-btn"
            onClick={onSkip}
            className="inline-flex min-h-[44px] min-w-[72px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CBB896] bg-[#FFFDF8]/95 px-3.5 text-sm font-extrabold text-[#1C140D] shadow-[0_2px_0_#CBB896] transition-transform hover:bg-[#FAF6EE] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <span>{ui.openingSkipCta}</span>
            <SkipForward className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Bottom safe-area bar: Play CTA + Free Sculpt + compact 7-language picker + shot progress */}
      <footer className="flex flex-col items-center gap-2.5 pb-1 sm:pb-2">
        {/* Primary Play CTA + Free Sculpt shortcut */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            data-testid="opening-play-btn"
            onClick={onPlay}
            className="lacquer-btn inline-flex min-h-[48px] min-w-[148px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 font-serif text-lg font-extrabold tracking-wide text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <Play className="size-5 fill-current" aria-hidden="true" />
            <span>{ui.openingPlayCta}</span>
          </button>

          <button
            type="button"
            data-testid="opening-free-btn"
            onClick={onStartFree}
            className="inline-flex min-h-[48px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#CBB896] bg-[#FFFDF8]/95 px-4 text-sm font-extrabold text-[#1C140D] shadow-[0_2px_0_#CBB896] transition-transform hover:bg-[#FAF6EE] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <Sparkles className="size-4 text-[#7C4D22]" aria-hidden="true" />
            <span>{ui.freeSculptCta}</span>
          </button>
        </div>

        {/* Compact 7-language bar (preserves instant language selection without blocking stall view) */}
        <div
          role="radiogroup"
          aria-label={ui.learningLangAria}
          className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#DFD2B8] bg-[#FFFDF8]/95 p-1 shadow-[0_2px_0_#CBB896]"
        >
          {GAME_LANG_ORDER.map((code) => {
            const profile = GAME_LANG_PROFILES[code];
            const active = code === lang;
            return (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={profile.nameNative}
                title={profile.nameNative}
                data-opening-lang={code}
                onClick={() => onSelectLang(code)}
                className={cn(
                  'min-h-[36px] min-w-[38px] cursor-pointer rounded-xl px-2 font-mono text-xs font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8]',
                  active
                    ? 'bg-[#1C140D] text-[#FFFDF8]'
                    : 'text-[#3F3024] hover:bg-[#F3E7D0] hover:text-[#1C140D]',
                )}
              >
                {profile.code}
              </button>
            );
          })}
        </div>

        {/* 4-shot storyboard progress indicator (hidden under reduced motion) */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="grid w-full max-w-[240px] grid-cols-4 gap-1.5 px-2"
          >
            {[0, 1, 2, 3].map((idx) => {
              const segStart = idx * (OPENING_DURATION_SEC / 4);
              const segDur = OPENING_DURATION_SEC / 4;
              const fill = Math.max(0, Math.min(1, (elapsedSec - segStart) / segDur));
              return (
                <div
                  key={idx}
                  className="h-1.5 overflow-hidden rounded-full bg-[#1C140D]/20 backdrop-blur-[1px]"
                >
                  <div
                    className="h-full rounded-full bg-[#C93B2B]"
                    style={{ width: `${Math.round(fill * 100)}%` }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </footer>
    </div>
  );
}
