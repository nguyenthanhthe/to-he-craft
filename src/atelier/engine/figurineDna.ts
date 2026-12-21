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

export const ATELIER_LANG_IDS = ['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi'] as const;
export type AtelierLangId = (typeof ATELIER_LANG_IDS)[number];

export const POLITENESS_TIERS = ['blunt', 'friendly', 'respectful'] as const;
export type PolitenessTier = (typeof POLITENESS_TIERS)[number];

export type GrooveStroke = [number, number, number, number];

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

const grooveCoordSchema = z.number().int().min(0).max(255);
const grooveStrokeSchema = z.tuple([
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
  grooveCoordSchema,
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

const B64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64URL_LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64URL_ALPHABET.length; i += 1) {
    table[B64URL_ALPHABET.charCodeAt(i)] = i;
  }
  return table;
})();

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += B64URL_ALPHABET[(triplet >>> 18) & 63];
    out += B64URL_ALPHABET[(triplet >>> 12) & 63];
    if (has1) out += B64URL_ALPHABET[(triplet >>> 6) & 63];
    if (has2) out += B64URL_ALPHABET[triplet & 63];
  }
  return out;
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (input.length === 0 || input.length % 4 === 1) return null;
  const padLen = input.length % 4 === 0 ? 0 : 4 - (input.length % 4);
  const byteLen = Math.floor(((input.length + padLen) * 3) / 4) - padLen;
  const out = new Uint8Array(byteLen);
  let outIdx = 0;
  for (let i = 0; i < input.length; i += 4) {
    const c0 = input.charCodeAt(i);
    const c1 = input.charCodeAt(i + 1);
    const has2 = i + 2 < input.length;
    const has3 = i + 3 < input.length;
    const c2 = has2 ? input.charCodeAt(i + 2) : -1;
    const c3 = has3 ? input.charCodeAt(i + 3) : -1;
    if (c0 >= 128 || c1 >= 128 || (has2 && c2 >= 128) || (has3 && c3 >= 128)) {
      return null;
    }
    const v0 = B64URL_LOOKUP[c0];
    const v1 = B64URL_LOOKUP[c1];
    const v2 = has2 ? B64URL_LOOKUP[c2] : 0;
    const v3 = has3 ? B64URL_LOOKUP[c3] : 0;
    if (v0 < 0 || v1 < 0 || (has2 && v2 < 0) || (has3 && v3 < 0)) {
      return null;
    }
    const triplet = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    out[outIdx++] = (triplet >>> 16) & 255;
    if (has2 && outIdx < byteLen) out[outIdx++] = (triplet >>> 8) & 255;
    if (has3 && outIdx < byteLen) out[outIdx++] = triplet & 255;
  }
  return out;
}

/**
 * Encode a validated v1 FigurineDNA into a compact, zero-PII base64url token
 * suitable for stateless `#keepsake=...` URL hashes (<260 chars even with 6 grooves).
 */
export function encodeKeepsakeParam(dna: FigurineDNA): string {
  const safe = parseFigurineDna(dna);
  const tuple = [
    1,
    FOLK_BASE_IDS.indexOf(safe.baseId),
    PIGMENT_IDS.indexOf(safe.p1),
    PIGMENT_IDS.indexOf(safe.p2),
    safe.mix,
    safe.squash,
    FACE_IDS.indexOf(safe.faceId),
    ACCESSORY_IDS.indexOf(safe.accId),
    ATELIER_LANG_IDS.indexOf(safe.lang),
    POLITENESS_TIERS.indexOf(safe.tier),
    safe.seed,
    safe.grooves,
  ];
  const bytes = new TextEncoder().encode(JSON.stringify(tuple));
  return bytesToBase64Url(bytes);
}

/**
 * Strictly decode and validate a `#keepsake=` base64url parameter into a v1 FigurineDNA.
 * Accepts both the compact v1 tuple encoding and strict v1 FigurineDNA JSON objects,
 * while rejecting unknown keys, arbitrary text, invalid enums, or >400-byte inputs.
 */
export function decodeKeepsakeParam(
  raw: unknown,
): { ok: true; dna: FigurineDNA } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'keepsake_invalid_type' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'keepsake_empty' };
  }
  if (utf8ByteLength(trimmed) > MAX_DNA_BYTES) {
    return { ok: false, error: 'keepsake_too_large' };
  }
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return { ok: false, error: 'keepsake_invalid_encoding' };
  }

  const bytes = base64UrlToBytes(trimmed);
  if (!bytes || bytes.length === 0 || bytes.length > MAX_DNA_BYTES) {
    return { ok: false, error: 'keepsake_decode_failed' };
  }

  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, error: 'keepsake_invalid_utf8' };
  }

  if (utf8ByteLength(text) > MAX_DNA_BYTES) {
    return { ok: false, error: 'keepsake_too_large' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'keepsake_invalid_json' };
  }

  let candidate: unknown = parsed;
  if (Array.isArray(parsed)) {
    if (parsed.length !== 12 || parsed[0] !== 1) {
      return { ok: false, error: 'keepsake_invalid_tuple' };
    }
    const [
      v,
      baseIdx,
      p1Idx,
      p2Idx,
      mix,
      squash,
      faceIdx,
      accIdx,
      langIdx,
      tierIdx,
      seed,
      grooves,
    ] = parsed;
    const isIdx = (idx: unknown, list: readonly unknown[]): idx is number =>
      typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < list.length;

    if (
      !isIdx(baseIdx, FOLK_BASE_IDS) ||
      !isIdx(p1Idx, PIGMENT_IDS) ||
      !isIdx(p2Idx, PIGMENT_IDS) ||
      !isIdx(faceIdx, FACE_IDS) ||
      !isIdx(accIdx, ACCESSORY_IDS) ||
      !isIdx(langIdx, ATELIER_LANG_IDS) ||
      !isIdx(tierIdx, POLITENESS_TIERS)
    ) {
      return { ok: false, error: 'keepsake_invalid_enum' };
    }

    candidate = {
      v,
      baseId: FOLK_BASE_IDS[baseIdx],
      p1: PIGMENT_IDS[p1Idx],
      p2: PIGMENT_IDS[p2Idx],
      mix,
      squash,
      faceId: FACE_IDS[faceIdx],
      accId: ACCESSORY_IDS[accIdx],
      grooves,
      lang: ATELIER_LANG_IDS[langIdx],
      tier: POLITENESS_TIERS[tierIdx],
      seed,
    };
  }

  const validated = validateStrictDnaPayload(candidate);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }
  return { ok: true, dna: validated.dna };
}
