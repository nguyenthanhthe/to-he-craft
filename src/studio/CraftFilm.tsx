'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// The pinch lands on the same central point as the kneading hand. Give the
// two rooster shots a longer still tail before cutting away.
const shots = [
  { file: 'shot_01_white_dough', ms: 1450, move: 1.4, from: 1, to: 1.024 },
  { file: 'shot_02_vermilion_gold_pinch', ms: 1350, move: 1.25, from: 1, to: 1.019 },
  { file: 'shot_03_rooster_on_stick', ms: 2050, move: 1.35, from: 1, to: 1.018 },
  { file: 'shot_04_finished_rooster_lineup', ms: 2450, move: 1.5, from: 1.022, to: 1 },
];

function src(index: number, portrait: boolean) {
  return `/stitch/${shots[index].file}_${portrait ? '9x16' : '16x9'}.avif`;
}

export function CraftFilm({
  onFinish,
  skipLabel,
}: {
  onFinish: () => void;
  skipLabel: string;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(-1);
  const staged = useRef<HTMLImageElement>(null);

  useEffect(() => {
    function skip(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (['Escape', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        onFinish();
      }
    }
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [onFinish]);

  useEffect(() => {
    // The next picture downloads during the hold. Decode that very DOM node
    // at the cut, keeping the old frame visible until the replacement is ready.
    const image = staged.current;
    let live = true;
    const hold = shots[active]?.ms ?? 0;
    const deadline = window.setTimeout(onFinish, hold + 4500);
    const cut = window.setTimeout(async () => {
      if (!image) return onFinish();
      try {
        await image.decode();
        if (live) setActive(active + 1);
      } catch {
        if (live) onFinish();
      }
    }, hold);
    return () => {
      live = false;
      window.clearTimeout(deadline);
      window.clearTimeout(cut);
    };
  }, [active, onFinish]);

  return (
    <button type="button" className="stitch-film" aria-label={skipLabel}
      aria-keyshortcuts="Escape Enter Space" onClick={onFinish}>
      <link rel="preload" as="image" media="(orientation: portrait)" href={src(0, true)} />
      <link rel="preload" as="image" media="(orientation: landscape)" href={src(0, false)} />
      {shots.map((shot, i) => {
        if (i !== active && i !== active + 1) return null;
        const playing = i === active;
        return (
          <motion.span
            key={shot.file}
            data-shot={i + 1}
            aria-hidden="true"
            className="stitch-frame"
            style={{ visibility: playing || active < 0 ? 'visible' : 'hidden' }}
            initial={false}
            animate={{ scale: reduced ? 1 : playing ? shot.to : shot.from }}
            transition={{ duration: reduced ? 0 : shot.move, ease: 'easeOut' }}
          >
            <picture>
              <source media="(orientation: portrait)" srcSet={src(i, true)} />
              {/* Native picture selection for the static export, with the exact AVIF derivatives. */}
              <img ref={playing ? null : staged} src={src(i, false)} alt="" draggable={false}
                fetchPriority={i === 0 ? 'high' : 'auto'} onError={onFinish} />
            </picture>
          </motion.span>
        );
      })}
    </button>
  );
}
