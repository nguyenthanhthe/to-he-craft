/**
 * Versioned compact FigurineDNA (v: 1) contract, Zod validation, safe parsing & deterministic PRNG.
 * Strictly enum-only + quantized [0..255] bamboo-comb strokes + uint32 seed; <= 400 UTF-8 bytes.
 * Zero free-text fields so live `/stage` walls are inherently safe from auditorium vandalism.
 */
import { z } from 'zod';
import { PIGMENT_IDS, type PigmentId } from './pigmentRecipes';

export const FOLK_BASE_IDS = [
  'carp',
  'lotus',
  'dragon',
  'cat',
  'dragonfly',
  'rabbit',
  'phoenix',
  'buffalo',
  'teu',
  'monkey',
] as const;
export type FolkBaseId = (typeof FOLK_BASE_IDS)[number];

export const FACE_IDS = ['smile', 'wink', 'proud', 'awe'] as const;
export type FaceId = (typeof FACE_IDS)[number];

export const ACCESSORY_IDS = [
  'none',
  'nonla',
  'sensu',
  'beret',
  'hanbok',
  'lantern',
  'ushanka',
] as const;
export type AccessoryId = (typeof ACCESSORY_IDS)[number];

export const ATELIER_LANG_IDS = ['en', 'kr', 'jp', 'fr', 'cn', 'ru'] as const;
export type AtelierLangId = (typeof ATELIER_LANG_IDS)[number];

export const POLITENESS_TIERS = ['blunt', 'friendly', 'respectful'] as const;
export type PolitenessTier = (typeof POLITENESS_TIERS)[number];

export type GrooveStroke = [number, number, number, number];

/**
 * Quantized 3D clay brush deformation in normalized mascot body coordinates:
 * `[qx, qy, qz, qRadius, qStrength]`
 *  - `qx, qy, qz`: integers in `[-100..100]` relative to body ellipsoid center/radii
 *  - `qRadius`: integer in `[5..100]` (brush influence radius)
 *  - `qStrength`: integer in `[-100..100]` (negative = indent/pinch, positive = pull/inflate)
 */
export type SculptDeformation = [number, number, number, number, number];

/**
 * Quantized 360-degree surface carving stroke on the figurine body ellipsoid:
 * `[az0, el0, az1, el1]`
 *  - `az0, az1`: integer azimuth in `[-180..180]` degrees (`0` = front +Z, `±180` = back -Z)
 *  - `el0, el1`: integer elevation in `[-80..80]` degrees (`0` = equator)
 */
export type GrooveStroke3D = [number, number, number, number];

/**
 * Client-only extended v2 sculpt payload stored locally alongside v1 `FigurineDNA`.
 * Never sent to `/api/wall`; bounded strictly to `<= MAX_LOCAL_SCULPT_BYTES` (4 KB).
 */
export interface LocalSculptData {
  v: 2;
  deformations: SculptDeformation[];
  grooves3d: GrooveStroke3D[];
}

export interface FigurineDNA {
  v: 1;
  baseId: FolkBaseId;
  p1: PigmentId;
  p2: PigmentId;
  mix: number;
  squash: number;
  faceId: FaceId;
  accId: AccessoryId;
  grooves: GrooveStroke[];
  lang: AtelierLangId;
  tier: PolitenessTier;
  seed: number;
}

export const MAX_DNA_BYTES = 400;
export const MAX_GROOVES = 6;
export const MAX_LOCAL_SCULPT_BYTES = 4096;
export const MAX_SCULPT_DEFORMATIONS = 48;
export const MAX_GROOVES_3D = 24;

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStrokeSchema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);

const sculptCoordSchema = z.number().int().min(-100).max(100);
const sculptRadiusSchema = z.number().int().min(5).max(100);
const sculptDeformationSchema = z.tuple([
  sculptCoordSchema,
  sculptCoordSchema,
  sculptCoordSchema,
  sculptRadiusSchema,
  sculptCoordSchema,
]);

const azimuthDegSchema = z.number().int().min(-180).max(180);
const elevationDegSchema = z.number().int().min(-80).max(80);
const grooveStroke3DSchema = z.tuple([
  azimuthDegSchema,
  elevationDegSchema,
  azimuthDegSchema,
  elevationDegSchema,
]);

export const LocalSculptDataSchema = z
  .object({
    v: z.literal(2),
    deformations: z.array(sculptDeformationSchema).max(MAX_SCULPT_DEFORMATIONS),
    grooves3d: z.array(grooveStroke3DSchema).max(MAX_GROOVES_3D),
  })
  .strict();

export const FigurineDnaSchema = z
  .object({
    v: z.literal(1),
    baseId: z.enum(FOLK_BASE_IDS),
    p1: z.enum(PIGMENT_IDS),
    p2: z.enum(PIGMENT_IDS),
    mix: z.number().int().min(0).max(100),
    squash: z.number().int().min(-30).max(30),
    faceId: z.enum(FACE_IDS),
    accId: z.enum(ACCESSORY_IDS),
    grooves: z.array(grooveStrokeSchema).max(MAX_GROOVES),
    lang: z.enum(ATELIER_LANG_IDS),
    tier: z.enum(POLITENESS_TIERS),
    seed: z.number().int().min(0).max(4294967295),
  })
  .strict();

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function createDefaultDna(overrides?: Partial<FigurineDNA>): FigurineDNA {
  const base: FigurineDNA = {
    v: 1,
    baseId: 'carp',
    p1: 'gac',
    p2: 'hoe',
    mix: 0,
    squash: 0,
    faceId: 'smile',
    accId: 'none',
    grooves: [],
    lang: 'en',
    tier: 'friendly',
    seed: 20260831,
  };
  if (!overrides) return base;
  return parseFigurineDna({ ...base, ...overrides });
}

/** Quantize normalized [0..1] figurine-box coordinates into compact [0..255] integers. */
export function normalizeGrooveStroke(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): GrooveStroke {
  const q = (v: number): number => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
    return Math.round(clamped * 255);
  };
  return [q(x0), q(y0), q(x1), q(y1)];
}

/**
 * Safely parse any untrusted JSON/object into a valid v1 FigurineDNA.
 * Unknown versions, bad enums, or extra fields gracefully degrade without throwing.
 */
export function parseFigurineDna(raw: unknown): FigurineDNA {
  let obj: Record<string, unknown> | null = null;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_DNA_BYTES * 2) return createDefaultDna();
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      return createDefaultDna();
    }
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  }

  if (!obj) return createDefaultDna();

  // Unknown future versions fall back cleanly to valid defaults.
  if (obj.v !== undefined && obj.v !== 1) {
    return createDefaultDna();
  }

  const rawGrooves = Array.isArray(obj.grooves) ? obj.grooves : [];
  const cleanGrooves: GrooveStroke[] = [];
  for (const stroke of rawGrooves) {
    if (cleanGrooves.length >= MAX_GROOVES) break;
    if (Array.isArray(stroke) && stroke.length === 4) {
      const nums = stroke.map((v) =>
        typeof v === 'number' && Number.isFinite(v)
          ? Math.max(0, Math.min(255, Math.round(v)))
          : null,
      );
      if (nums.every((n) => n !== null)) {
        cleanGrooves.push(nums as GrooveStroke);
      }
    }
  }

  return {
    v: 1,
    baseId: pickEnum(obj.baseId, FOLK_BASE_IDS, 'carp'),
    p1: pickEnum(obj.p1, PIGMENT_IDS, 'gac'),
    p2: pickEnum(obj.p2, PIGMENT_IDS, 'hoe'),
    mix: clampInt(obj.mix, 0, 100, 0),
    squash: clampInt(obj.squash, -30, 30, 0),
    faceId: pickEnum(obj.faceId, FACE_IDS, 'smile'),
    accId: pickEnum(obj.accId, ACCESSORY_IDS, 'none'),
    grooves: cleanGrooves,
    lang: pickEnum(obj.lang, ATELIER_LANG_IDS, 'en'),
    tier: pickEnum(obj.tier, POLITENESS_TIERS, 'friendly'),
    seed: clampInt(obj.seed, 0, 4294967295, 20260831),
  };
}

/** Serialize DNA to compact canonical JSON guaranteed <= 400 UTF-8 bytes. */
export function serializeFigurineDna(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const compact = JSON.stringify(safe);
  if (utf8ByteLength(compact) <= MAX_DNA_BYTES) return compact;
  // Drop trailing grooves if an unexpected encoding exceeded cap.
  const trimmed: FigurineDNA = { ...safe, grooves: safe.grooves.slice(0, 3) };
  return JSON.stringify(trimmed);
}

/**
 * Strict validation gate for `/api/wall` and external payloads.
 * Rejects unknown keys, free-text injection, unsupported versions, bad grooves, and >400B strings.
 */
export function validateStrictDnaPayload(
  raw: unknown,
): { ok: true; dna: FigurineDNA; json: string } | { ok: false; error: string } {
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_DNA_BYTES) {
      return { ok: false, error: 'dna_too_large' };
    }
    try {
      candidate = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'dna_invalid_json' };
    }
  }

  const parsed = FigurineDnaSchema.safeParse(candidate);
  if (!parsed.success) {
    return { ok: false, error: 'dna_schema_invalid' };
  }

  const json = JSON.stringify(parsed.data);
  if (utf8ByteLength(json) > MAX_DNA_BYTES) {
    return { ok: false, error: 'dna_too_large' };
  }

  const dna: FigurineDNA = {
    v: 1,
    baseId: parsed.data.baseId,
    p1: parsed.data.p1,
    p2: parsed.data.p2,
    mix: parsed.data.mix,
    squash: parsed.data.squash,
    faceId: parsed.data.faceId,
    accId: parsed.data.accId,
    grooves: parsed.data.grooves.map((g): GrooveStroke => [g[0], g[1], g[2], g[3]]),
    lang: parsed.data.lang,
    tier: parsed.data.tier,
    seed: parsed.data.seed,
  };

  return { ok: true, dna, json };
}

/** Deterministic uint32 Mulberry32 PRNG for consistent organic clay speckle across Canvas, PNG & Stage. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapAzimuthDeg(deg: number): number {
  let a = Math.round(deg) % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

export function createEmptyLocalSculpt(): LocalSculptData {
  return { v: 2, deformations: [], grooves3d: [] };
}

export function hasCustomSculpt(sculpt?: LocalSculptData | null): boolean {
  if (!sculpt) return false;
  return sculpt.deformations.length > 0 || sculpt.grooves3d.length > 0;
}

/**
 * Safely parse and bound any untrusted `LocalSculptData` object/JSON.
 * Enforces integer quantization, operation caps, and `<= MAX_LOCAL_SCULPT_BYTES` (4 KB).
 * Returns `undefined` if empty, absent, or invalid so legacy v1 collection items remain clean.
 */
export function parseLocalSculptData(raw: unknown): LocalSculptData | undefined {
  if (raw === null || raw === undefined) return undefined;
  let obj: Record<string, unknown> | null = null;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_LOCAL_SCULPT_BYTES * 4) return undefined;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      return undefined;
    }
  } else if (typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  }

  if (!obj) return undefined;
  if (obj.v !== undefined && obj.v !== 2) return undefined;

  const rawDefs = Array.isArray(obj.deformations) ? obj.deformations : [];
  const deformations: SculptDeformation[] = [];
  for (const op of rawDefs) {
    if (deformations.length >= MAX_SCULPT_DEFORMATIONS) break;
    if (Array.isArray(op) && op.length === 5 && op.every((n) => typeof n === 'number' && Number.isFinite(n))) {
      deformations.push([
        clampInt(op[0], -100, 100, 0),
        clampInt(op[1], -100, 100, 0),
        clampInt(op[2], -100, 100, 0),
        clampInt(op[3], 5, 100, 30),
        clampInt(op[4], -100, 100, 0),
      ]);
    }
  }

  const rawGrooves = Array.isArray(obj.grooves3d) ? obj.grooves3d : [];
  const grooves3d: GrooveStroke3D[] = [];
  for (const stroke of rawGrooves) {
    if (grooves3d.length >= MAX_GROOVES_3D) break;
    if (
      Array.isArray(stroke) &&
      stroke.length === 4 &&
      stroke.every((n) => typeof n === 'number' && Number.isFinite(n))
    ) {
      grooves3d.push([
        wrapAzimuthDeg(stroke[0]),
        clampInt(stroke[1], -80, 80, 0),
        wrapAzimuthDeg(stroke[2]),
        clampInt(stroke[3], -80, 80, 0),
      ]);
    }
  }

  if (deformations.length === 0 && grooves3d.length === 0) return undefined;

  const result: LocalSculptData = { v: 2, deformations, grooves3d };
  // Enforce strict <= 4 KB UTF-8 cap by trimming trailing operations if ever needed.
  while (utf8ByteLength(JSON.stringify(result)) > MAX_LOCAL_SCULPT_BYTES) {
    if (result.deformations.length > 0) {
      result.deformations.pop();
    } else if (result.grooves3d.length > 0) {
      result.grooves3d.pop();
    } else {
      return undefined;
    }
  }
  return result.deformations.length === 0 && result.grooves3d.length === 0 ? undefined : result;
}

/** Deterministic compact cache key for 3D model rebuilds, PostcardModal, and PhotoBoothModal. */
export function getLocalSculptKey(sculpt?: LocalSculptData | null): string {
  if (!sculpt || (!sculpt.deformations.length && !sculpt.grooves3d.length)) return '';
  const dKey = sculpt.deformations.map((d) => d.join(',')).join(';');
  const gKey = sculpt.grooves3d.map((g) => g.join(',')).join(';');
  return `s2:${dKey}|${gKey}`;
}

/**
 * Convert normalized `[0..1]` carving coordinates plus the turntable's current `yawRad`
 * into a quantized 360-degree surface carving stroke `[az0, el0, az1, el1]`.
 */
export function normalizeGrooveStroke3D(
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  yawRad = 0,
): GrooveStroke3D {
  const yawDeg = Number.isFinite(yawRad) ? (yawRad * 180) / Math.PI : 0;
  const projectPoint = (u: number, v: number): [number, number] => {
    const cu = Math.max(0, Math.min(1, Number.isFinite(u) ? u : 0.5));
    const cv = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.5));
    const nx = (cu - 0.5) * 1.44;
    const ny = (0.5 - cv) * 1.44;
    const r2 = nx * nx + ny * ny;
    const scale = r2 > 0.88 ? Math.sqrt(0.88 / r2) : 1;
    const ex = nx * scale;
    const ey = ny * scale;
    const ez = Math.sqrt(Math.max(0.08, 1 - ex * ex - ey * ey));
    const localAzDeg = (Math.atan2(ex, ez) * 180) / Math.PI;
    const elDeg = (Math.asin(Math.max(-0.98, Math.min(0.98, ey))) * 180) / Math.PI;
    return [wrapAzimuthDeg(localAzDeg - yawDeg), clampInt(elDeg, -80, 80, 0)];
  };

  const [az0, el0] = projectPoint(u0, v0);
  const [az1, el1] = projectPoint(u1, v1);
  return [az0, el0, az1, el1];
}

/**
 * Project a front-facing 360-degree groove stroke (`|az| <= 80°`) into a v1 2D `GrooveStroke`.
 * Returns `null` for back-facing carvings that cannot be represented on the v1 front hemisphere.
 */
export function projectGroove3DToV1(stroke: GrooveStroke3D): GrooveStroke | null {
  const [az0, el0, az1, el1] = stroke;
  if (Math.abs(az0) > 80 || Math.abs(az1) > 80) return null;

  const toUv = (azDeg: number, elDeg: number): [number, number] => {
    const azRad = (azDeg * Math.PI) / 180;
    const elRad = (elDeg * Math.PI) / 180;
    const ex = Math.cos(elRad) * Math.sin(azRad);
    const ey = Math.sin(elRad);
    return [ex / 1.44 + 0.5, 0.5 - ey / 1.44];
  };

  const [u0, v0] = toUv(az0, el0);
  const [u1, v1] = toUv(az1, el1);
  return normalizeGrooveStroke(u0, v0, u1, v1);
}

/**
 * Project a base `FigurineDNA` + optional `LocalSculptData` down to a strictly valid
 * 400-byte v1 `FigurineDNA` for `/api/wall` submission.
 * Preserves base mascot, pigments, face, accessory, squash, and projects up to 6 front-facing
 * 360-degree carvings into the v1 `grooves` cap while stripping all non-v1 fields.
 */
export function projectLocalSculptToV1Dna(
  dna: FigurineDNA,
  sculpt?: LocalSculptData | null,
): FigurineDNA {
  const safeDna = parseFigurineDna(dna);
  const safeSculpt = parseLocalSculptData(sculpt);
  if (!safeSculpt || safeSculpt.grooves3d.length === 0) {
    return safeDna;
  }

  const projected: GrooveStroke[] = [];
  for (const stroke3d of safeSculpt.grooves3d) {
    const v1Stroke = projectGroove3DToV1(stroke3d);
    if (v1Stroke) projected.push(v1Stroke);
  }

  const nextGrooves =
    projected.length > 0 ? projected.slice(-MAX_GROOVES) : safeDna.grooves.slice(-MAX_GROOVES);
  const candidate = parseFigurineDna({ ...safeDna, grooves: nextGrooves });
  if (utf8ByteLength(JSON.stringify(candidate)) <= MAX_DNA_BYTES) {
    return candidate;
  }
  return parseFigurineDna({ ...candidate, grooves: candidate.grooves.slice(0, 3) });
}
