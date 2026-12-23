/**
 * Pure plastic vertex stamping helper for the Phase 1 deformable 3D rice-dough mesh.
 * Accumulates lasting dimples and volume-conserving rim bulges in a mutable rest-shape
 * Float32Array while keeping bottom vertices flush with the woven bamboo tray.
 */

export interface LocalPoint3 {
  x: number;
  y: number;
  z: number;
}

// Pressureless mice and touch screens usually report 0 or 0.5. Keep their
// response neutral while allowing a stylus to change the area and depth.
export function doughContact(rawPressure: number, speed: number) {
  const pressure = Number.isFinite(rawPressure) && rawPressure > 0 ? Math.min(rawPressure, 1) : .5;
  const travel = Number.isFinite(speed) ? Math.min(1,Math.max(0,speed)) : 0;
  return {
    radius: .33 + pressure*.18 - travel*.045,
    force: (.52 + pressure*.96) * (1 - .23*travel),
  };
}

export const DEFAULT_STAMP_RADIUS = 0.42;
export const MAX_STAMP_STRENGTH = 1.5;
export const MAX_PLASTIC_Y_DEPRESS = 0.28;
export const MAX_PLASTIC_Y_BULGE = 0.16;
export const MAX_PLASTIC_XZ_OFFSET = 0.22;
export const MIN_UPPER_VERTEX_Y = 0.025;

/**
 * Stamp a localized plastic finger/palm impression into `plasticPos` relative to
 * immutable `basePos` in dough-local coordinates.
 *
 * - Upper vertices (`by > 0`) inside the contact kernel depress downward and push
 *   outward into a volume-conserving ring bulge.
 * - Bottom vertices (`by <= 0`) stay strictly flush with the tray.
 * - Total displacement relative to `basePos` is clamped so repeated kneading in one
 *   spot cannot invert or clip the mesh through the tray.
 */
export function applyPlasticDoughStamp(
  basePos: Float32Array,
  plasticPos: Float32Array,
  hitLocal: LocalPoint3,
  rawStrength: number,
  rawRadius = DEFAULT_STAMP_RADIUS,
  pullX = 0,
  pullZ = 0,
): boolean {
  if (
    !Number.isFinite(hitLocal.x) ||
    !Number.isFinite(hitLocal.y) ||
    !Number.isFinite(hitLocal.z) ||
    !Number.isFinite(rawStrength) ||
    rawStrength <= 0 ||
    !Number.isFinite(rawRadius) ||
    rawRadius <= 0
  ) {
    return false;
  }

  // A drag shears the surface along the finger, leaving a ridge on the
  // leading edge. Limit the tangent so coarse pointer samples stay stable.
  const tangent = Math.hypot(pullX,pullZ);
  const tx = Number.isFinite(tangent) ? pullX / Math.max(1,tangent) : 0;
  const tz = Number.isFinite(tangent) ? pullZ / Math.max(1,tangent) : 0;
  const strength = Math.min(MAX_STAMP_STRENGTH, rawStrength);
  const radius = Math.max(0.12, Math.min(1.2, rawRadius));
  const dentSigmaSq = (radius * 0.55) * (radius * 0.55);
  const ringRadius = radius * 1.15;
  const ringSigmaSq = (radius * 0.46) * (radius * 0.46);
  const vertexCount = Math.floor(Math.min(basePos.length, plasticPos.length) / 3);

  let modified = false;

  for (let i = 0; i < vertexCount; i += 1) {
    const idx = i * 3;
    const bx = basePos[idx];
    const by = basePos[idx + 1];
    const bz = basePos[idx + 2];

    // Keep bottom hemisphere strictly flush with the bamboo tray
    if (by <= 0) {
      plasticPos[idx] = bx;
      plasticPos[idx + 1] = by;
      plasticPos[idx + 2] = bz;
      continue;
    }

    const px = plasticPos[idx];
    const py = plasticPos[idx + 1];
    const pz = plasticPos[idx + 2];

    const dx = px - hitLocal.x;
    const dz = pz - hitLocal.z;
    const distSq = dx * dx + dz * dz;
    const maxInfluence = radius * 2.6;
    if (distSq > maxInfluence * maxInfluence) {
      continue;
    }

    const dist = Math.sqrt(distSq);
    const dent = strength * Math.exp(-distSq / (2 * dentSigmaSq));
    const ringDiff = dist - ringRadius;
    const bulge = strength * 0.34 * Math.exp(-(ringDiff * ringDiff) / (2 * ringSigmaSq));

    // Taper vertical depression near the equator so the rim meets the tray smoothly
    const heightWeight = Math.min(1, by / 0.18);
    const ahead = (dx*tx + dz*tz)/radius;
    const ridge = ahead * (dent*.11 + bulge*.063);
    const yDelta = (-dent * 0.16 + bulge * 0.085 + ridge) * heightWeight;

    let pushX = 0;
    let pushZ = 0;
    if (dist > 1e-4) {
      const radialPush = (dent * 0.032 + bulge * 0.062) * heightWeight;
      pushX = (dx / dist) * radialPush;
      pushZ = (dz / dist) * radialPush;
    }

    const minY = Math.max(MIN_UPPER_VERTEX_Y, by * 0.25, by - MAX_PLASTIC_Y_DEPRESS);
    const maxY = by + MAX_PLASTIC_Y_BULGE;
    const nextY = Math.max(minY, Math.min(maxY, py + yDelta));

    const shear = dent * .19 * heightWeight;
    let offX = px + pushX + shear*tx - bx;
    let offZ = pz + pushZ + shear*tz - bz;
    const offLen = Math.hypot(offX, offZ);
    if (offLen > MAX_PLASTIC_XZ_OFFSET) {
      const scale = MAX_PLASTIC_XZ_OFFSET / offLen;
      offX *= scale;
      offZ *= scale;
    }

    plasticPos[idx] = bx + offX;
    plasticPos[idx + 1] = nextY;
    plasticPos[idx + 2] = bz + offZ;
    modified = true;
  }

  return modified;
}

export const DOUGH_ELASTIC_EPSILON = 0.004;

/**
 * Pure dirty-check helper for Phase 1 3D dough rendering:
 * Avoids rebuilding 999 vertices, recomputing 1,800 triangle normals, and uploading
 * GPU geometry buffers on idle frames when no plastic stamp or elastic dent is active.
 */
export function shouldRebuildDoughGeometry(
  plasticDirty: boolean,
  elasticStrength: number,
  wasElasticActive: boolean,
): boolean {
  return plasticDirty || elasticStrength > DOUGH_ELASTIC_EPSILON || wasElasticActive;
}
