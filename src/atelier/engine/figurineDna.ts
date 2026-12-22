/**
 * Versioned compact FigurineDNA (v: 1) contract, Zod validation, safe parsing & deterministic PRNG.
 * Strictly enum-only + quantized [0..255] bamboo-comb strokes + uint32 seed; <= 400 UTF-8 bytes.
 * Zero free-text fields so live `/stage` walls are inherently safe from auditorium vandalism.
 */
import { z } from 'zod';
import { PIGMENT_IDS, type PigmentId } from './pigmentRecipes';
import {
  MAX_SCULPT_OPS,
  sanitizeClaySculptOps,
  type ClaySculptOp,
} from '@/game/engine/tohe3d/clayBrushEngine';

export { MAX_SCULPT_OPS, type ClaySculptOp };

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

export const ATELIER_LANG_IDS = [
  'vi',
  'en',
  'ja',
  'ko',
  'zh',
  'fr',
  'es',
  'de',
  'th',
  'id',
  'pt',
  'ar',
  'kr',
  'jp',
  'cn',
  'ru',
] as const;
export type AtelierLangId = (typeof ATELIER_LANG_IDS)[number];

export const POLITENESS_TIERS = ['blunt', 'friendly', 'respectful'] as const;
export type PolitenessTier = (typeof POLITENESS_TIERS)[number];

export type GrooveStroke =
  | [number, number, number, number]
  | [number, number, number, number, number, number];

export const MAX_GROOVE_PITCH = 0.5;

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
  /** Optional quantized 3D clay brush sculpting ops (DNA v2). */
  ops?: ClaySculptOp[];
  lang: AtelierLangId;
  tier: PolitenessTier;
  seed: number;
}

export const MAX_DNA_BYTES = 400;
export const MAX_DNA_V2_BYTES = 2048;
export const MAX_GROOVES = 6;
export const MAX_GROOVES_V2 = 24;

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStroke4Schema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);
const grooveStroke6Schema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);
const grooveStrokeSchema = z.union([grooveStroke4Schema, grooveStroke6Schema]);

const sculptOpSchema = z.tuple([
  z.number().int().min(0).max(3),
  z.number().int().min(0).max(255),
  z.number().int().min(0).max(255),
  z.number().int().min(0).max(255),
  z.number().int().min(1).max(255),
  z.number().int().min(1).max(255),
  z.number().int().min(0).max(1),
]);

const FigurineDnaV1Schema = z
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

const FigurineDnaV2Schema = z
  .object({
    v: z.literal(2),
    baseId: z.enum(FOLK_BASE_IDS),
    p1: z.enum(PIGMENT_IDS),
    p2: z.enum(PIGMENT_IDS),
    mix: z.number().int().min(0).max(100),
    squash: z.number().int().min(-30).max(30),
    faceId: z.enum(FACE_IDS),
    accId: z.enum(ACCESSORY_IDS),
    grooves: z.array(grooveStrokeSchema).max(MAX_GROOVES_V2),
    ops: z.array(sculptOpSchema).max(MAX_SCULPT_OPS).optional(),
    lang: z.enum(ATELIER_LANG_IDS),
    tier: z.enum(POLITENESS_TIERS),
    seed: z.number().int().min(0).max(4294967295),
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
  return parseFigurineDna({ ...base, ...overrides });
}

/** Quantize turntable yaw (radians, wrapped to [0, 2π)) into [0..255]. */
export function encodeGrooveYaw(yaw: number): number {
  const finite = Number.isFinite(yaw) ? yaw : 0;
  const twoPi = Math.PI * 2;
  const wrapped = ((finite % twoPi) + twoPi) % twoPi;
  return Math.round((wrapped / twoPi) * 256) % 256;
}

/** Decode quantized [0..255] yaw back to radians in [0, 2π). */
export function decodeGrooveYaw(yawQ: number): number {
  const q = Math.max(0, Math.min(255, Math.round(Number.isFinite(yawQ) ? yawQ : 0)));
  return (q / 256) * Math.PI * 2;
}

/** Quantize turntable pitch (radians, clamped to [-MAX_GROOVE_PITCH, MAX_GROOVE_PITCH]) into [0..255] with 0 -> 128. */
export function encodeGroovePitch(pitch: number): number {
  const finite = Number.isFinite(pitch) ? pitch : 0;
  const clamped = Math.max(-MAX_GROOVE_PITCH, Math.min(MAX_GROOVE_PITCH, finite));
  return Math.max(0, Math.min(255, Math.round(128 + (clamped / MAX_GROOVE_PITCH) * 127)));
}

/** Decode quantized [0..255] pitch back to radians in [-MAX_GROOVE_PITCH, MAX_GROOVE_PITCH]. */
export function decodeGroovePitch(pitchQ: number): number {
  const q = Math.max(0, Math.min(255, Math.round(Number.isFinite(pitchQ) ? pitchQ : 128)));
  return Math.max(
    -MAX_GROOVE_PITCH,
    Math.min(MAX_GROOVE_PITCH, ((q - 128) / 127) * MAX_GROOVE_PITCH),
  );
}

/** Quantize normalized [0..1] stroke coordinates (and optional turntable yaw/pitch) into compact [0..255] integers. */
export function normalizeGrooveStroke(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  yaw?: number,
  pitch?: number,
): GrooveStroke {
  const q = (v: number): number => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
    return Math.round(clamped * 255);
  };
  if (yaw !== undefined || pitch !== undefined) {
    return [
      q(x0),
      q(y0),
      q(x1),
      q(y1),
      encodeGrooveYaw(yaw ?? 0),
      encodeGroovePitch(pitch ?? 0),
    ];
  }
  return [q(x0), q(y0), q(x1), q(y1)];
}

/**
 * Safely parse any untrusted JSON/object into a valid v1 FigurineDNA.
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

  const isV2 = obj.v === 2 || (Array.isArray(obj.ops) && obj.ops.length > 0);
  const grooveCap = isV2 ? MAX_GROOVES_V2 : MAX_GROOVES;

  const rawGrooves = Array.isArray(obj.grooves) ? obj.grooves : [];
  const cleanGrooves: GrooveStroke[] = [];
  for (const stroke of rawGrooves) {
    if (cleanGrooves.length >= grooveCap) break;
    if (Array.isArray(stroke) && (stroke.length === 4 || stroke.length === 6)) {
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

  const cleanOps = isV2 ? sanitizeClaySculptOps(obj.ops, MAX_SCULPT_OPS) : [];

  const result: FigurineDNA = {
    v: isV2 ? 2 : 1,
    baseId: pickEnum(obj.baseId, FOLK_BASE_IDS, 'carp'),
    p1: pickEnum(obj.p1, PIGMENT_IDS, 'gac'),
    p2: pickEnum(obj.p2, PIGMENT_IDS, 'hoe'),
    mix: clampInt(obj.mix, 0, 100, 0),
    squash: clampInt(obj.squash, -30, 30, 0),
    faceId: pickEnum(obj.faceId, FACE_IDS, 'smile'),
    accId: pickEnum(obj.accId, ACCESSORY_IDS, 'none'),
    grooves: cleanGrooves,
    ...(isV2 && cleanOps.length > 0 ? { ops: cleanOps } : {}),
    lang: pickEnum(obj.lang, ATELIER_LANG_IDS, 'en'),
    tier: pickEnum(obj.tier, POLITENESS_TIERS, 'friendly'),
    seed: clampInt(obj.seed, 0, 4294967295, 20260831),
  };

  return result;
}

/** Serialize DNA to compact canonical JSON guaranteed <= MAX_DNA_BYTES (v1) or <= MAX_DNA_V2_BYTES (v2). */
export function serializeFigurineDna(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const byteCap = safe.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  const compact = JSON.stringify(safe);
  if (utf8ByteLength(compact) <= byteCap) return compact;
  if (safe.v === 2) {
    let ops = safe.ops ? [...safe.ops] : [];
    let grooves = [...safe.grooves];
    while (ops.length > 0 || grooves.length > 3) {
      if (ops.length > 0) ops = ops.slice(0, Math.max(0, ops.length - 4));
      else grooves = grooves.slice(0, Math.max(3, grooves.length - 2));
      const candidate: FigurineDNA = {
        ...safe,
        grooves,
        ...(ops.length > 0 ? { ops } : {}),
      };
      if (ops.length === 0) delete candidate.ops;
      const out = JSON.stringify(candidate);
      if (utf8ByteLength(out) <= byteCap) return out;
    }
  }
  // Drop trailing grooves if an unexpected encoding exceeded cap.
  const trimmed: FigurineDNA = { ...safe, grooves: safe.grooves.slice(0, 3) };
  delete trimmed.ops;
  return JSON.stringify(trimmed);
}

/**
 * Strict validation gate for `/api/wall` and external payloads.
 * Rejects unknown keys, free-text injection, unsupported versions, bad grooves/ops, and oversized strings.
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

  const byteCap = parsed.data.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  const json = JSON.stringify(parsed.data);
  if (utf8ByteLength(json) > byteCap) {
    return { ok: false, error: 'dna_too_large' };
  }
  if (typeof raw === 'string' && utf8ByteLength(raw) > byteCap) {
    return { ok: false, error: 'dna_too_large' };
  }

  const grooves = parsed.data.grooves.map(
    (g): GrooveStroke =>
      g.length === 6
        ? [g[0], g[1], g[2], g[3], g[4], g[5]]
        : [g[0], g[1], g[2], g[3]],
  );

  const dna: FigurineDNA =
    parsed.data.v === 2
      ? {
          v: 2,
          baseId: parsed.data.baseId,
          p1: parsed.data.p1,
          p2: parsed.data.p2,
          mix: parsed.data.mix,
          squash: parsed.data.squash,
          faceId: parsed.data.faceId,
          accId: parsed.data.accId,
          grooves,
          ...(parsed.data.ops && parsed.data.ops.length > 0
            ? {
                ops: parsed.data.ops.map(
                  (op): ClaySculptOp => [op[0], op[1], op[2], op[3], op[4], op[5], op[6]],
                ),
              }
            : {}),
          lang: parsed.data.lang,
          tier: parsed.data.tier,
          seed: parsed.data.seed,
        }
      : {
          v: 1,
          baseId: parsed.data.baseId,
          p1: parsed.data.p1,
          p2: parsed.data.p2,
          mix: parsed.data.mix,
          squash: parsed.data.squash,
          faceId: parsed.data.faceId,
          accId: parsed.data.accId,
          grooves,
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
