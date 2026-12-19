/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Full-Screen Cozy Illustrated Game Title / Landing Screen (`LandingScreen`).
 * Follows Stitch "Lacquer & Lantern" Design System over the Nano Banana golden-hour
 * Folk Clay village artwork (`landing-village.webp`). Zero SaaS cards, zero competition text.
 */
import { motion, useReducedMotion } from 'framer-motion';
import {
  BookMarked,
  CalendarCheck,
  Check,
  Flame,
  Globe,
  Hand,
  MessageSquareHeart,
  Palette,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { UiLangMode } from '@/game/store/game-ui-store';
import {
  playGameSfx,
  playNativeVoice,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import { cn } from '@/lib/utils';

interface LandingScreenProps {
  uiLang: GameLangId;
  uiLangMode: UiLangMode;
  learningLang: GameLangId;
  muted: boolean;
  collectionCount: number;
  bestRushScore: number;
  dailyCompletedToday: boolean;
  onCycleUiLangMode: () => void;
  onSelectLearningLang: (lang: GameLangId) => void;
  onToggleMute: () => void;
  onStartPlay: () => void;
  onStartRush: () => void;
  onStartDaily: () => void;
  onStartFree: () => void;
  onOpenPhrasebook: () => void;
  onOpenFeedback: () => void;
}

export function LandingScreen({
  uiLang,
  uiLangMode,
  learningLang,
  muted,
  collectionCount,
  bestRushScore,
  dailyCompletedToday,
  onCycleUiLangMode,
  onSelectLearningLang,
  onToggleMute,
  onStartPlay,
  onStartRush,
  onStartDaily,
  onStartFree,
  onOpenPhrasebook,
  onOpenFeedback,
}: LandingScreenProps) {
  const prefersReduced = useReducedMotion();
  const ui = getUiStrings(uiLang);
  const ui6 = getUiStringsV6(uiLang);

  const handlePlay = () => {
    unlockAndStartBgm();
    playGameSfx('sfx-whistle-tote', 0.72);
    const prof = GAME_LANG_PROFILES[learningLang];
    window.setTimeout(() => {
      playNativeVoice(learningLang, prof.orderGreeting.audioKey, prof.orderGreeting.native);
    }, 320);
    onStartPlay();
  };

  const handleFree = () => {
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.7);
    onStartFree();
  };

  const handlePickLang = (lang: GameLangId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-bamboo-tap', 0.55);
    onSelectLearningLang(lang);
    const prof = GAME_LANG_PROFILES[lang];
    playNativeVoice(lang, 'base_carp', prof.bases.carp.native, { forceUnmute: true });
  };

  const uiModeBadge =
    uiLangMode === 'match'
      ? ui.uiModeAuto
      : uiLangMode === 'vi'
        ? ui.uiModeVi
        : ui.uiModeEn;

  return (
    <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#1E1008] text-[#FBDCCE] select-none">
      {/* 1. Full-Bleed Nano Banana Golden-Hour Folk Clay Village Stall Artwork */}
      <img
        src="/game-art/landing-village.webp"
        alt="Folk Clay village Tò He stall at golden hour"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* 2. Warm Storybook Radial Vignette (Stitch Lacquer & Lantern) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(30, 16, 8, 0.52) 0%, rgba(30, 16, 8, 0.34) 44%, rgba(24, 11, 4, 0.28) 74%, rgba(20, 10, 4, 0.68) 100%)',
        }}
      />

      {/* 3. Subtle Floating Golden Lantern Embers */}
      {!prefersReduced && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0.25, y: 0 }}
              animate={{
                opacity: [0.22, 0.72, 0.22],
                y: [-8, -28, -8],
                x: [0, i % 2 === 0 ? 10 : -10, 0],
              }}
              transition={{
                duration: 4.5 + i * 0.7,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.45,
              }}
              className="absolute size-2 rounded-full bg-[#FDBA49] shadow-[0_0_12px_#FDBA49]"
              style={{
                left: `${12 + i * 15}%`,
                top: `${18 + (i % 3) * 20}%`,
              }}
            />
          ))}
        </div>
      )}

      {/* 4. Minimal Floating Top-Right Carved Wood Controls (VI/EN + Sound) */}
      <header className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
        {collectionCount > 0 ? (
          <div className="teak-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#FDBA49]">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>
              {collectionCount} {ui.sculptedCountSuffix}
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="landing-phrasebook-btn"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onOpenPhrasebook();
            }}
            aria-label={ui6.phrasebookAria}
            className="teak-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#FFDDAF] sm:min-h-11 sm:px-3"
          >
            <BookMarked className="size-4 text-[#FDBA49]" aria-hidden="true" />
            <span className="hidden sm:inline">{ui6.phrasebookBtn}</span>
          </button>

          <button
            type="button"
            data-testid="landing-feedback-btn"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onOpenFeedback();
            }}
            aria-label={ui6.feedbackAria}
            className="teak-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#FFDDAF] sm:min-h-11 sm:px-3"
          >
            <MessageSquareHeart className="size-4 text-[#FDBA49]" aria-hidden="true" />
            <span className="hidden sm:inline">{ui6.feedbackBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onCycleUiLangMode();
            }}
            aria-label={ui.uiModeToggleAria}
            className="teak-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#FDBA49] sm:min-h-11 sm:px-3.5"
          >
            <Globe className="size-4" aria-hidden="true" />
            <span>{uiModeBadge}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleMute();
            }}
            aria-label={muted ? ui.unmuteAria : ui.muteAria}
            aria-pressed={muted}
            className="teak-btn inline-flex size-10 items-center justify-center rounded-xl text-[#F6EBD8] sm:size-11"
          >
            {muted ? (
              <VolumeX className="size-5 text-[#FFB4A8]" aria-hidden="true" />
            ) : (
              <Volume2 className="size-5 text-[#FDBA49]" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* 5. Centered Cozy Game Hero Stack (Stitch Lacquer & Lantern) */}
      <motion.main
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 flex w-full max-w-xl flex-col items-center px-4 text-center"
      >
        {/* Warm Lacquered Wood Title Crest Plaque */}
        <div className="lantern-crest relative mb-3 rounded-2xl border-2 border-[#FDBA49]/60 bg-[#2C1C13]/92 px-8 py-3.5 sm:px-11 sm:py-4">
          <div className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#FDBA49]/25" />
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#FDBA49] sm:text-xs">
            {ui.villageEyebrow}
          </p>
          <h1 className="font-serif text-4xl font-extrabold tracking-tight text-[#FFDDAF] drop-shadow-[0_3px_8px_rgba(20,11,6,0.9)] sm:text-6xl">
            TÒ HE
          </h1>
        </div>

        {/* Crisp 1-Line Storybook Tagline */}
        <p className="mb-3.5 max-w-md text-sm font-semibold text-[#FFF4E4] drop-shadow-[0_2px_8px_rgba(20,11,6,0.95)] sm:text-lg">
          {ui.tagline}
        </p>

        {/* 3 Warm Carved Bamboo-Wood Story Pills */}
        <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <span className="teak-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-[#F6EBD8] sm:text-xs">
            <Palette className="size-3.5 text-[#FDBA49]" aria-hidden="true" />
            <span>{ui.pillDyes}</span>
          </span>
          <span className="teak-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-[#F6EBD8] sm:text-xs">
            <Hand className="size-3.5 text-[#FDBA49]" aria-hidden="true" />
            <span>{ui.pillClay}</span>
          </span>
          <span className="teak-panel inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-[#F6EBD8] sm:text-xs">
            <Globe className="size-3.5 text-[#FDBA49]" aria-hidden="true" />
            <span>{ui.pillVoices}</span>
          </span>
        </div>

        {/* Quick 1-Tap Language Selection Ribbon (Hear sample voice immediately!) */}
        <div className="teak-panel mb-5 flex flex-col items-center gap-1.5 rounded-2xl px-3 py-2">
          <span className="text-[11px] font-bold text-[#EBBF82]">
            {ui.pickLangPrompt}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-1">
            {GAME_LANG_ORDER.map((lang) => {
              const p = GAME_LANG_PROFILES[lang];
              const active = lang === learningLang;
              return (
                <button
                  key={lang}
                  type="button"
                  data-landing-lang={lang}
                  onClick={() => handlePickLang(lang)}
                  className={cn(
                    'min-h-9 min-w-[40px] cursor-pointer rounded-xl px-2.5 font-mono text-xs font-extrabold transition-all',
                    active
                      ? 'bg-[#C93B2B] text-[#FFF4ED] shadow-[0_3px_0_#8F2418] ring-2 ring-[#FDBA49]/70'
                      : 'bg-[#1E1008]/75 text-[#E2BEB9] hover:bg-[#433127] hover:text-[#FFF4E4]',
                  )}
                >
                  {p.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Vermilion Lacquer 3D PLAY CTA + 3 Carved Wood Modes (60s Rush, Daily Craft, Free Sculpt) */}
        <div className="flex w-full max-w-md flex-col items-center gap-2.5">
          <button
            type="button"
            data-testid="landing-play-btn"
            onClick={handlePlay}
            className="lacquer-btn inline-flex min-h-14 w-full max-w-xs items-center justify-center gap-2.5 rounded-2xl px-8 font-serif text-xl font-extrabold tracking-wide text-[#FFF5EE] sm:text-2xl"
          >
            <Play className="size-6 fill-current" aria-hidden="true" />
            <span>{ui.playNowCta}</span>
          </button>

          <div className="grid w-full grid-cols-3 gap-2">
            <button
              type="button"
              data-testid="landing-rush-btn"
              onClick={() => {
                unlockAndStartBgm();
                playGameSfx('sfx-whistle-tote', 0.72);
                onStartRush();
              }}
              className="teak-btn inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold text-[#FDBA49] sm:flex-row sm:gap-1.5 sm:text-xs"
            >
              <Flame className="size-4 shrink-0 text-[#FB923C]" aria-hidden="true" />
              <span className="truncate">{ui6.rushCta}</span>
              {bestRushScore > 0 && (
                <span className="hidden rounded bg-[#180B04]/80 px-1 py-0.5 font-mono text-[9px] text-[#FFDDAF] sm:inline">
                  {bestRushScore}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="landing-daily-btn"
              onClick={() => {
                unlockAndStartBgm();
                playGameSfx('sfx-clay-pop', 0.7);
                onStartDaily();
              }}
              className="teak-btn inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold text-[#FFDDAF] sm:flex-row sm:gap-1.5 sm:text-xs"
            >
              {dailyCompletedToday ? (
                <Check className="size-4 shrink-0 text-[#86EFAC]" aria-hidden="true" />
              ) : (
                <CalendarCheck className="size-4 shrink-0 text-[#FDBA49]" aria-hidden="true" />
              )}
              <span className="truncate">{ui6.dailyCta}</span>
            </button>

            <button
              type="button"
              data-testid="landing-free-btn"
              onClick={handleFree}
              className="teak-btn inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold text-[#FDBA49] sm:flex-row sm:gap-1.5 sm:text-xs"
            >
              <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{ui.freeSculptCta}</span>
            </button>
          </div>

          <p className="mt-0.5 text-[10px] font-medium text-[#E2BEB9]/85 drop-shadow-[0_1px_4px_rgba(20,11,6,0.9)]">
            {ui6.heritageFootnote}
          </p>
        </div>
      </motion.main>
    </div>
  );
}
