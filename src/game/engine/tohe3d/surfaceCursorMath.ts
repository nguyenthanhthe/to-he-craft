import * as THREE from 'three';
import type { CraftPhase } from '@/game/engine/craftLoopEngine';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface TangentStrokeLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Determine whether `ToHe3DStudio` should perform a pointer raycast this frame.
 * Skips raycasting when pointer is not hovering, in `serve` mode, while orbiting,
 * or in `style` orbit mode (`!combActive && !paintActive`).
 */
export function shouldPerformSurfaceRaycast(
  phase: CraftPhase,
  combActive: boolean,
  pointerOver: boolean,
  isOrbiting: boolean,
  paintActive = false,
  brushActive = false,
): boolean {
  if (!pointerOver || isOrbiting) return false;
  if (phase === 'serve') return false;
  if (phase === 'style' && !combActive && !paintActive && !brushActive) return false;
  return true;
}

/**
 * Resolve phase- and surface-hit-aware CSS cursor classes for the interactive bench canvas.
 */
export function resolveBenchCursorClass(
  interactive: boolean,
  phase: CraftPhase,
  combActive: boolean,
  overClay3D: boolean,
  paintActive = false,
  brushActive = false,
): string {
  if (!interactive) return 'pointer-events-none cursor-default';
  if (phase === 'serve' || (phase === 'style' && !combActive && !paintActive && !brushActive)) {
    return 'cursor-grab active:cursor-grabbing';
  }
  return overClay3D ? 'cursor-none' : 'cursor-crosshair';
}

/**
 * Compute parallel 2D comb preview lines offset perpendicular to the stroke tangent
 * so horizontal, vertical, and diagonal fallback strokes stay separated.
 */
export function computeTangentStrokeOffsets(
  startX: number,
  startY: number,
  curX: number,
  curY: number,
  offsets: readonly number[] = [-4.5, 0, 4.5],
): TangentStrokeLine[] {
  const dx = curX - startX;
  const dy = curY - startY;
  const len = Math.hypot(dx, dy);
  const perpX = len >= 1 ? -dy / len : 0;
  const perpY = len >= 1 ? dx / len : 1;

  return offsets.map((offset) => {
    const ox = perpX * offset;
    const oy = perpY * offset;
    return {
      x1: startX + ox,
      y1: startY + oy,
      x2: curX + ox,
      y2: curY + oy,
    };
  });
}

/**
 * Compute a right-handed orthonormal basis `(outX, outY, outZ)` for the 3D bamboo comb:
 *  - `outY`: outward surface normal (teeth point along `-outY` toward the clay, spine at `+outY`)
 *  - `outZ`: stroke travel tangent projected onto the surface tangent plane
 *  - `outX`: `outY × outZ`, aligning the comb spine & 11 teeth perpendicular to the drag direction
 *
 * Writes into caller-provided `THREE.Vector3` scratch objects to avoid per-frame allocations.
 */
export function computeCombOrientationBasis(
  normal: THREE.Vector3,
  strokeDirX: number,
  strokeDirY: number,
  camRight: THREE.Vector3,
  camUp: THREE.Vector3,
  outX: THREE.Vector3,
  outY: THREE.Vector3,
  outZ: THREE.Vector3,
): void {
  outY.copy(normal).normalize();

  const dirLen = Math.hypot(strokeDirX, strokeDirY);
  const sx = dirLen > 1e-4 ? strokeDirX / dirLen : 1;
  const sy = dirLen > 1e-4 ? strokeDirY / dirLen : 0;

  // Screen +Y points downward while camera +Up points upward
  outZ
    .copy(camRight)
    .multiplyScalar(sx)
    .addScaledVector(camUp, -sy);

  // Project onto the tangent plane orthogonal to the surface normal
  outZ.addScaledVector(outY, -outZ.dot(outY));

  if (outZ.lengthSq() < 1e-5) {
    outZ.copy(camRight).addScaledVector(outY, -camRight.dot(outY));
  }
  if (outZ.lengthSq() < 1e-5) {
    outZ.copy(camUp).addScaledVector(outY, -camUp.dot(outY));
  }
  if (outZ.lengthSq() < 1e-5) {
    outZ.set(1, 0, 0).addScaledVector(outY, -outY.x);
  }
  outZ.normalize();

  // Right-handed basis: X = Y × Z so X × Y = Z
  outX.crossVectors(outY, outZ).normalize();
  // Re-orthogonalize Z = X × Y for numerical cleanliness
  outZ.crossVectors(outX, outY).normalize();
}

/**
 * Convert a live canvas pixel `(x, y)` on a `(width x height)` viewport at camera `zoom`
 * into canonical 1:1 camera `[0..1]` UV coordinates matching `buildCarvedGrooves3D`.
 * Accounts for perspective zoom scaling around the camera optical center so comb grooves
 * stay aligned when zoomed in or out.
 */
export function projectCanvasToCanonicalUv(
  x: number,
  y: number,
  width: number,
  height: number,
  zoom = 1,
): { u: number; v: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const safeZoom = Math.max(0.5, Math.min(2.5, Number.isFinite(zoom) ? zoom : 1));
  const rawU = (x - safeW * 0.5) / safeH;
  const rawV = (y - safeH * 0.5) / safeH;
  return {
    u: Math.max(0, Math.min(1, 0.5 + rawU / safeZoom)),
    v: Math.max(0, Math.min(1, 0.5 + rawV / safeZoom)),
  };
}
