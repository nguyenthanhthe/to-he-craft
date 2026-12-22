/**
 * Procedural PBR Rice-Dough Clay, Bamboo, Woven Tray & Straw Materials for the 3D Tò He Studio.
 * Zero external texture downloads — generated deterministically via offscreen CanvasTextures
 * so every figurine shares one unified tactile hand-sculpted material world.
 */
import * as THREE from 'three';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { getPigmentMeta, mixPigments } from '@/atelier/engine/pigmentRecipes';

export interface ClayMaterialSet {
  primary: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshPhysicalMaterial;
  cream: THREE.MeshPhysicalMaterial;
  blush: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshStandardMaterial;
  crimson: THREE.MeshPhysicalMaterial;
  jade: THREE.MeshPhysicalMaterial;
  navy: THREE.MeshPhysicalMaterial;
  charcoal: THREE.MeshPhysicalMaterial;
  eye: THREE.MeshPhysicalMaterial;
  bamboo: THREE.MeshStandardMaterial;
  straw: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  fur: THREE.MeshStandardMaterial;
  paper: THREE.MeshStandardMaterial;
  setTransmissionEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

const CLAY_MAP_SIZE = 512;
const MARBLED_ALBEDO_SIZE = 512;

let cachedClayNormal: THREE.CanvasTexture | null = null;
let cachedClayRoughness: THREE.CanvasTexture | null = null;
let cachedClayHeightField: Float32Array | null = null;
let cachedBambooTex: THREE.CanvasTexture | null = null;
let cachedWovenTrayTex: THREE.CanvasTexture | null = null;
let cachedStrawTex: THREE.CanvasTexture | null = null;
let cachedWoodTex: THREE.CanvasTexture | null = null;

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shared deterministic 512×512 tileable rice-dough heightfield:
 * combines hand-kneaded thumb ripples, soft rolling undulations, and fine rice-flour micro-grain.
 */
function getClayHeightField(): Float32Array {
  if (cachedClayHeightField) return cachedClayHeightField;
  const size = CLAY_MAP_SIZE;
  const field = new Float32Array(size * size);
  const rnd = mulberry(42071);

  // Subtle broad organic kneading undulations (toroidally periodic)
  const twoPi = Math.PI * 2;
  for (let y = 0; y < size; y += 1) {
    const v = (y / size) * twoPi;
    const row = y * size;
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * twoPi;
      const wave =
        Math.sin(u * 2 + Math.cos(v * 2) * 0.7) * 0.09 +
        Math.cos(v * 3 - Math.sin(u * 2) * 0.6) * 0.07 +
        Math.sin((u + v) * 4) * 0.04;
      field[row + x] = 0.5 + wave;
    }
  }

  // Soft hand-kneaded thumb dimples & pressed mounds (wrapped toroidally)
  for (let i = 0; i < 68; i += 1) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const r = 18 + rnd() * 44;
    const r2 = r * r;
    const amp = (rnd() > 0.45 ? 1 : -1) * (0.08 + rnd() * 0.14);
    const minY = Math.floor(cy - r);
    const maxY = Math.ceil(cy + r);
    const minX = Math.floor(cx - r);
    const maxX = Math.ceil(cx + r);
    for (let py = minY; py <= maxY; py += 1) {
      const dy = py - cy;
      const dy2 = dy * dy;
      const wy = ((py % size) + size) % size;
      const row = wy * size;
      for (let px = minX; px <= maxX; px += 1) {
        const dx = px - cx;
        const d2 = dx * dx + dy2;
        if (d2 >= r2) continue;
        const f = 1 - Math.sqrt(d2) / r;
        const falloff = f * f * (3 - 2 * f);
        const wx = ((px % size) + size) % size;
        field[row + wx] += amp * falloff;
      }
    }
  }

  // Fine rice-flour micro-grain speckles (2×2 and 1×1 tactile dough stipple)
  for (let i = 0; i < 3600; i += 1) {
    const x = Math.floor(rnd() * size);
    const y = Math.floor(rnd() * size);
    const delta = (rnd() > 0.5 ? 1 : -1) * (0.05 + rnd() * 0.09);
    const span = rnd() > 0.65 ? 2 : 1;
    for (let dy = 0; dy < span; dy += 1) {
      const wy = (y + dy) % size;
      const row = wy * size;
      for (let dx = 0; dx < span; dx += 1) {
        const wx = (x + dx) % size;
        field[row + wx] += delta;
      }
    }
  }

  // Clamp to [0, 1]
  for (let i = 0; i < field.length; i += 1) {
    if (field[i] < 0) field[i] = 0;
    else if (field[i] > 1) field[i] = 1;
  }

  cachedClayHeightField = field;
  return field;
}

/** Cached 512×512 seamless procedural tangent-space normal map for tactile rice-dough grain. */
export function getClayNormalTexture(): THREE.CanvasTexture {
  if (cachedClayNormal) return cachedClayNormal;
  const size = CLAY_MAP_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const field = getClayHeightField();
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const strength = 2.6;
    for (let y = 0; y < size; y += 1) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const row = y * size;
      const rowM = ym * size;
      const rowP = yp * size;
      for (let x = 0; x < size; x += 1) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (field[row + xp] - field[row + xm]) * strength;
        const dy = (field[rowP + x] - field[rowM + x]) * strength;
        const nx = -dx;
        const ny = -dy;
        const nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        const idx = (row + x) * 4;
        data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedClayNormal = tex;
  return tex;
}

/** Cached 512×512 seamless procedural roughness map for organic specular breakup across clay. */
export function getClayRoughnessTexture(): THREE.CanvasTexture {
  if (cachedClayRoughness) return cachedClayRoughness;
  const size = CLAY_MAP_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const field = getClayHeightField();
    const rnd = mulberry(88217);
    const img = ctx.createImageData(size, size);
    const data = img.data;
    // Higher mounds (thumb-burnished) are slightly smoother (~0.72), flour crevices & speckles are more matte (~1.0)
    for (let i = 0; i < field.length; i += 1) {
      const h = field[i];
      const microNoise = (rnd() - 0.5) * 0.08;
      const roughVal = Math.max(0.72, Math.min(1.0, 0.96 - h * 0.22 + microNoise));
      const byte = Math.round(roughVal * 255);
      const idx = i * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedClayRoughness = tex;
  return tex;
}

/** Fibrous honey-bamboo shaft texture with subtle horizontal bamboo node rings. */
export function getBambooTexture(): THREE.CanvasTexture {
  if (cachedBambooTex) return cachedBambooTex;
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#C89B5B');
    grad.addColorStop(0.35, '#E4C185');
    grad.addColorStop(0.7, '#D4AA6B');
    grad.addColorStop(1, '#BA8B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const rnd = mulberry(11883);
    for (let x = 0; x < w; x += 2) {
      const a = 0.05 + rnd() * 0.09;
      ctx.fillStyle = rnd() > 0.5 ? `rgba(110,66,22,${a})` : `rgba(255,244,214,${a})`;
      ctx.fillRect(x, 0, 1 + rnd(), h);
    }
    // Subtle bamboo node bands
    for (const ny of [h * 0.34, h * 0.72]) {
      ctx.fillStyle = 'rgba(116, 70, 26, 0.35)';
      ctx.fillRect(0, ny, w, 4);
      ctx.fillStyle = 'rgba(255, 244, 214, 0.32)';
      ctx.fillRect(0, ny + 4, w, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedBambooTex = tex;
  return tex;
}

/** Warm woven bamboo tray ("mẹt tre") basketry pattern for the 3D craft tray. */
export function getWovenTrayTexture(): THREE.CanvasTexture {
  if (cachedWovenTrayTex) return cachedWovenTrayTex;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#D4A86A';
    ctx.fillRect(0, 0, size, size);
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const phase = ((x / step) + (y / step)) % 2 === 0;
        const g = phase
          ? ctx.createLinearGradient(x, y, x + step, y)
          : ctx.createLinearGradient(x, y, x, y + step);
        g.addColorStop(0, '#B98847');
        g.addColorStop(0.5, '#E7C78E');
        g.addColorStop(1, '#AE7C3E');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        ctx.strokeStyle = 'rgba(92, 54, 20, 0.24)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, step - 1, step - 1);
      }
    }
    // Soft radial warmth & woven rim shading
    const rad = ctx.createRadialGradient(size * 0.45, size * 0.42, size * 0.08, size * 0.5, size * 0.5, size * 0.52);
    rad.addColorStop(0, 'rgba(255, 248, 228, 0.20)');
    rad.addColorStop(0.75, 'rgba(220, 175, 110, 0.0)');
    rad.addColorStop(1, 'rgba(92, 52, 18, 0.34)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedWovenTrayTex = tex;
  return tex;
}

/** Sunlit woven palm-leaf texture for the 3D Nón Lá cone. */
export function getStrawWeaveTexture(): THREE.CanvasTexture {
  if (cachedStrawTex) return cachedStrawTex;
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#F5E4B8');
    grad.addColorStop(0.55, '#DFBF7C');
    grad.addColorStop(1, '#C49A52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine radial palm leaf ribs (vertical in cone UV)
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(130, 86, 34, 0.24)' : 'rgba(255, 248, 224, 0.28)';
      ctx.fillRect(x, 0, 1.5, h);
    }
    // Concentric bamboo hoop rings (horizontal in cone UV)
    for (let y = 22; y < h; y += 26) {
      ctx.fillStyle = 'rgba(126, 82, 30, 0.36)';
      ctx.fillRect(0, y, w, 2.5);
      ctx.fillStyle = 'rgba(255, 248, 226, 0.34)';
      ctx.fillRect(0, y + 2.5, w, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  cachedStrawTex = tex;
  return tex;
}

/** Warm handcrafted wooden craft table grain texture. */
export function getWoodTableTexture(): THREE.CanvasTexture {
  if (cachedWoodTex) return cachedWoodTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#B88450';
    ctx.fillRect(0, 0, size, size);
    const rnd = mulberry(91823);
    for (let y = 0; y < size; y += 2) {
      const a = 0.04 + rnd() * 0.08;
      ctx.fillStyle = rnd() > 0.5 ? `rgba(74, 42, 16, ${a})` : `rgba(245, 218, 175, ${a})`;
      ctx.fillRect(0, y, size, 1.8);
    }
    for (const py of [64, 148, 218]) {
      ctx.fillStyle = 'rgba(66, 36, 14, 0.28)';
      ctx.fillRect(0, py, size, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedWoodTex = tex;
  return tex;
}

export interface MarbledPaintOptions {
  /** Base coat behind swirl ribbons (defaults to warm raw rice dough for Phase 1). */
  baseFillHex?: string;
  /** Optional highlight accent hex for subtle hand-kneaded fold veins. */
  highlightHex?: string;
  /** Soften swirl contrast near top/bottom UV poles to avoid pinching on Lathe/Sphere poles. */
  polarSoften?: boolean;
}

/**
 * Render twisting dual-color marbled rice dough onto any square canvas (256×256 for Phase 1
 * live kneading or 512×512 for sculpted figurine marbled albedo maps).
 */
export function paintMarbledDoughCanvas(
  canvas: HTMLCanvasElement,
  hexA: string,
  hexB: string,
  blendedHex: string,
  mixPct: number,
  swirlAngle: number,
  seed = 42071,
  options: MarbledPaintOptions = {},
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const scale = w / 256;
  const t = Math.max(0, Math.min(1, mixPct / 100));
  const rnd = mulberry(seed);
  const polarSoften = options.polarSoften ?? true;

  ctx.fillStyle = options.baseFillHex ?? (t > 0.72 ? blendedHex : '#FAF2E1');
  ctx.fillRect(0, 0, w, h);

  // Horizontally seamless marbled clay ribbons (periodic in X so Lathe/Sphere UV seams stay hidden)
  const ribbonAlpha = Math.max(0.18, 1 - t * 0.72);
  const bandCount = 8;
  const phaseBase = swirlAngle + rnd() * Math.PI * 2;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < bandCount; i += 1) {
    const bandY = ((i + 0.5) / bandCount) * h;
    const freq = i % 2 === 0 ? 1 : 2;
    const amp = (14 + rnd() * 20) * scale * (1 - t * 0.25);
    const phase = phaseBase + i * 1.15 + rnd() * 0.8;
    const width = (20 + rnd() * 14 - t * 8) * scale;
    const strokeCol = i % 2 === 0 ? hexA : hexB;

    ctx.beginPath();
    const steps = 40;
    for (let s = 0; s <= steps; s += 1) {
      const u = s / steps;
      const x = u * w;
      const wave =
        Math.sin(u * Math.PI * 2 * freq + phase) * amp +
        Math.cos(u * Math.PI * 2 * (freq + 1) - phase * 0.7) * amp * 0.42;
      const y = bandY + wave;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeCol;
    ctx.globalAlpha = ribbonAlpha * (0.72 + (i % 3) * 0.09);
    ctx.lineWidth = Math.max(4 * scale, width);
    ctx.stroke();
  }

  // Secondary spiral swirl arms centered on the dough for rich kneading motion
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(swirlAngle + (rnd() - 0.5) * 0.6);
  const arms = 6;
  for (let i = 0; i < arms; i += 1) {
    const baseAng = (i / arms) * Math.PI * 2;
    ctx.beginPath();
    for (let step = 0; step <= 28; step += 1) {
      const f = step / 28;
      const r = f * w * 0.62;
      const a = baseAng + f * (2.2 + t * 4.2);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = i % 2 === 0 ? hexA : hexB;
    ctx.globalAlpha = ribbonAlpha * 0.62;
    ctx.lineWidth = Math.max(4 * scale, (22 - t * 9) * scale);
    ctx.stroke();
  }
  ctx.restore();

  // Delicate fine kneaded pigment veins so high-mix clay still shows handmade artisan streaks
  const veinCount = 10;
  for (let i = 0; i < veinCount; i += 1) {
    const startY = (0.12 + rnd() * 0.76) * h;
    const amp = (8 + rnd() * 14) * scale;
    const phase = phaseBase * 1.3 + rnd() * Math.PI * 2;
    ctx.beginPath();
    const steps = 32;
    for (let s = 0; s <= steps; s += 1) {
      const u = s / steps;
      const x = u * w;
      const y = startY + Math.sin(u * Math.PI * 2 * 2 + phase) * amp;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      i % 3 === 0
        ? hexA
        : i % 3 === 1
          ? hexB
          : (options.highlightHex ?? blendedHex);
    ctx.globalAlpha = Math.max(0.14, 0.42 - t * 0.2);
    ctx.lineWidth = Math.max(1.5 * scale, (4.5 - t * 1.5) * scale);
    ctx.stroke();
  }
  ctx.restore();

  // Blend coat so at 100% the dough looks unified with subtle organic handmade streaks
  if (t > 0.05) {
    ctx.save();
    ctx.fillStyle = blendedHex;
    ctx.globalAlpha = Math.pow(t, 1.3) * 0.54;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Soften swirl contrast near top/bottom UV edges to mask polar pinching on Lathe/Sphere poles
  if (polarSoften) {
    const poleH = h * 0.16;
    ctx.save();
    const topGrad = ctx.createLinearGradient(0, 0, 0, poleH);
    topGrad.addColorStop(0, blendedHex);
    topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, poleH);

    const botGrad = ctx.createLinearGradient(0, h, 0, h - poleH);
    botGrad.addColorStop(0, blendedHex);
    botGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h - poleH, w, poleH);
    ctx.restore();
  }

  // Subtle warm rice-flour specks (deterministic via seed, scaled to canvas size)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 252, 244, 0.22)';
  const speckCount = Math.round(48 * scale);
  for (let i = 0; i < speckCount; i += 1) {
    const sx = (0.02 + rnd() * 0.96) * w;
    const sy = (0.04 + rnd() * 0.92) * h;
    const sr = (0.9 + rnd() * 1.4) * scale;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Generate a deterministic 512×512 marbled rice-dough albedo `CanvasTexture`
 * driven by `dna.p1`, `dna.p2`, `dna.mix`, and `dna.seed`.
 */
export function createMarbledClayTexture(
  dna: Pick<FigurineDNA, 'p1' | 'p2' | 'mix' | 'seed'>,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = MARBLED_ALBEDO_SIZE;
  canvas.height = MARBLED_ALBEDO_SIZE;

  const p1Meta = getPigmentMeta(dna.p1);
  const p2Meta = getPigmentMeta(dna.p2);
  const blend = mixPigments(dna.p1, dna.p2, dna.mix / 100);

  // When p1 === p2, use highlight/shadow accents for subtle organic single-dye tonal warmth
  const hexA = p1Meta.hex;
  const hexB = dna.p1 === dna.p2 ? p1Meta.highlightHex : p2Meta.hex;
  const swirlSeed = (dna.seed ^ 0x9e3779b9) >>> 0;
  const swirlAngle = ((swirlSeed % 628) / 100);

  paintMarbledDoughCanvas(
    canvas,
    hexA,
    hexB,
    blend.hex,
    dna.mix,
    swirlAngle,
    dna.seed,
    {
      baseFillHex: blend.hex,
      highlightHex: blend.highlightHex,
      polarSoften: true,
    },
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Derive a lively, multi-tone hand-sculpted Tò He clay palette from `FigurineDNA`.
 * Never washes the whole figurine in flat monochrome: preserves marbled primary clay,
 * contrasting accent fins, warm cream bellies, rosy cheeks, glossy sesame eyes, and golden folk trim!
 */
export function createClayMaterials(
  dna: FigurineDNA,
  glaze = false,
  options: { enableTransmission?: boolean } = {},
): ClayMaterialSet {
  const normalMap = getClayNormalTexture();
  const roughnessMap = getClayRoughnessTexture();
  const marbledMap = createMarbledClayTexture(dna);
  const blend = mixPigments(dna.p1, dna.p2, dna.mix / 100);
  const p2Meta = getPigmentMeta(dna.p2);

  const primaryCol = new THREE.Color(blend.hex);
  // Warm, readable accent color: blend highlight or second pigment lifted cleanly
  const accentCol = new THREE.Color(
    dna.p1 !== dna.p2 ? blend.highlightHex : p2Meta.highlightHex,
  );
  if (accentCol.getHSL({ h: 0, s: 0, l: 0 }).l < 0.35) {
    accentCol.lerp(new THREE.Color('#FFF1D6'), 0.48);
  }
  // Ensure clear tonal separation between primary & accent
  if (Math.abs(primaryCol.r - accentCol.r) + Math.abs(primaryCol.g - accentCol.g) + Math.abs(primaryCol.b - accentCol.b) < 0.22) {
    accentCol.lerp(new THREE.Color('#FFE4AE'), 0.55);
  }

  // Scalar roughness multiplied by roughnessMap ([0.72..1.0], avg ~0.86)
  const clayRough = glaze ? 0.28 : 0.58;
  const clayClearcoat = glaze ? 0.78 : 0.14;
  const clayClearRough = glaze ? 0.14 : 0.42;
  const clayNormalScale = glaze ? 0.24 : 0.36;
  const baseTransmission = glaze ? 0.12 : 0.09;
  const transmissionActive = options.enableTransmission ?? true;

  const claySwatches: THREE.MeshPhysicalMaterial[] = [];

  const makeClay = (
    color: THREE.ColorRepresentation,
    roughOffset = 0,
    swatchOpts: {
      map?: THREE.Texture;
      sheenHex?: string;
      attenuationHex?: string;
    } = {},
  ) => {
    const sheenColor = new THREE.Color(swatchOpts.sheenHex ?? blend.rimHex);
    const attenuationColor = new THREE.Color(swatchOpts.attenuationHex ?? blend.shadowHex);
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      map: swatchOpts.map ?? null,
      roughness: Math.max(0.16, Math.min(0.95, clayRough + roughOffset)),
      roughnessMap,
      metalness: 0.0,
      clearcoat: clayClearcoat,
      clearcoatRoughness: clayClearRough,
      sheen: glaze ? 0.32 : 0.52,
      sheenRoughness: glaze ? 0.48 : 0.70,
      sheenColor,
      transmission: transmissionActive ? baseTransmission : 0,
      thickness: 0.55,
      attenuationDistance: 0.45,
      attenuationColor,
      ior: 1.42,
      normalMap,
      normalScale: new THREE.Vector2(clayNormalScale, clayNormalScale),
    });
    claySwatches.push(mat);
    return mat;
  };

  // Primary clay uses white scalar color so the sRGB marbled albedo map renders at full vibrancy
  const primary = makeClay('#FFFFFF', 0, {
    map: marbledMap,
    sheenHex: blend.rimHex,
    attenuationHex: blend.shadowHex,
  });
  const accent = makeClay(accentCol, -0.02, {
    sheenHex: blend.rimHex,
    attenuationHex: blend.shadowHex,
  });
  const cream = makeClay('#FFF5E2', 0.04, {
    sheenHex: '#FFFDF8',
    attenuationHex: '#D8CEB8',
  });
  const blush = makeClay('#F27885', 0.08, {
    sheenHex: '#FBCFE8',
    attenuationHex: '#BE185D',
  });
  const crimson = makeClay('#D63228', -0.03, {
    sheenHex: '#FDA4AF',
    attenuationHex: '#9F1239',
  });
  const jade = makeClay('#2D9A61', 0.0, {
    sheenHex: '#6EE7B7',
    attenuationHex: '#065F46',
  });
  const navy = makeClay('#243354', 0.06, {
    sheenHex: '#94A3B8',
    attenuationHex: '#0F172A',
  });
  const charcoal = makeClay('#2B2626', 0.06, {
    sheenHex: '#64748B',
    attenuationHex: '#090E1A',
  });

  const gold = new THREE.MeshStandardMaterial({
    color: '#F3B63A',
    roughness: 0.32,
    metalness: 0.24,
    normalMap,
    normalScale: new THREE.Vector2(0.16, 0.16),
  });

  const eye = new THREE.MeshPhysicalMaterial({
    color: '#171210',
    roughness: 0.06,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const bamboo = new THREE.MeshStandardMaterial({
    map: getBambooTexture(),
    roughness: 0.56,
    metalness: 0.0,
  });

  const straw = new THREE.MeshStandardMaterial({
    map: getStrawWeaveTexture(),
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const wood = new THREE.MeshStandardMaterial({
    map: getWoodTableTexture(),
    roughness: 0.66,
    metalness: 0.0,
  });

  const fur = new THREE.MeshStandardMaterial({
    color: '#FAF0DC',
    roughness: 0.92,
    metalness: 0.0,
    normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });

  const paper = new THREE.MeshStandardMaterial({
    color: '#FFF9EC',
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const all = [
    primary,
    accent,
    cream,
    blush,
    gold,
    crimson,
    jade,
    navy,
    charcoal,
    eye,
    bamboo,
    straw,
    wood,
    fur,
    paper,
  ];

  const setTransmissionEnabled = (enabled: boolean) => {
    const nextTransmission = enabled ? baseTransmission : 0;
    for (const mat of claySwatches) {
      if (mat.transmission !== nextTransmission) {
        mat.transmission = nextTransmission;
      }
    }
  };

  return {
    primary,
    accent,
    cream,
    blush,
    gold,
    crimson,
    jade,
    navy,
    charcoal,
    eye,
    bamboo,
    straw,
    wood,
    fur,
    paper,
    setTransmissionEnabled,
    dispose: () => {
      marbledMap.dispose();
      for (const m of all) m.dispose();
    },
  };
}
