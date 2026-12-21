/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * AR Hand-Tracking Camera Photo Booth Modal (`PhotoBoothModal`).
 *
 * Light Dó paper dialog (`02 · AR Hand-Track Photo Booth`):
 *  - Opens live phone/desktop camera (`getUserMedia`, front/rear camera toggle) with graceful
 *    instant fallback to the illustrated folk-village stall backdrop when camera is unavailable.
 *  - Optional lazy-loaded Google MediaPipe HandLandmarker (`@mediapipe/tasks-vision`) detects
 *    21 real hand landmarks and snaps the player's dynamically tinted Nano Banana clay Tò He
 *    right into their hand — zero bundle weight until toggled ON!
 *  - Always supports direct 1-finger drag + Scale & Tilt sliders + 1080×1350 PNG export & Web Share.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crosshair,
  Download,
  Hand,
  Loader2,
  RefreshCw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { AccessibleCanvas } from '@/components/AccessibleCanvas';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { shareOrDownloadPostcard } from '@/atelier/engine/postcardExporter';
import {
  ensureFigurineSpritesReady,
  renderIllustratedFigurine,
} from '@/game/engine/claySpriteRenderer';
import { renderToHe3DSnapshot } from '@/game/engine/tohe3d/ToHe3DScene';
import {
  computeCoverDrawRect,
  mapVideoLandmarkToViewfinder,
} from '@/game/engine/foldMath';
import { fireHeritageConfetti } from '@/game/engine/confettiBurst';
import { playGameSfx } from '@/game/audio/soundEngine';
import { GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import type { GlossLang } from '@/game/store/game-ui-store';
import { cn } from '@/lib/utils';

export interface PhotoBoothModalProps {
  open: boolean;
  dna: FigurineDNA;
  lang: GameLangId;
  /** 'off' (default) hides the gloss line so only the target-language greeting shows. */
  glossLang?: GlossLang;
  nativeLine: string;
  glossLine: string;
  onClose: () => void;
}

interface HandLandmarkerLike {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => { landmarks?: Array<Array<{ x: number; y: number; z: number }>> };
  close?: () => void;
}

const SNAP_W = 1080;
const SNAP_H = 1350;
const DEFAULT_POS = { x: 0.56, y: 0.56 };
const POS_X_MIN = 0.16;
const POS_X_MAX = 0.84;
const POS_Y_MIN = 0.18;
const POS_Y_MAX = 0.82;

export function PhotoBoothModal({
  open,
  dna,
  lang,
  glossLang = 'off',
  nativeLine,
  glossLine,
  onClose,
}: PhotoBoothModalProps) {
  const ui = getUiStrings(lang);
  const shownGloss = glossLang === 'off' ? '' : glossLine;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackBgRef = useRef<HTMLImageElement | null>(null);
  const landmarkerRef = useRef<HandLandmarkerLike | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraState, setCameraState] = useState<'starting' | 'live' | 'fallback'>('starting');
  const [arEnabled, setArEnabled] = useState(false);
  const [arStatus, setArStatus] = useState<'idle' | 'loading' | 'tracking' | 'searching' | 'error'>('idle');
  const [scale, setScale] = useState(0.95);
  const [tiltDeg, setTiltDeg] = useState(-6);
  const [posX, setPosX] = useState(DEFAULT_POS.x);
  const [posY, setPosY] = useState(DEFAULT_POS.y);
  const [snapshotUrl, setSnapshotUrl] = useState<string>('');
  const [snapshotBlob, setSnapshotBlob] = useState<Blob | null>(null);
  const [shareStatus, setShareStatus] = useState<'idle' | 'shared' | 'downloaded'>('idle');
  const captureGenRef = useRef<number>(0);

  // Normalized (0..1) Tò He anchor in viewfinder (mutable ref for 60fps drag & AR smoothing)
  const posRef = useRef({ x: DEFAULT_POS.x, y: DEFAULT_POS.y });
  const dragRef = useRef({ active: false, id: -1, dx: 0, dy: 0 });
  const scaleRef = useRef(scale);
  const tiltRef = useRef(tiltDeg);
  const arEnabledRef = useRef(arEnabled);

  const updatePosition = useCallback((nextX: number, nextY: number) => {
    const clampedX = Math.round(Math.max(POS_X_MIN, Math.min(POS_X_MAX, nextX)) * 100) / 100;
    const clampedY = Math.round(Math.max(POS_Y_MIN, Math.min(POS_Y_MAX, nextY)) * 100) / 100;
    posRef.current.x = clampedX;
    posRef.current.y = clampedY;
    setPosX(clampedX);
    setPosY(clampedY);
  }, []);

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    tiltRef.current = tiltDeg;
  }, [tiltDeg]);

  useEffect(() => {
    arEnabledRef.current = arEnabled;
  }, [arEnabled]);

  // Preload fallback village backdrop + clay figurine & accessory sprites
  useEffect(() => {
    if (!open) return;
    void ensureFigurineSpritesReady(dna, 1200);
    if (typeof Image !== 'undefined' && !fallbackBgRef.current) {
      const img = new Image();
      img.src = '/game-art/landing-village.webp';
      fallbackBgRef.current = img;
    }
  }, [open, dna]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
  }, []);

  // Open / switch live camera stream cleanly
  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setCameraState('starting');
        setSnapshotUrl('');
        setSnapshotBlob(null);
        setShareStatus('idle');
      }
    });

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      queueMicrotask(() => {
        if (!cancelled) setCameraState('fallback');
      });
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode, width: { ideal: 1080 }, height: { ideal: 1350 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        streamRef.current = stream;
        const vid = videoRef.current;
        if (vid) {
          vid.srcObject = stream;
          void vid.play().catch(() => {});
        }
        setCameraState('live');
      })
      .catch(() => {
        if (!cancelled) setCameraState('fallback');
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, facingMode, stopCamera]);

  // Lazy-load Google MediaPipe HandLandmarker ONLY when user activates AR Hand Tracking
  useEffect(() => {
    if (!open || !arEnabled || cameraState !== 'live') {
      if (!arEnabled) {
        queueMicrotask(() => setArStatus('idle'));
      }
      return;
    }
    let cancelled = false;
    if (landmarkerRef.current) {
      queueMicrotask(() => setArStatus('searching'));
      return;
    }

    queueMicrotask(() => setArStatus('loading'));
    void (async () => {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm',
        );
        const detector = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });
        if (cancelled) {
          detector.close?.();
          return;
        }
        landmarkerRef.current = detector as unknown as HandLandmarkerLike;
        setArStatus('searching');
      } catch {
        if (!cancelled) setArStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, arEnabled, cameraState]);

  // Clean up MediaPipe WASM detector on unmount
  useEffect(() => {
    return () => {
      try {
        landmarkerRef.current?.close?.();
      } catch {}
      landmarkerRef.current = null;
    };
  }, []);

  const snap3dRef = useRef<{ key: string; canvas: HTMLCanvasElement | null }>({ key: '', canvas: null });

  // Render composite helper (shared between live preview & high-res 1080×1350 snapshot!)
  const drawCompositeFrame = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, timeSec: number) => {
      ctx.save();
      ctx.clearRect(0, 0, w, h);

      // 1. Live mirrored camera video OR illustrated folk-village stall fallback
      const vid = videoRef.current;
      const hasVideo =
        cameraState === 'live' && vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0;

      if (hasVideo && vid) {
        const { dx, dy, dw, dh } = computeCoverDrawRect(vid.videoWidth, vid.videoHeight, w, h);
        ctx.save();
        if (facingMode === 'user') {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(vid, dx, dy, dw, dh);
        ctx.restore();
      } else {
        const bg = fallbackBgRef.current;
        if (bg && bg.complete && bg.naturalWidth > 0) {
          const { dx, dy, dw, dh } = computeCoverDrawRect(bg.naturalWidth, bg.naturalHeight, w, h);
          ctx.drawImage(bg, dx, dy, dw, dh);
        } else {
          ctx.fillStyle = '#F3E6CC';
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Soft warm daylight vignette around frame edges
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.3, w * 0.5, h * 0.5, w * 0.8);
      vig.addColorStop(0, 'rgba(255, 248, 232, 0)');
      vig.addColorStop(1, 'rgba(96, 62, 28, 0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // 2. Sculpted 3D Tò He + Attached 3D Prop positioned at hand/drag anchor
      const figBox = Math.min(w, h) * 0.66 * scaleRef.current;
      const cx = posRef.current.x * w;
      const cy = posRef.current.y * h;
      const dnaKey = `${dna.baseId}|${dna.p1}|${dna.p2}|${dna.mix}|${dna.faceId}|${dna.accId}|${dna.squash}|${dna.grooves.length}`;
      if (snap3dRef.current.key !== dnaKey) {
        snap3dRef.current = {
          key: dnaKey,
          canvas: renderToHe3DSnapshot(dna, { size: 512, transparentBg: true, yaw: 0.16 }),
        };
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((tiltRef.current * Math.PI) / 180);
      if (snap3dRef.current.canvas) {
        ctx.drawImage(snap3dRef.current.canvas, -figBox * 0.5, -figBox * 0.56, figBox, figBox);
      } else {
        renderIllustratedFigurine(
          ctx,
          dna,
          { x: -figBox * 0.5, y: -figBox * 0.58, w: figBox, h: figBox },
          { timeSec, whistlePulse: 0 },
        );
      }
      ctx.restore();

      // 3. Red "TÒ HE · CRAFT" folk chop seal in top-right corner
      const sealSize = Math.round(w * 0.13);
      const sx = w - sealSize * 0.78;
      const sy = sealSize * 0.85;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.08);
      ctx.fillStyle = 'rgba(201, 59, 43, 0.94)';
      ctx.strokeStyle = '#8F2217';
      ctx.lineWidth = Math.max(2, w * 0.003);
      ctx.beginPath();
      ctx.roundRect(-sealSize * 0.5, -sealSize * 0.5, sealSize, sealSize, sealSize * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF5EE';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(sealSize * 0.21)}px "Fraunces", Georgia, serif`;
      ctx.fillText('TÒ HE', 0, -sealSize * 0.13);
      ctx.font = `700 ${Math.round(sealSize * 0.17)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FFE7C2';
      ctx.fillText('CRAFT', 0, sealSize * 0.16);
      ctx.restore();

      // 4. Warm Dó paper greeting strip along bottom edge (gloss line only when enabled)
      const pad = Math.round(w * 0.045);
      const barH = Math.round(h * (shownGloss ? 0.105 : 0.078));
      const barY = h - barH - pad;
      ctx.fillStyle = 'rgba(255, 253, 248, 0.95)';
      ctx.strokeStyle = '#DFD2B8';
      ctx.lineWidth = Math.max(2, w * 0.0035);
      ctx.beginPath();
      ctx.roundRect(pad, barY, w - pad * 2, barH, Math.round(w * 0.03));
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1C140D';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(w * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(
        `“${nativeLine}”`,
        pad + Math.round(w * 0.035),
        barY + barH * (shownGloss ? 0.38 : 0.5),
        w - pad * 2 - Math.round(w * 0.07),
      );
      if (shownGloss) {
        ctx.fillStyle = '#5B4A3A';
        ctx.font = `600 ${Math.round(w * 0.024)}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.fillText(shownGloss, pad + Math.round(w * 0.035), barY + barH * 0.72, w - pad * 2 - Math.round(w * 0.07));
      }

      ctx.restore();
    },
    [cameraState, dna, facingMode, shownGloss, nativeLine],
  );

  // Live 30-60fps viewfinder render loop + optional MediaPipe HandLandmarker tracking
  useEffect(() => {
    if (!open || snapshotUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let lastDetectTs = 0;

    const tick = (nowTs: number) => {
      if (disposed) return;

      // Optional MediaPipe 21-landmark hand tracking (throttled ~15Hz for smooth mobile FPS)
      const vid = videoRef.current;
      if (
        arEnabledRef.current &&
        landmarkerRef.current &&
        vid &&
        vid.readyState >= 2 &&
        nowTs - lastDetectTs > 65
      ) {
        lastDetectTs = nowTs;
        try {
          const res = landmarkerRef.current.detectForVideo(vid, nowTs);
          const hand = res?.landmarks?.[0];
          if (hand && hand.length > 9) {
            const vRect = canvas.getBoundingClientRect();
            // Map source-video landmark through the EXACT cover-crop transform used to draw the video!
            const mapped = mapVideoLandmarkToViewfinder(
              hand[9].x,
              hand[9].y,
              vid.videoWidth || 1280,
              vid.videoHeight || 720,
              Math.max(1, vRect.width),
              Math.max(1, vRect.height),
              facingMode === 'user',
            );
            const rawX = mapped.x;
            const rawY = Math.max(0.24, Math.min(0.8, mapped.y - 0.1));
            // Smooth exponential moving average so clay never jitters
            posRef.current.x += (rawX - posRef.current.x) * 0.34;
            posRef.current.y += (rawY - posRef.current.y) * 0.34;
            setArStatus('tracking');
          } else {
            setArStatus((prev) => (prev === 'tracking' ? 'searching' : prev));
          }
        } catch {
          // Skip transient frame decode errors
        }
      }

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(240, Math.floor(rect.width));
      const ch = Math.max(300, Math.floor(rect.height));
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawCompositeFrame(ctx, cw, ch, nowTs / 1000);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [open, snapshotUrl, facingMode, drawCompositeFrame]);

  // Manage native <dialog>.showModal() for built-in focus trap, inert background & focus restore!
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      const opener = document.activeElement as HTMLElement | null;
      if (!dlg.open) {
        try {
          dlg.showModal();
        } catch {
          // Fallback if browser disallows showModal in synthetic test environments
        }
      }
      return () => {
        if (dlg.open) dlg.close();
        opener?.focus?.();
      };
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  if (!open) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width);
    const ny = (e.clientY - r.top) / Math.max(1, r.height);
    dragRef.current = {
      active: true,
      id: e.pointerId,
      dx: posRef.current.x - nx,
      dy: posRef.current.y - ny,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d.active || d.id !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width);
    const ny = (e.clientY - r.top) / Math.max(1, r.height);
    posRef.current.x = Math.max(POS_X_MIN, Math.min(POS_X_MAX, nx + d.dx));
    posRef.current.y = Math.max(POS_Y_MIN, Math.min(POS_Y_MAX, ny + d.dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.id === e.pointerId) {
      dragRef.current.active = false;
      e.currentTarget.releasePointerCapture?.(e.pointerId);
      setPosX(Math.round(posRef.current.x * 100) / 100);
      setPosY(Math.round(posRef.current.y * 100) / 100);
    }
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const step = e.shiftKey ? 0.08 : 0.04;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updatePosition(posRef.current.x - step, posRef.current.y);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      updatePosition(posRef.current.x + step, posRef.current.y);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updatePosition(posRef.current.x, posRef.current.y - step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updatePosition(posRef.current.x, posRef.current.y + step);
    } else if (e.key === 'Home' || e.key === '0') {
      e.preventDefault();
      updatePosition(DEFAULT_POS.x, DEFAULT_POS.y);
    }
  };

  const mascotName = GAME_LANG_PROFILES[lang].bases[dna.baseId].native;
  const backdropLabel =
    cameraState === 'live'
      ? ui.arLiveCam
      : cameraState === 'starting'
        ? ui.arStartingCam
        : ui.arVillageBackdrop;
  const viewfinderAriaLabel = `${ui.arTitle} — ${mascotName} (${backdropLabel}, ${Math.round(posX * 100)}%, ${Math.round(posY * 100)}%)`;

  const handleCapture = async () => {
    playGameSfx('sfx-whistle-tote', 0.72);
    const gen = captureGenRef.current + 1;
    captureGenRef.current = gen;
    const off = document.createElement('canvas');
    off.width = SNAP_W;
    off.height = SNAP_H;
    const octx = off.getContext('2d');
    if (!octx) return;
    drawCompositeFrame(octx, SNAP_W, SNAP_H, 0.25);
    const url = off.toDataURL('image/png');
    setSnapshotBlob(null);
    setSnapshotUrl(url);
    fireHeritageConfetti('normal');

    off.toBlob((blob) => {
      if (captureGenRef.current === gen) {
        setSnapshotBlob(blob);
      }
    }, 'image/png');
  };

  const handleSaveSnapshot = async () => {
    if (!snapshotUrl) return;
    playGameSfx('sfx-bamboo-tap', 0.6);
    const res = await shareOrDownloadPostcard(
      snapshotBlob,
      snapshotUrl,
      `to-he-ar-photo-${dna.baseId}-${dna.lang}.png`,
      lang,
    );
    if (res === 'shared' || res === 'downloaded') setShareStatus(res);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="photobooth-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[94dvh] w-[calc(100%-1.5rem)] max-w-md overflow-visible bg-transparent p-0 text-[#1C140D]"
    >
      <div className="paper-dialog flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-[22px]">
        {/* Header */}
        <header className="paper-dialog-header flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FBE0DB] text-[#C93B2B] ring-1 ring-[#EFA79C]">
              <Camera className="size-4" aria-hidden="true" />
            </span>
            <h2 id="photobooth-title" className="truncate font-serif text-lg font-bold text-[#1C140D]">
              {ui.arTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.arCloseAria}
            className="paper-icon-btn size-10"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        {/* Offscreen live video element (avoid display:none so iOS Safari & Android Chrome decode hardware frames!) */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="pointer-events-none fixed -left-[9999px] top-0 size-px opacity-0"
        />

        {/* Viewfinder / Captured Preview */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[330px] overflow-hidden rounded-2xl border border-[#DFD2B8] bg-[#F3E6CC] shadow-[0_3px_0_#CBB896,0_16px_30px_-18px_rgba(60,36,14,0.5)]">
            {snapshotUrl ? (
              <img
                src={snapshotUrl}
                alt={ui.arTitle}
                className="h-full w-full object-contain"
              />
            ) : (
              <>
                <AccessibleCanvas
                  ref={canvasRef}
                  ariaLabel={viewfinderAriaLabel}
                  ariaDescribedBy="photobooth-drag-tip"
                  focusable
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onKeyDown={handleCanvasKeyDown}
                  data-testid="photobooth-canvas"
                  className="clay-canvas-surface block h-full w-full cursor-move"
                >
                  {viewfinderAriaLabel}
                </AccessibleCanvas>

                {/* Top-Left Live Status Pill */}
                <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#DFD2B8] bg-[#FFFDF8]/95 px-2.5 py-1 text-[10.5px] font-bold text-[#1C140D] shadow-[0_1px_0_#CBB896]">
                    {cameraState === 'starting' ? (
                      <>
                        <Loader2 className="size-3 animate-spin text-[#C93B2B]" aria-hidden="true" />
                        <span>{ui.arStartingCam}</span>
                      </>
                    ) : cameraState === 'live' ? (
                      <>
                        <span className="size-2 rounded-full bg-[#16A34A]" />
                        <span>{ui.arLiveCam}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-3 text-[#916033]" aria-hidden="true" />
                        <span>{ui.arVillageBackdrop}</span>
                      </>
                    )}
                  </span>

                  {arEnabled && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10.5px] font-bold shadow-[0_1px_0_#CBB896]',
                        arStatus === 'tracking'
                          ? 'border-[#9BD3AE] bg-[#DCF2E3] text-[#14532D]'
                          : 'border-[#DFD2B8] bg-[#FFFDF8]/95 text-[#5B3A12]',
                      )}
                    >
                      <Hand className="size-3" aria-hidden="true" />
                      <span>
                        {arStatus === 'loading'
                          ? ui.arLoadingMediaPipe
                          : arStatus === 'tracking'
                            ? ui.arHandTracked
                            : arStatus === 'error'
                              ? ui.arManualDrag
                              : ui.arShowHand}
                      </span>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {!snapshotUrl ? (
            <div className="mt-3 space-y-2.5">
              {/* Sliders: Size, Tilt, Horizontal & Vertical Position */}
              <div className="paper-inset grid grid-cols-2 gap-x-3 gap-y-2 rounded-2xl px-3 py-2.5 text-xs font-bold text-[#3F3024]">
                <label className="flex flex-col gap-1">
                  <span>{ui.arSizeLabel}</span>
                  <input
                    type="range"
                    min={0.55}
                    max={1.4}
                    step={0.05}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="h-2 accent-[#C93B2B]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span>{ui.arTiltLabel}</span>
                  <input
                    type="range"
                    min={-30}
                    max={30}
                    step={2}
                    value={tiltDeg}
                    onChange={(e) => setTiltDeg(Number(e.target.value))}
                    className="h-2 accent-[#C93B2B]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span>{ui.arHorizontalLabel}</span>
                  <input
                    type="range"
                    min={POS_X_MIN}
                    max={POS_X_MAX}
                    step={0.02}
                    value={posX}
                    data-testid="photobooth-pos-x"
                    onChange={(e) => updatePosition(Number(e.target.value), posRef.current.y)}
                    className="h-2 accent-[#C93B2B]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span>{ui.arVerticalLabel}</span>
                  <input
                    type="range"
                    min={POS_Y_MIN}
                    max={POS_Y_MAX}
                    step={0.02}
                    value={posY}
                    data-testid="photobooth-pos-y"
                    onChange={(e) => updatePosition(posRef.current.x, Number(e.target.value))}
                    className="h-2 accent-[#C93B2B]"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="photobooth-reset-pos"
                  onClick={() => {
                    playGameSfx('sfx-bamboo-tap', 0.45);
                    updatePosition(DEFAULT_POS.x, DEFAULT_POS.y);
                  }}
                  className="teak-btn inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                >
                  <Crosshair className="size-4" aria-hidden="true" />
                  <span>{ui.arResetPosBtn}</span>
                </button>
                {cameraState === 'live' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
                      aria-label={ui.arFlipCamAria}
                      className="teak-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold"
                    >
                      <RefreshCw className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setArEnabled((v) => !v)}
                      aria-pressed={arEnabled}
                      className={cn(
                        'bamboo-chip min-h-11 rounded-xl px-3 text-xs',
                        arEnabled ? 'text-[#14532D]' : 'text-[#1C140D]',
                      )}
                    >
                      <Hand className="size-4" aria-hidden="true" />
                      <span>{ui.arHandToggleBtn}</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => void handleCapture()}
                  className="lacquer-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold"
                >
                  <Camera className="size-4.5" aria-hidden="true" />
                  <span>{ui.arSnapBtn}</span>
                </button>
              </div>
              <p id="photobooth-drag-tip" className="text-center text-[11px] text-[#5B4A3A]">
                {ui.arDragTip}
              </p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  captureGenRef.current += 1;
                  setSnapshotUrl('');
                  setSnapshotBlob(null);
                  setShareStatus('idle');
                }}
                className="teak-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>{ui.arRetakeBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveSnapshot()}
                className="lacquer-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
              >
                {shareStatus !== 'idle' ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
                  <Share2 className="size-4" aria-hidden="true" />
                ) : (
                  <Download className="size-4" aria-hidden="true" />
                )}
                <span>{ui.arSaveShareBtn}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
