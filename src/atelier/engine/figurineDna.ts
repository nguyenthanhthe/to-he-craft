/**
 * Versioned compact FigurineDNA (v: 1 | 2) contract, Zod validation, safe parsing & deterministic PRNG.
 * v1: Strictly enum-only + quantized [0..255] front-only 2D bamboo-comb strokes + uint32 seed; <= 400 UTF-8 bytes.
 * v2: Extends v1 with bounded quantized 3D `sculptOps` (<= 32) and 360-degree `grooves3d` (<= 16); <= 2048 UTF-8 bytes.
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

export const SCULPT_TOOL = {
  PUSH: 0,
  PINCH: 1,
  SMOOTH: 2,
  FLATTEN: 3,
} as const;
export type SculptToolId = (typeof SCULPT_TOOL)[keyof typeof SCULPT_TOOL];

export type GrooveStroke = [number, number, number, number];
/** Quantized 3D sculpt operation: `[tool (0..3), az (0..255), el (0..255), radius (0..255), strength (-127..127)]`. */
export type SculptOp = [SculptToolId, number, number, number, number];
/** Quantized 360-degree surface groove: `[az0 (0..255), el0 (0..255), az1 (0..255), el1 (0..255)]`. */
export type GrooveStroke3D = [number, number, number, number];

interface FigurineDNABase {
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

export interface FigurineDNAV1 extends FigurineDNABase {
  v: 1;
}

export interface FigurineDNAV2 extends FigurineDNABase {
  v: 2;
  sculptOps: SculptOp[];
  grooves3d: GrooveStroke3D[];
}

export type FigurineDNA = FigurineDNAV1 | FigurineDNAV2;

export const MAX_DNA_BYTES = 400;
export const MAX_DNA_V2_BYTES = 2048;
export const MAX_GROOVES = 6;
export const MAX_SCULPT_OPS = 32;
export const MAX_GROOVES_3D = 16;

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStrokeSchema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);

const sculptToolSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
const sculptStrengthSchema = z.number().int().min(-127).max(127);
const sculptOpSchema = z.tuple([
  sculptToolSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  sculptStrengthSchema,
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
    sculptOps: z.array(sculptOpSchema).max(MAX_SCULPT_OPS),
    grooves3d: z.array(grooveStrokeSchema).max(MAX_GROOVES_3D),
  })
  .strict();

export const FigurineDnaSchema = z.discriminatedUnion('v', [
  FigurineDnaV1Schema,
  FigurineDnaV2Schema,
]);

export function isFigurineDnaV2(dna: FigurineDNA): dna is FigurineDNAV2 {
  return dna.v === 2;
}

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

export type FigurineDNAOverrides = Partial<FigurineDNABase> & {
  v?: 1 | 2;
  sculptOps?: SculptOp[];
  grooves3d?: GrooveStroke3D[];
};

export function createDefaultDna(overrides?: FigurineDNAOverrides): FigurineDNA {
  const base: FigurineDNAV1 = {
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
  if (overrides.v === 2) {
    return parseFigurineDna({
      ...base,
      sculptOps: [],
      grooves3d: [],
      ...overrides,
      v: 2,
    });
  }
  return parseFigurineDna({ ...base, ...overrides });
}

/** Upgrade any v1 or v2 FigurineDNA into a valid v2 FigurineDNA with optional sculpt additions. */
export function upgradeDnaToV2(
  dna: FigurineDNA,
  patch?: { sculptOps?: SculptOp[]; grooves3d?: GrooveStroke3D[] },
): FigurineDNAV2 {
  const currentOps = dna.v === 2 ? dna.sculptOps : [];
  const currentGrooves3d = dna.v === 2 ? dna.grooves3d : [];
  return parseFigurineDna({
    ...dna,
    v: 2,
    sculptOps: patch?.sculptOps ?? currentOps,
    grooves3d: patch?.grooves3d ?? currentGrooves3d,
  }) as FigurineDNAV2;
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

/** Quantize an azimuth angle in radians (`0` = front `+Z`) into [0..255]. */
export function quantizeAzimuth(rad: number): number {
  const safe = Number.isFinite(rad) ? rad : 0;
  const wrapped = ((safe % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round((wrapped / (Math.PI * 2)) * 256) & 255;
}

/** Quantize an elevation angle in radians (`-PI/2..+PI/2`) into [0..255]. */
export function quantizeElevation(rad: number): number {
  const safe = Number.isFinite(rad) ? rad : 0;
  const clamped = Math.max(-Math.PI * 0.5, Math.min(Math.PI * 0.5, safe));
  return Math.max(0, Math.min(255, Math.round((clamped / Math.PI + 0.5) * 255)));
}

/** Quantize a 3D sculpt brush stroke into a compact 5-integer `SculptOp` tuple. */
export function normalizeSculptOp(
  tool: SculptToolId,
  azRad: number,
  elRad: number,
  radiusNorm: number,
  strengthNorm: number,
): SculptOp {
  const safeTool = clampInt(tool, 0, 3, 0) as SculptToolId;
  const r = Math.max(0, Math.min(1, Number.isFinite(radiusNorm) ? radiusNorm : 0.35));
  const s = Math.max(-1, Math.min(1, Number.isFinite(strengthNorm) ? strengthNorm : 0));
  return [
    safeTool,
    quantizeAzimuth(azRad),
    quantizeElevation(elRad),
    Math.round(r * 255),
    Math.round(s * 127),
  ];
}

/** Quantize a 360-degree surface groove into a compact 4-integer `GrooveStroke3D` tuple. */
export function normalizeGrooveStroke3D(
  az0Rad: number,
  el0Rad: number,
  az1Rad: number,
  el1Rad: number,
): GrooveStroke3D {
  return [
    quantizeAzimuth(az0Rad),
    quantizeElevation(el0Rad),
    quantizeAzimuth(az1Rad),
    quantizeElevation(el1Rad),
  ];
}

function circularAzDist(a: number, b: number): number {
  const d = Math.abs(a - b);
  return Math.min(d, 256 - d);
}

/**
 * Cap `sculptOps` to `MAX_SCULPT_OPS` cleanly by merging nearby same-tool strokes first,
 * then keeping the most recent operations so local saves are never rejected.
 */
function compactSculptOps(ops: SculptOp[]): SculptOp[] {
  if (ops.length <= MAX_SCULPT_OPS) return ops;
  const merged: SculptOp[] = [];
  for (const op of ops) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev[0] === op[0] &&
      circularAzDist(prev[1], op[1]) <= 8 &&
      Math.abs(prev[2] - op[2]) <= 8
    ) {
      merged[merged.length - 1] = [
        prev[0],
        op[1],
        Math.round((prev[2] + op[2]) * 0.5),
        Math.max(prev[3], op[3]),
        Math.max(-127, Math.min(127, prev[4] + op[4])),
      ];
    } else {
      merged.push(op);
    }
  }
  return merged.length <= MAX_SCULPT_OPS
    ? merged
    : merged.slice(merged.length - MAX_SCULPT_OPS);
}

/**
 * Deterministic cache key covering all visual v1 and v2 FigurineDNA fields
 * (including `sculptOps` and `grooves3d`) for 3D snapshots, AR Photo Booth, and Stage Wall.
 */
export function getDnaModelCacheKey(dna: FigurineDNA, extra = ''): string {
  const groovesKey = dna.grooves.map((g) => g.join(',')).join(';');
  const v2Key =
    dna.v === 2
      ? `|ops:${dna.sculptOps.map((o) => o.join(',')).join(';')}|g3:${dna.grooves3d.map((g) => g.join(',')).join(';')}`
      : '';
  return `v${dna.v}|${dna.baseId}|${dna.p1}|${dna.p2}|${dna.mix}|${dna.squash}|${dna.faceId}|${dna.accId}|${groovesKey}${v2Key}${extra ? `|${extra}` : ''}`;
}

/**
 * Safely parse any untrusted JSON/object into a valid v1 or v2 FigurineDNA.
 * Unknown versions, bad enums, or extra fields gracefully degrade without throwing.
 * Excess v2 sculpt operations are cleanly merged/capped rather than rejecting local saves.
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

  const common: FigurineDNABase = {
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
    const rawOps = Array.isArray(obj.sculptOps) ? obj.sculptOps : [];
    const parsedOps: SculptOp[] = [];
    for (const op of rawOps) {
      if (Array.isArray(op) && op.length === 5) {
        const allFinite = op.every((v) => typeof v === 'number' && Number.isFinite(v));
        if (allFinite) {
          parsedOps.push([
            Math.max(0, Math.min(3, Math.round(op[0]))) as SculptToolId,
            Math.max(0, Math.min(255, Math.round(op[1]))),
            Math.max(0, Math.min(255, Math.round(op[2]))),
            Math.max(0, Math.min(255, Math.round(op[3]))),
            Math.max(-127, Math.min(127, Math.round(op[4]))),
          ]);
        }
      }
    }

    const rawGrooves3d = Array.isArray(obj.grooves3d) ? obj.grooves3d : [];
    const parsedGrooves3d: GrooveStroke3D[] = [];
    for (const stroke of rawGrooves3d) {
      if (Array.isArray(stroke) && stroke.length === 4) {
        const nums = stroke.map((v) =>
          typeof v === 'number' && Number.isFinite(v)
            ? Math.max(0, Math.min(255, Math.round(v)))
            : null,
        );
        if (nums.every((n) => n !== null)) {
          parsedGrooves3d.push(nums as GrooveStroke3D);
        }
      }
    }

    const cappedGrooves3d =
      parsedGrooves3d.length <= MAX_GROOVES_3D
        ? parsedGrooves3d
        : parsedGrooves3d.slice(parsedGrooves3d.length - MAX_GROOVES_3D);

    return {
      v: 2,
      ...common,
      sculptOps: compactSculptOps(parsedOps),
      grooves3d: cappedGrooves3d,
    };
  }

  return {
    v: 1,
    ...common,
  };
}

/** Serialize DNA to compact canonical JSON guaranteed <= 400B (v1) or <= 2048B (v2). */
export function serializeFigurineDna(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const maxBytes = safe.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  const compact = JSON.stringify(safe);
  if (utf8ByteLength(compact) <= maxBytes) return compact;

  if (safe.v === 2) {
    let trimmed: FigurineDNAV2 = { ...safe };
    while (utf8ByteLength(JSON.stringify(trimmed)) > maxBytes && trimmed.grooves3d.length > 0) {
      trimmed = { ...trimmed, grooves3d: trimmed.grooves3d.slice(0, -1) };
    }
    while (utf8ByteLength(JSON.stringify(trimmed)) > maxBytes && trimmed.sculptOps.length > 0) {
      trimmed = { ...trimmed, sculptOps: trimmed.sculptOps.slice(0, -1) };
    }
    while (utf8ByteLength(JSON.stringify(trimmed)) > maxBytes && trimmed.grooves.length > 0) {
      trimmed = { ...trimmed, grooves: trimmed.grooves.slice(0, -1) };
    }
    return JSON.stringify(trimmed);
  }

  // Drop trailing grooves if an unexpected encoding exceeded v1 cap.
  const trimmed: FigurineDNAV1 = { ...safe, grooves: safe.grooves.slice(0, 3) };
  return JSON.stringify(trimmed);
}

/**
 * Strict validation gate for `/api/wall` and external payloads.
 * Accepts valid v1 (<= 400B) and v2 (<= 2048B) payloads.
 * Rejects unknown keys, free-text injection, unsupported versions, out-of-range integers, and oversized strings.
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
  const json = JSON.stringify(parsed.data);
  if (utf8ByteLength(json) > maxBytes) {
    return { ok: false, error: 'dna_too_large' };
  }

  if (parsed.data.v === 2) {
    const dna: FigurineDNAV2 = {
      v: 2,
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
      sculptOps: parsed.data.sculptOps.map(
        (op): SculptOp => [op[0], op[1], op[2], op[3], op[4]],
      ),
      grooves3d: parsed.data.grooves3d.map(
        (g): GrooveStroke3D => [g[0], g[1], g[2], g[3]],
      ),
    };
    return { ok: true, dna, json };
  }

  const dna: FigurineDNAV1 = {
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
