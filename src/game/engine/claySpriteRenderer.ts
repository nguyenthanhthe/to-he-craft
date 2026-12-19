/**
 * Hybrid Studio Clay Sprite + Tactile 2.5D Physics Renderer (`src/game/engine/claySpriteRenderer.ts`).
 *
 * Combines:
 *  1. Real Nano Banana handcrafted workbench scene (`stall-workbench.webp`) & sculpted ivory
 *     rice-dough Tò He cutouts (`clay-carp`, `clay-lotus`, `clay-dragon`, `clay-cat`,
 *     `clay-dragonfly`, `clay-rabbit`, `clay-raw-dough`) — zero programmer-art circle figurines!
 *  2. Luminance-preserving real-time clay tinting (`multiply` + warm ceramic highlight lift)
 *     clipped strictly to the clay figurine body while preserving the natural bamboo skewer
 *     and crimson "tò te" whistle at the base of the stick!
 *  3. Interactive soft-body 16-node swirling dough kneading (`renderKneadBench`), bamboo-comb
 *     carved grooves, cultural accessories, pointer dust trails, and celebration petals/notes!
 */
import type { ClaySimState } from '@/atelier/engine/clayPhysics';
import type {
  AccessoryId,
  FaceId,
  FigurineDNA,
  FolkBaseId,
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
  mixPigments,
} from '@/atelier/engine/pigmentRecipes';

type ClaySpriteKey =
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

const imageCache = new Map<string, HTMLImageElement>();
const tintedSpriteCache = new Map<string, HTMLCanvasElement>();
const MAX_TINT_CACHE = 40;

/** Preload all real Nano Banana WebP game sprites so canvas swaps happen in 0ms. */
export function preloadGameSprites(onAnyLoaded?: () => void): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const src of Object.values(SPRITE_PATHS)) {
    if (imageCache.has(src)) continue;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      onAnyLoaded?.();
    };
    img.src = src;
    imageCache.set(src, img);
  }
}

/** Await a single figurine sprite (+ optional workbench) with bounded timeout for postcard export. */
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
): Promise<void> {
  const keys: ClaySpriteKey[] = [dna.baseId, 'workbench'];
  if (dna.accId !== 'none') {
    keys.push(`acc-${dna.accId}` as ClaySpriteKey);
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

/**
 * Draw real Nano Banana cozy wooden table & braided bamboo tray (`stall-workbench.webp`)
 * aspect-filled cleanly inside the canvas with gentle golden dust motes.
 */
export function renderIllustratedWorkbench(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
): void {
  ctx.save();
  const bg = getReadyImage('workbench');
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
  } else {
    // Warm honey-teak fallback while WebP streams in (<100ms)
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 20, width * 0.5, height * 0.5, Math.max(width, height) * 0.7);
    grad.addColorStop(0, '#F3DFB4');
    grad.addColorStop(0.58, '#DFBE86');
    grad.addColorStop(1, '#8D5A2B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Gentle golden sunlight flour motes drifting softly
  if (timeSec > 0) {
    for (let i = 0; i < 10; i += 1) {
      const px = ((i * 197 + 41) % 86 + 7) * 0.01 * width;
      const py = ((i * 131 + 29) % 82 + 9) * 0.01 * height;
      const dx = Math.sin(timeSec * 0.7 + i * 1.4) * 4;
      const dy = Math.cos(timeSec * 0.55 + i * 1.2) * 2.8;
      const alpha = 0.28 + 0.25 * (0.5 + 0.5 * Math.sin(timeSec * 1.6 + i * 2.1));
      ctx.fillStyle = `rgba(255, 248, 224, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px + dx, py + dy, 1.3 + (i % 3) * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Create a cached, luminance-preserving Folk Clay pigment-tinted clay cutout from the
 * cream-ivory Nano Banana figurine sprite. Preserves the natural bamboo skewer & red
 * whistle on the lower 24% of the sprite untouched!
 */
function getTintedClaySprite(
  baseId: FolkBaseId,
  tintHex: string,
  highlightHex: string,
  isRawWhite: boolean,
): HTMLCanvasElement | null {
  const srcImg = getReadyImage(baseId);
  if (!srcImg) return null;

  const key = `${baseId}:${isRawWhite ? 'raw' : tintHex}`;
  const cached = tintedSpriteCache.get(key);
  if (cached) return cached;

  const size = 480;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  // 1. Draw the original sculpted clay sprite
  octx.drawImage(srcImg, 0, 0, size, size);

  if (!isRawWhite) {
    // 2. Build clay-body tint layer on a scratch canvas so the lower bamboo stick + red whistle stay pristine!
    const tint = document.createElement('canvas');
    tint.width = size;
    tint.height = size;
    const tctx = tint.getContext('2d');
    if (tctx) {
      tctx.drawImage(srcImg, 0, 0, size, size);
      // Multiply clay pigment onto sculpted cream clay -> preserves every 3D scale shadow & dimple!
      tctx.globalCompositeOperation = 'multiply';
      tctx.fillStyle = tintHex;
      tctx.fillRect(0, 0, size, size);

      // Subtle glossy subsurface highlight boost so dark dyes still look rich & handmade
      tctx.globalCompositeOperation = 'soft-light';
      tctx.fillStyle = highlightHex;
      tctx.globalAlpha = 0.32;
      tctx.fillRect(0, 0, size, size);

      // Restore crisp original alpha cutout
      tctx.globalAlpha = 1;
      tctx.globalCompositeOperation = 'destination-in';
      tctx.drawImage(srcImg, 0, 0, size, size);

      // Feather mask so the bottom bamboo stick & crimson "tò te" whistle keep original natural colors
      const stickY =
        baseId === 'dragonfly'
          ? size * 0.68
          : baseId === 'buffalo' || baseId === 'monkey'
            ? size * 0.62
            : baseId === 'teu'
              ? size * 0.69
              : size * 0.74;
      const maskGrad = tctx.createLinearGradient(0, stickY - 26, 0, stickY + 12);
      maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.globalCompositeOperation = 'destination-in';
      tctx.fillStyle = maskGrad;
      tctx.fillRect(0, 0, size, size);

      // Composite tinted clay body over original base (leaving bamboo stick + red whistle untouched)
      octx.save();
      octx.globalAlpha = 0.92;
      octx.drawImage(tint, 0, 0);
      octx.restore();
    }
  }

  if (tintedSpriteCache.size >= MAX_TINT_CACHE) {
    const oldest = tintedSpriteCache.keys().next().value;
    if (oldest) tintedSpriteCache.delete(oldest);
  }
  tintedSpriteCache.set(key, off);
  return off;
}

/** Render handcrafted Nano Banana clay cultural accessory overlaid snugly on the figurine. */
function drawCulturalAccessoryOverlay(
  ctx: CanvasRenderingContext2D,
  accId: AccessoryId,
  baseId: FolkBaseId,
  cx: number,
  cy: number,
  size: number,
): void {
  if (accId === 'none') return;
  ctx.save();
  const hatYOffset =
    baseId === 'rabbit'
      ? -0.35
      : baseId === 'dragonfly'
        ? -0.31
        : baseId === 'lotus'
          ? -0.3
          : baseId === 'phoenix'
            ? -0.41
            : baseId === 'buffalo'
              ? -0.39
              : baseId === 'teu'
                ? -0.4
                : baseId === 'monkey'
                  ? -0.4
                  : -0.34;
  const hatY = cy + size * hatYOffset;

  // Prefer genuine Nano Banana sculpted rice-dough clay accessory WebP cutouts!
  const propKey = `acc-${accId}` as ClaySpriteKey;
  const propImg = getReadyImage(propKey);
  if (propImg) {
    let px = cx;
    let py = hatY;
    let pw = size * 0.44;
    let rot = 0;

    if (accId === 'nonla') {
      pw = size * 0.48;
      py = hatY - size * 0.03;
    } else if (accId === 'hanbok') {
      pw = size * 0.28;
      py = hatY - size * 0.05;
    } else if (accId === 'beret') {
      pw = size * 0.36;
      px = cx - size * 0.015;
      py = hatY - size * 0.035;
      rot = -0.06;
    } else if (accId === 'ushanka') {
      pw = size * 0.4;
      py = hatY - size * 0.01;
    } else if (accId === 'sensu') {
      pw = size * 0.34;
      px = cx + size * 0.27;
      py = cy - size * 0.07;
      rot = 0.26;
    } else if (accId === 'lantern') {
      pw = size * 0.3;
      px = cx + size * 0.29;
      py = cy - size * 0.02;
      // Warm amber lantern glow behind the clay festival lantern
      const glow = ctx.createRadialGradient(px, py, pw * 0.08, px, py, pw * 0.72);
      glow.addColorStop(0, 'rgba(253, 186, 73, 0.58)');
      glow.addColorStop(1, 'rgba(253, 186, 73, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, pw * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(px, py);
    if (rot !== 0) ctx.rotate(rot);
    ctx.shadowColor = 'rgba(28, 14, 5, 0.34)';
    ctx.shadowBlur = Math.max(4, size * 0.024);
    ctx.shadowOffsetY = Math.max(2, size * 0.01);
    ctx.drawImage(propImg, -pw * 0.5, -pw * 0.5, pw, pw);
    ctx.restore();
    return;
  }

  if (accId === 'nonla') {
    const w = size * 0.44;
    const h = size * 0.21;
    // Soft shadow under conical hat brim
    ctx.fillStyle = 'rgba(42, 22, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, hatY + h * 0.22, w * 0.48, h * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handwoven golden palm-leaf cone
    const coneGrad = ctx.createLinearGradient(cx - w * 0.5, hatY - h, cx + w * 0.5, hatY + h * 0.2);
    coneGrad.addColorStop(0, '#FAF0D0');
    coneGrad.addColorStop(0.55, '#DFBC74');
    coneGrad.addColorStop(1, '#A97834');
    ctx.beginPath();
    ctx.moveTo(cx, hatY - h * 0.85);
    ctx.lineTo(cx + w * 0.52, hatY + h * 0.18);
    ctx.quadraticCurveTo(cx, hatY + h * 0.34, cx - w * 0.52, hatY + h * 0.18);
    ctx.closePath();
    ctx.fillStyle = coneGrad;
    ctx.fill();
    ctx.strokeStyle = '#784E1B';
    ctx.lineWidth = Math.max(1.5, size * 0.007);
    ctx.stroke();

    // Bamboo rib rings (vành nón) + crimson top knot + silk side bow
    ctx.strokeStyle = 'rgba(120, 78, 27, 0.38)';
    ctx.lineWidth = Math.max(1, size * 0.004);
    for (const frac of [0.38, 0.66]) {
      const rw = w * 0.5 * frac;
      const ry = hatY - h * 0.85 + h * 1.02 * frac;
      ctx.beginPath();
      ctx.moveTo(cx - rw, ry);
      ctx.quadraticCurveTo(cx, ry + h * 0.08 * frac, cx + rw, ry);
      ctx.stroke();
    }
    ctx.fillStyle = '#C93B2B';
    ctx.beginPath();
    ctx.arc(cx, hatY - h * 0.82, size * 0.018, 0, Math.PI * 2);
    ctx.fill();
    // Delicate red silk strap bow tucked on right brim
    ctx.strokeStyle = '#C93B2B';
    ctx.lineWidth = Math.max(2, size * 0.01);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.34, hatY + h * 0.19);
    ctx.quadraticCurveTo(cx + w * 0.44, hatY + h * 0.42, cx + w * 0.37, hatY + h * 0.54);
    ctx.stroke();
  } else if (accId === 'beret') {
    ctx.translate(cx - size * 0.02, hatY - size * 0.01);
    ctx.rotate(-0.16);
    const g = ctx.createRadialGradient(-size * 0.06, -size * 0.04, 4, 0, 0, size * 0.22);
    g.addColorStop(0, '#60A5FA');
    g.addColorStop(0.55, '#1D4ED8');
    g.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.19, size * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = Math.max(1.5, size * 0.007);
    ctx.stroke();
    // Beret stem
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.075);
    ctx.quadraticCurveTo(size * 0.03, -size * 0.12, size * 0.055, -size * 0.105);
    ctx.stroke();
  } else if (accId === 'hanbok') {
    const r = size * 0.075;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(cx, hatY - r * 0.1, r * 1.15, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDBA49';
    ctx.lineWidth = Math.max(1.6, size * 0.007);
    ctx.stroke();
    // Three jeweled beads (Jokduri ornaments)
    const gems = [
      { dx: 0, dy: -r * 0.2, c: '#E11D48' },
      { dx: -r * 0.52, dy: r * 0.05, c: '#10B981' },
      { dx: r * 0.52, dy: r * 0.05, c: '#38BDF8' },
    ];
    for (const gm of gems) {
      ctx.fillStyle = gm.c;
      ctx.beginPath();
      ctx.arc(cx + gm.dx, hatY + gm.dy, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (accId === 'ushanka') {
    const rw = size * 0.18;
    const rh = size * 0.11;
    // Fur crown
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(cx - rw, hatY - rh * 0.65, rw * 2, rh * 1.15, rh * 0.5);
    ctx.fill();
    // Fluffy cream front fur trim & earflaps
    ctx.fillStyle = '#F6EBD8';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = Math.max(1.4, size * 0.006);
    ctx.beginPath();
    ctx.roundRect(cx - rw * 0.85, hatY - rh * 0.45, rw * 1.7, rh * 0.72, rh * 0.3);
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(cx + side * rw * 0.86 - rw * 0.22, hatY - rh * 0.05, rw * 0.44, rh * 0.9, rw * 0.18);
      ctx.fill();
    }
    // Golden star emblem
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(cx, hatY - rh * 0.1, size * 0.022, 0, Math.PI * 2);
    ctx.fill();
  } else if (accId === 'sensu') {
    const fx = cx + size * 0.27;
    const fy = cy - size * 0.05;
    ctx.translate(fx, fy);
    ctx.rotate(0.45);
    const fr = size * 0.16;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fr, -Math.PI * 0.84, -Math.PI * 0.16);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF5';
    ctx.fill();
    ctx.strokeStyle = '#9A6327';
    ctx.lineWidth = Math.max(1.5, size * 0.006);
    ctx.stroke();
    // Crimson sun motif
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(0, -fr * 0.56, fr * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (accId === 'lantern') {
    const lx = cx + size * 0.29;
    const ly = cy - size * 0.02;
    const lr = size * 0.092;
    // Warm glow halo
    const glow = ctx.createRadialGradient(lx, ly, lr * 0.2, lx, ly, lr * 1.9);
    glow.addColorStop(0, 'rgba(253, 186, 73, 0.55)');
    glow.addColorStop(1, 'rgba(253, 186, 73, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, lr * 1.9, 0, Math.PI * 2);
    ctx.fill();
    // Lantern globe
    const lg = ctx.createRadialGradient(lx - lr * 0.25, ly - lr * 0.25, lr * 0.15, lx, ly, lr);
    lg.addColorStop(0, '#FF8A7A');
    lg.addColorStop(0.55, '#D92B3A');
    lg.addColorStop(1, '#8F1922');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lr, lr * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gold caps & tassel
    ctx.fillStyle = '#F2A922';
    ctx.fillRect(lx - lr * 0.42, ly - lr * 0.94, lr * 0.84, lr * 0.22);
    ctx.fillRect(lx - lr * 0.42, ly + lr * 0.72, lr * 0.84, lr * 0.22);
    ctx.strokeStyle = '#D92B3A';
    ctx.lineWidth = Math.max(2, size * 0.008);
    ctx.beginPath();
    ctx.moveTo(lx, ly + lr * 0.94);
    ctx.lineTo(lx, ly + lr * 1.45);
    ctx.stroke();
  }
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

/** Render Step 1 raw steamed white rice dough + bamboo comb + red whistle cutout on the bamboo mat. */
export function renderIllustratedRawDough(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  timeSec: number,
  whistlePulse: number,
): void {
  const img = getReadyImage('raw-dough');
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const size = Math.min(rect.w, rect.h) * 0.78;
  const breathe = 1 + Math.sin(timeSec * 2.2) * 0.018;

  ctx.save();
  // Grounded soft shadow on woven bamboo tray
  const sh = ctx.createRadialGradient(cx, cy + size * 0.25, size * 0.06, cx, cy + size * 0.25, size * 0.42);
  sh.addColorStop(0, 'rgba(42, 22, 8, 0.28)');
  sh.addColorStop(1, 'rgba(42, 22, 8, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.25, size * 0.42, size * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (img) {
    ctx.translate(cx, cy);
    ctx.scale(breathe, breathe);
    ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
  }

  // Animated crimson soundwaves when the player taps the whistle
  if (whistlePulse > 0.02) {
    for (let r = 0; r < 2; r += 1) {
      const rad = size * (0.12 + (1 - whistlePulse) * 0.24 + r * 0.08);
      ctx.strokeStyle = `rgba(201, 59, 43, ${(whistlePulse * 0.75).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx + size * 0.16, cy + size * 0.12, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Render the real Nano Banana sculpted Tò He figurine on the bamboo tray, dynamically tinted
 * with Folk Clay natural dyes, elastic squash-and-stretch, comb carvings, and cultural accessories!
 */
export function renderIllustratedFigurine(
  ctx: CanvasRenderingContext2D,
  dna: FigurineDNA,
  rect: CanvasRect,
  anim: {
    timeSec: number;
    bounce?: number;
    wobble?: number;
    whistlePulse?: number;
    glaze?: boolean;
  },
): void {
  const isRawWhite = dna.p1 === 'rice' && dna.p2 === 'rice';
  const blend = mixPigments(dna.p1, dna.p2, Math.max(0.55, dna.mix / 100));
  const tinted = getTintedClaySprite(dna.baseId, blend.hex, blend.highlightHex, isRawWhite);

  if (!tinted) {
    renderFallbackVectorFigurine(ctx, dna, rect, anim);
    return;
  }

  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const baseSize = Math.min(rect.w, rect.h) * 0.84;

  const bounce = anim.bounce ?? 0;
  const wobble = anim.wobble ?? 0;
  const whistlePulse = anim.whistlePulse ?? 0;

  const userSquash = 1 + (dna.squash / 100) * 0.42;
  const idleSway = Math.sin(anim.timeSec * 2.1) * 0.022;
  const sx = userSquash * (1 + bounce * 0.14 + Math.sin(wobble * 12) * wobble * 0.08);
  const sy = (1 / Math.sqrt(userSquash)) * (1 - bounce * 0.1);
  const liftY = -Math.abs(Math.sin(bounce * Math.PI)) * baseSize * 0.07;

  ctx.save();
  // Soft warm drop shadow on bamboo mat
  const sh = ctx.createRadialGradient(cx, cy + baseSize * 0.41, baseSize * 0.04, cx, cy + baseSize * 0.41, baseSize * 0.25);
  sh.addColorStop(0, 'rgba(38, 20, 8, 0.34)');
  sh.addColorStop(1, 'rgba(38, 20, 8, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(cx, cy + baseSize * 0.41, baseSize * 0.24, baseSize * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy + liftY);
  ctx.rotate(idleSway);
  ctx.scale(sx, sy);

  // Real handcrafted sculpted clay sprite!
  ctx.drawImage(tinted, -baseSize * 0.5, -baseSize * 0.5, baseSize, baseSize);

  // Optional Marble Swirl highlight ribbon (when mixing 2 distinct dyes before 100%) or Festival Glaze Shimmer!
  if (anim.glaze || (dna.p1 !== dna.p2 && dna.mix > 10 && dna.mix < 95)) {
    const p2Meta = getPigmentMeta(dna.p2);
    ctx.save();
    const sparkleCount = anim.glaze ? 7 : 4;
    for (let i = 0; i < sparkleCount; i += 1) {
      const ang = anim.timeSec * (anim.glaze ? 1.8 : 0.9) + i * ((Math.PI * 2) / sparkleCount);
      const rad = baseSize * (0.14 + (i % 3) * 0.08);
      const sxp = Math.cos(ang) * rad;
      const syp = -baseSize * 0.08 + Math.sin(ang * 1.2) * rad * 0.7;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(anim.timeSec * 3.2 + i * 1.4));
      const sr = baseSize * (anim.glaze ? 0.022 : 0.015) * pulse;
      ctx.fillStyle = anim.glaze
        ? `rgba(255, 240, 175, ${(0.85 * pulse).toFixed(2)})`
        : p2Meta.highlightHex;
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

  // Carved bamboo-comb grooves over the clay belly
  if (dna.grooves.length > 0) {
    const gBox = baseSize * 0.54;
    const gx0 = -gBox * 0.5;
    const gy0 = -gBox * 0.52;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [x0, y0, x1, y1] of dna.grooves) {
      const px0 = gx0 + (x0 / 255) * gBox;
      const py0 = gy0 + (y0 / 255) * gBox;
      const px1 = gx0 + (x1 / 255) * gBox;
      const py1 = gy0 + (y1 / 255) * gBox;
      for (const offset of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(px0, py0 + offset);
        ctx.lineTo(px1, py1 + offset);
        ctx.strokeStyle = 'rgba(42, 22, 8, 0.32)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px0, py0 + offset + 1.4);
        ctx.lineTo(px1, py1 + offset + 1.4);
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.48)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Cultural accessory + expression charm
  drawCulturalAccessoryOverlay(ctx, dna.accId, dna.baseId, 0, 0, baseSize);
  drawExpressionCharm(ctx, dna.faceId, 0, 0, baseSize, anim.timeSec);

  // Animated crimson soundwaves around the real "tò te" whistle near stick base
  if (whistlePulse > 0.02) {
    const wy = baseSize * 0.34;
    for (const side of [-1, 1]) {
      for (let ring = 0; ring < 2; ring += 1) {
        const rad = baseSize * (0.09 + (1 - whistlePulse) * 0.14 + ring * 0.055);
        ctx.strokeStyle = ring === 0
          ? `rgba(201, 59, 43, ${(whistlePulse * 0.8).toFixed(3)})`
          : `rgba(253, 186, 73, ${(whistlePulse * 0.72).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(side * baseSize * 0.06, wy, rad, side > 0 ? -0.6 : Math.PI - 0.6, side > 0 ? 0.6 : Math.PI + 0.6);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export { renderKneadBench, renderParticles, renderPointerTrail, getPigmentMeta };
export type { ClaySimState, CanvasRect };
