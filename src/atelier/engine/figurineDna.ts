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

export const CLAY_LUMP_SHAPES = [
  'ball',
  'teardrop',
  'coil',
  'ribbon',
  'pinch_ear',
] as const;
export type ClayLumpShape = (typeof CLAY_LUMP_SHAPES)[number];

export type GrooveStroke = [number, number, number, number];

/**
 * Compact quantized clay lump tuple (12 bounded integers, zero free-text):
 * [shapeIdx(0..4), pigmentIdx(0..4), x(-150..150), y(-150..150), z(-150..150),
 *  rx(-180..180), ry(-180..180), rz(-180..180), size(10..100), stretch(10..100),
 *  taper(0..100), pairId(0..16)]
 */
export type ClayLumpTuple = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface ClayLumpPart {
  shape: ClayLumpShape;
  pigment: PigmentId;
  /** Local position in figurine space (approx -1.5..1.5) */
  pos: [number, number, number];
  /** Local Euler XYZ rotation in radians (-PI..PI) */
  rot: [number, number, number];
  /** Size slider percentage (10..100) */
  size: number;
  /** Stretch slider percentage (10..100) */
  stretch: number;
  /** Taper slider percentage (0..100) */
  taper: number;
  /** Symmetric mirror pair ID (0 = unpaired, 1..16 = paired twins) */
  pairId: number;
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
  /** Optional Free Sculpt blank rice-dough core flag (omitted when false). */
  blankCore?: boolean;
  /** Optional bounded array of up to 16 quantized clay lump parts (omitted when empty). */
  parts?: ClayLumpTuple[];
}

export const MAX_DNA_BYTES = 400;
export const MAX_DNA_WITH_PARTS_BYTES = 1024;
export const MAX_GROOVES = 6;
export const MAX_CLAY_PARTS = 16;

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStrokeSchema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);

const posCoordSchema = z.number().int().min(-150).max(150);
const rotDegSchema = z.number().int().min(-180).max(180);
export const clayLumpTupleSchema = z.tuple([
  z.number().int().min(0).max(CLAY_LUMP_SHAPES.length - 1),
  z.number().int().min(0).max(PIGMENT_IDS.length - 1),
  posCoordSchema,
  posCoordSchema,
  posCoordSchema,
  rotDegSchema,
  rotDegSchema,
  rotDegSchema,
  z.number().int().min(10).max(100),
  z.number().int().min(10).max(100),
  z.number().int().min(0).max(100),
  z.number().int().min(0).max(MAX_CLAY_PARTS),
]);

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
    blankCore: z.boolean().optional(),
    parts: z.array(clayLumpTupleSchema).max(MAX_CLAY_PARTS).optional(),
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

/** Quantize a ClayLumpPart into a strict 12-integer ClayLumpTuple. */
export function quantizeClayPart(part: ClayLumpPart): ClayLumpTuple {
  const shapeIdx = Math.max(0, CLAY_LUMP_SHAPES.indexOf(part.shape));
  const pigmentIdx = Math.max(0, PIGMENT_IDS.indexOf(part.pigment));
  const qPos = (v: number) => clampInt(v * 100, -150, 150, 0);
  const qRot = (rad: number) => {
    const deg = ((rad * 180) / Math.PI) % 360;
    const wrapped = deg > 180 ? deg - 360 : deg < -180 ? deg + 360 : deg;
    return clampInt(wrapped, -180, 180, 0);
  };
  return [
    shapeIdx,
    pigmentIdx,
    qPos(part.pos[0]),
    qPos(part.pos[1]),
    qPos(part.pos[2]),
    qRot(part.rot[0]),
    qRot(part.rot[1]),
    qRot(part.rot[2]),
    clampInt(part.size, 10, 100, 58),
    clampInt(part.stretch, 10, 100, 55),
    clampInt(part.taper, 0, 100, 35),
    clampInt(part.pairId, 0, MAX_CLAY_PARTS, 0),
  ];
}

/** Dequantize a 12-integer ClayLumpTuple back into world-ready ClayLumpPart metrics. */
export function dequantizeClayPart(tuple: ClayLumpTuple): ClayLumpPart {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  return {
    shape: CLAY_LUMP_SHAPES[clampInt(tuple[0], 0, CLAY_LUMP_SHAPES.length - 1, 0)],
    pigment: PIGMENT_IDS[clampInt(tuple[1], 0, PIGMENT_IDS.length - 1, 1)],
    pos: [tuple[2] / 100, tuple[3] / 100, tuple[4] / 100],
    rot: [toRad(tuple[5]), toRad(tuple[6]), toRad(tuple[7])],
    size: clampInt(tuple[8], 10, 100, 58),
    stretch: clampInt(tuple[9], 10, 100, 55),
    taper: clampInt(tuple[10], 0, 100, 35),
    pairId: clampInt(tuple[11], 0, MAX_CLAY_PARTS, 0),
  };
}

/**
 * Compute an Euler XYZ rotation (radians) aligning local +Y to the given unit normal.
 * Pure math (no Three.js import) so figurineDna remains framework-free.
 */
export function normalToEulerXYZ(nx: number, ny: number, nz: number): [number, number, number] {
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-6) return [0, 0, 0];
  const x = nx / len;
  const y = ny / len;
  const z = nz / len;
  // Local +Y rotated by Rx(rx) then Rz(rz) (Euler XYZ with ry = 0):
  // R = Rz(rz) * Rx(rx) maps (0,1,0) -> (-sin(rz)*cos(rx), cos(rz)*cos(rx), sin(rx))
  // Wait: in Three.js Euler 'XYZ', matrix = Rx * Ry * Rz:
  // Rz(0,1,0) = (-sin(rz), cos(rz), 0)
  // Ry(...)   = (-sin(rz)*cos(ry), cos(rz), sin(rz)*sin(ry))
  // Rx(...)   = (-sin(rz)*cos(ry), cos(rz)*cos(rx) - sin(rz)*sin(ry)*sin(rx), cos(rz)*sin(rx) + sin(rz)*sin(ry)*cos(rx))
  // With ry = 0: (0,1,0) -> (-sin(rz), cos(rz)*cos(rx), cos(rz)*sin(rx))
  const rz = Math.asin(Math.max(-1, Math.min(1, -x)));
  const rx = Math.atan2(z, y);
  return [rx, 0, rz];
}

/**
 * Create a symmetric mirrored twin across the X=0 figurine centerline.
 * Reflects X position and reflects the part's local +Y normal across X=0 cleanly.
 */
export function createMirroredClayPart(tuple: ClayLumpTuple, pairId?: number): ClayLumpTuple {
  const part = dequantizeClayPart(tuple);
  const [rx, ry, rz] = part.rot;
  // Compute current local +Y vector under Three.js Euler XYZ (Rx * Ry * Rz * [0,1,0])
  const sx = Math.sin(rx), cx = Math.cos(rx);
  const sy = Math.sin(ry), cy = Math.cos(ry);
  const sz = Math.sin(rz), cz = Math.cos(rz);
  const nx = -sz * cy;
  const ny = cz * cx - sz * sy * sx;
  const nz = cz * sx + sz * sy * cx;
  const mirroredRot = normalToEulerXYZ(-nx, ny, nz);
  return quantizeClayPart({
    ...part,
    pos: [-part.pos[0], part.pos[1], part.pos[2]],
    rot: mirroredRot,
    pairId: pairId ?? part.pairId,
  });
}

function sanitizeClayParts(raw: unknown): ClayLumpTuple[] {
  if (!Array.isArray(raw)) return [];
  const clean: ClayLumpTuple[] = [];
  for (const item of raw) {
    if (clean.length >= MAX_CLAY_PARTS) break;
    if (!Array.isArray(item) || item.length !== 12) continue;
    if (!item.every((v) => typeof v === 'number' && Number.isFinite(v))) continue;
    clean.push([
      clampInt(item[0], 0, CLAY_LUMP_SHAPES.length - 1, 0),
      clampInt(item[1], 0, PIGMENT_IDS.length - 1, 1),
      clampInt(item[2], -150, 150, 0),
      clampInt(item[3], -150, 150, 0),
      clampInt(item[4], -150, 150, 0),
      clampInt(item[5], -180, 180, 0),
      clampInt(item[6], -180, 180, 0),
      clampInt(item[7], -180, 180, 0),
      clampInt(item[8], 10, 100, 58),
      clampInt(item[9], 10, 100, 55),
      clampInt(item[10], 0, 100, 35),
      clampInt(item[11], 0, MAX_CLAY_PARTS, 0),
    ]);
  }
  return clean;
}

/**
 * Safely parse any untrusted JSON/object into a valid v1 FigurineDNA.
 * Unknown versions, bad enums, or extra fields gracefully degrade without throwing.
 */
export function parseFigurineDna(raw: unknown): FigurineDNA {
  let obj: Record<string, unknown> | null = null;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_DNA_WITH_PARTS_BYTES * 2) return createDefaultDna();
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

  const cleanParts = sanitizeClayParts(obj.parts);
  const blankCore = obj.blankCore === true;

  const result: FigurineDNA = {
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

  if (blankCore) result.blankCore = true;
  if (cleanParts.length > 0) result.parts = cleanParts;
  return result;
}

/** Serialize DNA to compact canonical JSON (<= 400B standard, <= 1024B with clay parts). */
export function serializeFigurineDna(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const hasParts = Boolean(safe.parts && safe.parts.length > 0);
  const maxBytes = hasParts ? MAX_DNA_WITH_PARTS_BYTES : MAX_DNA_BYTES;
  const compact = JSON.stringify(safe);
  if (utf8ByteLength(compact) <= maxBytes) return compact;
  // Drop trailing grooves if an unexpected encoding exceeded cap.
  const trimmed: FigurineDNA = { ...safe, grooves: safe.grooves.slice(0, 3) };
  return JSON.stringify(trimmed);
}

/**
 * Strict validation gate for `/api/wall` and external payloads.
 * Rejects unknown keys, free-text injection, unsupported versions, bad grooves/parts, and oversized strings.
 */
export function validateStrictDnaPayload(
  raw: unknown,
): { ok: true; dna: FigurineDNA; json: string } | { ok: false; error: string } {
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_DNA_WITH_PARTS_BYTES) {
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

  const hasParts = Boolean(parsed.data.parts && parsed.data.parts.length > 0);
  const maxBytes = hasParts ? MAX_DNA_WITH_PARTS_BYTES : MAX_DNA_BYTES;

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
  if (parsed.data.blankCore) dna.blankCore = true;
  if (hasParts && parsed.data.parts) {
    dna.parts = parsed.data.parts.map((p): ClayLumpTuple => [
      p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11],
    ]);
  }

  const json = JSON.stringify(dna);
  if (utf8ByteLength(json) > maxBytes) {
    return { ok: false, error: 'dna_too_large' };
  }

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
