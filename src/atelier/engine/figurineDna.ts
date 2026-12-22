/**
 * Versioned compact FigurineDNA (v: 1 & v: 2) contract, Zod validation, safe parsing & deterministic PRNG.
 * Strictly enum-only + quantized [0..255] bamboo-comb strokes + uint32 seed + optional v2 dough palette &
 * per-part palette indices; <= 400 UTF-8 bytes (v1) / <= 640 UTF-8 bytes (v2).
 * Zero free-text fields so live `/stage` walls are inherently safe from auditorium vandalism.
 */
import { z } from 'zod';
import {
  mixPigments,
  PIGMENT_IDS,
  type PigmentBlendResult,
  type PigmentId,
} from './pigmentRecipes';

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

export const MASCOT_PART_IDS = ['body', 'accent', 'belly', 'trim', 'detail'] as const;
export type MascotPartId = (typeof MASCOT_PART_IDS)[number];

export type GrooveStroke = [number, number, number, number];
/** Compact custom-ratio dough swatch: `[p1, p2, ratio]` where `ratio` is integer `0..100` (50 = curated midpoint). */
export type DoughSwatch = [PigmentId, PigmentId, number];
export type PartPaletteMap = Partial<Record<MascotPartId, number>>;

export interface FigurineDNAv1 {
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

export interface FigurineDNAv2 extends Omit<FigurineDNAv1, 'v'> {
  v: 2;
  palette: DoughSwatch[];
  parts: PartPaletteMap;
}

export type FigurineDNA = FigurineDNAv1 | FigurineDNAv2;

export const MAX_DNA_BYTES = 400;
export const MAX_DNA_V2_BYTES = 640;
export const MAX_GROOVES = 6;
export const MAX_PALETTE_SLOTS = 4;

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStrokeSchema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
]);

const doughSwatchSchema = z.tuple([
  z.enum(PIGMENT_IDS),
  z.enum(PIGMENT_IDS),
  z.number().int().min(0).max(100),
]);

const partIndexSchema = z.number().int().min(0).max(MAX_PALETTE_SLOTS - 1);
const partPaletteMapSchema = z
  .object({
    body: partIndexSchema.optional(),
    accent: partIndexSchema.optional(),
    belly: partIndexSchema.optional(),
    trim: partIndexSchema.optional(),
    detail: partIndexSchema.optional(),
  })
  .strict();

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
    palette: z.array(doughSwatchSchema).min(1).max(MAX_PALETTE_SLOTS),
    parts: partPaletteMapSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    const len = data.palette.length;
    for (const partId of MASCOT_PART_IDS) {
      const idx = data.parts[partId];
      if (idx !== undefined && (idx < 0 || idx >= len)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `part_index_out_of_bounds:${partId}`,
          path: ['parts', partId],
        });
      }
    }
  });

export const FigurineDnaSchema = z.union([FigurineDnaV1Schema, FigurineDnaV2Schema]);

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

export type CreateDefaultDnaOverrides = Partial<Omit<FigurineDNAv1, 'v'>> & {
  v?: 1 | 2;
  palette?: DoughSwatch[];
  parts?: PartPaletteMap;
};

export function createDefaultDna(overrides?: CreateDefaultDnaOverrides): FigurineDNA {
  const base: FigurineDNAv1 = {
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

/** Resolve a v2 custom part blend, or `null` if the part is unassigned or `dna` is v1. */
export function resolvePartBlend(
  dna: FigurineDNA,
  partId: MascotPartId,
): PigmentBlendResult | null {
  if (dna.v !== 2) return null;
  const idx = dna.parts[partId];
  if (idx === undefined) return null;
  const swatch = dna.palette[idx];
  if (!swatch) return null;
  return mixPigments(swatch[0], swatch[1], swatch[2] / 100);
}

/**
 * Resolve the primary clay color blend for both v1 and v2 figurines.
 *  - v2: uses `parts.body` if assigned, otherwise `palette[0]` with its custom ratio.
 *  - v1: preserves legacy behavior where `mix: 100` reaches the curated 50/50 midpoint (`0.5`).
 */
export function resolvePrimaryBlend(
  dna: FigurineDNA,
  v1KneadFloor = 0.65,
): PigmentBlendResult {
  if (dna.v === 2) {
    const bodyBlend = resolvePartBlend(dna, 'body');
    if (bodyBlend) return bodyBlend;
    const primarySwatch = dna.palette[0];
    if (primarySwatch) {
      return mixPigments(primarySwatch[0], primarySwatch[1], primarySwatch[2] / 100);
    }
  }
  const kneadT = Math.max(v1KneadFloor, Math.min(1, dna.mix / 100));
  return mixPigments(dna.p1, dna.p2, 0.5 * kneadT);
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

  const baseId = pickEnum(obj.baseId, FOLK_BASE_IDS, 'carp');
  const p1 = pickEnum(obj.p1, PIGMENT_IDS, 'gac');
  const p2 = pickEnum(obj.p2, PIGMENT_IDS, 'hoe');
  const mix = clampInt(obj.mix, 0, 100, 0);
  const squash = clampInt(obj.squash, -30, 30, 0);
  const faceId = pickEnum(obj.faceId, FACE_IDS, 'smile');
  const accId = pickEnum(obj.accId, ACCESSORY_IDS, 'none');
  const lang = pickEnum(obj.lang, ATELIER_LANG_IDS, 'en');
  const tier = pickEnum(obj.tier, POLITENESS_TIERS, 'friendly');
  const seed = clampInt(obj.seed, 0, 4294967295, 20260831);

  if (obj.v === 2) {
    const rawPalette = Array.isArray(obj.palette) ? obj.palette : [];
    const cleanPalette: DoughSwatch[] = [];
    for (const item of rawPalette) {
      if (cleanPalette.length >= MAX_PALETTE_SLOTS) break;
      if (Array.isArray(item) && item.length === 3) {
        const sp1 = pickEnum(item[0], PIGMENT_IDS, p1);
        const sp2 = pickEnum(item[1], PIGMENT_IDS, p2);
        const ratio = clampInt(item[2], 0, 100, 50);
        cleanPalette.push([sp1, sp2, ratio]);
      }
    }
    if (cleanPalette.length === 0) {
      cleanPalette.push([p1, p2, 50]);
    }

    const cleanParts: PartPaletteMap = {};
    if (obj.parts && typeof obj.parts === 'object' && !Array.isArray(obj.parts)) {
      const rawParts = obj.parts as Record<string, unknown>;
      for (const partId of MASCOT_PART_IDS) {
        const rawIdx = rawParts[partId];
        if (typeof rawIdx === 'number' && Number.isFinite(rawIdx)) {
          const idx = Math.round(rawIdx);
          if (idx >= 0 && idx < cleanPalette.length) {
            cleanParts[partId] = idx;
          }
        }
      }
    }

    return {
      v: 2,
      baseId,
      p1,
      p2,
      mix,
      squash,
      faceId,
      accId,
      grooves: cleanGrooves,
      lang,
      tier,
      seed,
      palette: cleanPalette,
      parts: cleanParts,
    };
  }

  return {
    v: 1,
    baseId,
    p1,
    p2,
    mix,
    squash,
    faceId,
    accId,
    grooves: cleanGrooves,
    lang,
    tier,
    seed,
  };
}

/** Serialize DNA to compact canonical JSON guaranteed <= 400B (v1) or <= 640B (v2). */
export function serializeFigurineDna(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const cap = safe.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  const compact = JSON.stringify(safe);
  if (utf8ByteLength(compact) <= cap) return compact;
  // Drop trailing grooves if an unexpected encoding exceeded cap.
  const trimmed: FigurineDNA = { ...safe, grooves: safe.grooves.slice(0, 3) };
  return JSON.stringify(trimmed);
}

/**
 * Strict validation gate for `/api/wall` and external payloads.
 * Accepts valid `v: 1` (<= 400B) and `v: 2` (<= 640B) payloads.
 * Rejects unknown keys, free-text injection, unsupported versions, malformed palettes/parts, and oversized strings.
 */
export function validateStrictDnaPayload(
  raw: unknown,
): { ok: true; dna: FigurineDNA; json: string } | { ok: false; error: string } {
  let candidate: unknown = raw;
  let rawBytes: number | null = null;
  if (typeof raw === 'string') {
    rawBytes = utf8ByteLength(raw);
    if (rawBytes > MAX_DNA_V2_BYTES) {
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

  const cap = parsed.data.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  if (rawBytes !== null && rawBytes > cap) {
    return { ok: false, error: 'dna_too_large' };
  }

  const json = JSON.stringify(parsed.data);
  if (utf8ByteLength(json) > cap) {
    return { ok: false, error: 'dna_too_large' };
  }

  const grooves = parsed.data.grooves.map((g): GrooveStroke => [g[0], g[1], g[2], g[3]]);

  if (parsed.data.v === 2) {
    const cleanParts: PartPaletteMap = {};
    for (const partId of MASCOT_PART_IDS) {
      const idx = parsed.data.parts[partId];
      if (idx !== undefined) cleanParts[partId] = idx;
    }
    const dna: FigurineDNAv2 = {
      v: 2,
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
      palette: parsed.data.palette.map((s): DoughSwatch => [s[0], s[1], s[2]]),
      parts: cleanParts,
    };
    return { ok: true, dna, json };
  }

  const dna: FigurineDNAv1 = {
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
