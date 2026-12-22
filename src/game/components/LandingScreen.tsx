/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Tò He Craft title screen (`LandingScreen`).
 * Daylight folk-studio look: the illustrated village stall stays the hero, with a
 * warm Dó paper menu card, honey bamboo chips and a vermilion lacquer Play CTA.
 * Every visible string comes from `getUiStrings(lang)` / `getUiStringsV6(lang)`.
 */
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  BookMarked,
  CalendarCheck,
  Check,
  Coins,
  Flame,
  Globe,
  Hand,
  Languages,
  MessageSquareHeart,
  Palette,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import {
  GLOSS_ONBOARDING_COPY,
  mapBrowserLocaleToGlossLang,
} from '@/game/data/glossLocale';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { GlossLang } from '@/game/store/game-ui-store';
import { getArtisanRank } from '@/game/engine/craftLoopEngine';
import {
  playGameSfx,
  playNativeVoice,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import { cn } from '@/lib/utils';
import { GlossLangPicker } from './GlossLangPicker';

export interface LandingScreenProps {
  lang: GameLangId;
  glossLang: GlossLang;
  glossOnboarded: boolean;
  hasHydrated: boolean;
  muted: boolean;
  collectionCount: number;
  bestRushScore: number;
  dailyCompletedToday: boolean;
  coins: number;
  onSelectLang: (lang: GameLangId) => void;
  onSelectGlossLang: (glossLang: GlossLang) => void;
  onMarkGlossOnboarded: () => void;
  onToggleMute: () => void;
  onStartPlay: () => void;
  onStartRush: () => void;
  onStartDaily: () => void;
  onStartFree: () => void;
  onOpenPhrasebook: () => void;
  onOpenFeedback: () => void;
}

/** Floating sunlit flour motes (decorative, skipped for reduced motion). */
const MOTES = [
  { left: '9%', top: '22%', size: 6 },
  { left: '24%', top: '64%', size: 4 },
  { left: '38%', top: '30%', size: 5 },
  { left: '52%', top: '18%', size: 4 },
  { left: '61%', top: '58%', size: 6 },
  { left: '17%', top: '44%', size: 3 },
] as const;

export function LandingScreen({
  lang,
  glossLang,
  glossOnboarded,
  hasHydrated,
  muted,
  collectionCount,
  bestRushScore,
  dailyCompletedToday,
  coins,
  onSelectLang,
  onSelectGlossLang,
  onMarkGlossOnboarded,
  onToggleMute,
  onStartPlay,
  onStartRush,
  onStartDaily,
  onStartFree,
  onOpenPhrasebook,
  onOpenFeedback,
}: LandingScreenProps) {
  const prefersReduced = useReducedMotion();
  const ui = getUiStrings(lang);
  const ui6 = getUiStringsV6(lang);
  const rank = getArtisanRank(coins);
  const activeProfile = GAME_LANG_PROFILES[lang];
  const todayKey = new Date().toISOString().slice(5, 10);

  // Strictly client-effect locale detection after hydration to avoid SSR/hydration mismatch.
  const [detectedBrowserGloss, setDetectedBrowserGloss] = useState<GameLangId | null>(null);
  useEffect(() => {
    if (!hasHydrated || typeof navigator === 'undefined') return;
    const rawLocale = navigator.language || navigator.languages?.[0] || '';
    const mapped = mapBrowserLocaleToGlossLang(rawLocale);
    queueMicrotask(() => setDetectedBrowserGloss(mapped));
  }, [hasHydrated]);

  const suggestedGloss: GameLangId | null =
    hasHydrated &&
    !glossOnboarded &&
    glossLang === 'off' &&
    detectedBrowserGloss &&
    detectedBrowserGloss !== lang
      ? detectedBrowserGloss
      : null;

  const handleSelectGloss = (next: GlossLang) => {
    onSelectGlossLang(next);
    if (!glossOnboarded) onMarkGlossOnboarded();
  };

  const handleAcceptSuggestedGloss = () => {
    if (!suggestedGloss) return;
    playGameSfx('sfx-bamboo-tap', 0.55);
    onSelectGlossLang(suggestedGloss);
    onMarkGlossOnboarded();
  };

  const handleDismissSuggestedGloss = () => {
    playGameSfx('sfx-bamboo-tap', 0.45);
    onSelectGlossLang('off');
    onMarkGlossOnboarded();
  };

  const handlePlay = () => {
    unlockAndStartBgm();
    playGameSfx('sfx-whistle-tote', 0.72);
    window.setTimeout(() => {
      playNativeVoice(lang, activeProfile.orderGreeting.audioKey, activeProfile.orderGreeting.native);
    }, 320);
    onStartPlay();
  };

  const handlePickLang = (next: GameLangId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-bamboo-tap', 0.55);
    onSelectLang(next);
    const prof = GAME_LANG_PROFILES[next];
    playNativeVoice(next, prof.bases.carp.audioKey, prof.bases.carp.native);
  };

  const tapUtility = (fn: () => void) => () => {
    playGameSfx('sfx-bamboo-tap', 0.5);
    fn();
  };

  return (
    <div
      lang={lang === 'kr' ? 'ko' : lang === 'jp' ? 'ja' : lang === 'cn' ? 'zh' : lang}
      className="relative h-[100dvh] w-full overflow-x-hidden overflow-y-auto bg-[#F6EEDD] text-[#1C140D] select-none"
    >
      {/* 1. Illustrated village stall artwork (hero) */}
      <img
        src="/game-art/landing-village.webp"
        alt={ui.villageEyebrow}
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-[30%_center]"
      />

      {/* 2. Warm daylight wash (light vignette, never muddy) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: [
            'linear-gradient(180deg, rgba(255, 250, 238, 0.72) 0%, rgba(255, 250, 238, 0) 16%)',
            'linear-gradient(90deg, rgba(255, 248, 232, 0) 42%, rgba(255, 246, 228, 0.42) 100%)',
            'radial-gradient(130% 90% at 50% 40%, rgba(255, 252, 244, 0) 55%, rgba(242, 226, 196, 0.5) 100%)',
          ].join(', '),
        }}
      />

      {/* 3. Sunlit flour motes */}
      {!prefersReduced && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          {MOTES.map((m, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0.3, y: 0 }}
              animate={{ opacity: [0.25, 0.85, 0.25], y: [-6, -26, -6], x: [0, i % 2 === 0 ? 8 : -8, 0] }}
              transition={{ duration: 5 + i * 0.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }}
              className="absolute rounded-full bg-[#FFF3D6] shadow-[0_0_10px_rgba(255,226,160,0.9)]"
              style={{ left: m.left, top: m.top, width: m.size, height: m.size }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 flex min-h-full flex-col">
        {/* 4. Top utility bar */}
        <header className="flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            <div
              data-testid="landing-rank-pill"
              className="paper-card inline-flex min-h-10 items-center gap-2 rounded-full py-1 pl-1.5 pr-3 text-xs font-bold"
            >
              <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F7E2B8] text-[#916033] ring-1 ring-[#D7A764]">
                <Award className="size-4" aria-hidden="true" />
              </span>
              <span className="text-[#1C140D]">{ui6.rankLabels[rank]}</span>
              <span className="h-4 w-px bg-[#DFD2B8]" aria-hidden="true" />
              <Coins className="size-3.5 text-[#B07A2E]" aria-hidden="true" />
              <span className="font-mono tabular-nums text-[#1C140D]">{coins}</span>
              <span className="hidden text-[#5B4A3A] sm:inline">{ui6.coinsShortLabel}</span>
            </div>
            {collectionCount > 0 && (
              <div className="paper-card hidden min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold sm:inline-flex">
                <Sparkles className="size-3.5 text-[#C93B2B]" aria-hidden="true" />
                <span className="font-mono tabular-nums">{collectionCount}</span>
                <span className="text-[#5B4A3A]">{ui.sculptedCountSuffix}</span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <GlossLangPicker
              lang={lang}
              glossLang={glossLang}
              onSelectGlossLang={handleSelectGloss}
              testId="landing-gloss-btn"
              variant="bamboo"
            />
            <button
              type="button"
              data-testid="landing-phrasebook-btn"
              onClick={tapUtility(onOpenPhrasebook)}
              aria-label={ui6.phrasebookAria}
              className="bamboo-chip min-h-10 px-3 text-xs sm:min-h-11"
            >
              <BookMarked className="size-4 text-[#916033]" aria-hidden="true" />
              <span className="hidden md:inline">{ui6.phrasebookBtn}</span>
            </button>
            <button
              type="button"
              data-testid="landing-feedback-btn"
              onClick={tapUtility(onOpenFeedback)}
              aria-label={ui6.feedbackAria}
              className="bamboo-chip min-h-10 px-3 text-xs sm:min-h-11"
            >
              <MessageSquareHeart className="size-4 text-[#C93B2B]" aria-hidden="true" />
              <span className="hidden md:inline">{ui6.feedbackBtn}</span>
            </button>
            <button
              type="button"
              data-testid="landing-mute-btn"
              onClick={onToggleMute}
              aria-label={muted ? ui.unmuteAria : ui.muteAria}
              aria-pressed={muted}
              className="bamboo-chip size-10 sm:size-11"
            >
              {muted ? (
                <VolumeX className="size-4.5 text-[#8F2217]" aria-hidden="true" />
              ) : (
                <Volume2 className="size-4.5 text-[#916033]" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* 5. Menu card — right column on desktop so the stall art stays visible */}
        <main className="flex flex-1 items-end justify-center px-3 pb-4 sm:px-6 lg:items-center lg:justify-end lg:pb-8 lg:pr-[5vw]">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card lantern-crest relative w-full max-w-[468px] rounded-[28px] px-5 pb-5 pt-6 sm:px-7 sm:pb-6 sm:pt-7"
          >
            {/* Bamboo binding strip */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-1.5 rounded-b-full bg-gradient-to-r from-[#D7A764] via-[#E8C48A] to-[#D7A764]"
            />

            {/* Crest */}
            <div className="relative flex flex-col items-center text-center">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#916033]">
                {ui.villageEyebrow}
              </p>
              <div className="relative inline-flex items-center gap-3">
                <h1 className="font-serif text-[52px] font-extrabold leading-none tracking-tight text-[#1C140D] sm:text-[64px]">
                  TÒ HE
                </h1>
                <span
                  aria-hidden="true"
                  className="inline-flex size-11 rotate-[-6deg] flex-col items-center justify-center rounded-lg border-2 border-[#8F2217] bg-[#C93B2B] font-serif text-[10px] font-extrabold leading-tight text-white shadow-[0_2px_0_#8F2217] sm:size-12"
                >
                  <span>CRAFT</span>
                  <span className="font-mono text-[8px] tracking-wider">CRAFT</span>
                </span>
              </div>
              <p className="mt-2 max-w-sm text-sm font-semibold leading-snug text-[#3F3024] sm:text-[15px]">
                {ui.tagline}
              </p>
              <ul className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                {[
                  { icon: Palette, label: ui.pillDyes },
                  { icon: Hand, label: ui.pillClay },
                  { icon: Globe, label: ui.pillVoices },
                ].map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="paper-inset inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#3F3024]"
                  >
                    <Icon className="size-3.5 text-[#916033]" aria-hidden="true" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Unified 7-language bar */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-baseline justify-between gap-2 px-0.5">
                <span id="landing-lang-label" className="text-xs font-bold text-[#5B4A3A]">
                  {ui.pickLangPrompt}
                </span>
                <span className="truncate text-xs font-bold text-[#1C140D]">{activeProfile.nameNative}</span>
              </div>
              <div
                role="radiogroup"
                aria-labelledby="landing-lang-label"
                className="paper-inset grid grid-cols-7 gap-1 rounded-2xl p-1"
              >
                {GAME_LANG_ORDER.map((code) => {
                  const p = GAME_LANG_PROFILES[code];
                  const active = code === lang;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={p.nameNative}
                      title={p.nameNative}
                      data-landing-lang={code}
                      onClick={() => handlePickLang(code)}
                      className={cn(
                        'min-h-10 cursor-pointer rounded-xl font-mono text-xs font-extrabold transition-[background-color,color,box-shadow,transform] duration-150 active:translate-y-px',
                        active
                          ? 'bg-[#1C140D] text-[#FFFDF8] shadow-[0_2px_0_#000,0_0_0_2px_#D7A764]'
                          : 'text-[#5B4A3A] hover:bg-[#FFFDF8] hover:text-[#1C140D] hover:shadow-[0_1px_0_#CBB896]',
                      )}
                    >
                      {p.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Non-blocking, one-tap native gloss onboarding prompt (client-only after hydration) */}
            {suggestedGloss && (
              <div
                role="region"
                aria-label={GLOSS_ONBOARDING_COPY[suggestedGloss].menuTitle}
                data-testid="gloss-onboarding-banner"
                className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#D7A764] bg-[#FFF8E8] px-3 py-2 text-left shadow-[0_2px_0_#DFD2B8]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F7E2B8] text-[#916033]">
                    <Languages className="size-3.5" aria-hidden="true" />
                  </span>
                  <p className="min-w-0 text-[11.5px] font-bold leading-snug text-[#1C140D]">
                    {GLOSS_ONBOARDING_COPY[suggestedGloss].prompt}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    data-testid="gloss-onboarding-accept"
                    onClick={handleAcceptSuggestedGloss}
                    className="inline-flex min-h-8 cursor-pointer items-center rounded-xl bg-[#1C140D] px-2.5 text-[11px] font-extrabold text-[#FFFDF8] transition-transform active:scale-95"
                  >
                    {GLOSS_ONBOARDING_COPY[suggestedGloss].acceptBtn}
                  </button>
                  <button
                    type="button"
                    data-testid="gloss-onboarding-dismiss"
                    onClick={handleDismissSuggestedGloss}
                    aria-label={GLOSS_ONBOARDING_COPY[suggestedGloss].dismissBtn}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-xl border border-[#DFD2B8] bg-[#FFFDF8] text-[#5B4A3A] hover:bg-[#F3E7D0]"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Primary Play CTA */}
            <button
              type="button"
              data-testid="landing-play-btn"
              onClick={handlePlay}
              className="lacquer-btn mt-5 inline-flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl px-8 font-serif text-2xl font-extrabold tracking-wide"
            >
              <Play className="size-6 fill-current" aria-hidden="true" />
              <span>{ui.playNowCta}</span>
            </button>

            {/* Three mode cards */}
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <ModeCard
                testId="landing-rush-btn"
                icon={<Flame className="size-4.5" aria-hidden="true" />}
                iconClass="bg-[#FDE3D4] text-[#C2410C] ring-[#F4B58F]"
                title={ui6.rushCta}
                sub={bestRushScore > 0 ? `${ui6.rushBestLabel} ${bestRushScore}` : ui6.rushMatchHint}
                onClick={() => {
                  unlockAndStartBgm();
                  playGameSfx('sfx-whistle-tote', 0.72);
                  onStartRush();
                }}
              />
              <ModeCard
                testId="landing-daily-btn"
                icon={
                  dailyCompletedToday ? (
                    <Check className="size-4.5" aria-hidden="true" />
                  ) : (
                    <CalendarCheck className="size-4.5" aria-hidden="true" />
                  )
                }
                iconClass={
                  dailyCompletedToday
                    ? 'bg-[#DCF2E3] text-[#15803D] ring-[#9BD3AE]'
                    : 'bg-[#E2E9FB] text-[#1D4ED8] ring-[#A9BDF0]'
                }
                title={ui6.dailyCta}
                sub={dailyCompletedToday ? ui6.dailyDoneBadge : ui6.dailyTitle(todayKey)}
                done={dailyCompletedToday}
                onClick={() => {
                  unlockAndStartBgm();
                  playGameSfx('sfx-clay-pop', 0.7);
                  onStartDaily();
                }}
              />
              <ModeCard
                testId="landing-free-btn"
                icon={<Sparkles className="size-4.5" aria-hidden="true" />}
                iconClass="bg-[#F7E2B8] text-[#916033] ring-[#D7A764]"
                title={ui.freeSculptCta}
                sub={ui.pillClay}
                onClick={() => {
                  unlockAndStartBgm();
                  playGameSfx('sfx-clay-pop', 0.7);
                  onStartFree();
                }}
              />
            </div>

            <p className="mt-3.5 text-center text-[11px] font-medium text-[#5B4A3A]">
              {ui6.heritageFootnote}
            </p>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

function ModeCard({
  testId,
  icon,
  iconClass,
  title,
  sub,
  done = false,
  onClick,
}: {
  testId: string;
  icon: React.ReactNode;
  iconClass: string;
  title: string;
  sub: string;
  done?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className="teak-btn group relative flex min-h-[92px] min-w-0 flex-col items-center justify-start gap-1.5 rounded-2xl px-1.5 pb-2 pt-2.5 text-center"
    >
      <span className={cn('inline-flex size-9 items-center justify-center rounded-full ring-1', iconClass)}>
        {icon}
      </span>
      <span className="line-clamp-1 w-full text-[13px] font-extrabold leading-tight text-[#1C140D]">{title}</span>
      <span
        className={cn(
          'line-clamp-2 w-full text-[10.5px] font-semibold leading-tight',
          done ? 'text-[#15803D]' : 'text-[#5B4A3A]',
        )}
      >
        {sub}
      </span>
    </button>
  );
}
