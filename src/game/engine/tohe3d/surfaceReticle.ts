/**
 * Pure 2D projection, rendering, and cursor helpers for the 3D-to-2D clay surface reticle
 * and perpendicular 3-tooth bamboo comb preview strokes.
 */
import type { CraftPhase } from '@/game/engine/craftLoopEngine';

export interface ClaySurfacePick {
  hit: boolean;
  /** Projected hit point in normalized [0..1] canvas coordinates */
  nx: number;
  ny: number;
  /** Camera distance scale factor (>1 closer, <1 farther) */
  depthScale: number;
  /** Screen-space surface normal azimuth angle in radians (canvas +Y down) */
  normalAngle: number;
  /** Foreshortening ratio dot(worldNormal, viewDir) clamped to [0.08..1] */
  foreshorten: number;
}

export interface ReticleGeometry {
  cx: number;
  cy: number;
  majorRadius: number;
  minorRadius: number;
  /** Canvas ellipse rotation (radians): major axis aligned to surface tangent */
  rotation: number;
  showCombTicks: boolean;
}

export interface CombToothSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BenchCursorOptions {
  interactive: boolean;
  phase: CraftPhase;
  combActive: boolean;
  dyeReady: boolean;
}

export function createEmptySurfacePick(): ClaySurfacePick {
  return {
    hit: false,
    nx: 0,
    ny: 0,
    depthScale: 1,
    normalAngle: 0,
    foreshorten: 1,
  };
}

/**
 * Compute perspective-foreshortened 2D ellipse parameters from a 3D surface pick.
 * The minor axis aligns with the projected surface normal (foreshortened by `pick.foreshorten`),
 * while the major axis aligns with the local tangent (`pick.normalAngle + Math.PI / 2`).
 */
export function computeReticleGeometry(
  pick: Readonly<ClaySurfacePick>,
  width: number,
  height: number,
  phase: CraftPhase,
  combActive: boolean,
): ReticleGeometry | null {
  if (!pick.hit || phase === 'serve' || width <= 0 || height <= 0) return null;

  const minDim = Math.min(width, height);
  const baseRadius =
    phase === 'dye'
      ? Math.max(14, Math.min(26, minDim * 0.048))
      : phase === 'style' && combActive
        ? Math.max(11, Math.min(20, minDim * 0.036))
        : Math.max(10, Math.min(18, minDim * 0.032));

  const depthScale = Math.max(0.55, Math.min(1.65, pick.depthScale));
  const foreshorten = Math.max(0.08, Math.min(1, pick.foreshorten));
  const majorRadius = baseRadius * depthScale;
  const minorRadius = Math.max(2.5, majorRadius * foreshorten);

  return {
    cx: pick.nx * width,
    cy: pick.ny * height,
    majorRadius,
    minorRadius,
    rotation: pick.normalAngle + Math.PI * 0.5,
    showCombTicks: phase === 'style' && combActive,
  };
}

/**
 * Draw the perspective-foreshortened 2D surface reticle onto the overlay canvas.
 */
export function drawSurfaceReticle(
  ctx: CanvasRenderingContext2D,
  pick: Readonly<ClaySurfacePick>,
  width: number,
  height: number,
  phase: CraftPhase,
  combActive: boolean,
  timeSec: number,
): void {
  const geom = computeReticleGeometry(pick, width, height, phase, combActive);
  if (!geom) return;

  const { cx, cy, majorRadius, minorRadius, rotation, showCombTicks } = geom;
  const pulse = 1 + Math.sin(timeSec * 4.2) * 0.035;
  const rx = majorRadius * pulse;
  const ry = Math.max(2.2, minorRadius * pulse);

  ctx.save();

  // Outer ivory contrast halo so the ring stays legible on both dark and light clay
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rotation, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 253, 246, 0.9)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Primary surface-hugging ring colored by active tool / phase
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rotation, 0, Math.PI * 2);
  ctx.strokeStyle =
    phase === 'dye'
      ? 'rgba(217, 119, 6, 0.92)'
      : showCombTicks
        ? 'rgba(201, 59, 43, 0.95)'
        : 'rgba(180, 83, 9, 0.88)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Subtle translucent fill to accentuate foreshortened plane tilt
  ctx.fillStyle =
    phase === 'dye'
      ? 'rgba(254, 243, 199, 0.14)'
      : showCombTicks
        ? 'rgba(201, 59, 43, 0.12)'
        : 'rgba(255, 253, 246, 0.12)';
  ctx.fill();

  // In Style + Comb mode, draw 3 tangent-aligned tooth ticks across the reticle
  if (showCombTicks) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    const tickSpread = rx * 0.52;
    const tickHalfLen = Math.max(2.5, Math.min(6, ry * 0.48));
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 253, 246, 0.95)';
    ctx.lineWidth = 2.8;
    for (const tx of [-tickSpread, 0, tickSpread]) {
      ctx.beginPath();
      ctx.moveTo(tx, -tickHalfLen);
      ctx.lineTo(tx, tickHalfLen);
      ctx.stroke();
    }
    ctx.strokeStyle = '#1C140D';
    ctx.lineWidth = 1.4;
    for (const tx of [-tickSpread, 0, tickSpread]) {
      ctx.beginPath();
      ctx.moveTo(tx, -tickHalfLen);
      ctx.lineTo(tx, tickHalfLen);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Center contact dot scaled by depth
    const dotR = Math.max(1.5, Math.min(3.2, 2.1 * pick.depthScale));
    ctx.beginPath();
    ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 253, 246, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 20, 13, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Compute three parallel comb-tooth stroke segments offset perpendicular to the drag direction.
 * Works cleanly for horizontal, vertical, diagonal, and near-zero-length drags.
 */
export function computeCombToothSegments(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  spacing = 4,
): [CombToothSegment, CombToothSegment, CombToothSegment] {
  const dx = endX - startX;
  const dy = endY - startY;
  const len = Math.hypot(dx, dy);
  const nx = len > 1e-3 ? -dy / len : 0;
  const ny = len > 1e-3 ? dx / len : 1;

  const makeSeg = (offset: number): CombToothSegment => ({
    x1: startX + nx * offset,
    y1: startY + ny * offset,
    x2: endX + nx * offset,
    y2: endY + ny * offset,
  });

  return [makeSeg(-spacing), makeSeg(0), makeSeg(spacing)];
}

/**
 * Resolve phase- and tool-aware Tailwind cursor classes for the workbench overlay canvas.
 */
export function resolveBenchCursorClass({
  interactive,
  phase,
  combActive,
  dyeReady,
}: BenchCursorOptions): string {
  if (!interactive) return 'pointer-events-none cursor-default';
  if (phase === 'serve') return 'cursor-grab active:cursor-grabbing';
  if (phase === 'style') {
    return combActive ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing';
  }
  if (phase === 'sculpt') return 'cursor-crosshair';
  // phase === 'dye'
  return dyeReady ? 'cursor-pointer active:cursor-grabbing' : 'cursor-default';
}
