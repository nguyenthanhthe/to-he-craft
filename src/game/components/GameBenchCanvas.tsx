'use client';

/**
 * Interactive Illustrated Clay Workbench Canvas (`GameBenchCanvas`).
 *
 * Layers real Nano Banana artwork (`stall-workbench.webp`, `clay-raw-dough.webp`,
 * dynamically pigment-tinted `clay-*.webp`) with 16-node soft-body swirling dough kneading,
 * bamboo-comb carving strokes, rice-flour finger dust trails, elastic `snapPop` squash,
 * upward flick-to-plant physics, and a floating Lacquer & Gold bilingual word popup!
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand, Sparkles, Volume2, Wand2 } from 'lucide-react';
import {
  applyAutoKneadBurst,
  applyPointerImpulse,
  createClaySim,
  pushPointerTrail,
  resetClaySim,
  spawnCelebrationBurst,
  startFlickLaunch,
  stepClaySim,
  stepFlickLaunch,
  triggerClaySnapPop,
  type ClaySimState,
  type FlickLaunchState,
} from '@/atelier/engine/clayPhysics';
import {
  normalizeGrooveStroke,
  type FigurineDNA,
  type GrooveStroke,
} from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import { foldGain } from '@/game/engine/foldMath';
import {
  preloadGameSprites,
  renderIllustratedFigurine,
  renderIllustratedRawDough,
  renderIllustratedWorkbench,
  renderKneadBench,
  renderParticles,
  renderPointerTrail,
  type CanvasRect,
} from '@/game/engine/claySpriteRenderer';
import {
  playGameSfx,
  playNativeVoice,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import type { GameLangId, WordEntry } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { cn } from '@/lib/utils';

export type GameBenchMode = 'raw' | 'knead' | 'sculpt';

export interface FloatingWordCue {
  id: number;
  word: WordEntry;
  lang: GameLangId;
  accentHex?: string;
}

interface GameBenchCanvasProps {
  mode: GameBenchMode;
  dna: FigurineDNA;
  uiLang: GameLangId;
  learningLang: GameLangId;
  combActive: boolean;
  glaze?: boolean;
  allowFlickToPlant?: boolean;
  celebrationTick: number;
  resetSimTick: number;
  floatingWord: FloatingWordCue | null;
  onMixChange: (mix: number) => void;
  onAddGroove: (stroke: GrooveStroke) => void;
  onFlickPlant?: () => void;
  className?: string;
}

export function GameBenchCanvas({
  mode,
  dna,
  uiLang,
  combActive,
  glaze = false,
  allowFlickToPlant = false,
  celebrationTick,
  resetSimTick,
  floatingWord,
  onMixChange,
  onAddGroove,
  onFlickPlant,
  className,
}: GameBenchCanvasProps) {
  const ui = getUiStrings(uiLang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<ClaySimState>(createClaySim());
  const dnaRef = useRef<FigurineDNA>(dna);
  const modeRef = useRef<GameBenchMode>(mode);
  const combRef = useRef<boolean>(combActive);
  const glazeRef = useRef<boolean>(glaze);
  const lastReportedMixRef = useRef<number>(dna.mix);
  const whistlePulseRef = useRef<number>(0);
  const wobbleRef = useRef<number>(0);
  const launchRef = useRef<FlickLaunchState>({ offset: 0, vel: 0 });
  const prevSnapKeyRef = useRef<string>(`${dna.baseId}:${dna.faceId}:${dna.accId}`);
  const wakeRef = useRef<(() => void) | null>(null);

  const ptrRef = useRef({
    active: false,
    id: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTrailX: 0,
    lastTrailY: 0,
    lastSquishX: 0,
    lastSquishY: 0,
    lastTime: 0,
    startTime: 0,
    carveStartX: 0,
    carveStartY: 0,
    carveCurX: 0,
    carveCurY: 0,
    isCarving: false,
  });

  const [mixTracker, setMixTracker] = useState<{ tick: number; pct: number }>({
    tick: resetSimTick,
    pct: dna.mix,
  });

  const blend = mixPigments(dna.p1, dna.p2, 1);

  useEffect(() => {
    preloadGameSprites(() => wakeRef.current?.());
  }, []);

  useEffect(() => {
    dnaRef.current = dna;
    const snapKey = `${dna.baseId}:${dna.faceId}:${dna.accId}`;
    if (prevSnapKeyRef.current !== snapKey) {
      prevSnapKeyRef.current = snapKey;
      if (mode === 'sculpt') {
        triggerClaySnapPop(simRef.current, 1);
      }
    }
    if (mode === 'knead' && (dna.mix === 0 || Math.abs(simRef.current.kneadProgress * 100 - dna.mix) > 15)) {
      simRef.current.kneadProgress = dna.mix / 100;
      lastReportedMixRef.current = dna.mix;
    }
    wakeRef.current?.();
  }, [dna, mode]);

  useEffect(() => {
    modeRef.current = mode;
    launchRef.current = { offset: 0, vel: 0 };
    wakeRef.current?.();
  }, [mode]);

  useEffect(() => {
    combRef.current = combActive;
    wakeRef.current?.();
  }, [combActive]);

  useEffect(() => {
    glazeRef.current = glaze;
    wakeRef.current?.();
  }, [glaze]);

  useEffect(() => {
    if (resetSimTick === 0) return;
    resetClaySim(simRef.current);
    lastReportedMixRef.current = 0;
    launchRef.current = { offset: 0, vel: 0 };
    whistlePulseRef.current = 0;
    wakeRef.current?.();
  }, [resetSimTick]);

  useEffect(() => {
    if (celebrationTick === 0) return;
    const b = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
    spawnCelebrationBurst(simRef.current, b.hex, '#FDBA49');
    whistlePulseRef.current = 1;
    wobbleRef.current = 1;
    triggerClaySnapPop(simRef.current, 1.15);
    wakeRef.current?.();
  }, [celebrationTick]);

  const syncMixProgress = useCallback(() => {
    const pct = Math.min(100, Math.round(simRef.current.kneadProgress * 100));
    if (pct !== lastReportedMixRef.current) {
      lastReportedMixRef.current = pct;
      setMixTracker({ tick: resetSimTick, pct });
      onMixChange(pct);
    }
  }, [onMixChange, resetSimTick]);

  // Main 60fps canvas loop (auto-sleeps on hidden tab, crisp dpr <= 2)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 400;
    let height = container.clientHeight || 400;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();

    const drawScene = (nowTs: number, dt: number) => {
      const sim = simRef.current;
      const curDna = dnaRef.current;
      const curMode = modeRef.current;
      const timeSec = reducedMotion ? 0 : nowTs / 1000;

      stepClaySim(sim, dt);

      if (whistlePulseRef.current > 0) {
        whistlePulseRef.current = Math.max(0, whistlePulseRef.current - dt * 1.15);
      }
      if (wobbleRef.current > 0) {
        wobbleRef.current = Math.max(0, wobbleRef.current - dt * 2.1);
      }
      if (launchRef.current.vel !== 0 || launchRef.current.offset !== 0) {
        const stillFlying = stepFlickLaunch(launchRef.current, dt, height);
        if (!stillFlying) {
          triggerClaySnapPop(sim, 0.7);
        }
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Real Nano Banana Illustrated Wooden Workbench + Braided Bamboo Tray
      renderIllustratedWorkbench(ctx, width, height, timeSec);

      const pad = Math.min(width, height) * 0.04;
      const rect: CanvasRect = {
        x: pad,
        y: pad + launchRef.current.offset,
        w: width - pad * 2,
        h: height - pad * 2,
      };

      // 2. Active Craft Mode
      if (curMode === 'raw') {
        renderIllustratedRawDough(ctx, rect, timeSec, whistlePulseRef.current);
      } else if (curMode === 'knead') {
        renderKneadBench(ctx, sim, curDna, rect, timeSec, sim.kneadProgress < 0.2);
      } else {
        const snapBounce = Math.abs(sim.snapScale) * 0.85;
        renderIllustratedFigurine(ctx, curDna, rect, {
          timeSec,
          bounce: Math.min(1, snapBounce + whistlePulseRef.current * 0.6),
          wobble: wobbleRef.current,
          whistlePulse: whistlePulseRef.current,
          glaze: glazeRef.current,
        });

        // Live golden preview stroke while carving with bamboo comb
        const p = ptrRef.current;
        if (p.isCarving && combRef.current) {
          ctx.save();
          ctx.strokeStyle = 'rgba(253, 186, 73, 0.9)';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 4]);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.carveStartX, p.carveStartY);
          ctx.lineTo(p.carveCurX, p.carveCurY);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Rice-flour dust trails, lotus petals, and whistle notes
      if (curMode !== 'knead') {
        renderParticles(ctx, sim, width * 0.5, height * 0.5, Math.min(width, height) * 0.28);
      }
      renderPointerTrail(ctx, sim, width, height);

      ctx.restore();
    };

    const resize = () => {
      const r = container.getBoundingClientRect();
      width = Math.max(200, Math.floor(r.width));
      height = Math.max(180, Math.floor(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      drawScene(performance.now(), 0.016);
    };

    const tick = (ts: number) => {
      rafId = 0;
      if (document.visibilityState === 'hidden') return;
      const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      drawScene(ts, dt);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (document.visibilityState === 'hidden') return;
      if (reducedMotion) {
        drawScene(performance.now(), 0.016);
      } else if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeRef.current = wake;
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    const onVis = () => {
      if (document.visibilityState === 'visible') wake();
    };
    document.addEventListener('visibilitychange', onVis);
    wake();

    return () => {
      wakeRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0, w: 1, h: 1 };
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      w: Math.max(1, rect.width),
      h: Math.max(1, rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockAndStartBgm();
    const { x, y, w, h } = toLocal(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const now = performance.now();
    ptrRef.current = {
      active: true,
      id: e.pointerId,
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      lastTrailX: x,
      lastTrailY: y,
      lastSquishX: x,
      lastSquishY: y,
      lastTime: now,
      startTime: now,
      carveStartX: x,
      carveStartY: y,
      carveCurX: x,
      carveCurY: y,
      isCarving: mode === 'sculpt' && combActive,
    };

    if (mode === 'raw') {
      whistlePulseRef.current = 1;
      playGameSfx('sfx-whistle-tote', 0.72, 220);
      wakeRef.current?.();
      return;
    }

    if (mode === 'knead') {
      const nx = (x / w - 0.5) * 2;
      const ny = (y / h - 0.5) * 2;
      applyPointerImpulse(simRef.current, nx, ny, 0.25, 0.25);
      pushPointerTrail(simRef.current, x / w, y / h, '#FFF4E0');
      playGameSfx('sfx-clay-squish', 0.65, 95);
      syncMixProgress();
      wakeRef.current?.();
      return;
    }

    // Sculpt mode: tap whistle near bottom of bamboo stick to blow "tò te"!
    if (!combActive && y > h * 0.66 && Math.abs(x - w * 0.5) < w * 0.26) {
      whistlePulseRef.current = 1;
      wobbleRef.current = 0.85;
      playGameSfx('sfx-whistle-tote', 0.74, 220);
      wakeRef.current?.();
    } else if (!combActive) {
      triggerClaySnapPop(simRef.current, 0.65);
      playGameSfx('sfx-clay-pop', 0.55, 110);
      wakeRef.current?.();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = ptrRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    const { x, y, w, h } = toLocal(e);
    const now = performance.now();
    const dt = Math.max(0.008, (now - p.lastTime) / 1000);

    if (mode === 'knead') {
      const vx = ((x - p.lastX) / w) / dt;
      const vy = ((y - p.lastY) / h) / dt;
      const ax = (p.lastX / w - 0.5) * 2.4;
      const ay = (p.lastY / h - 0.5) * 2.4;
      const bx = (x / w - 0.5) * 2.4;
      const by = (y / h - 0.5) * 2.4;
      const nx = (x / w - 0.5) * 2;
      const ny = (y / h - 0.5) * 2;
      // Preserve kneadProgress across applyPointerImpulse so ONLY disk-clipped foldGain drives progress!
      const prevProgress = simRef.current.kneadProgress;
      applyPointerImpulse(simRef.current, nx, ny, vx * 0.16, vy * 0.16);
      const gain = foldGain(ax, ay, bx, by);
      simRef.current.kneadProgress = Math.min(1, prevProgress + gain * 1.15);

      if (Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 5) {
        pushPointerTrail(simRef.current, x / w, y / h, blend.highlightHex);
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
      if (Math.hypot(x - p.lastSquishX, y - p.lastSquishY) >= 24) {
        playGameSfx('sfx-clay-squish', 0.55, 115);
        p.lastSquishX = x;
        p.lastSquishY = y;
      }
      syncMixProgress();
      wakeRef.current?.();
    } else if (mode === 'sculpt' && p.isCarving && combActive) {
      p.carveCurX = x;
      p.carveCurY = y;
      if (Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 5) {
        pushPointerTrail(simRef.current, x / w, y / h, '#FDBA49');
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
      wakeRef.current?.();
    }

    p.lastX = x;
    p.lastY = y;
    p.lastTime = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = ptrRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    const { x, y, w, h } = toLocal(e);
    p.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (mode === 'sculpt' && p.isCarving && combActive) {
      p.isCarving = false;
      const dist = Math.hypot(x - p.carveStartX, y - p.carveStartY);
      if (dist >= 12) {
        const gSize = Math.min(w, h) * 0.45;
        const gx0 = w * 0.5 - gSize * 0.5;
        const gy0 = h * 0.5 - gSize * 0.52;
        const stroke = normalizeGrooveStroke(
          (p.carveStartX - gx0) / gSize,
          (p.carveStartY - gy0) / gSize,
          (x - gx0) / gSize,
          (y - gy0) / gSize,
        );
        onAddGroove(stroke);
        wobbleRef.current = 0.7;
        playGameSfx('sfx-comb-carve', 0.7);
        wakeRef.current?.();
      }
      return;
    }

    if (allowFlickToPlant && onFlickPlant && mode === 'sculpt' && !combActive) {
      const dy = y - p.startY;
      const elapsedSec = Math.max(0.05, (performance.now() - p.startTime) / 1000);
      if (dy < -55 && dy / elapsedSec < -220) {
        launchRef.current = startFlickLaunch(h);
        onFlickPlant();
        wakeRef.current?.();
      }
    }
  };

  const handleAutoKnead = () => {
    unlockAndStartBgm();
    applyAutoKneadBurst(simRef.current);
    playGameSfx('sfx-clay-squish', 0.72, 60);
    syncMixProgress();
    wakeRef.current?.();
  };

  const displayMix = mixTracker.tick === resetSimTick ? mixTracker.pct : dna.mix;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-[#C89F65]/45 bg-[#28180F] shadow-[inset_0_2px_16px_rgba(20,11,6,0.55)]',
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="clay-canvas-surface block h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Floating Joyful Word Popup right above the clay (zero stray VN gloss when non-VI!) */}
      {floatingWord && (() => {
        const helperGloss =
          uiLang === floatingWord.lang
            ? ''
            : uiLang === 'vi'
              ? floatingWord.word.meaningVi
              : floatingWord.word.meaningEn;
        return (
          <button
            key={floatingWord.id}
            type="button"
            onClick={() => {
              unlockAndStartBgm();
              playNativeVoice(
                floatingWord.lang,
                floatingWord.word.audioKey,
                floatingWord.word.native,
                { forceUnmute: true },
              );
            }}
            className="word-popup-glow absolute left-1/2 top-2.5 z-20 inline-flex max-w-[92%] -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full border border-[#FDBA49]/55 bg-[#2C1C13]/94 px-3.5 py-1.5 text-left transition-transform active:scale-95"
          >
            <span
              className="size-2.5 shrink-0 rounded-full shadow-[0_0_8px_#FDBA49]"
              style={{ backgroundColor: floatingWord.accentHex ?? blend.hex }}
            />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-serif text-sm font-bold text-[#FFDDAF] sm:text-base">
                {floatingWord.word.native}
                {helperGloss && (
                  <span className="ml-1.5 font-sans text-xs font-medium text-[#E2BEB9]">
                    — {helperGloss}
                  </span>
                )}
              </div>
              <div className="truncate font-mono text-[10px] font-semibold text-[#FDBA49]">
                {floatingWord.word.phonetic}
              </div>
            </div>
            <Volume2 className="size-4 shrink-0 text-[#FDBA49]" aria-hidden="true" />
          </button>
        );
      })()}

      {/* Knead Progress Badge + 1-Tap Assist (Elementary-kid friendly fallback, zero overlap with top word bubble) */}
      {mode === 'knead' && (
        <div className="absolute inset-x-2.5 bottom-2.5 z-20 flex items-center justify-between gap-2">
          <span className="pointer-events-none inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[#C89F65]/40 bg-[#2C1C13]/92 px-2.5 py-1.5 text-[11px] font-semibold text-[#F6EBD8]">
            <span
              className="size-3 shrink-0 rounded-full border border-white/35"
              style={{ backgroundColor: blend.hex }}
            />
            <span className="font-mono font-extrabold text-[#FDBA49]">{displayMix}%</span>
            <Hand className="size-3.5 shrink-0 text-[#FDBA49]" aria-hidden="true" />
            <span className="truncate">
              {displayMix >= 100 ? ui.doughReadyHint : ui.swirlToKneadHint}
            </span>
          </span>

          <button
            type="button"
            onClick={handleAutoKnead}
            className="lacquer-btn inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFF4ED]"
          >
            <Wand2 className="size-4" aria-hidden="true" />
            <span>{ui.quickKneadBtn}</span>
          </button>
        </div>
      )}

      {/* Step 1 Raw Dough Whistle Hint */}
      {mode === 'raw' && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FDBA49]/40 bg-[#2C1C13]/90 px-3.5 py-1.5 text-[11px] font-bold text-[#FFDDAF]">
          <Sparkles className="size-3.5 text-[#FDBA49]" aria-hidden="true" />
          <span>{ui.whistleHint}</span>
        </div>
      )}

      {/* Stage Express Upward-Flick Hint */}
      {allowFlickToPlant && mode === 'sculpt' && !combActive && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C93B2B]/95 px-3.5 py-1.5 text-xs font-bold text-[#FFF4ED] shadow-lg">
          <ArrowUp className="size-3.5 shrink-0 animate-bounce" aria-hidden="true" />
          <span>{ui.flickUpHint}</span>
        </div>
      )}
    </div>
  );
}
