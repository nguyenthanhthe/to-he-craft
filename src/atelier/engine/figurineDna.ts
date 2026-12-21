/**
 * Versioned compact FigurineDNA (v: 1 | 2) contract, Zod validation, safe parsing & deterministic PRNG.
 * Strictly enum-only + quantized [0..255] bamboo-comb strokes + optional v2 quantized clay brush strokes + uint32 seed.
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

export const SCULPT_BRUSH_TOOLS = ['pull', 'push', 'pinch', 'smooth'] as const;
export type SculptBrushTool = (typeof SCULPT_BRUSH_TOOLS)[number];

export type GrooveStroke = [number, number, number, number];

/**
 * Compact quantized 3D clay brush stroke (9 integers, zero free text):
 * [flags, x, y, z, nx, ny, nz, radius, strength]
 *  - flags: 0..7 (toolIndex 0..3 | (mirror ? 4 : 0))
 *  - x,y,z: 0..255 mapped to [-1.2, 1.2] figurine-local space
 *  - nx,ny,nz: 0..255 mapped to [-1, 1] unit surface normal / direction
 *  - radius: 0..255 mapped to [0.12, 0.58] figurine units
 *  - strength: 0..255 mapped to [0.05, 1.0] normalized strength
 */
export type SculptBrushStroke = [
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

export interface DecodedSculptStroke {
  tool: SculptBrushTool;
  mirror: boolean;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  radius: number;
  strength: number;
}

export interface FigurineDNA {
  v: 1 | 2;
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
  /** v2 optional flag: start from subdivided blank clay mound instead of preset mascot mesh. */
  mound?: boolean;
  /** v2 optional array of up to 24 quantized 3D vertex-sculpting brush strokes. */
  strokes?: SculptBrushStroke[];
}

export const MAX_DNA_BYTES = 400;
export const MAX_DNA_V2_BYTES = 1400;
export const MAX_GROOVES = 6;
export const MAX_SCULPT_STROKES = 24;

export const SCULPT_COORD_RANGE = 1.2;
export const SCULPT_MIN_RADIUS = 0.12;
export const SCULPT_MAX_RADIUS = 0.58;
export const SCULPT_MIN_STRENGTH = 0.05;
export const SCULPT_MAX_STRENGTH = 1.0;

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStrokeSchema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);

const brushFlagsSchema = z.number().int().min(0).max(7);
const sculptStrokeSchema = z.tuple([
  brushFlagsSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);

const baseDnaFields = {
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
};

export const FigurineDnaV1Schema = z
  .object({
    v: z.literal(1),
    ...baseDnaFields,
  })
  .strict();

export const FigurineDnaV2Schema = z
  .object({
    v: z.literal(2),
    ...baseDnaFields,
    mound: z.boolean().optional(),
    strokes: z.array(sculptStrokeSchema).max(MAX_SCULPT_STROKES).optional(),
  })
  .strict();

export const FigurineDnaSchema = z.discriminatedUnion('v', [
  FigurineDnaV1Schema,
  FigurineDnaV2Schema,
]);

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
  const needsV2 =
    overrides.v === 2 ||
    Boolean(overrides.mound) ||
    (Array.isArray(overrides.strokes) && overrides.strokes.length > 0);
  return parseFigurineDna({ ...base, ...overrides, v: needsV2 ? 2 : 1 });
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

/** Quantize a 3D clay brush stroke into 9 compact integers with zero free-text fields. */
export function encodeSculptStroke(input: DecodedSculptStroke): SculptBrushStroke {
  const toolIdx = Math.max(0, SCULPT_BRUSH_TOOLS.indexOf(input.tool));
  const flags = (toolIdx & 3) | (input.mirror ? 4 : 0);
  const qCoord = (v: number): number => {
    const n = Number.isFinite(v) ? v : 0;
    const t = Math.max(0, Math.min(1, (n + SCULPT_COORD_RANGE) / (2 * SCULPT_COORD_RANGE)));
    return Math.round(t * 255);
  };
  const len = Math.hypot(input.nx, input.ny, input.nz) || 1;
  const qNorm = (v: number): number => {
    const n = Number.isFinite(v) ? v / len : 0;
    const t = Math.max(0, Math.min(1, (n + 1) * 0.5));
    return Math.round(t * 255);
  };
  const rClamped = Math.max(
    SCULPT_MIN_RADIUS,
    Math.min(SCULPT_MAX_RADIUS, Number.isFinite(input.radius) ? input.radius : 0.3),
  );
  const qRadius = Math.round(
    ((rClamped - SCULPT_MIN_RADIUS) / (SCULPT_MAX_RADIUS - SCULPT_MIN_RADIUS)) * 255,
  );
  const sClamped = Math.max(
    SCULPT_MIN_STRENGTH,
    Math.min(SCULPT_MAX_STRENGTH, Number.isFinite(input.strength) ? input.strength : 0.65),
  );
  const qStrength = Math.round(
    ((sClamped - SCULPT_MIN_STRENGTH) / (SCULPT_MAX_STRENGTH - SCULPT_MIN_STRENGTH)) * 255,
  );

  return [
    flags,
    qCoord(input.x),
    qCoord(input.y),
    qCoord(input.z),
    qNorm(input.nx),
    qNorm(input.ny),
    qNorm(input.nz),
    qRadius,
    qStrength,
  ];
}

/** Decode a quantized 9-int SculptBrushStroke back into figurine-local 3D brush parameters. */
export function decodeSculptStroke(stroke: SculptBrushStroke): DecodedSculptStroke {
  const flags = clampInt(stroke[0], 0, 7, 0);
  const tool = SCULPT_BRUSH_TOOLS[flags & 3] ?? 'pull';
  const mirror = Boolean(flags & 4);
  const dqCoord = (q: number) => (clampInt(q, 0, 255, 128) / 255) * 2 * SCULPT_COORD_RANGE - SCULPT_COORD_RANGE;
  const rawNx = (clampInt(stroke[4], 0, 255, 128) / 255) * 2 - 1;
  const rawNy = (clampInt(stroke[5], 0, 255, 128) / 255) * 2 - 1;
  const rawNz = (clampInt(stroke[6], 0, 255, 255) / 255) * 2 - 1;
  const nLen = Math.hypot(rawNx, rawNy, rawNz) || 1;
  const radius =
    SCULPT_MIN_RADIUS + (clampInt(stroke[7], 0, 255, 100) / 255) * (SCULPT_MAX_RADIUS - SCULPT_MIN_RADIUS);
  const strength =
    SCULPT_MIN_STRENGTH +
    (clampInt(stroke[8], 0, 255, 160) / 255) * (SCULPT_MAX_STRENGTH - SCULPT_MIN_STRENGTH);

  return {
    tool,
    mirror,
    x: dqCoord(stroke[1]),
    y: dqCoord(stroke[2]),
    z: dqCoord(stroke[3]),
    nx: rawNx / nLen,
    ny: rawNy / nLen,
    nz: rawNz / nLen,
    radius,
    strength,
  };
}

/** Downgrade any FigurineDNA to a clean legacy v1 payload for v1-only viewers or `/api/wall`. */
export function downgradeDnaToV1(dna: FigurineDNA): FigurineDNA {
  const safe = parseFigurineDna(dna);
  return {
    v: 1,
    baseId: safe.baseId,
    p1: safe.p1,
    p2: safe.p2,
    mix: safe.mix,
    squash: safe.squash,
    faceId: safe.faceId,
    accId: safe.accId,
    grooves: safe.grooves.map((g): GrooveStroke => [g[0], g[1], g[2], g[3]]),
    lang: safe.lang,
    tier: safe.tier,
    seed: safe.seed,
  };
}

function sanitizeSculptStrokes(raw: unknown): SculptBrushStroke[] {
  if (!Array.isArray(raw)) return [];
  const clean: SculptBrushStroke[] = [];
  for (const stroke of raw) {
    if (clean.length >= MAX_SCULPT_STROKES) break;
    if (Array.isArray(stroke) && stroke.length === 9) {
      const nums = stroke.map((v, idx) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) return null;
        const max = idx === 0 ? 7 : 255;
        return Math.max(0, Math.min(max, Math.round(v)));
      });
      if (nums.every((n) => n !== null)) {
        clean.push(nums as SculptBrushStroke);
      }
    }
  }
  return clean;
}

/**
 * Safely parse any untrusted JSON/object into a valid v1 or v2 FigurineDNA.
 * Unknown versions, bad enums, or extra fields gracefully degrade without throwing.
 */
export function parseFigurineDna(raw: unknown): FigurineDNA {
  let obj: Record<string, unknown> | null = null;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_DNA_V2_BYTES * 2) return createDefaultDna();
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
  if (obj.v !== undefined && obj.v !== 1 && obj.v !== 2) {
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

  const base: FigurineDNA = {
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

  if (obj.v === 2) {
    const mound = obj.mound === true;
    const strokes = sanitizeSculptStrokes(obj.strokes);
    return {
      ...base,
      v: 2,
      ...(mound ? { mound: true } : {}),
      ...(strokes.length > 0 ? { strokes } : {}),
    };
  }

  return base;
}

/** Serialize DNA to compact canonical JSON guaranteed <= 400B (v1) or <= 1400B (v2). */
export function serializeFigurineDna(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const cap = safe.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  const compact = JSON.stringify(safe);
  if (utf8ByteLength(compact) <= cap) return compact;
  if (safe.v === 2 && safe.strokes && safe.strokes.length > 0) {
    const trimmedStrokes = safe.strokes.slice(0, Math.max(0, safe.strokes.length - 4));
    const trimmed: FigurineDNA = {
      ...safe,
      strokes: trimmedStrokes.length > 0 ? trimmedStrokes : undefined,
    };
    return JSON.stringify(trimmed);
  }
  // Drop trailing grooves if an unexpected encoding exceeded cap.
  const trimmed: FigurineDNA = { ...safe, grooves: safe.grooves.slice(0, 3) };
  return JSON.stringify(trimmed);
}

/**
 * Strict validation gate for `/api/wall` and external payloads.
 * Rejects unknown keys, free-text injection, unsupported versions, bad grooves/strokes, and oversized strings.
 */
export function validateStrictDnaPayload(
  raw: unknown,
): { ok: true; dna: FigurineDNA; json: string } | { ok: false; error: string } {
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    if (utf8ByteLength(raw) > MAX_DNA_V2_BYTES) {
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

  const maxBytes = parsed.data.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  if (typeof raw === 'string' && utf8ByteLength(raw) > maxBytes) {
    return { ok: false, error: 'dna_too_large' };
  }

  const json = JSON.stringify(parsed.data);
  if (utf8ByteLength(json) > maxBytes) {
    return { ok: false, error: 'dna_too_large' };
  }

  const base: FigurineDNA = {
    v: parsed.data.v,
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

  if (parsed.data.v === 2) {
    if (parsed.data.mound) base.mound = true;
    if (parsed.data.strokes && parsed.data.strokes.length > 0) {
      base.strokes = parsed.data.strokes.map(
        (s): SculptBrushStroke => [s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8]],
      );
    }
  }

  return { ok: true, dna: base, json };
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
