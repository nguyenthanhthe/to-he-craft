'use client';

/**
 * Silent, wordless four-shot React Motion craft intro (`CraftIntroSequence`).
 *
 * - Renders four full-bleed WebP frames (knead -> mix -> shape -> lineup) using `framer-motion`.
 * - Zero visible text, logo, menu, `<video>`, `<audio>`, or `<canvas>` mounts while active.
 * - Honors `prefers-reduced-motion` with instant still cuts (no scale or pan drift).
 * - Accessible full-stage skip via pointer tap/click or keyboard (`Escape`, `Enter`, `Space`)
 *   with a screen-reader-only (`sr-only`) polite live label.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  INTRO_CROSSFADE_EASE,
  INTRO_SHOTS,
  getIntroShotFraming,
} from '@/game/data/introSequence';

export interface CraftIntroSequenceProps {
  onComplete: () => void;
}

export function CraftIntroSequence({ onComplete }: CraftIntroSequenceProps) {
  const motionReduced = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);
  const [mediaReduced, setMediaReduced] = useState(false);
  const prefersReduced = hydrated && (Boolean(motionReduced) || mediaReduced);
  const [shotIndex, setShotIndex] = useState(0);
  const [isPortrait, setIsPortrait] = useState(false);
  const completedRef = useRef(false);

  // Sync prefers-reduced-motion after hydration so SSR and first client render match cleanly.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      queueMicrotask(() => setHydrated(true));
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setHydrated(true);
      setMediaReduced(mq.matches);
    };
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  // Preload all four optimized WebP shots so crossfades never flash blank.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    for (const shot of INTRO_SHOTS) {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = shot.src;
    }
  }, []);

  // Track portrait vs landscape orientation for per-shot focal framing.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(orientation: portrait)');
    const sync = () => setIsPortrait(mq.matches);
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  // Advance shots 0 -> 1 -> 2 -> 3, then cut cleanly into the Three.js workshop.
  useEffect(() => {
    const current = INTRO_SHOTS[shotIndex];
    if (!current) {
      finishIntro();
      return;
    }
    const delayMs = prefersReduced ? current.reducedDurationMs : current.durationMs;
    const timer = window.setTimeout(() => {
      if (shotIndex + 1 < INTRO_SHOTS.length) {
        setShotIndex((prev) => prev + 1);
      } else {
        finishIntro();
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [shotIndex, prefersReduced, finishIntro]);

  // Global keyboard skip (`Escape`, `Enter`, `Space`) without needing prior focus.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' ||
        event.key === 'Enter' ||
        event.key === ' ' ||
        event.code === 'Space'
      ) {
        event.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishIntro]);

  const activeShot = INTRO_SHOTS[shotIndex] ?? INTRO_SHOTS[INTRO_SHOTS.length - 1];
  const framing = getIntroShotFraming(activeShot, isPortrait, prefersReduced);

  return (
    <main
      role="button"
      tabIndex={0}
      data-testid="craft-intro-stage"
      data-shot-id={activeShot.id}
      data-shot-index={shotIndex}
      data-orientation={isPortrait ? 'portrait' : 'landscape'}
      data-reduced-motion={prefersReduced ? 'true' : 'false'}
      aria-label="Opening craft sequence. Activate or press Escape, Enter, or Space to enter the workshop."
      onClick={finishIntro}
      className="fixed inset-0 h-[100dvh] w-full cursor-pointer overflow-hidden bg-[#FAF3E6] select-none focus:outline-none"
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {`${activeShot.srDescription} Tap or press Escape, Enter, or Space to skip to the workshop.`}
      </span>

      <AnimatePresence mode="sync" initial={false}>
        <motion.img
          key={activeShot.id}
          src={activeShot.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          initial={{
            opacity: prefersReduced ? 1 : 0,
            scale: framing.initialScale,
            objectPosition: framing.initialObjectPosition,
          }}
          animate={{
            opacity: 1,
            scale: framing.animateScale,
            objectPosition: framing.animateObjectPosition,
          }}
          exit={{
            opacity: 0,
            transition: {
              duration: framing.crossfadeSeconds,
              ease: INTRO_CROSSFADE_EASE,
            },
          }}
          transition={{
            opacity: {
              duration: framing.crossfadeSeconds,
              ease: INTRO_CROSSFADE_EASE,
            },
            scale: {
              duration: framing.motionDurationSeconds,
              ease: INTRO_CROSSFADE_EASE,
            },
            objectPosition: {
              duration: framing.motionDurationSeconds,
              ease: INTRO_CROSSFADE_EASE,
            },
          }}
          className="pointer-events-none absolute inset-0 block h-full w-full object-cover select-none will-change-transform"
        />
      </AnimatePresence>
    </main>
  );
}
