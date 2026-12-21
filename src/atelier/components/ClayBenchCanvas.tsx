'use client';

/**
 * Interactive 2.5D HTML5 Canvas Clay Bench (`ClayBenchCanvas`) & lightweight `<MiniFigurineCanvas>`.
 * Runs 60fps spring-mass clay physics & rendering outside React state (`dpr <= 2`, `touch-action: none`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand, Scissors, Sparkles, Volume2, Wand2 } from 'lucide-react';
import { AccessibleCanvas } from '@/components/AccessibleCanvas';
import { getFolkBaseMeta } from '@/atelier/data/atelierCatalog';
import {
  applyAutoKneadBurst,
  applyPointerImpulse,
  createClaySim,
  isClaySimActive,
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
import {
  getFigurineLayout,
  getRawDoughLayout,
  renderBambooTrayBackdrop,
  renderFigurine,
  renderKneadBench,
  renderParticles,
  renderPointerTrail,
  renderRawDoughBench,
  type CanvasRect,
} from '@/atelier/engine/figurineRenderer';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  playClaySquish,
  playCombCarve,
} from '@/atelier/engine/folkAudio';
import { playToTeWhistle, unlockAudioNow } from '@/lib/audioFeedback';
import type { Locale } from '@/atelier/data/i18n';
import { getAtelierCopy } from '@/atelier/data/i18n';
import { cn } from '@/lib/utils';

export type BenchMode = 'raw-dough' | 'knead' | 'sculpt' | 'present';

const ATELIER_PRESET_CARVES: readonly GrooveStroke[] = [
  [68, 86, 186, 108],
  [76, 134, 182, 146],
  [92, 64, 166, 182],
  [164, 72, 92, 178],
];

interface ClayBenchCanvasProps {
  mode: BenchMode;
  dna: FigurineDNA;
  locale: Locale;
  combActive: boolean;
  allowFlickToPlant?: boolean;
  showGhostHand?: boolean;
  celebrationTick: number;
  resetSimTick: number;
  onMixChange: (mix: number) => void;
  onAddGroove: (stroke: GrooveStroke) => void;
  onFlickPlant?: () => void;
  className?: string;
}

export function ClayBenchCanvas({
  mode,
  dna,
  locale,
  combActive,
  allowFlickToPlant = false,
  showGhostHand = true,
  celebrationTick,
  resetSimTick,
  onMixChange,
  onAddGroove,
  onFlickPlant,
  className,
}: ClayBenchCanvasProps) {
  const copy = getAtelierCopy(locale);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<ClaySimState>(createClaySim());
  const dnaRef = useRef<FigurineDNA>(dna);
  const modeRef = useRef<BenchMode>(mode);
  const combRef = useRef<boolean>(combActive);
  const ghostRef = useRef<boolean>(showGhostHand);
  const lastReportedMixRef = useRef<number>(dna.mix);
  const whistlePulseRef = useRef<number>(0);
  const wobbleRef = useRef<number>(0);
  const combCueFadeRef = useRef<number>(
    mode === 'sculpt' && combActive && dna.grooves.length === 0 ? 1 : 0,
  );
  const launchRef = useRef<FlickLaunchState>({ offset: 0, vel: 0 });
  const lastActivityMsRef = useRef<number>(0);
  const wakeBenchRef = useRef<(() => void) | null>(null);
  const prevSculptKeyRef = useRef<string>(`${dna.baseId}:${dna.faceId}:${dna.accId}`);

  // Pointer drag tracking outside React renders (separate trail/squish anchors prevent 120Hz/slow-drag dropout)
  const pointerRef = useRef<{
    active: boolean;
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTrailX: number;
    lastTrailY: number;
    lastSquishX: number;
    lastSquishY: number;
    lastTime: number;
    startTime: number;
    carveStartX: number;
    carveStartY: number;
    carveCurX: number;
    carveCurY: number;
    isCarving: boolean;
  }>({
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
    dnaRef.current = dna;
    // Sync knead progress when user switches step/order externally (always reset cleanly when entering knead at mix=0)
    if (mode === 'knead' && (dna.mix === 0 || Math.abs(simRef.current.kneadProgress * 100 - dna.mix) > 15)) {
      simRef.current.kneadProgress = dna.mix / 100;
      lastReportedMixRef.current = dna.mix;
    }

    // Trigger elastic snapPop clay squash-and-stretch whenever player switches folk base, face, or accessory
    const nextSculptKey = `${dna.baseId}:${dna.faceId}:${dna.accId}`;
    if (nextSculptKey !== prevSculptKeyRef.current) {
      prevSculptKeyRef.current = nextSculptKey;
      if (mode === 'sculpt' || mode === 'present') {
        triggerClaySnapPop(simRef.current, 3.15);
        wobbleRef.current = (wobbleRef.current >= 0 ? -1 : 1) * 0.28;
      }
    }

    wakeBenchRef.current?.();
  }, [dna, mode]);

  useEffect(() => {
    modeRef.current = mode;
    launchRef.current.offset = 0;
    launchRef.current.vel = 0;
    wakeBenchRef.current?.();
  }, [mode]);

  useEffect(() => {
    combRef.current = combActive;
    wakeBenchRef.current?.();
  }, [combActive]);

  useEffect(() => {
    ghostRef.current = showGhostHand;
    wakeBenchRef.current?.();
  }, [showGhostHand]);

  // Reset physics cleanly when switching orders or starting fresh
  useEffect(() => {
    if (resetSimTick === 0) return;
    resetClaySim(simRef.current);
    lastReportedMixRef.current = 0;
    launchRef.current.offset = 0;
    launchRef.current.vel = 0;
    whistlePulseRef.current = 0;
    wakeBenchRef.current?.();
  }, [resetSimTick]);

  // Celebration confetti + whistle soundwave pulse
  useEffect(() => {
    if (celebrationTick === 0) return;
    const currentBlend = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
    spawnCelebrationBurst(simRef.current, currentBlend.hex, currentBlend.highlightHex);
    whistlePulseRef.current = 1;
    wobbleRef.current = 0.8;
    wakeBenchRef.current?.();
  }, [celebrationTick]);

  // Main DPR-capped render loop: full 60fps during clay interaction/physics,
  // throttled gently (~24fps) when idle, and paused completely when tab is hidden or reducedMotion settles.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 360;
    let height = container.clientHeight || 280;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let disposed = false;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    let lastPaintTs = 0;
    const IDLE_FRAME_INTERVAL_MS = 42;
    const ACTIVE_TAIL_MS = 1000;

    const isBenchActive = (ts: number): boolean => {
      if (pointerRef.current.active || pointerRef.current.isCarving) return true;
      if (!reducedMotion && ts - lastActivityMsRef.current < ACTIVE_TAIL_MS) return true;
      if (whistlePulseRef.current > 0.005 || Math.abs(wobbleRef.current) > 0.005) return true;
      if (launchRef.current.vel !== 0 || launchRef.current.offset !== 0) return true;
      const wantCombCue =
        modeRef.current === 'sculpt' &&
        combRef.current &&
        dnaRef.current.grooves.length === 0;
      const targetCue = wantCombCue ? 1 : 0;
      if (Math.abs(targetCue - combCueFadeRef.current) > 0.01) return true;
      return isClaySimActive(simRef.current);
    };

    const paintFrame = (ts: number, rawDtSec: number) => {
      const dt = Math.min(Math.max(rawDtSec, 0.001), 0.033);
      const timeSec = reducedMotion ? 0 : ts / 1000;

      stepClaySim(simRef.current, dt);

      if (whistlePulseRef.current > 0) {
        whistlePulseRef.current = Math.max(0, whistlePulseRef.current - dt * 0.72);
      }
      if (Math.abs(wobbleRef.current) > 0.002) {
        wobbleRef.current *= Math.exp(-5.2 * dt);
      } else {
        wobbleRef.current = 0;
      }

      // Smooth fade-in/out for the Step 3 warm bamboo-comb shimmer cue (fades out gently once first groove is carved)
      const wantCombCue =
        modeRef.current === 'sculpt' &&
        combRef.current &&
        dnaRef.current.grooves.length === 0;
      const targetCue = wantCombCue ? 1 : 0;
      const cueRate = wantCombCue ? 5.5 : 3.2;
      combCueFadeRef.current += (targetCue - combCueFadeRef.current) * Math.min(1, dt * cueRate);
      if (Math.abs(targetCue - combCueFadeRef.current) < 0.01) {
        combCueFadeRef.current = targetCue;
      }

      // Stage flick launch animation (guaranteed to clear any viewport height and snap back with a soft bounce)
      if (stepFlickLaunch(launchRef.current, dt, height)) {
        simRef.current.bounceAmp = Math.max(simRef.current.bounceAmp, 0.55);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      renderBambooTrayBackdrop(ctx, width, height, timeSec);

      const benchRect: CanvasRect = { x: 0, y: 0, w: width, h: height };
      const currentMode = modeRef.current;
      const currentDna = dnaRef.current;

      if (currentMode === 'raw-dough') {
        renderRawDoughBench(ctx, benchRect, timeSec, {
          bounce: simRef.current.bounceAmp,
          wobble: wobbleRef.current,
          whistlePulse: whistlePulseRef.current,
          sim: simRef.current,
        });
      } else if (currentMode === 'knead') {
        renderKneadBench(
          ctx,
          simRef.current,
          currentDna,
          benchRect,
          timeSec,
          ghostRef.current,
        );
        renderPointerTrail(ctx, simRef.current, width, height);
      } else {
        const figRect: CanvasRect = {
          x: 0,
          y: launchRef.current.offset,
          w: width,
          h: height,
        };
        renderFigurine(ctx, currentDna, figRect, {
          timeSec,
          bounce: simRef.current.bounceAmp,
          wobble: wobbleRef.current,
          whistlePulse: whistlePulseRef.current,
          snapPop: simRef.current.snapScale,
          highlightComb: currentMode === 'sculpt' && combRef.current,
          combCueAlpha: combCueFadeRef.current,
        });

        // Pre-allocated tactile bamboo-comb dust trail behind active carving drags
        renderPointerTrail(ctx, simRef.current, width, height);

        // Live warm bamboo-comb 3-tooth carving preview while dragging
        if (pointerRef.current.isCarving) {
          const dx = pointerRef.current.carveCurX - pointerRef.current.carveStartX;
          const dy = pointerRef.current.carveCurY - pointerRef.current.carveStartY;
          const len = Math.hypot(dx, dy);
          if (len > 4) {
            const nx = -dy / len;
            const ny = dx / len;
            ctx.save();
            ctx.lineCap = 'round';
            for (const tooth of [-1, 0, 1]) {
              const ox = nx * tooth * 5;
              const oy = ny * tooth * 5;
              ctx.strokeStyle = 'rgba(217, 119, 6, 0.58)';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(pointerRef.current.carveStartX + ox, pointerRef.current.carveStartY + oy);
              ctx.lineTo(pointerRef.current.carveCurX + ox, pointerRef.current.carveCurY + oy);
              ctx.stroke();

              ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(pointerRef.current.carveStartX + ox + 1, pointerRef.current.carveStartY + oy + 1);
              ctx.lineTo(pointerRef.current.carveCurX + ox + 1, pointerRef.current.carveCurY + oy + 1);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Particles on top of figurine (celebration petals/ribbons + rising whistle notes aligned 1:1 to figurine layout)
        const particleLayout = getFigurineLayout(figRect);
        renderParticles(
          ctx,
          simRef.current,
          particleLayout.cx,
          particleLayout.bodyCy,
          particleLayout.unit,
        );
      }

      ctx.restore();
      lastPaintTs = ts;
    };

    const scheduleNext = () => {
      if (disposed || rafId !== 0 || document.visibilityState === 'hidden') return;
      rafId = window.requestAnimationFrame(frame);
    };

    const frame = (ts: number) => {
      rafId = 0;
      if (disposed || document.visibilityState === 'hidden') return;

      const active = isBenchActive(ts);
      if (!active && !reducedMotion && ts - lastPaintTs < IDLE_FRAME_INTERVAL_MS) {
        scheduleNext();
        return;
      }

      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      paintFrame(ts, rawDt);

      // Under prefers-reduced-motion, stop scheduling rAF once settled (0% idle CPU)
      if (!reducedMotion || isBenchActive(ts)) {
        scheduleNext();
      }
    };

    const wakeBench = () => {
      if (disposed) return;
      const now = performance.now();
      lastActivityMsRef.current = now;
      if (document.visibilityState === 'hidden') return;
      if (rafId === 0) {
        lastTs = now;
        lastPaintTs = 0;
        scheduleNext();
      }
    };

    wakeBenchRef.current = wakeBench;

    const resize = () => {
      if (disposed) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(160, Math.floor(rect.width || container.clientWidth || 360));
      height = Math.max(160, Math.floor(rect.height || container.clientHeight || 280));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const now = performance.now();
      lastTs = now;
      paintFrame(now, 0.016);
      if (document.visibilityState !== 'hidden' && (!reducedMotion || isBenchActive(now))) {
        scheduleNext();
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        const now = performance.now();
        lastTs = now;
        lastPaintTs = 0;
        paintFrame(now, 0.016);
        if (!reducedMotion || isBenchActive(now)) {
          scheduleNext();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      wakeBenchRef.current = null;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const syncMixToParent = useCallback(
    (force = false) => {
      const pct = Math.min(100, Math.round(simRef.current.kneadProgress * 100));
      setMixTracker({ tick: resetSimTick, pct });
      if (force || pct === 100 || Math.abs(pct - lastReportedMixRef.current) >= 4) {
        lastReportedMixRef.current = pct;
        onMixChange(pct);
      }
    },
    [onMixChange, resetSimTick],
  );

  const handleQuickKnead = useCallback(() => {
    const b = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
    applyAutoKneadBurst(simRef.current, b.highlightHex);
    playClaySquish(0.8);
    wakeBenchRef.current?.();
    syncMixToParent(true);
  }, [syncMixToParent]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockAudioNow();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y, w, h } = getLocalCoords(e);
    const now = performance.now();
    wakeBenchRef.current?.();

    pointerRef.current = {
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

    if (mode === 'raw-dough') {
      const rawLayout = getRawDoughLayout({ x: 0, y: 0, w, h });
      const distWhistle = Math.hypot(x - rawLayout.whistleX, y - rawLayout.whistleY);
      if (distWhistle < Math.max(28, rawLayout.unit * 0.28)) {
        whistlePulseRef.current = 1;
        wobbleRef.current = 0.75;
        playToTeWhistle();
      } else {
        // Playful raw-dough bounce without mutating Step 2 kneadProgress
        const savedProgress = simRef.current.kneadProgress;
        const nx = (x - rawLayout.doughCx) / Math.max(20, rawLayout.doughR);
        const ny = (y - rawLayout.doughCy) / Math.max(20, rawLayout.doughR);
        applyPointerImpulse(simRef.current, nx, ny, 0, 0, '#FEF08A');
        simRef.current.kneadProgress = savedProgress;
        simRef.current.bounceAmp = 0.7;
        playClaySquish(0.42);
      }
    } else if (mode === 'knead') {
      const baseR = Math.min(w, h) * 0.285;
      const nx = (x - w * 0.5) / baseR;
      const ny = (y - h * 0.5) / baseR;
      const b = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
      applyPointerImpulse(simRef.current, nx, ny, 0, 0, b.highlightHex);
      if (w > 0 && h > 0) {
        pushPointerTrail(simRef.current, x / w, y / h, b.highlightHex, 7.2, 0.34);
      }
      playClaySquish(0.45);
      syncMixToParent(false);
    } else {
      // Tap directly on the red-gac clay whistle below figurine -> delightful "tò te" whistle Easter egg!
      const layout = getFigurineLayout({ x: 0, y: 0, w, h });
      const distWhistle = Math.hypot(x - layout.cx, y - layout.whistleY);
      if (!combActive && distWhistle < Math.max(26, layout.unit * 0.25)) {
        whistlePulseRef.current = 1;
        wobbleRef.current = 0.7;
        playToTeWhistle();
      } else if (!combActive) {
        wobbleRef.current = (x < w * 0.5 ? -1 : 1) * 0.45;
        simRef.current.bounceAmp = 0.5;
        playClaySquish(0.35);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerRef.current;
    if (!p.active || p.id !== e.pointerId) return;

    const { x, y, w, h } = getLocalCoords(e);
    const now = performance.now();
    const dt = Math.max(0.008, (now - p.lastTime) / 1000);

    if (mode === 'raw-dough') {
      // Gentle elastic squish on drag across raw dough only (never re-fires whistle or advances Step 2 kneadProgress)
      const moveDist = Math.hypot(x - p.lastX, y - p.lastY);
      if (moveDist > 8) {
        const rawLayout = getRawDoughLayout({ x: 0, y: 0, w, h });
        const distDough = Math.hypot(x - rawLayout.doughCx, y - rawLayout.doughCy);
        if (distDough < rawLayout.doughR * 1.1) {
          simRef.current.bounceAmp = Math.min(0.85, simRef.current.bounceAmp + 0.25);
          playClaySquish(0.32);
        }
      }
    } else if (mode === 'knead') {
      const baseR = Math.min(w, h) * 0.285;
      const nx = (x - w * 0.5) / baseR;
      const ny = (y - h * 0.5) / baseR;
      const vx = ((x - p.lastX) / baseR) / dt;
      const vy = ((y - p.lastY) / baseR) / dt;
      const b = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
      applyPointerImpulse(simRef.current, nx, ny, vx * 0.18, vy * 0.18, b.highlightHex);
      if (w > 0 && h > 0 && Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 8) {
        pushPointerTrail(simRef.current, x / w, y / h, b.highlightHex, 7.2, 0.34);
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
      if (Math.hypot(x - p.lastSquishX, y - p.lastSquishY) >= 10) {
        playClaySquish(Math.min(0.95, Math.hypot(vx, vy) * 0.08));
        p.lastSquishX = x;
        p.lastSquishY = y;
      }
      syncMixToParent(false);
    } else if (p.isCarving) {
      p.carveCurX = x;
      p.carveCurY = y;
      if (w > 0 && h > 0 && Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 8) {
        pushPointerTrail(simRef.current, x / w, y / h, '#F59E0B', 5.4, 0.28);
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
    }

    p.lastX = x;
    p.lastY = y;
    p.lastTime = now;
    wakeBenchRef.current?.();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerRef.current;
    if (!p.active || p.id !== e.pointerId) return;

    const { x, y, w, h } = getLocalCoords(e);
    const totalDt = Math.max(0.04, (performance.now() - p.startTime) / 1000);

    if (mode === 'raw-dough') {
      // Step 1 tap feedback already fired cleanly on pointerDown (no duplicate sound on release)
    } else if (mode === 'knead') {
      syncMixToParent(true);
    } else if (p.isCarving) {
      const dragLen = Math.hypot(x - p.carveStartX, y - p.carveStartY);
      if (dragLen >= 14) {
        const layout = getFigurineLayout({ x: 0, y: 0, w, h });

        const stroke = normalizeGrooveStroke(
          (p.carveStartX - layout.grooveBoxX) / layout.grooveBoxW,
          (p.carveStartY - layout.grooveBoxY) / layout.grooveBoxH,
          (x - layout.grooveBoxX) / layout.grooveBoxW,
          (y - layout.grooveBoxY) / layout.grooveBoxH,
        );
        onAddGroove(stroke);
        playCombCarve();
        wobbleRef.current = 0.55;
        simRef.current.bounceAmp = 0.45;
      }
    } else if (allowFlickToPlant && onFlickPlant) {
      const dy = y - p.startY;
      const vy = dy / totalDt;
      if (dy < -55 && vy < -220) {
        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!prefersReduced) {
          launchRef.current = startFlickLaunch(h);
        } else {
          simRef.current.bounceAmp = 0.4;
        }
        onFlickPlant();
      }
    }

    p.active = false;
    p.isCarving = false;
    wakeBenchRef.current?.();
  };

  const handleBlowWhistle = () => {
    unlockAudioNow();
    whistlePulseRef.current = 1;
    wobbleRef.current = 0.7;
    playToTeWhistle();
    wakeBenchRef.current?.();
  };

  const handlePresetCarve = () => {
    unlockAudioNow();
    const stroke = ATELIER_PRESET_CARVES[dnaRef.current.grooves.length % ATELIER_PRESET_CARVES.length];
    onAddGroove(stroke);
    playCombCarve();
    wobbleRef.current = 0.55;
    simRef.current.bounceAmp = 0.45;
    wakeBenchRef.current?.();
  };

  const handlePlantFromBench = () => {
    if (!allowFlickToPlant || !onFlickPlant) return;
    unlockAudioNow();
    const h = canvasRef.current?.getBoundingClientRect().height || 360;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      launchRef.current = startFlickLaunch(h);
    } else {
      simRef.current.bounceAmp = 0.4;
    }
    onFlickPlant();
    wakeBenchRef.current?.();
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      unlockAudioNow();
      wobbleRef.current = e.key === 'ArrowLeft' ? -0.55 : 0.55;
      simRef.current.bounceAmp = 0.45;
      playClaySquish(0.35);
      wakeBenchRef.current?.();
      return;
    }
    if (e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      handleBlowWhistle();
      return;
    }
    if ((e.key === 'c' || e.key === 'C') && mode === 'sculpt' && combActive) {
      e.preventDefault();
      handlePresetCarve();
      return;
    }
    if ((e.key === 'p' || e.key === 'P') && mode === 'sculpt' && !combActive && allowFlickToPlant && onFlickPlant) {
      e.preventDefault();
      handlePlantFromBench();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (mode === 'knead') {
        handleQuickKnead();
      } else if (mode === 'sculpt' && combActive) {
        handlePresetCarve();
      } else if (mode === 'sculpt' && !combActive && allowFlickToPlant && onFlickPlant) {
        handlePlantFromBench();
      } else {
        handleBlowWhistle();
      }
    }
  };

  const liveMixShown =
    mode === 'knead'
      ? mixTracker.tick === resetSimTick
        ? mixTracker.pct
        : dna.mix
      : dna.mix;

  const baseMeta = getFolkBaseMeta(dna.baseId);
  const mascotLabel = locale === 'vi' ? baseMeta.nameVi : baseMeta.nameEn;
  const doughLabel = locale === 'vi' ? blend.nameVi : blend.nameEn;
  const atelierCanvasAriaLabel =
    mode === 'raw-dough'
      ? `${copy.step1Title} — ${locale === 'vi' ? 'Bột Nếp Thảo Mộc' : 'Raw Rice Dough'}`
      : mode === 'knead'
        ? `${copy.step2Title} — ${doughLabel}, ${liveMixShown}%`
        : `${copy.step3Title} — ${mascotLabel} (${doughLabel})`;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex-1 min-h-0 w-full overflow-hidden rounded-2xl border border-[#D4BE98] bg-[#C8A677] shadow-inner',
        className,
      )}
    >
      <AccessibleCanvas
        ref={canvasRef}
        ariaLabel={atelierCanvasAriaLabel}
        focusable
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleCanvasKeyDown}
        data-testid="atelier-bench-canvas"
        className={cn(
          'clay-canvas-surface block h-full w-full',
          mode === 'knead'
            ? 'cursor-grab active:cursor-grabbing'
            : combActive
              ? 'cursor-crosshair'
              : 'cursor-pointer',
        )}
      >
        {atelierCanvasAriaLabel}
      </AccessibleCanvas>

      {/* Accessible single-pointer Whistle button */}
      {!combActive && (
        <button
          type="button"
          data-testid="atelier-whistle-btn"
          onClick={handleBlowWhistle}
          aria-label={copy.whistleBtn}
          className="tactile-btn absolute right-2.5 top-2.5 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border-[#E11D48]/40 bg-white/95 px-2.5 text-[#E11D48] shadow-xs hover:bg-[#FFF1F2]"
        >
          <Volume2 className="size-4" aria-hidden="true" />
        </button>
      )}

      {/* Top-left live botanical pigment recipe pill (shows raw rice dough cleanly on Step 1) */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-2 rounded-full border border-[#DFD8C8]/90 bg-white/94 px-2.5 py-1 shadow-xs backdrop-blur-xs">
        <span
          className="size-4 shrink-0 rounded-full border border-black/15 shadow-inner"
          style={{
            backgroundColor: mode === 'raw-dough' ? '#F8F4EA' : blend.hex,
          }}
        />
        <span className="text-xs font-bold text-[#0F172A]">
          {mode === 'raw-dough'
            ? locale === 'vi'
              ? 'Bột Nếp Thảo Mộc'
              : 'Raw Rice Dough'
            : locale === 'vi'
              ? blend.nameVi
              : blend.nameEn}
        </span>
        {mode === 'knead' && (
          <span
            className={cn(
              'font-mono text-[11px] font-bold tabular-nums',
              liveMixShown >= 100 ? 'text-[#059669]' : 'text-[#1D4ED8]',
            )}
          >
            {liveMixShown}%
          </span>
        )}
      </div>

      {/* Step 1 tactile curiosity cue (concise on mobile, full on desktop) */}
      {mode === 'raw-dough' && (
        <div className="pointer-events-none absolute bottom-2 left-1/2 inline-flex max-w-[94%] -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DFD8C8]/90 bg-white/94 px-2.5 py-1 text-[10px] font-semibold text-[#475569] shadow-xs sm:bottom-2.5 sm:px-3 sm:text-[11px]">
          <Sparkles className="size-3 shrink-0 text-[#E11D48] sm:size-3.5" aria-hidden="true" />
          <span className="hidden truncate sm:inline">
            {locale === 'vi'
              ? 'Bột nếp & que tre sẵn sàng · Chạm còi đỏ nghe tiếng “tò te”!'
              : 'Steamed rice dough & skewer ready · Tap the red whistle!'}
          </span>
          <span className="truncate sm:hidden">
            {locale === 'vi'
              ? 'Chạm còi đỏ nghe tiếng “tò te”!'
              : 'Tap the crimson whistle!'}
          </span>
        </div>
      )}

      {/* Step 2 floating 1-tap Quick Knead assist button (>=48px touch target) */}
      {mode === 'knead' && (
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#DFD8C8] bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[#475569] sm:inline-flex">
            <Hand className="size-3.5 text-[#E11D48]" aria-hidden="true" />
            <span>{liveMixShown >= 95 ? copy.step2BlendReady : copy.step2Hint}</span>
          </div>

          <button
            type="button"
            onClick={handleQuickKnead}
            className="tactile-btn pointer-events-auto ml-auto min-h-12 gap-1.5 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-white/95 px-4 py-2 text-xs font-bold text-[#E11D48] hover:bg-[#FFF1F2]"
          >
            <Wand2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.step2AutoBtn}</span>
          </button>
        </div>
      )}

      {/* Step 3 comb active hint + accessible single-pointer carve button */}
      {mode === 'sculpt' && combActive && (
        <>
          <div className="pointer-events-none absolute right-2.5 top-2.5 rounded-full border border-[#1D4ED8]/35 bg-[#EFF6FF]/95 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] shadow-xs">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {locale === 'vi'
                  ? 'Quẹt trực tiếp lên Tò He để khắc vân lược tre'
                  : 'Swipe across the clay to carve bamboo-comb lines'}
              </span>
              <span className="sm:hidden">
                {locale === 'vi' ? 'Quẹt để khắc' : 'Swipe to carve'}
              </span>
            </span>
          </div>
          <button
            type="button"
            data-testid="atelier-comb-carve-btn"
            onClick={handlePresetCarve}
            className="tactile-btn absolute bottom-2.5 right-2.5 inline-flex min-h-11 items-center gap-1.5 rounded-xl border-[#1D4ED8]/40 bg-white/95 px-3.5 py-2 text-xs font-bold text-[#1D4ED8] shadow-xs hover:bg-[#EFF6FF]"
          >
            <Scissors className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.step3AutoCarve}</span>
          </button>
        </>
      )}

      {/* Stage Express upward-flick / single-pointer plant button */}
      {mode === 'sculpt' && !combActive && allowFlickToPlant && onFlickPlant && (
        <button
          type="button"
          data-testid="atelier-plant-btn"
          onClick={handlePlantFromBench}
          className="tactile-btn absolute bottom-2.5 left-1/2 min-h-11 max-w-[90%] -translate-x-1/2 rounded-full border-[#E11D48]/35 bg-[#FFF1F2]/95 px-4 py-2 text-xs font-bold text-[#E11D48] shadow-xs hover:bg-[#FFE4E6]"
        >
          <span className="inline-flex items-center gap-1.5">
            <ArrowUp className="size-3.5 shrink-0 animate-bounce motion-reduce:animate-none" aria-hidden="true" />
            <span>{copy.stageFlickHint}</span>
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Lightweight static-render Mini Figurine Canvas for Passport Shelf thumbnails.
 */
export function MiniFigurineCanvas({
  dna,
  size = 96,
  className,
}: {
  dna: FigurineDNA;
  size?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderBambooTrayBackdrop(ctx, size, size, 0.3);
    renderFigurine(
      ctx,
      dna,
      { x: 0, y: 0, w: size, h: size },
      { timeSec: 0.25, compact: true },
    );
  }, [dna, size]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className={cn('block rounded-xl border border-[#E2DFD5]', className)}
      aria-hidden="true"
    />
  );
}
