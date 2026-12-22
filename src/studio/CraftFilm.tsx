'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { unlockAndStartBgm } from '@/game/audio/soundEngine';

const noopSubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

// The pinch lands on the same central point as the kneading hand. Give the
// two rooster shots a longer still tail before cutting away.
export const CRAFT_FILM_SHOTS = [
  { file: 'shot_01_white_dough', ms: 1450, move: 1.4, from: 1, to: 1.028, crossfade: 0.42 },
  { file: 'shot_02_vermilion_gold_pinch', ms: 1350, move: 1.25, from: 1.008, to: 1.03, crossfade: 0.42 },
  { file: 'shot_03_rooster_on_stick', ms: 2050, move: 1.45, from: 1, to: 1.024, crossfade: 0.48 },
  { file: 'shot_04_finished_rooster_lineup', ms: 2450, move: 1.6, from: 1.026, to: 1, crossfade: 0.52 },
] as const;

function src(index: number, portrait: boolean) {
  return `/stitch/${CRAFT_FILM_SHOTS[index].file}_${portrait ? '9x16' : '16x9'}.avif`;
}

export function CraftFilm({
  onFinish,
  skipLabel,
}: {
  onFinish: () => void;
  skipLabel: string;
}) {
  const reducedMotionPref = useReducedMotion();
  // Keep SSR & initial client hydration deterministic before honoring prefers-reduced-motion.
  const hydrated = useSyncExternalStore(noopSubscribe, getClientHydrated, getServerHydrated);
  const reduced = hydrated && Boolean(reducedMotionPref);
  const [active, setActive] = useState(-1);
  const staged = useRef<HTMLImageElement>(null);
  const finishedRef = useRef(false);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  }, [onFinish]);

  const handleUserSkip = useCallback(() => {
    // Unlock mobile Web Audio inside the user's tap/keypress gesture before transitioning.
    unlockAndStartBgm();
    finishOnce();
  }, [finishOnce]);

  useEffect(() => {
    function skip(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (['Escape', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        handleUserSkip();
      }
    }
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [handleUserSkip]);

  useEffect(() => {
    // The next picture downloads during the hold. Decode that very DOM node
    // at the cut, keeping the old frame visible until the replacement is ready.
    const image = staged.current;
    let live = true;
    const hold = CRAFT_FILM_SHOTS[active]?.ms ?? 0;
    const deadline = window.setTimeout(finishOnce, hold + 4500);
    const cut = window.setTimeout(async () => {
      if (!image) return finishOnce();
      try {
        await image.decode();
        if (live) setActive(active + 1);
      } catch {
        if (live) finishOnce();
      }
    }, hold);
    return () => {
      live = false;
      window.clearTimeout(deadline);
      window.clearTimeout(cut);
    };
  }, [active, finishOnce]);

  const currentIndex = active < 0 ? 0 : active;
  const nextIndex = active + 1;
  const currentShot = CRAFT_FILM_SHOTS[currentIndex];
  const nextShot = nextIndex < CRAFT_FILM_SHOTS.length ? CRAFT_FILM_SHOTS[nextIndex] : null;

  return (
    <button
      type="button"
      className="stitch-film"
      aria-label={skipLabel}
      aria-keyshortcuts="Escape Enter Space"
      onClick={handleUserSkip}
    >
      <link rel="preload" as="image" media="(orientation: portrait)" href={src(0, true)} />
      <link rel="preload" as="image" media="(orientation: landscape)" href={src(0, false)} />

      {/* Active visible frame with smooth Motion crossfade & subtle Ken Burns drift */}
      <AnimatePresence mode="sync" initial={false}>
        {currentShot && (
          <motion.span
            key={currentShot.file}
            data-shot={currentIndex + 1}
            aria-hidden="true"
            className="stitch-frame"
            initial={{ opacity: active <= 0 ? 1 : 0, scale: reduced ? 1 : currentShot.from }}
            animate={{
              opacity: 1,
              scale: reduced ? 1 : active >= 0 ? currentShot.to : currentShot.from,
            }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: reduced ? 0 : currentShot.crossfade, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: reduced ? 0 : currentShot.move, ease: 'easeOut' },
            }}
          >
            <picture>
              <source media="(orientation: portrait)" srcSet={src(currentIndex, true)} />
              {/* Native picture selection for the static export, with the exact AVIF derivatives. */}
              <img
                ref={active < 0 ? staged : null}
                src={src(currentIndex, false)}
                alt=""
                draggable={false}
                fetchPriority={currentIndex === 0 ? 'high' : 'auto'}
                onError={finishOnce}
              />
            </picture>
          </motion.span>
        )}
      </AnimatePresence>

      {/* Hidden pre-decode node for the upcoming shot so cuts never flash blank */}
      {nextShot && active >= 0 && (
        <span
          key={`stage-${nextShot.file}`}
          data-shot={nextIndex + 1}
          aria-hidden="true"
          className="stitch-frame stitch-frame-staged"
        >
          <picture>
            <source media="(orientation: portrait)" srcSet={src(nextIndex, true)} />
            <img
              ref={staged}
              src={src(nextIndex, false)}
              alt=""
              draggable={false}
              fetchPriority="auto"
              onError={finishOnce}
            />
          </picture>
        </span>
      )}

      {/* Subtle tactile progress dots + unobtrusive skip hint */}
      <span className="stitch-film-hud" aria-hidden="true">
        <span className="stitch-film-dots">
          {CRAFT_FILM_SHOTS.map((shot, idx) => (
            <span
              key={shot.file}
              className={idx === currentIndex ? 'stitch-film-dot is-active' : 'stitch-film-dot'}
            />
          ))}
        </span>
        <span className="stitch-film-skip-pill">{skipLabel}</span>
      </span>
    </button>
  );
}
