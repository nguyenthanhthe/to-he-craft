/**
 * Pure 3D Vertex Clay Sculpting, Silhouette Sampling, Shape-Similarity Evaluation,
 * Tap-Assist Vertex Relaxation, and Socket Surface Projection Engine.
 *
 * Framework-free (Three.js math/geometry only, zero React/DOM dependencies) so it can be
 * shared directly by `ToHe3DScene.ts` and Node unit tests (`npm test`).
 */
import * as THREE from 'three';
import type { MascotSockets } from './accessories3d';

export type SculptToolId = 'pull' | 'pinch' | 'smooth' | 'orbit';

/** Minimum normalized 3D shape match (0..1) required to complete Phase 2 sculpting. */
export const SCULPT_MATCH_COMPLETE_THRESHOLD = 0.72;
/** Mid-way milestone threshold (0..1) for step 1/2 feedback. */
export const SCULPT_MATCH_HALFWAY_THRESHOLD = 0.38;

/** Safety guardrails preventing mesh tearing, spikes, or face inversion. */
export const CLAY_MIN_RADIUS = 0.06;
export const CLAY_MAX_RADIUS = 1.65;
export const CLAY_MAX_STEP_DISP = 0.16;
export const CLAY_MOUND_CENTER: readonly [number, number, number] = [0, 0.08, 0];

export interface DeformableClayMeshData {
  /** Mutable vertex positions [x0, y0, z0, ...], length = vertexCount * 3 */
  positions: Float32Array;
  /** Immutable rest mound positions [x0, y0, z0, ...] */
  restPositions: Float32Array;
  /** Triangle index buffer */
  indices: Uint16Array;
  /** CSR adjacency offsets (length = vertexCount + 1) */
  neighborOffsets: Int32Array;
  /** CSR adjacency vertex indices */
  neighborIndices: Int32Array;
  vertexCount: number;
  triangleCount: number;
}

export interface TargetSilhouetteShell {
  /** Sampled 3D surface points [x0, y0, z0, ...] in figurinePivot local space */
  points: Float32Array;
  pointCount: number;
  /** Bounding box of the target mascot in local space */
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
  /** Precomputed target surface point [x, y, z] per clay vertex for smooth tap-assist relaxation */
  vertexTargets: Float32Array;
  /** Baseline raw similarity of the un-sculpted clay mound against this target */
  baselineSimilarity: number;
}

export interface SculptShapeMatchResult {
  /** Normalized 0..1 progress from initial clay mound (0) to matching target silhouette (1) */
  matchScore01: number;
  /** Integer 0..100 percentage for live HUD display */
  matchPct: number;
  /** 0..1 target silhouette coverage */
  coverage: number;
  /** 0..1 clay precision (how cleanly clay stays near target shell) */
  precision: number;
  /** Raw un-normalized similarity (0..1) */
  rawSimilarity: number;
  /** Accuracy score (0.4..1.0) feeding `SculptQuality` classification */
  accuracy01: number;
  /** True once `matchScore01 >= SCULPT_MATCH_COMPLETE_THRESHOLD` */
  complete: boolean;
}

export interface SculptProportions {
  /** Subtle clamped proportion multipliers carried into Phase 3 */
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  /** Compact quantized `FigurineDNA.squash` integer in [-30..30] (fits <= 400B DNA v1) */
  squash: number;
}

export interface SculptBrushInput {
  tool: Exclude<SculptToolId, 'orbit'>;
  /** Brush center in figurinePivot local space */
  center: readonly [number, number, number];
  /** 3D drag displacement delta in figurinePivot local space (used by `pull`) */
  delta: readonly [number, number, number];
  /** Surface normal at hit point in local space */
  normal?: readonly [number, number, number];
  /** Gaussian brush radius in local scene units */
  radius?: number;
  /** Strength multiplier */
  strength?: number;
}

/**
 * Build a seam-free, welded, indexed icosphere clay mound mounted on the bamboo skewer.
 * Detail level 7 in Three.js `IcosahedronGeometry` produces 642 unique vertices & 1,280 triangles:
 * smooth silhouettes, zero UV seam tearing, and <0.5ms per-frame normal recomputation on mobile.
 */
export function createDeformableClayMeshData(detail = 7): DeformableClayMeshData {
  const safeDetail = Math.max(2, Math.min(10, Math.round(detail)));
  const rawGeo = new THREE.IcosahedronGeometry(1, safeDetail);
  const rawPos = rawGeo.attributes.position as THREE.BufferAttribute;

  // Weld duplicate vertices by quantized spatial key so every triangle shares unique vertices
  const vertexMap = new Map<string, number>();
  const uniqueCoords: number[] = [];
  const weldedIndices: number[] = [];

  for (let i = 0; i < rawPos.count; i += 1) {
    const x = rawPos.getX(i);
    const y = rawPos.getY(i);
    const z = rawPos.getZ(i);
    const key = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
    let idx = vertexMap.get(key);
    if (idx === undefined) {
      idx = uniqueCoords.length / 3;
      vertexMap.set(key, idx);
      uniqueCoords.push(x, y, z);
    }
    weldedIndices.push(idx);
  }
  rawGeo.dispose();

  const vertexCount = uniqueCoords.length / 3;
  const positions = new Float32Array(vertexCount * 3);
  const restPositions = new Float32Array(vertexCount * 3);

  // Shape into a plump, slightly egg-like rice dough mound centered on the bamboo skewer
  const [cx, cy, cz] = CLAY_MOUND_CENTER;
  for (let i = 0; i < vertexCount; i += 1) {
    const ux = uniqueCoords[i * 3];
    const uy = uniqueCoords[i * 3 + 1];
    const uz = uniqueCoords[i * 3 + 2];
    // Slightly fuller lower belly, gentle taper toward top
    const taper = 1 - uy * 0.08;
    const px = cx + ux * 0.48 * taper;
    const py = cy + uy * 0.56;
    const pz = cz + uz * 0.44 * taper;
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
    restPositions[i * 3] = px;
    restPositions[i * 3 + 1] = py;
    restPositions[i * 3 + 2] = pz;
  }

  const indices = new Uint16Array(weldedIndices);
  const triangleCount = indices.length / 3;

  // Build CSR vertex adjacency for fast O(V) local Laplacian smoothing
  const adjSets: Set<number>[] = Array.from({ length: vertexCount }, () => new Set<number>());
  for (let t = 0; t < triangleCount; t += 1) {
    const a = indices[t * 3];
    const b = indices[t * 3 + 1];
    const c = indices[t * 3 + 2];
    adjSets[a].add(b);
    adjSets[a].add(c);
    adjSets[b].add(a);
    adjSets[b].add(c);
    adjSets[c].add(a);
    adjSets[c].add(b);
  }

  let totalEdges = 0;
  for (let i = 0; i < vertexCount; i += 1) totalEdges += adjSets[i].size;
  const neighborOffsets = new Int32Array(vertexCount + 1);
  const neighborIndices = new Int32Array(totalEdges);
  let cursor = 0;
  for (let i = 0; i < vertexCount; i += 1) {
    neighborOffsets[i] = cursor;
    for (const n of adjSets[i]) {
      neighborIndices[cursor] = n;
      cursor += 1;
    }
  }
  neighborOffsets[vertexCount] = cursor;

  return {
    positions,
    restPositions,
    indices,
    neighborOffsets,
    neighborIndices,
    vertexCount,
    triangleCount,
  };
}

/** Reset clay positions back to the plump un-sculpted rice dough mound. */
export function resetClayMeshData(mesh: DeformableClayMeshData): void {
  mesh.positions.set(mesh.restPositions);
}

/** Build a Three.js BufferGeometry backed by `DeformableClayMeshData`. */
export function createClayBufferGeometry(mesh: DeformableClayMeshData): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(mesh.positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
  geo.computeVertexNormals();
  return geo;
}

/** Clamp a vertex position to stay within safe radial envelope around the skewer mound. */
function clampVertexInPlace(positions: Float32Array, idx: number): void {
  const [cx, cy, cz] = CLAY_MOUND_CENTER;
  const ox = positions[idx * 3] - cx;
  const oy = positions[idx * 3 + 1] - cy;
  const oz = positions[idx * 3 + 2] - cz;
  const r = Math.hypot(ox, oy, oz);
  if (!Number.isFinite(r) || r < 1e-6) {
    positions[idx * 3] = cx;
    positions[idx * 3 + 1] = cy + CLAY_MIN_RADIUS;
    positions[idx * 3 + 2] = cz;
    return;
  }
  if (r < CLAY_MIN_RADIUS) {
    const s = CLAY_MIN_RADIUS / r;
    positions[idx * 3] = cx + ox * s;
    positions[idx * 3 + 1] = cy + oy * s;
    positions[idx * 3 + 2] = cz + oz * s;
  } else if (r > CLAY_MAX_RADIUS) {
    const s = CLAY_MAX_RADIUS / r;
    positions[idx * 3] = cx + ox * s;
    positions[idx * 3 + 1] = cy + oy * s;
    positions[idx * 3 + 2] = cz + oz * s;
  }
}

/**
 * Local or global Laplacian smoothing pass to preserve organic clay volume and eliminate spikes.
 * When `weights` is provided, only vertices with weight > 0.001 are smoothed.
 */
export function applyLaplacianSmooth(
  mesh: DeformableClayMeshData,
  factor: number,
  weights?: Float32Array,
): void {
  const safeFactor = Math.max(0, Math.min(0.65, factor));
  if (safeFactor <= 0) return;

  const { positions, neighborOffsets, neighborIndices, vertexCount } = mesh;
  const snapshot = new Float32Array(positions);

  for (let i = 0; i < vertexCount; i += 1) {
    const w = weights ? weights[i] : 1;
    if (w <= 0.001) continue;

    const start = neighborOffsets[i];
    const end = neighborOffsets[i + 1];
    const degree = end - start;
    if (degree <= 0) continue;

    let ax = 0;
    let ay = 0;
    let az = 0;
    for (let e = start; e < end; e += 1) {
      const ni = neighborIndices[e];
      ax += snapshot[ni * 3];
      ay += snapshot[ni * 3 + 1];
      az += snapshot[ni * 3 + 2];
    }
    ax /= degree;
    ay /= degree;
    az /= degree;

    const blend = safeFactor * w;
    positions[i * 3] = snapshot[i * 3] + (ax - snapshot[i * 3]) * blend;
    positions[i * 3 + 1] = snapshot[i * 3 + 1] + (ay - snapshot[i * 3 + 1]) * blend;
    positions[i * 3 + 2] = snapshot[i * 3 + 2] + (az - snapshot[i * 3 + 2]) * blend;
    clampVertexInPlace(positions, i);
  }
}

/**
 * Apply a 3D sculpting brush stroke (`pull`, `pinch`, or `smooth`) with smooth Gaussian falloff,
 * clamped per-vertex displacement, and local Laplacian smoothing.
 * Returns the number of vertices meaningfully affected.
 */
export function applySculptBrush(
  mesh: DeformableClayMeshData,
  input: SculptBrushInput,
): number {
  const { positions, vertexCount } = mesh;
  const [bx, by, bz] = input.center;
  const radius = Math.max(0.16, Math.min(0.95, input.radius ?? 0.44));
  const strength = Math.max(0.1, Math.min(2.0, input.strength ?? 1.0));
  const twoSigmaSq = 2 * (radius * 0.56) * (radius * 0.56);
  const radiusSq = radius * radius;

  // Clamp incoming drag vector magnitude so fast pointer flicks never tear the mesh
  let dx = Number.isFinite(input.delta[0]) ? input.delta[0] : 0;
  let dy = Number.isFinite(input.delta[1]) ? input.delta[1] : 0;
  let dz = Number.isFinite(input.delta[2]) ? input.delta[2] : 0;
  const dLen = Math.hypot(dx, dy, dz);
  if (dLen > CLAY_MAX_STEP_DISP) {
    const s = CLAY_MAX_STEP_DISP / dLen;
    dx *= s;
    dy *= s;
    dz *= s;
  }

  const nx = input.normal ? input.normal[0] : 0;
  const ny = input.normal ? input.normal[1] : 0;
  const nz = input.normal ? input.normal[2] : 0;

  const smoothWeights = new Float32Array(vertexCount);
  let affected = 0;

  for (let i = 0; i < vertexCount; i += 1) {
    const vx = positions[i * 3];
    const vy = positions[i * 3 + 1];
    const vz = positions[i * 3 + 2];
    const rx = vx - bx;
    const ry = vy - by;
    const rz = vz - bz;
    const distSq = rx * rx + ry * ry + rz * rz;
    if (distSq > radiusSq) continue;

    const falloff = Math.exp(-distSq / twoSigmaSq);
    if (falloff < 0.01) continue;
    affected += 1;
    smoothWeights[i] = falloff;

    if (input.tool === 'pull') {
      // Displace smoothly along the 3D pointer vector + subtle volume-preserving normal lift
      const lift = Math.min(0.018, dLen * 0.14) * falloff * strength;
      const moveScale = falloff * strength;
      positions[i * 3] = vx + dx * moveScale + nx * lift;
      positions[i * 3 + 1] = vy + dy * moveScale + ny * lift;
      positions[i * 3 + 2] = vz + dz * moveScale + nz * lift;
      clampVertexInPlace(positions, i);
    } else if (input.tool === 'pinch') {
      // Pinch radially inward toward the brush center and vertical axis for waists/necks/ears
      const pinchAmt = Math.min(0.14, 0.075 * strength) * falloff;
      const toAxisX = CLAY_MOUND_CENTER[0] - vx;
      const toAxisZ = CLAY_MOUND_CENTER[2] - vz;
      positions[i * 3] = vx + (-rx * 0.55 + toAxisX * 0.45) * pinchAmt;
      positions[i * 3 + 1] = vy + -ry * 0.35 * pinchAmt;
      positions[i * 3 + 2] = vz + (-rz * 0.55 + toAxisZ * 0.45) * pinchAmt;
      clampVertexInPlace(positions, i);
    }
  }

  if (affected > 0) {
    if (input.tool === 'smooth') {
      applyLaplacianSmooth(mesh, 0.42 * strength, smoothWeights);
    } else {
      // Light local Laplacian smoothing after pull/pinch prevents jagged spikes & creases
      applyLaplacianSmooth(mesh, 0.16, smoothWeights);
    }
  }

  return affected;
}

/**
 * Sample a bounded, well-distributed 3D target surface shell directly from a built
 * `THREE.Group` returned by `buildMascot3D(...)` in `figurinePivot` local space.
 */
export function sampleMascotTargetShell(
  mascotGroup: THREE.Object3D,
  clayMesh: DeformableClayMeshData,
  maxSamples = 180,
): TargetSilhouetteShell {
  mascotGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(mascotGroup.matrixWorld).invert();
  const v = new THREE.Vector3();
  const m = new THREE.Matrix4();

  const rawPoints: number[] = [];
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  mascotGroup.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr || posAttr.count === 0) return;

    m.multiplyMatrices(invRoot, mesh.matrixWorld);
    const stride = Math.max(1, Math.floor(posAttr.count / 64));
    for (let i = 0; i < posAttr.count; i += stride) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(m);
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.z)) continue;
      rawPoints.push(v.x, v.y, v.z);
      if (v.x < minX) minX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.z < minZ) minZ = v.z;
      if (v.x > maxX) maxX = v.x;
      if (v.y > maxY) maxY = v.y;
      if (v.z > maxZ) maxZ = v.z;
    }
  });

  if (rawPoints.length === 0) {
    const fallback = new Float32Array(clayMesh.restPositions);
    return {
      points: fallback,
      pointCount: clayMesh.vertexCount,
      boundsMin: [-0.5, -0.5, -0.5],
      boundsMax: [0.5, 0.5, 0.5],
      vertexTargets: new Float32Array(clayMesh.restPositions),
      baselineSimilarity: 0.5,
    };
  }

  // Voxel-grid spatial deduplication so protrusions (ears, wings, horns, tail) are represented evenly
  const voxelSize = 0.11;
  const buckets = new Map<string, [number, number, number]>();
  for (let i = 0; i < rawPoints.length; i += 3) {
    const px = rawPoints[i];
    const py = rawPoints[i + 1];
    const pz = rawPoints[i + 2];
    const key = `${Math.round(px / voxelSize)},${Math.round(py / voxelSize)},${Math.round(pz / voxelSize)}`;
    if (!buckets.has(key)) {
      buckets.set(key, [px, py, pz]);
    }
  }

  const deduped = Array.from(buckets.values());
  const step = Math.max(1, deduped.length / Math.max(24, maxSamples));
  const picked: number[] = [];
  for (let f = 0; f < deduped.length && picked.length / 3 < maxSamples; f += step) {
    const pt = deduped[Math.floor(f)];
    picked.push(pt[0], pt[1], pt[2]);
  }
  const points = new Float32Array(picked);
  const pointCount = points.length / 3;

  // Precompute per-clay-vertex target position for smooth tap-assist relaxation:
  // Pass 1: align each clay vertex along its radial direction to the target silhouette
  const vertexTargets = new Float32Array(clayMesh.vertexCount * 3);
  const [cx, cy, cz] = CLAY_MOUND_CENTER;

  for (let i = 0; i < clayMesh.vertexCount; i += 1) {
    const rx = clayMesh.restPositions[i * 3] - cx;
    const ry = clayMesh.restPositions[i * 3 + 1] - cy;
    const rz = clayMesh.restPositions[i * 3 + 2] - cz;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    const dirX = rx / rLen;
    const dirY = ry / rLen;
    const dirZ = rz / rLen;

    let bestScore = -Infinity;
    let bestIdx = 0;
    for (let j = 0; j < pointCount; j += 1) {
      const tx = points[j * 3] - cx;
      const ty = points[j * 3 + 1] - cy;
      const tz = points[j * 3 + 2] - cz;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      const dot = (tx * dirX + ty * dirY + tz * dirZ) / tLen;
      const score = dot * 1.6 + tLen * 0.08;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = j;
      }
    }
    vertexTargets[i * 3] = points[bestIdx * 3];
    vertexTargets[i * 3 + 1] = points[bestIdx * 3 + 1];
    vertexTargets[i * 3 + 2] = points[bestIdx * 3 + 2];
  }

  // Pass 2: ensure every target silhouette sample (ears, tail, wings, horns) claims its closest clay vertex
  const claimed = new Uint8Array(clayMesh.vertexCount);
  for (let j = 0; j < pointCount; j += 1) {
    const tx = points[j * 3];
    const ty = points[j * 3 + 1];
    const tz = points[j * 3 + 2];
    let bestV = -1;
    let bestDistSq = Infinity;
    for (let i = 0; i < clayMesh.vertexCount; i += 1) {
      if (claimed[i]) continue;
      const dx = vertexTargets[i * 3] - tx;
      const dy = vertexTargets[i * 3 + 1] - ty;
      const dz = vertexTargets[i * 3 + 2] - tz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestV = i;
      }
    }
    if (bestV >= 0) {
      claimed[bestV] = 1;
      vertexTargets[bestV * 3] = tx;
      vertexTargets[bestV * 3 + 1] = ty;
      vertexTargets[bestV * 3 + 2] = tz;
    }
  }

  const baselineRaw = computeRawShapeSimilarity(clayMesh.restPositions, clayMesh.vertexCount, points, pointCount);

  return {
    points,
    pointCount,
    boundsMin: [minX, minY, minZ],
    boundsMax: [maxX, maxY, maxZ],
    vertexTargets,
    baselineSimilarity: baselineRaw.rawSimilarity,
  };
}

function computeRawShapeSimilarity(
  clayPos: Float32Array,
  clayCount: number,
  targetPts: Float32Array,
  targetCount: number,
): { coverage: number; precision: number; rawSimilarity: number } {
  if (clayCount === 0 || targetCount === 0) {
    return { coverage: 0, precision: 0, rawSimilarity: 0 };
  }

  // 1. Coverage: how well the clay surface reaches every part of the target 3D silhouette
  const coverSigmaSq = 0.19 * 0.19;
  let coverSum = 0;
  for (let t = 0; t < targetCount; t += 1) {
    const tx = targetPts[t * 3];
    const ty = targetPts[t * 3 + 1];
    const tz = targetPts[t * 3 + 2];
    let minDistSq = Infinity;
    for (let v = 0; v < clayCount; v += 1) {
      const dx = clayPos[v * 3] - tx;
      const dy = clayPos[v * 3 + 1] - ty;
      const dz = clayPos[v * 3 + 2] - tz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < minDistSq) minDistSq = dSq;
    }
    coverSum += Math.exp(-minDistSq / coverSigmaSq);
  }
  const coverage = coverSum / targetCount;

  // 2. Precision: how cleanly clay vertices stay near the target shell (penalizes wild over-stretching)
  const precSigmaSq = 0.26 * 0.26;
  let precSum = 0;
  let precSamples = 0;
  const stride = clayCount > 400 ? 2 : 1;
  for (let v = 0; v < clayCount; v += stride) {
    const vx = clayPos[v * 3];
    const vy = clayPos[v * 3 + 1];
    const vz = clayPos[v * 3 + 2];
    let minDistSq = Infinity;
    for (let t = 0; t < targetCount; t += 1) {
      const dx = vx - targetPts[t * 3];
      const dy = vy - targetPts[t * 3 + 1];
      const dz = vz - targetPts[t * 3 + 2];
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < minDistSq) minDistSq = dSq;
    }
    const excess = Math.max(0, Math.sqrt(minDistSq) - 0.06);
    precSum += Math.exp(-(excess * excess) / precSigmaSq);
    precSamples += 1;
  }
  const precision = precSamples > 0 ? precSum / precSamples : 0;
  const rawSimilarity = 0.72 * coverage + 0.28 * precision;
  return { coverage, precision, rawSimilarity };
}

/**
 * Evaluate 3D shape similarity between the deformable clay mesh and the target mascot silhouette.
 * Replaces the legacy 2D polyline check in WebGL mode and feeds `SculptQuality`.
 */
export function evaluate3DClayShapeMatch(
  mesh: DeformableClayMeshData,
  target: TargetSilhouetteShell,
): SculptShapeMatchResult {
  const { coverage, precision, rawSimilarity } = computeRawShapeSimilarity(
    mesh.positions,
    mesh.vertexCount,
    target.points,
    target.pointCount,
  );

  // Normalize progress relative to initial clay mound so starting mound = 0% and matching shell = 100%
  const ceiling = Math.min(0.95, Math.max(target.baselineSimilarity + 0.12, 0.86));
  const denom = Math.max(0.05, ceiling - target.baselineSimilarity);
  const matchScore01 = Math.max(
    0,
    Math.min(1, (rawSimilarity - target.baselineSimilarity) / denom),
  );

  // Map shape match + precision cleanly into SculptQuality accuracy range [0.40..1.0]
  const qualityBlend = matchScore01 * 0.65 + precision * 0.35;
  const accuracy01 = Math.max(0.4, Math.min(1, 0.42 + qualityBlend * 0.58));

  return {
    matchScore01,
    matchPct: Math.round(matchScore01 * 100),
    coverage,
    precision,
    rawSimilarity,
    accuracy01,
    complete: matchScore01 >= SCULPT_MATCH_COMPLETE_THRESHOLD,
  };
}

/**
 * Animated vertex-relaxation pass for accessible tap-assist: smoothly pulls clay vertices
 * toward the target mascot silhouette while running light Laplacian smoothing.
 * Returns the remaining max vertex delta (converges near 0 within ~0.55s).
 */
export function stepRelaxClayTowardTarget(
  mesh: DeformableClayMeshData,
  target: TargetSilhouetteShell,
  dt: number,
  speed = 6.5,
): number {
  const alpha = Math.min(1, 1 - Math.exp(-Math.max(0.004, dt) * speed));
  const { positions, vertexCount } = mesh;
  const { vertexTargets } = target;
  let maxDelta = 0;

  for (let i = 0; i < vertexCount; i += 1) {
    const dx = vertexTargets[i * 3] - positions[i * 3];
    const dy = vertexTargets[i * 3 + 1] - positions[i * 3 + 1];
    const dz = vertexTargets[i * 3 + 2] - positions[i * 3 + 2];
    const dist = Math.hypot(dx, dy, dz);
    if (dist > maxDelta) maxDelta = dist;
    positions[i * 3] += dx * alpha;
    positions[i * 3 + 1] += dy * alpha;
    positions[i * 3 + 2] += dz * alpha;
    clampVertexInPlace(positions, i);
  }

  return maxDelta;
}

/**
 * Extract compact, tasteful handcrafted proportion offsets from the player's sculpted clay
 * so personal width/height nuances carry into Phase 3 and bake cleanly into `FigurineDNA.squash`
 * (strictly respecting `MAX_DNA_BYTES = 400`).
 */
export function extractSculptProportions(
  mesh: DeformableClayMeshData,
  target?: TargetSilhouetteShell | null,
): SculptProportions {
  const { positions, vertexCount } = mesh;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < vertexCount; i += 1) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const claySpanX = Math.max(0.2, maxX - minX);
  const claySpanY = Math.max(0.2, maxY - minY);
  const claySpanZ = Math.max(0.2, maxZ - minZ);

  const refSpanX = target ? Math.max(0.25, target.boundsMax[0] - target.boundsMin[0]) : 0.96;
  const refSpanY = target ? Math.max(0.25, target.boundsMax[1] - target.boundsMin[1]) : 1.12;
  const refSpanZ = target ? Math.max(0.25, target.boundsMax[2] - target.boundsMin[2]) : 0.88;

  // Blend gently toward 1.0 and clamp so silhouettes feel handmade without breaking mascot identity
  const rawSX = 1 + (claySpanX / refSpanX - 1) * 0.35;
  const rawSY = 1 + (claySpanY / refSpanY - 1) * 0.35;
  const rawSZ = 1 + (claySpanZ / refSpanZ - 1) * 0.35;

  const scaleX = Math.max(0.88, Math.min(1.14, rawSX));
  const scaleY = Math.max(0.88, Math.min(1.14, rawSY));
  const scaleZ = Math.max(0.88, Math.min(1.14, rawSZ));

  // Quantize aspect ratio into compact FigurineDNA.squash [-30..30]
  const aspectDelta = scaleX / Math.max(0.5, scaleY) - 1;
  const squash = Math.max(-24, Math.min(24, Math.round(aspectDelta * 75)));

  return { scaleX, scaleY, scaleZ, squash };
}

/**
 * Project/recompute `MascotSockets` onto the sculpted/scaled mascot surface before entering
 * Phase 3 so hats, fans, lanterns, and carved comb grooves sit flush without floating or clipping.
 */
export function projectSocketsOntoSculptedMesh(
  baseSockets: MascotSockets,
  mascotGroup: THREE.Object3D,
  proportions: Pick<SculptProportions, 'scaleX' | 'scaleY' | 'scaleZ'>,
): MascotSockets {
  const sx = Math.max(0.85, Math.min(1.18, proportions.scaleX));
  const sy = Math.max(0.85, Math.min(1.18, proportions.scaleY));
  const sz = Math.max(0.85, Math.min(1.18, proportions.scaleZ));

  // Scaled baseline socket coordinates
  const headX = baseSockets.headPos[0] * sx;
  let headY = baseSockets.headPos[1] * sy;
  const headZ = baseSockets.headPos[2] * sz;

  let fanX = baseSockets.fanPos[0] * sx;
  const fanY = baseSockets.fanPos[1] * sy;
  const fanZ = baseSockets.fanPos[2] * sz;

  // Raycast directly onto the transformed mascot group to seat head crown & side fan flush
  mascotGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(mascotGroup.matrixWorld).invert();
  const raycaster = new THREE.Raycaster();

  // 1. Cast downward ray onto the head crown to ensure hats sit flush on the sculpted skull
  const headOriginLocal = new THREE.Vector3(headX, headY + 0.9, headZ);
  const headOriginWorld = headOriginLocal.clone().applyMatrix4(mascotGroup.matrixWorld);
  const downDirWorld = new THREE.Vector3(0, -1, 0)
    .transformDirection(mascotGroup.matrixWorld)
    .normalize();
  raycaster.set(headOriginWorld, downDirWorld);
  const headHits = raycaster.intersectObject(mascotGroup, true);
  if (headHits.length > 0) {
    const hitLocal = headHits[0].point.clone().applyMatrix4(invRoot);
    // Keep within a safe vertical band of the expected head crown so tall ears/horns don't push hats sky-high
    const clampedY = Math.max(headY - 0.14, Math.min(headY + 0.14, hitLocal.y));
    headY = clampedY;
  }

  // 2. Cast lateral inward ray onto the flank so the Sensu fan sits flush against the sculpted side
  const fanSign = fanX >= 0 ? 1 : -1;
  const fanOriginLocal = new THREE.Vector3(fanX + fanSign * 0.8, fanY, fanZ);
  const fanOriginWorld = fanOriginLocal.clone().applyMatrix4(mascotGroup.matrixWorld);
  const inwardDirWorld = new THREE.Vector3(-fanSign, 0, 0)
    .transformDirection(mascotGroup.matrixWorld)
    .normalize();
  raycaster.set(fanOriginWorld, inwardDirWorld);
  const fanHits = raycaster.intersectObject(mascotGroup, true);
  if (fanHits.length > 0) {
    const hitLocal = fanHits[0].point.clone().applyMatrix4(invRoot);
    const surfaceX = hitLocal.x + fanSign * 0.04;
    fanX = Math.max(fanX - 0.16, Math.min(fanX + 0.16, surfaceX));
  }

  const lanternSign = baseSockets.lanternSideX >= 0 ? 1 : -1;
  const lanternSideX = lanternSign * Math.max(Math.abs(baseSockets.lanternSideX) * sx, Math.abs(fanX) + 0.22);

  return {
    headPos: [headX, headY, headZ],
    headRadius: baseSockets.headRadius * ((sx + sz) * 0.5),
    headTiltX: baseSockets.headTiltX,
    fanPos: [fanX, fanY, fanZ],
    fanRot: [...baseSockets.fanRot],
    lanternStickY: baseSockets.lanternStickY,
    lanternSideX,
    bodyCenter: [
      baseSockets.bodyCenter[0] * sx,
      baseSockets.bodyCenter[1] * sy,
      baseSockets.bodyCenter[2] * sz,
    ],
    bodyRadius: [
      baseSockets.bodyRadius[0] * sx,
      baseSockets.bodyRadius[1] * sy,
      baseSockets.bodyRadius[2] * sz,
    ],
  };
}
