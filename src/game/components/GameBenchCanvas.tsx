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
import { doughContact } from '@/game/engine/tohe3d/doughPlasticity';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand, RotateCw, Sparkles, Wand2 } from 'lucide-react';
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
  evaluateSculptGesture, canReleaseStroke,
  getSculptStrokeCanvasPoints,
} from '@/game/engine/accessoryAnchors';
import {
  ToHe3DStudio,
  clampStudioDpr,
  detectWebGLQualityTier,
  resolveWebGLQualityProfile,
  type DragPreview3D,
} from '@/game/engine/tohe3d/ToHe3DScene';
import type { ClayPartChannel, ClayPartColors } from '@/game/engine/tohe3d/clayMaterials';
import { pullTail, stampScale, type CarpTool, type CarpForm } from '@/atelier/engine/carpForm';
import type { ClayBrushTool, ClaySculptOp } from '@/game/engine/tohe3d/clayBrushEngine';
import {
  computeTangentStrokeOffsets,
  projectCanvasToCanonicalUv,
  resolveBenchCursorClass,
  shouldPerformSurfaceRaycast,
} from '@/game/engine/tohe3d/surfaceCursorMath';
import {
  createBenchRendererSession,
  usesIllustratedBench,
  type BenchRendererState,
} from '@/game/engine/benchRenderer';
import type {
  CraftPhase,
  FestivalTimeOfDay,
  KneadMetrics,
  SculptChallengeState,
} from '@/game/engine/craftLoopEngine';
import { STUDIO_COPY, type StudioLang } from '@/studio/copy';
import type { StudioFinishId } from '@/studio/studioEconomy';
import type { StudioAccessoryId, StudioBaseId } from '@/studio/worldCatalog';
import { triggerHaptic } from '@/game/audio/haptics';
import { cn } from '@/lib/utils';

type PropId = Exclude<AccessoryId, 'none'>;

/** Accessory drag driven from the tray (client/viewport coordinates). */
export interface AccDragState {
  accId: PropId;
  clientX: number;
  clientY: number;
  released: boolean;
}

interface GameBenchCanvasProps {
  sounds:
    | (Pick<typeof import('@/game/audio/soundEngine'), 'playGameSfx' | 'unlockAndStartBgm'> &
        Partial<
          Pick<
            typeof import('@/game/audio/soundEngine'),
            'startTactileDrag' | 'updateTactileDrag' | 'stopTactileDrag'
          >
        >)
    | null;
  normalizedFolds?: boolean;
  phase: CraftPhase;
  dyeReady: boolean;
  manualOnly?: boolean;
  dna: FigurineDNA;
  lang: StudioLang;
  timeOfDay: FestivalTimeOfDay;
  combActive: boolean;
  brushActive?: boolean;
  brushTool?: ClayBrushTool;
  brushRadius?: number;
  brushStrength?: number;
  brushSymmetry?: boolean;
  sculptOps?: ClaySculptOp[];
  onAddSculptOps?: (ops: ClaySculptOp[]) => void;
  paintActive?: boolean;
  paintSwatchHex?: string;
  solidPrimary?: boolean;
  onPickClayChannel?: (channel: ClayPartChannel) => void;
  glaze?: boolean;
  activeFinish?: StudioFinishId | null;
  swirlAngle?: number;
  partColors?: ClayPartColors;
  studioBaseId?: StudioBaseId;
  studioAccId?: StudioAccessoryId;
  allowFlickToPlant?: boolean;
  celebrationTick: number;
  popTick?: number;
  resetSimTick: number;
  mascotPicked?: boolean;
  sculptChallenge?: SculptChallengeState | null;
  onSculptStroke?: (accuracy01: number, dx: number, dy: number) => void;
  carpTool?: CarpTool;
  onCarpEdit?: (form: CarpForm | null) => void;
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
  /** Registers an on-demand 3D snapshot capture callback for local Studio keepsakes. */
  onRegisterSnapshot?: (capture: (() => string | null) | null) => void;
  className?: string;
}

const KNEAD_GAIN = 0.4;
const KNEAD_SAMPLE_PX = 6;
const KNEAD_REPORT_MS = 120;

export function GameBenchCanvas({
  sounds,
  normalizedFolds = false,
  phase,
  dyeReady,
  manualOnly = false,
  dna,
  lang,
  timeOfDay,
  combActive,
  brushActive = false,
  brushTool = 'push',
  brushRadius = 0.28,
  brushStrength = 0.08,
  brushSymmetry = true,
  sculptOps,
  onAddSculptOps,
  paintActive = false,
  paintSwatchHex,
  solidPrimary = false,
  onPickClayChannel,
  glaze = false,
  activeFinish = null,
  swirlAngle,
  partColors,
  studioBaseId,
  studioAccId,
  allowFlickToPlant = false,
  celebrationTick,
  popTick = 0,
  resetSimTick,
  mascotPicked = true,
  sculptChallenge = null,
  onSculptStroke,
  carpTool = 'turn',
  onCarpEdit,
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
  onRegisterSnapshot,
  className,
}: GameBenchCanvasProps) {
  const benchCopy = STUDIO_COPY[lang].bench;
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<ToHe3DStudio | null>(null);
  const [rendererState, setRendererState] = useState<BenchRendererState>('initializing');
  const rendererStateRef = useRef<BenchRendererState>('initializing');
  const [overClay3D, setOverClay3D] = useState<boolean>(false);
  const overClay3DRef = useRef<boolean>(false);
  const stopLoopRef = useRef<(() => void) | null>(null);
  const onRendererStateChangeRef = useRef(onRendererStateChange);
  const require3DRef = useRef(require3D);
  const interactive = !require3D || rendererState === 'active';
  const is3DActive = rendererState === 'active';

  const simRef = useRef<ClaySimState>(createClaySim(require3D ? dna.mix / 100 : 0));
  const carpToolRef = useRef(carpTool);
  const carpDrag = useRef<{
    id: number; x: number; y: number; angle: number; side: -1 | 1;
    start: CarpForm; pressure: number; tool: 'tail' | 'scale';
  } | null>(null);
  const dnaRef = useRef<FigurineDNA>(dna);
  const phaseRef = useRef<CraftPhase>(phase);
  const dyeReadyRef = useRef<boolean>(dyeReady);
  const timeOfDayRef = useRef<FestivalTimeOfDay>(timeOfDay);
  const combRef = useRef<boolean>(combActive);
  const brushActiveRef = useRef<boolean>(brushActive);
  const brushToolRef = useRef<ClayBrushTool>(brushTool);
  const brushRadiusRef = useRef<number>(brushRadius);
  const brushStrengthRef = useRef<number>(brushStrength);
  const brushSymmetryRef = useRef<boolean>(brushSymmetry);
  const sculptOpsRef = useRef<ClaySculptOp[] | undefined>(sculptOps);
  const onAddSculptOpsRef = useRef(onAddSculptOps);
  const paintActiveRef = useRef<boolean>(paintActive);
  const paintSwatchHexRef = useRef<string | undefined>(paintSwatchHex);
  const solidPrimaryRef = useRef<boolean>(solidPrimary);
  const onPickClayChannelRef = useRef(onPickClayChannel);
  const glazeRef = useRef<boolean>(glaze);
  const activeFinishRef = useRef<StudioFinishId | null>(activeFinish);
  const swirlAngleOverrideRef = useRef<number | undefined>(swirlAngle);
  const partColorsRef = useRef<ClayPartColors | undefined>(partColors);
  const studioBaseIdRef = useRef<StudioBaseId | undefined>(studioBaseId);
  const studioAccIdRef = useRef<StudioAccessoryId | undefined>(studioAccId);
  const mascotPickedRef = useRef<boolean>(mascotPicked);
  const sculptRef = useRef<SculptChallengeState | null>(sculptChallenge);
  const showSocketRef = useRef<PropId | null>(showSocketForAcc);
  const dragPreviewRef = useRef<DragPreview3D | null>(null);
  const dragReleasedRef = useRef<AccDragState | null>(null);
  const onAccDropRef = useRef(onAccDrop);
  const onKneadMetricsRef = useRef(onKneadMetrics);
  const onRegisterSnapshotRef = useRef(onRegisterSnapshot);
  const brushStrokeOpsRef = useRef<ClaySculptOp[]>([]);

  const lastReportedMixRef = useRef<number>(dna.mix);
  const soundsRef = useRef(sounds);
  const whistlePulseRef = useRef<number>(0);
  const launchRef = useRef<FlickLaunchState>({ offset: 0, vel: 0 });
  const prevSnapKeyRef = useRef<string>(`${dna.baseId}:${dna.faceId}:${dna.accId}`);
  const rectRef = useRef<CanvasRect>({ x: 0, y: 0, w: 320, h: 320 });
  const wakeRef = useRef<(() => void) | null>(null);

  // 3D turntable, camera zoom & dough dent state
  const spin = useRef<{ yaw: number; start: number } | null>(null);
  const [stepRotation, setStepRotation] = useState(false);
  const viewRef = useRef({
    yaw: 0.14,
    yawVel: 0,
    pitch: 0,
    zoom: 1,
    dentX: 0,
    dentY: 0,
    dentStrength: 0,
  });

  // Active multi-touch pointers for two-finger pinch-to-zoom in Style & Serve
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number>(0);
  const pinchStartZoomRef = useRef<number>(1);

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
    ready?: boolean;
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
    lastTime: 0,
    carveStartX: 0,
    carveStartY: 0,
    carveCurX: 0,
    carveCurY: 0,
    lastBrushX: 0,
    lastBrushY: 0,
    isCarving: false,
    isBrushing: false,
    isKneading: false,
    isOrbiting: false,
  });

  const hoverRef = useRef({
    over: false,
    nx: 0.5,
    ny: 0.5,
    lastX: 0,
    lastY: 0,
    strokeDirX: 1,
    strokeDirY: 0,
    pointerType: '',
  });

  const [mixTracker, setMixTracker] = useState<{ tick: number; pct: number }>({
    tick: resetSimTick,
    pct: dna.mix,
  });

  const blend = mixPigments(dna.p1, dna.p2, 1);

  useEffect(() => {
    onAccDropRef.current = onAccDrop;
    onKneadMetricsRef.current = onKneadMetrics;
    onPickClayChannelRef.current = onPickClayChannel;
    onAddSculptOpsRef.current = onAddSculptOps;
    onRendererStateChangeRef.current = onRendererStateChange;
    require3DRef.current = require3D;
    soundsRef.current = sounds;
  });

  useEffect(() => {
    return () => {
      soundsRef.current?.stopTactileDrag?.();
    };
  }, []);

  useEffect(() => {
    soundsRef.current?.stopTactileDrag?.();
  }, [phase, combActive, brushActive]);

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
      createStudio: () =>
        new ToHe3DStudio(glCanvas, {
          alpha: false,
          preserveDrawingBuffer: false,
          qualityTier: detectWebGLQualityTier(),
        }),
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
          ptrRef.current.isBrushing = false;
          ptrRef.current.isOrbiting = false;
          ptrRef.current.isKneading = false;
          brushStrokeOpsRef.current = [];
          carpDrag.current = null;
          hoverRef.current.over = false;
          if (overClay3DRef.current) {
            overClay3DRef.current = false;
            setOverClay3D(false);
          }
          sculptDragRef.current = { active: false, samples: [], progress: 0, pointer: null };
          dragPreviewRef.current = null;
          soundsRef.current?.stopTactileDrag?.();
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
        studio.resize(
          box.width,
          box.height,
          clampStudioDpr(window.devicePixelRatio || 1, studio.getQualityProfile()),
        );
      }
      onRegisterSnapshotRef.current?.(() => studio.captureSnapshotDataUrl(512, 'image/webp', 0.88));
    } else {
      onRegisterSnapshotRef.current?.(null);
    }
    return () => {
      onRegisterSnapshotRef.current?.(null);
      session.dispose();
      if (studioRef.current === studio) studioRef.current = null;
    };
  }, [require3D, rendererRetryTick]);

  useEffect(() => {
    onRegisterSnapshotRef.current = onRegisterSnapshot;
    if (studioRef.current && rendererStateRef.current === 'active') {
      const activeStudio = studioRef.current;
      onRegisterSnapshot?.(() => activeStudio.captureSnapshotDataUrl(512, 'image/webp', 0.88));
    }
  }, [onRegisterSnapshot]);

  useEffect(() => {
    dnaRef.current = dna;
    studioBaseIdRef.current = studioBaseId;
    studioAccIdRef.current = studioAccId;
    const snapKey = `${studioBaseId ?? dna.baseId}:${dna.faceId}:${studioAccId ?? dna.accId}`;
    if (prevSnapKeyRef.current !== snapKey) {
      prevSnapKeyRef.current = snapKey;
      if (phase === 'style' || phase === 'serve') {
        triggerClaySnapPop(simRef.current, 1);
      }
    }
    if (phase === 'dye' && (dna.mix === 0 || Math.abs(simRef.current.kneadProgress * 100 - dna.mix) > 15)) {
      simRef.current.kneadProgress = dna.mix / 100;
      lastReportedMixRef.current = dna.mix;
      if (dna.mix === 0) {
        studioRef.current?.resetDoughShape();
      }
    }
    wakeRef.current?.();
  }, [dna, phase, studioBaseId, studioAccId]);

  useEffect(() => {
    phaseRef.current = phase;
    spin.current = null;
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
    brushActiveRef.current = brushActive;
    brushToolRef.current = brushTool;
    brushRadiusRef.current = brushRadius;
    brushStrengthRef.current = brushStrength;
    brushSymmetryRef.current = brushSymmetry;
    sculptOpsRef.current = sculptOps;
    paintActiveRef.current = paintActive;
    paintSwatchHexRef.current = paintSwatchHex;
    solidPrimaryRef.current = solidPrimary;
    glazeRef.current = glaze;
    activeFinishRef.current = activeFinish;
    swirlAngleOverrideRef.current = swirlAngle;
    partColorsRef.current = partColors;
    mascotPickedRef.current = mascotPicked;
    sculptRef.current = sculptChallenge;
    showSocketRef.current = showSocketForAcc;
    wakeRef.current?.();
  }, [activeFinish, brushActive, brushRadius, brushStrength, brushSymmetry, brushTool, combActive, dyeReady, glaze, mascotPicked, paintActive, paintSwatchHex, partColors, sculptChallenge, sculptOps, showSocketForAcc, solidPrimary, swirlAngle, timeOfDay]);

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
    viewRef.current = { yaw: 0.14, yawVel: 0, pitch: 0, zoom: 1, dentX: 0, dentY: 0, dentStrength: 0 };
    studioRef.current?.resetDoughShape();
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

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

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
      const rawDpr = window.devicePixelRatio || 1;
      const studioProfile =
        studioRef.current?.getQualityProfile() ??
        resolveWebGLQualityProfile(detectWebGLQualityTier());
      dpr = Math.min(rawDpr, 2);
      overlay.width = Math.round(width * dpr);
      overlay.height = Math.round(height * dpr);
      overlay.style.width = `${width}px`;
      overlay.style.height = `${height}px`;
      rectRef.current = { x: width * 0.08, y: height * 0.05, w: width * 0.84, h: height * 0.88 };
      studioRef.current?.resize(width, height, clampStudioDpr(rawDpr, studioProfile));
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
        const ready = sculptDragRef.current.ready;
        ctx.strokeStyle = ready ? '#097459' : '#F59E0B';
        if (ready) {
          // Offset the release mark so a thumb cannot cover it.
          const cx = end.x + 36;
          ctx.fillStyle = '#097459';
          ctx.beginPath();
          ctx.arc(cx,end.y,14,0,2*Math.PI);
          ctx.fill();
          ctx.strokeStyle = '#fff9dd';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx-7,end.y);
          ctx.lineTo(cx-2,end.y+5);
          ctx.lineTo(cx+7,end.y-6);
          ctx.stroke();
          ctx.strokeStyle = '#097459';
        }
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
      // Hold the first complete frame during the counter camera move. On
      // software WebGL, running both render loops can starve the compositor.
      const travelling = !!container.closest('[data-trip]');
      if (travelling && glCanvasRef.current?.dataset.painted) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }
      const dt = lastTs === 0 ? 0.016 : Math.min(0.033, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      const timeSec = reducedMotion ? 0 : ts / 1000;

      stepClaySim(simRef.current, dt);
      if (whistlePulseRef.current > 0) whistlePulseRef.current = Math.max(0, whistlePulseRef.current - dt * 1.4);

      const v = viewRef.current;
      if (!ptrRef.current.isKneading) {
        // The elastic component springs back after release. Keep the plastic fold.
        v.dentStrength = reducedMotion ? 0 : v.dentStrength * Math.exp(-dt * 12);
      }
      if (spin.current) {
        const t = Math.max(0, Math.min(1, (ts - spin.current.start) / 1850));
        v.yaw = spin.current.yaw + Math.PI * 2 * t * t * (3 - 2 * t);
        if (t === 1) {
          v.yaw = spin.current.yaw;
          spin.current = null;
        }
      } else if (!carpDrag.current && !ptrRef.current.isOrbiting && !reducedMotion) {
        v.yaw += v.yawVel * dt;
        v.yawVel *= Math.exp(-3.4 * dt);
        // Gentle elastic settle toward flattering 3/4 showcase when idle & near front
        if (Math.abs(v.yawVel) < 0.08 && Math.abs(v.yaw) < 0.35) {
          v.yaw += (0.14 - v.yaw) * Math.min(1, dt * 1.6);
        }
        if (phaseRef.current !== 'style') {
          v.pitch += (0 - v.pitch) * Math.min(1, dt * 3.0);
        }
      }

      if (launchRef.current.offset !== 0 || launchRef.current.vel !== 0) {
        stepFlickLaunch(launchRef.current, dt, height);
      }

      const curPhase = phaseRef.current;
      const curDna = dnaRef.current;
      const atmo = timeOfDayRef.current;
      const sc = sculptRef.current;

      // 1. Render real-time 3D WebGL scene only while its context is live
      const p = ptrRef.current;
      const hv = hoverRef.current;
      if (studioRef.current && rendererStateRef.current === 'active') {
        studioRef.current.render(
          {
            phase: curPhase,
            dna: curDna,
            timeOfDay: atmo,
            glaze: glazeRef.current,
            activeFinish: activeFinishRef.current,
            swirlAngle: swirlAngleOverrideRef.current ?? simRef.current.swirlAngle,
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
            combActive: combRef.current,
            brushActive: brushActiveRef.current,
            brushTool: brushToolRef.current,
            brushRadius: brushRadiusRef.current,
            brushStrength: brushStrengthRef.current,
            brushSymmetry: brushSymmetryRef.current,
            sculptOps: sculptOpsRef.current,
            paintActive: paintActiveRef.current,
            paintSwatchHex: paintSwatchHexRef.current,
            solidPrimary: solidPrimaryRef.current,
            pointerNx: hv.nx,
            pointerNy: hv.ny,
            pointerOver: hv.over,
            pointerDown: p.active,
            strokeDirX: hv.strokeDirX,
            strokeDirY: hv.strokeDirY,
            isOrbiting: p.isOrbiting,
            reducedMotion: reducedMotion || travelling,
            carpEditing: carpToolRef.current !== 'turn',
            zoom: v.zoom * (carpToolRef.current === 'scale' ? 1.25 : 1),
            partColors: partColorsRef.current,
            studioBaseId: studioBaseIdRef.current,
            studioAccId: studioAccIdRef.current,
          },
          timeSec,
        );
        const surface = glCanvasRef.current;
        if (surface && !surface.dataset.painted) surface.dataset.painted = 'true';
        const nextOverClay = studioRef.current.hasSurfaceHit();
        if (nextOverClay !== overClay3DRef.current) {
          overClay3DRef.current = nextOverClay;
          setOverClay3D(nextOverClay);
        }
      } else if (overClay3DRef.current) {
        overClay3DRef.current = false;
        setOverClay3D(false);
      }

      // 2. Render transparent 2D HUD overlay. Legacy routes keep their illustrated
      // 2D fallback when WebGL is unavailable; Studio never enters this branch.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const figRect: CanvasRect = {
        ...rectRef.current,
        y: rectRef.current.y - launchRef.current.offset,
      };

      const use2DFallback = usesIllustratedBench(require3DRef.current, rendererStateRef.current);
      if (use2DFallback) {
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

      // Tangent-aligned 2D fallback comb preview (only when WebGL fallback is active or pointer leaves 3D mesh)
      if (curPhase === 'style' && combRef.current && p.isCarving && (use2DFallback || !overClay3DRef.current)) {
        const lines = computeTangentStrokeOffsets(p.carveStartX, p.carveStartY, p.carveCurX, p.carveCurY);
        ctx.save();
        ctx.strokeStyle = 'rgba(28, 20, 13, 0.55)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.4;
        for (const line of lines) {
          ctx.beginPath();
          ctx.moveTo(line.x1, line.y1);
          ctx.lineTo(line.x2, line.y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2D overlay cursor ring when falling back to illustrated 2D mode
      if (use2DFallback && shouldPerformSurfaceRaycast(curPhase, combRef.current, hv.over, p.isOrbiting, paintActiveRef.current, brushActiveRef.current)) {
        const rx = hv.nx * width;
        const ry = hv.ny * height;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 253, 248, 0.92)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rx, ry, p.active ? 10 : 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = curPhase === 'dye' ? '#C93B2B' : '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, p.active ? 8 : 11, 0, Math.PI * 2);
        ctx.stroke();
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
      if (document.hidden) {
        spin.current = null;
        stop();
      } else wake();
    };
    const updateMotion = () => {
      reducedMotion = motionQuery.matches;
      setStepRotation(reducedMotion);
      spin.current = null;
      viewRef.current.yawVel = 0;
      wake();
    };
    updateMotion();
    motionQuery.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      ro.disconnect();
      motionQuery.removeEventListener('change', updateMotion);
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

  // A captured gesture edits one leaf or embosses one scale. Preview vertices
  // are transient. Commit a single history entry only on pointer release.
  function cancelCarp() {
    const drag = carpDrag.current;
    if (!drag) return;
    if (drag.tool === 'tail') studioRef.current?.previewCarpTail(drag.start[0]);
    carpDrag.current = null;
    wakeRef.current?.();
  }

  useEffect(() => {
    cancelCarp();
    carpToolRef.current = carpTool;
    if (carpTool !== 'turn') {
      spin.current = null;
      viewRef.current.yawVel = 0;
    }
    wakeRef.current?.();
  }, [carpTool, phase, rendererRetryTick, dna.carpForm]);

  function updateCarp(e: React.PointerEvent<HTMLCanvasElement>, commit: boolean) {
    const drag = carpDrag.current;
    if (!drag || drag.id !== e.pointerId) return;
    const {x,y,w,h} = toLocal(e);
    const point = studioRef.current?.carpPoint(x/w,y/h,drag.tool === 'tail');
    const dx = (point?.x ?? drag.x)-drag.x;
    const dy = (point?.y ?? drag.y)-drag.y;
    if (drag.tool === 'tail') {
      const leaf = pullTail(drag.start[0],drag.side,dx,dy);
      studioRef.current?.previewCarpTail(leaf);
      if (commit) {
        carpDrag.current = null;
        if (leaf.some((n,i) => n !== drag.start[0][i])) {
          onCarpEdit?.([leaf,...drag.start.slice(1)]);
          sounds?.playGameSfx('sfx-clay-pop',.38);
          triggerHaptic('carveTick');
        } else onCarpEdit?.(null);
      }
    } else if (commit) {
      carpDrag.current = null;
      const form = stampScale(drag.start, drag.angle, drag.y,
        .07+.055*drag.pressure+Math.abs(dx)*.3, dy/(Math.abs(dx)+.1)*Math.sign(dx));
      onCarpEdit?.(form === drag.start ? null : form);
      if (form !== drag.start) {
        sounds?.playGameSfx('sfx-comb-carve',.52);
        triggerHaptic('carveTick');
      }
    }
    wakeRef.current?.();
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    spin.current = null;
    sounds?.unlockAndStartBgm();
    const { x, y, w, h } = toLocal(e);
    const curPhase = phaseRef.current;

    if (curPhase === 'style' && carpTool !== 'turn' && dna.carpForm && onCarpEdit) {
      if (carpDrag.current || !e.isPrimary) return;
      const point = studioRef.current?.carpPoint(x/w,y/h,carpTool === 'tail');
      if (!point) return onCarpEdit(null);
      const side = point.x < 0 ? -1 : 1;
      if (carpTool === 'tail') {
        const i = side === -1 ? 0 : 2;
        const u = dna.carpForm[0][i]/100;
        const v = dna.carpForm[0][i+1]/100;
        const a = side*point.x-.048, b = -point.y-.44;
        const t = Math.max(0,Math.min(1,(u*a+v*b)/(u*u+v*v)));
        if (point.y > -.32 || Math.hypot(a-t*u,b-t*v) > .24) return onCarpEdit(null);
      }
      viewRef.current.yawVel = 0;
      e.currentTarget.setPointerCapture(e.pointerId);
      carpDrag.current = {id:e.pointerId, tool:carpTool, side, x:point.x, y:point.y,
        angle:Math.atan2(point.x,point.z), pressure:e.pressure || .5, start:dna.carpForm};
      return;
    }

    activePointersRef.current.set(e.pointerId, { x, y });
    if (activePointersRef.current.size === 2 && (curPhase === 'style' || curPhase === 'serve')) {
      const pts = [...activePointersRef.current.values()];
      pinchStartDistRef.current = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      pinchStartZoomRef.current = viewRef.current.zoom;
      ptrRef.current.active = false;
      ptrRef.current.isCarving = false;
      ptrRef.current.isBrushing = false;
      ptrRef.current.isOrbiting = false;
      brushStrokeOpsRef.current = [];
      sounds?.stopTactileDrag?.();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      wakeRef.current?.();
      return;
    }

    const hv = hoverRef.current;
    hv.over = true;
    hv.nx = x / Math.max(1, w);
    hv.ny = y / Math.max(1, h);
    hv.lastX = x;
    hv.lastY = y;
    hv.pointerType = e.pointerType;

    // 1. Tap the 3D crimson "tò te" whistle for a joyful two-note flute call!
    if (!combRef.current && !brushActiveRef.current) {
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
    const startingBrush = curPhase === 'style' && !combRef.current && brushActiveRef.current;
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
      lastTime: now,
      carveStartX: x,
      carveStartY: y,
      carveCurX: x,
      carveCurY: y,
      lastBrushX: x,
      lastBrushY: y,
      isCarving: curPhase === 'style' && combRef.current,
      isBrushing: startingBrush,
      isKneading: curPhase === 'dye' && dyeReadyRef.current,
      isOrbiting: (curPhase === 'style' && !combRef.current && !brushActiveRef.current) || curPhase === 'serve',
    };

    if (curPhase === 'dye' && dyeReadyRef.current) {
      const nx = ((x / Math.max(1, w)) - 0.5) * 2.2;
      const ny = ((y / Math.max(1, h)) - 0.5) * 2.2;
      const ndcX = (x / Math.max(1, w)) * 2 - 1;
      const ndcY = 1 - (y / Math.max(1, h)) * 2;
      viewRef.current.dentX = nx;
      viewRef.current.dentY = ny;
      const contact = doughContact(e.pressure, 0);
      viewRef.current.dentStrength = .85 * contact.force;
      studioRef.current?.stampDoughImpression(ndcX, ndcY, .55 * contact.force, contact.radius);
      kneadSampleRef.current.lastX = x;
      kneadSampleRef.current.lastY = y;
      kneadSampleRef.current.hasDir = false;
      const accentHex = mixPigments(dnaRef.current.p1, dnaRef.current.p2, 1).highlightHex;
      applyPointerImpulse(simRef.current, nx, ny, 0.08, -0.05, accentHex);
      pushPointerTrail(simRef.current, x / w, y / h, accentHex);
      sounds?.playGameSfx('sfx-clay-squish', 0.45, 80);
      sounds?.startTactileDrag?.('knead');
      sounds?.updateTactileDrag?.(0.22, simRef.current.kneadProgress);
      triggerHaptic('press');
      syncMixProgress();
    } else if (curPhase === 'sculpt' && mascotPickedRef.current && sculptRef.current && !sculptRef.current.completed) {
      sculptDragRef.current = { active: true, samples: [{ x, y }], progress: 0, pointer: { x, y } };
      studioRef.current?.stampSculptBlank(x / Math.max(1, w), y / Math.max(1, h), 0.12);
      sounds?.playGameSfx('sfx-clay-squish', 0.4, 70);
      sounds?.startTactileDrag?.('sculpt');
      sounds?.updateTactileDrag?.(0.2, 0);
      triggerHaptic('press');
    } else if (curPhase === 'style' && combRef.current) {
      sounds?.startTactileDrag?.('carve');
      sounds?.updateTactileDrag?.(0.18, 0);
      triggerHaptic('press');
    } else if (startingBrush) {
      brushStrokeOpsRef.current = [];
      const op = studioRef.current?.applyClayBrushAt(
        x / Math.max(1, w),
        y / Math.max(1, h),
        brushToolRef.current,
        brushRadiusRef.current,
        brushStrengthRef.current,
        brushSymmetryRef.current,
      );
      if (op) {
        brushStrokeOpsRef.current.push(op);
      }
      sounds?.playGameSfx('sfx-clay-squish', 0.35, 90);
      sounds?.startTactileDrag?.('sculpt');
      sounds?.updateTactileDrag?.(0.2, 0.25);
      triggerHaptic('press');
    }
    wakeRef.current?.();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    const { x, y, w, h } = toLocal(e);

    if (carpDrag.current) return updateCarp(e,false);
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x, y });
      if (activePointersRef.current.size >= 2 && (phaseRef.current === 'style' || phaseRef.current === 'serve')) {
        const pts = [...activePointersRef.current.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (pinchStartDistRef.current > 0) {
          const nextZoom = pinchStartZoomRef.current * (dist / pinchStartDistRef.current);
          viewRef.current.zoom = Math.max(0.78, Math.min(1.35, nextZoom));
          wakeRef.current?.();
        }
        return;
      }
    }

    const hv = hoverRef.current;
    const hoverDx = x - hv.lastX;
    const hoverDy = y - hv.lastY;
    hv.over = true;
    hv.nx = x / Math.max(1, w);
    hv.ny = y / Math.max(1, h);
    hv.lastX = x;
    hv.lastY = y;
    hv.pointerType = e.pointerType;

    const p = ptrRef.current;
    if (!p.active || p.id !== e.pointerId) {
      const hoverDist = Math.hypot(hoverDx, hoverDy);
      if (hoverDist >= 2) {
        const inv = 1 / hoverDist;
        hv.strokeDirX = hv.strokeDirX * 0.72 + hoverDx * inv * 0.28;
        hv.strokeDirY = hv.strokeDirY * 0.72 + hoverDy * inv * 0.28;
      }
      wakeRef.current?.();
      return;
    }
    const curPhase = phaseRef.current;
    const dx = x - p.lastX;
    const dy = y - p.lastY;
    const now = performance.now();
    const dt = Math.max(0.008, (now - p.lastTime) / 1000);
    const normScale = Math.max(120, Math.min(w, h) * 0.45);
    const speed01 = Math.max(0, Math.min(1, (Math.hypot(dx, dy) / dt) / (normScale * 3.2)));

    if (curPhase === 'dye' && p.isKneading) {
      const nx = ((x / Math.max(1, w)) - 0.5) * 2.2;
      const ny = ((y / Math.max(1, h)) - 0.5) * 2.2;
      const ndcX = (x / Math.max(1, w)) * 2 - 1;
      const ndcY = 1 - (y / Math.max(1, h)) * 2;
      const rad = Math.min(w, h) * 0.34;
      viewRef.current.dentX = nx;
      viewRef.current.dentY = ny;
      const contact = doughContact(e.pressure, speed01);
      viewRef.current.dentStrength = contact.force;

      // Scale drag stamp strength by pointer travel so high-refresh screens do not over-carve
      const moveDist = Math.hypot(dx, dy);
      // Integrate by travelled distance, including small high-rate pen events.
      // Interpolate coarse touch events to avoid a dotted trail on slow devices.
      if (moveDist > 0) {
        const count = Math.min(6, Math.ceil(moveDist / Math.max(6,rad*.17)));
        const strength = Math.min(.45,moveDist / Math.max(1,rad) * .95)/count;
        for (let j=0; j<count; j++) {
          const t = 1-(j+.5)/count;
          studioRef.current?.stampDoughImpression(ndcX-2*dx*t/w, ndcY+2*dy*t/h,
            strength*contact.force, contact.radius, dx/moveDist, dy/moveDist);
        }
      }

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
      sounds?.updateTactileDrag?.(speed01, simRef.current.kneadProgress);
      if (Math.hypot(x - p.lastSquishX, y - p.lastSquishY) >= 48) {
        if (speed01 >= 0.32) triggerHaptic('kneadPulse');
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
        const guide = getSculptStrokeCanvasPoints(rectRef.current, dnaRef.current.baseId, strokeIdx, dnaRef.current);
        sd.ready = manualOnly ? canReleaseStroke(score, sd.samples, guide) : score.complete;
        studioRef.current?.stampSculptBlank(x / Math.max(1, w), y / Math.max(1, h), 0.08);
      }
      sd.pointer = { x, y };
      sounds?.updateTactileDrag?.(speed01, sd.progress);
      if (Math.hypot(x - p.lastTrailX, y - p.lastTrailY) >= 8) {
        pushPointerTrail(simRef.current, x / w, y / h, '#F59E0B');
        p.lastTrailX = x;
        p.lastTrailY = y;
      }
    } else if (curPhase === 'style' && p.isCarving && combRef.current) {
      p.carveCurX = x;
      p.carveCurY = y;
      const stepDist = Math.hypot(dx, dy);
      if (stepDist >= 1.5) {
        const inv = 1 / stepDist;
        hv.strokeDirX = hv.strokeDirX * 0.55 + dx * inv * 0.45;
        hv.strokeDirY = hv.strokeDirY * 0.55 + dy * inv * 0.45;
      }
      const carveLen = Math.hypot(x - p.carveStartX, y - p.carveStartY);
      const carveProgress = Math.min(1, carveLen / Math.max(60, Math.min(w, h) * 0.45));
      sounds?.updateTactileDrag?.(speed01, carveProgress);
      if (Math.hypot(x - p.lastSquishX, y - p.lastSquishY) >= 28 && speed01 >= 0.15) {
        triggerHaptic('carveTick');
        p.lastSquishX = x;
        p.lastSquishY = y;
      }
    } else if (curPhase === 'style' && p.isBrushing && brushActiveRef.current) {
      if (Math.hypot(x - p.lastBrushX, y - p.lastBrushY) >= 14) {
        const op = studioRef.current?.applyClayBrushAt(
          x / Math.max(1, w),
          y / Math.max(1, h),
          brushToolRef.current,
          brushRadiusRef.current,
          brushStrengthRef.current,
          brushSymmetryRef.current,
        );
        if (op) {
          brushStrokeOpsRef.current.push(op);
          p.lastBrushX = x;
          p.lastBrushY = y;
        }
      }
      sounds?.updateTactileDrag?.(speed01, Math.min(1, brushStrokeOpsRef.current.length / 10));
      if (Math.hypot(x - p.lastSquishX, y - p.lastSquishY) >= 36 && speed01 >= 0.18) {
        triggerHaptic('kneadPulse');
        p.lastSquishX = x;
        p.lastSquishY = y;
      }
    } else if (p.isOrbiting) {
      // Smooth 360° interactive 3D turntable rotation!
      viewRef.current.yaw += (dx / Math.max(1, w)) * 5.2;
      viewRef.current.yawVel = (dx / Math.max(1, w)) * 18;
      viewRef.current.pitch = Math.max(-0.5, Math.min(0.5, viewRef.current.pitch + (dy / Math.max(1, h)) * 1.4));
    }

    p.lastX = x;
    p.lastY = y;
    p.lastTime = now;
    wakeRef.current?.();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (carpDrag.current) return updateCarp(e,true);
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = 0;
    }
    if (e.pointerType !== 'mouse') {
      hoverRef.current.over = false;
    }
    const p = ptrRef.current;
    if (!p.active || p.id !== e.pointerId) {
      wakeRef.current?.();
      return;
    }
    p.active = false;
    p.isOrbiting = false;
    sounds?.stopTactileDrag?.();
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
        // The short tail guide fits within a fingertip. Require travel as
        // well as coverage, otherwise a stationary tap can finish that step.
        if (manualOnly) {
          const guided = sd.ready;
          const size = Math.max(1, Math.min(w*.84,h*.88));
          onSculptStroke?.(guided ? score.accuracy : 0, (x-samples[0].x)/size, (y-samples[0].y)/size);
        } else if (score.complete) onSculptStroke?.(score.accuracy,0,0);
        else if (pathLen > 24) onSculptStroke?.(0,0,0);
      }
      wakeRef.current?.();
      return;
    }

    if (curPhase === 'style' && p.isCarving && combRef.current) {
      p.isCarving = false;
      if (Math.hypot(x - p.carveStartX, y - p.carveStartY) >= 12) {
        const safeW = Math.max(1, w);
        const safeH = Math.max(1, h);
        const studio = studioRef.current;
        if (studio && rendererStateRef.current === 'active') {
          const hit = studio.hitTestMascotStroke(
            p.carveStartX / safeW,
            p.carveStartY / safeH,
            x / safeW,
            y / safeH,
          );
          if (hit) {
            // Convert canvas drag endpoints into aspect- & zoom-independent canonical 1:1 camera [0..1] coords
            const startUv = projectCanvasToCanonicalUv(
              p.carveStartX,
              p.carveStartY,
              safeW,
              safeH,
              viewRef.current.zoom,
            );
            const endUv = projectCanvasToCanonicalUv(
              x,
              y,
              safeW,
              safeH,
              viewRef.current.zoom,
            );
            const stroke = normalizeGrooveStroke(
              startUv.u,
              startUv.v,
              endUv.u,
              endUv.v,
              viewRef.current.yaw,
              viewRef.current.pitch,
            );
            onAddGroove(stroke);
            sounds?.playGameSfx('sfx-comb-carve', 0.7);
            triggerHaptic('carveTick');
          }
        } else if (usesIllustratedBench(require3DRef.current, rendererStateRef.current)) {
          const gx = safeW * 0.25;
          const gy = safeH * 0.22;
          const gw = safeW * 0.50;
          const gh = safeH * 0.52;
          const stroke = normalizeGrooveStroke(
            (p.carveStartX - gx) / gw,
            (p.carveStartY - gy) / gh,
            (x - gx) / gw,
            (y - gy) / gh,
          );
          onAddGroove(stroke);
          sounds?.playGameSfx('sfx-comb-carve', 0.7);
          triggerHaptic('carveTick');
        }
      }
      wakeRef.current?.();
      return;
    }

    if (curPhase === 'style' && p.isBrushing) {
      p.isBrushing = false;
      const strokeOps = brushStrokeOpsRef.current;
      brushStrokeOpsRef.current = [];
      if (strokeOps.length > 0) {
        onAddSculptOpsRef.current?.(strokeOps);
      }
      wakeRef.current?.();
      return;
    }

    if (curPhase === 'style' && !combRef.current && !brushActiveRef.current && paintActiveRef.current) {
      const moved = Math.hypot(x - p.startX, y - p.startY);
      if (moved < 8) {
        const hitChannel = studioRef.current?.pickClayChannelAt(
          x / Math.max(1, w),
          y / Math.max(1, h),
        );
        if (hitChannel) {
          onPickClayChannelRef.current?.(hitChannel);
          triggerClaySnapPop(simRef.current, 0.35);
          triggerHaptic('press');
          wakeRef.current?.();
          return;
        }
      }
    }

    if (allowFlickToPlant && onFlickPlant && curPhase === 'style' && !combRef.current && !brushActiveRef.current) {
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
    if (carpDrag.current?.id === e.pointerId) return cancelCarp();
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = 0;
    }
    hoverRef.current.over = false;
    const p = ptrRef.current;
    if (p.id !== e.pointerId) {
      wakeRef.current?.();
      return;
    }
    p.active = false;
    p.isCarving = false;
    p.isBrushing = false;
    p.isOrbiting = false;
    brushStrokeOpsRef.current = [];
    sounds?.stopTactileDrag?.();
    if (p.isKneading) {
      p.isKneading = false;
      kneadSampleRef.current.hasDir = false;
      reportMetrics(true);
    }
    sculptDragRef.current = { active: false, samples: [], progress: 0, pointer: null };
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    wakeRef.current?.();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    if (phaseRef.current !== 'style' && phaseRef.current !== 'serve') return;
    const delta = -Math.sign(e.deltaY) * 0.06;
    viewRef.current.zoom = Math.max(0.78, Math.min(1.35, viewRef.current.zoom + delta));
    wakeRef.current?.();
  };

  const handlePointerLeave = () => {
    if (!ptrRef.current.active) {
      hoverRef.current.over = false;
      wakeRef.current?.();
    }
  };

  const handleAutoKnead = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.unlockAndStartBgm();
    applyAutoKneadBurst(simRef.current);
    viewRef.current.dentStrength = 0.7;
    const angle = simRef.current.swirlAngle * 1.4 + simRef.current.kneadProgress * Math.PI * 2;
    studioRef.current?.stampDoughImpression(
      Math.cos(angle) * 0.14 - 0.04,
      Math.sin(angle) * 0.12 - 0.03,
      0.52,
    );
    studioRef.current?.stampDoughImpression(
      Math.cos(angle + 2.2) * 0.12 - 0.04,
      Math.sin(angle + 2.2) * 0.10 - 0.03,
      0.38,
    );
    metricsRef.current.usedAutoAssist = true;
    sounds?.playGameSfx('sfx-clay-squish', 0.72, 60);
    syncMixProgress();
    reportMetrics(true);
    wakeRef.current?.();
  };

  const handleSpin360 = () => {
    if (require3DRef.current && rendererStateRef.current !== 'active') return;
    sounds?.playGameSfx('sfx-bamboo-tap', 0.45);
    viewRef.current.yawVel = 0;
    if (stepRotation) viewRef.current.yaw += Math.PI / 2;
    else spin.current = { yaw: viewRef.current.yaw, start: performance.now() };
    wakeRef.current?.();
  };

  const displayMix = mixTracker.tick === resetSimTick ? mixTracker.pct : dna.mix;
  const sculptActive = phase === 'sculpt' && mascotPicked && sculptChallenge && !sculptChallenge.completed;

  const pill =
    'pointer-events-none inline-flex min-w-0 items-center gap-1.5 rounded-full border-[1.5px] border-[#C6A063] bg-[#F7E7C6]/95 px-3 py-1.5 text-[11px] font-bold text-[#2B170B] shadow-[inset_0_1px_0_#FEF6E4,0_2px_0_#B88F52]';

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
        data-figurine={studioBaseId ?? dna.baseId}
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 block h-full w-full', !is3DActive && 'hidden')}
      />

      {/* Layer 2: Interactive Pointer + 2D Guide Overlay (and legacy 2D fallback).
          When Studio requires 3D and the context is not active, input is disabled
          so no stroke, knead, groove or orbit can register against a dead surface. */}
      <canvas
        ref={overlayCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerLeave}
        onWheel={handleWheel}
        onLostPointerCapture={(e) => {
          activePointersRef.current.delete(e.pointerId);
          if (carpDrag.current?.id === e.pointerId) cancelCarp();
          if (ptrRef.current.active && ptrRef.current.id === e.pointerId) handlePointerCancel(e);
        }}
        data-testid="bench-canvas"
        className={cn(
          'clay-canvas-surface relative z-10 block h-full w-full touch-none',
          resolveBenchCursorClass(interactive, phase, combActive, overClay3D, paintActive, brushActive),
        )}
      />

      {is3DActive && glaze && phase === 'style' && carpTool === 'turn' && !stepRotation && !brushActive && !paintActive && !combActive && (
        <button type="button" className="replay-awakening" onClick={() => {
          if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          studioRef.current?.replayAwakening();
          sounds?.playGameSfx('sfx-glaze', .5, 300, studioBaseId ?? dna.baseId);
          wakeRef.current?.();
        }}>
          <Sparkles size={16} aria-hidden="true" />
          {lang === 'vi' ? 'Thức tỉnh lại' : 'Awaken again'}
        </button>
      )}

      {/* Interactive 360° Spin pill in Style & Serve phases */}
      {is3DActive && carpTool === 'turn' && (phase === 'style' || phase === 'serve') && (
        <button
          type="button"
          onClick={handleSpin360}
          aria-label={stepRotation ? '90°' : '360°'}
          className="teak-btn absolute right-2.5 top-2.5 z-20 inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 font-mono text-[10px] font-extrabold"
        >
          <RotateCw className="size-3.5 text-[#916033]" aria-hidden="true" />
          <span>{stepRotation ? '90°' : '360°'}</span>
        </button>
      )}

      {/* Dye: kneading bar + Quick Knead assist */}
      {phase === 'dye' &&
        interactive &&
        (dyeReady ? (
          <div className="absolute inset-x-2.5 bottom-2.5 z-20 flex items-center justify-between gap-2">
            <span className={pill}>
              <span className="size-3 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: blend.hex }} />
              <span className="font-mono font-extrabold tabular-nums text-[#C93B2B]">{displayMix}%</span>
              <Hand className="size-3.5 shrink-0 text-[#916033]" aria-hidden="true" />
              <span className="truncate">{displayMix >= 80 ? benchCopy.doughReadyHint : benchCopy.kneadSwirlCta}</span>
            </span>
            {!manualOnly && <button
              type="button"
              data-testid="quick-knead-btn"
              onClick={handleAutoKnead}
              className="teak-btn inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
            >
              <Wand2 className="size-4" aria-hidden="true" />
              <span>{benchCopy.quickKneadBtn}</span>
            </button>}
          </div>
        ) : (
          <div className={cn(pill, 'absolute bottom-2.5 left-1/2 z-20 max-w-[92%] -translate-x-1/2')}>
            <Sparkles className="size-3.5 shrink-0 text-[#D7A764]" aria-hidden="true" />
            <span className="truncate">{benchCopy.dyePrompt}</span>
          </div>
        ))}

      {/* Sculpt: pick-first hint or live gesture hint */}
      {phase === 'sculpt' && interactive && (!mascotPicked || sculptActive) && (
        <div className={cn(pill, 'absolute bottom-2.5 left-1/2 z-20 max-w-[92%] -translate-x-1/2')}>
          <Hand className="size-3.5 shrink-0 text-[#916033]" aria-hidden="true" />
          <span className="truncate">
            {!mascotPicked
              ? benchCopy.sculptPickMascotFirst
              : manualOnly ? benchCopy.sculptStepProgress(sculptChallenge?.stepIndex ?? 0, 2)
              : `${benchCopy.sculptStepProgress(sculptChallenge?.stepIndex ?? 0, 2)} · ${benchCopy.sculptGestureHints[dna.baseId]}`}
          </span>
        </div>
      )}

      {/* Style: drop target hint while dragging */}
      {phase === 'style' && interactive && dragAcc && !dragAcc.released && (
        <div className={cn(pill, 'absolute bottom-2.5 left-1/2 z-20 max-w-[92%] -translate-x-1/2')}>
          <Sparkles className="size-3.5 shrink-0 text-[#D7A764]" aria-hidden="true" />
          <span className="truncate">{benchCopy.dropAccHere}</span>
        </div>
      )}

      {/* Upward-flick hint */}
      {allowFlickToPlant && interactive && phase === 'style' && !combActive && !brushActive && !dragAcc && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C93B2B] px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
          <ArrowUp className="size-3.5 shrink-0 animate-bounce" aria-hidden="true" />
          <span>{benchCopy.flickUpHint}</span>
        </div>
      )}
    </div>
  );
}
