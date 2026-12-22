/**
 * Shared Pure HTML5 Canvas 2.5D Subsurface Clay Renderer.
 * Zero React dependencies — renders identically across:
 *   1. Interactive `/` Clay Bench (Step 2 kneading & Step 3/4 sculpting)
 *   2. Offscreen `1080x1350` PNG Souvenir Postcard exporter
 *   3. `/stage` 16:9 Auditorium Projector "Mẹt Tò He" Bamboo Tray
 */
import type { ClaySimState } from './clayPhysics';
import {
  mulberry32,
  type AccessoryId,
  type FaceId,
  type FigurineDNA,
  type FolkBaseId,
} from './figurineDna';
import {
  getPigmentMeta,
  interpolateHex,
  isDarkClayHex,
  mixPigments,
  type PigmentBlendResult,
} from './pigmentRecipes';

export interface CanvasRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FigurineLayout {
  unit: number;
  cx: number;
  bodyCy: number;
  stickTopY: number;
  stickBottomY: number;
  whistleY: number;
  grooveBoxX: number;
  grooveBoxY: number;
  grooveBoxW: number;
  grooveBoxH: number;
}

/** Shared exact layout math so rendering, whistle tap hitbox, and comb carving align 1:1. */
export function getFigurineLayout(rect: CanvasRect): FigurineLayout {
  const unit = Math.min(rect.w * 0.66, rect.h * 0.37);
  const cx = rect.x + rect.w * 0.5;
  const bodyCy = rect.y + rect.h * 0.43;
  const stickTopY = bodyCy + unit * 0.25;
  const stickBottomY = rect.y + rect.h * 0.88;
  const whistleY = Math.min(stickBottomY - unit * 0.14, bodyCy + unit * 0.78);
  return {
    unit,
    cx,
    bodyCy,
    stickTopY,
    stickBottomY,
    whistleY,
    grooveBoxX: cx - unit * 0.44,
    grooveBoxY: bodyCy - unit * 0.44,
    grooveBoxW: unit * 0.88,
    grooveBoxH: unit * 0.88,
  };
}

export type BackdropVariant = 'workbench' | 'table';

export interface RawDoughLayout {
  unit: number;
  doughCx: number;
  doughCy: number;
  doughR: number;
  stickCx: number;
  stickTopY: number;
  stickBottomY: number;
  whistleX: number;
  whistleY: number;
  stickAngle: number;
}

/** Shared exact layout math for Step 1 raw rice-dough anticipation bench & whistle hitbox. */
export function getRawDoughLayout(rect: CanvasRect): RawDoughLayout {
  const unit = Math.min(rect.w * 0.58, rect.h * 0.36);
  const doughCx = rect.x + rect.w * 0.405;
  const doughCy = rect.y + rect.h * 0.515;
  const doughR = unit * 0.53;
  const stickCx = rect.x + rect.w * 0.68;
  const stickTopY = rect.y + rect.h * 0.21;
  const stickBottomY = rect.y + rect.h * 0.81;
  const stickAngle = 0.17;
  // Exact rotated world position of whistle mounted at 68% down the tilted bamboo stick
  const pivotY = (stickTopY + stickBottomY) * 0.5;
  const localWhistleY = stickTopY + (stickBottomY - stickTopY) * 0.67 - pivotY;
  const whistleX = stickCx - Math.sin(stickAngle) * localWhistleY;
  const whistleY = pivotY + Math.cos(stickAngle) * localWhistleY;

  return {
    unit,
    doughCx,
    doughCy,
    doughR,
    stickCx,
    stickTopY,
    stickBottomY,
    whistleX,
    whistleY,
    stickAngle,
  };
}

// Reusable scratch arrays for zero per-frame object allocations in buildClosedBlobPath.
const blobScratchX = new Float64Array(32);
const blobScratchY = new Float64Array(32);

// Offscreen cache for static handcrafted wood table + woven circular bamboo mat (0 per-frame pattern cost)
const backdropCache = new Map<string, HTMLCanvasElement>();
const MAX_BACKDROP_CACHE = 4;

export interface FigurineAnimState {
  /** Disables idle bamboo sway (useful for crisp exports or focused carving). */
  steady?: boolean;
  timeSec: number;
  bounce?: number;
  wobble?: number;
  whistlePulse?: number;
  /** Elastic squash-and-stretch offset driven by `triggerClaySnapPop` (`clayPhysics.ts`). */
  snapPop?: number;
  highlightComb?: boolean;
  /** Smooth 0..1 opacity for Step 3 comb intro shimmer cue (fades out gently after carving). */
  combCueAlpha?: number;
  /** Compact mode skips fine speckles when rendering dozens of mini figurines on `/stage`. */
  compact?: boolean;
}

interface ClayColorRamp {
  hex: string;
  highlightHex: string;
  shadowHex: string;
  rimHex: string;
}

function createClayGradient(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  blend: ClayColorRamp,
): CanvasGradient {
  const safeR = Math.max(4, r);
  const grad = ctx.createRadialGradient(
    cx - safeR * 0.32,
    cy - safeR * 0.34,
    safeR * 0.06,
    cx + safeR * 0.08,
    cy + safeR * 0.12,
    safeR * 1.12,
  );
  grad.addColorStop(0, blend.highlightHex);
  grad.addColorStop(0.54, blend.hex);
  grad.addColorStop(1, blend.shadowHex);
  return grad;
}

function drawClayEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  blend: ClayColorRamp,
  specular = true,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const r = Math.max(rx, ry);

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = createClayGradient(ctx, 0, 0, r, blend);
  ctx.fill();

  // Subtle subsurface rim lighting around sculpted clay contour
  ctx.lineWidth = Math.max(1, r * 0.045);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.stroke();

  if (specular) {
    ctx.beginPath();
    ctx.ellipse(-rx * 0.28, -ry * 0.3, rx * 0.3, ry * 0.16, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fill();
  }
  ctx.restore();
}

function drawClayContour(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  blend: ClayColorRamp,
  strokeScale = 0.042,
): void {
  ctx.fillStyle = createClayGradient(ctx, cx, cy, r, blend);
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * strokeScale);
  ctx.strokeStyle = 'rgba(54, 28, 12, 0.16)';
  ctx.stroke();
}

export function drawStaticBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  variant: BackdropVariant,
): void {
  ctx.save();

  // 1. Warm handcrafted jackfruit/teak wooden workbench planks
  const woodBase = ctx.createLinearGradient(0, 0, width, height);
  woodBase.addColorStop(0, '#E3C99F');
  woodBase.addColorStop(0.45, '#D2AE7D');
  woodBase.addColorStop(1, '#BC925C');
  ctx.fillStyle = woodBase;
  ctx.fillRect(0, 0, width, height);

  const plankH = Math.max(46, Math.min(76, Math.round(height / 8.5)));
  const rng = mulberry32(20260915);
  const plankCount = Math.ceil(height / plankH) + 1;

  for (let p = 0; p < plankCount; p += 1) {
    const py = p * plankH;
    const toneShift = (rng() - 0.5) * 0.08;
    ctx.fillStyle =
      toneShift >= 0
        ? `rgba(255, 245, 224, ${toneShift.toFixed(3)})`
        : `rgba(92, 56, 22, ${(-toneShift).toFixed(3)})`;
    ctx.fillRect(0, py, width, plankH);

    // Subtle handcrafted woodgrain fibers running along plank
    const grains = 4;
    for (let g = 0; g < grains; g += 1) {
      const gy = py + plankH * (0.16 + g * 0.22) + (rng() - 0.5) * 6;
      const amp = 2 + rng() * 5;
      const midX = width * (0.3 + rng() * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        midX * 0.55,
        gy - amp,
        midX * 1.15,
        gy + amp,
        width,
        gy + (rng() - 0.5) * 4,
      );
      ctx.strokeStyle =
        g % 2 === 0 ? 'rgba(104, 62, 24, 0.075)' : 'rgba(255, 246, 226, 0.07)';
      ctx.lineWidth = 1 + rng() * 1.4;
      ctx.stroke();
    }

    // Warm plank join groove + top chamfer highlight
    if (p > 0) {
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.strokeStyle = 'rgba(84, 48, 16, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, py + 1.4);
      ctx.lineTo(width, py + 1.4);
      ctx.strokeStyle = 'rgba(255, 244, 218, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // 2. Inlaid circular woven bamboo mat ("Mẹt Tre") + subtle corner Bát Tràng pigment dishes
  if (variant === 'workbench') {
    const cx = width * 0.5;
    const cy = height * 0.505;
    const matR = Math.min(width, height) * 0.455;

    // 2a. Delicate handcrafted ceramic botanical pigment dishes peeking artfully in the wood corners
    // strictly outside the circular bamboo mat (baked once into static cache = 0 per-frame cost).
    if (width >= 260 && height >= 220) {
      const drawCeramicPigmentDish = (
        dx: number,
        dy: number,
        outerR: number,
        pigmentHex: string,
        pigmentHi: string,
        pigmentShade: string,
        glazeRimHex: string,
      ) => {
        // Keep every dish cleanly outside the braided bamboo rim (zero clutter on tight viewports)
        if (Math.hypot(dx - cx, dy - cy) < matR + outerR * 0.45) return;
        ctx.save();
        // Grounded warm cast shadow on wood planks
        ctx.beginPath();
        ctx.arc(dx + outerR * 0.14, dy + outerR * 0.18, outerR * 1.06, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(54, 30, 10, 0.24)';
        ctx.fill();

        // Outer handcrafted Bát Tràng ceramic stoneware bowl
        const bowlGrad = ctx.createRadialGradient(
          dx - outerR * 0.3,
          dy - outerR * 0.3,
          outerR * 0.15,
          dx,
          dy,
          outerR,
        );
        bowlGrad.addColorStop(0, '#FFFDF8');
        bowlGrad.addColorStop(0.68, glazeRimHex);
        bowlGrad.addColorStop(1, '#9E8A6E');
        ctx.beginPath();
        ctx.arc(dx, dy, outerR, 0, Math.PI * 2);
        ctx.fillStyle = bowlGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 46, 20, 0.28)';
        ctx.lineWidth = Math.max(1.2, outerR * 0.055);
        ctx.stroke();

        // Inner glazed lip ring
        ctx.beginPath();
        ctx.arc(dx, dy, outerR * 0.79, 0, Math.PI * 2);
        ctx.fillStyle = '#EFE9DC';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 104, 70, 0.32)';
        ctx.lineWidth = Math.max(1, outerR * 0.035);
        ctx.stroke();

        // Soft mound of natural botanical rice-dough pigment inside the dish
        const pigGrad = ctx.createRadialGradient(
          dx - outerR * 0.18,
          dy - outerR * 0.2,
          outerR * 0.06,
          dx,
          dy,
          outerR * 0.66,
        );
        pigGrad.addColorStop(0, pigmentHi);
        pigGrad.addColorStop(0.62, pigmentHex);
        pigGrad.addColorStop(1, pigmentShade);
        ctx.beginPath();
        ctx.arc(dx, dy, outerR * 0.64, 0, Math.PI * 2);
        ctx.fillStyle = pigGrad;
        ctx.fill();

        // Specular ceramic glaze glint along upper-left rim
        ctx.beginPath();
        ctx.arc(dx, dy, outerR * 0.89, Math.PI * 1.05, Math.PI * 1.48);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = Math.max(1.4, outerR * 0.065);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      };

      const dishR = Math.max(22, Math.min(40, Math.min(width, height) * 0.072));
      // Top-right: Crimson Gấc pigment dish
      drawCeramicPigmentDish(
        width - dishR * 0.72,
        dishR * 0.74,
        dishR,
        '#E11D48',
        '#FB7185',
        '#9F1239',
        '#F4EFE4',
      );
      // Bottom-left: Golden Hoa Hòe pigment dish
      drawCeramicPigmentDish(
        dishR * 0.76,
        height - dishR * 0.72,
        dishR * 1.04,
        '#EAB308',
        '#FEF08A',
        '#A16207',
        '#F2ECE0',
      );
      // Bottom-right: Indigo Lá Chàm ceramic bowl balanced symmetrically with the other corner dishes
      drawCeramicPigmentDish(
        width - dishR * 0.74,
        height - dishR * 0.72,
        dishR * 0.96,
        '#059669',
        '#34D399',
        '#065F46',
        '#F0EAE0',
      );
    }

    // Grounded soft contact shadow under circular bamboo tray (zero ctx.filter overhead)
    const dropShadow = ctx.createRadialGradient(
      cx + matR * 0.025,
      cy + matR * 0.045,
      matR * 0.82,
      cx + matR * 0.025,
      cy + matR * 0.045,
      matR * 1.13,
    );
    dropShadow.addColorStop(0, 'rgba(54, 30, 10, 0.28)');
    dropShadow.addColorStop(0.55, 'rgba(54, 30, 10, 0.13)');
    dropShadow.addColorStop(1, 'rgba(54, 30, 10, 0)');
    ctx.beginPath();
    ctx.arc(cx + matR * 0.025, cy + matR * 0.045, matR * 1.13, 0, Math.PI * 2);
    ctx.fillStyle = dropShadow;
    ctx.fill();

    // Sun-bleached woven bamboo interior base
    const matGrad = ctx.createRadialGradient(
      cx - matR * 0.24,
      cy - matR * 0.26,
      matR * 0.06,
      cx,
      cy,
      matR,
    );
    matGrad.addColorStop(0, '#FDF9EE');
    matGrad.addColorStop(0.68, '#F3E7CA');
    matGrad.addColorStop(1, '#DFC593');
    ctx.beginPath();
    ctx.arc(cx, cy, matR, 0, Math.PI * 2);
    ctx.fillStyle = matGrad;
    ctx.fill();

    // Clipped diagonal herringbone / wicker bamboo strip weave inside the circular Mẹt Tre
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, matR * 0.965, 0, Math.PI * 2);
    ctx.clip();

    const strip = Math.max(13, Math.min(22, Math.round(matR / 15)));
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI * 0.25);

    const span = matR * 1.5;
    for (let y = -span; y <= span; y += strip) {
      const rowIdx = Math.round(y / strip);
      ctx.fillStyle =
        rowIdx % 2 === 0
          ? 'rgba(182, 136, 72, 0.095)'
          : 'rgba(255, 252, 244, 0.14)';
      ctx.fillRect(-span, y, span * 2, strip * 0.56);
    }
    for (let x = -span; x <= span; x += strip) {
      const colIdx = Math.round(x / strip);
      ctx.fillStyle =
        colIdx % 2 === 0
          ? 'rgba(154, 110, 52, 0.075)'
          : 'rgba(255, 252, 244, 0.11)';
      ctx.fillRect(x, -span, strip * 0.54, span * 2);
    }

    // Crisp woven strip borders for organic tactile wicker feel
    ctx.strokeStyle = 'rgba(138, 96, 44, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = -span; y <= span; y += strip) {
      ctx.moveTo(-span, y);
      ctx.lineTo(span, y);
    }
    for (let x = -span; x <= span; x += strip) {
      ctx.moveTo(x, -span);
      ctx.lineTo(x, span);
    }
    ctx.stroke();

    // Soft inner recessed shadow just inside the braided rim
    ctx.rotate(-Math.PI * 0.25);
    const rimInnerShade = ctx.createRadialGradient(0, 0, matR * 0.82, 0, 0, matR * 0.97);
    rimInnerShade.addColorStop(0, 'rgba(116, 72, 26, 0)');
    rimInnerShade.addColorStop(1, 'rgba(116, 72, 26, 0.18)');
    ctx.fillStyle = rimInnerShade;
    ctx.beginPath();
    ctx.arc(0, 0, matR * 0.97, 0, Math.PI * 2);
    ctx.fill();

    // Delicate center rice-flour dusting halo
    const flourDust = ctx.createRadialGradient(0, matR * 0.04, matR * 0.08, 0, matR * 0.04, matR * 0.62);
    flourDust.addColorStop(0, 'rgba(255, 254, 249, 0.42)');
    flourDust.addColorStop(1, 'rgba(255, 254, 249, 0)');
    ctx.fillStyle = flourDust;
    ctx.beginPath();
    ctx.arc(0, matR * 0.04, matR * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Braided cylindrical bamboo outer rim + rattan bindings
    const rimW = Math.max(8, matR * 0.046);
    ctx.beginPath();
    ctx.arc(cx, cy, matR, 0, Math.PI * 2);
    ctx.strokeStyle = '#9C6327';
    ctx.lineWidth = rimW;
    ctx.stroke();

    // Upper-left sunlit sheen on bamboo rim
    ctx.beginPath();
    ctx.arc(cx, cy, matR - rimW * 0.14, Math.PI * 0.88, Math.PI * 1.88);
    ctx.strokeStyle = 'rgba(246, 214, 152, 0.65)';
    ctx.lineWidth = rimW * 0.34;
    ctx.stroke();

    // Lower-right rim shadow depth
    ctx.beginPath();
    ctx.arc(cx, cy, matR + rimW * 0.14, -0.1, Math.PI * 0.86);
    ctx.strokeStyle = 'rgba(84, 46, 14, 0.42)';
    ctx.lineWidth = rimW * 0.3;
    ctx.stroke();

    // Hand-tied diagonal rattan binding wraps around rim
    const wraps = 36;
    ctx.strokeStyle = '#6E4114';
    ctx.lineWidth = Math.max(1.5, rimW * 0.18);
    ctx.lineCap = 'round';
    for (let i = 0; i < wraps; i += 1) {
      const a = (i / wraps) * Math.PI * 2;
      const rIn = matR - rimW * 0.46;
      const rOut = matR + rimW * 0.46;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a - 0.025) * rIn, cy + Math.sin(a - 0.025) * rIn);
      ctx.lineTo(cx + Math.cos(a + 0.025) * rOut, cy + Math.sin(a + 0.025) * rOut);
      ctx.stroke();
    }
  }

  // 3. Soft directional morning sunlight glow from upper-left
  const sunGrad = ctx.createRadialGradient(
    width * 0.24,
    height * 0.18,
    Math.min(width, height) * 0.05,
    width * 0.34,
    height * 0.32,
    Math.max(width, height) * 0.78,
  );
  sunGrad.addColorStop(0, 'rgba(255, 251, 236, 0.38)');
  sunGrad.addColorStop(0.55, 'rgba(255, 248, 226, 0.11)');
  sunGrad.addColorStop(1, 'rgba(255, 248, 226, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  // 4. Subtle warm ceramic edge vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.36,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.76,
  );
  vig.addColorStop(0, 'rgba(72, 42, 14, 0)');
  vig.addColorStop(0.76, 'rgba(72, 42, 14, 0.06)');
  vig.addColorStop(1, 'rgba(56, 32, 10, 0.24)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 5. Warm overhead craft-lamp pool (pre-baked into static backdrop for zero per-frame fill cost)
  const glowR = Math.min(width, height) * 0.42;
  const lamp = ctx.createRadialGradient(
    width * 0.48,
    height * 0.46,
    glowR * 0.08,
    width * 0.48,
    height * 0.46,
    glowR,
  );
  lamp.addColorStop(0, 'rgba(255, 253, 245, 0.3)');
  lamp.addColorStop(0.65, 'rgba(255, 250, 236, 0.08)');
  lamp.addColorStop(1, 'rgba(255, 250, 236, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

/**
 * Draw warm handcrafted wooden table framing an inlaid woven circular bamboo mat ("Mẹt Tre"),
 * cached cleanly on an offscreen canvas keyed by `(width, height, variant)` for rock-solid 60fps.
 */
export function renderBambooTrayBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  variant: BackdropVariant = 'workbench',
): void {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));

  ctx.save();
  if (typeof document !== 'undefined') {
    const maxDpr = safeW * safeH > 900_000 ? 1.5 : 2;
    const cacheDpr =
      typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, maxDpr) : 1;
    const dprKey = Math.round(cacheDpr * 10);
    const key = `${safeW}x${safeH}@${dprKey}:${variant}`;
    let cached = backdropCache.get(key);
    if (!cached) {
      cached = document.createElement('canvas');
      cached.width = Math.max(1, Math.round(safeW * cacheDpr));
      cached.height = Math.max(1, Math.round(safeH * cacheDpr));
      const offCtx = cached.getContext('2d');
      if (offCtx) {
        offCtx.setTransform(cacheDpr, 0, 0, cacheDpr, 0, 0);
        drawStaticBackdrop(offCtx, safeW, safeH, variant);
      }
      if (backdropCache.size >= MAX_BACKDROP_CACHE) {
        const oldestKey = backdropCache.keys().next().value;
        if (oldestKey) backdropCache.delete(oldestKey);
      }
      backdropCache.set(key, cached);
    }
    ctx.drawImage(cached, 0, 0, width, height);
  } else {
    drawStaticBackdrop(ctx, width, height, variant);
  }

  // Delicate floating rice-flour motes drifting gently in the warm sunlight (animated frames only)
  if (timeSec > 0) {
    for (let i = 0; i < 14; i += 1) {
      const px = ((i * 197 + 43) % 86 + 7) * 0.01 * width;
      const py = ((i * 131 + 29) % 84 + 8) * 0.01 * height;
      const driftX = Math.sin(timeSec * 0.65 + i * 1.4) * 3.8;
      const driftY = Math.cos(timeSec * 0.5 + i * 1.1) * 2.4;
      const twinkle = 0.34 + 0.26 * (0.5 + 0.5 * Math.sin(timeSec * 1.5 + i * 2.1));
      const r = 1.2 + (i % 3) * 0.65;
      ctx.fillStyle = `rgba(255, 253, 246, ${twinkle.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px + driftX, py + driftY, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Render Step 1 Raw Rice-Dough Anticipation Bench:
 * Freshly steamed white glutinous rice-dough mound + empty whittled bamboo stick
 * with crimson "tò te" whistle + wooden bamboo comb resting ready on the circular mat.
 */
export function renderRawDoughBench(
  ctx: CanvasRenderingContext2D,
  rect: CanvasRect,
  timeSec: number,
  opts: {
    bounce?: number;
    wobble?: number;
    whistlePulse?: number;
    sim?: ClaySimState;
  } = {},
): void {
  ctx.save();
  const layout = getRawDoughLayout(rect);
  const { unit, doughCx, doughCy, doughR, stickCx, stickTopY, stickBottomY, stickAngle } = layout;
  const bounce = opts.bounce ?? 0;
  const wobble = opts.wobble ?? 0;
  const whistlePulse = opts.whistlePulse ?? 0;

  // 1. Resting handcrafted bamboo comb ("lược tre") on lower-left mat rim
  ctx.save();
  ctx.translate(doughCx - doughR * 0.72, doughCy + doughR * 1.04);
  ctx.rotate(-0.34);
  const combW = unit * 0.56;
  const combH = unit * 0.2;
  // Soft shadow
  ctx.fillStyle = 'rgba(62, 36, 12, 0.14)';
  ctx.beginPath();
  ctx.roundRect(-combW * 0.5 + 3, -combH * 0.4 + 4, combW, combH * 0.9, combH * 0.28);
  ctx.fill();
  // Bamboo comb teeth
  ctx.strokeStyle = '#B87D34';
  ctx.lineWidth = Math.max(1.5, unit * 0.022);
  ctx.lineCap = 'round';
  const teeth = 8;
  for (let t = 0; t < teeth; t += 1) {
    const tx = -combW * 0.38 + (t / (teeth - 1)) * combW * 0.76;
    ctx.beginPath();
    ctx.moveTo(tx, -combH * 0.08);
    ctx.lineTo(tx, combH * 0.48);
    ctx.stroke();
  }
  // Curved bamboo comb spine
  const spineGrad = ctx.createLinearGradient(0, -combH * 0.48, 0, combH * 0.08);
  spineGrad.addColorStop(0, '#F5D99D');
  spineGrad.addColorStop(0.6, '#D49A48');
  spineGrad.addColorStop(1, '#9A6322');
  ctx.beginPath();
  ctx.roundRect(-combW * 0.48, -combH * 0.46, combW * 0.96, combH * 0.46, combH * 0.22);
  ctx.fillStyle = spineGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 54, 16, 0.35)';
  ctx.lineWidth = Math.max(1, unit * 0.012);
  ctx.stroke();
  ctx.restore();

  // 2. Soft dusted rice-flour cushion + warm inviting shimmer halo beneath raw rice-dough mound
  const shimmerPulse = 0.5 + 0.5 * Math.sin(timeSec * 2.1);
  const flourHalo = ctx.createRadialGradient(
    doughCx,
    doughCy + doughR * 0.14,
    doughR * 0.3,
    doughCx,
    doughCy + doughR * 0.14,
    doughR * (1.52 + shimmerPulse * 0.08),
  );
  flourHalo.addColorStop(0, 'rgba(255, 254, 248, 0.78)');
  flourHalo.addColorStop(0.55, 'rgba(254, 243, 199, 0.34)');
  flourHalo.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = flourHalo;
  ctx.beginPath();
  ctx.arc(doughCx, doughCy + doughR * 0.14, doughR * 1.62, 0, Math.PI * 2);
  ctx.fill();

  // Grounded soft shadow beneath steamed glutinous rice dough
  ctx.beginPath();
  ctx.ellipse(
    doughCx + doughR * 0.06,
    doughCy + doughR * 0.74,
    doughR * 1.04,
    doughR * 0.28,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(62, 38, 16, 0.18)';
  ctx.fill();

  // 3. Plump freshly steamed white rice-dough mound ("Bột nếp cái hoa vàng")
  const breathe = Math.sin(timeSec * 2.2) * 0.018 + Math.sin(timeSec * 12) * bounce * 0.09;
  const sx = 1 + breathe;
  const sy = 1 / Math.sqrt(Math.max(0.75, sx));

  ctx.save();
  ctx.translate(doughCx, doughCy + doughR * 0.18);
  ctx.scale(sx, sy);

  const riceBlend: ClayColorRamp = {
    hex: '#FBF7EE',
    highlightHex: '#FFFFFF',
    shadowHex: '#D8CBB2',
    rimHex: '#FFFDF8',
  };

  // Organic pillowy mound silhouette (wider cushion base, rounded soft steamed dome)
  ctx.beginPath();
  ctx.moveTo(-doughR * 0.96, doughR * 0.26);
  ctx.bezierCurveTo(
    -doughR * 1.04,
    -doughR * 0.34,
    -doughR * 0.56,
    -doughR * 0.94,
    0,
    -doughR * 0.92,
  );
  ctx.bezierCurveTo(
    doughR * 0.58,
    -doughR * 0.94,
    doughR * 1.04,
    -doughR * 0.32,
    doughR * 0.96,
    doughR * 0.26,
  );
  ctx.bezierCurveTo(
    doughR * 0.88,
    doughR * 0.66,
    -doughR * 0.88,
    doughR * 0.66,
    -doughR * 0.96,
    doughR * 0.26,
  );
  ctx.closePath();

  const moundGrad = ctx.createRadialGradient(
    -doughR * 0.34,
    -doughR * 0.42,
    doughR * 0.08,
    doughR * 0.1,
    doughR * 0.12,
    doughR * 1.25,
  );
  moundGrad.addColorStop(0, riceBlend.highlightHex);
  moundGrad.addColorStop(0.58, riceBlend.hex);
  moundGrad.addColorStop(1, riceBlend.shadowHex);
  ctx.fillStyle = moundGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, doughR * 0.032);
  ctx.strokeStyle = 'rgba(120, 88, 48, 0.22)';
  ctx.stroke();

  // Soft warm bottom-cushion bounce light & creamy specular highlight (no stray line on belly)
  const cushionRim = ctx.createRadialGradient(
    0,
    doughR * 0.34,
    doughR * 0.08,
    0,
    doughR * 0.34,
    doughR * 0.85,
  );
  cushionRim.addColorStop(0, 'rgba(255, 252, 240, 0.32)');
  cushionRim.addColorStop(1, 'rgba(255, 252, 240, 0)');
  ctx.fillStyle = cushionRim;
  ctx.beginPath();
  ctx.ellipse(0, doughR * 0.3, doughR * 0.74, doughR * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-doughR * 0.32, -doughR * 0.42, doughR * 0.28, doughR * 0.14, -0.45, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fill();

  // Tiny authentic glutinous rice-flour speckles on raw dough
  const speckRng = mulberry32(7711);
  for (let i = 0; i < 16; i += 1) {
    const a = speckRng() * Math.PI * 2;
    const d = Math.sqrt(speckRng()) * doughR * 0.72;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.78 - doughR * 0.08, 1.1 + speckRng() * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(154, 124, 82, 0.14)';
    ctx.fill();
  }
  ctx.restore();

  // Soft warm golden anticipation sparkles orbiting gently around raw dough
  for (let s = 0; s < 4; s += 1) {
    const ang = timeSec * 0.55 + (s / 4) * Math.PI * 2;
    const sxPos = doughCx + Math.cos(ang) * doughR * 1.18;
    const syPos = doughCy + Math.sin(ang) * doughR * 0.84 - doughR * 0.06;
    const starAlpha = 0.32 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * 2.4 + s * 1.7));
    const starR = Math.max(4, unit * 0.055) * (0.75 + 0.25 * Math.sin(timeSec * 2.4 + s));
    ctx.save();
    ctx.globalAlpha = starAlpha;
    ctx.fillStyle = s % 2 === 0 ? '#EAB308' : '#FFFDF8';
    ctx.beginPath();
    ctx.moveTo(sxPos, syPos - starR);
    ctx.quadraticCurveTo(sxPos + starR * 0.22, syPos - starR * 0.22, sxPos + starR, syPos);
    ctx.quadraticCurveTo(sxPos + starR * 0.22, syPos + starR * 0.22, sxPos, syPos + starR);
    ctx.quadraticCurveTo(sxPos - starR * 0.22, syPos + starR * 0.22, sxPos - starR, syPos);
    ctx.quadraticCurveTo(sxPos - starR * 0.22, syPos - starR * 0.22, sxPos, syPos - starR);
    ctx.fill();
    ctx.restore();
  }

  // 4. Empty whittled bamboo skewer + crimson "tò te" whistle waiting on the right
  ctx.save();
  const pivotY = (stickTopY + stickBottomY) * 0.5;
  const stickHalfW = Math.max(2.8, unit * 0.044);
  const localTop = stickTopY - pivotY;
  const localBottom = stickBottomY - pivotY;
  const localWhistle = stickTopY + (stickBottomY - stickTopY) * 0.67 - pivotY;

  ctx.translate(stickCx, pivotY);
  ctx.rotate(stickAngle + Math.sin(timeSec * 1.6) * 0.012 + wobble * 0.07);

  // Grounded shadow beneath tilted bamboo skewer
  ctx.beginPath();
  ctx.roundRect(-stickHalfW + 5, localTop + 6, stickHalfW * 2.2, localBottom - localTop, stickHalfW);
  ctx.fillStyle = 'rgba(56, 32, 12, 0.14)';
  ctx.fill();

  // Bamboo shaft with tapered whittled sculpting tip at top
  const shaftGrad = ctx.createLinearGradient(-stickHalfW, 0, stickHalfW, 0);
  shaftGrad.addColorStop(0, '#E6BF78');
  shaftGrad.addColorStop(0.35, '#F6DA9F');
  shaftGrad.addColorStop(0.72, '#B67D35');
  shaftGrad.addColorStop(1, '#7D4E1A');

  ctx.beginPath();
  ctx.moveTo(0, localTop - unit * 0.08);
  ctx.lineTo(stickHalfW * 0.9, localTop + unit * 0.12);
  ctx.lineTo(stickHalfW, localBottom - stickHalfW);
  ctx.arc(0, localBottom - stickHalfW, stickHalfW, 0, Math.PI);
  ctx.lineTo(-stickHalfW * 0.9, localTop + unit * 0.12);
  ctx.closePath();
  ctx.fillStyle = shaftGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 54, 16, 0.35)';
  ctx.lineWidth = Math.max(1, unit * 0.012);
  ctx.stroke();

  // Delicate 4-point golden glint star near the whittled sculpting tip (clean, no wireframe ring)
  const tipStarR = Math.max(4, unit * 0.055) * (0.78 + 0.24 * shimmerPulse);
  const tipX = stickHalfW * 2.1;
  const tipY = localTop - unit * 0.02;
  ctx.save();
  ctx.globalAlpha = 0.55 + shimmerPulse * 0.4;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY - tipStarR);
  ctx.quadraticCurveTo(tipX + tipStarR * 0.22, tipY - tipStarR * 0.22, tipX + tipStarR, tipY);
  ctx.quadraticCurveTo(tipX + tipStarR * 0.22, tipY + tipStarR * 0.22, tipX, tipY + tipStarR);
  ctx.quadraticCurveTo(tipX - tipStarR * 0.22, tipY + tipStarR * 0.22, tipX - tipStarR, tipY);
  ctx.quadraticCurveTo(tipX - tipStarR * 0.22, tipY - tipStarR * 0.22, tipX, tipY - tipStarR);
  ctx.fill();
  ctx.restore();

  // Bamboo node below whistle
  const nodeY = localBottom - (localBottom - localWhistle) * 0.42;
  ctx.beginPath();
  ctx.moveTo(-stickHalfW * 1.3, nodeY);
  ctx.lineTo(stickHalfW * 1.3, nodeY);
  ctx.strokeStyle = '#784617';
  ctx.lineWidth = Math.max(1.5, unit * 0.02);
  ctx.lineCap = 'round';
  ctx.stroke();

  // Iconic crimson red-gac "tò te" clay whistle ready below
  const puff = 1 + Math.max(0, whistlePulse) * 0.22;
  const wRx = unit * 0.135 * puff;
  const wRy = unit * 0.085 * puff;
  drawClayEllipse(ctx, 0, localWhistle, wRx, wRy, 0, getPigmentMeta('gac'), true);

  ctx.beginPath();
  ctx.roundRect(-wRx * 0.25, localWhistle - wRy * 0.2, wRx * 0.5, wRy * 0.42, 2);
  ctx.fillStyle = '#4C0519';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-stickHalfW * 1.45, localWhistle + wRy * 0.92);
  ctx.lineTo(stickHalfW * 1.45, localWhistle + wRy * 0.92);
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = Math.max(1.6, unit * 0.024);
  ctx.stroke();

  // Whistle soundwave celebration arcs if tapped on Step 1
  if (whistlePulse > 0.02) {
    for (let ring = 0; ring < 3; ring += 1) {
      const progress = (1 - whistlePulse + ring * 0.25) % 1;
      const r = unit * (0.24 + progress * 0.54);
      const alpha = Math.max(0, (1 - progress) * Math.min(1, whistlePulse * 1.35) * 0.78);
      ctx.strokeStyle = ring % 2 === 0 ? `rgba(225, 29, 72, ${alpha})` : `rgba(234, 179, 8, ${alpha})`;
      ctx.lineWidth = Math.max(1.8, unit * 0.025);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, localWhistle, r, -0.45, 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, localWhistle, r, Math.PI - 0.45, Math.PI + 0.45);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (opts.sim) {
    renderParticles(ctx, opts.sim, doughCx, doughCy, doughR);
  }

  ctx.restore();
}

function buildClosedBlobPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  sim: ClaySimState,
): void {
  const n = Math.min(sim.nodes.length, blobScratchX.length);
  for (let i = 0; i < n; i += 1) {
    const node = sim.nodes[i];
    const r = baseR * node.radius;
    blobScratchX[i] = cx + Math.cos(node.angle) * r;
    blobScratchY[i] = cy + Math.sin(node.angle) * r;
  }

  ctx.beginPath();
  ctx.moveTo((blobScratchX[n - 1] + blobScratchX[0]) * 0.5, (blobScratchY[n - 1] + blobScratchY[0]) * 0.5);
  for (let i = 0; i < n; i += 1) {
    const nextIdx = (i + 1) % n;
    ctx.quadraticCurveTo(
      blobScratchX[i],
      blobScratchY[i],
      (blobScratchX[i] + blobScratchX[nextIdx]) * 0.5,
      (blobScratchY[i] + blobScratchY[nextIdx]) * 0.5,
    );
  }
  ctx.closePath();
}

/**
 * Draw minimalist animated ghost-hand guide tracing a circular kneading path
 * so elementary students understand kneading within 1 second without text.
 */
function drawGhostKneadHand(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  timeSec: number,
): void {
  ctx.save();
  const orbitR = baseR * 0.62;
  const angle = timeSec * 2.15;

  // Dashed orbital kneading trail
  ctx.beginPath();
  ctx.setLineDash([6, 7]);
  ctx.lineDashOffset = -timeSec * 24;
  ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.setLineDash([]);

  const hx = cx + Math.cos(angle) * orbitR;
  const hy = cy + Math.sin(angle) * orbitR;

  // Touch ripple ring
  const pulse = (timeSec * 1.6) % 1;
  ctx.beginPath();
  ctx.arc(hx, hy, 10 + pulse * 14, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(225, 29, 72, ${(1 - pulse) * 0.55})`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stylized warm white pointer-finger icon (0 emojis, pure vector)
  ctx.translate(hx, hy);
  ctx.rotate(0.24);
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-6, -4, 12, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#E11D48';
  ctx.fill();

  ctx.restore();
}

/**
 * Render Step 2 Interactive Soft-Body Pigment Kneading Bench.
 * Displays real-time swirling marbling between `p1` and `p2` that seamlessly blends
 * into the curated botanical pigment recipe as `sim.kneadProgress` reaches 1.0.
 */
export function renderKneadBench(
  ctx: CanvasRenderingContext2D,
  sim: ClaySimState,
  dna: FigurineDNA,
  rect: CanvasRect,
  timeSec: number,
  showGhostHand: boolean,
): void {
  ctx.save();
  const cx = rect.x + rect.w * 0.5 + sim.centerX * Math.min(rect.w, rect.h) * 0.16;
  const cy = rect.y + rect.h * 0.5 + sim.centerY * Math.min(rect.w, rect.h) * 0.16;
  const baseR = Math.min(rect.w, rect.h) * 0.285;

  const meta1 = getPigmentMeta(dna.p1);
  const meta2 = getPigmentMeta(dna.p2);
  const finalBlend = mixPigments(dna.p1, dna.p2, 1);
  const progress = Math.max(0, Math.min(1, sim.kneadProgress));

  // Progress-interpolated surface palette
  const liveBlend: PigmentBlendResult = {
    hex: interpolateHex(meta1.hex, finalBlend.hex, progress),
    highlightHex: interpolateHex(meta1.highlightHex, finalBlend.highlightHex, progress),
    shadowHex: interpolateHex(meta1.shadowHex, finalBlend.shadowHex, progress),
    rimHex: interpolateHex(meta1.rimHex, finalBlend.rimHex, progress),
    nameVi: finalBlend.nameVi,
    nameEn: finalBlend.nameEn,
    recipeKey: finalBlend.recipeKey,
  };

  // Subtle circular rice-flour dusting ring on bamboo mat beneath the clay
  ctx.save();
  const flourGrad = ctx.createRadialGradient(cx, cy + baseR * 0.1, baseR * 0.55, cx, cy + baseR * 0.1, baseR * 1.48);
  flourGrad.addColorStop(0, 'rgba(255, 253, 248, 0.62)');
  flourGrad.addColorStop(0.7, 'rgba(255, 252, 244, 0.22)');
  flourGrad.addColorStop(1, 'rgba(255, 252, 244, 0)');
  ctx.fillStyle = flourGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + baseR * 0.08, baseR * 1.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Progress completion ring etched softly on the bamboo mat around the kneading area
  const ringR = baseR * 1.3;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(138, 98, 48, 0.16)';
  ctx.lineWidth = 5;
  ctx.stroke();

  if (progress > 0.01) {
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
    ctx.strokeStyle = progress >= 0.99 ? '#059669' : finalBlend.hex;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();

  // Dynamic grounded cast shadow following soft-body blob shape (Safari-safe, zero ctx.filter overhead)
  ctx.save();
  ctx.translate(0, baseR * 0.14);
  buildClosedBlobPath(ctx, cx + 5, cy, baseR * 1.07, sim);
  ctx.fillStyle = 'rgba(62, 42, 18, 0.08)';
  ctx.fill();
  buildClosedBlobPath(ctx, cx + 3, cy, baseR * 1.01, sim);
  ctx.fillStyle = 'rgba(62, 42, 18, 0.14)';
  ctx.fill();
  ctx.restore();

  // Main clipped 2.5D soft-body clay dough
  ctx.save();
  buildClosedBlobPath(ctx, cx, cy, baseR, sim);
  ctx.clip();

  // Base radial subsurface clay body
  ctx.fillStyle = createClayGradient(ctx, cx, cy, baseR * 1.05, liveBlend);
  ctx.fillRect(cx - baseR * 1.6, cy - baseR * 1.6, baseR * 3.2, baseR * 3.2);

  // Soft multi-layered marbled clay folds (organic rice-dough marbling dissolving smoothly as progress -> 1)
  const marbleOpacity = dna.p1 === dna.p2 ? 0.12 : Math.max(0.06, (1 - progress * 0.9) * 0.88);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sim.swirlAngle);

  // 1) Broad feathered second-pigment clay cushions blended with radial falloff (never hard pie-wedges)
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const fx = Math.cos(a) * baseR * (0.44 - progress * 0.12);
    const fy = Math.sin(a) * baseR * (0.44 - progress * 0.12);
    const patchR = baseR * (0.68 - (i % 2) * 0.12);
    const patchGrad = ctx.createRadialGradient(fx, fy, patchR * 0.06, fx, fy, patchR);
    const swatchHex = i % 2 === 0 ? meta2.hex : meta2.highlightHex;
    patchGrad.addColorStop(0, swatchHex);
    patchGrad.addColorStop(0.58, i % 2 === 0 ? finalBlend.hex : meta2.hex);
    patchGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = marbleOpacity * (i % 2 === 0 ? 0.72 : 0.48);
    ctx.fillStyle = patchGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, patchR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2) Flowing S-curved knead-fold ribbons with soft inner bevels (tactile folded dough feel)
  const foldCount = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < foldCount; i += 1) {
    ctx.save();
    ctx.rotate((i / foldCount) * Math.PI * 2);

    // Wide translucent pigment ribbon
    ctx.beginPath();
    ctx.moveTo(-baseR * 0.12, baseR * 0.06);
    ctx.bezierCurveTo(
      baseR * 0.22,
      -baseR * 0.38,
      baseR * 0.68,
      baseR * 0.18,
      baseR * 0.96,
      -baseR * 0.24,
    );
    ctx.globalAlpha = marbleOpacity * (i % 2 === 0 ? 0.56 : 0.38);
    ctx.strokeStyle = i % 2 === 0 ? meta2.hex : meta1.highlightHex;
    ctx.lineWidth = Math.max(8, baseR * (0.24 - progress * 0.12));
    ctx.stroke();

    // Subtle folded clay shadow crease along ribbon edge
    ctx.globalAlpha = marbleOpacity * 0.2;
    ctx.strokeStyle = meta1.shadowHex;
    ctx.lineWidth = Math.max(2, baseR * 0.045);
    ctx.stroke();

    // Delicate creamy highlight vein riding the fold crest
    ctx.beginPath();
    ctx.moveTo(-baseR * 0.06, baseR * 0.02);
    ctx.bezierCurveTo(
      baseR * 0.25,
      -baseR * 0.32,
      baseR * 0.65,
      baseR * 0.12,
      baseR * 0.88,
      -baseR * 0.2,
    );
    ctx.globalAlpha = marbleOpacity * 0.42;
    ctx.strokeStyle = i % 2 === 0 ? meta2.highlightHex : finalBlend.highlightHex;
    ctx.lineWidth = Math.max(2.2, baseR * 0.055 * (1 - progress * 0.45));
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();

  // Organic seeded botanical clay speckles inside the dough
  const rng = mulberry32(dna.seed);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sim.swirlAngle * 0.65);
  for (let i = 0; i < 22; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * baseR * 0.88;
    const r = 1.2 + rng() * 2.2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.09)';
    ctx.fill();
  }
  ctx.restore();

  // Re-apply subtle bottom-right shading & upper-left creamy specular gloss OVER marble
  const domeShade = ctx.createRadialGradient(
    cx - baseR * 0.35,
    cy - baseR * 0.38,
    baseR * 0.08,
    cx + baseR * 0.12,
    cy + baseR * 0.16,
    baseR * 1.15,
  );
  domeShade.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  domeShade.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  domeShade.addColorStop(1, 'rgba(15, 23, 42, 0.24)');
  ctx.fillStyle = domeShade;
  ctx.fillRect(cx - baseR * 1.6, cy - baseR * 1.6, baseR * 3.2, baseR * 3.2);

  // Glossy specular catchlight bean
  ctx.beginPath();
  ctx.ellipse(
    cx - baseR * 0.34,
    cy - baseR * 0.36,
    baseR * 0.24,
    baseR * 0.12,
    -0.55,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.fill();

  ctx.restore(); // End clip

  // Soft outer contour stroke
  buildClosedBlobPath(ctx, cx, cy, baseR, sim);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.stroke();

  // Render active rice-flour & sparkle particles
  renderParticles(ctx, sim, cx, cy, baseR);

  // Zero-text ghost hand guide when child hasn't started kneading yet
  if (showGhostHand && progress < 0.18) {
    drawGhostKneadHand(ctx, cx, cy, baseR, timeSec);
  }

  ctx.restore();
}

/**
 * Render the pre-allocated 16-point tactile pointer dust trail during Step 2 kneading
 * and Step 3 bamboo-comb carving (zero GC allocations).
 */
export function renderPointerTrail(
  ctx: CanvasRenderingContext2D,
  sim: ClaySimState,
  width: number,
  height: number,
): void {
  let hasActive = false;
  for (let i = 0; i < sim.trail.length; i += 1) {
    if (sim.trail[i].life > 0) {
      hasActive = true;
      break;
    }
  }
  if (!hasActive) return;

  ctx.save();
  for (let i = 0; i < sim.trail.length; i += 1) {
    const pt = sim.trail[i];
    if (pt.life <= 0) continue;
    const t = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    const px = pt.x * width;
    const py = pt.y * height;
    const r = pt.radius * (0.35 + t * 0.75);

    // Soft outer pigment/flour halo
    ctx.globalAlpha = t * 0.32;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(px, py, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Bright rice-flour dust core speck
    ctx.globalAlpha = t * 0.78;
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Pure canvas vector eighth-note (`♪`) for whistle & Step 4 celebration bursts (zero emojis). */
function drawMusicalNoteVector(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  tilt = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.4, size * 0.19);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tilted oval note head
  ctx.beginPath();
  ctx.ellipse(-size * 0.14, size * 0.34, size * 0.34, size * 0.24, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Rising stem + playful curved eighth-note flag
  ctx.beginPath();
  ctx.moveTo(size * 0.14, size * 0.26);
  ctx.lineTo(size * 0.14, -size * 0.56);
  ctx.quadraticCurveTo(size * 0.62, -size * 0.38, size * 0.44, -size * 0.04);
  ctx.stroke();
  ctx.restore();
}

export function renderParticles(
  ctx: CanvasRenderingContext2D,
  sim: ClaySimState,
  cx: number,
  cy: number,
  scaleR: number,
): void {
  ctx.save();
  for (let i = 0; i < sim.particles.length; i += 1) {
    const p = sim.particles[i];
    if (p.life <= 0) continue;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    const px = cx + p.x * scaleR;
    const py = cy + p.y * scaleR;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;

    if (p.kind === 'sparkle') {
      // 4-point folk craft star sparkle
      const s = p.size * (0.65 + alpha * 0.55);
      ctx.beginPath();
      ctx.moveTo(px, py - s);
      ctx.quadraticCurveTo(px + s * 0.22, py - s * 0.22, px + s, py);
      ctx.quadraticCurveTo(px + s * 0.22, py + s * 0.22, px, py + s);
      ctx.quadraticCurveTo(px - s * 0.22, py + s * 0.22, px - s, py);
      ctx.quadraticCurveTo(px - s * 0.22, py - s * 0.22, px, py - s);
      ctx.fill();
    } else if (p.kind === 'petal') {
      // Sculpted floating lotus petal tumbling softly through the air
      const s = p.size * (0.72 + alpha * 0.35);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rotation);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.65, -s * 0.35, s * 0.62, s * 0.52, 0, s * 0.78);
      ctx.bezierCurveTo(-s * 0.62, s * 0.52, -s * 0.65, -s * 0.35, 0, -s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.55)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'ribbon') {
      // Fluttering golden-ribbon confetti strip with subtle 3D twist
      const w = p.size * 1.45;
      const h = p.size * 0.52;
      const twist = 0.32 + Math.abs(Math.cos(p.rotation * 1.7)) * 0.68;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rotation);
      ctx.scale(1, twist);
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.35);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'note') {
      // Rising vector musical eighth-note from the crimson "tò te" whistle
      drawMusicalNoteVector(
        ctx,
        px,
        py,
        p.size * (0.78 + alpha * 0.28),
        p.color,
        Math.sin(p.rotation * 2) * 0.18,
      );
    } else {
      ctx.beginPath();
      ctx.arc(px, py, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* --------------------- 2.5D Figurine Parts & Accessories --------------------- */

function drawBambooStickAndWhistle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  stickTopY: number,
  stickBottomY: number,
  whistleY: number,
  unit: number,
  whistlePulse: number,
): void {
  ctx.save();
  const halfW = Math.max(2.6, unit * 0.044);

  // Soft cast shadow on craft surface
  ctx.beginPath();
  ctx.ellipse(cx + halfW * 1.2, stickBottomY + halfW * 0.45, unit * 0.34, unit * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(62, 42, 18, 0.16)';
  ctx.fill();

  // Bamboo shaft cylindrical shading
  const stickGrad = ctx.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
  stickGrad.addColorStop(0, '#E3B972');
  stickGrad.addColorStop(0.35, '#F2D399');
  stickGrad.addColorStop(0.72, '#B67D35');
  stickGrad.addColorStop(1, '#7D4E1A');

  ctx.beginPath();
  ctx.roundRect(cx - halfW, stickTopY, halfW * 2, stickBottomY - stickTopY, halfW);
  ctx.fillStyle = stickGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 54, 16, 0.35)';
  ctx.lineWidth = Math.max(1, unit * 0.012);
  ctx.stroke();

  // Bamboo joint nodes below whistle
  const nodeY = stickBottomY - (stickBottomY - whistleY) * 0.42;
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 1.28, nodeY);
  ctx.lineTo(cx + halfW * 1.28, nodeY);
  ctx.strokeStyle = '#784617';
  ctx.lineWidth = Math.max(1.5, unit * 0.02);
  ctx.lineCap = 'round';
  ctx.stroke();

  // Classic folk red-gac "tò te" clay whistle cleanly visible below every figurine's tail/calyx
  const puff = 1 + Math.max(0, whistlePulse) * 0.22;
  const wRx = unit * 0.13 * puff;
  const wRy = unit * 0.082 * puff;

  drawClayEllipse(
    ctx,
    cx,
    whistleY,
    wRx,
    wRy,
    0,
    getPigmentMeta('gac'),
    true,
  );

  // Tiny whistle air notch
  ctx.beginPath();
  ctx.roundRect(cx - wRx * 0.25, whistleY - wRy * 0.2, wRx * 0.5, wRy * 0.42, 2);
  ctx.fillStyle = '#4C0519';
  ctx.fill();

  // Golden twine ring
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 1.4, whistleY + wRy * 0.9);
  ctx.lineTo(cx + halfW * 1.4, whistleY + wRy * 0.9);
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = Math.max(1.5, unit * 0.024);
  ctx.stroke();

  // Expanding soundwave arcs + tiny rising vector musical notes when the "tò te" whistle celebrates!
  if (whistlePulse > 0.02) {
    ctx.save();
    for (let ring = 0; ring < 3; ring += 1) {
      const progress = (1 - whistlePulse + ring * 0.25) % 1;
      const r = unit * (0.24 + progress * 0.58);
      const alpha = Math.max(0, (1 - progress) * Math.min(1, whistlePulse * 1.35) * 0.78);
      ctx.strokeStyle = ring % 2 === 0 ? `rgba(225, 29, 72, ${alpha})` : `rgba(234, 179, 8, ${alpha})`;
      ctx.lineWidth = Math.max(1.8, unit * 0.025);
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.arc(cx, whistleY, r, -0.45, 0.45);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, whistleY, r, Math.PI - 0.45, Math.PI + 0.45);
      ctx.stroke();
    }

    // Two playful musical eighth-notes rising smoothly off left/right of the whistle
    const rise = 1 - whistlePulse;
    const noteAlpha = Math.max(0, Math.min(1, whistlePulse * 1.4));
    ctx.globalAlpha = noteAlpha;
    drawMusicalNoteVector(
      ctx,
      cx - unit * (0.28 + rise * 0.18),
      whistleY - unit * (0.04 + rise * 0.34),
      Math.max(6, unit * 0.095),
      '#E11D48',
      -0.14,
    );
    drawMusicalNoteVector(
      ctx,
      cx + unit * (0.3 + rise * 0.22),
      whistleY - unit * (0.08 + rise * 0.42),
      Math.max(5.5, unit * 0.085),
      '#D97706',
      0.16,
    );
    ctx.restore();
  }

  ctx.restore();
}

interface FolkBodyMetrics {
  faceY: number;
  headTopY: number;
  hatScale: number;
  faceScale: number;
  sideAccX: number;
  sideAccY: number;
  clipCy: number;
  clipRx: number;
  clipRy: number;
}

function drawFolkBody(
  ctx: CanvasRenderingContext2D,
  baseId: FolkBaseId,
  cx: number,
  cy: number,
  unit: number,
  blend: PigmentBlendResult,
  secondary: PigmentBlendResult,
  timeSec: number,
  accId: AccessoryId = 'none',
): FolkBodyMetrics {
  const sway = Math.sin(timeSec * 2.5) * 0.05;

  switch (baseId) {
    case 'carp': {
      // 1. Sculpted twin flowing koi-carp tail lobes peeking cleanly above the bamboo stick
      // (strictly above cy + unit * 0.58 so the crimson "tò te" whistle stays proudly clear below)
      ctx.save();
      ctx.translate(cx, cy + unit * 0.34);
      ctx.rotate(sway * 1.25);

      const drawTailLobe = (side: -1 | 1) => {
        ctx.save();
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(0, -unit * 0.02);
        ctx.bezierCurveTo(
          unit * 0.14,
          unit * 0.02,
          unit * 0.36,
          unit * 0.04,
          unit * 0.33,
          unit * 0.17,
        );
        ctx.bezierCurveTo(
          unit * 0.3,
          unit * 0.26,
          unit * 0.12,
          unit * 0.25,
          unit * 0.02,
          unit * 0.11,
        );
        ctx.closePath();
        drawClayContour(ctx, unit * 0.16, unit * 0.11, unit * 0.22, secondary, 0.05);

        // Incised sculpted clay tail fin-rays
        ctx.strokeStyle = 'rgba(255, 253, 245, 0.48)';
        ctx.lineWidth = Math.max(1.1, unit * 0.015);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(unit * 0.06, unit * 0.06);
        ctx.quadraticCurveTo(unit * 0.18, unit * 0.09, unit * 0.27, unit * 0.13);
        ctx.moveTo(unit * 0.05, unit * 0.09);
        ctx.quadraticCurveTo(unit * 0.15, unit * 0.15, unit * 0.22, unit * 0.19);
        ctx.stroke();
        ctx.restore();
      };
      drawTailLobe(-1);
      drawTailLobe(1);
      ctx.restore();

      // 2. Graceful sweeping leaf-shaped side pectoral fins
      const drawPectoralFin = (side: -1 | 1) => {
        ctx.save();
        ctx.translate(cx + side * unit * 0.38, cy + unit * 0.06);
        ctx.rotate(side * (0.28 - sway * 1.1));
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(0, -unit * 0.08);
        ctx.bezierCurveTo(
          unit * 0.16,
          -unit * 0.16,
          unit * 0.28,
          -unit * 0.03,
          unit * 0.24,
          unit * 0.09,
        );
        ctx.bezierCurveTo(
          unit * 0.19,
          unit * 0.17,
          unit * 0.05,
          unit * 0.12,
          0,
          unit * 0.06,
        );
        ctx.closePath();
        drawClayContour(ctx, unit * 0.12, 0, unit * 0.18, secondary, 0.055);

        // Fine fin-ray ridge
        ctx.strokeStyle = 'rgba(255, 253, 245, 0.45)';
        ctx.lineWidth = Math.max(1, unit * 0.015);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(unit * 0.04, -unit * 0.01);
        ctx.quadraticCurveTo(unit * 0.13, -unit * 0.03, unit * 0.19, unit * 0.02);
        ctx.stroke();
        ctx.restore();
      };
      drawPectoralFin(-1);
      drawPectoralFin(1);

      // 3. Curved scalloped dorsal crown crest
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - unit * 0.22, cy - unit * 0.36);
      ctx.bezierCurveTo(
        cx - unit * 0.2,
        cy - unit * 0.58,
        cx - unit * 0.05,
        cy - unit * 0.63,
        cx + unit * 0.02,
        cy - unit * 0.55,
      );
      ctx.bezierCurveTo(
        cx + unit * 0.11,
        cy - unit * 0.62,
        cx + unit * 0.23,
        cy - unit * 0.54,
        cx + unit * 0.22,
        cy - unit * 0.36,
      );
      ctx.closePath();
      drawClayContour(ctx, cx, cy - unit * 0.48, unit * 0.22, secondary, 0.05);
      // Dorsal ridge ribs
      ctx.strokeStyle = 'rgba(255, 253, 245, 0.45)';
      ctx.lineWidth = Math.max(1, unit * 0.015);
      ctx.beginPath();
      ctx.moveTo(cx - unit * 0.08, cy - unit * 0.43);
      ctx.lineTo(cx - unit * 0.06, cy - unit * 0.54);
      ctx.moveTo(cx + unit * 0.08, cy - unit * 0.43);
      ctx.lineTo(cx + unit * 0.09, cy - unit * 0.52);
      ctx.stroke();
      ctx.restore();

      // 4. Graceful plump folk koi-carp silhouette (chubby sculpted cheeks tapering smoothly to tail waist)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - unit * 0.48);
      ctx.bezierCurveTo(
        cx + unit * 0.35,
        cy - unit * 0.48,
        cx + unit * 0.49,
        cy - unit * 0.22,
        cx + unit * 0.44,
        cy + unit * 0.07,
      );
      ctx.bezierCurveTo(
        cx + unit * 0.39,
        cy + unit * 0.31,
        cx + unit * 0.17,
        cy + unit * 0.49,
        cx,
        cy + unit * 0.49,
      );
      ctx.bezierCurveTo(
        cx - unit * 0.17,
        cy + unit * 0.49,
        cx - unit * 0.39,
        cy + unit * 0.31,
        cx - unit * 0.44,
        cy + unit * 0.07,
      );
      ctx.bezierCurveTo(
        cx - unit * 0.49,
        cy - unit * 0.22,
        cx - unit * 0.35,
        cy - unit * 0.48,
        cx,
        cy - unit * 0.48,
      );
      ctx.closePath();

      // Base subsurface clay fill + soft creamy lower belly sheen clipped inside carp torso
      ctx.save();
      ctx.clip();
      ctx.fillStyle = createClayGradient(ctx, cx, cy - unit * 0.04, unit * 0.52, blend);
      ctx.fillRect(cx - unit * 0.6, cy - unit * 0.6, unit * 1.2, unit * 1.2);

      const bellyGlow = ctx.createRadialGradient(
        cx,
        cy + unit * 0.28,
        unit * 0.04,
        cx,
        cy + unit * 0.26,
        unit * 0.42,
      );
      bellyGlow.addColorStop(0, 'rgba(255, 250, 232, 0.38)');
      bellyGlow.addColorStop(0.65, 'rgba(255, 245, 214, 0.14)');
      bellyGlow.addColorStop(1, 'rgba(255, 245, 214, 0)');
      ctx.fillStyle = bellyGlow;
      ctx.fillRect(cx - unit * 0.55, cy - unit * 0.1, unit * 1.1, unit * 0.7);

      // Glossy upper-left clay catchlight bean
      ctx.beginPath();
      ctx.ellipse(
        cx - unit * 0.18,
        cy - unit * 0.28,
        unit * 0.16,
        unit * 0.085,
        -0.42,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
      ctx.fill();
      ctx.restore();

      ctx.lineWidth = Math.max(1.2, unit * 0.022);
      ctx.strokeStyle = 'rgba(54, 28, 12, 0.16)';
      ctx.stroke();
      ctx.restore();

      // 5. Layered embossed glossy clay scale crescents across lower belly
      ctx.save();
      ctx.lineCap = 'round';
      const scaleRows: Array<{ yOff: number; count: number; spacing: number; r: number }> = [
        { yOff: 0.11, count: 3, spacing: 0.2, r: 0.095 },
        { yOff: 0.22, count: 4, spacing: 0.165, r: 0.084 },
        { yOff: 0.33, count: 2, spacing: 0.18, r: 0.078 },
      ];
      for (const row of scaleRows) {
        const sy = cy + unit * row.yOff;
        for (let i = 0; i < row.count; i += 1) {
          const sx = cx + (i - (row.count - 1) * 0.5) * unit * row.spacing;
          // Recessed warm clay imprint beneath scale edge
          ctx.beginPath();
          ctx.arc(sx, sy + unit * 0.012, unit * row.r, 0.16 * Math.PI, 0.84 * Math.PI);
          ctx.strokeStyle = 'rgba(72, 30, 8, 0.22)';
          ctx.lineWidth = Math.max(1.4, unit * 0.022);
          ctx.stroke();
          // Glossy creamy highlight lip along scale crescent
          ctx.beginPath();
          ctx.arc(sx, sy, unit * row.r, 0.18 * Math.PI, 0.82 * Math.PI);
          ctx.strokeStyle = 'rgba(255, 252, 240, 0.72)';
          ctx.lineWidth = Math.max(1.2, unit * 0.019);
          ctx.stroke();
        }
      }

      // 6. Delicate sculpted golden clay koi whiskers (barbels) curving naturally from cheek corners
      const drawWhisker = (side: -1 | 1) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + side * unit * 0.21, cy - unit * 0.02);
        ctx.bezierCurveTo(
          cx + side * unit * 0.32,
          cy - unit * 0.04,
          cx + side * unit * 0.39,
          cy + unit * 0.01,
          cx + side * unit * 0.41,
          cy + unit * 0.08,
        );
        // Subtle warm shadow base
        ctx.strokeStyle = 'rgba(130, 68, 8, 0.55)';
        ctx.lineWidth = Math.max(2, unit * 0.032);
        ctx.stroke();
        // Golden clay core
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = Math.max(1.3, unit * 0.021);
        ctx.stroke();
        // Specular golden glint
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = Math.max(0.7, unit * 0.01);
        ctx.stroke();
        // Tiny rolled golden clay tip bead
        ctx.beginPath();
        ctx.arc(cx + side * unit * 0.41, cy + unit * 0.084, Math.max(1.4, unit * 0.02), 0, Math.PI * 2);
        ctx.fillStyle = '#FCD34D';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 68, 8, 0.55)';
        ctx.lineWidth = Math.max(0.7, unit * 0.01);
        ctx.stroke();
        ctx.restore();
      };
      drawWhisker(-1);
      drawWhisker(1);
      ctx.restore();

      return {
        faceY: cy - unit * 0.15,
        headTopY: cy - unit * 0.49,
        hatScale: 1,
        faceScale: 0.94,
        sideAccX: cx + unit * 0.47,
        sideAccY: cy + unit * 0.05,
        clipCy: cy,
        clipRx: unit * 0.44,
        clipRy: unit * 0.47,
      };
    }

    case 'lotus': {
      // Sculpted scalloped herbal leaf calyx at base
      const leafBlend = getPigmentMeta('cham');
      const drawLotusPetal = (
        px: number,
        py: number,
        w: number,
        h: number,
        rot: number,
        ramp: ClayColorRamp,
        vein = true,
      ) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.bezierCurveTo(w * 0.95, -h * 0.45, w * 1.05, h * 0.48, 0, h * 0.92);
        ctx.bezierCurveTo(-w * 1.05, h * 0.48, -w * 0.95, -h * 0.45, 0, -h);
        ctx.closePath();
        drawClayContour(ctx, 0, 0, Math.max(w, h), ramp, 0.044);

        if (vein) {
          // Soft luminous petal highlight + gentle central crease
          ctx.beginPath();
          ctx.ellipse(-w * 0.24, -h * 0.24, w * 0.22, h * 0.28, -0.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
          ctx.fill();
        }
        ctx.restore();
      };

      drawClayEllipse(ctx, cx - unit * 0.34, cy + unit * 0.36, unit * 0.28, unit * 0.14, 0.34, leafBlend, false);
      drawClayEllipse(ctx, cx + unit * 0.34, cy + unit * 0.36, unit * 0.28, unit * 0.14, -0.34, leafBlend, false);
      drawClayEllipse(ctx, cx, cy + unit * 0.42, unit * 0.29, unit * 0.135, 0, leafBlend, false);

      // Pointed sculpted outer back lotus petals
      drawLotusPetal(cx - unit * 0.42, cy + unit * 0.05, unit * 0.22, unit * 0.4, -0.62, secondary, false);
      drawLotusPetal(cx + unit * 0.42, cy + unit * 0.05, unit * 0.22, unit * 0.4, 0.62, secondary, false);

      // Middle glowing lotus petals
      drawLotusPetal(cx - unit * 0.25, cy + unit * 0.01, unit * 0.24, unit * 0.46, -0.28, blend, true);
      drawLotusPetal(cx + unit * 0.25, cy + unit * 0.01, unit * 0.24, unit * 0.46, 0.28, blend, true);

      // Center plump sculpted lotus bud holding the happy face
      drawLotusPetal(cx, cy - unit * 0.03, unit * 0.35, unit * 0.5, 0, blend, true);

      // Golden stamen pearls tucked near outer petals
      for (const offset of [-0.36, -0.27, 0.27, 0.36]) {
        ctx.beginPath();
        ctx.arc(cx + offset * unit, cy - unit * 0.34, unit * 0.038, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.strokeStyle = '#A16207';
        ctx.lineWidth = Math.max(0.8, unit * 0.012);
        ctx.stroke();
      }

      return {
        faceY: cy + unit * 0.02,
        headTopY: cy - unit * 0.515,
        hatScale: 0.9,
        faceScale: 0.88,
        sideAccX: cx + unit * 0.51,
        sideAccY: cy + unit * 0.03,
        clipCy: cy + unit * 0.02,
        clipRx: unit * 0.46,
        clipRy: unit * 0.45,
      };
    }

    case 'dragon': {
      // Friendly coiled spring-dragon tail peeking behind
      ctx.save();
      ctx.translate(cx + unit * 0.34, cy + unit * 0.28);
      ctx.rotate(sway);
      drawClayEllipse(ctx, unit * 0.18, 0, unit * 0.22, unit * 0.12, -0.35, blend, false);
      drawClayEllipse(ctx, unit * 0.35, -unit * 0.12, unit * 0.13, unit * 0.1, 0.4, secondary, false);
      ctx.restore();

      // Sculpted coral-curved golden Vietnamese folk dragon antlers (nestling hats cleanly between)
      const hornBlend = getPigmentMeta('hoe');
      const drawAntler = (side: -1 | 1) => {
        ctx.save();
        ctx.translate(cx + side * unit * 0.22, cy - unit * 0.38);
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(-unit * 0.03, unit * 0.04);
        ctx.bezierCurveTo(unit * 0.02, -unit * 0.14, unit * 0.18, -unit * 0.26, unit * 0.22, -unit * 0.23);
        ctx.bezierCurveTo(unit * 0.24, -unit * 0.2, unit * 0.16, -unit * 0.12, unit * 0.15, -unit * 0.08);
        ctx.bezierCurveTo(unit * 0.22, -unit * 0.11, unit * 0.26, -unit * 0.06, unit * 0.2, -unit * 0.02);
        ctx.bezierCurveTo(unit * 0.12, 0, unit * 0.08, unit * 0.05, unit * 0.06, unit * 0.08);
        ctx.closePath();
        drawClayContour(ctx, unit * 0.1, -unit * 0.1, unit * 0.18, hornBlend, 0.055);
        ctx.restore();
      };
      drawAntler(-1);
      drawAntler(1);

      // Layered cloud-tuft mane puffs beside cheeks
      drawClayEllipse(ctx, cx - unit * 0.43, cy - unit * 0.15, unit * 0.15, unit * 0.15, -0.25, secondary, false);
      drawClayEllipse(ctx, cx - unit * 0.39, cy - unit * 0.01, unit * 0.13, unit * 0.13, -0.1, secondary, false);
      drawClayEllipse(ctx, cx + unit * 0.43, cy - unit * 0.15, unit * 0.15, unit * 0.15, 0.25, secondary, false);
      drawClayEllipse(ctx, cx + unit * 0.39, cy - unit * 0.01, unit * 0.13, unit * 0.13, 0.1, secondary, false);

      // Lower chubby dragon body + ribbed cream belly
      drawClayEllipse(ctx, cx, cy + unit * 0.22, unit * 0.36, unit * 0.32, 0, blend, false);
      drawClayEllipse(ctx, cx, cy + unit * 0.26, unit * 0.22, unit * 0.22, 0, getPigmentMeta('rice'), false);

      // Belly scale ribs
      ctx.strokeStyle = 'rgba(180, 140, 82, 0.48)';
      ctx.lineWidth = Math.max(1.2, unit * 0.02);
      ctx.lineCap = 'round';
      for (const dy of [0.18, 0.27, 0.36]) {
        ctx.beginPath();
        ctx.moveTo(cx - unit * 0.14, cy + unit * dy);
        ctx.quadraticCurveTo(cx, cy + unit * (dy + 0.03), cx + unit * 0.14, cy + unit * dy);
        ctx.stroke();
      }

      // Cheerful big rounded dragon head
      drawClayEllipse(ctx, cx, cy - unit * 0.14, unit * 0.43, unit * 0.37, 0, blend, true);

      return {
        faceY: cy - unit * 0.14,
        headTopY: cy - unit * 0.51,
        hatScale: 0.94,
        faceScale: 0.96,
        sideAccX: cx + unit * 0.48,
        sideAccY: cy - unit * 0.04,
        clipCy: cy + unit * 0.04,
        clipRx: unit * 0.42,
        clipRy: unit * 0.48,
      };
    }

    case 'cat': {
      // Curled happy tail on right side
      ctx.save();
      ctx.translate(cx + unit * 0.34, cy + unit * 0.28);
      ctx.rotate(sway * 1.6);
      drawClayEllipse(ctx, unit * 0.16, -unit * 0.06, unit * 0.18, unit * 0.095, -0.6, secondary, false);
      ctx.restore();

      // Pointed soft-triangular folk cat ears angled cleanly outward so hats perch between them
      const drawCatEar = (side: -1 | 1) => {
        ctx.save();
        ctx.translate(cx + side * unit * 0.29, cy - unit * 0.4);
        ctx.rotate(side * 0.32);
        ctx.beginPath();
        ctx.moveTo(0, -unit * 0.21);
        ctx.bezierCurveTo(unit * 0.14, -unit * 0.06, unit * 0.16, unit * 0.1, unit * 0.12, unit * 0.14);
        ctx.quadraticCurveTo(0, unit * 0.18, -unit * 0.12, unit * 0.14);
        ctx.bezierCurveTo(-unit * 0.16, unit * 0.1, -unit * 0.14, -unit * 0.06, 0, -unit * 0.21);
        ctx.closePath();
        drawClayContour(ctx, 0, 0, unit * 0.19, blend, 0.05);

        // Warm inner ear shell
        ctx.beginPath();
        ctx.moveTo(0, -unit * 0.12);
        ctx.quadraticCurveTo(unit * 0.08, unit * 0.02, unit * 0.06, unit * 0.08);
        ctx.quadraticCurveTo(0, unit * 0.1, -unit * 0.06, unit * 0.08);
        ctx.quadraticCurveTo(-unit * 0.08, unit * 0.02, 0, -unit * 0.12);
        ctx.closePath();
        ctx.fillStyle = createClayGradient(ctx, 0, 0, unit * 0.11, secondary);
        ctx.fill();
        ctx.restore();
      };
      drawCatEar(-1);
      drawCatEar(1);

      // Sitting cat body + soft tummy
      drawClayEllipse(ctx, cx, cy + unit * 0.24, unit * 0.39, unit * 0.32, 0, blend, false);
      drawClayEllipse(ctx, cx, cy + unit * 0.28, unit * 0.23, unit * 0.2, 0, getPigmentMeta('rice'), false);

      // Plump cat head
      drawClayEllipse(ctx, cx, cy - unit * 0.14, unit * 0.44, unit * 0.37, 0, blend, true);

      // Classic subtle 3-stripe tabby forehead mark
      ctx.save();
      ctx.strokeStyle = isDarkClayHex(blend.hex) ? 'rgba(255, 251, 235, 0.35)' : 'rgba(64, 32, 12, 0.25)';
      ctx.lineWidth = Math.max(1.5, unit * 0.025);
      ctx.lineCap = 'round';
      for (const dx of [-0.075, 0, 0.075]) {
        const len = dx === 0 ? 0.1 : 0.075;
        ctx.beginPath();
        ctx.moveTo(cx + unit * dx, cy - unit * 0.44);
        ctx.lineTo(cx + unit * dx * 0.85, cy - unit * (0.44 - len));
        ctx.stroke();
      }
      ctx.restore();

      // Crimson neck ribbon & gleaming 3D golden fortune bell with slit
      ctx.beginPath();
      ctx.roundRect(cx - unit * 0.28, cy + unit * 0.14, unit * 0.56, unit * 0.095, unit * 0.05);
      ctx.fillStyle = '#E11D48';
      ctx.fill();
      drawClayEllipse(ctx, cx, cy + unit * 0.24, unit * 0.088, unit * 0.088, 0, getPigmentMeta('hoe'), true);
      ctx.beginPath();
      ctx.arc(cx, cy + unit * 0.255, unit * 0.022, 0, Math.PI * 2);
      ctx.fillStyle = '#713F12';
      ctx.fill();

      // Cute tucked front paws
      drawClayEllipse(ctx, cx - unit * 0.18, cy + unit * 0.44, unit * 0.11, unit * 0.085, 0.2, blend, false);
      drawClayEllipse(ctx, cx + unit * 0.18, cy + unit * 0.44, unit * 0.11, unit * 0.085, -0.2, blend, false);

      // Delicate cat whiskers (warm cream on dark lacquer clay, slate on bright clay)
      ctx.strokeStyle = isDarkClayHex(blend.hex) ? 'rgba(255, 251, 235, 0.62)' : 'rgba(15, 23, 42, 0.42)';
      ctx.lineWidth = Math.max(1.2, unit * 0.018);
      ctx.lineCap = 'round';
      for (const dy of [-0.08, -0.02]) {
        ctx.beginPath();
        ctx.moveTo(cx - unit * 0.28, cy + unit * dy);
        ctx.lineTo(cx - unit * 0.48, cy + unit * (dy - 0.03));
        ctx.moveTo(cx + unit * 0.28, cy + unit * dy);
        ctx.lineTo(cx + unit * 0.48, cy + unit * (dy - 0.03));
        ctx.stroke();
      }

      return {
        faceY: cy - unit * 0.14,
        headTopY: cy - unit * 0.51,
        hatScale: 0.92,
        faceScale: 0.96,
        sideAccX: cx + unit * 0.47,
        sideAccY: cy - unit * 0.02,
        clipCy: cy + unit * 0.05,
        clipRx: unit * 0.43,
        clipRy: unit * 0.48,
      };
    }

    case 'dragonfly': {
      // Translucent pearlescent rice-dough wings fluttering gently!
      const flutter = Math.sin(timeSec * 6.5) * 0.09;
      const drawWing = (side: -1 | 1, upper: boolean) => {
        ctx.save();
        ctx.translate(cx + side * unit * 0.12, cy + (upper ? -unit * 0.04 : unit * 0.14));
        ctx.rotate(side * (upper ? -0.26 + flutter : 0.22 - flutter));
        ctx.beginPath();
        ctx.ellipse(side * unit * 0.44, 0, unit * 0.44, unit * (upper ? 0.145 : 0.115), 0, 0, Math.PI * 2);
        const wGrad = ctx.createLinearGradient(0, -unit * 0.12, side * unit * 0.85, unit * 0.12);
        wGrad.addColorStop(0, 'rgba(255, 253, 248, 0.94)');
        wGrad.addColorStop(0.55, blend.rimHex);
        wGrad.addColorStop(1, 'rgba(255, 253, 248, 0.72)');
        ctx.fillStyle = wGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(54, 28, 12, 0.18)';
        ctx.lineWidth = Math.max(1.2, unit * 0.016);
        ctx.stroke();
        // Delicate central & cross wing veins
        ctx.beginPath();
        ctx.moveTo(side * unit * 0.06, 0);
        ctx.lineTo(side * unit * 0.76, 0);
        ctx.moveTo(side * unit * 0.34, -unit * 0.09);
        ctx.lineTo(side * unit * 0.4, unit * 0.09);
        ctx.moveTo(side * unit * 0.56, -unit * 0.08);
        ctx.lineTo(side * unit * 0.61, unit * 0.08);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = Math.max(1, unit * 0.013);
        ctx.stroke();
        ctx.restore();
      };
      drawWing(-1, true);
      drawWing(1, true);
      drawWing(-1, false);
      drawWing(1, false);

      // Segmented glossy clay tail beads
      drawClayEllipse(ctx, cx, cy + unit * 0.44, unit * 0.13, unit * 0.13, 0, secondary, true);
      drawClayEllipse(ctx, cx, cy + unit * 0.27, unit * 0.18, unit * 0.16, 0, blend, true);
      drawClayEllipse(ctx, cx, cy + unit * 0.08, unit * 0.24, unit * 0.2, 0, secondary, true);

      // Cute curled antennas with clay bead tips
      ctx.strokeStyle = blend.shadowHex;
      ctx.lineWidth = Math.max(1.6, unit * 0.025);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - unit * 0.12, cy - unit * 0.4);
      ctx.quadraticCurveTo(cx - unit * 0.24, cy - unit * 0.56, cx - unit * 0.34, cy - unit * 0.54);
      ctx.moveTo(cx + unit * 0.12, cy - unit * 0.4);
      ctx.quadraticCurveTo(cx + unit * 0.24, cy - unit * 0.56, cx + unit * 0.34, cy - unit * 0.54);
      ctx.stroke();
      ctx.fillStyle = secondary.hex;
      ctx.beginPath();
      ctx.arc(cx - unit * 0.34, cy - unit * 0.54, Math.max(2, unit * 0.03), 0, Math.PI * 2);
      ctx.arc(cx + unit * 0.34, cy - unit * 0.54, Math.max(2, unit * 0.03), 0, Math.PI * 2);
      ctx.fill();

      // Oversized adorable dragonfly head
      drawClayEllipse(ctx, cx, cy - unit * 0.18, unit * 0.38, unit * 0.33, 0, blend, true);

      return {
        faceY: cy - unit * 0.18,
        headTopY: cy - unit * 0.51,
        hatScale: 0.88,
        faceScale: 0.9,
        // Position side accessories neatly tucked against the lower abdomen beneath the wing (zero wing/edge overlap)
        sideAccX: cx + unit * 0.28,
        sideAccY: cy + unit * 0.34,
        clipCy: cy + unit * 0.04,
        clipRx: unit * 0.36,
        clipRy: unit * 0.48,
      };
    }

    case 'rabbit':
    default: {
      // Fluffy white tail puff behind
      drawClayEllipse(ctx, cx + unit * 0.35, cy + unit * 0.32, unit * 0.145, unit * 0.145, 0, getPigmentMeta('rice'), true);

      // Tall sculpted bunny ears splayed gracefully wide so every cultural hat (incl. Nón Lá & Ushanka) nestles cleanly
      const wideHat = accId === 'nonla' || accId === 'ushanka';
      const earX = wideHat ? 0.355 : 0.3;
      const earY = wideHat ? -0.455 : -0.51;
      const earRot = wideHat ? 0.66 : 0.44;
      const earRy = wideHat ? 0.25 : 0.275;
      drawClayEllipse(ctx, cx - unit * earX, cy + unit * earY, unit * 0.115, unit * earRy, -earRot, blend, true);
      drawClayEllipse(ctx, cx - unit * earX, cy + unit * (earY + 0.01), unit * 0.056, unit * (earRy * 0.64), -earRot, secondary, false);

      drawClayEllipse(ctx, cx + unit * (earX + 0.01), cy + unit * (earY + 0.01), unit * 0.115, unit * (earRy - 0.01), earRot + 0.02 + sway, blend, true);
      drawClayEllipse(ctx, cx + unit * (earX + 0.01), cy + unit * (earY + 0.02), unit * 0.056, unit * ((earRy - 0.01) * 0.64), earRot + 0.02 + sway, secondary, false);

      // Plump bunny torso + soft chest cream belly
      drawClayEllipse(ctx, cx, cy + unit * 0.24, unit * 0.4, unit * 0.34, 0, blend, false);
      drawClayEllipse(ctx, cx, cy + unit * 0.28, unit * 0.23, unit * 0.21, 0, getPigmentMeta('rice'), false);

      // Plump bunny head
      drawClayEllipse(ctx, cx, cy - unit * 0.12, unit * 0.42, unit * 0.36, 0, blend, true);

      // Golden autumn moon pearl with warm crescent glint + cute little tucked paws
      drawClayEllipse(ctx, cx, cy + unit * 0.34, unit * 0.115, unit * 0.115, 0, getPigmentMeta('hoe'), true);
      drawClayEllipse(ctx, cx - unit * 0.17, cy + unit * 0.35, unit * 0.095, unit * 0.075, 0.3, blend, false);
      drawClayEllipse(ctx, cx + unit * 0.17, cy + unit * 0.35, unit * 0.095, unit * 0.075, -0.3, blend, false);

      return {
        faceY: cy - unit * 0.12,
        headTopY: cy - unit * 0.475,
        hatScale: 0.78,
        faceScale: 0.94,
        sideAccX: cx + unit * 0.46,
        sideAccY: cy + unit * 0.02,
        clipCy: cy + unit * 0.06,
        clipRx: unit * 0.41,
        clipRy: unit * 0.48,
      };
    }
  }
}

function drawClayFace(
  ctx: CanvasRenderingContext2D,
  faceId: FaceId,
  cx: number,
  cy: number,
  unit: number,
  darkClay = false,
): void {
  ctx.save();
  const eyeOffsetX = unit * 0.165;
  const eyeY = cy - unit * 0.025;
  const eyeR = Math.max(2.6, unit * 0.062);

  // Rosy Gac cheek blushes (warmer coral-pink glow on dark lacquer clay)
  ctx.fillStyle = darkClay ? 'rgba(251, 113, 133, 0.42)' : 'rgba(225, 29, 72, 0.26)';
  ctx.beginPath();
  ctx.ellipse(cx - eyeOffsetX * 1.28, cy + unit * 0.075, unit * 0.085, unit * 0.048, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeOffsetX * 1.28, cy + unit * 0.075, unit * 0.085, unit * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawBeadEye = (ex: number, ey: number, r: number, starry = false) => {
    if (darkClay) {
      // Crisp rice-dough lacquer ring so black sesame eyes pop on charcoal/deep-crimson clay
      ctx.beginPath();
      ctx.arc(ex, ey, r * 1.24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 253, 245, 0.88)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    // Primary specular catchlight
    ctx.beginPath();
    ctx.arc(ex - r * 0.3, ey - r * 0.32, r * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    if (starry) {
      ctx.beginPath();
      ctx.arc(ex + r * 0.26, ey + r * 0.24, r * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
    }
  };

  ctx.strokeStyle = darkClay ? '#FEF3C7' : '#0F172A';
  ctx.lineWidth = Math.max(1.8, unit * 0.032);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (faceId) {
    case 'wink': {
      drawBeadEye(cx - eyeOffsetX, eyeY, eyeR);
      // Right cheerful wink arc
      ctx.beginPath();
      ctx.arc(cx + eyeOffsetX, eyeY + eyeR * 0.25, eyeR * 1.05, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      // Happy wide grin
      ctx.beginPath();
      ctx.arc(cx, cy + unit * 0.045, unit * 0.095, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'proud': {
      drawBeadEye(cx - eyeOffsetX, eyeY, eyeR * 0.94);
      drawBeadEye(cx + eyeOffsetX, eyeY, eyeR * 0.94);
      // Confident cute arched brows
      ctx.beginPath();
      ctx.moveTo(cx - eyeOffsetX - eyeR, eyeY - eyeR * 1.65);
      ctx.quadraticCurveTo(cx - eyeOffsetX, eyeY - eyeR * 2.1, cx - eyeOffsetX + eyeR, eyeY - eyeR * 1.5);
      ctx.moveTo(cx + eyeOffsetX - eyeR, eyeY - eyeR * 1.5);
      ctx.quadraticCurveTo(cx + eyeOffsetX, eyeY - eyeR * 2.1, cx + eyeOffsetX + eyeR, eyeY - eyeR * 1.65);
      ctx.stroke();
      // Playful cat-like 'w' proud smile
      ctx.beginPath();
      ctx.moveTo(cx - unit * 0.1, cy + unit * 0.065);
      ctx.quadraticCurveTo(cx - unit * 0.05, cy + unit * 0.13, cx, cy + unit * 0.075);
      ctx.quadraticCurveTo(cx + unit * 0.05, cy + unit * 0.13, cx + unit * 0.1, cy + unit * 0.065);
      ctx.stroke();
      break;
    }

    case 'awe': {
      drawBeadEye(cx - eyeOffsetX, eyeY, eyeR * 1.18, true);
      drawBeadEye(cx + eyeOffsetX, eyeY, eyeR * 1.18, true);
      // Tiny delighted 'o' mouth
      ctx.beginPath();
      ctx.ellipse(cx, cy + unit * 0.095, unit * 0.052, unit * 0.064, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9F1239';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'smile':
    default: {
      drawBeadEye(cx - eyeOffsetX, eyeY, eyeR);
      drawBeadEye(cx + eyeOffsetX, eyeY, eyeR);
      ctx.beginPath();
      ctx.arc(cx, cy + unit * 0.04, unit * 0.09, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export interface AccessoryBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  anchorX: number;
  anchorY: number;
}

/**
 * Pure deterministic bounding box for any `(baseId, accId)` pair inside `rect`.
 * Used by both `drawCulturalAccessory` and automated 36-combination geometry unit tests
 * to guarantee zero NaN and clean framing inside every canvas size.
 */
export function getFigurineAccessoryBounds(
  baseId: FolkBaseId,
  accId: AccessoryId,
  rect: CanvasRect,
): AccessoryBounds {
  const layout = getFigurineLayout(rect);
  const { cx, bodyCy: cy, unit } = layout;

  const baseProfile: Record<
    FolkBaseId,
    { headTopY: number; hatScale: number; sideAccX: number; sideAccY: number }
  > = {
    carp: { headTopY: cy - unit * 0.49, hatScale: 1, sideAccX: cx + unit * 0.47, sideAccY: cy + unit * 0.05 },
    lotus: { headTopY: cy - unit * 0.515, hatScale: 0.9, sideAccX: cx + unit * 0.51, sideAccY: cy + unit * 0.03 },
    dragon: { headTopY: cy - unit * 0.51, hatScale: 0.94, sideAccX: cx + unit * 0.48, sideAccY: cy - unit * 0.04 },
    cat: { headTopY: cy - unit * 0.51, hatScale: 0.92, sideAccX: cx + unit * 0.47, sideAccY: cy - unit * 0.02 },
    dragonfly: { headTopY: cy - unit * 0.51, hatScale: 0.88, sideAccX: cx + unit * 0.28, sideAccY: cy + unit * 0.34 },
    rabbit: { headTopY: cy - unit * 0.475, hatScale: 0.78, sideAccX: cx + unit * 0.46, sideAccY: cy + unit * 0.02 },
    phoenix: { headTopY: cy - unit * 0.51, hatScale: 0.88, sideAccX: cx + unit * 0.48, sideAccY: cy + unit * 0.02 },
    buffalo: { headTopY: cy - unit * 0.48, hatScale: 0.86, sideAccX: cx + unit * 0.47, sideAccY: cy + unit * 0.03 },
    teu: { headTopY: cy - unit * 0.5, hatScale: 0.9, sideAccX: cx + unit * 0.47, sideAccY: cy + unit * 0.02 },
    monkey: { headTopY: cy - unit * 0.5, hatScale: 0.88, sideAccX: cx + unit * 0.47, sideAccY: cy + unit * 0.02 },
  };

  const p = baseProfile[baseId];
  const hatUnit = unit * p.hatScale;

  switch (accId) {
    case 'none':
      return { minX: cx, minY: p.headTopY, maxX: cx, maxY: p.headTopY, anchorX: cx, anchorY: p.headTopY };
    case 'nonla': {
      const ay = p.headTopY + hatUnit * 0.04;
      return {
        minX: cx - hatUnit * 0.58,
        maxX: cx + hatUnit * 0.58,
        minY: ay - hatUnit * 0.42,
        maxY: ay + hatUnit * 0.22,
        anchorX: cx,
        anchorY: ay,
      };
    }
    case 'beret': {
      const ax = cx - hatUnit * 0.03;
      const ay = p.headTopY + hatUnit * 0.04;
      return {
        minX: ax - hatUnit * 0.42,
        maxX: ax + hatUnit * 0.42,
        minY: ay - hatUnit * 0.28,
        maxY: ay + hatUnit * 0.14,
        anchorX: ax,
        anchorY: ay,
      };
    }
    case 'hanbok': {
      const ay = p.headTopY + hatUnit * 0.025;
      return {
        minX: cx - hatUnit * 0.34,
        maxX: cx + hatUnit * 0.34,
        minY: ay - hatUnit * 0.24,
        maxY: ay + hatUnit * 0.17,
        anchorX: cx,
        anchorY: ay,
      };
    }
    case 'ushanka': {
      const lift = baseId === 'lotus' || baseId === 'cat' ? -hatUnit * 0.03 : 0;
      const ay = p.headTopY + hatUnit * 0.015 + lift;
      return {
        minX: cx - hatUnit * 0.46,
        maxX: cx + hatUnit * 0.46,
        minY: ay - hatUnit * 0.28,
        maxY: ay + hatUnit * 0.31,
        anchorX: cx,
        anchorY: ay,
      };
    }
    case 'sensu': {
      const scale = baseId === 'dragonfly' ? 0.84 : 1;
      const fanR = unit * 0.36 * scale;
      return {
        minX: p.sideAccX - fanR * 0.45,
        maxX: p.sideAccX + fanR * 0.95,
        minY: p.sideAccY - fanR * 0.92,
        maxY: p.sideAccY + fanR * 0.35,
        anchorX: p.sideAccX,
        anchorY: p.sideAccY,
      };
    }
    case 'lantern': {
      const isDragonfly = baseId === 'dragonfly';
      const scale = isDragonfly ? 0.84 : 0.94;
      const ax = isDragonfly
        ? cx + unit * 0.46
        : baseId === 'lotus'
          ? p.sideAccX + unit * 0.09
          : baseId === 'dragon' || baseId === 'cat'
            ? p.sideAccX + unit * 0.06
            : p.sideAccX + unit * 0.02;
      const ay = isDragonfly
        ? p.sideAccY - unit * 0.02
        : baseId === 'dragon' || baseId === 'cat'
          ? p.sideAccY - unit * 0.24
          : baseId === 'lotus'
            ? p.sideAccY - unit * 0.16
            : p.sideAccY - unit * 0.14;
      return {
        minX: ax - unit * 0.24 * scale,
        maxX: ax + unit * 0.24 * scale,
        minY: ay - unit * 0.2 * scale,
        maxY: ay + unit * 0.48 * scale,
        anchorX: ax,
        anchorY: ay,
      };
    }
  }
}

function drawCulturalAccessory(
  ctx: CanvasRenderingContext2D,
  accId: AccessoryId,
  baseId: FolkBaseId,
  cx: number,
  metrics: FolkBodyMetrics,
  unit: number,
  timeSec: number,
): void {
  if (accId === 'none') return;
  ctx.save();
  const hatUnit = unit * metrics.hatScale;

  switch (accId) {
    case 'nonla': {
      // Iconic handcrafted Vietnamese conical palm-leaf hat ("Nón Lá" — Chuông village style)
      const y = metrics.headTopY + hatUnit * 0.04;
      ctx.translate(cx, y);
      ctx.rotate(-0.05);

      // Soft contact brow shadow cast beneath conical rim onto forehead
      ctx.beginPath();
      ctx.ellipse(0, hatUnit * 0.105, hatUnit * 0.42, hatUnit * 0.082, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(64, 34, 12, 0.17)';
      ctx.fill();

      // Delicate crimson silk chin-strap ribbon bow ("nơ quai nón") tucked cleanly beside outer right brim
      // (stays outside the face/eyes across all 6 silhouettes — carp, lotus, dragon, cat, dragonfly, rabbit!)
      ctx.save();
      const bowX = hatUnit * 0.39;
      const bowY = hatUnit * 0.12;
      // Short silk ribbon tail draping gently down along outer cheek edge
      ctx.strokeStyle = '#BE123C';
      ctx.lineWidth = Math.max(1.8, hatUnit * 0.028);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bowX - hatUnit * 0.04, bowY - hatUnit * 0.02);
      ctx.quadraticCurveTo(bowX + hatUnit * 0.04, bowY + hatUnit * 0.1, bowX + hatUnit * 0.01, bowY + hatUnit * 0.2);
      ctx.moveTo(bowX, bowY);
      ctx.quadraticCurveTo(bowX + hatUnit * 0.1, bowY + hatUnit * 0.08, bowX + hatUnit * 0.08, bowY + hatUnit * 0.17);
      ctx.stroke();
      // Small crimson silk ribbon bow loops
      ctx.fillStyle = '#E11D48';
      ctx.strokeStyle = '#9F1239';
      ctx.lineWidth = Math.max(0.9, hatUnit * 0.013);
      ctx.beginPath();
      ctx.ellipse(bowX - hatUnit * 0.045, bowY + hatUnit * 0.015, hatUnit * 0.055, hatUnit * 0.032, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(bowX + hatUnit * 0.048, bowY + hatUnit * 0.015, hatUnit * 0.055, hatUnit * 0.032, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bowX, bowY + hatUnit * 0.015, hatUnit * 0.026, 0, Math.PI * 2);
      ctx.fillStyle = '#FB7185';
      ctx.fill();
      ctx.restore();

      // Conical woven underside brim + cozy inner crown recess (aligned smoothly inside outer cone edge — 0 pointy corner nubs)
      ctx.beginPath();
      ctx.ellipse(0, hatUnit * 0.075, hatUnit * 0.56, hatUnit * 0.105, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#AD732C';
      ctx.fill();
      ctx.strokeStyle = '#784814';
      ctx.lineWidth = Math.max(1.2, hatUnit * 0.018);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, hatUnit * 0.09, hatUnit * 0.36, hatUnit * 0.064, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#734414';
      ctx.fill();

      // Gently curved traditional conical palm-leaf body (smoothly tangent to underside rim)
      const traceConePath = () => {
        ctx.beginPath();
        ctx.moveTo(0, -hatUnit * 0.37);
        ctx.quadraticCurveTo(hatUnit * 0.25, -hatUnit * 0.13, hatUnit * 0.565, hatUnit * 0.068);
        ctx.quadraticCurveTo(0, hatUnit * 0.172, -hatUnit * 0.565, hatUnit * 0.068);
        ctx.quadraticCurveTo(-hatUnit * 0.25, -hatUnit * 0.13, 0, -hatUnit * 0.37);
        ctx.closePath();
      };

      const coneGrad = ctx.createLinearGradient(-hatUnit * 0.56, -hatUnit * 0.12, hatUnit * 0.56, hatUnit * 0.12);
      coneGrad.addColorStop(0, '#F6DFAB');
      coneGrad.addColorStop(0.32, '#FFF7DF');
      coneGrad.addColorStop(0.65, '#E8C27A');
      coneGrad.addColorStop(1, '#BA8337');

      ctx.save();
      traceConePath();
      ctx.fillStyle = coneGrad;
      ctx.fill();

      // Clip interior palm-leaf ribs ("vành nón") & radial leaf seams ("sống lá")
      ctx.save();
      ctx.clip();

      // Subtle radiating palm-leaf fold seams from apex to brim
      ctx.strokeStyle = 'rgba(138, 86, 26, 0.2)';
      ctx.lineWidth = Math.max(0.9, hatUnit * 0.012);
      for (const s of [-0.68, -0.34, 0, 0.34, 0.68]) {
        ctx.beginPath();
        ctx.moveTo(0, -hatUnit * 0.36);
        ctx.quadraticCurveTo(hatUnit * 0.22 * s, -hatUnit * 0.12, hatUnit * 0.58 * s, hatUnit * 0.13);
        ctx.stroke();
      }

      // 5 richly ribbed concentric bamboo hoops ("vành nón")
      for (const f of [0.22, 0.4, 0.58, 0.76, 0.91]) {
        const ry = -hatUnit * 0.36 + hatUnit * 0.43 * f;
        const rx = hatUnit * 0.59 * f;
        const sag = hatUnit * 0.088 * f;
        // Hoop shadow
        ctx.beginPath();
        ctx.moveTo(-rx, ry);
        ctx.quadraticCurveTo(0, ry + sag, rx, ry);
        ctx.strokeStyle = 'rgba(128, 76, 22, 0.42)';
        ctx.lineWidth = Math.max(1.1, hatUnit * 0.017);
        ctx.stroke();
        // Sunlit bamboo hoop upper glint
        ctx.beginPath();
        ctx.moveTo(-rx * 0.85, ry - hatUnit * 0.012);
        ctx.quadraticCurveTo(0, ry + sag - hatUnit * 0.012, rx * 0.85, ry - hatUnit * 0.012);
        ctx.strokeStyle = 'rgba(255, 250, 232, 0.52)';
        ctx.lineWidth = Math.max(0.7, hatUnit * 0.01);
        ctx.stroke();
      }

      // Soft sunlit specular stripe on upper-left palm slope
      ctx.beginPath();
      ctx.moveTo(-hatUnit * 0.03, -hatUnit * 0.33);
      ctx.lineTo(-hatUnit * 0.24, hatUnit * 0.08);
      ctx.lineTo(-hatUnit * 0.11, hatUnit * 0.1);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 254, 245, 0.28)';
      ctx.fill();
      ctx.restore();

      // Re-trace the cone silhouette before stroking so only the outer bamboo rim gets contoured
      traceConePath();
      ctx.strokeStyle = '#87511A';
      ctx.lineWidth = Math.max(1.5, hatUnit * 0.022);
      ctx.stroke();
      ctx.restore();

      // Handcrafted apex knot ("chóp nón") + miniature crimson stitching band
      ctx.beginPath();
      ctx.moveTo(0, -hatUnit * 0.4);
      ctx.lineTo(hatUnit * 0.068, -hatUnit * 0.31);
      ctx.quadraticCurveTo(0, -hatUnit * 0.285, -hatUnit * 0.068, -hatUnit * 0.31);
      ctx.closePath();
      ctx.fillStyle = '#9C6223';
      ctx.fill();
      ctx.strokeStyle = '#6E4114';
      ctx.lineWidth = Math.max(1, hatUnit * 0.014);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-hatUnit * 0.06, -hatUnit * 0.31);
      ctx.quadraticCurveTo(0, -hatUnit * 0.29, hatUnit * 0.06, -hatUnit * 0.31);
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = Math.max(1.4, hatUnit * 0.022);
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'sensu': {
      // Japanese pleated folding fan ("Sensu") angled gracefully beside the figurine without blocking wings/face
      const isDragonfly = baseId === 'dragonfly';
      ctx.translate(metrics.sideAccX, metrics.sideAccY);
      ctx.rotate((isDragonfly ? 0.78 : 0.46) + Math.sin(timeSec * 2.2) * 0.05);

      const fanR = unit * (isDragonfly ? 0.31 : 0.36);
      const startA = -Math.PI * 0.85;
      const endA = -Math.PI * 0.15;

      // Cream washi paper fan arc
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, fanR, startA, endA);
      ctx.closePath();
      ctx.fillStyle = '#FFFDF7';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = Math.max(1.4, unit * 0.02);
      ctx.stroke();

      // Crimson rising sun motif
      ctx.beginPath();
      ctx.arc(0, -fanR * 0.58, fanR * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#E11D48';
      ctx.fill();

      // Pleated bamboo ribs
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.36)';
      ctx.lineWidth = Math.max(1, unit * 0.014);
      for (let i = 1; i < 6; i += 1) {
        const a = startA + ((endA - startA) * i) / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * fanR, Math.sin(a) * fanR);
        ctx.stroke();
      }

      // Golden pivot rivet
      ctx.beginPath();
      ctx.arc(0, 0, unit * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = '#EAB308';
      ctx.fill();
      break;
    }

    case 'beret': {
      // Jaunty Parisian beret in deep Festival blue
      ctx.translate(cx - hatUnit * 0.03, metrics.headTopY + hatUnit * 0.04);
      ctx.rotate(-0.15);

      const beretBlend: PigmentBlendResult = {
        hex: '#1D4ED8',
        highlightHex: '#60A5FA',
        shadowHex: '#1E3A8A',
        rimHex: '#93C5FD',
        nameVi: '',
        nameEn: '',
        recipeKey: 'beret',
      };

      // Cute top stem
      ctx.beginPath();
      ctx.moveTo(0, -hatUnit * 0.15);
      ctx.quadraticCurveTo(hatUnit * 0.03, -hatUnit * 0.26, hatUnit * 0.08, -hatUnit * 0.25);
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = Math.max(2.2, hatUnit * 0.036);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Plush beret crown
      drawClayEllipse(ctx, 0, -hatUnit * 0.04, hatUnit * 0.4, hatUnit * 0.16, -0.05, beretBlend, true);
      // Fitted headband rim
      ctx.beginPath();
      ctx.roundRect(-hatUnit * 0.27, hatUnit * 0.04, hatUnit * 0.54, hatUnit * 0.075, hatUnit * 0.04);
      ctx.fillStyle = '#1E3A8A';
      ctx.fill();
      break;
    }

    case 'hanbok': {
      // Korean royal floral hairpiece ("Jokduri") + curved silk ribbons tucked cleanly above eyes/antlers
      const hanbokLift = baseId === 'dragon' ? -hatUnit * 0.02 : 0;
      ctx.translate(cx, metrics.headTopY + hatUnit * 0.025 + hanbokLift);
      const crownBlend: PigmentBlendResult = {
        hex: '#1E293B',
        highlightHex: '#475569',
        shadowHex: '#0F172A',
        rimHex: '#94A3B8',
        nameVi: '',
        nameEn: '',
        recipeKey: 'hanbok',
      };

      // Graceful outward-swept festive silk ribbons (stay clear of eyes & dragon antlers across all 6 bases)
      ctx.fillStyle = '#EC4899';
      ctx.save();
      ctx.translate(-hatUnit * 0.21, hatUnit * 0.02);
      ctx.rotate(0.32);
      ctx.beginPath();
      ctx.roundRect(-hatUnit * 0.045, 0, hatUnit * 0.088, hatUnit * 0.145, 4);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(hatUnit * 0.21, hatUnit * 0.02);
      ctx.rotate(-0.32);
      ctx.beginPath();
      ctx.roundRect(-hatUnit * 0.043, 0, hatUnit * 0.088, hatUnit * 0.145, 4);
      ctx.fill();
      ctx.restore();

      // Cushioned Jokduri headpiece
      drawClayEllipse(ctx, 0, -hatUnit * 0.07, hatUnit * 0.22, hatUnit * 0.16, 0, crownBlend, true);

      // Traditional jewel flower pearls (gold, jade, crimson)
      const jewels: Array<[number, number, string]> = [
        [0, -hatUnit * 0.12, '#E11D48'],
        [-hatUnit * 0.11, -hatUnit * 0.06, '#FACC15'],
        [hatUnit * 0.11, -hatUnit * 0.06, '#FACC15'],
        [0, -hatUnit * 0.01, '#34D399'],
      ];
      for (const [jx, jy, col] of jewels) {
        ctx.beginPath();
        ctx.arc(jx, jy, hatUnit * 0.045, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1, hatUnit * 0.014);
        ctx.stroke();
      }
      break;
    }

    case 'lantern': {
      // Glowing Chinese crimson-and-gold pleated festival lantern on side bamboo pole
      const isDragonfly = baseId === 'dragonfly';
      const lScale = isDragonfly ? 0.84 : 0.94;
      const lu = unit * lScale;
      const swing = Math.sin(timeSec * 2.8) * 0.08;
      const anchorX = isDragonfly
        ? cx + unit * 0.46
        : baseId === 'lotus'
          ? metrics.sideAccX + unit * 0.09
          : baseId === 'dragon' || baseId === 'cat'
            ? metrics.sideAccX + unit * 0.06
            : metrics.sideAccX + unit * 0.02;
      const anchorY = isDragonfly
        ? metrics.sideAccY - unit * 0.02
        : baseId === 'dragon' || baseId === 'cat'
          ? metrics.sideAccY - unit * 0.24
          : baseId === 'lotus'
            ? metrics.sideAccY - unit * 0.16
            : metrics.sideAccY - unit * 0.14;
      ctx.translate(anchorX, anchorY);

      // Curved bamboo hook connecting cleanly back into the figurine's waist/abdomen
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = Math.max(1.8, lu * 0.026);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(
        isDragonfly ? -unit * 0.42 : baseId === 'lotus' ? -lu * 0.3 : -lu * 0.26,
        isDragonfly ? lu * 0.14 : lu * 0.24,
      );
      ctx.quadraticCurveTo(isDragonfly ? -unit * 0.18 : -lu * 0.14, -lu * 0.19, 0, -lu * 0.15);
      ctx.stroke();

      ctx.rotate(swing);

      // Soft warm glow halo
      const glow = ctx.createRadialGradient(0, lu * 0.12, 2, 0, lu * 0.12, lu * 0.3);
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
      glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, lu * 0.12, lu * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Golden lantern caps
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.roundRect(-lu * 0.105, -lu * 0.08, lu * 0.21, lu * 0.058, 2);
      ctx.roundRect(-lu * 0.105, lu * 0.275, lu * 0.21, lu * 0.058, 2);
      ctx.fill();

      // Pleated red lantern body
      drawClayEllipse(ctx, 0, lu * 0.125, lu * 0.185, lu * 0.175, 0, getPigmentMeta('gac'), true);

      // Gold pleat ribs
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = Math.max(1.2, lu * 0.016);
      ctx.beginPath();
      ctx.ellipse(0, lu * 0.125, lu * 0.08, lu * 0.165, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Swaying silk tassel
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = Math.max(2, lu * 0.032);
      ctx.beginPath();
      ctx.moveTo(0, lu * 0.33);
      ctx.lineTo(0, lu * 0.47);
      ctx.stroke();
      break;
    }

    case 'ushanka': {
      // Cozy Russian winter fur-trimmed Ushanka hat perched neatly above eyes, stamens, whiskers & splayed ears
      const ushankaLift = baseId === 'lotus' || baseId === 'cat' ? -hatUnit * 0.03 : 0;
      ctx.translate(cx, metrics.headTopY + hatUnit * 0.015 + ushankaLift);
      const hatBlend: PigmentBlendResult = {
        hex: '#334155',
        highlightHex: '#64748B',
        shadowHex: '#0F172A',
        rimHex: '#94A3B8',
        nameVi: '',
        nameEn: '',
        recipeKey: 'ushanka',
      };
      const furBlend = getPigmentMeta('rice');

      // Ear flaps tucked gracefully beside temples (never obstructing eyes, whiskers, or bunny ears)
      const flapX = baseId === 'rabbit' ? hatUnit * 0.33 : hatUnit * 0.37;
      drawClayEllipse(ctx, -flapX, hatUnit * 0.145, hatUnit * 0.082, hatUnit * 0.14, 0.16, hatBlend, false);
      drawClayEllipse(ctx, flapX, hatUnit * 0.145, hatUnit * 0.082, hatUnit * 0.14, -0.16, hatBlend, false);

      // Main winter crown
      drawClayEllipse(ctx, 0, -hatUnit * 0.07, hatUnit * 0.355, hatUnit * 0.195, 0, hatBlend, true);

      // Plush front cream fur cuff
      ctx.beginPath();
      ctx.roundRect(-hatUnit * 0.31, -hatUnit * 0.11, hatUnit * 0.62, hatUnit * 0.175, hatUnit * 0.085);
      ctx.fillStyle = createClayGradient(ctx, 0, 0, hatUnit * 0.34, furBlend);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = Math.max(1.2, hatUnit * 0.018);
      ctx.stroke();

      // Warm golden folk medallion pin
      ctx.beginPath();
      ctx.arc(0, -hatUnit * 0.02, hatUnit * 0.056, 0, Math.PI * 2);
      ctx.fillStyle = '#EAB308';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -hatUnit * 0.02, hatUnit * 0.026, 0, Math.PI * 2);
      ctx.fillStyle = '#E11D48';
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Trace each folk silhouette's exact sculpted clay interior so bamboo-comb grooves stay 100%
 * clipped inside the body (even for narrow segmented dragonfly tails & tapered carp torsos).
 */
function traceBodyClipPath(
  ctx: CanvasRenderingContext2D,
  baseId: FolkBaseId,
  cx: number,
  cy: number,
  unit: number,
  metrics: FolkBodyMetrics,
): void {
  ctx.beginPath();
  switch (baseId) {
    case 'carp': {
      ctx.moveTo(cx, cy - unit * 0.47);
      ctx.bezierCurveTo(
        cx + unit * 0.34,
        cy - unit * 0.47,
        cx + unit * 0.48,
        cy - unit * 0.22,
        cx + unit * 0.43,
        cy + unit * 0.07,
      );
      ctx.bezierCurveTo(
        cx + unit * 0.38,
        cy + unit * 0.3,
        cx + unit * 0.16,
        cy + unit * 0.48,
        cx,
        cy + unit * 0.48,
      );
      ctx.bezierCurveTo(
        cx - unit * 0.16,
        cy + unit * 0.48,
        cx - unit * 0.38,
        cy + unit * 0.3,
        cx - unit * 0.43,
        cy + unit * 0.07,
      );
      ctx.bezierCurveTo(
        cx - unit * 0.48,
        cy - unit * 0.22,
        cx - unit * 0.34,
        cy - unit * 0.47,
        cx,
        cy - unit * 0.47,
      );
      ctx.closePath();
      break;
    }
    case 'dragonfly': {
      // Exact union of head + 3 segmented tail beads (never floating outside thin tail!)
      ctx.ellipse(cx, cy - unit * 0.18, unit * 0.37, unit * 0.32, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + unit * 0.23, cy + unit * 0.08);
      ctx.ellipse(cx, cy + unit * 0.08, unit * 0.23, unit * 0.19, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + unit * 0.17, cy + unit * 0.27);
      ctx.ellipse(cx, cy + unit * 0.27, unit * 0.17, unit * 0.15, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + unit * 0.12, cy + unit * 0.44);
      ctx.ellipse(cx, cy + unit * 0.44, unit * 0.12, unit * 0.12, 0, 0, Math.PI * 2);
      break;
    }
    case 'dragon': {
      ctx.ellipse(cx, cy - unit * 0.14, unit * 0.42, unit * 0.36, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + unit * 0.35, cy + unit * 0.22);
      ctx.ellipse(cx, cy + unit * 0.22, unit * 0.35, unit * 0.31, 0, 0, Math.PI * 2);
      break;
    }
    case 'cat': {
      ctx.ellipse(cx, cy - unit * 0.14, unit * 0.43, unit * 0.36, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + unit * 0.38, cy + unit * 0.24);
      ctx.ellipse(cx, cy + unit * 0.24, unit * 0.38, unit * 0.31, 0, 0, Math.PI * 2);
      break;
    }
    case 'rabbit': {
      ctx.ellipse(cx, cy - unit * 0.12, unit * 0.41, unit * 0.35, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + unit * 0.39, cy + unit * 0.24);
      ctx.ellipse(cx, cy + unit * 0.24, unit * 0.39, unit * 0.33, 0, 0, Math.PI * 2);
      break;
    }
    case 'lotus':
    default: {
      ctx.ellipse(cx, metrics.clipCy, metrics.clipRx, metrics.clipRy, 0, 0, Math.PI * 2);
      break;
    }
  }
}

/**
 * Draw carved bamboo-comb ("lược tre") recessed grooves as smooth, curved,
 * subtly beveled clay indentations wrapping gently over the 2.5D rounded clay belly.
 */
function drawCarvedGrooves(
  ctx: CanvasRenderingContext2D,
  dna: FigurineDNA,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  centerCx: number,
  centerCy: number,
  unit: number,
  blend: ClayColorRamp,
): void {
  if (dna.grooves.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const toothGap = Math.max(2.1, unit * 0.032);

  for (const [gx0, gy0, gx1, gy1] of dna.grooves) {
    const x0 = boxX + (gx0 / 255) * boxW;
    const y0 = boxY + (gy0 / 255) * boxH;
    const x1 = boxX + (gx1 / 255) * boxW;
    const y1 = boxY + (gy1 / 255) * boxH;

    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const nx = -dy / len;
    const ny = dx / len;

    // Subtle spherical curvature bow away from body center so grooves hug the rounded clay form
    const midX = (x0 + x1) * 0.5;
    const midY = (y0 + y1) * 0.5;
    const relX = midX - centerCx;
    const relY = midY - centerCy;
    const radialDist = Math.hypot(relX, relY);
    const bowAmt = Math.min(unit * 0.08, len * 0.16);
    const bowSign =
      radialDist > 2 ? Math.sign(relX * nx + relY * ny) || 1 : 1;
    const ctrlX = midX + nx * bowAmt * bowSign;
    const ctrlY = midY + ny * bowAmt * bowSign;

    // 3 fine parallel bamboo-comb indentations tinted to match the sculpted clay's own shadow & specular lip
    for (const tooth of [-1, 0, 1]) {
      const ox = nx * tooth * toothGap;
      const oy = ny * tooth * toothGap;

      // Soft outer displaced clay trough shadow
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.moveTo(x0 + ox, y0 + oy);
      ctx.quadraticCurveTo(ctrlX + ox, ctrlY + oy, x1 + ox, y1 + oy);
      ctx.strokeStyle = blend.shadowHex;
      ctx.lineWidth = Math.max(2.2, unit * 0.028);
      ctx.stroke();

      // Core recessed crease
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.moveTo(x0 + ox, y0 + oy);
      ctx.quadraticCurveTo(ctrlX + ox, ctrlY + oy, x1 + ox, y1 + oy);
      ctx.strokeStyle = 'rgba(48, 22, 8, 0.85)';
      ctx.lineWidth = Math.max(1.2, unit * 0.017);
      ctx.stroke();

      // Subtle warm clay highlight ridge bevel along lower lip
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.moveTo(x0 + ox + 0.9, y0 + oy + 1.1);
      ctx.quadraticCurveTo(ctrlX + ox + 0.9, ctrlY + oy + 1.1, x1 + ox + 0.9, y1 + oy + 1.1);
      ctx.strokeStyle = blend.highlightHex;
      ctx.lineWidth = Math.max(0.9, unit * 0.013);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Soft, warm floating bamboo-comb shimmer cue shown ONLY before the first groove is carved
 * in Step 3 Comb Mode (never slicing across hat or eyes; fades out smoothly once carved).
 */
function drawCombIntroCue(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bodyCy: number,
  unit: number,
  timeSec: number,
  opacity = 1,
): void {
  if (opacity <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  const cycle = (timeSec * 0.55) % 1;
  // Gentle fade-in and fade-out at swipe ends
  const envelope = Math.sin(cycle * Math.PI);
  const alpha = (0.28 + envelope * 0.64) * opacity;

  const p0x = cx - unit * 0.24;
  const p0y = bodyCy + unit * 0.16;
  const ctrlX = cx + unit * 0.04;
  const ctrlY = bodyCy + unit * 0.34;
  const p1x = cx + unit * 0.28;
  const p1y = bodyCy + unit * 0.14;

  // Soft glowing curved swipe ribbon preview on lower clay belly
  const ribbonGrad = ctx.createLinearGradient(p0x, p0y, p1x, p1y);
  ribbonGrad.addColorStop(0, 'rgba(254, 240, 138, 0)');
  ribbonGrad.addColorStop(0.5, `rgba(254, 243, 199, ${(alpha * 0.92).toFixed(3)})`);
  ribbonGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.strokeStyle = ribbonGrad;
  ctx.lineWidth = Math.max(5, unit * 0.068);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0x, p0y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, p1x, p1y);
  ctx.stroke();

  // Warm golden inner shimmer thread
  ctx.strokeStyle = `rgba(255, 251, 235, ${(alpha * 0.68).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.8, unit * 0.022);
  ctx.beginPath();
  ctx.moveTo(p0x, p0y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, p1x, p1y);
  ctx.stroke();

  // Point along quadratic curve at t = cycle
  const inv = 1 - cycle;
  const gx = inv * inv * p0x + 2 * inv * cycle * ctrlX + cycle * cycle * p1x;
  const gy = inv * inv * p0y + 2 * inv * cycle * ctrlY + cycle * cycle * p1y;

  // Tiny warm bamboo comb silhouette gliding smoothly along the cue arc
  ctx.translate(gx, gy);
  ctx.rotate(-0.35 + cycle * 0.4);
  ctx.globalAlpha = alpha;
  const cw = Math.max(18, unit * 0.24);
  const ch = Math.max(9, unit * 0.11);
  // Teeth
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = Math.max(1.3, unit * 0.016);
  for (let i = -2; i <= 2; i += 1) {
    const tx = (i / 2) * cw * 0.34;
    ctx.beginPath();
    ctx.moveTo(tx, -ch * 0.1);
    ctx.lineTo(tx, ch * 0.55);
    ctx.stroke();
  }
  // Golden bamboo spine
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-cw * 0.5, -ch * 0.5, cw, ch * 0.52, ch * 0.24);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Shared 2.5D Subsurface Figurine Renderer (`renderFigurine`).
 * Guarantees identical hand-sculpted figurine rendering on `/`, PNG Postcards, and `/stage`.
 */
export function renderFigurine(
  ctx: CanvasRenderingContext2D,
  dna: FigurineDNA,
  rect: CanvasRect,
  anim: FigurineAnimState,
): void {
  ctx.save();

  const layout = getFigurineLayout(rect);
  const { unit, cx, bodyCy, stickTopY, stickBottomY, whistleY } = layout;

  const bounce = anim.bounce ?? 0;
  const wobble = anim.wobble ?? 0;
  const whistlePulse = anim.whistlePulse ?? 0;
  const snapPop = Number.isFinite(anim.snapPop) ? Math.max(-0.32, Math.min(0.35, anim.snapPop ?? 0)) : 0;

  // Natural gentle bamboo sway anchored at base of skewer
  const idleSway = anim.steady ? 0 : Math.sin(anim.timeSec * 1.9 + (dna.seed % 17)) * 0.028 + wobble * 0.08;
  ctx.translate(cx, stickBottomY);
  ctx.rotate(idleSway);
  ctx.translate(-cx, -stickBottomY);

  // 1. Bamboo skewer + visibly mounted red-gac "tò te" clay whistle
  drawBambooStickAndWhistle(ctx, cx, stickTopY, stickBottomY, whistleY, unit, whistlePulse);

  // 2. Sculpted clay figurine body with volume-preserving squash/stretch
  const mixFactor = Math.max(0, Math.min(1, dna.mix / 100));
  const primaryBlend = mixPigments(dna.p1, dna.p2, mixFactor);
  const darkClay = isDarkClayHex(primaryBlend.hex);
  const secondaryBlend: PigmentBlendResult =
    dna.accent === 'mix'
      ? primaryBlend
      : (() => {
          const secondaryMeta = getPigmentMeta(
            dna.accent ?? (dna.p2 === dna.p1 ? 'hoe' : dna.p2),
          );
          return {
            hex: secondaryMeta.hex,
            highlightHex: secondaryMeta.highlightHex,
            shadowHex: secondaryMeta.shadowHex,
            rimHex: secondaryMeta.rimHex,
            nameVi: secondaryMeta.nameVi,
            nameEn: secondaryMeta.nameEn,
            recipeKey: secondaryMeta.id,
          };
        })();

  const userSquashX = 1 + dna.squash / 120;
  const bounceSquashX = 1 + Math.sin(anim.timeSec * 12) * bounce * 0.1;
  const snapSquashX = 1 + snapPop;
  const sx = userSquashX * bounceSquashX * snapSquashX;
  const sy = 1 / Math.sqrt(Math.max(0.65, sx));

  ctx.save();
  ctx.translate(cx, bodyCy);
  ctx.scale(sx, sy);
  ctx.translate(-cx, -bodyCy);

  const metrics = drawFolkBody(
    ctx,
    dna.baseId,
    cx,
    bodyCy,
    unit,
    primaryBlend,
    secondaryBlend,
    anim.timeSec,
    dna.accId,
  );

  // Subtle deterministic hand-ground botanical rice-dough speckles
  if (!anim.compact) {
    const rng = mulberry32(dna.seed);
    ctx.save();
    for (let i = 0; i < 14; i += 1) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * unit * 0.32;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, bodyCy + Math.sin(a) * d, 1.1 + rng() * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.08)';
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Carved bamboo-comb grooves cleanly clipped to the exact folk body silhouette so lines never float in mid-air
  if (dna.grooves.length > 0) {
    ctx.save();
    traceBodyClipPath(ctx, dna.baseId, cx, bodyCy, unit, metrics);
    ctx.clip();
    drawCarvedGrooves(
      ctx,
      dna,
      layout.grooveBoxX,
      layout.grooveBoxY,
      layout.grooveBoxW,
      layout.grooveBoxH,
      cx,
      metrics.clipCy,
      unit,
      primaryBlend,
    );
    ctx.restore();
  }

  // 4. Expressive glossy sesame-seed clay face (auto-contrasted on dark lacquer clay)
  drawClayFace(ctx, dna.faceId, cx, metrics.faceY, unit * metrics.faceScale, darkClay);

  // 5. Cultural accessory (Nón Lá, Sensu, Beret, Hanbok, Lantern, Ushanka)
  drawCulturalAccessory(ctx, dna.accId, dna.baseId, cx, metrics, unit, anim.timeSec);

  // Warm floating bamboo-comb shimmer cue ONLY before first groove is carved (fades out gently once carved)
  const combCueOpacity =
    anim.combCueAlpha !== undefined
      ? anim.combCueAlpha
      : anim.highlightComb && dna.grooves.length === 0
        ? 1
        : 0;
  if (combCueOpacity > 0.02) {
    drawCombIntroCue(ctx, cx, bodyCy, unit, anim.timeSec, combCueOpacity);
  }

  ctx.restore();
  ctx.restore();
}
