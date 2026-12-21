/**
 * Hybrid Studio Clay Sprite + Tactile 2.5D Renderer (`src/game/engine/claySpriteRenderer.ts`).
 *
 * Layers:
 *  1. Illustrated workbench (`stall-workbench.webp`) relit per festival time of day
 *     (`morning` sun motes · `golden` apricot wash + blossom petals · `lantern` dusk pools + embers).
 *  2. Phase 1 tactile rice-dough bench: a fully procedural 16-node soft-body dough ball with
 *     satin shading, swirling dual-pigment marbling, fingertip dimples, flour ring, bamboo comb
 *     and a clickable glossy "tò te" whistle — no paper cutout, so zero white halo.
 *  3. Phase 2 sculpt overlay: the tinted clay mass morphs as the player pulls / traces the
 *     two `MASCOT_SCULPT_GUIDES` strokes (glowing arrows, beacons, elastic dough bridge).
 *  4. Phase 3+ figurine: luminance-preserving tinted clay sprite, comb grooves clipped to the
 *     clay alpha (`source-atop` scratch buffer), pixel-calibrated accessories from
 *     `MASCOT_ACCESSORY_ANCHORS` (behind / front layers, contact shadows, lantern glow) and a
 *     magnetic snap socket + translucent drag preview.
 */
import type { ClaySimState } from '@/atelier/engine/clayPhysics';
import {
  getDnaModelCacheKey,
  mulberry32,
  type AccessoryId,
  type FaceId,
  type FigurineDNA,
  type FolkBaseId,
} from '@/atelier/engine/figurineDna';
import {
  renderFigurine as renderFallbackVectorFigurine,
  renderKneadBench,
  renderParticles,
  renderPointerTrail,
  type CanvasRect,
} from '@/atelier/engine/figurineRenderer';
import {
  getPigmentMeta,
  interpolateHex,
  mixPigments,
  type PigmentBlendResult,
} from '@/atelier/engine/pigmentRecipes';
import {
  ACCESSORY_SPRITE_BOUNDS,
  GROOVE_BOX,
  MASCOT_SCULPT_GUIDES,
  MASCOT_SILHOUETTES,
  accessoryLocalToBox,
  computeAccessorySocketCanvasPos,
  computeFigureBounds,
  computeFigurinePlacement,
  getAccessoryAnchor,
  getSquashScale,
  placeFigureBounds,
  resamplePolyline,
  type AccessoryAnchorSpec,
  type AnchoredAccessoryId,
  type BoxBounds,
  type FigurinePlacement,
  type MascotSculptStroke,
} from './accessoryAnchors';
import type { FestivalTimeOfDay } from './craftLoopEngine';

export type { FestivalTimeOfDay };
export type { AnchoredAccessoryId };

export type ClaySpriteKey =
  | FolkBaseId
  | 'raw-dough'
  | 'workbench'
  | 'acc-nonla'
  | 'acc-hanbok'
  | 'acc-sensu'
  | 'acc-beret'
  | 'acc-lantern'
  | 'acc-ushanka';

const SPRITE_PATHS: Record<ClaySpriteKey, string> = {
  carp: '/game-art/clay-carp.webp',
  lotus: '/game-art/clay-lotus.webp',
  dragon: '/game-art/clay-dragon.webp',
  cat: '/game-art/clay-cat.webp',
  dragonfly: '/game-art/clay-dragonfly.webp',
  rabbit: '/game-art/clay-rabbit.webp',
  phoenix: '/game-art/clay-phoenix.webp',
  buffalo: '/game-art/clay-buffalo.webp',
  teu: '/game-art/clay-teu.webp',
  monkey: '/game-art/clay-monkey.webp',
  'raw-dough': '/game-art/clay-raw-dough.webp',
  workbench: '/game-art/stall-workbench.webp',
  'acc-nonla': '/game-art/acc-nonla.webp',
  'acc-hanbok': '/game-art/acc-hanbok.webp',
  'acc-sensu': '/game-art/acc-sensu.webp',
  'acc-beret': '/game-art/acc-beret.webp',
  'acc-lantern': '/game-art/acc-lantern.webp',
  'acc-ushanka': '/game-art/acc-ushanka.webp',
};

/** Sprites the live game actually draws (raw dough is procedural now). */
const PRELOAD_KEYS: readonly ClaySpriteKey[] = (Object.keys(SPRITE_PATHS) as ClaySpriteKey[]).filter(
  (k) => k !== 'raw-dough',
);

const imageCache = new Map<string, HTMLImageElement>();
const pendingSpriteLoadCallbacks = new WeakMap<HTMLImageElement, Set<() => void>>();
const errorTrackedSpriteImages = new WeakSet<HTMLImageElement>();
const tintedSpriteCache = new Map<string, HTMLCanvasElement>();
const carvedFigureCache = new Map<string, HTMLCanvasElement>();
const ushankaFrontCache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const MAX_TINT_CACHE = 40;
const MAX_CARVED_CACHE = 24;

/** Derive unique mascot and accessory sprite keys needed for one or more figurines (excluding workbench & raw-dough). */
export function collectFigurineSpriteKeys(
  dnas: FigurineDNA | ReadonlyArray<FigurineDNA>,
): ClaySpriteKey[] {
  const list = Array.isArray(dnas) ? dnas : [dnas];
  const keys = new Set<ClaySpriteKey>();
  for (const dna of list) {
    if (dna.baseId in SPRITE_PATHS) {
      keys.add(dna.baseId);
    }
    if (dna.accId !== 'none') {
      const accKey = `acc-${dna.accId}` as ClaySpriteKey;
      if (accKey in SPRITE_PATHS) {
        keys.add(accKey);
      }
    }
  }
  return Array.from(keys);
}

/** Track one error listener per image and deduplicate load callbacks by reference. */
function trackSpriteImage(img: HTMLImageElement, src: string, onLoaded?: () => void): void {
  if (!errorTrackedSpriteImages.has(img)) {
    errorTrackedSpriteImages.add(img);
    img.addEventListener(
      'error',
      () => {
        pendingSpriteLoadCallbacks.delete(img);
        if (imageCache.get(src) === img) {
          imageCache.delete(src);
        }
      },
      { once: true },
    );
  }
  if (!onLoaded) return;
  let subscribers = pendingSpriteLoadCallbacks.get(img);
  if (!subscribers) {
    subscribers = new Set<() => void>();
    pendingSpriteLoadCallbacks.set(img, subscribers);
  }
  if (subscribers.has(onLoaded)) return;
  subscribers.add(onLoaded);
  img.addEventListener(
    'load',
    () => {
      if (pendingSpriteLoadCallbacks.get(img) !== subscribers) return;
      subscribers.delete(onLoaded);
      onLoaded();
    },
    { once: true },
  );
}

/** Preload only the requested sprite keys, notifying each in-flight callback once. */
export function preloadSpriteKeys(
  keys: ReadonlyArray<ClaySpriteKey>,
  onAnyLoaded?: () => void,
): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const uniqueKeys = new Set(keys);
  for (const key of uniqueKeys) {
    const src = SPRITE_PATHS[key];
    if (!src) continue;
    const existing = imageCache.get(src);
    if (existing) {
      const failed = existing.complete && existing.naturalWidth === 0;
      if (!failed) {
        if (!existing.complete) {
          trackSpriteImage(existing, src, onAnyLoaded);
        }
        continue;
      }
      pendingSpriteLoadCallbacks.delete(existing);
      imageCache.delete(src);
    }
    const img = new Image();
    img.decoding = 'async';
    trackSpriteImage(img, src, onAnyLoaded);
    imageCache.set(src, img);
    img.src = src;
  }
}

/** Preload all WebP game sprites so canvas swaps happen in 0ms. */
export function preloadGameSprites(onAnyLoaded?: () => void): void {
  preloadSpriteKeys(PRELOAD_KEYS, onAnyLoaded);
}

/** Await a set of sprites with bounded timeout (postcard / photo export). */
export async function ensureGameSpritesReady(
  keys: ReadonlyArray<keyof typeof SPRITE_PATHS>,
  timeoutMs = 1200,
): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const pending = keys.map(
    (k) =>
      new Promise<void>((resolve) => {
        const src = SPRITE_PATHS[k];
        let img = imageCache.get(src);
        if (img && img.complete && img.naturalWidth > 0) {
          resolve();
          return;
        }
        if (!img) {
          img = new Image();
          img.decoding = 'async';
          imageCache.set(src, img);
        }
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        if (!img.src) img.src = src;
      }),
  );
  await Promise.race([
    Promise.all(pending),
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

/** Await both the sculpted figurine clay body and its cultural clay accessory sprite. */
export async function ensureFigurineSpritesReady(
  dna: FigurineDNA,
  timeoutMs = 1200,
  includeWorkbench = true,
): Promise<void> {
  const keys = collectFigurineSpriteKeys(dna);
  if (includeWorkbench) {
    keys.push('workbench');
  }
  await ensureGameSpritesReady(keys, timeoutMs);
}

function getReadyImage(key: keyof typeof SPRITE_PATHS): HTMLImageElement | null {
  const src = SPRITE_PATHS[key];
  let img = imageCache.get(src);
  if (!img && typeof window !== 'undefined' && typeof Image !== 'undefined') {
    img = new Image();
    img.decoding = 'async';
    img.src = src;
    imageCache.set(src, img);
  }
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

// ----------------------------------------------------------------------------- small helpers

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

/** Device-pixel scale of the current transform (shadow offsets/blur ignore the CTM). */
function getDeviceScale(ctx: CanvasRenderingContext2D): number {
  if (typeof ctx.getTransform !== 'function') return 1;
  const t = ctx.getTransform();
  return Math.hypot(t.a, t.b) || 1;
}

function createScratchCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function setCachedLru<V>(cache: Map<string, V>, key: string, value: V, max: number): void {
  if (cache.size >= max) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

interface TimeOfDayLight {
  /** Warm rim / backglow colour (rgb triple). */
  rim: [number, number, number];
  rimAlpha: number;
  /** Specular tint for satin highlights. */
  spec: string;
}

const TIME_LIGHT: Record<FestivalTimeOfDay, TimeOfDayLight> = {
  morning: { rim: [255, 250, 232], rimAlpha: 0.22, spec: 'rgba(255, 255, 255, 0.62)' },
  golden: { rim: [255, 196, 120], rimAlpha: 0.3, spec: 'rgba(255, 244, 214, 0.6)' },
  lantern: { rim: [255, 170, 84], rimAlpha: 0.38, spec: 'rgba(255, 226, 170, 0.56)' },
};

function rgba(c: [number, number, number], a: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${clamp01(a).toFixed(3)})`;
}

// ----------------------------------------------------------------------------- workbench

/**
 * Draw the illustrated wooden table + braided bamboo tray (`stall-workbench.webp`), aspect-filled,
 * relit for the festival time of day while the bamboo centre always stays well lit.
 */
export function renderIllustratedWorkbench(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  timeOfDay: FestivalTimeOfDay = 'morning',
): void {
  ctx.save();
  const bg = getReadyImage('workbench');
  let trayCx = width * 0.5;
  let trayCy = height * 0.5;
  let trayR = Math.min(width, height) * 0.45;
  if (bg) {
    const imgRatio = bg.naturalWidth / bg.naturalHeight;
    const boxRatio = width / Math.max(1, height);
    let drawW = width;
    let drawH = height;
    let dx = 0;
    let dy = 0;
    if (boxRatio > imgRatio) {
      drawW = width;
      drawH = width / imgRatio;
      dy = (height - drawH) * 0.5;
    } else {
      drawH = height;
      drawW = height * imgRatio;
      dx = (width - drawW) * 0.5;
    }
    ctx.drawImage(bg, dx, dy, drawW, drawH);
    // Tray is centred in the artwork with radius ≈ 45% of its height
    trayCx = dx + drawW * 0.5;
    trayCy = dy + drawH * 0.5;
    trayR = drawH * 0.45;
  } else {
    // Warm honey-teak fallback while WebP streams in (<100ms)
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 20, width * 0.5, height * 0.5, Math.max(width, height) * 0.7);
    grad.addColorStop(0, '#F3DFB4');
    grad.addColorStop(0.58, '#DFBE86');
    grad.addColorStop(1, '#8D5A2B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  const maxSide = Math.max(width, height);
  const animate = timeSec > 0;

  if (timeOfDay === 'morning') {
    // Warm light lift over the woven tray
    ctx.globalCompositeOperation = 'screen';
    const lift = ctx.createRadialGradient(trayCx - trayR * 0.2, trayCy - trayR * 0.25, trayR * 0.05, trayCx, trayCy, trayR * 1.15);
    lift.addColorStop(0, 'rgba(255, 251, 236, 0.32)');
    lift.addColorStop(0.7, 'rgba(255, 248, 226, 0.1)');
    lift.addColorStop(1, 'rgba(255, 248, 226, 0)');
    ctx.fillStyle = lift;
    ctx.fillRect(0, 0, width, height);

    // Diagonal sunbeam from the upper-left
    const beam = ctx.createLinearGradient(0, 0, width * 0.7, height);
    beam.addColorStop(0, 'rgba(255, 246, 214, 0)');
    beam.addColorStop(0.42, 'rgba(255, 246, 214, 0.16)');
    beam.addColorStop(0.58, 'rgba(255, 246, 214, 0.16)');
    beam.addColorStop(1, 'rgba(255, 246, 214, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(width * 0.05, 0);
    ctx.lineTo(width * 0.42, 0);
    ctx.lineTo(width * 0.86, height);
    ctx.lineTo(width * 0.38, height);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // Sunlit rice-flour motes drifting through the beam
    if (animate) {
      for (let i = 0; i < 16; i += 1) {
        const px = ((i * 197 + 41) % 86 + 7) * 0.01 * width;
        const py = ((i * 131 + 29) % 82 + 9) * 0.01 * height;
        const mx = Math.sin(timeSec * 0.7 + i * 1.4) * 5;
        const my = Math.cos(timeSec * 0.55 + i * 1.2) * 3.2 - ((timeSec * 3 + i * 7) % 14);
        const alpha = 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(timeSec * 1.6 + i * 2.1));
        ctx.fillStyle = `rgba(255, 250, 230, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px + mx, py + my, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (timeOfDay === 'golden') {
    // Rich amber-apricot wash
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgb(255, 226, 188)';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'screen';
    const sun = ctx.createRadialGradient(width * 0.04, height * 0.9, maxSide * 0.04, width * 0.1, height * 0.8, maxSide * 0.95);
    sun.addColorStop(0, 'rgba(255, 176, 96, 0.42)');
    sun.addColorStop(0.5, 'rgba(255, 170, 90, 0.16)');
    sun.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, height);
    const trayLift = ctx.createRadialGradient(trayCx, trayCy, trayR * 0.1, trayCx, trayCy, trayR * 1.05);
    trayLift.addColorStop(0, 'rgba(255, 236, 200, 0.24)');
    trayLift.addColorStop(1, 'rgba(255, 236, 200, 0)');
    ctx.fillStyle = trayLift;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    const vig = ctx.createRadialGradient(trayCx, trayCy, trayR * 0.95, trayCx, trayCy, maxSide * 0.8);
    vig.addColorStop(0, 'rgba(110, 50, 14, 0)');
    vig.addColorStop(1, 'rgba(110, 50, 14, 0.24)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Drifting blossom petals
    const petalCols = ['#F9A8D4', '#FDA4AF', '#FBCFE8', '#FECDD3'];
    for (let i = 0; i < 10; i += 1) {
      const t = animate ? timeSec : 0;
      const speed = 1 + (i % 3) * 0.35;
      const px = ((((i * 0.137 + t * 0.016 * speed) % 1.2) + 1.2) % 1.2 - 0.1) * width;
      const py = ((((i * 0.291 + t * 0.027 * speed) % 1.2) + 1.2) % 1.2 - 0.1) * height;
      const pr = Math.max(3, Math.min(width, height) * 0.011) * (0.8 + (i % 3) * 0.2);
      ctx.save();
      ctx.translate(px + Math.sin(t * 1.3 + i) * 8, py);
      ctx.rotate(t * (0.6 + (i % 4) * 0.2) + i);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = petalCols[i % petalCols.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.25, pr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = Math.max(0.8, pr * 0.16);
      ctx.beginPath();
      ctx.moveTo(-pr * 0.9, 0);
      ctx.lineTo(pr * 0.7, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Lantern night: cool dusk multiply, deep rim vignette, warm lantern pools, lit tray centre
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgb(132, 104, 136)';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    const vig = ctx.createRadialGradient(trayCx, trayCy, trayR * 0.82, trayCx, trayCy, maxSide * 0.78);
    vig.addColorStop(0, 'rgba(18, 8, 22, 0)');
    vig.addColorStop(0.55, 'rgba(18, 8, 22, 0.42)');
    vig.addColorStop(1, 'rgba(14, 6, 18, 0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    const flicker = animate ? 0.92 + 0.05 * Math.sin(timeSec * 6.3) + 0.03 * Math.sin(timeSec * 13.7) : 1;
    ctx.globalCompositeOperation = 'screen';
    for (const [lx, ly] of [
      [0.08, 0.1],
      [0.93, 0.12],
    ] as const) {
      const pool = ctx.createRadialGradient(width * lx, height * ly, 4, width * lx, height * ly, maxSide * 0.38);
      pool.addColorStop(0, `rgba(255, 168, 72, ${(0.46 * flicker).toFixed(3)})`);
      pool.addColorStop(0.4, `rgba(255, 140, 60, ${(0.16 * flicker).toFixed(3)})`);
      pool.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, width, height);
    }
    const centre = ctx.createRadialGradient(trayCx, trayCy - trayR * 0.1, trayR * 0.08, trayCx, trayCy, trayR * 1.08);
    centre.addColorStop(0, `rgba(255, 222, 168, ${(0.5 * flicker).toFixed(3)})`);
    centre.addColorStop(0.65, `rgba(255, 200, 140, ${(0.2 * flicker).toFixed(3)})`);
    centre.addColorStop(1, 'rgba(255, 200, 140, 0)');
    ctx.fillStyle = centre;
    ctx.fillRect(0, 0, width, height);

    // Soft glowing golden embers rising
    if (animate) {
      for (let i = 0; i < 18; i += 1) {
        const seed = (i * 0.618) % 1;
        const life = (timeSec * (0.035 + seed * 0.03) + seed) % 1;
        const ex = ((i * 0.173 + 0.05) % 1) * width + Math.sin(timeSec * 0.9 + i * 1.7) * 14;
        const ey = height * (1.05 - life * 1.15);
        const a = Math.sin(life * Math.PI) * (0.55 + 0.35 * Math.sin(timeSec * 7 + i));
        const er = 1.2 + (i % 4) * 0.5;
        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, er * 4);
        g.addColorStop(0, `rgba(255, 214, 120, ${clamp01(a).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 160, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey, er * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// ----------------------------------------------------------------------------- tinted clay

function getTintKey(baseId: FolkBaseId, tintHex: string, isRawWhite: boolean): string {
  return `${baseId}:${isRawWhite ? 'raw' : tintHex}`;
}

/**
 * Cached, luminance-preserving pigment-tinted clay cutout from the cream-ivory figurine sprite.
 * The bamboo skewer & red whistle on the lower part of the sprite stay untouched.
 */
function getTintedClaySprite(
  baseId: FolkBaseId,
  tintHex: string,
  highlightHex: string,
  isRawWhite: boolean,
): HTMLCanvasElement | null {
  const srcImg = getReadyImage(baseId);
  if (!srcImg) return null;

  const key = getTintKey(baseId, tintHex, isRawWhite);
  const cached = tintedSpriteCache.get(key);
  if (cached) return cached;

  const size = 480;
  const off = createScratchCanvas(size, size);
  const octx = off?.getContext('2d');
  if (!off || !octx) return null;

  octx.drawImage(srcImg, 0, 0, size, size);

  if (!isRawWhite) {
    const tint = createScratchCanvas(size, size);
    const tctx = tint?.getContext('2d');
    if (tint && tctx) {
      tctx.drawImage(srcImg, 0, 0, size, size);
      // Multiply pigment onto sculpted cream clay → keeps every scale, shadow & dimple
      tctx.globalCompositeOperation = 'multiply';
      tctx.fillStyle = tintHex;
      tctx.fillRect(0, 0, size, size);

      // Subsurface highlight boost so dark dyes still look rich & handmade
      tctx.globalCompositeOperation = 'soft-light';
      tctx.fillStyle = highlightHex;
      tctx.globalAlpha = 0.32;
      tctx.fillRect(0, 0, size, size);

      // Restore crisp alpha cutout
      tctx.globalAlpha = 1;
      tctx.globalCompositeOperation = 'destination-in';
      tctx.drawImage(srcImg, 0, 0, size, size);

      // Keep the bamboo stick, twine & crimson whistle in their natural colours
      const stickY =
        baseId === 'dragonfly'
          ? size * 0.68
          : baseId === 'buffalo' || baseId === 'monkey'
            ? size * 0.62
            : baseId === 'teu'
              ? size * 0.69
              : size * 0.74;
      tctx.globalCompositeOperation = 'destination-in';
      const clayMask = getLowerClayMask(baseId, srcImg, size, stickY);
      if (clayMask) {
        tctx.drawImage(clayMask, 0, 0);
      } else {
        const maskGrad = tctx.createLinearGradient(0, stickY - 26, 0, stickY + 12);
        maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
        maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = maskGrad;
        tctx.fillRect(0, 0, size, size);
      }

      octx.save();
      octx.globalAlpha = 0.92;
      octx.drawImage(tint, 0, 0);
      octx.restore();
    }
  }

  setCachedLru(tintedSpriteCache, key, off, MAX_TINT_CACHE);
  return off;
}

const lowerClayMaskCache = new Map<string, HTMLCanvasElement | null>();

/**
 * Tint mask: fully opaque above the stick line, and below it only the low-chroma ivory clay
 * pixels (tail fins / wing tips hanging below the stick top) — the tan bamboo stick (chroma
 * ≳ 75) and red whistle stay untinted.
 */
function getLowerClayMask(
  baseId: FolkBaseId,
  srcImg: HTMLImageElement,
  size: number,
  stickY: number,
): HTMLCanvasElement | null {
  const key = `${baseId}:${size}`;
  if (lowerClayMaskCache.has(key)) return lowerClayMaskCache.get(key) ?? null;
  const mask = createScratchCanvas(size, size);
  const mctx = mask?.getContext('2d', { willReadFrequently: true });
  if (!mask || !mctx) return null;
  try {
    mctx.drawImage(srcImg, 0, 0, size, size);
    const img = mctx.getImageData(0, 0, size, size);
    const d = img.data;
    const fadeStart = stickY - 26;
    for (let y = 0; y < size; y += 1) {
      const below = clamp01((y - fadeStart) / 38);
      for (let x = 0; x < size; x += 1) {
        const i = (y * size + x) * 4;
        if (below <= 0) {
          d[i + 3] = 255;
        } else {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = r * 0.299 + g * 0.587 + b * 0.114;
          const clayLike = clamp01((72 - chroma) / 26) * clamp01((lum - 96) / 34);
          d[i + 3] = Math.round(255 * (1 - below + below * clayLike));
        }
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
      }
    }
    mctx.putImageData(img, 0, 0);
  } catch {
    lowerClayMaskCache.set(key, null);
    return null;
  }
  lowerClayMaskCache.set(key, mask);
  return mask;
}

function getFigureBlend(dna: FigurineDNA): { blend: PigmentBlendResult; isRawWhite: boolean } {
  const isRawWhite = dna.p1 === 'rice' && dna.p2 === 'rice';
  return { blend: mixPigments(dna.p1, dna.p2, Math.max(0.55, dna.mix / 100)), isRawWhite };
}

/** Visible clay colour of a tinted sprite, sampled once from its body pixels (for dough lumps / patches). */
const claySurfaceCache = new Map<string, string>();

function getClaySurfaceHex(
  tinted: HTMLCanvasElement | null,
  tintKey: string,
  blend: PigmentBlendResult,
  isRawWhite: boolean,
): string {
  const fallback = isRawWhite ? '#F2E9D8' : interpolateHex(blend.hex, '#F4E8D4', 0.32);
  if (!tinted) return fallback;
  const cached = claySurfaceCache.get(tintKey);
  if (cached) return cached;
  const probe = createScratchCanvas(24, 24);
  const pctx = probe?.getContext('2d', { willReadFrequently: true });
  if (!probe || !pctx) return fallback;
  pctx.drawImage(tinted, 0, 0, 24, 24);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  try {
    const data = pctx.getImageData(0, 4, 24, 11).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 220) continue;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n += 1;
    }
  } catch {
    return fallback;
  }
  if (n === 0) return fallback;
  const hex = `#${[r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  setCachedLru(claySurfaceCache, tintKey, hex, MAX_TINT_CACHE);
  return hex;
}

/**
 * Tinted clay + carved 3-tooth bamboo-comb grooves + hat contact shadow + lantern warm spill,
 * all painted with `source-atop` on a scratch buffer so nothing ever spills onto the bamboo mat.
 */
function getCarvedFigureCanvas(
  dna: FigurineDNA,
  tinted: HTMLCanvasElement,
  tintKey: string,
  frontSpec: AccessoryAnchorSpec | null,
  frontAccId: AnchoredAccessoryId | null,
  pxSize: number,
): HTMLCanvasElement {
  const sculptOps = dna.v === 2 ? dna.sculptOps : [];
  const grooves3d = dna.v === 2 ? dna.grooves3d : [];
  const needsGrooves = dna.grooves.length > 0 || grooves3d.length > 0;
  const needsSculpt = sculptOps.length > 0;
  const needsAccLight = !!frontSpec && (frontSpec.shadow > 0 || frontSpec.glow > 0);
  if (!needsGrooves && !needsSculpt && !needsAccLight) return tinted;

  const S = Math.max(192, Math.min(768, Math.ceil(pxSize / 32) * 32));
  const key = `${tintKey}|${S}|${getDnaModelCacheKey(dna)}|${frontAccId ?? '-'}`;
  const cached = carvedFigureCache.get(key);
  if (cached) return cached;

  const off = createScratchCanvas(S, S);
  const octx = off?.getContext('2d');
  if (!off || !octx) return tinted;

  octx.drawImage(tinted, 0, 0, S, S);
  octx.globalCompositeOperation = 'source-atop';

  if (needsSculpt) {
    // Project front-facing v2 sculptOps into tactile highlight/shadow contour accents on 2D fallback
    const bodyCx = (GROOVE_BOX.x + GROOVE_BOX.size * 0.5 + 0.5) * S;
    const bodyCy = (GROOVE_BOX.y + GROOVE_BOX.size * 0.5 + 0.5) * S;
    const bodyR = GROOVE_BOX.size * 0.5 * S;
    for (const [, azByte, elByte, radiusByte, strengthByte] of sculptOps) {
      if (strengthByte === 0) continue;
      const theta = ((azByte & 255) / 256) * Math.PI * 2;
      const cosTheta = Math.cos(theta);
      if (cosTheta < -0.15) continue;
      const phi = (elByte / 255 - 0.5) * Math.PI;
      const px = bodyCx + Math.cos(phi) * Math.sin(theta) * bodyR;
      const py = bodyCy - Math.sin(phi) * bodyR;
      const rad = Math.max(S * 0.03, (0.14 + (radiusByte / 255) * 0.42) * bodyR);
      const vis = Math.max(0.25, Math.min(1, (cosTheta + 0.15) / 1.15));
      const alpha = Math.min(0.45, Math.abs(strengthByte / 127) * 0.36 * vis);
      const grad = octx.createRadialGradient(px, py, rad * 0.08, px, py, rad);
      if (strengthByte > 0) {
        grad.addColorStop(0, `rgba(255, 250, 236, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 250, 236, 0)');
      } else {
        grad.addColorStop(0, `rgba(52, 24, 8, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(52, 24, 8, 0)');
      }
      octx.fillStyle = grad;
      octx.beginPath();
      octx.arc(px, py, rad, 0, Math.PI * 2);
      octx.fill();
    }
  }

  if (needsGrooves) {
    const toPx = (v: number, origin: number) => (origin + (v / 255) * GROOVE_BOX.size + 0.5) * S;
    const lw = Math.max(1.4, S * 0.0072);
    const spacing = S * 0.0135;
    octx.lineCap = 'round';
    const drawCombSegment = (ax: number, ay: number, bx: number, by: number) => {
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      for (const tooth of [-1, 0, 1]) {
        const ox = nx * spacing * tooth;
        const oy = ny * spacing * tooth;
        // Upper-lip catchlight (light from the upper-left)
        octx.beginPath();
        octx.moveTo(ax + ox - lw * 0.35, ay + oy - lw * 0.85);
        octx.lineTo(bx + ox - lw * 0.35, by + oy - lw * 0.85);
        octx.strokeStyle = 'rgba(255, 250, 236, 0.62)';
        octx.lineWidth = lw * 0.8;
        octx.stroke();
        // Carved groove
        octx.beginPath();
        octx.moveTo(ax + ox, ay + oy);
        octx.lineTo(bx + ox, by + oy);
        octx.strokeStyle = 'rgba(64, 32, 12, 0.42)';
        octx.lineWidth = lw;
        octx.stroke();
        // Deep core
        octx.beginPath();
        octx.moveTo(ax + ox + lw * 0.12, ay + oy + lw * 0.22);
        octx.lineTo(bx + ox + lw * 0.12, by + oy + lw * 0.22);
        octx.strokeStyle = 'rgba(40, 18, 6, 0.3)';
        octx.lineWidth = lw * 0.42;
        octx.stroke();
      }
    };

    for (const [x0, y0, x1, y1] of dna.grooves) {
      drawCombSegment(
        toPx(x0, GROOVE_BOX.x),
        toPx(y0, GROOVE_BOX.y),
        toPx(x1, GROOVE_BOX.x),
        toPx(y1, GROOVE_BOX.y),
      );
    }

    if (grooves3d.length > 0) {
      const bodyCx = (GROOVE_BOX.x + GROOVE_BOX.size * 0.5 + 0.5) * S;
      const bodyCy = (GROOVE_BOX.y + GROOVE_BOX.size * 0.5 + 0.5) * S;
      const bodyR = GROOVE_BOX.size * 0.5 * S;
      for (const [az0Byte, el0Byte, az1Byte, el1Byte] of grooves3d) {
        const t0 = ((az0Byte & 255) / 256) * Math.PI * 2;
        const p0 = (el0Byte / 255 - 0.5) * Math.PI;
        const t1 = ((az1Byte & 255) / 256) * Math.PI * 2;
        const p1 = (el1Byte / 255 - 0.5) * Math.PI;
        let dt = t1 - t0;
        while (dt > Math.PI) dt -= Math.PI * 2;
        while (dt < -Math.PI) dt += Math.PI * 2;
        const dp = p1 - p0;
        let prevX: number | null = null;
        let prevY: number | null = null;
        for (let s = 0; s <= 6; s += 1) {
          const f = s / 6;
          const th = t0 + dt * f;
          const ph = p0 + dp * f;
          if (Math.cos(th) >= -0.1) {
            const px = bodyCx + Math.cos(ph) * Math.sin(th) * bodyR;
            const py = bodyCy - Math.sin(ph) * bodyR;
            if (prevX !== null && prevY !== null) {
              drawCombSegment(prevX, prevY, px, py);
            }
            prevX = px;
            prevY = py;
          } else {
            prevX = null;
            prevY = null;
          }
        }
      }
    }
  }

  if (frontSpec && frontAccId) {
    const sb = ACCESSORY_SPRITE_BOUNDS[frontAccId];
    if (frontSpec.glow > 0) {
      // Warm amber lantern light spilling onto the clay
      const c = accessoryLocalToBox(frontSpec, 0.5, 0.55);
      const r = frontSpec.scale * S * 0.85;
      const g = octx.createRadialGradient((c.x + 0.5) * S, (c.y + 0.5) * S, r * 0.05, (c.x + 0.5) * S, (c.y + 0.5) * S, r);
      g.addColorStop(0, `rgba(255, 176, 72, ${(0.34 * frontSpec.glow).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 176, 72, 0)');
      octx.fillStyle = g;
      octx.fillRect(0, 0, S, S);
    } else if (frontSpec.shadow > 0) {
      // Directional soft contact shadow under the hat brim, cast onto the forehead / crown
      const contentW = (sb.maxX - sb.minX) * frontSpec.scale * S;
      const sx = (frontSpec.x + 0.5) * S + S * 0.012;
      const sy = (frontSpec.y + 0.5) * S + S * 0.024;
      const rx = contentW * 0.44;
      const ry = S * 0.045;
      octx.save();
      octx.translate(sx, sy);
      octx.rotate(frontSpec.rotation);
      octx.scale(1, ry / rx);
      const g = octx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      g.addColorStop(0, `rgba(52, 26, 8, ${(0.5 * frontSpec.shadow).toFixed(3)})`);
      g.addColorStop(0.6, `rgba(52, 26, 8, ${(0.22 * frontSpec.shadow).toFixed(3)})`);
      g.addColorStop(1, 'rgba(52, 26, 8, 0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(0, 0, rx, 0, Math.PI * 2);
      octx.fill();
      octx.restore();
    }
  }
  octx.globalCompositeOperation = 'source-over';
  setCachedLru(carvedFigureCache, key, off, MAX_CARVED_CACHE);
  return off;
}

// ----------------------------------------------------------------------------- accessories

function getAccessoryImage(accId: AnchoredAccessoryId): HTMLImageElement | null {
  return getReadyImage(`acc-${accId}` as ClaySpriteKey);
}

/**
 * Extract the front crown + cream fur visor of `acc-ushanka` (above the dark inner cavity curve)
 * so the full ushanka (with hanging earflaps) can render BEHIND the head while the fur visor
 * wraps cleanly IN FRONT of the forehead with zero dark-cavity wall blocking the face.
 */
function getUshankaFrontCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  const cached = ushankaFrontCache.get(img);
  if (cached) return cached;
  const w = img.naturalWidth || 320;
  const h = img.naturalHeight || 320;
  const off = createScratchCanvas(w, h);
  const octx = off?.getContext('2d');
  if (!off || !octx) return null;

  octx.drawImage(img, 0, 0, w, h);
  // Clip to everything above the curved bottom lip of the front cream fur visor (with soft 3px feather)
  const mask = createScratchCanvas(w, h);
  const mctx = mask?.getContext('2d');
  if (mask && mctx) {
    // Hard solid interior above the visor line
    mctx.fillStyle = '#000';
    mctx.beginPath();
    mctx.moveTo(0, 0);
    mctx.lineTo(w, 0);
    mctx.lineTo(w, h * 0.49);
    mctx.bezierCurveTo(w * 0.78, h * 0.485, w * 0.62, h * 0.492, w * 0.5, h * 0.505);
    mctx.bezierCurveTo(w * 0.36, h * 0.518, w * 0.2, h * 0.525, 0, h * 0.525);
    mctx.closePath();
    mctx.fill();
    // Soft feathered bottom edge along the fur trim
    const feather = Math.max(2, h * 0.012);
    mctx.lineWidth = feather * 2;
    mctx.strokeStyle = 'rgba(0,0,0,0.45)';
    mctx.stroke();

    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(mask, 0, 0);
    octx.globalCompositeOperation = 'source-over';
  }
  ushankaFrontCache.set(img, off);
  return off;
}

function drawLanternGlow(
  ctx: CanvasRenderingContext2D,
  spec: AccessoryAnchorSpec,
  w: number,
  timeSec: number,
  timeOfDay: FestivalTimeOfDay,
): void {
  const flicker = timeSec > 0 ? 0.9 + 0.07 * Math.sin(timeSec * 7.3) + 0.03 * Math.sin(timeSec * 17.1) : 1;
  const night = timeOfDay === 'lantern' ? 1.4 : timeOfDay === 'golden' ? 1.12 : 1;
  const gx = (0.5 - spec.pivotX) * w;
  const gy = (0.55 - spec.pivotY) * w;
  const r = w * 0.78 * night;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(gx, gy, r * 0.04, gx, gy, r);
  g.addColorStop(0, `rgba(255, 190, 90, ${(0.62 * spec.glow * flicker).toFixed(3)})`);
  g.addColorStop(0.45, `rgba(253, 160, 60, ${(0.24 * spec.glow * flicker).toFixed(3)})`);
  g.addColorStop(1, 'rgba(253, 160, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(gx, gy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw an anchored accessory in figurine-box-local px (origin = sprite centre). */
function drawAnchoredAccessory(
  ctx: CanvasRenderingContext2D,
  accId: AnchoredAccessoryId,
  spec: AccessoryAnchorSpec,
  size: number,
  timeSec: number,
  timeOfDay: FestivalTimeOfDay,
  part: 'full' | 'ushanka-front' = 'full',
): void {
  const img = getAccessoryImage(accId);
  if (!img) return;
  const drawSrc: CanvasImageSource =
    part === 'ushanka-front' ? (getUshankaFrontCanvas(img) ?? img) : img;
  const w = spec.scale * size;
  ctx.save();
  ctx.translate(spec.x * size, spec.y * size);
  ctx.rotate(spec.rotation);
  if (spec.glow > 0) drawLanternGlow(ctx, spec, w, timeSec, timeOfDay);
  const ds = getDeviceScale(ctx);
  ctx.shadowColor = `rgba(30, 14, 4, ${(0.18 + spec.shadow * 0.32).toFixed(3)})`;
  ctx.shadowBlur = Math.max(2, size * 0.018 * ds);
  ctx.shadowOffsetX = size * 0.006 * ds;
  ctx.shadowOffsetY = size * 0.012 * ds;
  ctx.drawImage(drawSrc, -spec.pivotX * w, -spec.pivotY * w, w, w);
  ctx.restore();
}

/** Draw an accessory pivoted at a canvas point (drag preview / ghost). */
function drawAccessoryAtCanvas(
  ctx: CanvasRenderingContext2D,
  accId: AnchoredAccessoryId,
  spec: AccessoryAnchorSpec,
  x: number,
  y: number,
  drawWidth: number,
  rotation: number,
  alpha: number,
  lifted: boolean,
  part: 'full' | 'ushanka-front' = 'full',
): void {
  const img = getAccessoryImage(accId);
  if (!img) return;
  const drawSrc: CanvasImageSource =
    part === 'ushanka-front' ? (getUshankaFrontCanvas(img) ?? img) : img;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);
  ctx.translate(x, y);
  ctx.rotate(rotation);
  if (lifted) {
    const ds = getDeviceScale(ctx);
    ctx.shadowColor = 'rgba(30, 14, 4, 0.38)';
    ctx.shadowBlur = drawWidth * 0.09 * ds;
    ctx.shadowOffsetX = drawWidth * 0.03 * ds;
    ctx.shadowOffsetY = drawWidth * 0.07 * ds;
  }
  ctx.drawImage(drawSrc, -spec.pivotX * drawWidth, -spec.pivotY * drawWidth, drawWidth, drawWidth);
  ctx.restore();
}

/** Pulsing golden magnetic snap ring at a calibrated socket. */
function drawSocketRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  timeSec: number,
  snapped: boolean,
): void {
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
  const r = radius * (0.92 + pulse * 0.1);
  ctx.save();
  // Soft gold glow well
  const well = ctx.createRadialGradient(x, y, r * 0.1, x, y, r * 1.25);
  well.addColorStop(0, `rgba(253, 186, 73, ${snapped ? 0.42 : 0.18 + pulse * 0.08})`);
  well.addColorStop(1, 'rgba(253, 186, 73, 0)');
  ctx.fillStyle = well;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  const ds = getDeviceScale(ctx);
  ctx.shadowColor = 'rgba(253, 186, 73, 0.85)';
  ctx.shadowBlur = 10 * ds;
  ctx.strokeStyle = snapped ? '#FFE29A' : '#FDBA49';
  ctx.lineWidth = snapped ? 3.4 : 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = -timeSec * 22;
  ctx.strokeStyle = 'rgba(201, 59, 43, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = snapped ? '#FFF4D6' : '#FDBA49';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2.5, r * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Optional expression charm badge for non-default expressions (wink/proud/awe). */
function drawExpressionCharm(
  ctx: CanvasRenderingContext2D,
  faceId: FaceId,
  cx: number,
  cy: number,
  size: number,
  timeSec: number,
): void {
  if (faceId === 'smile') return;
  ctx.save();
  const bob = Math.sin(timeSec * 3.2) * 3;
  const ex = cx - size * 0.27;
  const ey = cy - size * 0.23 + bob;
  ctx.fillStyle = 'rgba(44, 28, 19, 0.86)';
  ctx.strokeStyle = '#FDBA49';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ex, ey, size * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FFE8B6';
  ctx.lineWidth = Math.max(1.8, size * 0.008);
  ctx.lineCap = 'round';
  if (faceId === 'wink') {
    ctx.beginPath();
    ctx.arc(ex, ey + 2, size * 0.022, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (faceId === 'proud') {
    ctx.fillStyle = '#FDBA49';
    ctx.beginPath();
    ctx.moveTo(ex, ey - size * 0.028);
    ctx.lineTo(ex + size * 0.022, ey + size * 0.02);
    ctx.lineTo(ex - size * 0.022, ey + size * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (faceId === 'awe') {
    ctx.beginPath();
    ctx.arc(ex, ey, size * 0.02, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ----------------------------------------------------------------------------- placement tween

interface PlacementTween extends BoxBounds {
  t: number;
}

const placementTweens = new WeakMap<object, Map<string, PlacementTween>>();

/**
 * Smoothly tween the fitted figurine bounds per canvas so the figure eases (instead of jumping)
 * when a dragged hat first reserves headroom. Exports (`timeSec <= 0`) always use the exact target.
 */
function resolvePlacement(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  baseId: FolkBaseId,
  accIds: ReadonlyArray<AccessoryId | null | undefined>,
  squash: number,
  timeSec: number,
): FigurinePlacement {
  const target = computeFigureBounds(baseId, accIds, squash);
  const canvasKey = (ctx as { canvas?: object }).canvas;
  if (!canvasKey || !(timeSec > 0)) return placeFigureBounds(rect, target);
  let map = placementTweens.get(canvasKey);
  if (!map) {
    map = new Map();
    placementTweens.set(canvasKey, map);
  }
  if (map.size > 48) map.clear();
  const key = `${baseId}|${Math.round(rect.x / 8)}|${Math.round(rect.w)}x${Math.round(rect.h)}`;
  const prev = map.get(key);
  if (!prev || Math.abs(timeSec - prev.t) > 1) {
    map.set(key, { ...target, t: timeSec });
    return placeFigureBounds(rect, target);
  }
  const dt = Math.max(0, Math.min(0.1, timeSec - prev.t));
  const k = 1 - Math.exp(-dt * 10);
  const next: PlacementTween = {
    minX: prev.minX + (target.minX - prev.minX) * k,
    minY: prev.minY + (target.minY - prev.minY) * k,
    maxX: prev.maxX + (target.maxX - prev.maxX) * k,
    maxY: prev.maxY + (target.maxY - prev.maxY) * k,
    t: timeSec,
  };
  map.set(key, next);
  return placeFigureBounds(rect, next);
}

// ----------------------------------------------------------------------------- figurine

export interface DragPreviewAccessory {
  accId: AnchoredAccessoryId;
  /** Canvas px of the pointer — the accessory pivot (hat rim / lantern hook / fan rivet) is drawn here. */
  canvasX: number;
  canvasY: number;
  /** Pointer is inside the socket's snap radius → preview magnetically locks onto the socket. */
  snapped: boolean;
}

export interface IllustratedFigurineAnim {
  timeSec: number;
  bounce?: number;
  wobble?: number;
  whistlePulse?: number;
  glaze?: boolean;
  timeOfDay?: FestivalTimeOfDay;
  dragPreviewAcc?: DragPreviewAccessory | null;
  showSocketForAcc?: AnchoredAccessoryId | null;
}

/**
 * Render the sculpted Tò He figurine on the bamboo tray: pigment-tinted clay, elastic
 * squash-and-stretch, clipped comb carvings, calibrated accessories (behind / front), magnetic
 * snap socket and translucent drag preview.
 */
export function renderIllustratedFigurine(
  ctx: CanvasRenderingContext2D,
  dna: FigurineDNA,
  rect: CanvasRect,
  anim: IllustratedFigurineAnim,
): void {
  const { blend, isRawWhite } = getFigureBlend(dna);
  const tinted = getTintedClaySprite(dna.baseId, blend.hex, blend.highlightHex, isRawWhite);

  if (!tinted) {
    renderFallbackVectorFigurine(ctx, dna, rect, anim);
    return;
  }

  const timeOfDay = anim.timeOfDay ?? 'morning';
  const preview = anim.dragPreviewAcc ?? null;
  const socketAcc = anim.showSocketForAcc ?? preview?.accId ?? null;
  const placement = resolvePlacement(
    ctx,
    rect,
    dna.baseId,
    [dna.accId, preview?.accId, socketAcc],
    dna.squash,
    anim.timeSec,
  );
  const { cx, cy, size } = placement;
  const sil = MASCOT_SILHOUETTES[dna.baseId] ?? MASCOT_SILHOUETTES.carp;

  const bounce = anim.bounce ?? 0;
  const wobble = anim.wobble ?? 0;
  const whistlePulse = anim.whistlePulse ?? 0;
  const squash = getSquashScale(dna.squash);
  const idleSway = Math.sin(anim.timeSec * 2.1) * 0.02;
  const sx = squash.sx * (1 + bounce * 0.14 + Math.sin(wobble * 12) * wobble * 0.08);
  const sy = squash.sy * (1 - bounce * 0.1);
  const liftY = -Math.abs(Math.sin(bounce * Math.PI)) * size * 0.07;

  ctx.save();
  // Soft warm drop shadow where the bamboo stick meets the mat
  const baseY = cy + sil.body.maxY * size * squash.sy;
  const sh = ctx.createRadialGradient(cx, baseY, size * 0.02, cx, baseY, size * 0.24);
  sh.addColorStop(0, 'rgba(38, 20, 8, 0.32)');
  sh.addColorStop(1, 'rgba(38, 20, 8, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, size * 0.24, size * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Atmosphere backglow so the clay always pops (strongest at lantern night)
  const light = TIME_LIGHT[timeOfDay];
  const glowY = cy + (sil.eyeY + 0.12) * size;
  const back = ctx.createRadialGradient(cx, glowY, size * 0.05, cx, glowY, size * 0.55);
  back.addColorStop(0, rgba(light.rim, light.rimAlpha));
  back.addColorStop(1, rgba(light.rim, 0));
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.arc(cx, glowY, size * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy + liftY);
  ctx.rotate(idleSway);
  ctx.scale(sx, sy);

  const accId = dna.accId !== 'none' ? dna.accId : null;
  const spec = getAccessoryAnchor(dna.baseId, accId);
  const isWrapHat = accId === 'ushanka';

  if (spec && accId && (spec.layer === 'behind' || isWrapHat)) {
    drawAnchoredAccessory(ctx, accId, spec, size, anim.timeSec, timeOfDay, 'full');
  }
  if (preview?.snapped && preview.accId === 'ushanka' && accId !== 'ushanka') {
    const pSpec = getAccessoryAnchor(dna.baseId, 'ushanka');
    if (pSpec) {
      ctx.save();
      ctx.globalAlpha *= 0.88;
      drawAnchoredAccessory(ctx, 'ushanka', pSpec, size, anim.timeSec, timeOfDay, 'full');
      ctx.restore();
    }
  }

  const frontSpec = spec && spec.layer === 'front' ? spec : null;
  const figureCanvas = getCarvedFigureCanvas(
    dna,
    tinted,
    getTintKey(dna.baseId, blend.hex, isRawWhite),
    frontSpec,
    frontSpec ? accId : null,
    size * getDeviceScale(ctx),
  );
  ctx.drawImage(figureCanvas, -size * 0.5, -size * 0.5, size, size);

  // Marble-swirl highlight sparkles (two distinct dyes mid-mix) or Festival Glaze shimmer
  if (anim.glaze || (dna.p1 !== dna.p2 && dna.mix > 10 && dna.mix < 95)) {
    const p2Meta = getPigmentMeta(dna.p2);
    ctx.save();
    const sparkleCount = anim.glaze ? 7 : 4;
    for (let i = 0; i < sparkleCount; i += 1) {
      const ang = anim.timeSec * (anim.glaze ? 1.8 : 0.9) + i * ((Math.PI * 2) / sparkleCount);
      const rad = size * (0.12 + (i % 3) * 0.07);
      const sxp = Math.cos(ang) * rad;
      const syp = -size * 0.06 + Math.sin(ang * 1.2) * rad * 0.7;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(anim.timeSec * 3.2 + i * 1.4));
      const sr = size * (anim.glaze ? 0.02 : 0.014) * pulse;
      ctx.fillStyle = anim.glaze ? `rgba(255, 240, 175, ${(0.85 * pulse).toFixed(2)})` : p2Meta.highlightHex;
      ctx.globalAlpha = anim.glaze ? 0.9 : 0.42;
      ctx.beginPath();
      ctx.moveTo(sxp, syp - sr * 1.8);
      ctx.quadraticCurveTo(sxp, syp, sxp + sr * 1.8, syp);
      ctx.quadraticCurveTo(sxp, syp, sxp, syp + sr * 1.8);
      ctx.quadraticCurveTo(sxp, syp, sxp - sr * 1.8, syp);
      ctx.quadraticCurveTo(sxp, syp, sxp, syp - sr * 1.8);
      ctx.fill();
    }
    ctx.restore();
  }

  if (frontSpec && accId) {
    drawAnchoredAccessory(
      ctx,
      accId,
      frontSpec,
      size,
      anim.timeSec,
      timeOfDay,
      isWrapHat ? 'ushanka-front' : 'full',
    );
  }
  drawExpressionCharm(ctx, dna.faceId, 0, 0, size, anim.timeSec);

  // Crimson soundwaves around the real "tò te" whistle on the stick
  if (whistlePulse > 0.02) {
    const wx = sil.whistleX * size;
    const wy = sil.whistleY * size;
    for (const side of [-1, 1]) {
      for (let ring = 0; ring < 2; ring += 1) {
        const rad = size * (0.06 + (1 - whistlePulse) * 0.14 + ring * 0.05);
        ctx.strokeStyle =
          ring === 0
            ? `rgba(201, 59, 43, ${(whistlePulse * 0.8).toFixed(3)})`
            : `rgba(253, 186, 73, ${(whistlePulse * 0.72).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(wx, wy, rad, side > 0 ? -0.6 : Math.PI - 0.6, side > 0 ? 0.6 : Math.PI + 0.6);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Magnetic snap socket + ghost target + translucent dragged accessory (canvas space)
  if (socketAcc) {
    const socketSpec = getAccessoryAnchor(dna.baseId, socketAcc);
    if (socketSpec) {
      const sxp = cx + socketSpec.x * size * squash.sx;
      const syp = cy + socketSpec.y * size * squash.sy;
      const dw = socketSpec.scale * size;
      const snapped = !!preview && preview.accId === socketAcc && preview.snapped;
      if (!(accId === socketAcc && !preview)) {
        drawAccessoryAtCanvas(ctx, socketAcc, socketSpec, sxp, syp, dw, socketSpec.rotation, snapped ? 0 : 0.2, false);
      }
      drawSocketRing(ctx, sxp, syp, Math.max(16, Math.min(44, dw * 0.24)), anim.timeSec, snapped);
    }
  }
  if (preview) {
    const pSpec = getAccessoryAnchor(dna.baseId, preview.accId);
    if (pSpec) {
      const dw = pSpec.scale * size;
      if (preview.snapped) {
        const sxp = cx + pSpec.x * size * squash.sx;
        const syp = cy + pSpec.y * size * squash.sy;
        drawAccessoryAtCanvas(
          ctx,
          preview.accId,
          pSpec,
          sxp,
          syp,
          dw,
          pSpec.rotation,
          0.94,
          false,
          preview.accId === 'ushanka' ? 'ushanka-front' : 'full',
        );
      } else {
        const wob = Math.sin(anim.timeSec * 6) * 0.05;
        drawAccessoryAtCanvas(ctx, preview.accId, pSpec, preview.canvasX, preview.canvasY, dw * 1.06, pSpec.rotation * 0.4 + wob, 0.72, true);
      }
    }
  }
}

// ----------------------------------------------------------------------------- tactile dough

export interface TactileDoughLayout {
  doughCx: number;
  doughCy: number;
  /** Rest radius of the dough ball (canvas px) — impulse coords are `(p - centre) / doughR`. */
  doughR: number;
  combX: number;
  combY: number;
  combAngle: number;
  combW: number;
  whistleX: number;
  whistleY: number;
  /** Whistle tap radius (canvas px). */
  whistleR: number;
}

/** Shared layout for the Phase 1 tactile dough bench (rendering + hit-testing). */
export function getTactileDoughLayout(rect: CanvasRect): TactileDoughLayout {
  const u = Math.min(rect.w, rect.h);
  const doughCx = rect.x + rect.w * 0.45;
  const doughCy = rect.y + rect.h * 0.53;
  const doughR = u * 0.26;
  const combX = Math.min(rect.x + rect.w * 0.8, doughCx + doughR * 2.05);
  const combY = rect.y + rect.h * 0.2;
  const whistleX = Math.min(rect.x + rect.w * 0.82, doughCx + doughR * 2.1);
  const whistleY = rect.y + rect.h * 0.8;
  return {
    doughCx,
    doughCy,
    doughR,
    combX,
    combY,
    combAngle: -0.42,
    combW: u * 0.3,
    whistleX,
    whistleY,
    whistleR: Math.max(22, u * 0.085),
  };
}

const doughScratchX = new Float64Array(32);
const doughScratchY = new Float64Array(32);

function buildDoughPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  radii: (i: number) => number,
  angles: (i: number) => number,
  n: number,
  scaleY = 0.92,
): void {
  const count = Math.min(n, doughScratchX.length);
  for (let i = 0; i < count; i += 1) {
    const rr = r * radii(i);
    const a = angles(i);
    doughScratchX[i] = cx + Math.cos(a) * rr;
    // Resting ball: slightly flattened bottom on the tray
    const yy = Math.sin(a) * rr * scaleY;
    doughScratchY[i] = cy + (yy > r * 0.74 ? r * 0.74 + (yy - r * 0.74) * 0.45 : yy);
  }
  ctx.beginPath();
  ctx.moveTo((doughScratchX[count - 1] + doughScratchX[0]) * 0.5, (doughScratchY[count - 1] + doughScratchY[0]) * 0.5);
  for (let i = 0; i < count; i += 1) {
    const j = (i + 1) % count;
    ctx.quadraticCurveTo(
      doughScratchX[i],
      doughScratchY[i],
      (doughScratchX[i] + doughScratchX[j]) * 0.5,
      (doughScratchY[i] + doughScratchY[j]) * 0.5,
    );
  }
  ctx.closePath();
}

function drawBambooComb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  angle: number,
  timeSec: number,
): void {
  const h = w * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Contact shadow on the tray
  ctx.fillStyle = 'rgba(58, 32, 10, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + w * 0.03, -h * 0.42 + w * 0.05, w, h * 0.95, h * 0.3);
  ctx.fill();
  // Teeth
  const teeth = 11;
  const toothW = (w * 0.86) / teeth;
  for (let t = 0; t < teeth; t += 1) {
    const tx = -w * 0.43 + t * toothW;
    const tg = ctx.createLinearGradient(tx, 0, tx + toothW * 0.62, 0);
    tg.addColorStop(0, '#E9C27F');
    tg.addColorStop(1, '#A86D2C');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.roundRect(tx + toothW * 0.16, -h * 0.05, toothW * 0.62, h * 0.55, [0, 0, toothW * 0.3, toothW * 0.3]);
    ctx.fill();
  }
  // Curved spine
  const spine = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.02);
  spine.addColorStop(0, '#F7DCA6');
  spine.addColorStop(0.55, '#D39A4C');
  spine.addColorStop(1, '#8E5A22');
  ctx.fillStyle = spine;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.quadraticCurveTo(-w * 0.5, -h * 0.5, -w * 0.2, -h * 0.5);
  ctx.lineTo(w * 0.2, -h * 0.5);
  ctx.quadraticCurveTo(w * 0.5, -h * 0.5, w * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 54, 16, 0.4)';
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.stroke();
  // Wood grain + sunlit glint
  ctx.strokeStyle = 'rgba(120, 72, 24, 0.22)';
  ctx.lineWidth = Math.max(0.8, w * 0.005);
  for (const gy of [-0.36, -0.24, -0.13]) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.36, h * gy);
    ctx.quadraticCurveTo(0, h * (gy - 0.04), w * 0.36, h * gy);
    ctx.stroke();
  }
  const glint = 0.35 + 0.25 * Math.sin(timeSec * 1.8);
  ctx.strokeStyle = `rgba(255, 246, 220, ${glint.toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, w * 0.012);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.44);
  ctx.lineTo(w * 0.12, -h * 0.44);
  ctx.stroke();
  ctx.restore();
}

function drawClayWhistle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  pulse: number,
  timeSec: number,
): void {
  const puff = 1 + Math.max(0, pulse) * 0.18;
  const rx = r * 0.82 * puff;
  const ry = r * 0.6 * puff;
  ctx.save();
  // "Tap me" breathing halo
  const breathe = 0.5 + 0.5 * Math.sin(timeSec * 2.6);
  const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.5);
  halo.addColorStop(0, `rgba(253, 186, 73, ${(0.16 + breathe * 0.14).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(253, 186, 73, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Contact shadow
  ctx.fillStyle = 'rgba(58, 26, 8, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.08, y + ry * 0.95, rx * 1.05, ry * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouthpiece (left)
  const mp = ctx.createLinearGradient(x - rx * 1.6, y, x - rx * 0.6, y);
  mp.addColorStop(0, '#9F1239');
  mp.addColorStop(1, '#E11D48');
  ctx.fillStyle = mp;
  ctx.beginPath();
  ctx.roundRect(x - rx * 1.55, y - ry * 0.32, rx * 0.95, ry * 0.58, ry * 0.22);
  ctx.fill();

  // Tail flick (right)
  ctx.fillStyle = '#BE123C';
  ctx.beginPath();
  ctx.moveTo(x + rx * 0.7, y - ry * 0.25);
  ctx.quadraticCurveTo(x + rx * 1.45, y - ry * 1.05, x + rx * 1.3, y - ry * 0.05);
  ctx.quadraticCurveTo(x + rx * 1.1, y + ry * 0.35, x + rx * 0.7, y + ry * 0.2);
  ctx.closePath();
  ctx.fill();

  // Glossy bird body
  const body = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.4, r * 0.05, x + rx * 0.1, y + ry * 0.15, rx * 1.15);
  body.addColorStop(0, '#FDA4AF');
  body.addColorStop(0.45, '#E11D48');
  body.addColorStop(1, '#881337');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(76, 5, 25, 0.35)';
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.stroke();

  // Sound hole, wing, eye
  ctx.fillStyle = '#4C0519';
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.05, y - ry * 0.55, rx * 0.2, ry * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 228, 230, 0.55)';
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + rx * 0.12, y + ry * 0.05, rx * 0.42, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = '#2A0410';
  ctx.beginPath();
  ctx.arc(x - rx * 0.5, y - ry * 0.12, Math.max(1.4, r * 0.07), 0, Math.PI * 2);
  ctx.fill();
  // Specular gloss
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.3, y - ry * 0.42, rx * 0.26, ry * 0.12, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Crimson ripple waves when blown
  if (pulse > 0.02) {
    for (let ring = 0; ring < 3; ring += 1) {
      const progress = (1 - pulse + ring * 0.22) % 1;
      const rr = r * (1.1 + progress * 2.2);
      const a = Math.max(0, (1 - progress) * Math.min(1, pulse * 1.4) * 0.8);
      ctx.strokeStyle = ring % 2 === 0 ? `rgba(225, 29, 72, ${a.toFixed(3)})` : `rgba(234, 179, 8, ${a.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.8, r * 0.09);
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

interface DoughPaintInput {
  layout: TactileDoughLayout;
  timeSec: number;
  sim: ClaySimState | null;
  dna: FigurineDNA | null;
  timeOfDay: FestivalTimeOfDay;
}

function paintTactileDough({ layout, timeSec, sim, dna, timeOfDay }: DoughPaintInput, ctx: CanvasRenderingContext2D): void {
  const R = layout.doughR;
  const cx = layout.doughCx + (sim ? sim.centerX * R * 0.45 : 0);
  const cy = layout.doughCy + (sim ? sim.centerY * R * 0.45 : 0);
  const n = sim ? sim.nodes.length : 16;
  const breathe = (i: number) => 1 + Math.sin(timeSec * 2.2 + i * 0.7) * 0.014;
  const radii = sim ? (i: number) => sim.nodes[i].radius : breathe;
  const angles = sim ? (i: number) => sim.nodes[i].angle : (i: number) => (i / n) * Math.PI * 2;

  const progress = sim ? clamp01(sim.kneadProgress) : dna ? clamp01(dna.mix / 100) : 0;
  const pastel = (hex: string, k = 0.16) => interpolateHex(hex, '#FBF3E4', k);
  const p1Raw = dna ? getPigmentMeta(dna.p1) : getPigmentMeta('rice');
  const p2Raw = dna ? getPigmentMeta(dna.p2) : getPigmentMeta('rice');
  // Rice-dough base keeps every dye slightly creamy & handmade
  const p1 = { hex: pastel(p1Raw.hex), highlightHex: pastel(p1Raw.highlightHex, 0.1), shadowHex: pastel(p1Raw.shadowHex, 0.08) };
  const p2 = { hex: pastel(p2Raw.hex), highlightHex: pastel(p2Raw.highlightHex, 0.1), shadowHex: pastel(p2Raw.shadowHex, 0.08) };
  const final = dna ? mixPigments(dna.p1, dna.p2, 1) : mixPigments('rice', 'rice', 1);
  const live = {
    hex: interpolateHex(p1.hex, pastel(final.hex), progress),
    highlightHex: interpolateHex(p1.highlightHex, pastel(final.highlightHex, 0.1), progress),
    shadowHex: interpolateHex(p1.shadowHex, pastel(final.shadowHex, 0.08), progress),
  };
  const isRice = !dna || (dna.p1 === 'rice' && dna.p2 === 'rice');
  if (isRice) {
    live.hex = '#FBF6EC';
    live.highlightHex = '#FFFFFF';
    live.shadowHex = '#D9CBB0';
  }
  const light = TIME_LIGHT[timeOfDay];

  ctx.save();
  // 1. Subtle rice-flour ring dusted on the tray
  const flour = ctx.createRadialGradient(cx, cy + R * 0.12, R * 0.7, cx, cy + R * 0.12, R * 1.6);
  flour.addColorStop(0, 'rgba(255, 253, 246, 0.55)');
  flour.addColorStop(0.6, 'rgba(255, 252, 244, 0.22)');
  flour.addColorStop(1, 'rgba(255, 252, 244, 0)');
  ctx.fillStyle = flour;
  ctx.beginPath();
  ctx.arc(cx, cy + R * 0.12, R * 1.6, 0, Math.PI * 2);
  ctx.fill();
  const speck = mulberry32(5813);
  for (let i = 0; i < 34; i += 1) {
    const a = speck() * Math.PI * 2;
    const d = R * (1.08 + speck() * 0.5);
    ctx.fillStyle = `rgba(255, 255, 252, ${(0.35 + speck() * 0.4).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(layout.doughCx + Math.cos(a) * d, layout.doughCy + R * 0.12 + Math.sin(a) * d * 0.82, 0.8 + speck() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Etched knead progress arc around the flour ring
  if (dna && progress > 0.005) {
    ctx.beginPath();
    ctx.arc(layout.doughCx, layout.doughCy + R * 0.04, R * 1.34, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
    ctx.strokeStyle = progress >= 0.99 ? 'rgba(5, 150, 105, 0.85)' : `${final.hex}CC`;
    ctx.lineWidth = Math.max(3, R * 0.045);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // 2. Contact shadow following the soft-body silhouette
  ctx.save();
  buildDoughPath(ctx, cx + R * 0.07, cy + R * 0.16, R * 1.02, radii, angles, n);
  ctx.fillStyle = 'rgba(62, 36, 14, 0.18)';
  ctx.fill();
  ctx.restore();
  const core = ctx.createRadialGradient(cx + R * 0.05, cy + R * 0.74, R * 0.1, cx + R * 0.05, cy + R * 0.74, R * 0.95);
  core.addColorStop(0, 'rgba(50, 26, 8, 0.3)');
  core.addColorStop(1, 'rgba(50, 26, 8, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(cx + R * 0.05, cy + R * 0.74, R * 0.95, R * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Satin clay body
  ctx.save();
  buildDoughPath(ctx, cx, cy, R, radii, angles, n);
  ctx.clip();
  const bodyGrad = ctx.createRadialGradient(cx - R * 0.34, cy - R * 0.38, R * 0.06, cx + R * 0.1, cy + R * 0.14, R * 1.18);
  bodyGrad.addColorStop(0, live.highlightHex);
  bodyGrad.addColorStop(0.55, live.hex);
  bodyGrad.addColorStop(1, live.shadowHex);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(cx - R * 1.6, cy - R * 1.6, R * 3.2, R * 3.2);

  // 4. Swirling dual-pigment marbled ribbons (spiral folds tighten & dissolve as kneading progresses)
  if (dna && dna.p1 !== dna.p2) {
    const marble = Math.max(0.05, (1 - progress * 0.92) * 0.9);
    const swirl = sim ? sim.swirlAngle : timeSec * 0.2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let k = 0; k < 3; k += 1) {
      const phase = (k * Math.PI * 2) / 3 + swirl;
      const turns = 1.1 + progress * 1.4;
      const pts: Array<[number, number]> = [];
      for (let s = 0; s <= 20; s += 1) {
        const f = s / 20;
        const rr = R * (0.06 + 0.98 * f);
        const th = phase + f * turns * Math.PI;
        pts.push([Math.cos(th) * rr, Math.sin(th) * rr * 0.92]);
      }
      const drawRibbon = (width: number, color: string, alpha: number, offset: number) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1] + offset);
        for (let i = 1; i < pts.length - 1; i += 1) {
          const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
          const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1] + offset, mx, my + offset);
        }
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      };
      const wBase = R * (0.24 - progress * 0.13);
      drawRibbon(wBase, k === 1 ? p1.hex : p2.hex, marble * 0.7, 0);
      drawRibbon(Math.max(1.5, wBase * 0.22), p1.shadowHex, marble * 0.22, wBase * 0.42);
      drawRibbon(Math.max(1.5, wBase * 0.2), k === 1 ? p1.highlightHex : p2.highlightHex, marble * 0.55, -wBase * 0.3);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // 5. Fingertip dimples from the pointer trail + compressed-edge creases
  if (sim) {
    let cw = layout.doughCx * 2;
    let ch = layout.doughCy * 2;
    if (typeof ctx.getTransform === 'function' && ctx.canvas) {
      const t = ctx.getTransform();
      cw = ctx.canvas.width / (Math.hypot(t.a, t.b) || 1);
      ch = ctx.canvas.height / (Math.hypot(t.c, t.d) || 1);
    }
    for (let i = 0; i < sim.trail.length; i += 1) {
      const tp = sim.trail[i];
      if (tp.life <= 0) continue;
      const px = tp.x * cw;
      const py = tp.y * ch;
      if (Math.hypot(px - cx, py - cy) > R * 1.02) continue;
      const lf = clamp01(tp.life / Math.max(0.05, tp.maxLife));
      const dr = R * 0.13 * (0.7 + lf * 0.3);
      const dg = ctx.createRadialGradient(px - dr * 0.15, py - dr * 0.2, dr * 0.05, px, py, dr);
      dg.addColorStop(0, `rgba(70, 40, 18, ${(0.22 * lf).toFixed(3)})`);
      dg.addColorStop(0.7, `rgba(70, 40, 18, ${(0.08 * lf).toFixed(3)})`);
      dg.addColorStop(1, 'rgba(70, 40, 18, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(px, py, dr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.4 * lf).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, dr * 0.18);
      ctx.beginPath();
      ctx.arc(px, py, dr * 0.78, Math.PI * -0.1, Math.PI * 0.6);
      ctx.stroke();
    }
    for (let i = 0; i < sim.nodes.length; i += 1) {
      const node = sim.nodes[i];
      if (node.radius > 0.93) continue;
      const depth = clamp01((0.93 - node.radius) / 0.3);
      const ex = cx + Math.cos(node.angle) * R * node.radius * 0.88;
      const ey = cy + Math.sin(node.angle) * R * node.radius * 0.82;
      ctx.strokeStyle = `rgba(80, 46, 18, ${(0.22 * depth).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, R * 0.03);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.hypot(ex - cx, ey - cy), node.angle - 0.18, node.angle + 0.18);
      ctx.stroke();
    }
  }

  // 6. Organic rice speckles riding the swirl
  const rng = mulberry32(dna ? dna.seed : 7711);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sim ? sim.swirlAngle * 0.6 : 0);
  for (let i = 0; i < 20; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * R * 0.85;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.5)' : 'rgba(110, 82, 50, 0.1)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 0.9 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 7. Satin shading, warm atmosphere rim light & glossy catchlights
  const dome = ctx.createRadialGradient(cx - R * 0.36, cy - R * 0.4, R * 0.05, cx + R * 0.1, cy + R * 0.18, R * 1.18);
  dome.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
  dome.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  dome.addColorStop(1, 'rgba(40, 22, 8, 0.26)');
  ctx.fillStyle = dome;
  ctx.fillRect(cx - R * 1.6, cy - R * 1.6, R * 3.2, R * 3.2);
  buildDoughPath(ctx, cx, cy, R, radii, angles, n);
  ctx.strokeStyle = rgba(light.rim, light.rimAlpha + 0.12);
  ctx.lineWidth = R * 0.09;
  ctx.stroke();
  const sheenA = sim ? sim.swirlAngle * 0.08 : 0;
  ctx.save();
  ctx.translate(cx - R * 0.08, cy - R * 0.36);
  ctx.rotate(-0.32 + Math.sin(sheenA) * 0.08);
  const sheen = ctx.createLinearGradient(-R * 0.6, 0, R * 0.6, 0);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.24)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 0.62, R * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = light.spec;
  ctx.beginPath();
  ctx.ellipse(cx - R * 0.36, cy - R * 0.4, R * 0.22, R * 0.11, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.arc(cx - R * 0.18, cy - R * 0.5, Math.max(1.5, R * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft contour
  buildDoughPath(ctx, cx, cy, R, radii, angles, n);
  ctx.strokeStyle = 'rgba(110, 70, 30, 0.22)';
  ctx.lineWidth = Math.max(1, R * 0.012);
  ctx.stroke();

  // 8. Ghost kneading orbit hint until the first real swirls
  if (sim && dna && progress < 0.1 && timeSec > 0) {
    const orbitR = R * 1.2;
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -timeSec * 26;
    ctx.strokeStyle = 'rgba(201, 59, 43, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const a = timeSec * 2.1;
    const hx = cx + Math.cos(a) * orbitR;
    const hy = cy + Math.sin(a) * orbitR;
    const ripple = (timeSec * 1.6) % 1;
    ctx.strokeStyle = `rgba(253, 186, 73, ${(1 - ripple) * 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 8 + ripple * 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#C93B2B';
    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Phase 1 tactile rice-dough bench: interactive 16-node soft-body dough ball on the bamboo tray
 * with marbled pigments, fingertip dimples, flour ring, bamboo comb (upper-right) and the
 * clickable glossy red "tò te" whistle (lower-right).
 */
export function renderTactileRawDoughBench(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  timeSec: number,
  sim: ClaySimState,
  dna: FigurineDNA,
  whistlePulse: number,
  timeOfDay: FestivalTimeOfDay = 'morning',
): void {
  const layout = getTactileDoughLayout(rect);
  ctx.save();
  drawBambooComb(ctx, layout.combX, layout.combY, layout.combW, layout.combAngle, timeSec);
  paintTactileDough({ layout, timeSec, sim, dna, timeOfDay }, ctx);
  drawClayWhistle(ctx, layout.whistleX, layout.whistleY, layout.whistleR * 0.9, whistlePulse, timeSec);
  renderParticles(ctx, sim, layout.doughCx, layout.doughCy, layout.doughR);
  ctx.restore();
}

export interface RawDoughRenderOptions {
  timeOfDay?: FestivalTimeOfDay;
  dna?: FigurineDNA | null;
  sim?: ClaySimState | null;
}

/**
 * Step 1 raw steamed rice dough + bamboo comb + red whistle on the bamboo mat (procedural, no
 * cutout halo). With `options.sim` + `options.dna` it becomes the full tactile bench.
 */
export function renderIllustratedRawDough(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  timeSec: number,
  whistlePulse: number,
  options: RawDoughRenderOptions = {},
): void {
  const timeOfDay = options.timeOfDay ?? 'morning';
  if (options.sim && options.dna) {
    renderTactileRawDoughBench(ctx, rect, timeSec, options.sim, options.dna, whistlePulse, timeOfDay);
    return;
  }
  const layout = getTactileDoughLayout(rect);
  ctx.save();
  drawBambooComb(ctx, layout.combX, layout.combY, layout.combW, layout.combAngle, timeSec);
  paintTactileDough({ layout, timeSec, sim: null, dna: options.dna ?? null, timeOfDay }, ctx);
  drawClayWhistle(ctx, layout.whistleX, layout.whistleY, layout.whistleR * 0.9, whistlePulse, timeSec);
  ctx.restore();
}

// ----------------------------------------------------------------------------- sculpt overlay

let sculptScratch: HTMLCanvasElement | null = null;

function strokePointsCanvas(
  stroke: MascotSculptStroke,
  placement: FigurinePlacement,
  sx: number,
  sy: number,
): Array<{ x: number; y: number }> {
  return stroke.points.map(([x, y]) => ({ x: placement.cx + x * placement.size * sx, y: placement.cy + y * placement.size * sy }));
}

function traceSmoothPath(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<{ x: number; y: number }>): void {
  ctx.beginPath();
  if (pts.length === 0) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/**
 * Phase 2 sculpt overlay: the tinted clay mass morphs as the player completes the two
 * `MASCOT_SCULPT_GUIDES` strokes — protruding features (ears, horns, wings, petals, tail, crest)
 * grow out of a dough lump, surface details (dorsal fin, S-neck, cheeks, headband, staff swirl)
 * emerge from smooth unsculpted dough. Animated glowing guide arrow, start/end beacons and an
 * elastic dough bridge follow the active pointer.
 *
 * @param sculptStepIndex 0 | 1 = active stroke, 2 = finished
 * @param strokeProgress  0..1 progress of the active stroke (e.g. `evaluateSculptGesture().progress`)
 * @param activeDrag      current pointer in canvas px while dragging, else `null`
 */
export function renderSculptGuideOverlay(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  baseId: FolkBaseId,
  dna: FigurineDNA,
  sculptStepIndex: number,
  strokeProgress: number,
  activeDrag: { x: number; y: number } | null,
  timeSec: number,
): void {
  const guide = MASCOT_SCULPT_GUIDES[baseId] ?? MASCOT_SCULPT_GUIDES.carp;
  const step = Math.max(0, Math.min(2, Math.floor(Number.isFinite(sculptStepIndex) ? sculptStepIndex : 0)));
  const prog = step >= 2 ? 1 : clamp01(strokeProgress);
  const sculptDna: FigurineDNA = { ...dna, baseId, accId: 'none' };
  const { blend, isRawWhite } = getFigureBlend(sculptDna);
  const tinted = getTintedClaySprite(baseId, blend.hex, blend.highlightHex, isRawWhite);
  const placement = computeFigurinePlacement(rect, baseId, ['none'], dna.squash);
  const { sx, sy } = getSquashScale(dna.squash);
  const { cx, cy, size } = placement;
  const sil = MASCOT_SILHOUETTES[baseId] ?? MASCOT_SILHOUETTES.carp;
  const clayHex = getClaySurfaceHex(tinted, getTintKey(baseId, blend.hex, isRawWhite), blend, isRawWhite);
  const done = [step > 0 ? 1 : step === 0 ? prog : 0, step > 1 ? 1 : step === 1 ? prog : 0];
  const formed = easeOutCubic((done[0] + done[1]) * 0.5);

  ctx.save();
  // Mat shadow
  const baseY = cy + sil.body.maxY * size * sy;
  const sh = ctx.createRadialGradient(cx, baseY, size * 0.02, cx, baseY, size * 0.24);
  sh.addColorStop(0, 'rgba(38, 20, 8, 0.3)');
  sh.addColorStop(1, 'rgba(38, 20, 8, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, size * 0.24, size * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!tinted) {
    // Sprite still streaming: show a soft dough mound in the clay colour
    ctx.fillStyle = clayHex;
    ctx.beginPath();
    ctx.ellipse(cx, cy - size * 0.05, size * 0.22, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Build the morphing clay frame on a reusable scratch buffer
  const ds = getDeviceScale(ctx);
  const S = Math.max(192, Math.min(768, Math.ceil((size * ds) / 32) * 32));
  if (!sculptScratch) sculptScratch = createScratchCanvas(S, S);
  const sc = sculptScratch;
  const sctx = sc?.getContext('2d');
  const wobble = activeDrag ? Math.sin(timeSec * 14) * 0.012 : 0;
  if (sc && sctx) {
    if (sc.width !== S || sc.height !== S) {
      sc.width = S;
      sc.height = S;
    }
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalCompositeOperation = 'source-over';
    sctx.clearRect(0, 0, S, S);
    sctx.drawImage(tinted, 0, 0, S, S);
    const toS = (x: number, y: number) => ({ x: (x + 0.5) * S, y: (y + 0.5) * S });

    for (let k = 0; k < 2; k += 1) {
      const stroke = guide.strokes[k];
      const remaining = 1 - done[k];
      if (remaining <= 0.001) continue;
      const boxPts = stroke.points.map(([x, y]) => ({ x, y }));
      const samples = resamplePolyline(boxPts, 10);
      const rad = stroke.radius * S;
      if (stroke.kind === 'pull' || stroke.kind === 'spread') {
        // Feature not yet pulled out: soft-erase the remaining tip portion of the path
        sctx.globalCompositeOperation = 'destination-out';
        const fromIdx = Math.floor((1 - remaining) * (samples.length - 1));
        for (let i = Math.max(2, fromIdx); i < samples.length; i += 1) {
          const p = toS(samples[i].x, samples[i].y);
          const g = sctx.createRadialGradient(p.x, p.y, rad * 0.2, p.x, p.y, rad * 1.15);
          g.addColorStop(0, `rgba(0, 0, 0, ${(0.95 * remaining).toFixed(3)})`);
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          sctx.fillStyle = g;
          sctx.beginPath();
          sctx.arc(p.x, p.y, rad * 1.15, 0, Math.PI * 2);
          sctx.fill();
        }
        // Dough lump at the base that feeds the feature
        sctx.globalCompositeOperation = 'source-over';
        const base = toS(samples[1].x, samples[1].y);
        const lr = rad * (0.45 + remaining * 0.25);
        const lg = sctx.createRadialGradient(base.x - lr * 0.3, base.y - lr * 0.35, lr * 0.08, base.x, base.y, lr);
        lg.addColorStop(0, interpolateHex(clayHex, '#FFFFFF', 0.28));
        lg.addColorStop(0.6, clayHex);
        lg.addColorStop(1, interpolateHex(clayHex, '#4A2E14', 0.22));
        sctx.globalAlpha = 0.92 * remaining;
        sctx.fillStyle = lg;
        sctx.beginPath();
        sctx.arc(base.x, base.y, lr, 0, Math.PI * 2);
        sctx.fill();
        sctx.globalAlpha = 1;
      } else {
        // Surface detail not yet traced: smooth unsculpted dough over the remaining path
        sctx.globalCompositeOperation = 'source-atop';
        const fromIdx = Math.floor((1 - remaining) * (samples.length - 1));
        for (let i = fromIdx; i < samples.length; i += 1) {
          const p = toS(samples[i].x, samples[i].y);
          const g = sctx.createRadialGradient(p.x, p.y, rad * 0.1, p.x, p.y, rad * 1.1);
          g.addColorStop(0, clayHex);
          g.addColorStop(1, `${clayHex}00`);
          sctx.globalAlpha = 0.82 * remaining;
          sctx.fillStyle = g;
          sctx.beginPath();
          sctx.arc(p.x, p.y, rad * 1.1, 0, Math.PI * 2);
          sctx.fill();
        }
        sctx.globalAlpha = 1;
      }
    }
    sctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wobble);
    const breathe = 1 + (1 - formed) * 0.025 * Math.sin(timeSec * 3);
    ctx.scale(sx * breathe, sy * (2 - breathe));
    ctx.drawImage(sc, -size * 0.5, -size * 0.5, size, size);
    ctx.restore();
  }

  // Elastic dough bridge from the active stroke start toward the pointer
  if (step < 2) {
    const stroke = guide.strokes[step];
    const pts = strokePointsCanvas(stroke, placement, sx, sy);
    const start = pts[0];
    if (activeDrag) {
      const dx = activeDrag.x - start.x;
      const dy = activeDrag.y - start.y;
      const len = Math.hypot(dx, dy);
      const maxLen = size * 0.26;
      const k = len > maxLen ? maxLen / len : 1;
      const ex = start.x + dx * k;
      const ey = start.y + dy * k;
      const w0 = stroke.radius * size * 0.9;
      const w1 = w0 * Math.max(0.25, 1 - (len * k) / maxLen) * 0.6;
      const nx = len > 0 ? -dy / len : 0;
      const ny = len > 0 ? dx / len : 0;
      ctx.save();
      const bg = ctx.createLinearGradient(start.x, start.y, ex, ey);
      bg.addColorStop(0, clayHex);
      bg.addColorStop(1, interpolateHex(clayHex, '#FFFFFF', 0.25));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(start.x + nx * w0, start.y + ny * w0);
      ctx.quadraticCurveTo((start.x + ex) * 0.5 + nx * w1 * 0.6, (start.y + ey) * 0.5 + ny * w1 * 0.6, ex + nx * w1, ey + ny * w1);
      ctx.arc(ex, ey, w1, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI);
      ctx.quadraticCurveTo((start.x + ex) * 0.5 - nx * w1 * 0.6, (start.y + ey) * 0.5 - ny * w1 * 0.6, start.x - nx * w0, start.y - ny * w0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = Math.max(1.2, w1 * 0.35);
      ctx.beginPath();
      ctx.moveTo(start.x + nx * w0 * 0.4, start.y + ny * w0 * 0.4);
      ctx.lineTo(ex + nx * w1 * 0.3, ey + ny * w1 * 0.3);
      ctx.stroke();
      ctx.restore();
    }

    // Glowing guide arrow
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceSmoothPath(ctx, pts);
    ctx.strokeStyle = 'rgba(253, 186, 73, 0.32)';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.setLineDash([9, 9]);
    ctx.lineDashOffset = -timeSec * 42;
    ctx.strokeStyle = 'rgba(255, 252, 240, 0.95)';
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.setLineDash([]);
    if (prog > 0.01) {
      const done01 = resamplePolyline(pts, 24);
      const upto = Math.max(2, Math.round(prog * (done01.length - 1)) + 1);
      traceSmoothPath(ctx, done01.slice(0, upto));
      ctx.shadowColor = 'rgba(253, 186, 73, 0.9)';
      ctx.shadowBlur = 10 * ds;
      ctx.strokeStyle = '#FDBA49';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // Arrowhead
    const a = pts[pts.length - 2];
    const b = pts[pts.length - 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const ah = 11 + 2 * Math.sin(timeSec * 6);
    ctx.fillStyle = '#C93B2B';
    ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(ang) * ah, b.y + Math.sin(ang) * ah);
    ctx.lineTo(b.x + Math.cos(ang + 2.5) * ah, b.y + Math.sin(ang + 2.5) * ah);
    ctx.lineTo(b.x + Math.cos(ang - 2.5) * ah, b.y + Math.sin(ang - 2.5) * ah);
    ctx.closePath();
    ctx.fill();

    // Start beacon (pulsing) + end beacon (rotating dashed ring)
    const pulse = (timeSec * 1.4) % 1;
    ctx.strokeStyle = `rgba(201, 59, 43, ${(1 - pulse) * 0.8})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(start.x, start.y, 10 + pulse * 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#C93B2B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(start.x, start.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = timeSec * 18;
    ctx.strokeStyle = prog >= 0.98 ? '#059669' : '#FDBA49';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 15 + Math.sin(timeSec * 4) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghost fingertip demo while idle
    if (!activeDrag && prog < 0.02) {
      const demo = resamplePolyline(pts, 30);
      const t = (timeSec * 0.55) % 1.25;
      if (t <= 1) {
        const idx = Math.min(demo.length - 1, Math.floor(t * (demo.length - 1)));
        for (let j = Math.max(0, idx - 6); j <= idx; j += 1) {
          const fade = (j - (idx - 6)) / 6;
          ctx.fillStyle = `rgba(255, 253, 246, ${(0.5 * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(demo[j].x, demo[j].y, 3 + fade * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFFDF8';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(demo[idx].x, demo[idx].y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Completed-stroke sparkles
  for (let k = 0; k < Math.min(step, 2); k += 1) {
    const pts = strokePointsCanvas(guide.strokes[k], placement, sx, sy);
    const end = pts[pts.length - 1];
    const tw = 0.5 + 0.5 * Math.sin(timeSec * 4 + k * 2);
    const r = 5 + tw * 4;
    ctx.fillStyle = `rgba(253, 224, 120, ${(0.55 + tw * 0.4).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(end.x, end.y - r * 1.6);
    ctx.quadraticCurveTo(end.x, end.y, end.x + r * 1.6, end.y);
    ctx.quadraticCurveTo(end.x, end.y, end.x, end.y + r * 1.6);
    ctx.quadraticCurveTo(end.x, end.y, end.x - r * 1.6, end.y);
    ctx.quadraticCurveTo(end.x, end.y, end.x, end.y - r * 1.6);
    ctx.fill();
  }

  // Finished: one gentle shine sweep across the figure
  if (step >= 2) {
    const sweep = (timeSec * 0.5) % 1.6;
    if (sweep < 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const x = cx + (sweep - 0.5) * size * 0.9;
      const g = ctx.createLinearGradient(x - size * 0.08, 0, x + size * 0.08, 0);
      g.addColorStop(0, 'rgba(255, 250, 230, 0)');
      g.addColorStop(0.5, 'rgba(255, 250, 230, 0.32)');
      g.addColorStop(1, 'rgba(255, 250, 230, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy - size * 0.1, size * 0.3, size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Convenience: exact socket for a drag (same as `computeAccessorySocketCanvasPos`). */
export { computeAccessorySocketCanvasPos };
export { renderKneadBench, renderParticles, renderPointerTrail, getPigmentMeta };
export type { ClaySimState, CanvasRect };
