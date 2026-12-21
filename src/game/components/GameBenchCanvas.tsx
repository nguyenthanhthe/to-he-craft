'use client';

/**
 * Interactive 3D Clay Studio Workbench (`GameBenchCanvas`).
 *
 * Combines:
 *  - Real-time Three.js PBR WebGL 3D Clay Workshop (`ToHe3DStudio`): deformable soft-body
 *    3D marbled rice dough in `dye`, morphing 3D mascot in `sculpt`, and full interactive
 *    360° turntable multi-tone 3D Tò He + continuous bamboo skewer + red clay whistle +
 *    physically attached 3D hats/fans/bamboo-hook lanterns + 3D carved comb grooves in
 *    `style` & `serve`.
 *  - Crisp transparent 2D HUD overlay canvas for glowing sculpt-gesture guide arrows,
 *    live 3-tooth comb preview strokes, and pointer-flour trails. Legacy routes keep
 *    an illustrated fallback if WebGL is unavailable; Studio opts into `require3D`
 *    so an unavailable/lost context is surfaced explicitly and never plays as a
 *    fallback success.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand, RotateCcw, RotateCw, Scissors, Sparkles, Volume2, Wand2 } from 'lucide-react';
import { AccessibleCanvas } from '@/components/AccessibleCanvas';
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
  type AccessoryId,
  type FigurineDNA,
  type GrooveStroke,
} from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import { foldGain } from '@/game/engine/foldMath';
import {
  preloadGameSprites,
  renderIllustratedFigurine,
  renderIllustratedWorkbench,
  renderParticles,
  renderPointerTrail,
  renderSculptGuideOverlay,
  renderTactileRawDoughBench,
  type CanvasRect,
} from '@/game/engine/claySpriteRenderer';
import {
  evaluateSculptGesture,
  getSculptStrokeCanvasPoints,
} from '@/game/engine/accessoryAnchors';
import { ToHe3DStudio, type DragPreview3D } from '@/game/engine/tohe3d/ToHe3DScene';
import {
  createBenchRendererSession,
  usesIllustratedBench,
  type BenchRendererState,
} from '@/game/engine/benchRenderer';
import {
  SCULPT_TAP_ASSIST_ACCURACY,
  type CraftPhase,
  type FestivalTimeOfDay,
  type KneadMetrics,
  type SculptChallengeState,
} from '@/game/engine/craftLoopEngine';
import { GAME_LANG_PROFILES, type GameLangId, type WordEntry } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { GlossLang } from '@/game/store/game-ui-store';
import { cn } from '@/lib/utils';

type PropId = Exclude<AccessoryId, 'none'>;

export interface FloatingWordCue {
  id: number;
  word: WordEntry;
  lang: GameLangId;
  accentHex?: string;
}

/** Accessory drag driven from the tray (client/viewport coordinates). */
export interface AccDragState {
  accId: PropId;
  clientX: number;
  clientY: number;
  released: boolean;
}

interface GameBenchCanvasProps {
  sounds: Pick<typeof import('@/game/audio/soundEngine'), 'playGameSfx' | 'playNativeVoice' | 'unlockAndStartBgm'> | null;
  normalizedFolds?: boolean;
  phase: CraftPhase;
  dyeReady: boolean;
  dna: FigurineDNA;
  lang: GameLangId;
  glossLang: GlossLang;
  timeOfDay: FestivalTimeOfDay;
  combActive: boolean;
  glaze?: boolean;
  allowFlickToPlant?: boolean;
  celebrationTick: number;
  popTick?: number;
  resetSimTick: number;
  floatingWord: FloatingWordCue | null;
  mascotPicked?: boolean;
  sculptChallenge?: SculptChallengeState | null;
  onSculptStroke?: (accuracy01: number) => void;
  dragAcc?: AccDragState | null;
  onAccDrop?: (accId: PropId, snapped: boolean) => void;
  showSocketForAcc?: PropId | null;
  onMixChange: (mix: number) => void;
  onKneadMetrics?: (metrics: KneadMetrics) => void;
  onAddGroove: (stroke: GrooveStroke) => void;
  onFlickPlant?: () => void;
  /** Studio modes require a real Three.js WebGL context and never play a 2D fallback. */
  require3D?: boolean;
  /** Increment to remount the WebGL canvas after an unavailable/lost context. */
  rendererRetryTick?: number;
  onRendererStateChange?: (state: BenchRendererState) => void;
  className?: string;
}

const KNEAD_GAIN = 0.4;
const KNEAD_SAMPLE_PX = 6;
const KNEAD_REPORT_MS = 120;
const BENCH_PRESET_CARVES: readonly GrooveStroke[] = [
  [68, 86, 186, 108],
  [76, 134, 182, 146],
  [92, 64, 166, 182],
  [164, 72, 92, 178],
];

export function GameBenchCanvas({
  sounds,
  normalizedFolds = false,
  phase,
  dyeReady,
  dna,
  lang,
  glossLang,
  timeOfDay,
  combActive,
  glaze = false,
  allowFlickToPlant = false,
  celebrationTick,
  popTick = 0,
  resetSimTick,
  floatingWord,
  mascotPicked = true,
  sculptChallenge = null,
  onSculptStroke,
  dragAcc = null,
  onAccDrop,
  showSocketForAcc = null,
  onMixChange,
  onKneadMetrics,
  onAddGroove,
  onFlickPlant,
  require3D = false,
  rendererRetryTick = 0,
  onRendererStateChange,
  className,
}: GameBenchCanvasProps) {
  const ui = getUiStrings(lang);
  const ui6 = getUiStringsV6(lang);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<ToHe3DStudio | null>(null);
  const [rendererState, setRendererState] = useState<BenchRendererState>('initializing');
  const rendererStateRef = useRef<BenchRendererState>('initializing');
  const stopLoopRef = useRef<(() => void) | null>(null);
  const onRendererStateChangeRef = useRef(onRendererStateChange);
  const require3DRef = useRef(require3D);
  const interactive = !require3D || rendererState === 'active';
  const is3DActive = rendererState === 'active';

  const simRef = useRef<ClaySimState>(createClaySim(require3D ? dna.mix / 100 : 0));
  const dnaRef = useRef<FigurineDNA>(dna);
  const phaseRef = useRef<CraftPhase>(phase);
  const dyeReadyRef = useRef<boolean>(dyeReady);
  const timeOfDayRef = useRef<FestivalTimeOfDay>(timeOfDay);
  const combRef = useRef<boolean>(combActive);
  const glazeRef = useRef<boolean>(glaze);
  const mascotPickedRef = useRef<boolean>(mascotPicked);
  const sculptRef = useRef<SculptChallengeState | null>(sculptChallenge);
  const showSocketRef = useRef<PropId | null>(showSocketForAcc);
  const dragPreviewRef = useRef<DragPreview3D | null>(null);
  const dragReleasedRef = useRef<AccDragState | null>(null);
  const onAccDropRef = useRef(onAccDrop);
  const onKneadMetricsRef = useRef(onKneadMetrics);

  const lastReportedMixRef = useRef<number>(dna.mix);
  const whistlePulseRef = useRef<number>(0);
  const launchRef = useRef<FlickLaunchState>({ offset: 0, vel: 0 });
  const prevSnapKeyRef = useRef<string>(`${dna.baseId}:${dna.faceId}:${dna.accId}`);
  const rectRef = useRef<CanvasRect>({ x: 0, y: 0, w: 320, h: 320 });
  const wakeRef = useRef<(() => void) | null>(null);

  // 3D turntable & dough dent state
  const viewRef = useRef({
    yaw: 0.14,
    yawVel: 0,
    pitch: 0,
    dentX: 0,
    dentY: 0,
    dentStrength: 0,
  });

  const metricsRef = useRef<KneadMetrics>({
    totalArc: 0,
    smoothArc: 0,
    reversals: 0,
    usedAutoAssist: false,
  });
  const kneadSampleRef = useRef({
    lastX: 0,
    lastY: 0,
    prevDx: 0,
    prevDy: 0,
    hasDir: false,
    lastReportAt: 0,
  });
  const sculptDragRef = useRef<{
    active: boolean;
    samples: Array<{ x: number; y: number }>;
    progress: number;
    pointer: { x: number; y: number } | null;
  }>({ active: false, samples: [], progress: 0, pointer: null });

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
    startTime: 0,
    carveStartX: 0,
    carveStartY: 0,
    carveCurX: 0,
    carveCurY: 0,
    isCarving: false,
    isKneading: false,
    isOrbiting: false,
  });

  const [mixTracker, setMixTracker] = useState<{ tick: number; pct: number }>({
    tick: resetSimTick,
    pct: dna.mix,
  });

  const blend = mixPigments(dna.p1, dna.p2, 1);

  useEffect(() => {
    onAccDropRef.current = onAccDrop;
    onKneadMetricsRef.current = onKneadMetrics;
    onRendererStateChangeRef.current = onRendererStateChange;
    require3DRef.current = require3D;
  });

  // Mount Three.js 3D Clay Studio once per retry. A retry changes the canvas key,
  // so a fresh WebGL context is created instead of reusing a lost one.
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    if (!glCanvas) return;
    rendererStateRef.current = 'initializing';
    setRendererState('initializing');
    onRendererStateChangeRef.current?.('initializing');

    const session = createBenchRendererSession({
      canvas: glCanvas,
      require3D,
      createStudio: () => new ToHe3DStudio(glCanvas),
      onState: (nextState) => {
        rendererStateRef.current = nextState;
        setRendererState(nextState);
        onRendererStateChangeRef.current?.(nextState);
        if (nextState === 'active') {
          wakeRef.current?.();
        } else {
          // Cancel in-flight gestures and stop the loop when the 3D surface
          // goes away. Legacy fallback keeps its own RAF loop.
          ptrRef.current.active = false;
          ptrRef.current.isCarving = false;
          ptrRef.current.isOrbiting = false;
          ptrRef.current.isKneading = false;
          sculptDragRef.current = { active: false, samples: [], progress: 0, pointer: null };
          dragPreviewRef.current = null;
          if (require3D) stopLoopRef.current?.();
        }
      },
      onContextLost: () => stopLoopRef.current?.(),
      onContextRestored: () => wakeRef.current?.(),
      onFallback: () => {
        // Cached sprites do not emit a fresh load; wake the vector fallback now.
        wakeRef.current?.();
        preloadGameSprites(() => wakeRef.current?.());
      },
    });
    const studio = session.getStudio();
    studioRef.current = studio;
    if (studio) {
      const box = containerRef.current?.getBoundingClientRect();
      if (box && box.width > 0 && box.height > 0) {
        studio.resize(box.width, box.height, Math.min(window.devicePixelRatio || 1, 2));
      }
    }
    return () => {
      session.dispose();
      if (studioRef.current === studio) studioRef.current = null;
    };
  }, [require3D, rendererRetryTick]);

  useEffect(() => {
    dnaRef.current = dna;
    const snapKey = `${dna.baseId}:${dna.faceId}:${dna.accId}`;
    if (prevSnapKeyRef.current !== snapKey) {
      prevSnapKeyRef.current = snapKey;
      if (phase === 'style' || phase === 'serve') {
        triggerClaySnapPop(simRef.current, 1);
      }
    }
    if (phase === 'dye' && (dna.mix === 0 || Math.abs(simRef.current.kneadProgress * 100 - dna.mix) > 15)) {
      simRef.current.kneadProgress = dna.mix / 100;
      lastReportedMixRef.current = dna.mix;
    }
    wakeRef.current?.();
  }, [dna, phase]);

  useEffect(() => {
    phaseRef.current = phase;
    launchRef.current = { offset: 0, vel: 0 };
    sculptDragRef.current = { active: false, samples: [], progress: 0, pointer: null };
    if (phase === 'style') {
      // Gently reset view toward front 3/4 showcase when entering Style
      viewRef.current.yawVel = 0;
    }
    wakeRef.current?.();
  }, [phase]);

  useEffect(() => {
    dyeReadyRef.current = dyeReady;
    timeOfDayRef.current = timeOfDay;
    combRef.current = combActive;
    glazeRef.current = glaze;
    mascotPickedRef.current = mascotPicked;
    sculptRef.current = sculptChallenge;
    showSocketRef.current = showSocketForAcc;
    wakeRef.current?.();
  }, [combActive, dyeReady, glaze, mascotPicked, sculptChallenge, showSocketForAcc, timeOfDay]);

  useEffect(() => {
    if (resetSimTick === 0) return;
    // Studio can remount with a nonzero reset generation after timeout.
    // Keep the session's saved mix in that case. Explicit Studio pigment and
    // new-order resets already set DNA mix to zero; legacy resets still do too.
    const resetMix = require3DRef.current ? dnaRef.current.mix : 0;
    resetClaySim(simRef.current, resetMix / 100);
    metricsRef.current = { totalArc: 0, smoothArc: 0, reversals: 0, usedAutoAssist: false };
    kneadSampleRef.current = { lastX: 0, lastY: 0, prevDx: 0, prevDy: 0, hasDir: false, lastReportAt: 0 };
    sculptDragRef.current = { active: false, samples: [], progress: 0, pointer: null };
    lastReportedMixRef.current = resetMix;
    launchRef.current = { offset: 0, vel: 0 };
    whistlePulseRef.current = 0;
    viewRef.current = { yaw: 0.14, yawVel: 0, pitch: 0, dentX: 0, dentY: 0, dentStrength: 0 };
    wakeRef.current?.();
  }, [resetSimTick]);

  useEffect(() => {
    if (popTick === 0) return;
    triggerClaySnapPop(simRef.current, 1.15);
    const b = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
    spawnCelebrationBurst(simRef.current, b.hex, '#F59E0B');
    wakeRef.current?.();
  }, [popTick]);

  useEffect(() => {
    if (celebrationTick === 0) return;
    const b = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1);
    spawnCelebrationBurst(simRef.current, b.hex, '#F59E0B');
    whistlePulseRef.current = 1;
    viewRef.current.yawVel = 2.4; // celebratory gentle 3D spin!
    triggerClaySnapPop(simRef.current, 1.15);
    wakeRef.current?.();
  }, [celebrationTick]);

  // Resolve accessory drag preview & magnetic drop against the 3D socket
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!dragAcc || !canvas) {
      dragPreviewRef.current = null;
      wakeRef.current?.();
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    const cx = dragAcc.clientX - bounds.left;
    const cy = dragAcc.clientY - bounds.top;
    const nx = bounds.width > 0 ? cx / bounds.width : 0.5;
    const ny = bounds.height > 0 ? cy / bounds.height : 0.5;
    const inside = nx >= -0.05 && nx <= 1.05 && ny >= -0.05 && ny <= 1.05;

    const sock = studioRef.current?.getAccessorySocketNormalized(dragAcc.accId) ?? { nx: 0.5, ny: 0.28 };
    const snapped = inside && Math.hypot(nx - sock.nx, ny - sock.ny) <= 0.26;

    if (dragAcc.released) {
      dragPreviewRef.current = null;
      if (dragReleasedRef.current !== dragAcc) {
        dragReleasedRef.current = dragAcc;
        onAccDropRef.current?.(dragAcc.accId, snapped);
      }
    } else if (inside) {
      dragPreviewRef.current = { accId: dragAcc.accId, nx, ny, snapped };
    } else {
      dragPreviewRef.current = null;
    }
    wakeRef.current?.();
  }, [dragAcc]);

  const reportMetrics = useCallback((force = false) => {
    const now = performance.now();
    if (!force && now - kneadSampleRef.current.lastReportAt < KNEAD_REPORT_MS) return;
    kneadSampleRef.current.lastReportAt = now;
    onKneadMetricsRef.current?.({ ...metricsRef.current });
  }, []);

  const syncMixProgress = useCallback(() => {
    const pct = Math.min(100, Math.round(simRef.current.kneadProgress * 100));
    if (pct !== lastReportedMixRef.current) {
      lastReportedMixRef.current = pct;
      setMixTracker({ tick: resetSimTick, pct });
      onMixChange(pct);
    }
  }, [onMixChange, resetSimTick]);

  // Main 60fps 3D + 2D HUD overlay render loop (sleeps cleanly when tab hidden)
  useEffect(() => {
    const overlay = overlayCanvasRef.current;
    const container = containerRef.current;
    if (!overlay || !container) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = 0;
    let width = 320;
    let height = 320;
    let dpr = 1;
    let running = false;

    const resize = () => {
      const box = container.getBoundingClientRect();
      width = Math.max(220, Math.round(box.width));
      height = Math.max(220, Math.round(box.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      overlay.width = Math.round(width * dpr);
      overlay.height = Math.round(height * dpr);
      overlay.style.width = `${width}px`;
      overlay.style.height = `${height}px`;
      rectRef.current = { x: width * 0.08, y: height * 0.05, w: width * 0.84, h: height * 0.88 };
      studioRef.current?.resize(width, height, dpr);
    };

    const drawSculptGuidesOverlay = (timeSec: number) => {
      const sc = sculptRef.current;
      if (!mascotPickedRef.current || !sc || sc.completed) return;
      const strokeIdx = Math.min(1, sc.stepIndex) as 0 | 1;
      const pts = getSculptStrokeCanvasPoints(rectRef.current, dnaRef.current.baseId, strokeIdx, dnaRef.current);
      if (pts.length < 2) return;

      ctx.save();
      // Soft glowing dashed guide trajectory
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255, 253, 246, 0.92)';
      ctx.lineWidth = 7;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -timeSec * 36;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = '#C93B2B';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Start pulsing beacon & end arrowhead target
      const start = pts[0];
      const end = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const pulse = 1 + Math.sin(timeSec * 5.2) * 0.16;

      ctx.fillStyle = 'rgba(201, 59, 43, 0.22)';
      ctx.beginPath();
      ctx.arc(start.x, start.y, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C93B2B';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(start.x, start.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Target arrow head
      const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
      ctx.save();
      ctx.translate(end.x, end.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#1C140D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Player's live stroke trace
      const samples = sculptDragRef.current.samples;
      if (samples.length >= 2) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 5;
        ctx.beginPath();
        samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawFrame = (ts: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        running = false;
        return;
      }
      // Studio stops until real WebGL is back. Legacy Stage Express keeps
      // a live illustrated preview of the current work while WebGL is lost.
      if (require3DRef.current && rendererStateRef.current !== 'active') {
        running = false;
        return;
      }
      const dt = lastTs === 0 ? 0.016 : Math.min(0.033, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      const timeSec = reducedMotion ? 0 : ts / 1000;

      stepClaySim(simRef.current, dt);
      if (whistlePulseRef.current > 0) whistlePulseRef.current = Math.max(0, whistlePulseRef.current - dt * 1.4);

      const v = viewRef.current;
      v.dentStrength = Math.max(0, v.dentStrength - dt * 3.8);
      if (!ptrRef.current.isOrbiting) {
        v.yaw += v.yawVel * dt;
        v.yawVel *= Math.exp(-3.4 * dt);
        // Gentle elastic settle toward flattering 3/4 showcase when idle & near front
        if (Math.abs(v.yawVel) < 0.08 && Math.abs(v.yaw) < 0.35) {
          v.yaw += (0.14 - v.yaw) * Math.min(1, dt * 1.6);
        }
        v.pitch += (0 - v.pitch) * Math.min(1, dt * 3.0);
      }

      if (launchRef.current.offset !== 0 || launchRef.current.vel !== 0) {
        stepFlickLaunch(launchRef.current, dt, height);
      }

      const curPhase = phaseRef.current;
      const curDna = dnaRef.current;
      const atmo = timeOfDayRef.current;
      const sc = sculptRef.current;

      // 1. Render real-time 3D WebGL scene only while its context is live
      if (studioRef.current && rendererStateRef.current === 'active') {
        studioRef.current.render(
          {
            phase: curPhase,
            dna: curDna,
            timeOfDay: atmo,
            glaze: glazeRef.current,
            swirlAngle: simRef.current.swirlAngle,
            dentX: v.dentX,
            dentY: v.dentY,
            dentStrength: v.dentStrength,
            sculptStep: mascotPickedRef.current ? (sc?.stepIndex ?? 2) : 0,
            sculptStrokeProgress: sculptDragRef.current.progress,
            yaw: v.yaw,
            pitch: v.pitch,
            bounce: simRef.current.snapScale,
            whistlePulse: whistlePulseRef.current,
            flickOffset: launchRef.current.offset / Math.max(1, height),
            showSocketForAcc: curPhase === 'style' ? showSocketRef.current : null,
            dragPreviewAcc: curPhase === 'style' ? dragPreviewRef.current : null,
          },
          timeSec,
        );
      }

      // 2. Render transparent 2D HUD overlay. Legacy routes keep their illustrated
      // 2D fallback when WebGL is unavailable; Studio never enters this branch.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const figRect: CanvasRect = {
        ...rectRef.current,
        y: rectRef.current.y - launchRef.current.offset,
      };

      if (usesIllustratedBench(require3DRef.current, rendererStateRef.current)) {
        renderIllustratedWorkbench(ctx, width, height, timeSec, atmo);
        if (curPhase === 'dye') {
          renderTactileRawDoughBench(ctx, rectRef.current, timeSec, simRef.current, curDna, whistlePulseRef.current, atmo);
        } else if (curPhase === 'sculpt' && (!mascotPickedRef.current || (sc && !sc.completed))) {
          renderSculptGuideOverlay(
            ctx,
            rectRef.current,
            curDna.baseId,
            curDna,
            mascotPickedRef.current ? (sc?.stepIndex ?? 0) : 0,
            sculptDragRef.current.progress,
            sculptDragRef.current.pointer,
            timeSec,
          );
        } else {
          renderIllustratedFigurine(ctx, curDna, figRect, {
            timeSec,
            bounce: simRef.current.snapScale,
            whistlePulse: whistlePulseRef.current,
            glaze: glazeRef.current,
            timeOfDay: atmo,
          });
        }
      } else if (curPhase === 'sculpt') {
        drawSculptGuidesOverlay(timeSec);
      }

      // Live 3-tooth bamboo comb preview stroke in Style + Comb tab
      const p = ptrRef.current;
      if (curPhase === 'style' && combRef.current && p.isCarving) {
        ctx.save();
        ctx.strokeStyle = 'rgba(28, 20, 13, 0.55)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.4;
        for (const offset of [-4, 0, 4]) {
          ctx.beginPath();
          ctx.moveTo(p.carveStartX, p.carveStartY + offset);
          ctx.lineTo(p.carveCurX, p.carveCurY + offset);
          ctx.stroke();
        }
        ctx.restore();
      }

      renderPointerTrail(ctx, simRef.current, width, height);
      renderParticles(
        ctx,
        simRef.current,
        rectRef.current.x + rectRef.current.w * 0.5,
        rectRef.current.y + rectRef.current.h * 0.5,
        Math.min(rectRef.current.w, rectRef.current.h) * 0.42,
      );

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        running = false;
      }
    };

    const stop = () => {
      running = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const wake = () => {
      if (require3DRef.current && rendererStateRef.current !== 'active') {
        return;
      }
      if (running) return;
      running = true;
      lastTs = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    };
    wakeRef.current = wake;
    stopLoopRef.current = stop;

    resize();
    wake();

    const ro = new ResizeObserver(() => {
      resize();
      wake();
    });
    ro.observe(container);

    const onVis = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      stop();
      wakeRef.current = null;
      if (stopLoopRef.current === stop) stopLoopRef.current = null;
    };
  }, []);

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = overlayCanvasRef.current;
    if (!c) return { x: 0, y: 0, w: 320, h: 320 };
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    sounds?.unlockAndStartBgm();
    const { x, y, w, h } = toLocal(e);
    const curPhase = phaseRef.current;

    // 1. Tap the 3D crimson "tò te" whistle for a joyful two-note flute call!
    if (!combRef.current) {
      const wPos = studioRef.current?.getWhistleNormalized(curPhase) ?? { nx: 0.72, ny: 0.78 };
      if (Math.hypot(x - wPos.nx * w, y - wPos.ny * h) <= Math.max(36, Math.min(w, h) * 0.11)) {
        whistlePulseRef.current = 1;
        sounds?.playGameSfx('sfx-whistle-tote', 0.8);
        wakeRef.current?.();
        return;
      }
    }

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
      startTime: now,
      carveStartX: x,
      carveStartY: y,
      carveCurX: x,
      carveCurY: y,
      isCarving: curPhase === 'style' && combRef.current,
      isKneading: curPhase === 'dye' && dyeReadyRef.current,
      isOrbiting: (curPhase === 'style' && !combRef.current) || curPhase === 'serve',
    };

    if (curPhase === 'dye' && dyeReadyRef.current) {
      const nx = ((x / Math.max(1, w)) - 0.5) * 2.2;
      const ny = ((y / Math.max(1, h)) - 0.5) * 2.2;
      viewRef.current.dentX = nx;
      viewRef.current.dentY = ny;
      viewRef.current.dentStrength = 0.85;
      kneadSampleRef.current.lastX = x;
      kneadSampleRef.current.lastY = y;
      kneadSampleRef.current.hasDir = false;
      const accentHex = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1).highlightHex;
      applyPointerImpulse(simRef.current, nx, ny, 0.08, -0.05, accentHex);
      pushPointerTrail(simRef.current, x / w, y / h, accentHex);
      sounds?.playGameSfx('sfx-clay-squish', 0.55, 80);
      syncMixProgress();
    } else if (curPhase === 'sculpt' && mascotPickedRef.current && sculptRef.current && !sculptRef.current.completed) {
      sculptDragRef.current = { active: true, samples: [{ x, y }], progress: 0, pointer: { x, y } };
      sounds?.playGameSfx('sfx-clay-squish', 0.45, 70);
    }
    wakeRef.current?.();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    const p = ptrRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    const { x, y, w, h } = toLocal(e);
    const curPhase = phaseRef.current;
    const dx = x - p.lastX;
    const dy = y - p.lastY;

    if (curPhase === 'dye' && p.isKneading) {
      const nx = ((x / Math.max(1, w)) - 0.5) * 2.2;
      const ny = ((y / Math.max(1, h)) - 0.5) * 2.2;
      const rad = Math.min(w, h) * 0.34;
      viewRef.current.dentX = nx;
      viewRef.current.dentY = ny;
      viewRef.current.dentStrength = 1.0;

      // The review uses foldGain's unit-circle endpoints. Keep the existing
      // stall's input response unchanged outside this opt-in.
      const gain = normalizedFolds
        ? foldGain(
            (p.lastX - w / 2) / rad, (p.lastY - h / 2) / rad,
            (x - w / 2) / rad, (y - h / 2) / rad,
          )
        : foldGain(dx, dy, rad, KNEAD_GAIN);
      if (gain > 0) {
        const accentHex = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1).highlightHex;
        const prevProg = simRef.current.kneadProgress;
        applyPointerImpulse(simRef.current, nx, ny, (dx / Math.max(1, w)) * 6, (dy / Math.max(1, h)) * 6, accentHex);
        simRef.current.kneadProgress = Math.min(1, prevProg + gain);
        syncMixProgress();
      }

      const ks = kneadSampleRef.current;
      const segDx = x - ks.lastX;
      const segDy = y - ks.lastY;
      const segLen = Math.hypot(segDx, segDy);
      if (segLen >= KNEAD_SAMPLE_PX) {
        const normSeg = segLen / Math.max(1, rad);
        metricsRef.current.totalArc += normSeg;
        if (ks.hasDir) {
          const prevLen = Math.hypot(ks.prevDx, ks.prevDy) || 1;
          const cos = (ks.prevDx * segDx + ks.prevDy * segDy) / (prevLen * segLen);
          if (cos >= 0.25) metricsRef.current.smoothArc += normSeg;
          else if (cos <= -0.35) metricsRef.current.reversals += 1;
        } else {
          metricsRef.current.smoothArc += normSeg;
        }
        ks.prevDx = segDx;
        ks.prevDy = segDy;
        ks.lastX = x;
        ks.lastY = y;
        ks.hasDir = true;
        reportMetrics(false);
      }

      if (Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 8) {
        pushPointerTrail(simRef.current, x / w, y / h, mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1).highlightHex);
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
      if (Math.hypot(x - p.lastSquishX, y - p.lastSquishY) >= 48) {
        sounds?.playGameSfx('sfx-clay-squish', 0.42, 110);
        p.lastSquishX = x;
        p.lastSquishY = y;
      }
    } else if (curPhase === 'sculpt' && sculptDragRef.current.active && sculptRef.current && !sculptRef.current.completed) {
      const sd = sculptDragRef.current;
      const last = sd.samples[sd.samples.length - 1];
      if (!last || Math.hypot(x - last.x, y - last.y) >= 4) {
        sd.samples.push({ x, y });
        const strokeIdx = Math.min(1, sculptRef.current.stepIndex) as 0 | 1;
        const score = evaluateSculptGesture(rectRef.current, dnaRef.current.baseId, strokeIdx, sd.samples, dnaRef.current);
        sd.progress = score.progress;
      }
      sd.pointer = { x, y };
      if (Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 8) {
        pushPointerTrail(simRef.current, x / w, y / h, '#F59E0B');
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
    } else if (curPhase === 'style' && p.isCarving && combRef.current) {
      p.carveCurX = x;
      p.carveCurY = y;
    } else if (p.isOrbiting) {
      // Smooth 360° interactive 3D turntable rotation!
      viewRef.current.yaw += (dx / Math.max(1, w)) * 5.2;
      viewRef.current.yawVel = (dx / Math.max(1, w)) * 18;
      viewRef.current.pitch = Math.max(-0.28, Math.min(0.28, viewRef.current.pitch + (dy / Math.max(1, h)) * 1.4));
    }

    p.lastX = x;
    p.lastY = y;
    wakeRef.current?.();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = ptrRef.current;
    if (!p.active || p.id !== e.pointerId) return;
    p.active = false;
    p.isOrbiting = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const { x, y, w, h } = toLocal(e);
    const curPhase = phaseRef.current;

    if (p.isKneading) {
      p.isKneading = false;
      kneadSampleRef.current.hasDir = false;
      reportMetrics(true);
      wakeRef.current?.();
      return;
    }

    if (curPhase === 'sculpt' && sculptDragRef.current.active) {
      const sd = sculptDragRef.current;
      sd.active = false;
      const samples = sd.samples;
      sd.samples = [];
      sd.progress = 0;
      sd.pointer = null;
      if (sculptRef.current && !sculptRef.current.completed && samples.length >= 2) {
        const strokeIdx = Math.min(1, sculptRef.current.stepIndex) as 0 | 1;
        const score = evaluateSculptGesture(rectRef.current, dnaRef.current.baseId, strokeIdx, samples, dnaRef.current);
        let pathLen = 0;
        for (let i = 1; i < samples.length; i += 1) {
          pathLen += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
        }
        if (score.complete) onSculptStroke?.(score.accuracy);
        else if (pathLen > 24) onSculptStroke?.(0);
      }
      wakeRef.current?.();
      return;
    }

    if (curPhase === 'style' && p.isCarving && combRef.current) {
      p.isCarving = false;
      if (Math.hypot(x - p.carveStartX, y - p.carveStartY) >= 12) {
        const gx = w * 0.25;
        const gy = h * 0.22;
        const gw = w * 0.50;
        const gh = h * 0.52;
        const stroke = normalizeGrooveStroke(
          (p.carveStartX - gx) / gw,
          (p.carveStartY - gy) / gh,
          (x - gx) / gw,
          (y - gy) / gh,
        );
        onAddGroove(stroke);
        sounds?.playGameSfx('sfx-comb-carve', 0.7);
      }
      wakeRef.current?.();
      return;
    }

    if (allowFlickToPlant && onFlickPlant && curPhase === 'style' && !combRef.current) {
      const dy = y - p.startY;
      const elapsedSec = Math.max(0.05, (performance.now() - p.startTime) / 1000);
      if (dy < -55 && dy / elapsedSec < -220) {
        launchRef.current = startFlickLaunch(h);
        onFlickPlant();
        wakeRef.current?.();
      }
    }
  };

  /** Dedicated cancel path: never commits grooves, sculpt strokes or flicks. */
  const handlePointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = ptrRef.current;
    if (p.id !== e.pointerId) return;
    p.active = false;
    p.isCarving = false;
    p.isOrbiting = false;
    if (p.isKneading) {
      p.isKneading = false;
      kneadSampleRef.current.hasDir = false;
      reportMetrics(true);
    }
    sculptDragRef.current = { active: false, samples: [], progress: 0, pointer: null };
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    wakeRef.current?.();
  };

  const handleAutoKnead = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.unlockAndStartBgm();
    applyAutoKneadBurst(simRef.current);
    viewRef.current.dentStrength = 0.7;
    metricsRef.current.usedAutoAssist = true;
    metricsRef.current.totalArc += 0.09;
    metricsRef.current.smoothArc += 0.085;
    sounds?.playGameSfx('sfx-clay-squish', 0.72, 60);
    syncMixProgress();
    reportMetrics(true);
    wakeRef.current?.();
  };

  const handleSpin360 = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.playGameSfx('sfx-bamboo-tap', 0.45);
    viewRef.current.yawVel = 4.6;
    wakeRef.current?.();
  };

  const handleOrbitStep = (deltaYaw: number) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.playGameSfx('sfx-bamboo-tap', 0.35);
    viewRef.current.yaw += deltaYaw;
    viewRef.current.yawVel = deltaYaw * 2.2;
    wakeRef.current?.();
  };

  const handleBlowWhistle = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.unlockAndStartBgm();
    whistlePulseRef.current = 1;
    sounds?.playGameSfx('sfx-whistle-tote', 0.8);
    wakeRef.current?.();
  };

  const handlePresetCarve = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.unlockAndStartBgm();
    const stroke = BENCH_PRESET_CARVES[dnaRef.current.grooves.length % BENCH_PRESET_CARVES.length];
    onAddGroove(stroke);
    sounds?.playGameSfx('sfx-comb-carve', 0.7);
    wakeRef.current?.();
  };

  const handlePlantFromBench = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    if (!allowFlickToPlant || !onFlickPlant) return;
    sounds?.unlockAndStartBgm();
    const h = overlayCanvasRef.current?.getBoundingClientRect().height || 360;
    launchRef.current = startFlickLaunch(h);
    onFlickPlant();
    wakeRef.current?.();
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    const curPhase = phaseRef.current;
    if (e.key === 'ArrowLeft' && (curPhase === 'style' || curPhase === 'serve')) {
      e.preventDefault();
      handleOrbitStep(-0.35);
      return;
    }
    if (e.key === 'ArrowRight' && (curPhase === 'style' || curPhase === 'serve')) {
      e.preventDefault();
      handleOrbitStep(0.35);
      return;
    }
    if (e.key === 'ArrowUp' && (curPhase === 'style' || curPhase === 'serve')) {
      e.preventDefault();
      viewRef.current.pitch = Math.max(-0.28, Math.min(0.28, viewRef.current.pitch - 0.1));
      wakeRef.current?.();
      return;
    }
    if (e.key === 'ArrowDown' && (curPhase === 'style' || curPhase === 'serve')) {
      e.preventDefault();
      viewRef.current.pitch = Math.max(-0.28, Math.min(0.28, viewRef.current.pitch + 0.1));
      wakeRef.current?.();
      return;
    }
    if (e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      handleBlowWhistle();
      return;
    }
    if ((e.key === 'c' || e.key === 'C') && curPhase === 'style' && combRef.current) {
      e.preventDefault();
      handlePresetCarve();
      return;
    }
    if ((e.key === 'p' || e.key === 'P') && allowFlickToPlant && onFlickPlant && curPhase === 'style' && !combRef.current) {
      e.preventDefault();
      handlePlantFromBench();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (curPhase === 'dye' && dyeReadyRef.current) {
        handleAutoKnead();
      } else if (curPhase === 'sculpt' && mascotPickedRef.current && sculptRef.current && !sculptRef.current.completed) {
        sounds?.unlockAndStartBgm();
        onSculptStroke?.(SCULPT_TAP_ASSIST_ACCURACY);
      } else if (curPhase === 'style' && combRef.current) {
        handlePresetCarve();
      } else if (allowFlickToPlant && onFlickPlant && curPhase === 'style' && !combRef.current) {
        handlePlantFromBench();
      } else {
        handleBlowWhistle();
      }
    }
  };

  const displayMix = mixTracker.tick === resetSimTick ? mixTracker.pct : dna.mix;
  const sculptActive = phase === 'sculpt' && mascotPicked && sculptChallenge && !sculptChallenge.completed;
  const mascotName = GAME_LANG_PROFILES[lang].bases[dna.baseId].native;
  const doughColorName = lang === 'vi' ? blend.nameVi : blend.nameEn;
  const benchAriaLabel =
    phase === 'dye'
      ? `${ui.benchCanvasTitle} — ${doughColorName}, ${displayMix}%`
      : phase === 'sculpt'
        ? `${ui.benchCanvasTitle} — ${mascotPicked ? mascotName : ui6.sculptPickMascotFirst}${sculptActive ? ` (${ui6.sculptStepProgress(sculptChallenge?.stepIndex ?? 0, 2)})` : ''}`
        : `${ui.benchCanvasTitle} — ${mascotName} (${doughColorName})`;

  const pill =
    'pointer-events-none inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[#DFD2B8] bg-[#FFFDF8]/95 px-3 py-1.5 text-[11px] font-bold text-[#1C140D] shadow-[0_2px_0_#CBB896]';

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border border-[#DFD2B8] bg-[#E9D9BC] shadow-[0_3px_0_#CBB896]',
        className,
      )}
    >
      {/* Layer 1: Real-Time Three.js PBR 3D Clay Workshop. Keyed by retry tick
          so a fresh WebGL context is created instead of reusing a lost one. */}
      <canvas
        key={rendererRetryTick}
        ref={glCanvasRef}
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 block h-full w-full', !is3DActive && 'hidden')}
      />

      {/* Layer 2: Interactive Pointer + 2D Guide Overlay (and legacy 2D fallback).
          When Studio requires 3D and the context is not active, input is disabled
          so no stroke, knead, groove or orbit can register against a dead surface. */}
      <AccessibleCanvas
        ref={overlayCanvasRef}
        ariaLabel={benchAriaLabel}
        focusable={interactive}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleCanvasKeyDown}
        onLostPointerCapture={(e) => {
          if (ptrRef.current.active && ptrRef.current.id === e.pointerId) handlePointerCancel(e);
        }}
        data-testid="bench-canvas"
        className={cn(
          'clay-canvas-surface relative z-10 block h-full w-full touch-none',
          interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none cursor-default',
        )}
      >
        {benchAriaLabel}
      </AccessibleCanvas>

      {/* Interactive 3D Orbit & 360° Spin controls in Style & Serve phases */}
      {is3DActive && (phase === 'style' || phase === 'serve') && (
        <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1">
          <button
            type="button"
            data-testid="bench-rotate-left"
            onClick={() => handleOrbitStep(-0.35)}
            aria-label={ui.benchRotateLeftAria}
            className="teak-btn inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2"
          >
            <RotateCcw className="size-4 text-[#916033]" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="bench-spin-360"
            onClick={handleSpin360}
            aria-label={ui.benchSpin360Aria}
            className="teak-btn inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 font-mono text-[10px] font-extrabold"
          >
            <RotateCw className="size-3.5 text-[#916033]" aria-hidden="true" />
            <span>360°</span>
          </button>
          <button
            type="button"
            data-testid="bench-rotate-right"
            onClick={() => handleOrbitStep(0.35)}
            aria-label={ui.benchRotateRightAria}
            className="teak-btn inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2"
          >
            <RotateCw className="size-4 text-[#916033]" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Accessible single-pointer Whistle button (top-right in dye/sculpt, bottom-right in style/serve) */}
      {interactive && !combActive && (
        <button
          type="button"
          data-testid="bench-whistle-btn"
          onClick={handleBlowWhistle}
          aria-label={ui.benchWhistleAria}
          className={cn(
            'teak-btn absolute right-2.5 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 text-[#C93B2B]',
            phase === 'style' || phase === 'serve' ? 'bottom-2.5' : 'top-2.5',
          )}
        >
          <Volume2 className="size-4" aria-hidden="true" />
        </button>
      )}

      {/* Accessible single-pointer preset comb-carve button when comb is active */}
      {interactive && phase === 'style' && combActive && (
        <button
          type="button"
          data-testid="bench-comb-carve-btn"
          onClick={handlePresetCarve}
          className="teak-btn absolute bottom-2.5 right-2.5 z-20 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
        >
          <Scissors className="size-4 text-[#916033]" aria-hidden="true" />
          <span>{ui.autoCarveBtn}</span>
        </button>
      )}

      {/* Floating word bubble: target word + phonetic; meaning only per gloss setting */}
      {floatingWord &&
        (() => {
          const gloss =
            glossLang === 'vi' && floatingWord.lang !== 'vi'
              ? floatingWord.word.meaningVi
              : glossLang === 'en' && floatingWord.lang !== 'en'
                ? floatingWord.word.meaningEn
                : '';
          return (
            <button
              key={floatingWord.id}
              type="button"
              onClick={() => {
                sounds?.unlockAndStartBgm();
                sounds?.playNativeVoice(floatingWord.lang, floatingWord.word.audioKey, floatingWord.word.native, {
                  forceUnmute: true,
                });
              }}
              className="word-popup-glow absolute left-2 top-2 z-20 inline-flex max-w-[70%] cursor-pointer items-center gap-1.5 rounded-full border border-[#DFD2B8] bg-[#FFFDF8]/96 px-2.5 py-1 text-left shadow-[0_3px_0_#CBB896] transition-transform active:translate-y-px sm:left-3 sm:top-3 sm:max-w-[54%] sm:gap-2 sm:px-3.5 sm:py-1.5"
            >
              <span
                className="size-2.5 shrink-0 rounded-full ring-2 ring-white sm:size-3"
                style={{ backgroundColor: floatingWord.accentHex ?? blend.hex }}
              />
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-serif text-xs font-bold text-[#1C140D] sm:text-sm">
                  {floatingWord.word.native}
                  {gloss && <span className="ml-1.5 font-sans text-[11px] font-medium text-[#5C4A38] sm:text-xs">— {gloss}</span>}
                </span>
                <span className="block truncate font-mono text-[9px] font-semibold text-[#916033] sm:text-[10px]">
                  {floatingWord.word.phonetic}
                </span>
              </span>
              <Volume2 className="size-3.5 shrink-0 text-[#C93B2B] sm:size-4" aria-hidden="true" />
            </button>
          );
        })()}

      {/* Dye: kneading bar + Quick Knead assist */}
      {phase === 'dye' &&
        interactive &&
        (dyeReady ? (
          <div className="absolute inset-x-2.5 bottom-2.5 z-20 flex items-center justify-between gap-2">
            <span className={pill}>
              <span className="size-3 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: blend.hex }} />
              <span className="font-mono font-extrabold tabular-nums text-[#C93B2B]">{displayMix}%</span>
              <Hand className="size-3.5 shrink-0 text-[#916033]" aria-hidden="true" />
              <span className="truncate">{displayMix >= 80 ? ui.doughReadyHint : ui6.kneadSwirlCta}</span>
            </span>
            <button
              type="button"
              data-testid="quick-knead-btn"
              onClick={handleAutoKnead}
              className="teak-btn inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
            >
              <Wand2 className="size-4" aria-hidden="true" />
              <span>{ui.quickKneadBtn}</span>
            </button>
          </div>
        ) : (
          <div className={cn(pill, 'absolute bottom-2.5 left-1/2 z-20 max-w-[92%] -translate-x-1/2')}>
            <Sparkles className="size-3.5 shrink-0 text-[#D7A764]" aria-hidden="true" />
            <span className="truncate">{ui.dyePrompt}</span>
          </div>
        ))}

      {/* Sculpt: pick-first hint or live gesture hint */}
      {phase === 'sculpt' && interactive && (!mascotPicked || sculptActive) && (
        <div className={cn(pill, 'absolute bottom-2.5 left-1/2 z-20 max-w-[92%] -translate-x-1/2')}>
          <Hand className="size-3.5 shrink-0 text-[#916033]" aria-hidden="true" />
          <span className="truncate">
            {!mascotPicked
              ? ui6.sculptPickMascotFirst
              : `${ui6.sculptStepProgress(sculptChallenge?.stepIndex ?? 0, 2)} · ${ui6.sculptGestureHints[dna.baseId]}`}
          </span>
        </div>
      )}

      {/* Style: drop target hint while dragging */}
      {phase === 'style' && interactive && dragAcc && !dragAcc.released && (
        <div className={cn(pill, 'absolute bottom-2.5 left-1/2 z-20 max-w-[92%] -translate-x-1/2')}>
          <Sparkles className="size-3.5 shrink-0 text-[#D7A764]" aria-hidden="true" />
          <span className="truncate">{ui6.dropAccHere}</span>
        </div>
      )}

      {/* Stage Express upward-flick / single-pointer plant button */}
      {allowFlickToPlant && interactive && phase === 'style' && !combActive && !dragAcc && (
        <button
          type="button"
          data-testid="bench-plant-btn"
          onClick={handlePlantFromBench}
          className="absolute bottom-2.5 left-1/2 z-20 inline-flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C93B2B] px-4 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:bg-[#B23223] active:scale-95"
        >
          <ArrowUp className="size-3.5 shrink-0 animate-bounce" aria-hidden="true" />
          <span>{ui.flickUpHint}</span>
        </button>
      )}
    </div>
  );
}
