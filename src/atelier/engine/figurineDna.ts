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

const COMPACT_KEY_TO_FULL: Readonly<Record<string, keyof FigurineDNA>> = {
  v: 'v',
  b: 'baseId',
  p1: 'p1',
  p2: 'p2',
  m: 'mix',
  q: 'squash',
  f: 'faceId',
  a: 'accId',
  g: 'grooves',
  l: 'lang',
  t: 'tier',
  s: 'seed',
};

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const MAX_DNA_BASE64URL_LEN = Math.ceil((MAX_DNA_BYTES * 4) / 3) + 4;

function encodeBytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64UrlToString(encoded: string): string | null {
  if (!encoded || encoded.length > MAX_DNA_BASE64URL_LEN || !BASE64URL_RE.test(encoded)) {
    return null;
  }
  const padLen = (4 - (encoded.length % 4)) % 4;
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (bytes.length > MAX_DNA_BYTES) return null;
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Encode FigurineDNA into a compact URL-safe Base64url token (no padding).
 * Uses short key aliases and omits empty grooves so QR codes stay scan-friendly (<= QR v10).
 * Optionally trims grooves when encoding for space-constrained QR codes.
 */
export function encodeFigurineDnaUrl(
  dna: FigurineDNA,
  options?: { trimGrooves?: boolean },
): string {
  const safe = parseFigurineDna(dna);
  const grooves = options?.trimGrooves ? [] : safe.grooves;
  const compactObj: Record<string, unknown> = {
    v: safe.v,
    b: safe.baseId,
    p1: safe.p1,
    p2: safe.p2,
    m: safe.mix,
    q: safe.squash,
    f: safe.faceId,
    a: safe.accId,
    l: safe.lang,
    t: safe.tier,
    s: safe.seed,
  };
  if (grooves.length > 0) {
    compactObj.g = grooves;
  }
  let json = JSON.stringify(compactObj);
  if (utf8ByteLength(json) > MAX_DNA_BYTES) {
    delete compactObj.g;
    json = JSON.stringify(compactObj);
  }
  return encodeBytesToBase64Url(new TextEncoder().encode(json));
}

/**
 * Decode a URL-safe Base64url FigurineDNA token and validate strictly via `validateStrictDnaPayload`.
 * Accepts both compact short-key tokens and full-key JSON Base64url tokens, while rejecting
 * unknown keys, free-text injection, invalid enums, unsupported versions, and >400B payloads.
 */
export function decodeFigurineDnaUrl(
  encoded: string,
): { ok: true; dna: FigurineDNA; json: string } | { ok: false; error: string } {
  const trimmed = typeof encoded === 'string' ? encoded.trim() : '';
  if (!trimmed) {
    return { ok: false, error: 'dna_empty' };
  }
  if (trimmed.length > MAX_DNA_BASE64URL_LEN) {
    return { ok: false, error: 'dna_too_large' };
  }
  if (!BASE64URL_RE.test(trimmed)) {
    return { ok: false, error: 'dna_invalid_encoding' };
  }

  const decodedText = decodeBase64UrlToString(trimmed);
  if (decodedText === null) {
    return { ok: false, error: 'dna_invalid_encoding' };
  }
  if (utf8ByteLength(decodedText) > MAX_DNA_BYTES) {
    return { ok: false, error: 'dna_too_large' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodedText);
  } catch {
    return { ok: false, error: 'dna_invalid_json' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'dna_schema_invalid' };
  }

  const record = parsed as Record<string, unknown>;
  // Expand compact short-key format while preserving any unknown keys so strict Zod validation rejects them.
  let candidate: Record<string, unknown> = record;
  if ('b' in record && !('baseId' in record)) {
    const expanded: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(record)) {
      const mapped = COMPACT_KEY_TO_FULL[k];
      expanded[mapped ?? k] = val;
    }
    if (!('grooves' in expanded)) {
      expanded.grooves = [];
    }
    candidate = expanded;
  }

  return validateStrictDnaPayload(candidate);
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
