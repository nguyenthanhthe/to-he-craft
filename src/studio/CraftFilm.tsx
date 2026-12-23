'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { INTRO_DURATION_SEC, INTRO_SHOTS, sampleIntroBeat } from '@/game/engine/tohe3d/ToHeIntroScene';
import { isMusicRequested, playGameSfx, unlockAndStartBgm } from '@/game/audio/soundEngine';

const noopSubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

/**
 * Pure procedural Three.js cinematic intro (~11.2s, 4 camera acts):
 *   1. Village pavilion & swaying lanterns with a golden-jade spirit ribbon
 *   2. Close-up of 4 natural dye bowls, rice dough, skewer, comb & artisan hands
 *   3. "Điểm nhãn" dot-eye climax — sesame eye lands, light enters the 3D carp
 *   4. Smooth pullback into the studio workbench
 */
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
  const hydrated = useSyncExternalStore(noopSubscribe, getClientHydrated, getServerHydrated);
  const reduced = hydrated && Boolean(reducedMotionPref);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);
  const beatFlagsRef = useRef({ tap: false, eye: false, chime: false });
  const [shotIndex, setShotIndex] = useState(0);
  const [webglFallback, setWebglFallback] = useState(false);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  }, [onFinish]);

  const handleUserSkip = useCallback(() => {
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
    const canvas = canvasRef.current;
    if (!canvas || !hydrated) return;

    let disposed = false;
    let rafId = 0;
    let sceneInstance: {
      resize: (w: number, h: number, dpr: number) => void;
      render: (t: number, r: boolean) => { shotIndex: number; eyeDotProgress: number; spiritBurst: number };
      dispose: () => void;
    } | null = null;
    let startMs = 0;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
      sceneInstance?.dispose();
      sceneInstance = null;
      if (!disposed) setWebglFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!sceneInstance || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      sceneInstance.resize(rect.width, rect.height, window.devicePixelRatio || 1);
    };
    window.addEventListener('resize', onResize);

    // Fallback safety timer guarantees intro never stalls even if WebGL hangs.
    const safetyTimer = window.setTimeout(finishOnce, (reduced ? 3.8 : INTRO_DURATION_SEC + 2.0) * 1000);

    void import('@/game/engine/tohe3d/ToHeIntroScene')
      .then(({ ToHeIntroScene }) => {
        if (disposed) return;
        try {
          sceneInstance = new ToHeIntroScene(canvas);
        } catch {
          setWebglFallback(true);
          return;
        }
        onResize();

        if (reduced) {
          sceneInstance.render(INTRO_DURATION_SEC, true);
          setShotIndex(3);
          return;
        }

        const tick = (nowMs: number) => {
          if (disposed || !sceneInstance) return;
          if (!startMs) startMs = nowMs;
          const elapsedSec = (nowMs - startMs) / 1000;
          const beat = sceneInstance.render(elapsedSec, false);
          setShotIndex((prev) => (prev === beat.shotIndex ? prev : beat.shotIndex));

          if (isMusicRequested()) {
            if (!beatFlagsRef.current.tap && elapsedSec >= 3.3) {
              beatFlagsRef.current.tap = true;
              playGameSfx('sfx-bamboo-tap', 0.22);
            }
            if (!beatFlagsRef.current.eye && elapsedSec >= 7.15) {
              beatFlagsRef.current.eye = true;
              playGameSfx('sfx-glaze', 0.34, 900, 'carp');
            }
            if (!beatFlagsRef.current.chime && elapsedSec >= 9.3) {
              beatFlagsRef.current.chime = true;
              playGameSfx('sfx-coin-chime', 0.24);
            }
          }

          if (elapsedSec >= INTRO_DURATION_SEC) {
            finishOnce();
            return;
          }
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      })
      .catch(() => {
        if (!disposed) setWebglFallback(true);
      });

    return () => {
      disposed = true;
      window.clearTimeout(safetyTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      sceneInstance?.dispose();
    };
  }, [finishOnce, hydrated, reduced]);

  // If WebGL is unavailable, advance gently through the 4 story lines and exit cleanly.
  useEffect(() => {
    if (!webglFallback) return;
    if (reduced) {
      const t = window.setTimeout(finishOnce, 3200);
      return () => window.clearTimeout(t);
    }
    const id = window.setInterval(() => {
      setShotIndex((prev) => {
        if (prev >= INTRO_SHOTS.length - 1) {
          window.clearInterval(id);
          finishOnce();
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(id);
  }, [finishOnce, reduced, webglFallback]);

  const currentIdx = reduced && !webglFallback ? 3 : Math.min(INTRO_SHOTS.length - 1, Math.max(0, shotIndex));
  const activeShot = INTRO_SHOTS[currentIdx];
  const sample = sampleIntroBeat(activeShot.startSec + 0.1, reduced);
  const subtitle = lang === 'vi' ? activeShot.subtitleVi : activeShot.subtitleEn;

  return (
    <section
      className={`stitch-film intro-3d-stage${webglFallback ? ' is-fallback' : ''}`}
      data-shot={currentIdx + 1}
      data-shot-id={sample.shotId}
      lang={lang}
    >
      {!webglFallback && (
        <canvas
          ref={canvasRef}
          className="intro-3d-canvas"
          aria-hidden="true"
        />
      )}

      {webglFallback && (
        <div className="intro-3d-fallback-art" aria-hidden="true">
          <div className="intro-3d-fallback-halo" />
          <p className="intro-3d-fallback-badge">TÒ HE · VIỆT NAM</p>
        </div>
      )}

      <div className="film-vignette" aria-hidden="true" />

      <motion.span
        key={subtitle}
        className="film-line"
        aria-live="polite"
        initial={{ opacity: 0, y: reduced ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.42, ease: 'easeOut' }}
      >
        {subtitle}
      </motion.span>

      <button
        type="button"
        className="stitch-film-hud"
        aria-keyshortcuts="Escape Enter Space"
        onClick={handleUserSkip}
      >
        <span className="stitch-film-dots" aria-hidden="true">
          {INTRO_SHOTS.map((shot, idx) => (
            <span
              key={shot.id}
              className={idx === currentIdx ? 'stitch-film-dot is-active' : 'stitch-film-dot'}
            />
          ))}
        </span>
        <span className="stitch-film-skip-pill">{skipLabel}</span>
      </button>
    </section>
  );
}
