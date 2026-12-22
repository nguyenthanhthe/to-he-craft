import {
  createDefaultDna,
  parseFigurineDna,
  validateStrictDnaPayload,
  type FigurineDNA,
} from '@/atelier/engine/figurineDna';
import { PIGMENT_IDS, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import {
  CLAY_PART_CHANNELS,
  isValidClaySculptOp,
  MAX_SCULPT_OPS,
  sanitizeClaySculptOps,
  type ClayPartChannel,
  type ClayPartColors,
  type ClaySculptOp,
} from '@/game/engine/tohe3d/clayTypes';
import { STUDIO_FINISH_IDS, type StudioFinishId } from './studioEconomy';
import {
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
  type StudioAccessoryId,
  type StudioBaseId,
} from './worldCatalog';

export interface StudioKeepsakeSnapshot {
  v: 1;
  dna: FigurineDNA;
  studioBaseId: StudioBaseId;
  studioAccId: StudioAccessoryId;
  partColors: ClayPartColors;
  glaze: boolean;
  solidPrimary?: boolean;
  swirlAngle?: number;
  light: FestivalTimeOfDay;
  activeFinish: StudioFinishId | null;
  /** Optional quantized 3D clay brush sculpt ops (replayed deterministically on reopen/share/export). */
  sculptOps?: ClaySculptOp[];
}

export interface StudioKeepsake {
  id: string;
  baseId: StudioBaseId;
  createdAt: number;
  dataUrl: string;
  snapshot?: StudioKeepsakeSnapshot;
}

export type KeepsakeStorageError = 'quota' | 'unavailable';

export interface SaveKeepsakeResult {
  keepsakes: StudioKeepsake[];
  persisted: boolean;
  droppedOldest: boolean;
  storageError?: KeepsakeStorageError;
}

export const STUDIO_KEEPSAKES_KEY = 'tohe_studio_keepsakes_v1';
export const MAX_STUDIO_KEEPSAKES = 8;
export const STUDIO_SHARE_PARAM = 'keepsake';
export const MAX_SHARE_TOKEN_LENGTH = 1900;

const VALID_BASE_IDS = new Set<string>(STUDIO_FIGURINES.map((f) => f.id));
const VALID_ACC_IDS = new Set<string>(STUDIO_ACCESSORIES.map((a) => a.id));
const VALID_PIGMENT_IDS = new Set<string>(PIGMENT_IDS);
const VALID_PART_CHANNELS = new Set<string>(CLAY_PART_CHANNELS);
const VALID_FINISH_IDS = new Set<string>(STUDIO_FINISH_IDS);
const VALID_LIGHTS = new Set<FestivalTimeOfDay>(['morning', 'golden', 'lantern']);

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizePartColors(raw: unknown): ClayPartColors {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: ClayPartColors = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (
      VALID_PART_CHANNELS.has(k) &&
      typeof v === 'string' &&
      VALID_PIGMENT_IDS.has(v)
    ) {
      result[k as ClayPartChannel] = v as PigmentId;
    }
  }
  return result;
}

export function sanitizeKeepsakeSnapshot(raw: unknown): StudioKeepsakeSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1) return null;

  const dna = parseFigurineDna(obj.dna);
  const studioBaseId =
    typeof obj.studioBaseId === 'string' && VALID_BASE_IDS.has(obj.studioBaseId)
      ? (obj.studioBaseId as StudioBaseId)
      : dna.baseId;
  const studioAccId =
    typeof obj.studioAccId === 'string' && VALID_ACC_IDS.has(obj.studioAccId)
      ? (obj.studioAccId as StudioAccessoryId)
      : dna.accId;
  const light: FestivalTimeOfDay =
    typeof obj.light === 'string' && VALID_LIGHTS.has(obj.light as FestivalTimeOfDay)
      ? (obj.light as FestivalTimeOfDay)
      : 'morning';
  const activeFinish: StudioFinishId | null =
    typeof obj.activeFinish === 'string' && VALID_FINISH_IDS.has(obj.activeFinish)
      ? (obj.activeFinish as StudioFinishId)
      : null;

  const sculptOps = sanitizeClaySculptOps(obj.sculptOps ?? dna.ops, MAX_SCULPT_OPS);

  return {
    v: 1,
    dna,
    studioBaseId,
    studioAccId,
    partColors: sanitizePartColors(obj.partColors),
    glaze: Boolean(obj.glaze),
    ...(obj.solidPrimary === true ? { solidPrimary: true } : {}),
    ...(typeof obj.swirlAngle === 'number' && obj.swirlAngle > 0 && obj.swirlAngle <= 2 * Math.PI
      ? { swirlAngle: obj.swirlAngle } : {}),
    light,
    activeFinish,
    ...(sculptOps.length > 0 ? { sculptOps } : {}),
  };
}

/** Build a snapshot for a legacy v1 keepsake that only stored baseId. */
export function snapshotFromKeepsake(keepsake: StudioKeepsake): StudioKeepsakeSnapshot {
  if (keepsake.snapshot) {
    const clean = sanitizeKeepsakeSnapshot(keepsake.snapshot);
    if (clean) return clean;
  }
  const baseId = VALID_BASE_IDS.has(keepsake.baseId) ? keepsake.baseId : 'carp';
  const meta = STUDIO_FIGURINES.find((f) => f.id === baseId) ?? STUDIO_FIGURINES[0];
  const dnaBase = meta.isWorld ? 'carp' : meta.id;
  return {
    v: 1,
    dna: createDefaultDna({
      baseId: dnaBase as FigurineDNA['baseId'],
      p1: meta.defaultP1,
      p2: meta.defaultP2,
      mix: 100,
    }),
    studioBaseId: meta.id,
    studioAccId: 'none',
    partColors: {},
    glaze: false,
    light: 'morning',
    activeFinish: null,
  };
}

export function loadStudioKeepsakes(storage?: Storage | null): StudioKeepsake[] {
  const store = storage === undefined ? getStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(STUDIO_KEEPSAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: StudioKeepsake[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.baseId === 'string' &&
        VALID_BASE_IDS.has(item.baseId) &&
        typeof item.createdAt === 'number' &&
        Number.isFinite(item.createdAt) &&
        typeof item.dataUrl === 'string' &&
        item.dataUrl.startsWith('data:image/')
      ) {
        const snapshot = item.snapshot ? sanitizeKeepsakeSnapshot(item.snapshot) ?? undefined : undefined;
        items.push({
          id: item.id,
          baseId: item.baseId as StudioBaseId,
          createdAt: item.createdAt,
          dataUrl: item.dataUrl,
          ...(snapshot ? { snapshot } : {}),
        });
      }
      if (items.length >= MAX_STUDIO_KEEPSAKES) break;
    }
    return items;
  } catch {
    return [];
  }
}

export function saveStudioKeepsakeWithStatus(
  keepsake: StudioKeepsake,
  storage?: Storage | null,
): SaveKeepsakeResult {
  const store = storage === undefined ? getStorage() : storage;
  const existing = loadStudioKeepsakes(store).filter((item) => item.id !== keepsake.id);
  const next = [keepsake, ...existing].slice(0, MAX_STUDIO_KEEPSAKES);

  if (!store) {
    return {
      keepsakes: next,
      persisted: false,
      droppedOldest: false,
      storageError: 'unavailable',
    };
  }

  // Drop oldest entries if storage quota is tight.
  for (let cap = next.length; cap >= 1; cap -= 1) {
    const slice = next.slice(0, cap);
    try {
      store.setItem(STUDIO_KEEPSAKES_KEY, JSON.stringify(slice));
      return {
        keepsakes: slice,
        persisted: true,
        droppedOldest: cap < next.length,
      };
    } catch {
      // Retry with fewer entries.
    }
  }

  return {
    keepsakes: existing,
    persisted: false,
    droppedOldest: false,
    storageError: 'quota',
  };
}

export function saveStudioKeepsake(
  keepsake: StudioKeepsake,
  storage?: Storage | null,
): StudioKeepsake[] {
  return saveStudioKeepsakeWithStatus(keepsake, storage).keepsakes;
}

export function deleteStudioKeepsake(
  id: string,
  storage?: Storage | null,
): StudioKeepsake[] {
  const store = storage === undefined ? getStorage() : storage;
  const next = loadStudioKeepsakes(store).filter((item) => item.id !== id);
  if (store) {
    try {
      store.setItem(STUDIO_KEEPSAKES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(token: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

interface CompactShareWire {
  v: 1;
  d: FigurineDNA;
  b: StudioBaseId;
  a: StudioAccessoryId;
  c?: ClayPartColors;
  g?: 1;
  l?: FestivalTimeOfDay;
  f?: StudioFinishId;
  o?: string;
  s?: 1;
  w?: number;
}

/**
 * Encode a StudioKeepsakeSnapshot into a compact, enum-only base64url token
 * safe for static-export URL sharing (`?keepsake=...`).
 */
export function encodeStudioSharePayload(snapshot: StudioKeepsakeSnapshot): string {
  const clean = sanitizeKeepsakeSnapshot(snapshot);
  if (!clean) {
    throw new Error('Invalid keepsake snapshot');
  }
  const wire: CompactShareWire = {
    v: 1,
    d: { ...clean.dna },
    b: clean.studioBaseId,
    a: clean.studioAccId,
  };
  if (Object.keys(clean.partColors).length > 0) wire.c = clean.partColors;
  if (clean.glaze) wire.g = 1;
  if (clean.light !== 'morning') wire.l = clean.light;
  if (clean.activeFinish) wire.f = clean.activeFinish;
  if (clean.solidPrimary) wire.s = 1;
  if (clean.swirlAngle) wire.w = clean.swirlAngle;
  if (clean.sculptOps?.length) {
    // Each validated stroke is seven bytes. Store once, without dropping late strokes.
    delete wire.d.ops;
    wire.o = btoa(String.fromCharCode(...clean.sculptOps.flat()));
  }
  const encoded = toBase64Url(JSON.stringify(wire));
  if (encoded.length > MAX_SHARE_TOKEN_LENGTH) throw new RangeError('Share payload too large');
  return encoded;
}

const ALLOWED_WIRE_KEYS = new Set(['v', 'd', 'b', 'a', 'c', 'g', 'l', 'f', 'o', 's', 'w']);

/**
 * Strictly decode and validate a shared figurine token.
 * Rejects tampered, oversized, or free-text payloads by returning null.
 */
export function decodeStudioSharePayload(token: string): StudioKeepsakeSnapshot | null {
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_SHARE_TOKEN_LENGTH) {
    return null;
  }
  const json = fromBase64Url(token);
  if (!json) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;

  for (const key of Object.keys(obj)) {
    if (!ALLOWED_WIRE_KEYS.has(key)) return null;
  }
  if (obj.v !== 1) return null;

  const dnaCheck = validateStrictDnaPayload(obj.d);
  if (!dnaCheck.ok) return null;

  if (typeof obj.b !== 'string' || !VALID_BASE_IDS.has(obj.b)) return null;
  if (typeof obj.a !== 'string' || !VALID_ACC_IDS.has(obj.a)) return null;

  const partColors: ClayPartColors = {};
  if (obj.c !== undefined) {
    if (!obj.c || typeof obj.c !== 'object' || Array.isArray(obj.c)) return null;
    for (const [k, v] of Object.entries(obj.c as Record<string, unknown>)) {
      if (!VALID_PART_CHANNELS.has(k) || typeof v !== 'string' || !VALID_PIGMENT_IDS.has(v)) {
        return null;
      }
      partColors[k as ClayPartChannel] = v as PigmentId;
    }
  }

  let glaze = false;
  if (obj.g !== undefined) {
    if (obj.g !== 1 && obj.g !== true) return null;
    glaze = true;
  }

  let light: FestivalTimeOfDay = 'morning';
  if (obj.l !== undefined) {
    if (typeof obj.l !== 'string' || !VALID_LIGHTS.has(obj.l as FestivalTimeOfDay)) return null;
    light = obj.l as FestivalTimeOfDay;
  }

  let activeFinish: StudioFinishId | null = null;
  if (obj.f !== undefined) {
    if (typeof obj.f !== 'string' || !VALID_FINISH_IDS.has(obj.f)) return null;
    activeFinish = obj.f as StudioFinishId;
  }

  let sculptOps: ClaySculptOp[] | undefined;
  if (obj.s !== undefined && obj.s !== 1) return null;
  if (obj.w !== undefined && (typeof obj.w !== 'number' || !(obj.w >= 0 && obj.w <= 2 * Math.PI))) return null;
  if (typeof obj.o === 'string') {
    let bytes: string;
    try {
      bytes = atob(obj.o);
    } catch {
      return null;
    }
    if (!bytes.length || bytes.length % 7 || bytes.length > MAX_SCULPT_OPS * 7) return null;
    obj.o = Array.from({ length: bytes.length / 7 }, (_, i) =>
      Array.from(bytes.slice(i * 7, i * 7 + 7), c => c.charCodeAt(0)));
  }
  if (obj.o !== undefined) {
    if (!Array.isArray(obj.o) || obj.o.length > MAX_SCULPT_OPS) return null;
    const validated: ClaySculptOp[] = [];
    for (const item of obj.o) {
      if (!isValidClaySculptOp(item)) return null;
      validated.push([item[0], item[1], item[2], item[3], item[4], item[5], item[6]]);
    }
    if (validated.length > 0) sculptOps = validated;
  } else if (dnaCheck.dna.ops && dnaCheck.dna.ops.length > 0) {
    sculptOps = dnaCheck.dna.ops;
  }

  return {
    v: 1,
    dna: sculptOps && dnaCheck.dna.v === 2 ? { ...dnaCheck.dna, ops: sculptOps } : dnaCheck.dna,
    studioBaseId: obj.b as StudioBaseId,
    studioAccId: obj.a as StudioAccessoryId,
    partColors,
    ...(obj.s === 1 ? { solidPrimary: true } : {}),
    ...(typeof obj.w === 'number' ? { swirlAngle: obj.w } : {}),
    glaze,
    light,
    activeFinish,
    ...(sculptOps ? { sculptOps } : {}),
  };
}

export function buildStudioShareUrl(snapshot: StudioKeepsakeSnapshot, baseHref: string): string {
  const token = encodeStudioSharePayload(snapshot);
  const url = new URL(baseHref);
  url.searchParams.set(STUDIO_SHARE_PARAM, token);
  url.hash = '';
  return url.toString();
}

export function readStudioShareFromLocation(
  search: string,
  hash = '',
): StudioKeepsakeSnapshot | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const fromQuery = params.get(STUDIO_SHARE_PARAM);
  if (fromQuery) {
    const decoded = decodeStudioSharePayload(fromQuery);
    if (decoded) return decoded;
  }
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  if (cleanHash.includes(`${STUDIO_SHARE_PARAM}=`)) {
    const hashParams = new URLSearchParams(cleanHash);
    const fromHash = hashParams.get(STUDIO_SHARE_PARAM);
    if (fromHash) {
      return decodeStudioSharePayload(fromHash);
    }
  }
  return null;
}
