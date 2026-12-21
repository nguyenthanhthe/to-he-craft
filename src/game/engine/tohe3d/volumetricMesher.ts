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

  const cellToVertex = new Int32Array(spanX * spanY * spanZ);
  cellToVertex.fill(-1);

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const sdf = volume.sdf;
  const dx = volume.cellSizeX;
  const dy = volume.cellSizeY;
  const dz = volume.cellSizeZ;
  const cornerVals = new Float32Array(8);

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

        const [nx, ny, nz] = volume.computeGradientNormal(wx, wy, wz);
        const [cr, cg, cb] = volume.sampleColor(wx, wy, wz);

        const vertIdx = positions.length / 3;
        positions.push(wx, wy, wz);
        normals.push(nx, ny, nz);
        colors.push(cr, cg, cb);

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

    if (startIsInside) {
      indices.push(v0, v1, v2, v0, v2, v3);
    } else {
      indices.push(v0, v2, v1, v0, v3, v2);
    }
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

  const posArr = new Float32Array(positions);
  const normArr = new Float32Array(normals);
  const colArr = new Float32Array(colors);
  const idxArr = new Uint32Array(indices);

  return {
    positions: posArr,
    normals: normArr,
    colors: colArr,
    indices: idxArr,
    vertexCount: posArr.length / 3,
    triangleCount: idxArr.length / 3,
  };
}
