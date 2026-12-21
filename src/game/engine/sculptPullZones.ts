/**
 * 3D Pull-to-Emerge Zone Definitions & Pure Deformation/Scoring Math for Phase 2 Sculpting.
 *
 * Pure module (zero DOM/WebGL dependency) so all 10 mascots' pull zones, directional
 * screen-projected drag evaluation, appendage emergence transforms, and vertex pull-and-pinch
 * deformation math are deterministically unit-testable.
 */
import type { FolkBaseId } from '@/atelier/engine/figurineDna';

export interface SculptPullZone3D {
  id: string;
  /** Local 3D anchor point in figurinePivot space where the glowing clay pinch zone sits. */
  anchor: readonly [number, number, number];
  /** Local 3D pull vector from anchor to target (magnitude = ideal pull distance in 3D units). */
  pullDir: readonly [number, number, number];
  /** Generous 3D pinch zone radius in figurinePivot units. */
  radius: number;
}

export interface PullPoint2D {
  x: number;
  y: number;
}

export interface PullZoneEvaluation {
  /** Whether the stroke started near or passed through the active 3D pull zone. */
  nearZone: boolean;
  /** 0..1 directional pull progress along the target vector (drives live appendage emergence). */
  progress: number;
  /** Whether the pull reached completion threshold. */
  complete: boolean;
  /** Accuracy score in 0.45..1.0 for `recordSculptStroke` (0 if incomplete). */
  accuracy: number;
  /** True when the player dragged meaningfully (>18px) without completing the active pull zone. */
  offTarget: boolean;
}

export interface PartEmergenceTransform {
  visible: boolean;
  scale: number;
  position: [number, number, number];
}

/**
 * Two 3D pull zones per folk mascot, mapped 1-to-1 to sculpt steps 0 and 1 in `craftLoopEngine.ts`
 * and to `sculptParts[0]` / `sculptParts[1]` in `mascots3d.ts`.
 */
export const MASCOT_PULL_ZONES_3D: Record<FolkBaseId, [SculptPullZone3D, SculptPullZone3D]> = {
  carp: [
    { id: 'carp-tail', anchor: [0.0, -0.34, 0.08], pullDir: [0.0, -0.46, 0.0], radius: 0.30 },
    { id: 'carp-dorsal', anchor: [0.24, 0.20, 0.06], pullDir: [0.42, 0.22, -0.06], radius: 0.30 },
  ],
  lotus: [
    { id: 'lotus-left-petals', anchor: [-0.28, 0.16, 0.16], pullDir: [-0.46, 0.14, 0.04], radius: 0.30 },
    { id: 'lotus-right-petals', anchor: [0.28, 0.16, 0.16], pullDir: [0.46, 0.14, 0.04], radius: 0.30 },
  ],
  dragon: [
    { id: 'dragon-s-neck', anchor: [0.26, -0.14, 0.02], pullDir: [0.42, 0.24, -0.08], radius: 0.30 },
    { id: 'dragon-crest', anchor: [0.0, 0.68, 0.10], pullDir: [0.0, 0.44, -0.04], radius: 0.28 },
  ],
  cat: [
    { id: 'cat-left-ear', anchor: [-0.24, 0.72, 0.08], pullDir: [-0.24, 0.40, 0.0], radius: 0.28 },
    { id: 'cat-right-ear', anchor: [0.24, 0.72, 0.08], pullDir: [0.24, 0.40, 0.0], radius: 0.28 },
  ],
  dragonfly: [
    { id: 'dragonfly-left-wing', anchor: [-0.22, 0.20, 0.06], pullDir: [-0.54, 0.08, -0.02], radius: 0.30 },
    { id: 'dragonfly-right-wing', anchor: [0.22, 0.20, 0.06], pullDir: [0.54, 0.08, -0.02], radius: 0.30 },
  ],
  rabbit: [
    { id: 'rabbit-left-ear', anchor: [-0.18, 0.72, 0.06], pullDir: [-0.18, 0.46, 0.0], radius: 0.28 },
    { id: 'rabbit-right-ear', anchor: [0.18, 0.72, 0.06], pullDir: [0.18, 0.46, 0.0], radius: 0.28 },
  ],
  phoenix: [
    { id: 'phoenix-tail-plumes', anchor: [0.0, -0.32, 0.04], pullDir: [0.0, -0.48, -0.04], radius: 0.30 },
    { id: 'phoenix-crest', anchor: [0.0, 0.70, 0.08], pullDir: [0.0, 0.42, -0.08], radius: 0.28 },
  ],
  buffalo: [
    { id: 'buffalo-left-horn', anchor: [-0.26, 0.68, 0.08], pullDir: [-0.36, 0.34, 0.06], radius: 0.28 },
    { id: 'buffalo-right-horn', anchor: [0.26, 0.68, 0.08], pullDir: [0.36, 0.34, 0.06], radius: 0.28 },
  ],
  teu: [
    { id: 'teu-cheeks', anchor: [0.22, 0.12, 0.20], pullDir: [0.42, 0.10, 0.0], radius: 0.30 },
    { id: 'teu-topknot', anchor: [0.0, 0.72, 0.06], pullDir: [0.0, 0.40, 0.0], radius: 0.28 },
  ],
  monkey: [
    { id: 'monkey-headband', anchor: [0.0, 0.68, 0.14], pullDir: [0.0, 0.38, 0.0], radius: 0.28 },
    { id: 'monkey-cloud-staff', anchor: [-0.28, 0.16, 0.08], pullDir: [-0.32, 0.42, -0.02], radius: 0.30 },
  ],
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Evaluate a pointer drag in 3D screen-projected canvas space against the active pull zone.
 * Works whether the player grabs directly on the zone beacon or drags cleanly through it.
 */
export function evaluatePullZoneDrag(
  zoneOrigin: PullPoint2D,
  zoneTarget: PullPoint2D,
  zoneRadiusPx: number,
  dragOrigin: PullPoint2D,
  dragCurrent: PullPoint2D,
  samples: ReadonlyArray<PullPoint2D>,
): PullZoneEvaluation {
  const tx = zoneTarget.x - zoneOrigin.x;
  const ty = zoneTarget.y - zoneOrigin.y;
  const targetLen = Math.max(28, Math.hypot(tx, ty));
  const dirX = tx / targetLen;
  const dirY = ty / targetLen;

  const grabTol = Math.max(44, zoneRadiusPx * 1.45);

  // Find the sample closest to the zone origin so dragging through the zone counts smoothly
  let bestDist = Math.hypot(dragOrigin.x - zoneOrigin.x, dragOrigin.y - zoneOrigin.y);
  let anchorSample: PullPoint2D = dragOrigin;
  for (const s of samples) {
    const d = Math.hypot(s.x - zoneOrigin.x, s.y - zoneOrigin.y);
    if (d < bestDist) {
      bestDist = d;
      anchorSample = s;
    }
  }

  const nearZone = bestDist <= grabTol;

  // Compute total drag distance for off-target detection
  const rawDragLen = Math.hypot(dragCurrent.x - dragOrigin.x, dragCurrent.y - dragOrigin.y);

  if (!nearZone) {
    return {
      nearZone: false,
      progress: 0,
      complete: false,
      accuracy: 0,
      offTarget: rawDragLen >= 18,
    };
  }

  // Project drag vector from the grab point along the 3D-projected pull direction
  const dx = dragCurrent.x - anchorSample.x;
  const dy = dragCurrent.y - anchorSample.y;
  const along = dx * dirX + dy * dirY;
  const perp = Math.abs(dx * -dirY + dy * dirX);

  const progress = clamp01(along / (targetLen * 0.82));
  const complete = progress >= 0.65;

  const perpRatio = perp / targetLen;
  const startPrecision = clamp01(1 - bestDist / (grabTol * 1.35));
  const rawAcc = 0.56 + 0.34 * progress + 0.14 * startPrecision - 0.18 * Math.max(0, perpRatio - 0.35);
  const accuracy = complete ? Math.max(0.45, Math.min(1, rawAcc)) : 0;

  return {
    nearZone: true,
    progress,
    complete,
    accuracy,
    offTarget: !complete && rawDragLen >= 18,
  };
}

/**
 * Compute scale & position offset for an emerging mascot appendage group (`sculptParts[idx]`).
 * At `progress01 === 0`, the sub-part is hidden inside the clay blank behind `zone.anchor`.
 * At `progress01 === 1`, the transform reaches exact identity (`scale = 1`, `position = [0, 0, 0]`)
 * so completed figurines have zero socket drift or geometry mismatch.
 */
export function computePartEmergenceTransform(
  zone: SculptPullZone3D,
  progress01: number,
): PartEmergenceTransform {
  const p = clamp01(progress01);
  if (p < 0.01) {
    return { visible: false, scale: 0.15, position: [0, 0, 0] };
  }
  if (p >= 0.999) {
    return { visible: true, scale: 1, position: [0, 0, 0] };
  }
  // Smooth ease-out emergence
  const e = 1 - Math.pow(1 - p, 2.0);
  const scale = 0.28 + 0.72 * e;
  const inset = (1 - e) * 0.14;
  const [ax, ay, az] = zone.anchor;
  const [px, py, pz] = zone.pullDir;
  return {
    visible: true,
    scale,
    position: [
      ax * (1 - scale) - px * inset,
      ay * (1 - scale) - py * inset,
      az * (1 - scale) - pz * inset,
    ],
  };
}

export interface VertexPullParams {
  /** Base vertex position in doughMesh local space */
  bx: number;
  by: number;
  bz: number;
  /** Pull origin in doughMesh local space */
  originX: number;
  originY: number;
  originZ: number;
  /** Live spring pull vector in doughMesh local space */
  pullX: number;
  pullY: number;
  pullZ: number;
  /** Gaussian influence radius (default ~0.46) */
  radius: number;
  /** Completed pull zones (in doughMesh local space) where blank vertices taper inward to prevent Z-fighting */
  completedZones: ReadonlyArray<{ x: number; y: number; z: number; radius: number; weight: number }>;
  /** Overall breathing scale (e.g. 1 + sin(t) * 0.012) */
  breathe: number;
}

/**
 * Compute directional pull-and-pinch vertex displacement for a single clay blank vertex.
 * Stretches nearby vertices along the drag vector, pinches the neck perpendicular to the pull
 * axis to preserve clay volume, and tapers completed zones inward to avoid Z-fighting.
 */
export function computeVertexPullDeformation(params: VertexPullParams): [number, number, number] {
  const {
    bx,
    by,
    bz,
    originX,
    originY,
    originZ,
    pullX,
    pullY,
    pullZ,
    radius,
    completedZones,
    breathe,
  } = params;

  // 1. Completed-zone radial taper to keep clay blank cleanly inside emerged appendages
  let taper = 1.0;
  for (const cz of completedZones) {
    if (cz.weight <= 0.001) continue;
    const dx = bx - cz.x;
    const dy = by - cz.y;
    const dz = bz - cz.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    const r2 = Math.max(0.04, cz.radius * cz.radius);
    const influence = Math.exp(-d2 / (2 * r2)) * cz.weight;
    taper -= influence * 0.24;
  }
  const baseScale = breathe * Math.max(0.62, taper);

  let vx = bx * baseScale;
  let vy = by * baseScale;
  let vz = bz * baseScale;

  // 2. Live directional pull + volume-preserving clay neck pinch
  const pullMag = Math.hypot(pullX, pullY, pullZ);
  if (pullMag > 1e-4) {
    const rx = bx - originX;
    const ry = by - originY;
    const rz = bz - originZ;
    const dist2 = rx * rx + ry * ry + rz * rz;
    const invTwoR2 = 1 / (2 * Math.max(0.04, radius * radius));
    const w = Math.exp(-dist2 * invTwoR2);

    // Directional stretch toward pointer
    vx += pullX * w;
    vy += pullY * w;
    vz += pullZ * w;

    // Volume-preserving neck pinch perpendicular to pull axis in the mid-falloff band
    const invMag = 1 / pullMag;
    const dirX = pullX * invMag;
    const dirY = pullY * invMag;
    const dirZ = pullZ * invMag;
    const proj = rx * dirX + ry * dirY + rz * dirZ;
    const perpX = rx - dirX * proj;
    const perpY = ry - dirY * proj;
    const perpZ = rz - dirZ * proj;
    const pinchW = w * (1 - w) * 4 * Math.min(1, pullMag * 1.4) * 0.20;

    vx -= perpX * pinchW;
    vy -= perpY * pinchW;
    vz -= perpZ * pinchW;
  }

  return [vx, vy, vz];
}
