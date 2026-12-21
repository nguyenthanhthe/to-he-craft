/**
 * Pixel-calibrated accessory anchors, figurine placement math and tactile sculpt guides
 * (`src/game/engine/accessoryAnchors.ts`).
 *
 * Pure, DOM-free geometry shared by the Canvas renderer (`claySpriteRenderer.ts`), pointer
 * hit-testing in the UI and Node unit tests.
 *
 * Coordinate system ("figurine box space"): the square clay sprite drawn with side `size`,
 * origin at the sprite centre, x → right, y → down, both spanning `-0.5..0.5`.
 *
 * Every number below was measured from the cleaned `public/game-art/clay-*.webp` and
 * `acc-*.webp` alpha silhouettes by `scripts/clean-game-sprites.py` (crown top inside the head
 * column, pupil centroids, face band, flank profile) and solved so that:
 *  - hats (`nonla`, `hanbok`, `beret`, `ushanka`) perch with their bottom rim at/above the crown
 *    and their lowest pixel inside the face column stays ≥ 0.012 above the brow line
 *    (`faceTop`) → hats never cover eyes, face or mouth;
 *  - `sensu` tucks its handle rivet just inside the right flank on the `behind` layer, ≤ 24% of
 *    the fan hidden by the body so the figurine stays the hero;
 *  - `lantern` hangs on the `front` layer fully OUTSIDE the clay silhouette (dilated by 0.03).
 */
import type { AccessoryId, FigurineDNA, FolkBaseId } from '@/atelier/engine/figurineDna';

export type AnchoredAccessoryId = Exclude<AccessoryId, 'none'>;
export type AccessoryLayer = 'behind' | 'front';

export interface CanvasRectLike {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoxBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface AccessoryAnchorSpec {
  /** Socket x in figurine box space: where the accessory pivot lands. */
  x: number;
  /** Socket y in figurine box space (hats: just above the crown top). */
  y: number;
  /** Accessory sprite side length as a fraction of the figurine box (accessory sprites are square). */
  scale: number;
  /** Tilt in radians around the pivot (negative = counter-clockwise). */
  rotation: number;
  /** Pivot inside the accessory sprite, normalised 0..1 (hats: bottom-rim centre, lantern: hook, fan: rivet). */
  pivotX: number;
  pivotY: number;
  /** `behind` renders before the clay sprite, `front` after it. */
  layer: AccessoryLayer;
  /** Directional soft contact-shadow strength 0..1 (cast onto forehead / body / tray). */
  shadow: number;
  /** Warm amber glow strength 0..1 (lantern). */
  glow: number;
}

export interface MascotSilhouette {
  /** Topmost clay pixel inside the head column (ear tips / crest / crown). */
  crownTop: number;
  /** Skull crown top where hats seat snugly (below ear/horn tips). */
  skullTop: number;
  /** Mean pupil centroid y. */
  eyeY: number;
  /** Protected face band: brow line → mouth/chin, and head column left/right. */
  faceTop: number;
  faceBottom: number;
  faceLeft: number;
  faceRight: number;
  /** Crimson "tò te" whistle centroid on the bamboo stick (tap target + soundwave origin). */
  whistleX: number;
  whistleY: number;
  /** Clay + bamboo-stick alpha bounding box. */
  body: BoxBounds;
}

/** Measured silhouettes of the 10 cleaned clay mascots (figurine box space). */
export const MASCOT_SILHOUETTES: Record<FolkBaseId, MascotSilhouette> = {
  carp: { crownTop: -0.463, skullTop: -0.443, eyeY: -0.358, faceTop: -0.386, faceBottom: -0.273, faceLeft: -0.18, faceRight: 0.18, whistleX: 0.013, whistleY: 0.357, body: { minX: -0.22, minY: -0.463, maxX: 0.218, maxY: 0.461 } },
  lotus: { crownTop: -0.463, skullTop: -0.36, eyeY: -0.201, faceTop: -0.233, faceBottom: -0.116, faceLeft: -0.183, faceRight: 0.177, whistleX: 0.047, whistleY: 0.32, body: { minX: -0.329, minY: -0.463, maxX: 0.327, maxY: 0.461 } },
  dragon: { crownTop: -0.464, skullTop: -0.409, eyeY: -0.236, faceTop: -0.269, faceBottom: -0.151, faceLeft: -0.253, faceRight: 0.069, whistleX: -0.034, whistleY: 0.366, body: { minX: -0.236, minY: -0.463, maxX: 0.234, maxY: 0.461 } },
  cat: { crownTop: -0.464, skullTop: -0.423, eyeY: -0.286, faceTop: -0.321, faceBottom: -0.201, faceLeft: -0.183, faceRight: 0.173, whistleX: 0.016, whistleY: 0.27, body: { minX: -0.266, minY: -0.464, maxX: 0.264, maxY: 0.461 } },
  dragonfly: { crownTop: -0.407, skullTop: -0.405, eyeY: -0.341, faceTop: -0.381, faceBottom: -0.256, faceLeft: -0.13, faceRight: 0.125, whistleX: 0.029, whistleY: 0.311, body: { minX: -0.461, minY: -0.464, maxX: 0.459, maxY: 0.461 } },
  rabbit: { crownTop: -0.463, skullTop: -0.3, eyeY: -0.178, faceTop: -0.208, faceBottom: -0.093, faceLeft: -0.166, faceRight: 0.164, whistleX: 0.041, whistleY: 0.356, body: { minX: -0.152, minY: -0.463, maxX: 0.15, maxY: 0.461 } },
  phoenix: { crownTop: -0.464, skullTop: -0.444, eyeY: -0.344, faceTop: -0.364, faceBottom: -0.259, faceLeft: -0.079, faceRight: 0.078, whistleX: 0.047, whistleY: 0.36, body: { minX: -0.282, minY: -0.464, maxX: 0.28, maxY: 0.461 } },
  buffalo: { crownTop: -0.463, skullTop: -0.393, eyeY: -0.28, faceTop: -0.307, faceBottom: -0.195, faceLeft: -0.169, faceRight: 0.159, whistleX: 0.006, whistleY: 0.337, body: { minX: -0.205, minY: -0.463, maxX: 0.204, maxY: 0.461 } },
  teu: { crownTop: -0.464, skullTop: -0.444, eyeY: -0.335, faceTop: -0.358, faceBottom: -0.25, faceLeft: -0.114, faceRight: 0.114, whistleX: 0.048, whistleY: 0.329, body: { minX: -0.241, minY: -0.464, maxX: 0.241, maxY: 0.461 } },
  monkey: { crownTop: -0.463, skullTop: -0.441, eyeY: -0.32, faceTop: -0.342, faceBottom: -0.235, faceLeft: -0.095, faceRight: 0.095, whistleX: 0.033, whistleY: 0.168, body: { minX: -0.182, minY: -0.461, maxX: 0.18, maxY: 0.459 } },
};

/** Opaque content bbox of each accessory sprite (normalised 0..1 of the square sprite). */
export const ACCESSORY_SPRITE_BOUNDS: Record<AnchoredAccessoryId, BoxBounds> = {
  nonla: { minX: 0.0375, minY: 0.2094, maxX: 0.9594, maxY: 0.7875 },
  hanbok: { minX: 0.0375, minY: 0.1688, maxX: 0.9594, maxY: 0.825 },
  sensu: { minX: 0.0375, minY: 0.1938, maxX: 0.9594, maxY: 0.8031 },
  beret: { minX: 0.0375, minY: 0.2, maxX: 0.9594, maxY: 0.7969 },
  lantern: { minX: 0.2344, minY: 0.0375, maxX: 0.7625, maxY: 0.9594 },
  ushanka: { minX: 0.0906, minY: 0.0375, maxX: 0.9062, maxY: 0.9594 },
};

export const ANCHORED_ACCESSORY_IDS: readonly AnchoredAccessoryId[] = [
  'nonla',
  'sensu',
  'beret',
  'hanbok',
  'lantern',
  'ushanka',
];

/** 60 pixel-calibrated mascot × accessory anchors (10 mascots × 6 accessories). */
export const MASCOT_ACCESSORY_ANCHORS: Record<
  FolkBaseId,
  Record<AnchoredAccessoryId, AccessoryAnchorSpec>
> = {
  carp: {
    nonla: { x: -0.001, y: -0.422, scale: 0.34, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.182, y: -0.16, scale: 0.38, rotation: 0.5, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.001, y: -0.426, scale: 0.269, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.001, y: -0.426, scale: 0.199, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.24, y: -0.11, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.001, y: -0.418, scale: 0.347, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  lotus: {
    nonla: { x: -0.004, y: -0.314, scale: 0.477, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.29, y: -0.21, scale: 0.38, rotation: 0.5, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.004, y: -0.326, scale: 0.42, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.004, y: -0.324, scale: 0.31, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: -0.128, y: 0.13, scale: 0.3, rotation: 0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.004, y: -0.308, scale: 0.539, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  dragon: {
    nonla: { x: -0.093, y: -0.333, scale: 0.477, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.204, y: -0.04, scale: 0.38, rotation: 0.5, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.093, y: -0.339, scale: 0.395, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.093, y: -0.339, scale: 0.291, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.152, y: 0.13, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.093, y: -0.329, scale: 0.509, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  cat: {
    nonla: { x: -0.007, y: -0.371, scale: 0.477, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.206, y: 0, scale: 0.38, rotation: 0.66, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.007, y: -0.381, scale: 0.42, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.007, y: -0.381, scale: 0.31, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.344, y: -0.1, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.007, y: -0.363, scale: 0.539, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  dragonfly: {
    nonla: { x: -0.003, y: -0.387, scale: 0.24, rotation: -0.03, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.338, y: 0.03, scale: 0.38, rotation: 0.66, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.003, y: -0.386, scale: 0.19, rotation: -0.07, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.003, y: -0.384, scale: 0.19, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.16, y: 0.09, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.003, y: -0.386, scale: 0.245, rotation: -0.02, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  rabbit: {
    nonla: { x: -0.001, y: -0.254, scale: 0.396, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.116, y: 0.12, scale: 0.38, rotation: 0.66, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.001, y: -0.26, scale: 0.314, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.001, y: -0.262, scale: 0.231, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.24, y: -0.1, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.001, y: -0.25, scale: 0.404, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  phoenix: {
    nonla: { x: -0.001, y: -0.416, scale: 0.234, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.241, y: -0.26, scale: 0.38, rotation: 0.5, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.001, y: -0.418, scale: 0.185, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.001, y: -0.42, scale: 0.19, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.216, y: -0.11, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.001, y: -0.414, scale: 0.239, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  buffalo: {
    nonla: { x: -0.006, y: -0.347, scale: 0.477, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.157, y: -0.08, scale: 0.38, rotation: 0.5, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.006, y: -0.355, scale: 0.408, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.006, y: -0.355, scale: 0.301, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.128, y: 0.08, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.006, y: -0.341, scale: 0.526, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  teu: {
    nonla: { x: -0.001, y: -0.416, scale: 0.359, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.211, y: -0.07, scale: 0.38, rotation: 0.5, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.001, y: -0.418, scale: 0.284, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.001, y: -0.422, scale: 0.209, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.216, y: 0.05, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.001, y: -0.41, scale: 0.366, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
  monkey: {
    nonla: { x: -0.001, y: -0.403, scale: 0.301, rotation: -0.06, pivotX: 0.498, pivotY: 0.755, layer: 'front', shadow: 0.55, glow: 0 },
    sensu: { x: 0.145, y: -0.24, scale: 0.38, rotation: 0.66, pivotX: 0.5, pivotY: 0.783, layer: 'behind', shadow: 0.35, glow: 0 },
    beret: { x: -0.001, y: -0.407, scale: 0.238, rotation: -0.14, pivotX: 0.498, pivotY: 0.775, layer: 'front', shadow: 0.52, glow: 0 },
    hanbok: { x: -0.001, y: -0.409, scale: 0.19, rotation: 0, pivotX: 0.498, pivotY: 0.825, layer: 'front', shadow: 0.44, glow: 0 },
    lantern: { x: 0.264, y: -0.1, scale: 0.3, rotation: -0.06, pivotX: 0.5, pivotY: 0.037, layer: 'front', shadow: 0.3, glow: 0.95 },
    ushanka: { x: -0.001, y: -0.401, scale: 0.307, rotation: -0.04, pivotX: 0.535, pivotY: 0.505, layer: 'front', shadow: 0.56, glow: 0 },
  },
};

/** Anchor for a mascot × accessory pair (`null` for `'none'` or unknown ids). */
export function getAccessoryAnchor(
  baseId: FolkBaseId,
  accId: AccessoryId | null | undefined,
): AccessoryAnchorSpec | null {
  if (!accId || accId === 'none') return null;
  return MASCOT_ACCESSORY_ANCHORS[baseId]?.[accId] ?? null;
}

/** Map an accessory-sprite local point (0..1) to figurine box space through its anchor. */
export function accessoryLocalToBox(
  spec: AccessoryAnchorSpec,
  u: number,
  v: number,
): { x: number; y: number } {
  const lx = (u - spec.pivotX) * spec.scale;
  const ly = (v - spec.pivotY) * spec.scale;
  const c = Math.cos(spec.rotation);
  const s = Math.sin(spec.rotation);
  return { x: spec.x + lx * c - ly * s, y: spec.y + lx * s + ly * c };
}

/** Rotated footprint bounds of a placed accessory's opaque content (figurine box space). */
export function getAccessoryFootprintBounds(
  baseId: FolkBaseId,
  accId: AccessoryId | null | undefined,
): BoxBounds | null {
  const spec = getAccessoryAnchor(baseId, accId);
  if (!spec || !accId || accId === 'none') return null;
  const sb = ACCESSORY_SPRITE_BOUNDS[accId];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [u, v] of [
    [sb.minX, sb.minY],
    [sb.maxX, sb.minY],
    [sb.minX, sb.maxY],
    [sb.maxX, sb.maxY],
  ] as const) {
    const p = accessoryLocalToBox(spec, u, v);
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

/** Horizontal / vertical clay squash factors exactly as applied by the renderer. */
export function getSquashScale(squash: number | undefined): { sx: number; sy: number } {
  const safe = Number.isFinite(squash) ? Math.max(-30, Math.min(30, squash as number)) : 0;
  const sx = 1 + (safe / 100) * 0.42;
  return { sx, sy: 1 / Math.sqrt(sx) };
}

/** Union of the clay body and every listed accessory footprint, in figurine box space. */
export function computeFigureBounds(
  baseId: FolkBaseId,
  accIds: ReadonlyArray<AccessoryId | null | undefined> = [],
  squash = 0,
): BoxBounds {
  const body = MASCOT_SILHOUETTES[baseId]?.body ?? MASCOT_SILHOUETTES.carp.body;
  let { minX, minY, maxX, maxY } = body;
  const seen = new Set<string>();
  for (const id of accIds) {
    if (!id || id === 'none' || seen.has(id)) continue;
    seen.add(id);
    const fb = getAccessoryFootprintBounds(baseId, id);
    if (!fb) continue;
    minX = Math.min(minX, fb.minX);
    minY = Math.min(minY, fb.minY);
    maxX = Math.max(maxX, fb.maxX);
    maxY = Math.max(maxY, fb.maxY);
  }
  const { sx, sy } = getSquashScale(squash);
  return { minX: minX * sx, minY: minY * sy, maxX: maxX * sx, maxY: maxY * sy };
}

export interface FigurinePlacement {
  /** Canvas position of the figurine box centre. */
  cx: number;
  cy: number;
  /** Canvas side length of the figurine box. */
  size: number;
  bounds: BoxBounds;
}

/** Fraction of the rect the figurine + accessories union may fill. */
export const FIGURINE_FIT_FILL = 0.94;

/**
 * Fit the clay figurine (plus the listed accessories) inside `rect`, centred on the union so
 * tall hats and side lanterns never get clipped by the canvas edge.
 */
export function computeFigurinePlacement(
  rect: CanvasRectLike,
  baseId: FolkBaseId,
  accIds: ReadonlyArray<AccessoryId | null | undefined> = [],
  squash = 0,
): FigurinePlacement {
  return placeFigureBounds(rect, computeFigureBounds(baseId, accIds, squash));
}

/** Fit an arbitrary figurine-box-space bounds union inside `rect` (used for smooth tweening). */
export function placeFigureBounds(rect: CanvasRectLike, b: BoxBounds): FigurinePlacement {
  const bw = Math.max(0.2, b.maxX - b.minX);
  const bh = Math.max(0.2, b.maxY - b.minY);
  const w = Math.max(1, rect.w);
  const h = Math.max(1, rect.h);
  const size = Math.min((w * FIGURINE_FIT_FILL) / bw, (h * FIGURINE_FIT_FILL) / bh, Math.min(w, h) * 1.02);
  return {
    cx: rect.x + w * 0.5 - ((b.minX + b.maxX) * 0.5) * size,
    cy: rect.y + h * 0.5 - ((b.minY + b.maxY) * 0.5) * size,
    size,
    bounds: b,
  };
}

/** Box-space → canvas mapping for a placement (applies the clay squash around the box centre). */
export function boxToCanvas(
  placement: FigurinePlacement,
  x: number,
  y: number,
  squash = 0,
): { x: number; y: number } {
  const { sx, sy } = getSquashScale(squash);
  return { x: placement.cx + x * placement.size * sx, y: placement.cy + y * placement.size * sy };
}

export interface AccessorySocketCanvas {
  /** Canvas position of the calibrated socket (where the accessory pivot snaps). */
  x: number;
  y: number;
  rotation: number;
  /** Rendered accessory sprite side length in canvas px. */
  drawWidth: number;
  /** Suggested magnetic snap radius in canvas px. */
  snapRadius: number;
  layer: AccessoryLayer;
  placement: FigurinePlacement;
}

/**
 * Exact canvas socket for dragging `accId` onto the current figurine — matches the renderer's
 * placement (`[dna.accId, accId]` union + squash), so magnetic snapping lines up pixel-perfectly.
 */
export function computeAccessorySocketCanvasPos(
  rect: CanvasRectLike,
  baseId: FolkBaseId,
  accId: AccessoryId,
  dna: Pick<FigurineDNA, 'accId' | 'squash'>,
): AccessorySocketCanvas | null {
  const spec = getAccessoryAnchor(baseId, accId);
  if (!spec) return null;
  const placement = computeFigurinePlacement(rect, baseId, [dna.accId, accId], dna.squash);
  const p = boxToCanvas(placement, spec.x, spec.y, dna.squash);
  const drawWidth = spec.scale * placement.size;
  return {
    x: p.x,
    y: p.y,
    rotation: spec.rotation,
    drawWidth,
    snapRadius: Math.max(30, drawWidth * 0.42),
    layer: spec.layer,
    placement,
  };
}

/** Groove-box (bamboo-comb carving area) in figurine box space; grooves are quantised 0..255 inside it. */
export const GROOVE_BOX = { x: -0.27, y: -0.281, size: 0.54 } as const;

/** Canvas position + tap radius of the figurine's crimson whistle (same placement as the renderer). */
export function getFigurineWhistleCanvasPos(
  rect: CanvasRectLike,
  dna: Pick<FigurineDNA, 'baseId' | 'accId' | 'squash'>,
): { x: number; y: number; radius: number } {
  const sil = MASCOT_SILHOUETTES[dna.baseId] ?? MASCOT_SILHOUETTES.carp;
  const placement = computeFigurinePlacement(rect, dna.baseId, [dna.accId], dna.squash);
  const p = boxToCanvas(placement, sil.whistleX, sil.whistleY, dna.squash);
  return { x: p.x, y: p.y, radius: Math.max(26, placement.size * 0.09) };
}

/** Canvas rect of the carving box so pointer → `normalizeGrooveStroke` matches the renderer 1:1. */
export function computeGrooveBoxCanvasRect(
  rect: CanvasRectLike,
  baseId: FolkBaseId,
  dna: Pick<FigurineDNA, 'accId' | 'squash'>,
): CanvasRectLike {
  const placement = computeFigurinePlacement(rect, baseId, [dna.accId], dna.squash);
  const { sx, sy } = getSquashScale(dna.squash);
  return {
    x: placement.cx + GROOVE_BOX.x * placement.size * sx,
    y: placement.cy + GROOVE_BOX.y * placement.size * sy,
    w: GROOVE_BOX.size * placement.size * sx,
    h: GROOVE_BOX.size * placement.size * sy,
  };
}

// ----------------------------------------------------------------------------- sculpt guides

export type SculptGestureKind = 'pull' | 'trace' | 'spread' | 'round';

export interface MascotSculptStroke {
  id: string;
  kind: SculptGestureKind;
  /** Guide path, start → end, in figurine box space (`-0.5..0.5`). */
  points: ReadonlyArray<readonly [number, number]>;
  /** Elastic clay-pull radius around the start point (box units). */
  radius: number;
}

export interface MascotSculptGuide {
  strokes: readonly MascotSculptStroke[];
  /** Key into `GameUiStringsV6.sculptGestureHints` (the mascot id). */
  accentHintKey: string;
}

/** Multi-stage tactile sculpting strokes per mascot (3–4 stages matching `MASCOT_SCULPT_RECIPES`) for 2D fallback mode. */
export const MASCOT_SCULPT_GUIDES: Record<FolkBaseId, MascotSculptGuide> = {
  carp: {
    accentHintKey: 'carp',
    strokes: [
      { id: 'carp-body', kind: 'round', radius: 0.08, points: [[0, 0.14], [0, -0.06], [0, -0.28]] },
      { id: 'carp-tail', kind: 'pull', radius: 0.09, points: [[0, 0.13], [0.015, 0.21], [0, 0.29]] },
      { id: 'carp-fins', kind: 'spread', radius: 0.07, points: [[-0.18, -0.05], [0, -0.08], [0.18, -0.05]] },
      { id: 'carp-face', kind: 'trace', radius: 0.06, points: [[-0.10, -0.34], [0, -0.30], [0.10, -0.34]] },
    ],
  },
  lotus: {
    accentHintKey: 'lotus',
    strokes: [
      { id: 'lotus-pod', kind: 'round', radius: 0.08, points: [[0, 0.05], [0, -0.10], [0, -0.24]] },
      { id: 'lotus-petals', kind: 'spread', radius: 0.09, points: [[-0.28, -0.16], [0, -0.20], [0.28, -0.16]] },
      { id: 'lotus-face', kind: 'trace', radius: 0.06, points: [[-0.10, -0.20], [0, -0.14], [0.10, -0.20]] },
    ],
  },
  dragon: {
    accentHintKey: 'dragon',
    strokes: [
      { id: 'dragon-body', kind: 'trace', radius: 0.07, points: [[-0.06, 0.04], [-0.02, -0.12], [-0.09, -0.28]] },
      { id: 'dragon-tail', kind: 'pull', radius: 0.08, points: [[0.02, 0.12], [0.14, 0.10], [0.20, -0.02]] },
      { id: 'dragon-crest', kind: 'pull', radius: 0.07, points: [[-0.09, -0.36], [-0.09, -0.45]] },
      { id: 'dragon-face', kind: 'trace', radius: 0.06, points: [[-0.18, -0.24], [-0.08, -0.18], [0.02, -0.24]] },
    ],
  },
  cat: {
    accentHintKey: 'cat',
    strokes: [
      { id: 'cat-body', kind: 'round', radius: 0.08, points: [[0, 0.12], [0, -0.08], [0, -0.28]] },
      { id: 'cat-ears', kind: 'pull', radius: 0.06, points: [[-0.12, -0.36], [-0.14, -0.45], [0.14, -0.45]] },
      { id: 'cat-paws-tail', kind: 'spread', radius: 0.07, points: [[-0.20, -0.08], [0, -0.06], [0.20, 0.02]] },
      { id: 'cat-face', kind: 'trace', radius: 0.06, points: [[-0.12, -0.28], [0, -0.22], [0.12, -0.28]] },
    ],
  },
  dragonfly: {
    accentHintKey: 'dragonfly',
    strokes: [
      { id: 'dragonfly-body', kind: 'trace', radius: 0.07, points: [[0, 0.22], [0, -0.06], [0, -0.34]] },
      { id: 'dragonfly-wings', kind: 'spread', radius: 0.08, points: [[-0.40, -0.28], [0, -0.26], [0.40, -0.28]] },
      { id: 'dragonfly-face', kind: 'trace', radius: 0.06, points: [[-0.10, -0.34], [0, -0.28], [0.10, -0.34]] },
    ],
  },
  rabbit: {
    accentHintKey: 'rabbit',
    strokes: [
      { id: 'rabbit-body', kind: 'round', radius: 0.08, points: [[0, 0.14], [0, -0.04], [0, -0.22]] },
      { id: 'rabbit-ears', kind: 'pull', radius: 0.06, points: [[-0.07, -0.28], [-0.08, -0.45], [0.08, -0.45]] },
      { id: 'rabbit-face', kind: 'trace', radius: 0.06, points: [[-0.10, -0.18], [0, -0.12], [0.10, -0.18]] },
    ],
  },
  phoenix: {
    accentHintKey: 'phoenix',
    strokes: [
      { id: 'phoenix-body', kind: 'round', radius: 0.07, points: [[0, 0.04], [0, -0.14], [0, -0.32]] },
      { id: 'phoenix-wings', kind: 'spread', radius: 0.08, points: [[-0.24, -0.16], [0, -0.12], [0.24, -0.16]] },
      { id: 'phoenix-plumes', kind: 'pull', radius: 0.08, points: [[0, -0.02], [0.08, 0.08], [0.04, 0.18], [-0.04, 0.24]] },
      { id: 'phoenix-face', kind: 'trace', radius: 0.05, points: [[-0.07, -0.34], [0, -0.28], [0.07, -0.34]] },
    ],
  },
  buffalo: {
    accentHintKey: 'buffalo',
    strokes: [
      { id: 'buffalo-body', kind: 'round', radius: 0.08, points: [[0, 0.12], [0, -0.08], [0, -0.28]] },
      { id: 'buffalo-horns', kind: 'spread', radius: 0.06, points: [[-0.17, -0.44], [0, -0.36], [0.17, -0.44]] },
      { id: 'buffalo-face', kind: 'trace', radius: 0.06, points: [[-0.12, -0.28], [0, -0.20], [0.12, -0.28]] },
    ],
  },
  teu: {
    accentHintKey: 'teu',
    strokes: [
      { id: 'teu-body', kind: 'round', radius: 0.08, points: [[0, 0.14], [0, -0.08], [0, -0.32]] },
      { id: 'teu-arms', kind: 'spread', radius: 0.07, points: [[-0.22, -0.08], [0, -0.08], [0.22, -0.08]] },
      { id: 'teu-buns', kind: 'pull', radius: 0.05, points: [[-0.14, -0.42], [0, -0.44], [0.14, -0.42]] },
      { id: 'teu-face', kind: 'trace', radius: 0.06, points: [[-0.10, -0.32], [0, -0.25], [0.10, -0.32]] },
    ],
  },
  monkey: {
    accentHintKey: 'monkey',
    strokes: [
      { id: 'monkey-body', kind: 'round', radius: 0.07, points: [[0, 0.10], [0, -0.10], [0, -0.32]] },
      { id: 'monkey-arms-staff', kind: 'pull', radius: 0.06, points: [[0.14, 0.02], [0.18, -0.14], [0.16, -0.28]] },
      { id: 'monkey-ears-circlet', kind: 'trace', radius: 0.05, points: [[-0.10, -0.37], [0, -0.395], [0.10, -0.37]] },
      { id: 'monkey-face', kind: 'trace', radius: 0.05, points: [[-0.08, -0.32], [0, -0.25], [0.08, -0.32]] },
    ],
  },
};

/** Canvas polyline of a sculpt guide stroke (uses the same placement as the renderer). */
export function getSculptStrokeCanvasPoints(
  rect: CanvasRectLike,
  baseId: FolkBaseId,
  strokeIndex: number,
  dna?: Pick<FigurineDNA, 'accId' | 'squash'>,
): Array<{ x: number; y: number }> {
  const guide = MASCOT_SCULPT_GUIDES[baseId] ?? MASCOT_SCULPT_GUIDES.carp;
  const maxIdx = Math.max(0, guide.strokes.length - 1);
  const stroke = guide.strokes[Math.max(0, Math.min(maxIdx, Math.round(strokeIndex)))];
  const placement = computeFigurinePlacement(rect, baseId, [dna?.accId], dna?.squash ?? 0);
  return stroke.points.map(([x, y]) => boxToCanvas(placement, x, y, dna?.squash ?? 0));
}

/** Resample a polyline into `n` evenly spaced points. */
export function resamplePolyline(
  pts: ReadonlyArray<{ x: number; y: number }>,
  n: number,
): Array<{ x: number; y: number }> {
  if (pts.length === 0) return [];
  if (pts.length === 1 || n <= 1) return Array.from({ length: Math.max(1, n) }, () => ({ ...pts[0] }));
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    seg.push(d);
    total += d;
  }
  const out: Array<{ x: number; y: number }> = [];
  for (let k = 0; k < n; k += 1) {
    let t = (k / (n - 1)) * total;
    let i = 0;
    while (i < seg.length - 1 && t > seg[i]) {
      t -= seg[i];
      i += 1;
    }
    const f = seg[i] > 1e-9 ? Math.min(1, t / seg[i]) : 0;
    out.push({
      x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
      y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
    });
  }
  return out;
}

export interface SculptGestureScore {
  /** Accuracy for `recordSculptStroke` (0.4..1). */
  accuracy: number;
  /** Fraction of the guide path covered by the gesture (0..1). */
  coverage: number;
  /** Furthest guide progress reached in order (0..1) — drives the live elastic stretch. */
  progress: number;
  /** Gesture counts as a completed stroke. */
  complete: boolean;
}

/**
 * Score a pointer gesture (canvas px samples) against an arbitrary canvas-space guide polyline
 * (such as 3D-projected anatomical guide paths from `ToHe3DStudio`).
 */
export function evaluateSculptGestureAgainstPoints(
  guidePts: ReadonlyArray<{ x: number; y: number }>,
  samples: ReadonlyArray<{ x: number; y: number }>,
  tolerancePx: number,
): SculptGestureScore {
  const tol = Math.max(18, Number.isFinite(tolerancePx) ? tolerancePx : 28);
  const clean = samples.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (clean.length < 2 || guidePts.length < 2) {
    return { accuracy: 0.4, coverage: 0, progress: 0, complete: false };
  }
  const guide = resamplePolyline(guidePts, 24);
  const minDist = (p: { x: number; y: number }, set: ReadonlyArray<{ x: number; y: number }>) => {
    let best = Infinity;
    for (const q of set) best = Math.min(best, Math.hypot(p.x - q.x, p.y - q.y));
    return best;
  };
  let covered = 0;
  let progressIdx = -1;
  for (let i = 0; i < guide.length; i += 1) {
    if (minDist(guide[i], clean) <= tol) {
      covered += 1;
      if (progressIdx === i - 1 || i === 0 || progressIdx >= i - 3) progressIdx = i;
    }
  }
  const coverage = covered / guide.length;
  let dev = 0;
  for (const p of clean) dev += Math.min(2, minDist(p, guide) / tol);
  dev /= clean.length;
  const g0 = guide[0];
  const g1 = guide[guide.length - 1];
  const s0 = clean[0];
  const dirOk = Math.hypot(s0.x - g0.x, s0.y - g0.y) <= Math.hypot(s0.x - g1.x, s0.y - g1.y) + tol * 0.5;
  const raw = (0.3 + 0.7 * coverage - 0.25 * Math.max(0, dev - 0.45)) * (dirOk ? 1 : 0.82);
  const progress = Math.max(0, progressIdx) / (guide.length - 1);
  return {
    accuracy: Math.max(0.4, Math.min(1, raw)),
    coverage,
    progress: progressIdx < 0 ? 0 : progress,
    complete: coverage >= 0.68 && dirOk,
  };
}

/**
 * Score a pointer gesture (canvas px samples) against a mascot sculpt guide stroke.
 * Tolerant for small hands: 9% of the figurine box counts as "on the guide".
 */
export function evaluateSculptGesture(
  rect: CanvasRectLike,
  baseId: FolkBaseId,
  strokeIndex: number,
  samples: ReadonlyArray<{ x: number; y: number }>,
  dna?: Pick<FigurineDNA, 'accId' | 'squash'>,
): SculptGestureScore {
  const guidePts = getSculptStrokeCanvasPoints(rect, baseId, strokeIndex, dna);
  const placement = computeFigurinePlacement(rect, baseId, [dna?.accId], dna?.squash ?? 0);
  const tol = Math.max(18, placement.size * 0.09);
  return evaluateSculptGestureAgainstPoints(guidePts, samples, tol);
}
