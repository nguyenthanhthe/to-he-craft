/**
 * Volumetric Signed Distance Field (SDF) Metaball Clay Engine (`volumetricSdf.ts`).
 *
 * Pure framework-free TypeScript (unit-testable in Node without WebGL).
 * Supports:
 *  - Smooth-union (`add`) with smooth pigment color blending
 *  - Smooth-subtraction (`carve`) for clean cavity sculpting
 *  - Local Laplacian smoothing (`smooth`) for softening seams and clay transitions
 *  - Surface pigment painting (`paint`) without modifying geometry
 *  - Real-time vertical center-plane symmetry (`x -> -x`)
 *  - Dirty-chunk tracking (8×8×8-cell chunks) for responsive interactive remeshing
 *  - Compact quantized stroke operation logs for instant undo and local persistence
 */

export type VolumetricTool = 'add' | 'carve' | 'smooth' | 'paint';
export type VolumetricQuality = 'balanced' | 'detailed';

export interface VolumetricCapsule {
  /** Quantized endpoint A in [-1000..1000] mapped to volume bounds. */
  a: [number, number, number];
  /** Quantized endpoint B in [-1000..1000] mapped to volume bounds. */
  b: [number, number, number];
}

export interface VolumetricStrokeOp {
  tool: VolumetricTool;
  /** Brush radius in world units (quantized to 3 decimals). */
  radius: number;
  /** Smooth-blend factor k in world units (quantized to 3 decimals). */
  smoothness: number;
  /** Hex pigment color (e.g. '#E11D48'). */
  colorHex: string;
  /** Mirror across vertical center plane (x = 0). */
  symmetry: boolean;
  /** Sequence of quantized capsule segments belonging to this stroke. */
  segments: VolumetricCapsule[];
}

export interface VolumetricFigurineDoc {
  v: 1;
  baseColorHex: string;
  quality: VolumetricQuality;
  ops: VolumetricStrokeOp[];
}

export const CHUNK_SIZE = 8;

export const QUALITY_RESOLUTION: Record<VolumetricQuality, number> = {
  balanced: 32,
  detailed: 48,
};

export const VOLUME_MIN: readonly [number, number, number] = [-1.25, -0.85, -1.25];
export const VOLUME_MAX: readonly [number, number, number] = [1.25, 1.65, 1.25];

const VOLUME_SPAN_X = VOLUME_MAX[0] - VOLUME_MIN[0];
const VOLUME_SPAN_Y = VOLUME_MAX[1] - VOLUME_MIN[1];
const VOLUME_SPAN_Z = VOLUME_MAX[2] - VOLUME_MIN[2];

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r / 255, g / 255, b / 255];
  }
  if (clean.length === 6) {
    const n = parseInt(clean, 16);
    if (Number.isFinite(n)) {
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
  }
  return [0.88, 0.11, 0.28]; // Fallback Gấc Red
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function quantizePoint(p: readonly [number, number, number]): [number, number, number] {
  const qx = Math.round(clamp(((p[0] - VOLUME_MIN[0]) / VOLUME_SPAN_X) * 2 - 1, -1, 1) * 1000);
  const qy = Math.round(clamp(((p[1] - VOLUME_MIN[1]) / VOLUME_SPAN_Y) * 2 - 1, -1, 1) * 1000);
  const qz = Math.round(clamp(((p[2] - VOLUME_MIN[2]) / VOLUME_SPAN_Z) * 2 - 1, -1, 1) * 1000);
  return [qx, qy, qz];
}

export function dequantizePoint(q: readonly [number, number, number]): [number, number, number] {
  const x = VOLUME_MIN[0] + ((clamp(q[0], -1000, 1000) / 1000 + 1) * 0.5) * VOLUME_SPAN_X;
  const y = VOLUME_MIN[1] + ((clamp(q[1], -1000, 1000) / 1000 + 1) * 0.5) * VOLUME_SPAN_Y;
  const z = VOLUME_MIN[2] + ((clamp(q[2], -1000, 1000) / 1000 + 1) * 0.5) * VOLUME_SPAN_Z;
  return [x, y, z];
}

/** Exact signed distance from point (px,py,pz) to capsule segment A->B with radius r. */
export function sdCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r: number,
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const baDot = bax * bax + bay * bay + baz * baz;
  const h = baDot > 1e-8 ? clamp((pax * bax + pay * bay + paz * baz) / baDot, 0, 1) : 0;
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

/** Polynomial smooth-minimum (Inigo Quilez) returning blended distance & color blend factor h in [0..1]. */
export function sminWithFactor(a: number, b: number, k: number): { d: number; h: number } {
  if (k <= 1e-5) {
    return a < b ? { d: a, h: 0 } : { d: b, h: 1 };
  }
  const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1);
  const d = a * (1 - h) + b * h - k * h * (1 - h);
  return { d, h };
}

/** Polynomial smooth-subtraction: subtracts dBrush from dBase smoothly. */
export function smaxSubtract(dBase: number, dBrush: number, k: number): number {
  const negBrush = -dBrush;
  if (k <= 1e-5) return dBase > negBrush ? dBase : negBrush;
  const h = clamp(0.5 - (0.5 * (dBase - negBrush)) / k, 0, 1);
  return dBase * (1 - h) + negBrush * h + k * h * (1 - h);
}

/** Clean starter clay mound resting on top of the bamboo skewer. */
function evalBaseMoundSdf(x: number, y: number, z: number): number {
  // Slightly plump organic rice-dough pear/egg centered around (0, 0.24, 0)
  const cy = 0.24;
  const dy = y - cy;
  const taper = 1 - clamp(dy * 0.16, -0.14, 0.18);
  const rx = 0.56 * taper;
  const ry = 0.62;
  const rz = 0.54 * taper;
  const nx = x / rx;
  const ny = dy / ry;
  const nz = z / rz;
  const k0 = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.sqrt((nx / rx) ** 2 + (ny / ry) ** 2 + (nz / rz) ** 2);
  return (k0 * (k0 - 1)) / k1;
}

export function sanitizeVolumetricDoc(raw: unknown): VolumetricFigurineDoc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return null;
  const quality: VolumetricQuality = obj.quality === 'detailed' ? 'detailed' : 'balanced';
  const baseColorHex =
    typeof obj.baseColorHex === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(obj.baseColorHex.trim())
      ? obj.baseColorHex.trim()
      : '#E11D48';

  const rawOps = Array.isArray(obj.ops) ? obj.ops : [];
  const ops: VolumetricStrokeOp[] = [];
  const validTools = new Set<VolumetricTool>(['add', 'carve', 'smooth', 'paint']);

  for (const item of rawOps) {
    if (ops.length >= 180) break;
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    if (typeof o.tool !== 'string' || !validTools.has(o.tool as VolumetricTool)) continue;
    const radius = clamp(Number(o.radius) || 0.18, 0.04, 0.65);
    const smoothness = clamp(Number(o.smoothness) || 0.12, 0.01, 0.55);
    const colorHex =
      typeof o.colorHex === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(o.colorHex.trim())
        ? o.colorHex.trim()
        : baseColorHex;
    const symmetry = Boolean(o.symmetry);
    const rawSegs = Array.isArray(o.segments) ? o.segments : [];
    const segments: VolumetricCapsule[] = [];
    for (const seg of rawSegs) {
      if (segments.length >= 256) break;
      if (!seg || typeof seg !== 'object') continue;
      const s = seg as Record<string, unknown>;
      if (!Array.isArray(s.a) || s.a.length !== 3 || !Array.isArray(s.b) || s.b.length !== 3) continue;
      const a: [number, number, number] = [
        Math.round(clamp(Number(s.a[0]) || 0, -1000, 1000)),
        Math.round(clamp(Number(s.a[1]) || 0, -1000, 1000)),
        Math.round(clamp(Number(s.a[2]) || 0, -1000, 1000)),
      ];
      const b: [number, number, number] = [
        Math.round(clamp(Number(s.b[0]) || 0, -1000, 1000)),
        Math.round(clamp(Number(s.b[1]) || 0, -1000, 1000)),
        Math.round(clamp(Number(s.b[2]) || 0, -1000, 1000)),
      ];
      segments.push({ a, b });
    }
    if (segments.length > 0) {
      ops.push({
        tool: o.tool as VolumetricTool,
        radius: Math.round(radius * 1000) / 1000,
        smoothness: Math.round(smoothness * 1000) / 1000,
        colorHex,
        symmetry,
        segments,
      });
    }
  }

  return { v: 1, baseColorHex, quality, ops };
}

export class VolumetricSdfVolume {
  public quality: VolumetricQuality;
  /** Number of cells per axis (32 or 48). Grid vertices = (resolution + 1)^3. */
  public resolution: number;
  public gridDim: number;
  public chunksPerAxis: number;
  public cellSizeX: number;
  public cellSizeY: number;
  public cellSizeZ: number;

  public sdf: Float32Array;
  public colors: Float32Array; // length = gridDim^3 * 3 (RGB 0..1)
  public baseColorHex: string;

  private dirtyChunks = new Set<number>();
  private colorDirtyChunks = new Set<number>();
  private ops: VolumetricStrokeOp[] = [];
  private activeStroke: VolumetricStrokeOp | null = null;

  constructor(quality: VolumetricQuality = 'balanced', baseColorHex = '#E11D48') {
    this.quality = quality;
    this.resolution = QUALITY_RESOLUTION[quality];
    this.gridDim = this.resolution + 1;
    this.chunksPerAxis = this.resolution / CHUNK_SIZE;
    this.cellSizeX = VOLUME_SPAN_X / this.resolution;
    this.cellSizeY = VOLUME_SPAN_Y / this.resolution;
    this.cellSizeZ = VOLUME_SPAN_Z / this.resolution;
    this.baseColorHex = baseColorHex;

    const totalVerts = this.gridDim * this.gridDim * this.gridDim;
    this.sdf = new Float32Array(totalVerts);
    this.colors = new Float32Array(totalVerts * 3);
    this.resetMound(baseColorHex);
  }

  public vertexIndex(ix: number, iy: number, iz: number): number {
    return (iz * this.gridDim + iy) * this.gridDim + ix;
  }

  public chunkIndex(cx: number, cy: number, cz: number): number {
    return (cz * this.chunksPerAxis + cy) * this.chunksPerAxis + cx;
  }

  public decodeChunkIndex(idx: number): [number, number, number] {
    const cpa = this.chunksPerAxis;
    const cx = idx % cpa;
    const rem = (idx - cx) / cpa;
    const cy = rem % cpa;
    const cz = (rem - cy) / cpa;
    return [cx, cy, cz];
  }

  public getDirtyChunkIndices(): number[] {
    return Array.from(this.dirtyChunks);
  }

  public getColorDirtyChunkIndices(): number[] {
    return Array.from(this.colorDirtyChunks);
  }

  public hasDirtyChunks(): boolean {
    return this.dirtyChunks.size > 0 || this.colorDirtyChunks.size > 0;
  }

  public clearDirtyChunk(idx: number): void {
    this.dirtyChunks.delete(idx);
    this.colorDirtyChunks.delete(idx);
  }

  public clearColorDirtyChunk(idx: number): void {
    this.colorDirtyChunks.delete(idx);
  }

  public clearDirtyChunks(): void {
    this.dirtyChunks.clear();
    this.colorDirtyChunks.clear();
  }

  public markAllChunksDirty(): void {
    const total = this.chunksPerAxis * this.chunksPerAxis * this.chunksPerAxis;
    this.colorDirtyChunks.clear();
    for (let i = 0; i < total; i += 1) this.dirtyChunks.add(i);
  }

  public getChunkCenterWorld(chunkIdx: number): [number, number, number] {
    const [cx, cy, cz] = this.decodeChunkIndex(chunkIdx);
    const halfChunk = CHUNK_SIZE * 0.5;
    return [
      VOLUME_MIN[0] + (cx * CHUNK_SIZE + halfChunk) * this.cellSizeX,
      VOLUME_MIN[1] + (cy * CHUNK_SIZE + halfChunk) * this.cellSizeY,
      VOLUME_MIN[2] + (cz * CHUNK_SIZE + halfChunk) * this.cellSizeZ,
    ];
  }

  public getStrokeCount(): number {
    return this.ops.length;
  }

  public getOps(): readonly VolumetricStrokeOp[] {
    return this.ops;
  }

  /** Reset to a fresh smooth volumetric clay mound. */
  public resetMound(baseColorHex: string = this.baseColorHex): void {
    this.baseColorHex = baseColorHex;
    this.ops = [];
    this.activeStroke = null;
    this.fillRegionWithBaseMound(0, this.gridDim - 1, 0, this.gridDim - 1, 0, this.gridDim - 1);
    this.markAllChunksDirty();
  }

  private fillRegionWithBaseMound(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    const [br, bg, bb] = hexToRgb01(this.baseColorHex);
    const dim = this.gridDim;
    const sdf = this.sdf;
    const colors = this.colors;

    for (let iz = z0; iz <= z1; iz += 1) {
      const z = VOLUME_MIN[2] + iz * this.cellSizeZ;
      for (let iy = y0; iy <= y1; iy += 1) {
        const y = VOLUME_MIN[1] + iy * this.cellSizeY;
        const rowBase = (iz * dim + iy) * dim;
        for (let ix = x0; ix <= x1; ix += 1) {
          const x = VOLUME_MIN[0] + ix * this.cellSizeX;
          const idx = rowBase + ix;
          sdf[idx] = evalBaseMoundSdf(x, y, z);
          const cIdx = idx * 3;
          colors[cIdx] = br;
          colors[cIdx + 1] = bg;
          colors[cIdx + 2] = bb;
        }
      }
    }
  }

  /** Switch voxel grid resolution (`balanced` <-> `detailed`) and replay all recorded strokes. */
  public setQuality(nextQuality: VolumetricQuality): boolean {
    if (nextQuality === this.quality) return false;
    const savedOps = this.ops.slice();
    this.quality = nextQuality;
    this.resolution = QUALITY_RESOLUTION[nextQuality];
    this.gridDim = this.resolution + 1;
    this.chunksPerAxis = this.resolution / CHUNK_SIZE;
    this.cellSizeX = VOLUME_SPAN_X / this.resolution;
    this.cellSizeY = VOLUME_SPAN_Y / this.resolution;
    this.cellSizeZ = VOLUME_SPAN_Z / this.resolution;

    const totalVerts = this.gridDim * this.gridDim * this.gridDim;
    this.sdf = new Float32Array(totalVerts);
    this.colors = new Float32Array(totalVerts * 3);
    this.fillRegionWithBaseMound(0, this.gridDim - 1, 0, this.gridDim - 1, 0, this.gridDim - 1);
    this.ops = savedOps;
    for (const op of this.ops) {
      this.replayStrokeOp(op, null);
    }
    this.markAllChunksDirty();
    return true;
  }

  /** Begin a new interactive sculpting stroke. */
  public beginStroke(
    tool: VolumetricTool,
    radius: number,
    smoothness: number,
    colorHex: string,
    symmetry: boolean,
  ): void {
    this.activeStroke = {
      tool,
      radius: Math.round(clamp(radius, 0.04, 0.65) * 1000) / 1000,
      smoothness: Math.round(clamp(smoothness, 0.01, 0.55) * 1000) / 1000,
      colorHex,
      symmetry,
      segments: [],
    };
  }

  /** Append a 3D capsule segment to the active stroke and immediately update affected voxels & dirty chunks. */
  public appendStrokeSegment(
    aWorld: readonly [number, number, number],
    bWorld: readonly [number, number, number],
  ): boolean {
    const stroke = this.activeStroke;
    if (!stroke) return false;
    const qa = quantizePoint(aWorld);
    const qb = quantizePoint(bWorld);
    stroke.segments.push({ a: qa, b: qb });

    const da = dequantizePoint(qa);
    const db = dequantizePoint(qb);
    this.applySingleCapsule(
      stroke.tool,
      da,
      db,
      stroke.radius,
      stroke.smoothness,
      stroke.colorHex,
      null,
    );
    if (stroke.symmetry) {
      this.applySingleCapsule(
        stroke.tool,
        [-da[0], da[1], da[2]],
        [-db[0], db[1], db[2]],
        stroke.radius,
        stroke.smoothness,
        stroke.colorHex,
        null,
      );
    }
    return true;
  }

  /** Commit the active stroke into the undoable operation log. */
  public commitStroke(): boolean {
    const stroke = this.activeStroke;
    this.activeStroke = null;
    if (!stroke || stroke.segments.length === 0) return false;
    this.ops.push(stroke);
    if (this.ops.length > 180) {
      this.ops.shift();
    }
    return true;
  }

  /** Convenience helper for applying a complete single-capsule stroke (great for programmatic/test use). */
  public applyStroke(
    tool: VolumetricTool,
    aWorld: readonly [number, number, number],
    bWorld: readonly [number, number, number],
    radius: number,
    smoothness: number,
    colorHex: string,
    symmetry: boolean,
  ): void {
    this.beginStroke(tool, radius, smoothness, colorHex, symmetry);
    this.appendStrokeSegment(aWorld, bWorld);
    this.commitStroke();
  }

  /** Undo the last stroke by resetting only affected chunks and replaying overlapping prior ops. */
  public undoLastStroke(): boolean {
    if (this.activeStroke) {
      this.commitStroke();
    }
    const popped = this.ops.pop();
    if (!popped) return false;

    const bounds = this.computeStrokeGridBounds(popped);
    if (!bounds) return true;

    // Expand by 1 cell margin so boundary dual vertices & smoothing stay exact
    const x0 = Math.max(0, bounds.x0 - 2);
    const x1 = Math.min(this.gridDim - 1, bounds.x1 + 2);
    const y0 = Math.max(0, bounds.y0 - 2);
    const y1 = Math.min(this.gridDim - 1, bounds.y1 + 2);
    const z0 = Math.max(0, bounds.z0 - 2);
    const z1 = Math.min(this.gridDim - 1, bounds.z1 + 2);

    this.fillRegionWithBaseMound(x0, x1, y0, y1, z0, z1);
    const clip = { x0, x1, y0, y1, z0, z1 };
    for (const op of this.ops) {
      this.replayStrokeOp(op, clip);
    }
    this.markGridRegionDirty(x0, x1, y0, y1, z0, z1);
    return true;
  }

  public exportDoc(): VolumetricFigurineDoc {
    return {
      v: 1,
      baseColorHex: this.baseColorHex,
      quality: this.quality,
      ops: this.ops.map((op) => ({
        ...op,
        segments: op.segments.map((s) => ({
          a: [s.a[0], s.a[1], s.a[2]],
          b: [s.b[0], s.b[1], s.b[2]],
        })),
      })),
    };
  }

  public loadDoc(doc: VolumetricFigurineDoc): void {
    const clean = sanitizeVolumetricDoc(doc);
    if (!clean) return;
    this.baseColorHex = clean.baseColorHex;
    this.ops = [];
    this.activeStroke = null;
    if (clean.quality !== this.quality) {
      this.quality = clean.quality;
      this.resolution = QUALITY_RESOLUTION[clean.quality];
      this.gridDim = this.resolution + 1;
      this.chunksPerAxis = this.resolution / CHUNK_SIZE;
      this.cellSizeX = VOLUME_SPAN_X / this.resolution;
      this.cellSizeY = VOLUME_SPAN_Y / this.resolution;
      this.cellSizeZ = VOLUME_SPAN_Z / this.resolution;
      const totalVerts = this.gridDim * this.gridDim * this.gridDim;
      this.sdf = new Float32Array(totalVerts);
      this.colors = new Float32Array(totalVerts * 3);
    }
    this.fillRegionWithBaseMound(0, this.gridDim - 1, 0, this.gridDim - 1, 0, this.gridDim - 1);
    this.ops = clean.ops.slice();
    for (const op of this.ops) {
      this.replayStrokeOp(op, null);
    }
    this.markAllChunksDirty();
  }

  /** Trilinear SDF sample at world-space coordinate (x, y, z). */
  public sampleSdf(x: number, y: number, z: number): number {
    const fx = clamp((x - VOLUME_MIN[0]) / this.cellSizeX, 0, this.resolution - 1e-4);
    const fy = clamp((y - VOLUME_MIN[1]) / this.cellSizeY, 0, this.resolution - 1e-4);
    const fz = clamp((z - VOLUME_MIN[2]) / this.cellSizeZ, 0, this.resolution - 1e-4);

    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const ty = fy - iy;
    const tz = fz - iz;

    const d = this.sdf;
    const dim = this.gridDim;
    const plane = dim * dim;
    const i000 = (iz * dim + iy) * dim + ix;
    const i010 = i000 + dim;
    const i001 = i000 + plane;
    const i011 = i010 + plane;

    const c000 = d[i000];
    const c100 = d[i000 + 1];
    const c010 = d[i010];
    const c110 = d[i010 + 1];
    const c001 = d[i001];
    const c101 = d[i001 + 1];
    const c011 = d[i011];
    const c111 = d[i011 + 1];

    const c00 = c000 + (c100 - c000) * tx;
    const c10 = c010 + (c110 - c010) * tx;
    const c01 = c001 + (c101 - c001) * tx;
    const c11 = c011 + (c111 - c011) * tx;

    const c0 = c00 + (c10 - c00) * ty;
    const c1 = c01 + (c11 - c01) * ty;
    return c0 + (c1 - c0) * tz;
  }

  /** Trilinear RGB color sample at world-space coordinate (x, y, z). */
  public sampleColor(x: number, y: number, z: number): [number, number, number] {
    const out: [number, number, number] = [0, 0, 0];
    this.sampleColorInto(x, y, z, out, 0);
    return out;
  }

  /** Zero-allocation trilinear RGB color sample writing 3 floats into `out` at `offset`. */
  public sampleColorInto(
    x: number,
    y: number,
    z: number,
    out: Float32Array | number[],
    offset: number,
  ): void {
    const fx = clamp((x - VOLUME_MIN[0]) / this.cellSizeX, 0, this.resolution - 1e-4);
    const fy = clamp((y - VOLUME_MIN[1]) / this.cellSizeY, 0, this.resolution - 1e-4);
    const fz = clamp((z - VOLUME_MIN[2]) / this.cellSizeZ, 0, this.resolution - 1e-4);

    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const ty = fy - iy;
    const tz = fz - iz;

    const cols = this.colors;
    const dim = this.gridDim;
    const dim3 = dim * 3;
    const plane3 = dim * dim3;
    const i000 = ((iz * dim + iy) * dim + ix) * 3;
    const i100 = i000 + 3;
    const i010 = i000 + dim3;
    const i110 = i010 + 3;
    const i001 = i000 + plane3;
    const i101 = i001 + 3;
    const i011 = i010 + plane3;
    const i111 = i011 + 3;

    // Channel 0 (R)
    const r00 = cols[i000] + (cols[i100] - cols[i000]) * tx;
    const r10 = cols[i010] + (cols[i110] - cols[i010]) * tx;
    const r01 = cols[i001] + (cols[i101] - cols[i001]) * tx;
    const r11 = cols[i011] + (cols[i111] - cols[i011]) * tx;
    const r0 = r00 + (r10 - r00) * ty;
    const r1 = r01 + (r11 - r01) * ty;
    out[offset] = clamp(r0 + (r1 - r0) * tz, 0, 1);

    // Channel 1 (G)
    const g00 = cols[i000 + 1] + (cols[i100 + 1] - cols[i000 + 1]) * tx;
    const g10 = cols[i010 + 1] + (cols[i110 + 1] - cols[i010 + 1]) * tx;
    const g01 = cols[i001 + 1] + (cols[i101 + 1] - cols[i001 + 1]) * tx;
    const g11 = cols[i011 + 1] + (cols[i111 + 1] - cols[i011 + 1]) * tx;
    const g0 = g00 + (g10 - g00) * ty;
    const g1 = g01 + (g11 - g01) * ty;
    out[offset + 1] = clamp(g0 + (g1 - g0) * tz, 0, 1);

    // Channel 2 (B)
    const b00 = cols[i000 + 2] + (cols[i100 + 2] - cols[i000 + 2]) * tx;
    const b10 = cols[i010 + 2] + (cols[i110 + 2] - cols[i010 + 2]) * tx;
    const b01 = cols[i001 + 2] + (cols[i101 + 2] - cols[i001 + 2]) * tx;
    const b11 = cols[i011 + 2] + (cols[i111 + 2] - cols[i011 + 2]) * tx;
    const b0 = b00 + (b10 - b00) * ty;
    const b1 = b01 + (b11 - b01) * ty;
    out[offset + 2] = clamp(b0 + (b1 - b0) * tz, 0, 1);
  }

  /** Smooth outward unit normal via central-difference SDF gradient. */
  public computeGradientNormal(x: number, y: number, z: number): [number, number, number] {
    const out: [number, number, number] = [0, 1, 0];
    this.computeGradientNormalInto(x, y, z, out, 0);
    return out;
  }

  /** Zero-allocation central-difference SDF gradient normal writing 3 floats into `out` at `offset`. */
  public computeGradientNormalInto(
    x: number,
    y: number,
    z: number,
    out: Float32Array | number[],
    offset: number,
  ): void {
    const hx = this.cellSizeX * 0.75;
    const hy = this.cellSizeY * 0.75;
    const hz = this.cellSizeZ * 0.75;
    const gx = this.sampleSdf(x + hx, y, z) - this.sampleSdf(x - hx, y, z);
    const gy = this.sampleSdf(x, y + hy, z) - this.sampleSdf(x, y - hy, z);
    const gz = this.sampleSdf(x, y, z + hz) - this.sampleSdf(x, y, z - hz);
    const len = Math.hypot(gx, gy, gz);
    if (len < 1e-7) {
      out[offset] = 0;
      out[offset + 1] = 1;
      out[offset + 2] = 0;
      return;
    }
    out[offset] = gx / len;
    out[offset + 1] = gy / len;
    out[offset + 2] = gz / len;
  }

  private replayStrokeOp(
    op: VolumetricStrokeOp,
    clip: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number } | null,
  ): void {
    for (const seg of op.segments) {
      const da = dequantizePoint(seg.a);
      const db = dequantizePoint(seg.b);
      this.applySingleCapsule(op.tool, da, db, op.radius, op.smoothness, op.colorHex, clip);
      if (op.symmetry) {
        this.applySingleCapsule(
          op.tool,
          [-da[0], da[1], da[2]],
          [-db[0], db[1], db[2]],
          op.radius,
          op.smoothness,
          op.colorHex,
          clip,
        );
      }
    }
  }

  private computeStrokeGridBounds(
    op: VolumetricStrokeOp,
  ): { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number } | null {
    if (op.segments.length === 0) return null;
    const pad = op.radius + op.smoothness + Math.max(this.cellSizeX, this.cellSizeY, this.cellSizeZ) * 2;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const seg of op.segments) {
      const a = dequantizePoint(seg.a);
      const b = dequantizePoint(seg.b);
      const pts: Array<readonly [number, number, number]> = op.symmetry
        ? [a, b, [-a[0], a[1], a[2]], [-b[0], b[1], b[2]]]
        : [a, b];
      for (const p of pts) {
        if (p[0] - pad < minX) minX = p[0] - pad;
        if (p[0] + pad > maxX) maxX = p[0] + pad;
        if (p[1] - pad < minY) minY = p[1] - pad;
        if (p[1] + pad > maxY) maxY = p[1] + pad;
        if (p[2] - pad < minZ) minZ = p[2] - pad;
        if (p[2] + pad > maxZ) maxZ = p[2] + pad;
      }
    }

    return {
      x0: clamp(Math.floor((minX - VOLUME_MIN[0]) / this.cellSizeX), 0, this.gridDim - 1),
      x1: clamp(Math.ceil((maxX - VOLUME_MIN[0]) / this.cellSizeX), 0, this.gridDim - 1),
      y0: clamp(Math.floor((minY - VOLUME_MIN[1]) / this.cellSizeY), 0, this.gridDim - 1),
      y1: clamp(Math.ceil((maxY - VOLUME_MIN[1]) / this.cellSizeY), 0, this.gridDim - 1),
      z0: clamp(Math.floor((minZ - VOLUME_MIN[2]) / this.cellSizeZ), 0, this.gridDim - 1),
      z1: clamp(Math.ceil((maxZ - VOLUME_MIN[2]) / this.cellSizeZ), 0, this.gridDim - 1),
    };
  }

  private markGridRegionDirty(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    const maxC = this.chunksPerAxis - 1;
    // Expand by 1 cell because Surface Nets chunks read neighboring cells across chunk seams
    const cx0 = clamp(Math.floor((x0 - 1) / CHUNK_SIZE), 0, maxC);
    const cx1 = clamp(Math.floor((x1 + 1) / CHUNK_SIZE), 0, maxC);
    const cy0 = clamp(Math.floor((y0 - 1) / CHUNK_SIZE), 0, maxC);
    const cy1 = clamp(Math.floor((y1 + 1) / CHUNK_SIZE), 0, maxC);
    const cz0 = clamp(Math.floor((z0 - 1) / CHUNK_SIZE), 0, maxC);
    const cz1 = clamp(Math.floor((z1 + 1) / CHUNK_SIZE), 0, maxC);

    for (let cz = cz0; cz <= cz1; cz += 1) {
      for (let cy = cy0; cy <= cy1; cy += 1) {
        for (let cx = cx0; cx <= cx1; cx += 1) {
          const idx = this.chunkIndex(cx, cy, cz);
          this.dirtyChunks.add(idx);
          this.colorDirtyChunks.delete(idx);
        }
      }
    }
  }

  private markGridRegionColorDirty(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    const maxC = this.chunksPerAxis - 1;
    // Expand by 1 cell because boundary vertices trilinearly sample colors across chunk seams
    const cx0 = clamp(Math.floor((x0 - 1) / CHUNK_SIZE), 0, maxC);
    const cx1 = clamp(Math.floor((x1 + 1) / CHUNK_SIZE), 0, maxC);
    const cy0 = clamp(Math.floor((y0 - 1) / CHUNK_SIZE), 0, maxC);
    const cy1 = clamp(Math.floor((y1 + 1) / CHUNK_SIZE), 0, maxC);
    const cz0 = clamp(Math.floor((z0 - 1) / CHUNK_SIZE), 0, maxC);
    const cz1 = clamp(Math.floor((z1 + 1) / CHUNK_SIZE), 0, maxC);

    for (let cz = cz0; cz <= cz1; cz += 1) {
      for (let cy = cy0; cy <= cy1; cy += 1) {
        for (let cx = cx0; cx <= cx1; cx += 1) {
          const idx = this.chunkIndex(cx, cy, cz);
          if (!this.dirtyChunks.has(idx)) {
            this.colorDirtyChunks.add(idx);
          }
        }
      }
    }
  }

  private applySingleCapsule(
    tool: VolumetricTool,
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    radius: number,
    smoothness: number,
    colorHex: string,
    clip: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number } | null,
  ): void {
    const pad = radius + smoothness + Math.max(this.cellSizeX, this.cellSizeY, this.cellSizeZ) * 1.5;
    let x0 = clamp(Math.floor((Math.min(a[0], b[0]) - pad - VOLUME_MIN[0]) / this.cellSizeX), 0, this.gridDim - 1);
    let x1 = clamp(Math.ceil((Math.max(a[0], b[0]) + pad - VOLUME_MIN[0]) / this.cellSizeX), 0, this.gridDim - 1);
    let y0 = clamp(Math.floor((Math.min(a[1], b[1]) - pad - VOLUME_MIN[1]) / this.cellSizeY), 0, this.gridDim - 1);
    let y1 = clamp(Math.ceil((Math.max(a[1], b[1]) + pad - VOLUME_MIN[1]) / this.cellSizeY), 0, this.gridDim - 1);
    let z0 = clamp(Math.floor((Math.min(a[2], b[2]) - pad - VOLUME_MIN[2]) / this.cellSizeZ), 0, this.gridDim - 1);
    let z1 = clamp(Math.ceil((Math.max(a[2], b[2]) + pad - VOLUME_MIN[2]) / this.cellSizeZ), 0, this.gridDim - 1);

    if (clip) {
      x0 = Math.max(x0, clip.x0);
      x1 = Math.min(x1, clip.x1);
      y0 = Math.max(y0, clip.y0);
      y1 = Math.min(y1, clip.y1);
      z0 = Math.max(z0, clip.z0);
      z1 = Math.min(z1, clip.z1);
      if (x0 > x1 || y0 > y1 || z0 > z1) return;
    }

    const [cr, cg, cb] = hexToRgb01(colorHex);
    const dim = this.gridDim;
    const sdf = this.sdf;
    const colors = this.colors;

    if (tool === 'smooth') {
      // Read from a snapshot copy of the affected region to avoid directional bias
      const sx = x1 - x0 + 1;
      const sy = y1 - y0 + 1;
      const sz = z1 - z0 + 1;
      const copySdf = new Float32Array(sx * sy * sz);
      const copyCol = new Float32Array(sx * sy * sz * 3);

      for (let iz = z0; iz <= z1; iz += 1) {
        for (let iy = y0; iy <= y1; iy += 1) {
          for (let ix = x0; ix <= x1; ix += 1) {
            const gIdx = (iz * dim + iy) * dim + ix;
            const lIdx = ((iz - z0) * sy + (iy - y0)) * sx + (ix - x0);
            copySdf[lIdx] = sdf[gIdx];
            copyCol[lIdx * 3] = colors[gIdx * 3];
            copyCol[lIdx * 3 + 1] = colors[gIdx * 3 + 1];
            copyCol[lIdx * 3 + 2] = colors[gIdx * 3 + 2];
          }
        }
      }

      const strength = clamp(0.28 + smoothness * 1.4, 0.25, 0.78);
      for (let iz = Math.max(1, z0); iz <= Math.min(dim - 2, z1); iz += 1) {
        const z = VOLUME_MIN[2] + iz * this.cellSizeZ;
        for (let iy = Math.max(1, y0); iy <= Math.min(dim - 2, y1); iy += 1) {
          const y = VOLUME_MIN[1] + iy * this.cellSizeY;
          for (let ix = Math.max(1, x0); ix <= Math.min(dim - 2, x1); ix += 1) {
            const x = VOLUME_MIN[0] + ix * this.cellSizeX;
            const dist = sdCapsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], radius);
            if (dist >= smoothness) continue;
            const falloff = clamp(1 - (dist + radius) / (radius + smoothness), 0, 1);
            const w = falloff * falloff * strength;

            // 6-neighbor Laplacian average
            let avgD = 0;
            let avgR = 0;
            let avgG = 0;
            let avgB = 0;
            const neighbors: Array<[number, number, number]> = [
              [ix - 1, iy, iz],
              [ix + 1, iy, iz],
              [ix, iy - 1, iz],
              [ix, iy + 1, iz],
              [ix, iy, iz - 1],
              [ix, iy, iz + 1],
            ];
            for (const [nx, ny, nz] of neighbors) {
              if (nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1 && nz >= z0 && nz <= z1) {
                const lIdx = ((nz - z0) * sy + (ny - y0)) * sx + (nx - x0);
                avgD += copySdf[lIdx];
                avgR += copyCol[lIdx * 3];
                avgG += copyCol[lIdx * 3 + 1];
                avgB += copyCol[lIdx * 3 + 2];
              } else {
                const gIdx = (nz * dim + ny) * dim + nx;
                avgD += sdf[gIdx];
                avgR += colors[gIdx * 3];
                avgG += colors[gIdx * 3 + 1];
                avgB += colors[gIdx * 3 + 2];
              }
            }
            avgD /= 6;
            avgR /= 6;
            avgG /= 6;
            avgB /= 6;

            const gIdx = (iz * dim + iy) * dim + ix;
            sdf[gIdx] = sdf[gIdx] * (1 - w) + avgD * w;
            const cIdx = gIdx * 3;
            colors[cIdx] = colors[cIdx] * (1 - w) + avgR * w;
            colors[cIdx + 1] = colors[cIdx + 1] * (1 - w) + avgG * w;
            colors[cIdx + 2] = colors[cIdx + 2] * (1 - w) + avgB * w;
          }
        }
      }
      this.markGridRegionDirty(x0, x1, y0, y1, z0, z1);
      return;
    }

    for (let iz = z0; iz <= z1; iz += 1) {
      const z = VOLUME_MIN[2] + iz * this.cellSizeZ;
      for (let iy = y0; iy <= y1; iy += 1) {
        const y = VOLUME_MIN[1] + iy * this.cellSizeY;
        const rowBase = (iz * dim + iy) * dim;
        for (let ix = x0; ix <= x1; ix += 1) {
          const x = VOLUME_MIN[0] + ix * this.cellSizeX;
          const dBrush = sdCapsule(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], radius);
          const idx = rowBase + ix;
          const dOld = sdf[idx];

          if (tool === 'add') {
            if (dBrush > dOld + smoothness) continue;
            // Keep outermost grid boundary strictly positive so Surface Nets stays 100% watertight
            if (
              ix === 0 ||
              ix === dim - 1 ||
              iy === 0 ||
              iy === dim - 1 ||
              iz === 0 ||
              iz === dim - 1
            ) {
              continue;
            }
            const { d, h } = sminWithFactor(dOld, dBrush, smoothness);
            sdf[idx] = d;
            if (h > 0.001) {
              const cIdx = idx * 3;
              colors[cIdx] = colors[cIdx] * (1 - h) + cr * h;
              colors[cIdx + 1] = colors[cIdx + 1] * (1 - h) + cg * h;
              colors[cIdx + 2] = colors[cIdx + 2] * (1 - h) + cb * h;
            }
          } else if (tool === 'carve') {
            if (dBrush > smoothness) continue;
            sdf[idx] = smaxSubtract(dOld, dBrush, smoothness);
          } else if (tool === 'paint') {
            const blendBand = Math.max(smoothness, this.cellSizeX * 1.5);
            if (dBrush >= blendBand) continue;
            const t = clamp(1 - (dBrush + radius * 0.2) / (radius * 0.2 + blendBand), 0, 1);
            const w = t * t * 0.82;
            const cIdx = idx * 3;
            colors[cIdx] = colors[cIdx] * (1 - w) + cr * w;
            colors[cIdx + 1] = colors[cIdx + 1] * (1 - w) + cg * w;
            colors[cIdx + 2] = colors[cIdx + 2] * (1 - w) + cb * w;
          }
        }
      }
    }

    if (tool === 'paint') {
      this.markGridRegionColorDirty(x0, x1, y0, y1, z0, z1);
    } else {
      this.markGridRegionDirty(x0, x1, y0, y1, z0, z1);
    }
  }
}
