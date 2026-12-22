/**
 * Pure 3D Clay Sculpting Brush Engine (`clayBrushEngine`) & Phase 2 Progressive Clay Emergence.
 *
 * Provides:
 *  - Quantized, deterministic `ClaySculptOp` 7-tuples (zero free-text, turntable-independent
 *    mascot-local coordinates) for live sculpting, bounded undo, DNA v2, keepsakes, share URLs,
 *    and offscreen 3D postcard/snapshot replay.
 *  - Four tactile clay brush kernels (`push`, `inflate`, `pinch`, `smooth`) operating on
 *    `getCarveableClayMeshes(mascotGroup)` with Gaussian falloff, optional bilateral X-symmetry,
 *    per-mesh `halfThickness` displacement clamping (preventing self-intersection on thin parts
 *    such as dragonfly wings and lotus petals), and normal recomputation.
 *  - Pure `computePhase2SculptEmergence` helper replacing uniform Phase 2 mascot scaling with
 *    progressive dyed-clay-blank-to-mascot anatomical emergence.
 */
import * as THREE from 'three';

function getCarveableClayMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  const visit = (obj: THREE.Object3D) => {
    if (obj.userData?.nonCarveable) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry?.attributes?.position) {
      const mat = mesh.material;
      if (!Array.isArray(mat) && !(mat instanceof THREE.MeshBasicMaterial)) {
        meshes.push(mesh);
      }
    }
    for (const child of obj.children) {
      visit(child);
    }
  };
  visit(root);
  return meshes;
}

export const CLAY_BRUSH_TOOLS = ['push', 'inflate', 'pinch', 'smooth'] as const;
export type ClayBrushTool = (typeof CLAY_BRUSH_TOOLS)[number];

export const CLAY_BRUSH_TOOL_CODES: Record<ClayBrushTool, number> = {
  push: 0,
  inflate: 1,
  pinch: 2,
  smooth: 3,
};

export const CODE_TO_CLAY_BRUSH_TOOL: readonly ClayBrushTool[] = CLAY_BRUSH_TOOLS;

/**
 * Compact quantized sculpt brush operation in mascot-local space:
 * `[toolCode (0..3), xQ (0..255), yQ (0..255), zQ (0..255), radiusQ (1..255), strengthQ (1..255), symmetry (0|1)]`
 */
export type ClaySculptOp = [number, number, number, number, number, number, number];

export interface DecodedClaySculptOp {
  tool: ClayBrushTool;
  x: number;
  y: number;
  z: number;
  radius: number;
  strength: number;
  symmetry: boolean;
}

export interface ClayBrushApplyResult {
  modifiedMeshes: number;
  displacedVertices: number;
  maxAppliedDisplacement: number;
}

export interface ClayBrushReplayResult {
  appliedOps: number;
  modifiedMeshes: number;
  displacedVertices: number;
}

export interface Phase2SculptEmergence {
  /** Overall 0..1 sculpt emergence progress. */
  progress: number;
  /** Deformable dyed clay blank opacity (1 at start of Phase 2 -> 0 as mascot finishes emerging). */
  blankOpacity: number;
  /** Deformable dyed clay blank non-uniform scale `[sx, sy, sz]` on the skewer. */
  blankScale: [number, number, number];
  /** Core torso/head emergence factor (0.28..1), leading in step 0. */
  coreEmergence: number;
  /** Secondary anatomical detail (wings/ears/fins/tail/limbs) emergence factor (0.04..1), leading in step 1. */
  detailEmergence: number;
  /** Rigid sesame eyes scale (0 -> 1) appearing cleanly once the head emerges. */
  eyeScale: number;
  /** True once Phase 2 sculpting is finished (`sculptStep >= 2`). */
  complete: boolean;
}

export const MAX_SCULPT_OPS = 64;
export const BRUSH_WORLD_EXTENT = 2.0;
export const BRUSH_MIN_RADIUS = 0.08;
export const BRUSH_MAX_RADIUS = 0.72;
export const BRUSH_MIN_STRENGTH = 0.01;
export const BRUSH_MAX_STRENGTH = 0.28;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function quantizeCoord(v: number): number {
  const norm = (clamp(v, -BRUSH_WORLD_EXTENT, BRUSH_WORLD_EXTENT) + BRUSH_WORLD_EXTENT) / (2 * BRUSH_WORLD_EXTENT);
  return Math.max(0, Math.min(255, Math.round(norm * 255)));
}

function dequantizeCoord(q: number): number {
  const safe = Math.max(0, Math.min(255, Math.round(Number.isFinite(q) ? q : 128)));
  return (safe / 255) * (2 * BRUSH_WORLD_EXTENT) - BRUSH_WORLD_EXTENT;
}

function quantizeRange(v: number, min: number, max: number): number {
  const norm = (clamp(v, min, max) - min) / (max - min);
  return Math.max(1, Math.min(255, Math.round(1 + norm * 254)));
}

function dequantizeRange(q: number, min: number, max: number): number {
  const safe = Math.max(1, Math.min(255, Math.round(Number.isFinite(q) ? q : 128)));
  return min + ((safe - 1) / 254) * (max - min);
}

/** Encode a mascot-local brush stamp into a compact quantized 7-integer tuple. */
export function encodeClaySculptOp(input: {
  tool: ClayBrushTool;
  x: number;
  y: number;
  z: number;
  radius: number;
  strength: number;
  symmetry?: boolean;
}): ClaySculptOp {
  return [
    CLAY_BRUSH_TOOL_CODES[input.tool],
    quantizeCoord(input.x),
    quantizeCoord(input.y),
    quantizeCoord(input.z),
    quantizeRange(input.radius, BRUSH_MIN_RADIUS, BRUSH_MAX_RADIUS),
    quantizeRange(input.strength, BRUSH_MIN_STRENGTH, BRUSH_MAX_STRENGTH),
    input.symmetry ? 1 : 0,
  ];
}

/** Decode a quantized 7-integer `ClaySculptOp` back into mascot-local brush parameters. */
export function decodeClaySculptOp(op: ClaySculptOp): DecodedClaySculptOp {
  const toolCode = Math.max(0, Math.min(CODE_TO_CLAY_BRUSH_TOOL.length - 1, Math.round(op[0])));
  return {
    tool: CODE_TO_CLAY_BRUSH_TOOL[toolCode] ?? 'push',
    x: dequantizeCoord(op[1]),
    y: dequantizeCoord(op[2]),
    z: dequantizeCoord(op[3]),
    radius: dequantizeRange(op[4], BRUSH_MIN_RADIUS, BRUSH_MAX_RADIUS),
    strength: dequantizeRange(op[5], BRUSH_MIN_STRENGTH, BRUSH_MAX_STRENGTH),
    symmetry: op[6] === 1,
  };
}

/** Strict runtime validator for a single `ClaySculptOp` tuple. */
export function isValidClaySculptOp(raw: unknown): raw is ClaySculptOp {
  if (!Array.isArray(raw) || raw.length !== 7) return false;
  for (let i = 0; i < 7; i += 1) {
    if (typeof raw[i] !== 'number' || !Number.isInteger(raw[i])) return false;
  }
  const [tool, x, y, z, radius, strength, sym] = raw as number[];
  return (
    tool >= 0 &&
    tool <= 3 &&
    x >= 0 &&
    x <= 255 &&
    y >= 0 &&
    y <= 255 &&
    z >= 0 &&
    z <= 255 &&
    radius >= 1 &&
    radius <= 255 &&
    strength >= 1 &&
    strength <= 255 &&
    (sym === 0 || sym === 1)
  );
}

/** Sanitize an untrusted array of sculpt ops into bounded valid `ClaySculptOp[]`. */
export function sanitizeClaySculptOps(raw: unknown, maxOps = MAX_SCULPT_OPS): ClaySculptOp[] {
  if (!Array.isArray(raw)) return [];
  const cap = Math.max(0, Math.min(MAX_SCULPT_OPS, maxOps));
  const out: ClaySculptOp[] = [];
  for (const item of raw) {
    if (out.length >= cap) break;
    if (isValidClaySculptOp(item)) {
      out.push([item[0], item[1], item[2], item[3], item[4], item[5], item[6]]);
    }
  }
  return out;
}

/**
 * Precompute each carveable clay mesh's minimum half-thickness in mascot-local units
 * so thin meshes (e.g. dragonfly wings, lotus petals) clamp displacement safely.
 */
export function computeMeshHalfThicknessMap(
  meshes: readonly THREE.Mesh[],
  mascotGroup: THREE.Group,
): Map<THREE.Mesh, number> {
  const map = new Map<THREE.Mesh, number>();
  mascotGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(mascotGroup.matrixWorld).invert();
  const relMat = new THREE.Matrix4();
  const relScale = new THREE.Vector3();
  const relPos = new THREE.Vector3();
  const relQuat = new THREE.Quaternion();

  for (const mesh of meshes) {
    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
    relMat.decompose(relPos, relQuat, relScale);
    if (bb) {
      const hx = Math.abs((bb.max.x - bb.min.x) * 0.5 * relScale.x);
      const hy = Math.abs((bb.max.y - bb.min.y) * 0.5 * relScale.y);
      const hz = Math.abs((bb.max.z - bb.min.z) * 0.5 * relScale.z);
      map.set(mesh, Math.max(0.004, Math.min(hx, hy, hz)));
    } else {
      map.set(mesh, 0.22);
    }
  }
  return map;
}

/**
 * Apply a single quantized `ClaySculptOp` directly onto carveable clay meshes in `mascotGroup`.
 * Operates in `mascotGroup`-local space so deformations are invariant to turntable yaw/pitch/zoom.
 */
export function applyClayBrushToMeshes(
  mascotGroup: THREE.Group,
  op: ClaySculptOp,
  halfThicknessMap?: Map<THREE.Mesh, number>,
): ClayBrushApplyResult {
  const result: ClayBrushApplyResult = {
    modifiedMeshes: 0,
    displacedVertices: 0,
    maxAppliedDisplacement: 0,
  };
  const meshes = getCarveableClayMeshes(mascotGroup);
  if (meshes.length === 0) return result;

  const decoded = decodeClaySculptOp(op);
  const thicknessMap = halfThicknessMap ?? computeMeshHalfThicknessMap(meshes, mascotGroup);

  mascotGroup.updateMatrixWorld(true);
  const rootWorld = mascotGroup.matrixWorld;
  const invMeshWorld = new THREE.Matrix4();
  const meshToRoot = new THREE.Matrix4();
  const invRootWorld = new THREE.Matrix4().copy(rootWorld).invert();
  const normalMat = new THREE.Matrix3();

  const centers: THREE.Vector3[] = [new THREE.Vector3(decoded.x, decoded.y, decoded.z)];
  if (decoded.symmetry && Math.abs(decoded.x) > 0.015) {
    centers.push(new THREE.Vector3(-decoded.x, decoded.y, decoded.z));
  }

  const radiusSq = decoded.radius * decoded.radius;
  const vLocal = new THREE.Vector3();
  const vRoot = new THREE.Vector3();
  const nLocal = new THREE.Vector3();
  const nRoot = new THREE.Vector3();
  const deltaRoot = new THREE.Vector3();
  const worldPt = new THREE.Vector3();

  for (const mesh of meshes) {
    const geo = mesh.geometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr) continue;
    let normAttr = geo.attributes.normal as THREE.BufferAttribute | undefined;
    if (!normAttr) {
      geo.computeVertexNormals();
      normAttr = geo.attributes.normal as THREE.BufferAttribute | undefined;
    }
    if (!normAttr) continue;

    meshToRoot.multiplyMatrices(invRootWorld, mesh.matrixWorld);
    invMeshWorld.copy(mesh.matrixWorld).invert();
    normalMat.getNormalMatrix(meshToRoot);

    const halfThick = thicknessMap.get(mesh) ?? 0.22;
    const maxStepDisp = Math.max(0.002, Math.min(decoded.radius * 0.42, halfThick * 0.48));
    let meshModified = false;

    for (const center of centers) {
      if (decoded.tool === 'smooth') {
        // Gather affected vertices and compute their Gaussian-weighted centroid in mascot-local space
        let sumX = 0;
        let sumY = 0;
        let sumZ = 0;
        let sumW = 0;
        const indices: number[] = [];
        const weights: number[] = [];
        const rootCoords: number[] = [];

        for (let i = 0; i < posAttr.count; i += 1) {
          vLocal.fromBufferAttribute(posAttr, i);
          vRoot.copy(vLocal).applyMatrix4(meshToRoot);
          const dx = vRoot.x - center.x;
          const dy = vRoot.y - center.y;
          const dz = vRoot.z - center.z;
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq >= radiusSq) continue;
          const w = Math.exp(-3.0 * (dSq / radiusSq));
          indices.push(i);
          weights.push(w);
          rootCoords.push(vRoot.x, vRoot.y, vRoot.z);
          sumX += vRoot.x * w;
          sumY += vRoot.y * w;
          sumZ += vRoot.z * w;
          sumW += w;
        }

        if (indices.length >= 2 && sumW > 1e-6) {
          const avgX = sumX / sumW;
          const avgY = sumY / sumW;
          const avgZ = sumZ / sumW;
          const blendBase = Math.min(0.65, decoded.strength * 2.2);

          for (let k = 0; k < indices.length; k += 1) {
            const idx = indices[k];
            const w = weights[k];
            const rx = rootCoords[k * 3];
            const ry = rootCoords[k * 3 + 1];
            const rz = rootCoords[k * 3 + 2];
            const factor = blendBase * w;
            deltaRoot.set((avgX - rx) * factor, (avgY - ry) * factor, (avgZ - rz) * factor);
            const len = deltaRoot.length();
            if (len < 1e-6) continue;
            if (len > maxStepDisp) deltaRoot.multiplyScalar(maxStepDisp / len);

            worldPt.set(rx + deltaRoot.x, ry + deltaRoot.y, rz + deltaRoot.z).applyMatrix4(rootWorld);
            vLocal.copy(worldPt).applyMatrix4(invMeshWorld);
            posAttr.setXYZ(idx, vLocal.x, vLocal.y, vLocal.z);
            meshModified = true;
            result.displacedVertices += 1;
            const applied = Math.min(len, maxStepDisp);
            if (applied > result.maxAppliedDisplacement) result.maxAppliedDisplacement = applied;
          }
        }
        continue;
      }

      for (let i = 0; i < posAttr.count; i += 1) {
        vLocal.fromBufferAttribute(posAttr, i);
        vRoot.copy(vLocal).applyMatrix4(meshToRoot);
        const dx = vRoot.x - center.x;
        const dy = vRoot.y - center.y;
        const dz = vRoot.z - center.z;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq >= radiusSq) continue;

        const w = Math.exp(-3.2 * (dSq / radiusSq));
        if (decoded.tool === 'pinch') {
          const factor = Math.min(0.6, decoded.strength * 1.45) * w;
          deltaRoot.set(-dx * factor, -dy * factor, -dz * factor);
        } else {
          nLocal.fromBufferAttribute(normAttr, i);
          nRoot.copy(nLocal).applyMatrix3(normalMat).normalize();
          const dir = decoded.tool === 'push' ? -1 : 1;
          const mag = decoded.strength * w;
          deltaRoot.copy(nRoot).multiplyScalar(dir * mag);
        }

        const len = deltaRoot.length();
        if (len < 1e-6) continue;
        if (len > maxStepDisp) deltaRoot.multiplyScalar(maxStepDisp / len);

        worldPt.set(vRoot.x + deltaRoot.x, vRoot.y + deltaRoot.y, vRoot.z + deltaRoot.z).applyMatrix4(rootWorld);
        vLocal.copy(worldPt).applyMatrix4(invMeshWorld);
        posAttr.setXYZ(i, vLocal.x, vLocal.y, vLocal.z);
        meshModified = true;
        result.displacedVertices += 1;
        const applied = Math.min(len, maxStepDisp);
        if (applied > result.maxAppliedDisplacement) result.maxAppliedDisplacement = applied;
      }
    }

    if (meshModified) {
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      result.modifiedMeshes += 1;
    }
  }

  return result;
}

/**
 * Deterministically replay a saved `ClaySculptOp[]` sequence onto a freshly built `mascotGroup`.
 */
export function replayClaySculptOps(
  mascotGroup: THREE.Group,
  ops: readonly ClaySculptOp[],
): ClayBrushReplayResult {
  const result: ClayBrushReplayResult = {
    appliedOps: 0,
    modifiedMeshes: 0,
    displacedVertices: 0,
  };
  if (ops.length === 0) return result;

  const meshes = getCarveableClayMeshes(mascotGroup);
  if (meshes.length === 0) return result;
  const thicknessMap = computeMeshHalfThicknessMap(meshes, mascotGroup);

  const savedPos = mascotGroup.position.clone();
  const savedRot = mascotGroup.rotation.clone();
  const savedScale = mascotGroup.scale.clone();

  mascotGroup.position.set(0, 0, 0);
  mascotGroup.rotation.set(0, 0, 0);
  mascotGroup.scale.set(1, 1, 1);
  mascotGroup.updateMatrixWorld(true);

  const touched = new Set<number>();
  for (const op of ops) {
    if (!isValidClaySculptOp(op)) continue;
    const step = applyClayBrushToMeshes(mascotGroup, op, thicknessMap);
    result.appliedOps += 1;
    result.displacedVertices += step.displacedVertices;
    if (step.modifiedMeshes > 0) touched.add(step.modifiedMeshes);
  }
  result.modifiedMeshes = touched.size > 0 ? Math.max(...touched) : 0;

  mascotGroup.position.copy(savedPos);
  mascotGroup.rotation.copy(savedRot);
  mascotGroup.scale.copy(savedScale);
  mascotGroup.updateMatrixWorld(true);

  return result;
}

/**
 * Pure Phase 2 progressive clay-to-mascot emergence curve.
 * Replaces uniform whole-mascot scaling with:
 *  - Step 0 (`0..0.5`): dyed deformable clay blank stretches upward while core torso/head emerges.
 *  - Step 1 (`0.5..1.0`): clay blank melts away as secondary limbs/wings/ears and sesame eyes emerge.
 *  - Step >= 2: 100% unit-scale sculpted mascot with clay blank hidden.
 */
export function computePhase2SculptEmergence(
  sculptStep: number,
  sculptStrokeProgress: number,
): Phase2SculptEmergence {
  if (sculptStep >= 2) {
    return {
      progress: 1,
      blankOpacity: 0,
      blankScale: [0.01, 0.01, 0.01],
      coreEmergence: 1,
      detailEmergence: 1,
      eyeScale: 1,
      complete: true,
    };
  }
  const clampedStep = Math.max(0, Math.min(1, Math.floor(sculptStep)));
  const clampedStroke = clamp(sculptStrokeProgress, 0, 1);
  const progress = clamp((clampedStep + clampedStroke * 0.92) / 2, 0, 0.99);

  // Smoothstep helper
  const smooth = (edge0: number, edge1: number, x: number): number => {
    const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Clay blank starts as a plump mound on the skewer, stretches up during step 0, and dissolves during step 1
  const blankOpacity = 1 - smooth(0.32, 0.92, progress);
  const blankSX = 1.08 - progress * 0.34;
  const blankSY = 0.72 + progress * 0.44;
  const blankSZ = 1.06 - progress * 0.32;

  // Core body/head emerges first (step 0), secondary parts (wings/ears/tail/limbs) emerge in step 1
  const coreEmergence = 0.28 + smooth(0.02, 0.58, progress) * 0.72;
  const detailEmergence = 0.04 + smooth(0.38, 0.96, progress) * 0.96;
  const eyeScale = smooth(0.35, 0.78, progress);

  return {
    progress,
    blankOpacity,
    blankScale: [blankSX, blankSY, blankSZ],
    coreEmergence,
    detailEmergence,
    eyeScale,
    complete: false,
  };
}
