/**
 * Chunked Dual Surface Nets Mesher (`volumetricMesher.ts`).
 *
 * Extracts smooth, watertight, manifold triangle meshes with smooth SDF gradient
 * normals and interpolated per-vertex botanical pigment colors for individual
 * 8×8×8-cell chunks of a `VolumetricSdfVolume`.
 *
 * Pure framework-free TypeScript (unit-testable in Node without WebGL).
 */
import {
  CHUNK_SIZE,
  VOLUME_MIN,
  type VolumetricSdfVolume,
} from './volumetricSdf';

export interface ChunkMeshData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  triangleCount: number;
}

export interface ExtractChunkOptions {
  /**
   * When true, returns subarray views backed by module-level pooled typed arrays
   * (zero per-chunk allocations in steady state). Callers must consume or copy
   * the arrays before invoking `extractChunkSurfaceNet` again.
   */
  reuseOutput?: boolean;
}

export interface BudgetedFlushCallbacks {
  onColorOnlyChunk: (chunkIdx: number, cx: number, cy: number, cz: number) => void;
  onGeometryChunk: (chunkIdx: number, cx: number, cy: number, cz: number) => void;
}

export interface BudgetedFlushOptions {
  budgetMs?: number;
  focus?: readonly [number, number, number] | null;
  now?: () => number;
}

export interface BudgetedFlushResult {
  processed: number;
  colorOnlyProcessed: number;
  geometryProcessed: number;
  remaining: number;
}

export const DEFAULT_VOLUMETRIC_REMESH_BUDGET_MS = 5.0;

export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

const CUBE_CORNERS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];

const CUBE_EDGES: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

// Module-level pooled scratch buffers reused across chunk extractions
let pooledCellToVertex = new Int32Array((CHUNK_SIZE + 1) ** 3);
const pooledCornerVals = new Float32Array(8);
let pooledPositions = new Float32Array(1024 * 3);
let pooledNormals = new Float32Array(1024 * 3);
let pooledColors = new Float32Array(1024 * 3);
let pooledIndices = new Uint32Array(2048 * 3);
const pooledColorSample = new Float32Array(3);

function ensureVertexCapacity(requiredFloats: number): void {
  if (requiredFloats <= pooledPositions.length) return;
  let nextCap = pooledPositions.length;
  while (nextCap < requiredFloats) nextCap *= 2;
  const nextPos = new Float32Array(nextCap);
  nextPos.set(pooledPositions);
  pooledPositions = nextPos;

  const nextNorm = new Float32Array(nextCap);
  nextNorm.set(pooledNormals);
  pooledNormals = nextNorm;

  const nextCol = new Float32Array(nextCap);
  nextCol.set(pooledColors);
  pooledColors = nextCol;
}

function ensureIndexCapacity(requiredIndices: number): void {
  if (requiredIndices <= pooledIndices.length) return;
  let nextCap = pooledIndices.length;
  while (nextCap < requiredIndices) nextCap *= 2;
  const nextIdx = new Uint32Array(nextCap);
  nextIdx.set(pooledIndices);
  pooledIndices = nextIdx;
}

/**
 * Re-sample trilinear pigment colors at existing chunk vertex positions and write
 * linear RGB values in place into `linearColorsOut` without re-running Surface Nets.
 */
export function updateChunkVertexColorsInPlace(
  volume: VolumetricSdfVolume,
  positions: Float32Array,
  linearColorsOut: Float32Array,
  vertexCount: number,
): number {
  const count = Math.min(vertexCount, Math.floor(positions.length / 3), Math.floor(linearColorsOut.length / 3));
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    volume.sampleColorInto(positions[i3], positions[i3 + 1], positions[i3 + 2], pooledColorSample, 0);
    linearColorsOut[i3] = srgbToLinear(pooledColorSample[0]);
    linearColorsOut[i3 + 1] = srgbToLinear(pooledColorSample[1]);
    linearColorsOut[i3 + 2] = srgbToLinear(pooledColorSample[2]);
  }
  return count;
}

/** Sort chunk indices by ascending squared distance from `focus` in volume local space. */
export function sortChunkIndicesByDistance(
  volume: VolumetricSdfVolume,
  indices: number[],
  focus: readonly [number, number, number] | null | undefined,
): number[] {
  if (!focus || indices.length <= 1) return indices;
  const fx = focus[0];
  const fy = focus[1];
  const fz = focus[2];
  return indices.sort((a, b) => {
    const ca = volume.getChunkCenterWorld(a);
    const cb = volume.getChunkCenterWorld(b);
    const da = (ca[0] - fx) * (ca[0] - fx) + (ca[1] - fy) * (ca[1] - fy) + (ca[2] - fz) * (ca[2] - fz);
    const db = (cb[0] - fx) * (cb[0] - fx) + (cb[1] - fy) * (cb[1] - fy) + (cb[2] - fz) * (cb[2] - fz);
    return da - db;
  });
}

/**
 * Process color-only and geometry-dirty chunks up to `budgetMs` per frame, prioritizing
 * chunks nearest `focus`. Always processes at least one dirty chunk when any exist.
 */
export function flushDirtyChunksBudgeted(
  volume: VolumetricSdfVolume,
  callbacks: BudgetedFlushCallbacks,
  options: BudgetedFlushOptions = {},
): BudgetedFlushResult {
  const budgetMs = options.budgetMs ?? DEFAULT_VOLUMETRIC_REMESH_BUDGET_MS;
  const focus = options.focus ?? null;
  const now = options.now ?? (() => performance.now());

  const colorDirty = sortChunkIndicesByDistance(volume, volume.getColorDirtyChunkIndices(), focus);
  const geoDirty = sortChunkIndicesByDistance(volume, volume.getDirtyChunkIndices(), focus);
  const totalQueued = colorDirty.length + geoDirty.length;
  if (totalQueued === 0) {
    return { processed: 0, colorOnlyProcessed: 0, geometryProcessed: 0, remaining: 0 };
  }

  const startMs = now();
  let processed = 0;
  let colorOnlyProcessed = 0;
  let geometryProcessed = 0;

  for (let i = 0; i < colorDirty.length; i += 1) {
    if (processed > 0 && now() - startMs >= budgetMs) break;
    const chunkIdx = colorDirty[i];
    const [cx, cy, cz] = volume.decodeChunkIndex(chunkIdx);
    callbacks.onColorOnlyChunk(chunkIdx, cx, cy, cz);
    volume.clearColorDirtyChunk(chunkIdx);
    processed += 1;
    colorOnlyProcessed += 1;
  }

  for (let i = 0; i < geoDirty.length; i += 1) {
    if (processed > 0 && now() - startMs >= budgetMs) break;
    const chunkIdx = geoDirty[i];
    const [cx, cy, cz] = volume.decodeChunkIndex(chunkIdx);
    callbacks.onGeometryChunk(chunkIdx, cx, cy, cz);
    volume.clearDirtyChunk(chunkIdx);
    processed += 1;
    geometryProcessed += 1;
  }

  const remaining = volume.getDirtyChunkIndices().length + volume.getColorDirtyChunkIndices().length;
  return { processed, colorOnlyProcessed, geometryProcessed, remaining };
}

/**
 * Extract the Surface Nets mesh for chunk `(cx, cy, cz)`.
 * Evaluates a 1-cell negative overlap border so adjacent chunks stitch seamlessly
 * with identical dual vertex positions, normals, and colors.
 */
export function extractChunkSurfaceNet(
  volume: VolumetricSdfVolume,
  cx: number,
  cy: number,
  cz: number,
  options?: ExtractChunkOptions,
): ChunkMeshData {
  const res = volume.resolution;
  const x0 = cx * CHUNK_SIZE;
  const y0 = cy * CHUNK_SIZE;
  const z0 = cz * CHUNK_SIZE;
  const x1 = Math.min(res, x0 + CHUNK_SIZE);
  const y1 = Math.min(res, y0 + CHUNK_SIZE);
  const z1 = Math.min(res, z0 + CHUNK_SIZE);

  // Include 1-cell negative border for dual vertices needed by boundary quads
  const bx0 = Math.max(0, x0 - 1);
  const by0 = Math.max(0, y0 - 1);
  const bz0 = Math.max(0, z0 - 1);
  const spanX = x1 - bx0;
  const spanY = y1 - by0;
  const spanZ = z1 - bz0;
  const cellCount = spanX * spanY * spanZ;

  if (pooledCellToVertex.length < cellCount) {
    pooledCellToVertex = new Int32Array(cellCount);
  }
  const cellToVertex = pooledCellToVertex;
  cellToVertex.fill(-1, 0, cellCount);

  const sdf = volume.sdf;
  const dx = volume.cellSizeX;
  const dy = volume.cellSizeY;
  const dz = volume.cellSizeZ;
  const cornerVals = pooledCornerVals;

  let vertCount = 0;
  let indexCount = 0;

  // Pass 1: Place one dual vertex inside every sign-changing cell
  for (let iz = bz0; iz < z1; iz += 1) {
    for (let iy = by0; iy < y1; iy += 1) {
      for (let ix = bx0; ix < x1; ix += 1) {
        let mask = 0;
        for (let c = 0; c < 8; c += 1) {
          const [ox, oy, oz] = CUBE_CORNERS[c];
          const val = sdf[volume.vertexIndex(ix + ox, iy + oy, iz + oz)];
          cornerVals[c] = val;
          if (val < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        let sumX = 0;
        let sumY = 0;
        let sumZ = 0;
        let crossings = 0;

        for (let e = 0; e < 12; e += 1) {
          const [c0, c1] = CUBE_EDGES[e];
          const v0 = cornerVals[c0];
          const v1 = cornerVals[c1];
          if ((v0 < 0) === (v1 < 0)) continue;
          const denom = v0 - v1;
          const t = Math.abs(denom) > 1e-8 ? v0 / denom : 0.5;
          const clampedT = t < 0 ? 0 : t > 1 ? 1 : t;
          const p0 = CUBE_CORNERS[c0];
          const p1 = CUBE_CORNERS[c1];
          sumX += p0[0] + (p1[0] - p0[0]) * clampedT;
          sumY += p0[1] + (p1[1] - p0[1]) * clampedT;
          sumZ += p0[2] + (p1[2] - p0[2]) * clampedT;
          crossings += 1;
        }

        if (crossings === 0) continue;
        const wx = VOLUME_MIN[0] + (ix + sumX / crossings) * dx;
        const wy = VOLUME_MIN[1] + (iy + sumY / crossings) * dy;
        const wz = VOLUME_MIN[2] + (iz + sumZ / crossings) * dz;

        const vertIdx = vertCount;
        const floatOffset = vertIdx * 3;
        ensureVertexCapacity(floatOffset + 3);

        pooledPositions[floatOffset] = wx;
        pooledPositions[floatOffset + 1] = wy;
        pooledPositions[floatOffset + 2] = wz;
        volume.computeGradientNormalInto(wx, wy, wz, pooledNormals, floatOffset);
        volume.sampleColorInto(wx, wy, wz, pooledColors, floatOffset);
        vertCount += 1;

        const localCellIdx = ((iz - bz0) * spanY + (iy - by0)) * spanX + (ix - bx0);
        cellToVertex[localCellIdx] = vertIdx;
      }
    }
  }

  const getVert = (ix: number, iy: number, iz: number): number => {
    if (ix < bx0 || ix >= x1 || iy < by0 || iy >= y1 || iz < bz0 || iz >= z1) return -1;
    return cellToVertex[((iz - bz0) * spanY + (iy - by0)) * spanX + (ix - bx0)];
  };

  /** Emit a quad (v0, v1, v2, v3) oriented deterministically by edge sign (outward when startIsInside is true). */
  const emitOrientedQuad = (
    v0: number,
    v1: number,
    v2: number,
    v3: number,
    startIsInside: boolean,
  ) => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;

    ensureIndexCapacity(indexCount + 6);
    if (startIsInside) {
      pooledIndices[indexCount] = v0;
      pooledIndices[indexCount + 1] = v1;
      pooledIndices[indexCount + 2] = v2;
      pooledIndices[indexCount + 3] = v0;
      pooledIndices[indexCount + 4] = v2;
      pooledIndices[indexCount + 5] = v3;
    } else {
      pooledIndices[indexCount] = v0;
      pooledIndices[indexCount + 1] = v2;
      pooledIndices[indexCount + 2] = v1;
      pooledIndices[indexCount + 3] = v0;
      pooledIndices[indexCount + 4] = v3;
      pooledIndices[indexCount + 5] = v2;
    }
    indexCount += 6;
  };

  // Pass 2: Emit quads for every sign-changing edge owned by this chunk
  for (let iz = z0; iz < z1; iz += 1) {
    for (let iy = y0; iy < y1; iy += 1) {
      for (let ix = x0; ix < x1; ix += 1) {
        const s0 = sdf[volume.vertexIndex(ix, iy, iz)] < 0;

        // X-aligned edge (ix, iy, iz) -> (ix+1, iy, iz)
        if (iy > 0 && iz > 0 && ix < res) {
          const sx = sdf[volume.vertexIndex(ix + 1, iy, iz)] < 0;
          if (s0 !== sx) {
            emitOrientedQuad(
              getVert(ix, iy - 1, iz - 1),
              getVert(ix, iy, iz - 1),
              getVert(ix, iy, iz),
              getVert(ix, iy - 1, iz),
              s0,
            );
          }
        }

        // Y-aligned edge (ix, iy, iz) -> (ix, iy+1, iz)
        if (ix > 0 && iz > 0 && iy < res) {
          const sy = sdf[volume.vertexIndex(ix, iy + 1, iz)] < 0;
          if (s0 !== sy) {
            emitOrientedQuad(
              getVert(ix - 1, iy, iz - 1),
              getVert(ix - 1, iy, iz),
              getVert(ix, iy, iz),
              getVert(ix, iy, iz - 1),
              s0,
            );
          }
        }

        // Z-aligned edge (ix, iy, iz) -> (ix, iy, iz+1)
        if (ix > 0 && iy > 0 && iz < res) {
          const sz = sdf[volume.vertexIndex(ix, iy, iz + 1)] < 0;
          if (s0 !== sz) {
            emitOrientedQuad(
              getVert(ix - 1, iy - 1, iz),
              getVert(ix, iy - 1, iz),
              getVert(ix, iy, iz),
              getVert(ix - 1, iy, iz),
              s0,
            );
          }
        }
      }
    }
  }

  const floatLen = vertCount * 3;
  if (options?.reuseOutput) {
    return {
      positions: pooledPositions.subarray(0, floatLen),
      normals: pooledNormals.subarray(0, floatLen),
      colors: pooledColors.subarray(0, floatLen),
      indices: pooledIndices.subarray(0, indexCount),
      vertexCount: vertCount,
      triangleCount: indexCount / 3,
    };
  }

  return {
    positions: pooledPositions.slice(0, floatLen),
    normals: pooledNormals.slice(0, floatLen),
    colors: pooledColors.slice(0, floatLen),
    indices: pooledIndices.slice(0, indexCount),
    vertexCount: vertCount,
    triangleCount: indexCount / 3,
  };
}
