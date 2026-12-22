/**
 * Pure 2D workbench overlay helpers for `GameBenchCanvas`:
 *  - Phase- and tool-aware cursor mode & CSS cursor class resolution
 *  - Tangent-aligned 3-tooth bamboo comb preview rendering (perpendicular normal offset)
 *  - Lightweight 2D hover ring & minimal bamboo comb nib indicator
 *
 * Works identically in both 3D WebGL mode and the 2D illustrated fallback mode,
 * with zero per-frame object allocations during drawing.
 */
import type { CraftPhase } from '@/game/engine/craftLoopEngine';

export const COMB_TOOTH_OFFSETS = [-4, 0, 4] as const;

export type BenchCursorMode = 'carve' | 'knead' | 'sculpt' | 'orbit' | 'idle';

export interface BenchCursorInput {
  phase: CraftPhase;
  combActive: boolean;
  dyeReady: boolean;
  sculptActive: boolean;
}

export function resolveBenchCursorMode({
  phase,
  combActive,
  dyeReady,
  sculptActive,
}: BenchCursorInput): BenchCursorMode {
  if (phase === 'style' && combActive) return 'carve';
  if (phase === 'dye') return dyeReady ? 'knead' : 'idle';
  if (phase === 'sculpt') return sculptActive ? 'sculpt' : 'idle';
  if (phase === 'style' || phase === 'serve') return 'orbit';
  return 'idle';
}

export function isHoverReticleMode(mode: BenchCursorMode): boolean {
  return mode === 'carve' || mode === 'knead' || mode === 'sculpt';
}

export function getBenchCursorClass(
  input: BenchCursorInput & { interactive: boolean },
): string {
  if (!input.interactive) return 'pointer-events-none cursor-default';
  const mode = resolveBenchCursorMode(input);
  switch (mode) {
    case 'carve':
      return 'cursor-crosshair';
    case 'knead':
    case 'sculpt':
      return 'cursor-pointer';
    case 'orbit':
      return 'cursor-grab active:cursor-grabbing';
    case 'idle':
    default:
      return 'cursor-default';
  }
}

/**
 * Computes the unit perpendicular normal `(-dy / len, dx / len)` for a comb drag segment.
 * Falls back to `(0, 1)` when the segment is shorter than `1e-4` px.
 */
export function computeCombNormal(
  startX: number,
  startY: number,
  curX: number,
  curY: number,
): { nx: number; ny: number } {
  const dx = curX - startX;
  const dy = curY - startY;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    return { nx: 0, ny: 1 };
  }
  return { nx: -dy / len, ny: dx / len };
}

/**
 * Draws three parallel comb preview strokes offset by `[-4, 0, 4]` px along the
 * drag segment's perpendicular normal so strokes at 0°, 45°, and 90° never collapse.
 */
export function renderCombPreviewStroke(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  curX: number,
  curY: number,
): void {
  const dx = curX - startX;
  const dy = curY - startY;
  const len = Math.hypot(dx, dy);
  const nx = len < 1e-4 ? 0 : -dy / len;
  const ny = len < 1e-4 ? 1 : dx / len;

  ctx.save();
  ctx.strokeStyle = 'rgba(28, 20, 13, 0.55)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < COMB_TOOTH_OFFSETS.length; i += 1) {
    const offset = COMB_TOOTH_OFFSETS[i];
    const ox = nx * offset;
    const oy = ny * offset;
    ctx.beginPath();
    ctx.moveTo(startX + ox, startY + oy);
    ctx.lineTo(curX + ox, curY + oy);
    ctx.stroke();
  }
  ctx.restore();
}

export interface BenchHoverIndicatorParams {
  x: number;
  y: number;
  mode: BenchCursorMode;
  pressing: boolean;
  /** Optional stroke tangent angle (radians) when actively carving with the comb. */
  carveAngle?: number | null;
}

/**
 * Draws a lightweight 2D hover ring (and minimal 3-tooth bamboo comb nib in `carve` mode).
 * No-ops for `orbit` and `idle` modes.
 */
export function renderBenchHoverIndicator(
  ctx: CanvasRenderingContext2D,
  params: BenchHoverIndicatorParams,
): void {
  const { x, y, mode, pressing, carveAngle } = params;
  if (!isHoverReticleMode(mode)) return;

  ctx.save();
  ctx.translate(x, y);

  if (mode === 'carve') {
    const ringRadius = pressing ? 13 : 15;
    // Crisp light outer halo + dark bamboo ring for readability on both light clay and dark lantern night
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(92, 58, 24, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Minimal 3-tooth bamboo comb nib indicator aligned perpendicular to stroke (or gentle tilt on hover)
    const rot = carveAngle != null ? carveAngle : -Math.PI / 6;
    ctx.rotate(rot);
    ctx.lineCap = 'round';

    // Bamboo spine bar
    ctx.strokeStyle = '#916033';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4, -5.5);
    ctx.lineTo(-4, 5.5);
    ctx.stroke();

    // Three parallel comb teeth spaced by [-4, 0, 4] px
    ctx.strokeStyle = '#1C140D';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < COMB_TOOTH_OFFSETS.length; i += 1) {
      const ty = COMB_TOOTH_OFFSETS[i];
      ctx.beginPath();
      ctx.moveTo(-3.5, ty);
      ctx.lineTo(4.5, ty);
      ctx.stroke();
    }
  } else if (mode === 'knead') {
    const ringRadius = pressing ? 13 : 16;
    ctx.fillStyle = pressing ? 'rgba(201, 59, 43, 0.14)' : 'rgba(255, 253, 248, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 253, 248, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(201, 59, 43, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(201, 59, 43, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'sculpt') {
    const ringRadius = pressing ? 11 : 14;
    ctx.fillStyle = pressing ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 253, 248, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 253, 248, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 119, 6, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
