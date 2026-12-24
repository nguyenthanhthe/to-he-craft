import { readCarpForm, type CarpForm } from './carpForm';
/**
 * Versioned compact FigurineDNA (v: 1) contract, Zod validation, safe parsing & deterministic PRNG.
 * Strictly enum-only + quantized [0..255] bamboo-comb strokes + uint32 seed; <= 400 UTF-8 bytes.
 * Zero free-text fields so live `/stage` walls are inherently safe from auditorium vandalism.
 */
import { PIGMENT_IDS, type PigmentId } from './pigmentRecipes';
import {
  isValidClaySculptOp,
  MAX_SCULPT_OPS,
  sanitizeClaySculptOps,
  type ClaySculptOp,
} from '@/game/engine/tohe3d/clayTypes';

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
  'zh-TW',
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
  carpForm?: CarpForm;
  lang: AtelierLangId;
  tier: PolitenessTier;
  seed: number;
}

export const MAX_DNA_BYTES = 400;
export const MAX_DNA_V2_BYTES = 2048;
export const MAX_GROOVES = 6;
export const MAX_GROOVES_V2 = 24;

const VALID_FOLK_BASE_SET = new Set<string>(FOLK_BASE_IDS);
const VALID_PIGMENT_SET = new Set<string>(PIGMENT_IDS);
const VALID_FACE_SET = new Set<string>(FACE_IDS);
const VALID_ACC_SET = new Set<string>(ACCESSORY_IDS);
const VALID_LANG_SET = new Set<string>(ATELIER_LANG_IDS);
const VALID_TIER_SET = new Set<string>(POLITENESS_TIERS);

const DNA_V1_KEYS = new Set([
  'v',
  'baseId',
  'p1',
  'p2',
  'mix',
  'squash',
  'faceId',
  'accId',
  'grooves',
  'lang',
  'tier',
  'seed',
]);

const DNA_V2_KEYS = new Set([...DNA_V1_KEYS, 'ops', 'carpForm']);

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function isStrictGrooveStroke(raw: unknown): raw is GrooveStroke {
  if (!Array.isArray(raw) || (raw.length !== 4 && raw.length !== 6)) return false;
  for (let i = 0; i < raw.length; i += 1) {
    if (!isIntInRange(raw[i], 0, 255)) return false;
  }
  return true;
}

function parseStrictFigurineDnaCandidate(raw: unknown): FigurineDNA | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const version = obj.v;
  if (version !== 1 && version !== 2) return null;

  const allowedKeys = version === 2 ? DNA_V2_KEYS : DNA_V1_KEYS;
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.has(key)) return null;
  }

  if (typeof obj.baseId !== 'string' || !VALID_FOLK_BASE_SET.has(obj.baseId)) return null;
  if (typeof obj.p1 !== 'string' || !VALID_PIGMENT_SET.has(obj.p1)) return null;
  if (typeof obj.p2 !== 'string' || !VALID_PIGMENT_SET.has(obj.p2)) return null;
  if (!isIntInRange(obj.mix, 0, 100)) return null;
  if (!isIntInRange(obj.squash, -30, 30)) return null;
  if (typeof obj.faceId !== 'string' || !VALID_FACE_SET.has(obj.faceId)) return null;
  if (typeof obj.accId !== 'string' || !VALID_ACC_SET.has(obj.accId)) return null;
  if (typeof obj.lang !== 'string' || !VALID_LANG_SET.has(obj.lang)) return null;
  if (typeof obj.tier !== 'string' || !VALID_TIER_SET.has(obj.tier)) return null;
  if (!isIntInRange(obj.seed, 0, 4294967295)) return null;

  const grooveCap = version === 2 ? MAX_GROOVES_V2 : MAX_GROOVES;
  if (!Array.isArray(obj.grooves) || obj.grooves.length > grooveCap) return null;
  const grooves: GrooveStroke[] = [];
  for (const stroke of obj.grooves) {
    if (!isStrictGrooveStroke(stroke)) return null;
    grooves.push(
      stroke.length === 6
        ? [stroke[0], stroke[1], stroke[2], stroke[3], stroke[4], stroke[5]]
        : [stroke[0], stroke[1], stroke[2], stroke[3]],
    );
  }

  let ops: ClaySculptOp[] | undefined;
  if (version === 2 && obj.ops !== undefined) {
    if (!Array.isArray(obj.ops) || obj.ops.length > MAX_SCULPT_OPS) return null;
    const validatedOps: ClaySculptOp[] = [];
    for (const op of obj.ops) {
      if (!isValidClaySculptOp(op)) return null;
      validatedOps.push([op[0], op[1], op[2], op[3], op[4], op[5], op[6]]);
    }
    if (validatedOps.length > 0) ops = validatedOps;
  }

  const base: FigurineDNA = {
    v: version,
    baseId: obj.baseId as FolkBaseId,
    p1: obj.p1 as PigmentId,
    p2: obj.p2 as PigmentId,
    mix: obj.mix,
    squash: obj.squash,
    faceId: obj.faceId as FaceId,
    accId: obj.accId as AccessoryId,
    grooves,
    lang: obj.lang as AtelierLangId,
    tier: obj.tier as PolitenessTier,
    seed: obj.seed,
  };
  if (obj.carpForm !== undefined) {
    const form = readCarpForm(obj.carpForm);
    if (version !== 2 || obj.baseId !== 'carp' || !form) return null;
    base.carpForm = form;
  }
  if (version === 2 && ops) {
    base.ops = ops;
  }
  return base;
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

  const carpForm = isV2 && obj.baseId === 'carp' ? readCarpForm(obj.carpForm) : undefined;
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
    ...(carpForm ? { carpForm } : {}),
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

  const dna = parseStrictFigurineDnaCandidate(candidate);
  if (!dna) {
    return { ok: false, error: 'dna_schema_invalid' };
  }

  const byteCap = dna.v === 2 ? MAX_DNA_V2_BYTES : MAX_DNA_BYTES;
  const json = JSON.stringify(dna);
  if (utf8ByteLength(json) > byteCap) {
    return { ok: false, error: 'dna_too_large' };
  }
  if (typeof raw === 'string' && utf8ByteLength(raw) > byteCap) {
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
