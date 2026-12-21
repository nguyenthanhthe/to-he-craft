'use client';

/**
 * Auditorium Live Projector Wall (`/stage`) — "Mẹt Tò He Hội Trường".
 *
 * Chromeless `h-[100dvh] overflow-hidden` 16:9 woven bamboo tray clustered into
 * the 6 Festival language sectors (`EN, KR, JP, FR, CN, RU`), featuring:
 *  - Crisp `uqr` QR code (`buildWallJoinUrl(origin, code)`)
 *  - Delta polling `GET /api/wall?code=&since=` (every 2.5s) + offline BroadcastChannel sync
 *  - Smooth parabolic landing arcs & spring settle physics at 60fps
 *  - Rate-limited PA pentatonic celebration chimes (`playStageArrival`)
 *  - Rehearsal Demo Burst, New Wall Code, Clear Tray, VI/EN toggle & Back to Atelier link
 */
import Link from 'next/link';
import { encode } from 'uqr';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowLeft,
  Globe,
  Maximize2,
  Minimize2,
  Radio,
  RefreshCw,
  Sparkles,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {
  getAccessoryMeta,
  getFolkBaseMeta,
  getUlisLangMeta,
  ULIS_LANGUAGES,
} from '@/atelier/data/atelierCatalog';
import { getAtelierCopy } from '@/atelier/data/i18n';
import { useAnnouncer } from '@/components/a11y/LiveAnnouncerProvider';
import {
  ACCESSORY_IDS,
  createDefaultDna,
  FACE_IDS,
  FOLK_BASE_IDS,
  type AtelierLangId,
} from '@/atelier/engine/figurineDna';
import {
  drawStaticBackdrop,
} from '@/atelier/engine/figurineRenderer';
import {
  collectFigurineSpriteKeys,
  preloadSpriteKeys,
  renderIllustratedFigurine,
} from '@/game/engine/claySpriteRenderer';
import { playStageArrival } from '@/atelier/engine/folkAudio';
import { playNativeVoice } from '@/game/audio/soundEngine';
import { GAME_LANG_PROFILES } from '@/game/data/lexicon';
import { fireHeritageConfetti } from '@/game/engine/confettiBurst';
import { mixPigments, PIGMENT_IDS } from '@/atelier/engine/pigmentRecipes';
import {
  clearLocalWall,
  computeStageCanvasDpr,
  computeStageFigurineSize,
  computeStageTraySlot,
  fetchWallDelta,
  generateWallCode,
  hasWallEntriesChanged,
  isStageAnimationActive,
  mergeWallEntries,
  normalizeWallCode,
  submitFigurineToWall,
  subscribeLocalWall,
  type WallEntry,
} from '@/atelier/lib/wallChannel';
import { useAtelierStore } from '@/atelier/store/atelier-store';
import { ToHeStickIcon } from '@/components/icons/ToHeAnimatedIcons';
import { playButtonPress } from '@/lib/audioFeedback';
import { buildWallJoinUrl, ROUTES } from '@/lib/routes';
import { cn } from '@/lib/utils';

const STAGE_CODE_STORAGE_KEY = 'tohe_stage_wall_code';
const emptySubscribe = () => () => {};
// Module-level cache guarantees referentially stable snapshots for useSyncExternalStore
// even in strict private browsing where sessionStorage throws or drops writes.
let fallbackWallCode: string | null = null;

function getFallbackWallCode(): string {
  if (!fallbackWallCode) {
    fallbackWallCode = generateWallCode();
  }
  return fallbackWallCode;
}

function readOrigin(): string {
  if (typeof window === 'undefined') return 'https://tohe-ulis.pages.dev';
  return window.location.origin;
}

function readInitialWallCode(): string {
  if (typeof window === 'undefined') return 'ULIS26';
  const paramCode = normalizeWallCode(
    new URLSearchParams(window.location.search).get('code') ?? '',
  );
  if (paramCode.length === 6) return paramCode;
  try {
    const saved = normalizeWallCode(
      window.sessionStorage.getItem(STAGE_CODE_STORAGE_KEY) ?? '',
    );
    if (saved.length === 6) {
      fallbackWallCode = saved;
      return saved;
    }
    const fresh = getFallbackWallCode();
    window.sessionStorage.setItem(STAGE_CODE_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return getFallbackWallCode();
  }
}

interface PlacedFigurine {
  entry: WallEntry;
  sectorIdx: number;
  /** Polar offset inside circular bamboo tray (normalized `0..1` radius). */
  normR: number;
  angle: number;
  arrivedAtMs: number;
}

function StageQrSvg({ value }: { value: string }) {
  const { path, modules } = useMemo(() => {
    const qr = encode(value, { border: 1, ecc: 'M' });
    let d = '';
    for (let y = 0; y < qr.size; y += 1) {
      for (let x = 0; x < qr.size; x += 1) {
        if (qr.data[y][x]) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { path: d, modules: qr.size };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={value}
      viewBox={`0 0 ${modules} ${modules}`}
      className="h-full w-full rounded-xl bg-white p-1.5"
    >
      <path d={path} fill="#0F172A" />
    </svg>
  );
}

export function StageWallView() {
  const origin = useSyncExternalStore(emptySubscribe, readOrigin, () => 'https://tohe-ulis.pages.dev');
  const initialCode = useSyncExternalStore(emptySubscribe, readInitialWallCode, () => 'ULIS26');

  const locale = useAtelierStore((s) => s.locale);
  const toggleLocale = useAtelierStore((s) => s.toggleLocale);
  const copy = getAtelierCopy(locale);

  const [customCode, setCustomCode] = useState<string | null>(null);
  const wallCode = customCode ?? initialCode;
  const [entries, setEntries] = useState<WallEntry[]>([]);
  const [online, setOnline] = useState<boolean>(false);
  const [paSoundEnabled, setPaSoundEnabled] = useState<boolean>(true);
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [spotlightEntry, setSpotlightEntry] = useState<WallEntry | null>(null);
  const [spotlightFresh, setSpotlightFresh] = useState<boolean>(false);
  const spotlightTimerRef = useRef<number | null>(null);
  const voiceTimerRef = useRef<number | null>(null);
  const lastVoiceBroadcastRef = useRef<number>(0);

  // Festival 60-Second "Phủ Kín 6 Sắc Màu" live auditorium festival challenge (deadline-based!)
  const [challengeRunning, setChallengeRunning] = useState<boolean>(false);
  const [challengeSecs, setChallengeSecs] = useState<number>(60);
  const challengeDeadlineRef = useRef<number>(0);
  const challengeWonRef = useRef<boolean>(false);

  const cancelPendingVoice = useCallback(() => {
    if (voiceTimerRef.current !== null) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const entriesRef = useRef<WallEntry[]>([]);
  const placedRef = useRef<PlacedFigurine[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const lastServerCursorRef = useRef<number>(0);
  const lastServerTimeRef = useRef<number>(0);
  const paSoundRef = useRef<boolean>(true);
  const burstTimersRef = useRef<number[]>([]);
  const burstWaveRef = useRef<number>(0);
  const wakeRenderRef = useRef<((immediate?: boolean) => void) | null>(null);

  const clearPendingBursts = useCallback(() => {
    for (const id of burstTimersRef.current) {
      window.clearTimeout(id);
    }
    burstTimersRef.current = [];
  }, []);

  const wakeRenderOnSpriteLoad = useCallback(() => {
    wakeRenderRef.current?.(true);
  }, []);

  useEffect(() => {
    paSoundRef.current = paSoundEnabled;
    if (!paSoundEnabled) {
      cancelPendingVoice();
    }
  }, [paSoundEnabled, cancelPendingVoice]);

  const joinUrl = useMemo(() => buildWallJoinUrl(origin, wallCode), [origin, wallCode]);

  const ingestEntries = useCallback((incoming: WallEntry[], animateNew = true) => {
    if (incoming.length === 0) return;

    const nowMs = performance.now();
    const merged = mergeWallEntries(entriesRef.current, incoming, 60);
    if (!hasWallEntriesChanged(entriesRef.current, merged)) return;
    const nextPlaced: PlacedFigurine[] = [];
    const langCounters = [0, 0, 0, 0, 0, 0];
    let newestLangIdx = -1;
    let newestEntry: WallEntry | null = null;

    for (const item of merged) {
      const langMeta =
        ULIS_LANGUAGES.find((l) => l.id === item.lang) ?? ULIS_LANGUAGES[0];
      const sectorIdx = langMeta.sectorIndex;
      const slot = langCounters[sectorIdx];
      langCounters[sectorIdx] += 1;

      const { normR, angle } = computeStageTraySlot(sectorIdx, slot, item.dna.seed);

      const existingPlaced = placedRef.current.find((p) => p.entry.id === item.id);
      const isBrandNew = !seenIdsRef.current.has(item.id);
      if (isBrandNew) {
        seenIdsRef.current.add(item.id);
        newestLangIdx = sectorIdx;
        newestEntry = item;
      }

      nextPlaced.push({
        entry: item,
        sectorIdx,
        normR,
        angle,
        arrivedAtMs: existingPlaced
          ? existingPlaced.arrivedAtMs
          : animateNew && isBrandNew
            ? nowMs
            : nowMs - 5000,
      });
    }

    entriesRef.current = merged;
    placedRef.current = nextPlaced;
    const spriteKeys = collectFigurineSpriteKeys(incoming.map((item) => item.dna));
    preloadSpriteKeys(spriteKeys, wakeRenderOnSpriteLoad);
    wakeRenderRef.current?.();
    setEntries(merged);

    // Highlight latest arrival in top-center auditorium spotlight banner
    const bannerCandidate = animateNew ? newestEntry : merged[merged.length - 1] ?? null;
    if (bannerCandidate) {
      setSpotlightEntry(bannerCandidate);
      setSpotlightFresh(animateNew && Boolean(newestEntry));
      if (spotlightTimerRef.current !== null) {
        window.clearTimeout(spotlightTimerRef.current);
      }
      if (animateNew && newestEntry) {
        spotlightTimerRef.current = window.setTimeout(() => {
          setSpotlightFresh(false);
          spotlightTimerRef.current = null;
        }, 6000);
      }
    }

    if (animateNew && newestLangIdx >= 0 && paSoundRef.current) {
      playStageArrival(newestLangIdx);
      // Rate-limited auditorium PA native voice broadcast (>= 2.4s cooldown prevents voice collisions)
      if (newestEntry && nowMs - lastVoiceBroadcastRef.current >= 2400) {
        lastVoiceBroadcastRef.current = nowMs;
        const prof = GAME_LANG_PROFILES[newestEntry.lang];
        const baseWord = prof?.bases[newestEntry.dna.baseId];
        if (baseWord) {
          cancelPendingVoice();
          const spokenLang = newestEntry.lang;
          voiceTimerRef.current = window.setTimeout(() => {
            voiceTimerRef.current = null;
            if (paSoundRef.current) {
              playNativeVoice(spokenLang, baseWord.audioKey, baseWord.native);
            }
          }, 340);
        }
      }
    }
  }, [cancelPendingVoice, wakeRenderOnSpriteLoad]);

  // Poll `/api/wall` delta every 2.5s + instant local BroadcastChannel sync
  useEffect(() => {
    entriesRef.current = [];
    seenIdsRef.current.clear();
    placedRef.current = [];
    lastServerCursorRef.current = 0;
    lastServerTimeRef.current = 0;
    wakeRenderRef.current?.(true);

    const unsubscribe = subscribeLocalWall(wallCode, (localEntries) => {
      ingestEntries(localEntries, true);
    });

    let active = true;
    const poll = async (initial: boolean) => {
      const res = await fetchWallDelta(wallCode, lastServerCursorRef.current);
      if (!active) return;
      setOnline(res.online);
      if (typeof res.serverTime === 'number') {
        lastServerTimeRef.current = res.serverTime;
      }
      // Advance D1 server cursor strictly from remote D1 timestamps (immune to local clock skew)
      if (res.remoteEntries.length > 0) {
        let maxRemoteTs = lastServerCursorRef.current;
        for (const r of res.remoteEntries) {
          if (r.createdAt > maxRemoteTs) maxRemoteTs = r.createdAt;
        }
        lastServerCursorRef.current = maxRemoteTs;
      }
      if (res.entries.length > 0) {
        ingestEntries(res.entries, !initial);
      }
    };

    void poll(true);
    const timer = window.setInterval(() => {
      void poll(false);
    }, 2500);

    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(timer);
      if (spotlightTimerRef.current !== null) {
        window.clearTimeout(spotlightTimerRef.current);
      }
      cancelPendingVoice();
      clearPendingBursts();
    };
  }, [wallCode, ingestEntries, clearPendingBursts, cancelPendingVoice]);

  // Full-bleed demand-driven Canvas "Mẹt Tò He Hội Trường" renderer:
  // pre-bakes static tabletop/bamboo tray & rim plaques into offscreen canvases on resize,
  // paints frame 0 synchronously, animates at 60fps ONLY during arrival/settle (<2.2s),
  // and drops to 0% CPU when empty or settled.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 1280;
    let height = container.clientHeight || 720;
    let dpr = computeStageCanvasDpr(width, height, window.devicePixelRatio || 1);
    let bakedKey = '';
    let disposed = false;
    let rafId = 0;

    // Offscreen pre-baked layers reused across resizes (zero per-frame gradient/wicker/measureText work)
    const staticTrayCanvas = document.createElement('canvas');
    const plaquesCanvas = document.createElement('canvas');
    const sectorSpan = (Math.PI * 2) / 6;

    let trayGeom = {
      wide: width >= 920,
      trayCx: width * 0.5,
      trayCy: height * 0.5,
      trayR: Math.min(width, height) * 0.4,
    };

    const computeTrayGeometry = (w: number, h: number) => {
      // Explicit HUD safe zones matched 1:1 with Tailwind responsive breakpoints (sm: 640px, lg: 1024px)
      const wide = w >= 1024;
      const tablet = !wide && w >= 640;
      const leftReserve = wide ? 24 : tablet ? 20 : 14;
      const rightReserve = wide ? 336 : tablet ? 256 : 14;
      const topReserve = wide ? 104 : tablet ? 102 : 100;
      const bottomReserve = wide ? 78 : tablet ? 82 : 284;
      const availW = Math.max(200, w - leftReserve - rightReserve);
      const availH = Math.max(180, h - topReserve - bottomReserve);
      const trayCx = leftReserve + availW * 0.5;
      const trayCy = topReserve + availH * 0.5;
      const trayR = Math.min(availW, availH) * 0.45;
      return { wide, trayCx, trayCy, trayR };
    };

    const drawStaticTrayLayer = (targetCtx: CanvasRenderingContext2D, w: number, h: number) => {
      const { trayCx, trayCy, trayR } = trayGeom;

      // 1. Handcrafted wooden artisan tabletop backdrop (with pre-baked overhead craft-lamp glow)
      drawStaticBackdrop(targetCtx, w, h, 'table');

      // 2. Round woven Bamboo Winnowing Tray ("Mẹt Tre")
      targetCtx.save();
      const shadowGrad = targetCtx.createRadialGradient(
        trayCx + 6,
        trayCy + 14,
        trayR * 0.84,
        trayCx + 6,
        trayCy + 14,
        trayR * 1.12,
      );
      shadowGrad.addColorStop(0, 'rgba(54, 34, 14, 0.22)');
      shadowGrad.addColorStop(0.55, 'rgba(54, 34, 14, 0.11)');
      shadowGrad.addColorStop(1, 'rgba(54, 34, 14, 0)');
      targetCtx.beginPath();
      targetCtx.arc(trayCx + 6, trayCy + 14, trayR * 1.12, 0, Math.PI * 2);
      targetCtx.fillStyle = shadowGrad;
      targetCtx.fill();

      // Inner tray surface
      const trayGrad = targetCtx.createRadialGradient(
        trayCx - trayR * 0.22,
        trayCy - trayR * 0.22,
        trayR * 0.08,
        trayCx,
        trayCy,
        trayR,
      );
      trayGrad.addColorStop(0, '#FDF8EC');
      trayGrad.addColorStop(0.75, '#F2E5C6');
      trayGrad.addColorStop(1, '#DFC896');
      targetCtx.beginPath();
      targetCtx.arc(trayCx, trayCy, trayR, 0, Math.PI * 2);
      targetCtx.fillStyle = trayGrad;
      targetCtx.fill();

      // Clip interior bamboo cross-weave + 6 Festival language sectors
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(trayCx, trayCy, trayR * 0.96, 0, Math.PI * 2);
      targetCtx.clip();

      // Authentic diagonal wicker bamboo cross-hatch inside the circular Mẹt Tre
      const weaveStep = Math.max(16, Math.round(trayR * 0.068));
      targetCtx.strokeStyle = 'rgba(154, 114, 58, 0.11)';
      targetCtx.lineWidth = Math.max(1, trayR * 0.004);
      targetCtx.beginPath();
      for (let d = -trayR * 2; d <= trayR * 2; d += weaveStep) {
        targetCtx.moveTo(trayCx + d - trayR, trayCy - trayR);
        targetCtx.lineTo(trayCx + d + trayR, trayCy + trayR);
        targetCtx.moveTo(trayCx + d + trayR, trayCy - trayR);
        targetCtx.lineTo(trayCx + d - trayR, trayCy + trayR);
      }
      targetCtx.stroke();

      for (let i = 0; i < 6; i += 1) {
        const a0 = -Math.PI * 0.5 + i * sectorSpan;
        const a1 = a0 + sectorSpan;

        targetCtx.beginPath();
        targetCtx.moveTo(trayCx, trayCy);
        targetCtx.arc(trayCx, trayCy, trayR * 0.96, a0, a1);
        targetCtx.closePath();
        targetCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 253, 248, 0.28)' : 'rgba(180, 140, 82, 0.07)';
        targetCtx.fill();

        // Radial bamboo divider
        targetCtx.beginPath();
        targetCtx.moveTo(trayCx, trayCy);
        targetCtx.lineTo(
          trayCx + Math.cos(a0) * trayR * 0.96,
          trayCy + Math.sin(a0) * trayR * 0.96,
        );
        targetCtx.strokeStyle = 'rgba(146, 108, 56, 0.25)';
        targetCtx.lineWidth = 1.5;
        targetCtx.stroke();
      }

      // Concentric straw rings for planting skewers (matching figurine bands)
      targetCtx.strokeStyle = 'rgba(146, 108, 56, 0.18)';
      targetCtx.lineWidth = 1.2;
      for (const ringFrac of [0.28, 0.52, 0.74]) {
        targetCtx.beginPath();
        targetCtx.arc(trayCx, trayCy, trayR * ringFrac, 0, Math.PI * 2);
        targetCtx.stroke();
      }
      targetCtx.restore();

      // Thick braided bamboo outer rim
      targetCtx.beginPath();
      targetCtx.arc(trayCx, trayCy, trayR, 0, Math.PI * 2);
      targetCtx.strokeStyle = '#9A6327';
      targetCtx.lineWidth = Math.max(9, trayR * 0.05);
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.arc(trayCx, trayCy, trayR, 0, Math.PI * 2);
      targetCtx.setLineDash([12, 10]);
      targetCtx.strokeStyle = '#6E4215';
      targetCtx.lineWidth = Math.max(3.5, trayR * 0.02);
      targetCtx.stroke();
      targetCtx.setLineDash([]);

      // Center artisan medallion ("TÒ HE · CRAFT") scaled & bounded to never overflow its circle
      const medallionR = Math.max(28, trayR * 0.145);
      targetCtx.beginPath();
      targetCtx.arc(trayCx, trayCy, medallionR, 0, Math.PI * 2);
      targetCtx.fillStyle = '#FFFDF8';
      targetCtx.fill();
      targetCtx.strokeStyle = '#E11D48';
      targetCtx.lineWidth = 2.5;
      targetCtx.stroke();

      const maxMedallionTextW = medallionR * 1.66;
      targetCtx.fillStyle = '#B22F21';
      targetCtx.font = `700 ${Math.max(10, Math.round(medallionR * 0.34))}px "Fraunces", Georgia, serif`;
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';
      targetCtx.fillText('TÒ HE', trayCx, trayCy - medallionR * 0.16, maxMedallionTextW);
      targetCtx.fillStyle = '#8A561E';
      targetCtx.font = `700 ${Math.max(8, Math.round(medallionR * 0.25))}px "JetBrains Mono", monospace`;
      targetCtx.fillText('CRAFT', trayCx, trayCy + medallionR * 0.28, maxMedallionTextW);
      targetCtx.restore();
    };

    const drawPlaquesLayer = (targetCtx: CanvasRenderingContext2D, w: number, h: number) => {
      const { trayCx, trayCy, trayR } = trayGeom;
      targetCtx.save();
      const plaqueFontPx = Math.max(10, Math.round(trayR * 0.045));
      targetCtx.font = `700 ${plaqueFontPx}px "JetBrains Mono", monospace`;
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';
      for (let i = 0; i < 6; i += 1) {
        const lang = ULIS_LANGUAGES[i];
        const midA = -Math.PI * 0.5 + (i + 0.5) * sectorSpan;
        const labelR = trayR * 1.04;
        const text = `${lang.code} · ${lang.nativeName}`;
        const tw = targetCtx.measureText(text).width;
        const padX = Math.max(7, plaqueFontPx * 0.72);
        const pillW = tw + padX * 2;
        const pillH = plaqueFontPx + 10;
        const halfW = pillW * 0.5;
        const halfH = pillH * 0.5;
        const rawLx = trayCx + Math.cos(midA) * labelR;
        const rawLy = trayCy + Math.sin(midA) * labelR;
        const lx = Math.max(halfW + 8, Math.min(w - halfW - 8, rawLx));
        const ly = Math.max(halfH + 8, Math.min(h - halfH - 8, rawLy));

        // Soft drop shadow on bamboo rim
        targetCtx.fillStyle = 'rgba(54, 30, 10, 0.18)';
        targetCtx.beginPath();
        targetCtx.roundRect(lx - halfW + 1.5, ly - halfH + 2.5, pillW, pillH, halfH);
        targetCtx.fill();

        targetCtx.fillStyle = 'rgba(255, 253, 248, 0.98)';
        targetCtx.strokeStyle = lang.accentHex;
        targetCtx.lineWidth = 1.8;
        targetCtx.beginPath();
        targetCtx.roundRect(lx - halfW, ly - halfH, pillW, pillH, halfH);
        targetCtx.fill();
        targetCtx.stroke();

        targetCtx.fillStyle = lang.accentHex;
        targetCtx.fillText(text, lx, ly + 0.5);
      }
      targetCtx.restore();
    };

    const bakeStaticLayers = (w: number, h: number, scale: number) => {
      const pixelW = Math.max(1, Math.floor(w * scale));
      const pixelH = Math.max(1, Math.floor(h * scale));
      trayGeom = computeTrayGeometry(w, h);

      staticTrayCanvas.width = pixelW;
      staticTrayCanvas.height = pixelH;
      const trayCtx = staticTrayCanvas.getContext('2d');
      if (trayCtx) {
        trayCtx.setTransform(scale, 0, 0, scale, 0, 0);
        drawStaticTrayLayer(trayCtx, w, h);
      }

      plaquesCanvas.width = pixelW;
      plaquesCanvas.height = pixelH;
      const plaqueCtx = plaquesCanvas.getContext('2d');
      if (plaqueCtx) {
        plaqueCtx.setTransform(scale, 0, 0, scale, 0, 0);
        plaqueCtx.clearRect(0, 0, w, h);
        drawPlaquesLayer(plaqueCtx, w, h);
      }
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const renderScene = (ts: number): boolean => {
      const { wide, trayCx, trayCy, trayR } = trayGeom;
      const items = placedRef.current;
      const hasActiveAnimation = isStageAnimationActive(
        items.map((p) => p.arrivedAtMs),
        ts,
        reducedMotion,
      );

      ctx.save();
      // 1. Blit pre-baked wooden tabletop + braided circular Mẹt Tre 1:1 in device pixels
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (staticTrayCanvas.width > 0 && staticTrayCanvas.height > 0) {
        ctx.drawImage(staticTrayCanvas, 0, 0);
      } else {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawStaticTrayLayer(ctx, width, height);
      }

      // 2. Render planted figurines sorted top-to-bottom for natural 2.5D overlap
      if (items.length > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const figSize = computeStageFigurineSize(trayR, items.length);

        const projected = items.map((p) => {
          // Gently bias upper-hemisphere outer pins inward slightly so tall hats (Nón Lá / Ushanka)
          // never reach the braided outer rim or touch the EN / RU rim plaques.
          const sinA = Math.sin(p.angle);
          const topHeadroomBias =
            sinA < 0 ? Math.max(0, -sinA) * Math.max(0, p.normR - 0.42) * 0.24 : 0;
          const effectiveR = Math.max(0.28, p.normR - topHeadroomBias);
          const targetX = trayCx + Math.cos(p.angle) * (trayR * effectiveR);
          const targetY = trayCy + sinA * (trayR * effectiveR);
          const ageSec = Math.max(0, (ts - p.arrivedAtMs) / 1000);
          const landT = reducedMotion ? 1 : Math.min(1, ageSec / 0.65);
          // Smooth ease-out parabolic arc from bottom-right
          const ease = 1 - Math.pow(1 - landT, 3);
          const arcLift = Math.sin(landT * Math.PI) * trayR * 0.42;
          const startX = wide ? width * 0.85 : width * 0.5;
          const startY = height * 0.92;
          const x = startX + (targetX - startX) * ease;
          const y = startY + (targetY - startY) * ease - arcLift;
          const settleBounce =
            !reducedMotion && landT >= 1 && ageSec < 1.85
              ? Math.max(0, 1 - (ageSec - 0.65) / 1.2)
              : 0;
          // Deterministic per-figurine resting phase once settled so already-planted figurines
          // never snap or twitch when future arrivals wake the rAF scheduler.
          const figTimeSec = reducedMotion ? 0 : Math.min(ageSec, 1.85);

          return { p, x, y, landT, settleBounce, figTimeSec };
        });

        projected.sort((a, b) => a.y - b.y);

        for (const { p, x, y, landT, settleBounce, figTimeSec } of projected) {
          if (settleBounce > 0.02) {
            ctx.save();
            // Expanding crimson + gold celebratory ripple rings
            ctx.beginPath();
            ctx.arc(x, y + figSize * 0.14, figSize * (0.28 + (1 - settleBounce) * 0.48), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(225, 29, 72, ${(settleBounce * 0.55).toFixed(3)})`;
            ctx.lineWidth = 2.6;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(x, y + figSize * 0.14, figSize * (0.18 + (1 - settleBounce) * 0.62), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(234, 179, 8, ${(settleBounce * 0.65).toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.stroke();

            // 6 golden celebration 4-point sparkles bursting around the landing figurine
            const burstR = figSize * (0.36 + (1 - settleBounce) * 0.44);
            ctx.fillStyle = `rgba(250, 204, 21, ${(settleBounce * 0.95).toFixed(3)})`;
            for (let sp = 0; sp < 6; sp += 1) {
              const sa = (sp / 6) * Math.PI * 2 + (1 - settleBounce) * 0.7;
              const spx = x + Math.cos(sa) * burstR;
              const spy = y - figSize * 0.22 + Math.sin(sa) * burstR * 0.75;
              const sr = Math.max(4, figSize * 0.068 * settleBounce);
              ctx.beginPath();
              ctx.moveTo(spx, spy - sr);
              ctx.quadraticCurveTo(spx + sr * 0.22, spy - sr * 0.22, spx + sr, spy);
              ctx.quadraticCurveTo(spx + sr * 0.22, spy + sr * 0.22, spx, spy + sr);
              ctx.quadraticCurveTo(spx - sr * 0.22, spy + sr * 0.22, spx - sr, spy);
              ctx.quadraticCurveTo(spx - sr * 0.22, spy - sr * 0.22, spx, spy - sr);
              ctx.fill();
            }
            ctx.restore();
          }

          const scale = 0.72 + landT * 0.28;
          const w = figSize * scale;
          const h = figSize * 1.15 * scale;
          renderIllustratedFigurine(
            ctx,
            p.entry.dna,
            { x: x - w * 0.5, y: y - h * 0.64, w, h },
            {
              timeSec: figTimeSec,
              bounce: settleBounce * 0.85,
              whistlePulse: settleBounce,
            },
          );
        }
      }

      // 3. Blit pre-baked rim-mounted ceremonial language plaques 1:1 on top of figurines
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (plaquesCanvas.width > 0 && plaquesCanvas.height > 0) {
        ctx.drawImage(plaquesCanvas, 0, 0);
      } else {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawPlaquesLayer(ctx, width, height);
      }

      ctx.restore();
      return hasActiveAnimation;
    };

    const scheduleNext = () => {
      if (disposed || rafId !== 0 || document.visibilityState === 'hidden') return;
      rafId = window.requestAnimationFrame(onFrame);
    };

    const onFrame = (ts: number) => {
      rafId = 0;
      if (disposed || document.visibilityState === 'hidden') return;
      const keepAnimating = renderScene(ts);
      if (keepAnimating) {
        scheduleNext();
      }
    };

    const wakeRender = (immediate = false) => {
      if (disposed) return;
      if (document.visibilityState === 'hidden') {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        return;
      }
      if (immediate && rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (rafId !== 0) return;
      const keepAnimating = renderScene(performance.now());
      if (keepAnimating) {
        scheduleNext();
      }
    };

    wakeRenderRef.current = wakeRender;

    const resize = () => {
      if (disposed) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width || container.clientWidth || 1280));
      height = Math.max(240, Math.floor(rect.height || container.clientHeight || 720));
      dpr = computeStageCanvasDpr(width, height, window.devicePixelRatio || 1);
      const nextKey = `${width}x${height}@${dpr}`;
      if (nextKey !== bakedKey) {
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        bakeStaticLayers(width, height, dpr);
        bakedKey = nextKey;
      }
      // Paint frame 0 synchronously so software-composited webviews & projectors never flash blank
      wakeRender(true);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener('resize', resize);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        wakeRender(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Re-bake medallion & plaques once custom webfonts finish loading
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (disposed) return;
          bakeStaticLayers(width, height, dpr);
          wakeRender(true);
        })
        .catch(() => {});
    }

    return () => {
      disposed = true;
      wakeRenderRef.current = null;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      staticTrayCanvas.width = 0;
      staticTrayCanvas.height = 0;
      plaquesCanvas.width = 0;
      plaquesCanvas.height = 0;
    };
  }, []);

  // Rehearsal demo burst: launches 6 culturally matched figurines (1 per Festival language) staggered over 1.2s
  const handleDemoBurst = () => {
    playButtonPress();
    const wave = burstWaveRef.current;
    burstWaveRef.current += 1;
    const langAccPairs: ReadonlyArray<readonly [AtelierLangId, (typeof ACCESSORY_IDS)[number]]> = [
      ['en', 'nonla'],
      ['kr', 'hanbok'],
      ['jp', 'sensu'],
      ['fr', 'beret'],
      ['cn', 'lantern'],
      ['ru', 'ushanka'],
    ];
    const palettePairs: ReadonlyArray<readonly [(typeof PIGMENT_IDS)[number], (typeof PIGMENT_IDS)[number]]> = [
      ['gac', 'hoe'],    // Sunset Persimmon
      ['gac', 'rice'],   // Lotus Pink
      ['cham', 'hoe'],   // Bamboo Green
      ['gac', 'cham'],   // Royal Hue Purple
      ['cham', 'rice'],  // Jade Mist
      ['hoe', 'rice'],   // Sticky-Rice Gold
      ['gac', 'gac'],    // Gac Crimson
      ['nhonoi', 'rice'],// Ceramic Mist
    ];
    const groovePresets: ReadonlyArray<[number, number, number, number]> = [
      [62, 150, 118, 174],
      [138, 174, 194, 150],
      [76, 186, 180, 186],
      [64, 134, 122, 148],
    ];
    const activeCode = wallCode;

    langAccPairs.forEach(([lang, accId], idx) => {
      const timerId = window.setTimeout(() => {
        const [p1, p2] = palettePairs[(idx + wave * 3) % palettePairs.length];
        const dna = createDefaultDna({
          baseId: FOLK_BASE_IDS[(idx + wave * 2) % FOLK_BASE_IDS.length],
          p1,
          p2,
          mix: 100,
          squash: Math.round((Math.random() - 0.5) * 18),
          faceId: FACE_IDS[(idx + wave) % FACE_IDS.length],
          accId,
          grooves: [groovePresets[(idx + wave) % groovePresets.length]],
          lang,
          seed: Math.floor(Math.random() * 0xffffffff),
        });
        void submitFigurineToWall(activeCode, dna);
      }, idx * 210);
      burstTimersRef.current.push(timerId);
    });
  };

  const handleNewWall = () => {
    playButtonPress();
    clearPendingBursts();
    cancelPendingVoice();
    const nextCode = generateWallCode();
    fallbackWallCode = nextCode;
    try {
      window.sessionStorage.setItem(STAGE_CODE_STORAGE_KEY, nextCode);
    } catch {}
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('code')) {
        url.searchParams.set('code', nextCode);
        window.history.replaceState(null, '', url.toString());
      }
    } catch {}
    entriesRef.current = [];
    seenIdsRef.current.clear();
    placedRef.current = [];
    lastServerCursorRef.current = 0;
    wakeRenderRef.current?.(true);
    setEntries([]);
    setSpotlightEntry(null);
    setCustomCode(nextCode);
  };

  const handleClearTray = () => {
    playButtonPress();
    clearPendingBursts();
    cancelPendingVoice();
    clearLocalWall(wallCode);
    entriesRef.current = [];
    seenIdsRef.current.clear();
    placedRef.current = [];
    // Advance server cursor to current server time so already-cleared D1 rows do not repopulate immediately
    lastServerCursorRef.current = Math.max(lastServerTimeRef.current, Date.now());
    wakeRenderRef.current?.(true);
    setEntries([]);
    setSpotlightEntry(null);
  };

  const handleToggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setFullscreen(false)).catch(() => {});
    }
  };

  const langCounts = useMemo(() => {
    const counts: Record<AtelierLangId, number> = {
      en: 0,
      kr: 0,
      jp: 0,
      fr: 0,
      cn: 0,
      ru: 0,
    };
    for (const e of entries) {
      if (e.lang in counts) counts[e.lang] += 1;
    }
    return counts;
  }, [entries]);

  const { announce } = useAnnouncer();
  const lastSpotlightAnnouncedRef = useRef<string | null>(null);
  const prevFilledSectorsRef = useRef<number>(0);

  const filledSectors = useMemo(
    () => ULIS_LANGUAGES.filter((l) => langCounts[l.id] > 0).length,
    [langCounts],
  );

  useEffect(() => {
    if (!spotlightEntry || spotlightEntry.id === lastSpotlightAnnouncedRef.current) return;
    lastSpotlightAnnouncedRef.current = spotlightEntry.id;
    const spotLang = getUlisLangMeta(spotlightEntry.lang);
    const spotBase = getFolkBaseMeta(spotlightEntry.dna.baseId);
    const spotAcc = getAccessoryMeta(spotlightEntry.dna.accId);
    const baseName = locale === 'vi' ? spotBase.nameVi : spotBase.nameEn;
    const accSuffix =
      spotlightEntry.dna.accId !== 'none'
        ? ` · ${locale === 'vi' ? spotAcc.nameVi : spotAcc.nameEn}`
        : '';
    const statusLabel = spotlightFresh
      ? locale === 'vi'
        ? 'Vừa cắm mẹt!'
        : 'Just Planted!'
      : locale === 'vi'
        ? 'Mới nhất'
        : 'Latest';
    announce(`${spotLang.code} ${spotLang.nativeName}: ${baseName}${accSuffix} (${statusLabel})`, 'polite');
  }, [announce, locale, spotlightEntry, spotlightFresh]);

  useEffect(() => {
    if (filledSectors === prevFilledSectorsRef.current) return;
    prevFilledSectorsRef.current = filledSectors;
    if (filledSectors >= 6) {
      announce(
        locale === 'vi' ? 'Đủ 6 sắc màu! 6/6 Festival!' : 'All 6 Colors! 6/6 Festival complete!',
        'polite',
      );
    } else if (challengeRunning && filledSectors > 0) {
      announce(`${filledSectors}/6 Festival`, 'polite');
    }
  }, [announce, challengeRunning, filledSectors, locale]);

  // 60s Festival 6-Language Festival Challenge derived strictly from elapsed wall-clock deadline
  useEffect(() => {
    if (!challengeRunning) return;
    if (Date.now() > challengeDeadlineRef.current) {
      queueMicrotask(() => {
        setChallengeSecs(0);
        setChallengeRunning(false);
      });
      return;
    }
    if (filledSectors >= 6 && !challengeWonRef.current) {
      challengeWonRef.current = true;
      fireHeritageConfetti('grand');
      queueMicrotask(() => setChallengeRunning(false));
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((challengeDeadlineRef.current - Date.now()) / 1000));
      setChallengeSecs(remaining);
      if (remaining <= 0) {
        setChallengeRunning(false);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [challengeRunning, filledSectors]);

  const handleToggleChallenge = () => {
    playButtonPress();
    if (challengeRunning) {
      setChallengeRunning(false);
      announce(
        locale === 'vi' ? 'Đã dừng thử thách 60 giây.' : '60-second Festival Challenge stopped.',
        'polite',
      );
      return;
    }
    challengeWonRef.current = false;
    challengeDeadlineRef.current = Date.now() + 60_000;
    setChallengeSecs(60);
    setChallengeRunning(true);
    announce(
      locale === 'vi'
        ? `Bắt đầu thử thách 60 giây. ${filledSectors}/6 sắc màu.`
        : `60-second Festival Challenge started. ${filledSectors}/6 colors.`,
      'polite',
    );
  };

  return (
    <div ref={containerRef} className="atelier-viewport relative select-none">
      {/* Full-bleed 60fps Bamboo Tray Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Top HUD Row: Stitch Lacquer & Lantern Title Plaque + Live Voice Arrival Spotlight */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-col items-start gap-2 sm:left-6 sm:right-6 sm:top-5 lg:right-[328px] lg:flex-row lg:items-start lg:justify-between lg:gap-3">
        <header className="min-w-0 max-w-full sm:max-w-md sm:shrink-0">
          <div className="teak-panel pointer-events-auto inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-[#C89F65]/45 px-3.5 py-2 text-[#FFDDAF]">
            <ToHeStickIcon size={28} animate={false} className="shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="whitespace-nowrap font-serif text-base font-bold text-[#FFDDAF] sm:text-xl">
                  {copy.stagePageTitle}
                </h1>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[10px] font-bold',
                    online
                      ? 'bg-[#14532D]/85 text-[#86EFAC]'
                      : 'bg-[#4A2F20] text-[#FDBA49]',
                  )}
                >
                  {online ? (
                    <Radio className="size-3 animate-live-beacon" aria-hidden="true" />
                  ) : (
                    <WifiOff className="size-3" aria-hidden="true" />
                  )}
                  <span>{online ? copy.stageLiveBadge : copy.stageOfflineBadge}</span>
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#E2BEB9] sm:text-xs">
                {copy.stagePageSub}
              </p>
            </div>
          </div>
        </header>

        {/* Live Arrival Voice Spotlight Pill (Warm Dó Parchment) */}
        {spotlightEntry && (() => {
          const spotLang = getUlisLangMeta(spotlightEntry.lang);
          const spotBase = getFolkBaseMeta(spotlightEntry.dna.baseId);
          const spotAcc = getAccessoryMeta(spotlightEntry.dna.accId);
          const spotBlend = mixPigments(spotlightEntry.dna.p1, spotlightEntry.dna.p2, 1);
          return (
            <div
              key={spotlightEntry.id}
              role="status"
              aria-live="polite"
              data-testid="stage-spotlight-pill"
              className={cn(
                'parchment-card pointer-events-none inline-flex min-w-0 max-w-[calc(100vw-1.5rem)] items-center gap-1.5 rounded-full border-2 px-2.5 py-1.5 shadow-lg transition-colors sm:gap-2 sm:px-3.5 sm:py-2',
                spotlightFresh ? 'border-[#FDBA49]' : 'border-[#C89F65]',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-7 shrink-0 items-center justify-center rounded-full',
                  spotlightFresh
                    ? 'bg-[#FEF08A] text-[#B45309]'
                    : 'bg-[#FAF7F0] text-[#CA8A04]',
                )}
              >
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold"
                style={{
                  backgroundColor: spotLang.softBgHex,
                  color: spotLang.accentHex,
                }}
              >
                {spotLang.code} · {spotLang.nativeName}
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                <span
                  className="size-3.5 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: spotBlend.hex }}
                />
                <span className="truncate">
                  {locale === 'vi' ? spotBase.nameVi : spotBase.nameEn}
                  {spotlightEntry.dna.accId !== 'none'
                    ? ` · ${locale === 'vi' ? spotAcc.nameVi : spotAcc.nameEn}`
                    : ''}
                </span>
              </span>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide',
                  spotlightFresh
                    ? 'bg-[#FFF1F2] text-[#E11D48]'
                    : 'bg-[#F1F5F9] text-[#475569]',
                )}
              >
                {spotlightFresh
                  ? locale === 'vi'
                    ? 'Vừa cắm mẹt!'
                    : 'Just Planted!'
                  : locale === 'vi'
                    ? 'Mới nhất'
                    : 'Latest'}
              </span>
            </div>
          );
        })()}
      </div>

      {/* Right-Side Carved Teak & Parchment QR + 60s Festival Challenge Card */}
      <aside className="teak-panel absolute bottom-[188px] left-3 right-3 z-20 flex flex-row items-center gap-2.5 rounded-2xl border-2 border-[#C89F65]/50 p-2.5 text-[#FFDDAF] shadow-xl sm:bottom-20 sm:left-auto sm:right-4 sm:w-56 sm:flex-col sm:items-stretch sm:gap-2 sm:p-3 lg:bottom-auto lg:right-6 lg:top-5 lg:w-72 lg:gap-2.5 lg:p-4">
        <div className="hidden items-center justify-between gap-2 sm:flex">
          <span className="text-xs font-bold text-[#FDBA49]">
            {copy.stageScanPrompt}
          </span>
          <span className="rounded-lg bg-[#C93B2B] px-2 py-0.5 font-mono text-sm font-extrabold tracking-widest text-[#FFF5EE]">
            {wallCode}
          </span>
        </div>

        <div className="aspect-square w-20 shrink-0 rounded-xl border-2 border-[#C89F65]/60 bg-white p-1 shadow-inner sm:mx-auto sm:w-44 sm:rounded-2xl sm:p-1.5 lg:w-52">
          <StageQrSvg value={joinUrl} />
        </div>

        <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <span className="truncate text-[11px] font-bold text-[#FDBA49]">
              {copy.stageScanPrompt}
            </span>
            <span className="shrink-0 rounded-lg bg-[#C93B2B] px-2 py-0.5 font-mono text-sm font-extrabold tracking-widest text-[#FFF5EE]">
              {wallCode}
            </span>
          </div>

          <div className="rounded-xl border border-[#C89F65]/30 bg-[#180B04]/80 px-2 py-1.5 text-center sm:px-2.5 sm:py-2">
            <p className="font-mono text-lg font-extrabold tabular-nums text-[#FFDDAF] sm:text-2xl">
              {entries.length}
              <span className="ml-1.5 text-xs font-semibold text-[#C8A89A]">
                / 60 {copy.stageCountUnit}
              </span>
            </p>
            <div className="mt-1 grid grid-cols-6 gap-1 sm:mt-1.5">
              {ULIS_LANGUAGES.map((l) => (
                <div
                  key={l.id}
                  className="rounded-md py-0.5 text-center font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: l.softBgHex,
                    color: l.accentHex,
                  }}
                >
                  <div>{l.code}</div>
                  <div className="tabular-nums">{langCounts[l.id]}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 60-Second Festival 6-Language Challenge Live Counter */}
          {(challengeRunning || filledSectors >= 6) && (
            <div
              role="status"
              aria-live="polite"
              data-testid="stage-challenge-status"
              className={cn(
                'flex items-center justify-between rounded-xl border px-2.5 py-1.5 font-mono text-xs font-extrabold',
                filledSectors >= 6
                  ? 'border-[#22C55E]/60 bg-[#14532D]/85 text-[#86EFAC]'
                  : 'border-[#FDBA49]/60 bg-[#4A2F20] text-[#FDBA49]',
              )}
            >
              <span>
                {filledSectors >= 6
                  ? locale === 'vi'
                    ? 'Đủ 6 sắc màu!'
                    : 'All 6 Colors!'
                  : `00:${String(challengeSecs).padStart(2, '0')}`}
              </span>
              <span>{filledSectors}/6 Festival</span>
            </div>
          )}

          <a
            href={joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={joinUrl}
            className="hidden items-center justify-center rounded-xl border border-[#C89F65]/35 bg-[#37261D] px-2.5 py-1.5 font-mono text-[11px] font-bold tracking-tight text-[#FDBA49] transition-colors hover:bg-[#4A2F20] sm:flex"
          >
            <span className="truncate">{joinUrl.replace(/^https?:\/\//, '')}</span>
          </a>
        </div>
      </aside>

      {/* Bottom-Left Lacquer & Lantern Presenter Controls */}
      <footer className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center gap-1.5 sm:bottom-5 sm:left-6 sm:right-auto">
        <Link
          href={ROUTES.HOME}
          className="teak-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFDDAF]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>{copy.stageBackToGame}</span>
        </Link>

        <button
          type="button"
          data-testid="stage-demo-burst"
          onClick={handleDemoBurst}
          className="lacquer-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFF5EE]"
        >
          <Sparkles className="size-3.5" aria-hidden="true" />
          <span>{copy.stageDemoBurst}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleChallenge}
          aria-pressed={challengeRunning}
          className={cn(
            'teak-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold',
            challengeRunning ? 'text-[#86EFAC] ring-1 ring-[#22C55E]/60' : 'text-[#FDBA49]',
          )}
        >
          <Timer className="size-3.5" aria-hidden="true" />
          <span>
            {challengeRunning
              ? `${challengeSecs}s (${filledSectors}/6)`
              : locale === 'vi'
                ? 'Thử thách 60s'
                : '60s Challenge'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPaSoundEnabled((v) => !v)}
          aria-pressed={paSoundEnabled}
          className={cn(
            'teak-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold',
            paSoundEnabled ? 'text-[#86EFAC]' : 'text-[#C8A89A]',
          )}
        >
          {paSoundEnabled ? (
            <Volume2 className="size-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="size-3.5" aria-hidden="true" />
          )}
          <span>{paSoundEnabled ? copy.stageSoundOn : copy.stageSoundOff}</span>
        </button>

        <button
          type="button"
          onClick={handleNewWall}
          className="teak-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFDDAF]"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          <span>{copy.stageNewWall}</span>
        </button>

        <button
          type="button"
          onClick={handleClearTray}
          className="teak-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#E2BEB9] hover:text-[#FFB4A8]"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          <span>{copy.stageClearTray}</span>
        </button>

        <button
          type="button"
          onClick={toggleLocale}
          aria-label={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
          className="teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2.5 font-mono text-xs font-bold text-[#FDBA49]"
        >
          <Globe className="size-3.5" aria-hidden="true" />
          <span>{locale === 'vi' ? 'VI | EN' : 'EN | VI'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          aria-label={locale === 'vi' ? 'Toàn màn hình' : 'Toggle Fullscreen'}
          className="teak-btn inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-[#FFDDAF]"
        >
          {fullscreen ? (
            <Minimize2 className="size-4" aria-hidden="true" />
          ) : (
            <Maximize2 className="size-4" aria-hidden="true" />
          )}
        </button>
      </footer>
    </div>
  );
}
