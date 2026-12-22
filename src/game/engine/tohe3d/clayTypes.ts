/**
 * Pure, zero-Three.js clay part channel & sculpt-brush operation types, constants, and validators.
 *
 * Kept strictly free of `three` imports so landing-route modules (`studioKeepsakes.ts`,
 * `figurineDna.ts`, `copy.ts`, `sculptBrushCopy.ts`) never pull WebGL/Three.js into the
 * initial `/` JavaScript bundle.
 */
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';

export const CLAY_PART_CHANNELS = [
  'primary',
  'accent',
  'cream',
  'blush',
  'crimson',
  'jade',
  'navy',
  'charcoal',
] as const;
export type ClayPartChannel = (typeof CLAY_PART_CHANNELS)[number];
export type ClayPartColors = Partial<Record<ClayPartChannel, PigmentId>>;

export function isClayPartChannel(value: unknown): value is ClayPartChannel {
  return typeof value === 'string' && (CLAY_PART_CHANNELS as readonly string[]).includes(value);
}

export const CLAY_BRUSH_TOOLS = ['push', 'inflate', 'pinch', 'smooth'] as const;
export type ClayBrushTool = (typeof CLAY_BRUSH_TOOLS)[number];

export const CLAY_BRUSH_TOOL_CODES: Record<ClayBrushTool, number> = {
  push: 0,
  inflate: 1,
  pinch: 2,
  smooth: 3,
};

export const CODE_TO_CLAY_BRUSH_TOOL: readonly ClayBrushTool[] = CLAY_BRUSH_TOOLS;

/**
 * Compact quantized sculpt brush operation in mascot-local space:
 * `[toolCode (0..3), xQ (0..255), yQ (0..255), zQ (0..255), radiusQ (1..255), strengthQ (1..255), symmetry (0|1)]`
 */
export type ClaySculptOp = [number, number, number, number, number, number, number];

export interface DecodedClaySculptOp {
  tool: ClayBrushTool;
  x: number;
  y: number;
  z: number;
  radius: number;
  strength: number;
  symmetry: boolean;
}

export const MAX_SCULPT_OPS = 64;
export const BRUSH_WORLD_EXTENT = 2.0;
export const BRUSH_MIN_RADIUS = 0.08;
export const BRUSH_MAX_RADIUS = 0.72;
export const BRUSH_MIN_STRENGTH = 0.01;
export const BRUSH_MAX_STRENGTH = 0.28;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function quantizeCoord(v: number): number {
  const norm =
    (clamp(v, -BRUSH_WORLD_EXTENT, BRUSH_WORLD_EXTENT) + BRUSH_WORLD_EXTENT) /
    (2 * BRUSH_WORLD_EXTENT);
  return Math.max(0, Math.min(255, Math.round(norm * 255)));
}

function dequantizeCoord(q: number): number {
  const safe = Math.max(0, Math.min(255, Math.round(Number.isFinite(q) ? q : 128)));
  return (safe / 255) * (2 * BRUSH_WORLD_EXTENT) - BRUSH_WORLD_EXTENT;
}

function quantizeRange(v: number, min: number, max: number): number {
  const norm = (clamp(v, min, max) - min) / (max - min);
  return Math.max(1, Math.min(255, Math.round(1 + norm * 254)));
}

function dequantizeRange(q: number, min: number, max: number): number {
  const safe = Math.max(1, Math.min(255, Math.round(Number.isFinite(q) ? q : 128)));
  return min + ((safe - 1) / 254) * (max - min);
}

/** Encode a mascot-local brush stamp into a compact quantized 7-integer tuple. */
export function encodeClaySculptOp(input: {
  tool: ClayBrushTool;
  x: number;
  y: number;
  z: number;
  radius: number;
  strength: number;
  symmetry?: boolean;
}): ClaySculptOp {
  return [
    CLAY_BRUSH_TOOL_CODES[input.tool],
    quantizeCoord(input.x),
    quantizeCoord(input.y),
    quantizeCoord(input.z),
    quantizeRange(input.radius, BRUSH_MIN_RADIUS, BRUSH_MAX_RADIUS),
    quantizeRange(input.strength, BRUSH_MIN_STRENGTH, BRUSH_MAX_STRENGTH),
    input.symmetry ? 1 : 0,
  ];
}

/** Decode a quantized 7-integer `ClaySculptOp` back into mascot-local brush parameters. */
export function decodeClaySculptOp(op: ClaySculptOp): DecodedClaySculptOp {
  const toolCode = Math.max(0, Math.min(CODE_TO_CLAY_BRUSH_TOOL.length - 1, Math.round(op[0])));
  return {
    tool: CODE_TO_CLAY_BRUSH_TOOL[toolCode] ?? 'push',
    x: dequantizeCoord(op[1]),
    y: dequantizeCoord(op[2]),
    z: dequantizeCoord(op[3]),
    radius: dequantizeRange(op[4], BRUSH_MIN_RADIUS, BRUSH_MAX_RADIUS),
    strength: dequantizeRange(op[5], BRUSH_MIN_STRENGTH, BRUSH_MAX_STRENGTH),
    symmetry: op[6] === 1,
  };
}

/** Strict runtime validator for a single `ClaySculptOp` tuple. */
export function isValidClaySculptOp(raw: unknown): raw is ClaySculptOp {
  if (!Array.isArray(raw) || raw.length !== 7) return false;
  for (let i = 0; i < 7; i += 1) {
    if (typeof raw[i] !== 'number' || !Number.isInteger(raw[i])) return false;
  }
  const [tool, x, y, z, radius, strength, sym] = raw as number[];
  return (
    tool >= 0 &&
    tool <= 3 &&
    x >= 0 &&
    x <= 255 &&
    y >= 0 &&
    y <= 255 &&
    z >= 0 &&
    z <= 255 &&
    radius >= 1 &&
    radius <= 255 &&
    strength >= 1 &&
    strength <= 255 &&
    (sym === 0 || sym === 1)
  );
}

/** Sanitize an untrusted array of sculpt ops into bounded valid `ClaySculptOp[]`. */
export function sanitizeClaySculptOps(raw: unknown, maxOps = MAX_SCULPT_OPS): ClaySculptOp[] {
  if (!Array.isArray(raw)) return [];
  const cap = Math.max(0, Math.min(MAX_SCULPT_OPS, maxOps));
  const out: ClaySculptOp[] = [];
  for (const item of raw) {
    if (out.length >= cap) break;
    if (isValidClaySculptOp(item)) {
      out.push([item[0], item[1], item[2], item[3], item[4], item[5], item[6]]);
    }
  }
  return out;
}
