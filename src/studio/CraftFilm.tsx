'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CarpPrint } from './CarpPrint';
import { isMusicRequested, playGameSfx, unlockAndStartBgm } from '@/game/audio/soundEngine';

const noopSubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export const CRAFT_FILM_SHOTS = [
  { file: 'village', ms: 2100, from: 1, to: 1.12, focus: '36% 48%' },
  { file: 'artisan', ms: 1650, from: 2.35, to: 2, focus: '18% 24%' },
  { file: 'trays', ms: 1700, from: 1.17, to: 1, focus: '43% 60%' },
  { file: 'hands', ms: 1950, from: 1, to: 1.38, focus: '43% 65%' },
  { file: 'trays', ms: 1650, from: 2.35, to: 2.8, focus: '96% 84%' },
  { file: 'artisan', ms: 1650, from: 2.32, to: 2.06, focus: '53% 19%' },
  { file: 'artisan', ms: 1600, from: 2.7, to: 3.12, focus: '60% 54%' },
  { file: 'artisan', ms: 5800, from: 1.48, to: 1, focus: '56% 56%' },
] as const;

// Track the light in painting coordinates so the camera and glints move together.
const glints: Record<number, [number, number][]> = {
  3: [[38, 73], [43, 70], [48, 64], [53, 56]],
  4: [[79, 77], [81, 73], [83, 68], [85, 65]],
  5: [[55, 45], [54, 40], [52, 33], [55, 33]],
  6: [[51, 59], [54, 54], [57, 51], [59, 49]],
};

function LightTrail({ points }: { points: [number, number][] }) {
  return points.map((_, i) => (
    <motion.span key={i} className="film-spark"
      style={{ left: points[0][0] + '%', top: points[0][1] + '%' }}
      initial={{ opacity: 0 }}
      animate={{
        // Translate relative to the 3.8%-wide spark, keeping each frame off the layout path.
        x: points.map(([x]) => (x - points[0][0]) * 100 / 3.8 + '%'),
        y: points.map(([, y]) => (y - points[0][1]) * 100 / 3.8 * 768 / 1376 + '%'),
        opacity: [0, .96, .8, 0], scale: [0, 1.25, .85, .2].map(s => s / (1 + i)),
      }}
      transition={{ duration: 1.1, delay: .26 + i * .085, ease: 'easeInOut' }}
    />
  ));
}

const DISSOLVE = .52;
const finale = CRAFT_FILM_SHOTS.length - 1;

function src(index: number) {
  return `/art/stitch-${CRAFT_FILM_SHOTS[index].file}.avif`;
}

const story = [
  ['Ngày hội, tôi theo bà ra đình.', 'Grandma took me to the village fair.'],
  ['Bà vê bột gạo trong lòng tay.', 'She rolled rice dough in her palm.'],
  ['Một cái đuôi, hai chiếc vây…', 'A tail, two fins…'],
  ['Tôi nặn thêm chiếc nón cho cá.', 'I made a little hat for the carp.'],
];

function RiverLight({ reduced }: { reduced: boolean }) {
  return (
    <motion.div className="river-light" aria-hidden="true"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      transition={{ delay: 2.12, duration: reduced ? 0 : .74 }}>
      <svg viewBox="0 0 1000 260" preserveAspectRatio="none" className="river-waves">
        {Array.from({length: 9}, (_, i) => (
          <motion.path key={i} fill="none" stroke="#ffe5a6" strokeWidth={1.4}
            opacity={.68-i*.065} d={`M-300 ${30+i*21} q75 -32 150 0 ${'t150 0 '.repeat(9)}`}
            initial={{ x: 0 }} animate={{ x: reduced ? 0 : i%2 ? 140 : -140 }}
            transition={{ delay: 2.1, duration: 4, ease: 'easeOut' }}/>
        ))}
      </svg>
      <motion.div className="river-gift"
        initial={reduced ? false : { y: 72, rotate: -12, scale: .44 }}
        animate={{ y: 0, rotate: 0, scale: 1 }}
        transition={{ delay: 2.1, duration: 1.36, ease: [.17,.78,.24,1] }}>
        <CarpPrint />
      </motion.div>
    </motion.div>
  );
}

export function CraftFilm({
  onFinish,
  skipLabel,
  lang,
}: {
  onFinish: () => void;
  skipLabel: string;
  lang: string;
}) {
  const reducedMotionPref = useReducedMotion();
  // Keep SSR & initial client hydration deterministic before honoring prefers-reduced-motion.
  const hydrated = useSyncExternalStore(noopSubscribe, getClientHydrated, getServerHydrated);
  const reduced = hydrated && Boolean(reducedMotionPref);
  const [active, setActive] = useState(-1);
  const [settled, setSettled] = useState(0);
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
      if (event.key !== 'Escape' && event.target instanceof Element && event.target.closest('[data-audio-toggle]')) return;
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
      if (active === finale || !image) return finishOnce();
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

  useEffect(() => {
    // Browser activation alone can survive navigation. Follow the film's sound button.
    if (active === 3 && isMusicRequested()) playGameSfx('sfx-clay-squish', .22);
    if (active === 1 && isMusicRequested()) playGameSfx('sfx-bamboo-tap', .22);
    if (active !== finale) return;
    const bell = window.setTimeout(() => {
      if (isMusicRequested()) playGameSfx('sfx-coin-chime', .23);
    }, 2010);
    return () => window.clearTimeout(bell);
  }, [active]);

  const currentIndex = Math.max(0, active);
  const line = story[Math.floor(currentIndex / 2)][lang === 'vi' ? 0 : 1];
  const nextIndex = active + 1;
  // Release the outgoing texture and its blurred backdrop after the cut.
  const firstLayer = reduced ? currentIndex : Math.max(settled, currentIndex - 1);
  const nextShot = CRAFT_FILM_SHOTS[nextIndex];

  return (
    <section className="stitch-film" lang={lang}>
      <link rel="preload" as="image" href="/game-art/landing-village.webp" fetchPriority="low" />
      <link rel="preload" as="image" href={src(0)} />

      {/* Keep one opaque painting underneath the incoming layer throughout its fade. */}
      <AnimatePresence mode="sync" initial={false}>
        {CRAFT_FILM_SHOTS.slice(firstLayer, currentIndex + 1).map((currentShot, offset) => {
          const index = firstLayer + offset;
          const still = currentShot.to;
          return (
            <motion.span
              key={index}
              data-shot={index + 1}
              aria-hidden="true"
              className="stitch-frame"
              style={{ zIndex: index, backgroundImage: 'url(' + src(index) + ')' }}
              initial={{ opacity: active <= 0 || reduced ? 1 : 0 }}
              animate={{ opacity: 1 }}
              onAnimationComplete={() => setSettled(prev => Math.max(prev, index))}
              transition={{ duration: reduced ? 0 : DISSOLVE, ease: 'easeInOut' }}
            >
              <motion.span className="film-painting"
                style={{ transformOrigin: currentShot.focus }}
                initial={{ scale: reduced ? still : currentShot.from }}
                animate={{ scale: reduced ? still : active < 0 ? currentShot.from : currentShot.to }}
                transition={{ duration: reduced ? 0 : currentShot.ms / 1000 + DISSOLVE, ease: 'easeInOut' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={active < 0 ? staged : null}
                  src={src(index)}
                  alt=""
                  draggable={false}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  onError={finishOnce}
                />
                {index === 0 && !reduced && <span className="dawn-shafts" />}
                {!reduced && glints[index] && <LightTrail points={glints[index]} />}
                {index === finale && (
                  <svg className="village-light" viewBox="-200 -200 400 400">
                    <defs>
                      <radialGradient id="toheLifeHalo">
                        <stop stopColor="#fffde2" />
                        <stop offset=".25" stopColor="#ffd96b" stopOpacity=".78" />
                        <stop offset="1" stopColor="#ff9923" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="toheSpiritGrad">
                        <stop stopColor="#ffba32" stopOpacity="0" />
                        <stop offset="1" stopColor="#fff8bb" />
                      </linearGradient>
                    </defs>
                    {!reduced && (
                      <motion.path d="M-18 -1 C-72 -33 -80 43 -32 32 Q-4 25 0 0"
                        stroke="url(#toheSpiritGrad)" strokeWidth="2" fill="none"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }}
                        transition={{ delay: .89, duration: 1.65, ease: 'linear', times: [0, .68, 1] }} />
                    )}
                    {!reduced && (
                      <motion.circle r="16" fill="url(#toheLifeHalo)"
                        style={{ offsetPath: 'path("M-18 -1 C-72 -33 -80 43 -32 32 Q-4 25 0 0")' }}
                        initial={{ offsetDistance: '0%', opacity: 0 }}
                        animate={{ offsetDistance: '100%', opacity: [0, 1, 1, 0] }}
                        transition={{ delay: .89, duration: 1.14, ease: 'linear' }} />
                    )}
                    <motion.circle r="87" fill="url(#toheLifeHalo)"
                      initial={{ opacity: 0 }}
                      animate={reduced ? { opacity: .28 } : {
                        opacity: [0, 1, .48, .12], scale: [.08, .45, 1.6, .7],
                      }}
                      transition={{ delay: 1.76, duration: 1.8, times: [0, .16, .53, 1] }} />
                  </svg>
                )}
              </motion.span>
            </motion.span>
          );
        })}
      </AnimatePresence>

      <div className="film-vignette" aria-hidden="true" />
      {!reduced && <div className="film-grains" aria-hidden="true">
        {Array.from({length: 9}, (_, i) => <i key={i} style={{
          left: (i * 37 % 100) + '%', top: (i * 17 % 95) + '%',
          animationDuration: 3 + i % 5 + 's', animationDelay: -i*.73 + 's',
        }} />)}
      </div>}
      {active === finale && <RiverLight reduced={reduced} />}
      {(lang === 'vi' || lang === 'en') && (
        <motion.span key={line} className="film-line" aria-live="polite"
          initial={{ opacity: 0, y: reduced ? 0 : 10 }}
          animate={{ opacity: active === finale ? 0 : 1, y: 0 }}
          transition={{ delay: active === finale ? 1.85 : .12, duration: reduced ? 0 : .36 }}>
          {line}
        </motion.span>
      )}

      {/* Hidden pre-decode node for the upcoming shot so cuts never flash blank */}
      {nextShot && active >= 0 && (
        <span
          key={`stage-${nextShot.file}`}
          data-shot={nextIndex + 1}
          aria-hidden="true"
          className="stitch-frame stitch-frame-staged"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={staged}
            src={src(nextIndex)}
            alt=""
            draggable={false}
            fetchPriority="auto"
            onError={finishOnce}
          />
        </span>
      )}

      {active === finale && (lang === 'vi' || lang === 'en') && (
        <motion.span className="film-invitation" aria-hidden="true"
          initial={{ opacity: reduced ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.76, duration: reduced ? 0 : .4 }}>
          {lang === 'vi' ? 'Bạn sẽ nặn tò he tặng ai?' : 'Who will you make a tò he for?'}
        </motion.span>
      )}
      {/* Subtle tactile progress dots + unobtrusive skip hint */}
      <button type="button" className="stitch-film-hud" aria-keyshortcuts="Escape Enter Space" onClick={handleUserSkip}>
        <span className="stitch-film-dots" aria-hidden="true">
          {CRAFT_FILM_SHOTS.map((_, idx) => (
            <span
              key={idx}
              className={idx === currentIndex ? 'stitch-film-dot is-active' : 'stitch-film-dot'}
            />
          ))}
        </span>
        <span className="stitch-film-skip-pill">{skipLabel}</span>
      </button>
    </section>
  );
}
