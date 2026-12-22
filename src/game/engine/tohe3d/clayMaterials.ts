/**
 * Procedural PBR Rice-Dough Clay, Bamboo, Woven Tray & Straw Materials for the 3D Tò He Studio.
 * Zero external texture downloads — generated deterministically via offscreen CanvasTextures
 * so every figurine shares one unified tactile hand-sculpted material world.
 */
import * as THREE from 'three';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { getPigmentMeta, mixPigments, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import type { StudioFinishId } from '@/studio/studioEconomy';
import {
  createClayShaderMaterial,
  getClayFinishProfile,
  getStudioEnvParams,
  updateClayMaterialAtmosphere,
} from './clayShader';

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

export interface ClayMaterialSet {
  primary: THREE.ShaderMaterial;
  accent: THREE.ShaderMaterial;
  cream: THREE.ShaderMaterial;
  blush: THREE.ShaderMaterial;
  gold: THREE.MeshStandardMaterial;
  crimson: THREE.ShaderMaterial;
  jade: THREE.ShaderMaterial;
  navy: THREE.ShaderMaterial;
  charcoal: THREE.ShaderMaterial;
  eye: THREE.MeshPhysicalMaterial;
  bamboo: THREE.MeshStandardMaterial;
  straw: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  fur: THREE.MeshStandardMaterial;
  paper: THREE.MeshStandardMaterial;
  primaryColor: THREE.Color;
  clayMaterials: readonly THREE.ShaderMaterial[];
  applyAtmosphere: (timeOfDay: FestivalTimeOfDay) => void;
  dispose: () => void;
}

let cachedClayBump: THREE.CanvasTexture | null = null;
let cachedBambooTex: THREE.CanvasTexture | null = null;
let cachedWovenTrayTex: THREE.CanvasTexture | null = null;
let cachedStrawTex: THREE.CanvasTexture | null = null;
let cachedWoodTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
const cachedStudioEnvTex: Partial<Record<FestivalTimeOfDay, THREE.CanvasTexture>> = {};

function createCanvas2D(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Subtle organic satin rice-dough bump map (used by gold/fur standard materials). */
export function getClayBumpTexture(): THREE.CanvasTexture | null {
  if (cachedClayBump) return cachedClayBump;
  const size = 256;
  const pair = createCanvas2D(size, size);
  if (!pair) return null;
  const { canvas, ctx } = pair;
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    const rnd = mulberry(42071);
    // Soft hand-kneaded thumb ripples
    for (let i = 0; i < 42; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = 14 + rnd() * 28;
      const v = Math.round(114 + rnd() * 28);
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine rice-flour speckles
    for (let i = 0; i < 900; i += 1) {
      const x = rnd() * size;
      const y = rnd() * size;
      const v = rnd() > 0.5 ? 148 : 108;
      ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedClayBump = tex;
  return tex;
}

/** Fibrous honey-bamboo shaft texture with subtle horizontal bamboo node rings. */
export function getBambooTexture(): THREE.CanvasTexture | null {
  if (cachedBambooTex) return cachedBambooTex;
  const w = 128;
  const h = 256;
  const pair = createCanvas2D(w, h);
  if (!pair) return null;
  const { canvas, ctx } = pair;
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
  tex.anisotropy = 4;
  cachedBambooTex = tex;
  return tex;
}

/** Warm woven bamboo tray ("mẹt tre") basketry pattern for the 3D craft tray. */
export function getWovenTrayTexture(): THREE.CanvasTexture | null {
  if (cachedWovenTrayTex) return cachedWovenTrayTex;
  const size = 512;
  const pair = createCanvas2D(size, size);
  if (!pair) return null;
  const { canvas, ctx } = pair;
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
export function getStrawWeaveTexture(): THREE.CanvasTexture | null {
  if (cachedStrawTex) return cachedStrawTex;
  const w = 256;
  const h = 256;
  const pair = createCanvas2D(w, h);
  if (!pair) return null;
  const { canvas, ctx } = pair;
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
  tex.anisotropy = 4;
  cachedStrawTex = tex;
  return tex;
}

/** Warm handcrafted wooden craft table grain texture. */
export function getWoodTableTexture(): THREE.CanvasTexture | null {
  if (cachedWoodTex) return cachedWoodTex;
  const size = 256;
  const pair = createCanvas2D(size, size);
  if (!pair) return null;
  const { canvas, ctx } = pair;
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
  tex.anisotropy = 4;
  cachedWoodTex = tex;
  return tex;
}

/**
 * Soft radial contact-occlusion texture placed beneath the dough mound and
 * bamboo skewer base so sculpted forms feel physically grounded on the woven tray.
 */
export function getContactShadowTexture(): THREE.CanvasTexture | null {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const size = 256;
  const pair = createCanvas2D(size, size);
  if (!pair) return null;
  const { canvas, ctx } = pair;
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, size * 0.05, half, half, half);
    grad.addColorStop(0, 'rgba(38, 20, 6, 0.44)');
    grad.addColorStop(0.38, 'rgba(46, 24, 8, 0.28)');
    grad.addColorStop(0.72, 'rgba(54, 28, 10, 0.09)');
    grad.addColorStop(1, 'rgba(54, 28, 10, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadowTex = tex;
  return tex;
}

/**
 * Render twisting dual-color marbled rice dough onto an existing 256×256 canvas
 * for Phase 1 live 3D kneading.
 */
export function paintMarbledDoughCanvas(
  canvas: HTMLCanvasElement,
  hexA: string,
  hexB: string,
  blendedHex: string,
  mixPct: number,
  swirlAngle: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const t = Math.max(0, Math.min(1, mixPct / 100));

  ctx.fillStyle = t > 0.72 ? blendedHex : '#FAF2E1';
  ctx.fillRect(0, 0, w, h);

  // Interpolate toward rich blended color as mix approaches 100%
  const ribbonAlpha = Math.max(0.14, 1 - t * 0.84);
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(swirlAngle);

  // Soft swirling marbled clay bands
  const arms = 6;
  for (let i = 0; i < arms; i += 1) {
    const baseAng = (i / arms) * Math.PI * 2;
    ctx.beginPath();
    for (let step = 0; step <= 26; step += 1) {
      const f = step / 26;
      const r = f * w * 0.68;
      const a = baseAng + f * (2.4 + t * 4.5);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = i % 2 === 0 ? hexA : hexB;
    ctx.globalAlpha = ribbonAlpha;
    ctx.lineWidth = (28 - t * 10);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();

  // Blend coat so at 100% the dough looks smoothly unified with subtle handmade streaks
  if (t > 0.05) {
    ctx.save();
    ctx.fillStyle = blendedHex;
    ctx.globalAlpha = Math.pow(t, 1.15) * 0.88;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Subtle warm rice-flour specks
  ctx.save();
  ctx.fillStyle = 'rgba(255, 252, 244, 0.24)';
  for (let i = 0; i < 36; i += 1) {
    const sx = ((i * 73 + 19) % 244) + 6;
    const sy = ((i * 113 + 37) % 244) + 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Procedural equirectangular studio softbox environment texture for `scene.environment`,
 * giving standard Three.js materials (`gold`, `eye`, `bamboo`, `wood`, `straw`) soft
 * studio reflections that harmonize with the custom clay shader's procedural env lookup.
 */
export function getStudioEnvironmentTexture(
  timeOfDay: FestivalTimeOfDay,
): THREE.CanvasTexture | null {
  const cached = cachedStudioEnvTex[timeOfDay];
  if (cached) return cached;
  const w = 512;
  const h = 256;
  const pair = createCanvas2D(w, h);
  if (!pair) return null;
  const { canvas, ctx } = pair;
  const env = getStudioEnvParams(timeOfDay);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, env.skyColor);
    grad.addColorStop(0.46, env.horizonColor);
    grad.addColorStop(1, env.groundColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Overhead studio softbox strip for crisp specular catchlights on glazed clay & sesame eyes
    ctx.save();
    ctx.fillStyle = `${env.keyColor}cc`;
    ctx.filter = 'blur(10px)';
    ctx.fillRect(w * 0.16, h * 0.11, w * 0.26, h * 0.14);
    ctx.fillStyle = '#FFFFFFaa';
    ctx.fillRect(w * 0.20, h * 0.14, w * 0.16, h * 0.06);
    ctx.restore();

    // Overhead warm studio softbox key window
    const keyGrad = ctx.createRadialGradient(w * 0.28, h * 0.24, 6, w * 0.28, h * 0.24, w * 0.24);
    keyGrad.addColorStop(0, env.keyColor);
    keyGrad.addColorStop(0.55, `${env.keyColor}88`);
    keyGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = keyGrad;
    ctx.fillRect(0, 0, w, h);

    // Warm back rim softbox
    const rimGrad = ctx.createRadialGradient(w * 0.76, h * 0.28, 6, w * 0.76, h * 0.28, w * 0.22);
    rimGrad.addColorStop(0, env.rimColor);
    rimGrad.addColorStop(0.5, `${env.rimColor}77`);
    rimGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm bounce card from the woven bamboo tray below
    const bounceGrad = ctx.createRadialGradient(w * 0.5, h * 0.84, 8, w * 0.5, h * 0.84, w * 0.34);
    bounceGrad.addColorStop(0, `${env.horizonColor}55`);
    bounceGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bounceGrad;
    ctx.fillRect(0, 0, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  cachedStudioEnvTex[timeOfDay] = tex;
  return tex;
}

/**
 * Create the Phase 1 deformable rice-dough `THREE.ShaderMaterial` using the exact same
 * custom clay shader as sculpted figurines so kneading & sculpting share one material world.
 */
export function createDoughClayMaterial(
  dna: FigurineDNA,
  timeOfDay: FestivalTimeOfDay = 'morning',
  glaze = false,
  activeFinish?: StudioFinishId | null,
): THREE.ShaderMaterial {
  const p1Meta = getPigmentMeta(dna.p1);
  const p2Meta = getPigmentMeta(dna.p2);
  const mixRatio = Math.max(0, Math.min(1, dna.mix / 100));
  const blend = mixPigments(dna.p1, dna.p2, mixRatio);
  const finish = getClayFinishProfile(glaze, activeFinish);
  const colorB = dna.p1 === dna.p2
    ? new THREE.Color(p1Meta.hex).lerp(new THREE.Color(p1Meta.highlightHex), 0.22)
    : new THREE.Color(p2Meta.hex);

  return createClayShaderMaterial({
    swatchColor: blend.hex,
    colorA: p1Meta.hex,
    colorB,
    blendColor: blend.hex,
    shadowColor: blend.shadowHex,
    rimColor: blend.rimHex,
    mixRatio,
    seed: dna.seed,
    marbleStrength: 1.0,
    roughness: finish.roughness,
    glaze,
    activeFinish,
    timeOfDay,
    swirlAngle: 0,
  });
}

/**
 * Update Phase 1 deformable dough shader uniforms live during kneading without reallocating materials.
 */
export function syncDoughClayMaterial(
  mat: THREE.ShaderMaterial,
  dna: FigurineDNA,
  swirlAngle: number,
  glaze = false,
  activeFinish?: StudioFinishId | null,
): void {
  const p1Meta = getPigmentMeta(dna.p1);
  const p2Meta = getPigmentMeta(dna.p2);
  const mixRatio = Math.max(0, Math.min(1, dna.mix / 100));
  const blend = mixPigments(dna.p1, dna.p2, mixRatio);
  const finish = getClayFinishProfile(glaze, activeFinish);

  const u = mat.uniforms;
  (u.uColorA.value as THREE.Color).set(p1Meta.hex);
  const colB = u.uColorB.value as THREE.Color;
  if (dna.p1 === dna.p2) {
    colB.set(p1Meta.hex).lerp(new THREE.Color(p1Meta.highlightHex), 0.22);
  } else {
    colB.set(p2Meta.hex);
  }
  (u.uBlendColor.value as THREE.Color).set(blend.hex);
  (u.uSwatchColor.value as THREE.Color).set(blend.hex);
  (u.uShadowColor.value as THREE.Color).set(blend.shadowHex);
  (u.uRimColor.value as THREE.Color).set(blend.rimHex);
  u.uMix.value = mixRatio;
  u.uSeed.value = dna.seed >>> 0;
  u.uSwirlAngle.value = swirlAngle;
  u.uGlaze.value = finish.glazeAmount;
  u.uRoughness.value = finish.roughness;
  u.uClearcoat.value = finish.clearcoat;
  u.uClearcoatRoughness.value = finish.clearcoatRoughness;
  if (u.uFinishTint) (u.uFinishTint.value as THREE.Color).set(finish.finishTint);
  if (u.uFinishSheen) u.uFinishSheen.value = finish.finishSheen;
  mat.userData.activeFinish = activeFinish ?? null;
}

export interface ResolvedClayPalette {
  p1Hex: string;
  colorB: THREE.Color;
  blendHex: string;
  blendShadowHex: string;
  blendRimHex: string;
  mixRatio: number;
  primaryCol: THREE.Color;
  primaryShadow: THREE.Color;
  primaryRim: THREE.Color;
  primaryMarble: number;
  primaryColorA: THREE.Color;
  primaryColorB: THREE.Color;
  primaryBlendColor: THREE.Color;
  accentCol: THREE.Color;
  accentShadow: THREE.Color;
  accentRim: THREE.Color;
  accentMarble: number;
  creamCol: THREE.Color;
  creamShadow: THREE.Color;
  creamRim: THREE.Color;
  blushCol: THREE.Color;
  blushShadow: THREE.Color;
  blushRim: THREE.Color;
  crimsonCol: THREE.Color;
  crimsonShadow: THREE.Color;
  crimsonRim: THREE.Color;
  jadeCol: THREE.Color;
  jadeShadow: THREE.Color;
  jadeRim: THREE.Color;
  navyCol: THREE.Color;
  navyShadow: THREE.Color;
  navyRim: THREE.Color;
  charcoalCol: THREE.Color;
  charcoalShadow: THREE.Color;
  charcoalRim: THREE.Color;
}

export function resolveClayPalette(
  dna: FigurineDNA,
  partColors?: ClayPartColors,
  solidPrimary = false,
): ResolvedClayPalette {
  const mixRatio = Math.max(0, Math.min(1, dna.mix / 100));
  const p1Meta = getPigmentMeta(dna.p1);
  const p2Meta = getPigmentMeta(dna.p2);
  const blend = mixPigments(dna.p1, dna.p2, mixRatio);

  const colorB = dna.p1 === dna.p2
    ? new THREE.Color(p1Meta.hex).lerp(new THREE.Color(p1Meta.highlightHex), 0.22)
    : new THREE.Color(p2Meta.hex);

  const primaryOverride = partColors?.primary ? getPigmentMeta(partColors.primary) : null;
  const primaryCol = new THREE.Color(primaryOverride ? primaryOverride.hex : blend.hex);
  const primaryShadow = new THREE.Color(primaryOverride ? primaryOverride.shadowHex : blend.shadowHex);
  const primaryRim = new THREE.Color(primaryOverride ? primaryOverride.highlightHex : blend.rimHex);
  const primaryMarble = primaryOverride ? (solidPrimary ? 0.14 : 0.82) : 1.0;
  const primaryColorA = new THREE.Color(primaryOverride ? primaryOverride.hex : p1Meta.hex);
  const primaryColorB = primaryOverride
    ? new THREE.Color(primaryOverride.hex).lerp(colorB, 0.45)
    : colorB.clone();
  const primaryBlendColor = primaryOverride
    ? new THREE.Color(primaryOverride.hex).lerp(new THREE.Color(blend.hex), 0.25)
    : new THREE.Color(blend.hex);

  const accentOverride = partColors?.accent ? getPigmentMeta(partColors.accent) : null;
  const accentCol = new THREE.Color(
    accentOverride
      ? accentOverride.hex
      : dna.p1 !== dna.p2
        ? blend.highlightHex
        : p2Meta.highlightHex,
  );
  if (!accentOverride) {
    if (accentCol.getHSL({ h: 0, s: 0, l: 0 }).l < 0.35) {
      accentCol.lerp(new THREE.Color('#FFF1D6'), 0.48);
    }
    if (
      Math.abs(primaryCol.r - accentCol.r) +
        Math.abs(primaryCol.g - accentCol.g) +
        Math.abs(primaryCol.b - accentCol.b) <
      0.22
    ) {
      accentCol.lerp(new THREE.Color('#FFE4AE'), 0.55);
    }
  }
  const accentShadow = new THREE.Color(accentOverride ? accentOverride.shadowHex : blend.shadowHex);
  const accentRim = new THREE.Color(accentOverride ? accentOverride.highlightHex : blend.rimHex);
  const accentMarble = accentOverride ? 0.10 : 0.34;

  const creamOverride = partColors?.cream ? getPigmentMeta(partColors.cream) : null;
  const creamCol = new THREE.Color(creamOverride ? creamOverride.hex : '#FFF5E2');
  const creamShadow = new THREE.Color(creamOverride ? creamOverride.shadowHex : '#D8C5A2');
  const creamRim = new THREE.Color(creamOverride ? creamOverride.highlightHex : '#FFFDF4');

  const blushOverride = partColors?.blush ? getPigmentMeta(partColors.blush) : null;
  const blushCol = new THREE.Color(blushOverride ? blushOverride.hex : '#F27885');
  const blushShadow = new THREE.Color(blushOverride ? blushOverride.shadowHex : '#B84252');
  const blushRim = new THREE.Color(blushOverride ? blushOverride.highlightHex : '#FFC2C9');

  const crimsonOverride = partColors?.crimson ? getPigmentMeta(partColors.crimson) : null;
  const crimsonCol = new THREE.Color(crimsonOverride ? crimsonOverride.hex : '#D63228');
  const crimsonShadow = new THREE.Color(crimsonOverride ? crimsonOverride.shadowHex : '#8A1510');
  const crimsonRim = new THREE.Color(crimsonOverride ? crimsonOverride.highlightHex : '#FF9888');

  const jadeOverride = partColors?.jade ? getPigmentMeta(partColors.jade) : null;
  const jadeCol = new THREE.Color(jadeOverride ? jadeOverride.hex : '#2D9A61');
  const jadeShadow = new THREE.Color(jadeOverride ? jadeOverride.shadowHex : '#145C36');
  const jadeRim = new THREE.Color(jadeOverride ? jadeOverride.highlightHex : '#8EE8B8');

  const navyOverride = partColors?.navy ? getPigmentMeta(partColors.navy) : null;
  const navyCol = new THREE.Color(navyOverride ? navyOverride.hex : '#243354');
  const navyShadow = new THREE.Color(navyOverride ? navyOverride.shadowHex : '#0F182D');
  const navyRim = new THREE.Color(navyOverride ? navyOverride.highlightHex : '#6C84B8');

  const charcoalOverride = partColors?.charcoal ? getPigmentMeta(partColors.charcoal) : null;
  const charcoalCol = new THREE.Color(charcoalOverride ? charcoalOverride.hex : '#2B2626');
  const charcoalShadow = new THREE.Color(charcoalOverride ? charcoalOverride.shadowHex : '#120F0F');
  const charcoalRim = new THREE.Color(charcoalOverride ? charcoalOverride.highlightHex : '#6B6262');

  return {
    p1Hex: p1Meta.hex,
    colorB,
    blendHex: blend.hex,
    blendShadowHex: blend.shadowHex,
    blendRimHex: blend.rimHex,
    mixRatio,
    primaryCol,
    primaryShadow,
    primaryRim,
    primaryMarble,
    primaryColorA,
    primaryColorB,
    primaryBlendColor,
    accentCol,
    accentShadow,
    accentRim,
    accentMarble,
    creamCol,
    creamShadow,
    creamRim,
    blushCol,
    blushShadow,
    blushRim,
    crimsonCol,
    crimsonShadow,
    crimsonRim,
    jadeCol,
    jadeShadow,
    jadeRim,
    navyCol,
    navyShadow,
    navyRim,
    charcoalCol,
    charcoalShadow,
    charcoalRim,
  };
}

function updateClaySwatchUniforms(
  mat: THREE.ShaderMaterial,
  palette: ResolvedClayPalette,
  seed: number,
  glaze: boolean,
  swatchColor: THREE.ColorRepresentation,
  shadowColor: THREE.ColorRepresentation,
  rimColor: THREE.ColorRepresentation,
  roughOffset: number,
  marbleStrength: number,
  activeFinish?: StudioFinishId | null,
  swirlAngle = 0,
  colorAOverride?: THREE.ColorRepresentation,
  colorBOverride?: THREE.ColorRepresentation,
  blendColorOverride?: THREE.ColorRepresentation,
): void {
  const finish = getClayFinishProfile(glaze, activeFinish);
  const u = mat.uniforms;
  (u.uSwatchColor.value as THREE.Color).set(swatchColor);
  (u.uColorA.value as THREE.Color).set(colorAOverride ?? palette.p1Hex);
  if (colorBOverride !== undefined) {
    (u.uColorB.value as THREE.Color).set(colorBOverride);
  } else {
    (u.uColorB.value as THREE.Color).copy(palette.colorB);
  }
  (u.uBlendColor.value as THREE.Color).set(blendColorOverride ?? palette.blendHex);
  (u.uShadowColor.value as THREE.Color).set(shadowColor);
  (u.uRimColor.value as THREE.Color).set(rimColor);
  u.uMix.value = palette.mixRatio;
  u.uSeed.value = seed >>> 0;
  u.uSwirlAngle.value = swirlAngle;
  u.uMarbleStrength.value = marbleStrength;
  u.uRoughness.value = Math.max(0.14, Math.min(0.85, finish.roughness + roughOffset));
  u.uGlaze.value = finish.glazeAmount;
  u.uClearcoat.value = finish.clearcoat;
  u.uClearcoatRoughness.value = finish.clearcoatRoughness;
  if (u.uFinishTint) (u.uFinishTint.value as THREE.Color).set(finish.finishTint);
  if (u.uFinishSheen) u.uFinishSheen.value = finish.finishSheen;
  mat.userData.glaze = glaze || Boolean(activeFinish);
  mat.userData.activeFinish = activeFinish ?? null;
}

/**
 * Update an existing `ClayMaterialSet` in place when pigments, glaze, finish, swirl, or multi-dough
 * part-paint overrides change — zero geometry or shader reallocation!
 */
export function syncClayMaterials(
  mats: ClayMaterialSet,
  dna: FigurineDNA,
  glaze = false,
  partColors?: ClayPartColors,
  activeFinish?: StudioFinishId | null,
  swirlAngle = 0,
  solidPrimary = false,
): void {
  const pal = resolveClayPalette(dna, partColors, solidPrimary);
  mats.primaryColor.copy(pal.primaryCol);

  updateClaySwatchUniforms(
    mats.primary, pal, dna.seed, glaze,
    pal.primaryCol, pal.primaryShadow, pal.primaryRim, 0, pal.primaryMarble,
    activeFinish, swirlAngle,
    pal.primaryColorA, pal.primaryColorB, pal.primaryBlendColor,
  );
  updateClaySwatchUniforms(
    mats.accent, pal, dna.seed, glaze,
    pal.accentCol, pal.accentShadow, pal.accentRim, -0.02, pal.accentMarble,
    activeFinish, swirlAngle,
  );
  updateClaySwatchUniforms(
    mats.cream, pal, dna.seed, glaze,
    pal.creamCol, pal.creamShadow, pal.creamRim, 0.04, 0.06,
    activeFinish, swirlAngle,
  );
  updateClaySwatchUniforms(
    mats.blush, pal, dna.seed, glaze,
    pal.blushCol, pal.blushShadow, pal.blushRim, 0.08, 0.06,
    activeFinish, swirlAngle,
  );
  updateClaySwatchUniforms(
    mats.crimson, pal, dna.seed, glaze,
    pal.crimsonCol, pal.crimsonShadow, pal.crimsonRim, -0.03, 0.06,
    activeFinish, swirlAngle,
  );
  updateClaySwatchUniforms(
    mats.jade, pal, dna.seed, glaze,
    pal.jadeCol, pal.jadeShadow, pal.jadeRim, 0.0, 0.06,
    activeFinish, swirlAngle,
  );
  updateClaySwatchUniforms(
    mats.navy, pal, dna.seed, glaze,
    pal.navyCol, pal.navyShadow, pal.navyRim, 0.06, 0.05,
    activeFinish, swirlAngle,
  );
  updateClaySwatchUniforms(
    mats.charcoal, pal, dna.seed, glaze,
    pal.charcoalCol, pal.charcoalShadow, pal.charcoalRim, 0.06, 0.04,
    activeFinish, swirlAngle,
  );
}

/**
 * Derive a lively, multi-tone hand-sculpted Tò He clay palette from `FigurineDNA`.
 * All 8 clay swatches use the dedicated custom GLSL rice-dough shader with unclamped
 * 3D domain-warped marbling and thickness-weighted subsurface scattering, while non-clay
 * parts (`gold`, `eye`, `bamboo`, `straw`, `wood`, `fur`, `paper`) remain on standard materials.
 */
export function createClayMaterials(
  dna: FigurineDNA,
  glaze = false,
  timeOfDay: FestivalTimeOfDay = 'morning',
  partColors?: ClayPartColors,
  activeFinish?: StudioFinishId | null,
  swirlAngle = 0,
  solidPrimary = false,
): ClayMaterialSet {
  const bump = getClayBumpTexture();
  const pal = resolveClayPalette(dna, partColors, solidPrimary);
  const finish = getClayFinishProfile(glaze, activeFinish);

  const makeClay = (
    channel: ClayPartChannel,
    swatchColor: THREE.ColorRepresentation,
    roughOffset = 0,
    marbleStrength = 0.08,
    shadowOverride?: THREE.ColorRepresentation,
    rimOverride?: THREE.ColorRepresentation,
    colorAOverride?: THREE.ColorRepresentation,
    colorBOverride?: THREE.ColorRepresentation,
    blendColorOverride?: THREE.ColorRepresentation,
  ) => {
    const mat = createClayShaderMaterial({
      swatchColor,
      colorA: colorAOverride ?? pal.p1Hex,
      colorB: colorBOverride ?? pal.colorB,
      blendColor: blendColorOverride ?? pal.blendHex,
      shadowColor: shadowOverride ?? pal.blendShadowHex,
      rimColor: rimOverride ?? pal.blendRimHex,
      mixRatio: pal.mixRatio,
      seed: dna.seed,
      marbleStrength,
      roughness: Math.max(0.14, Math.min(0.85, finish.roughness + roughOffset)),
      glaze,
      activeFinish,
      timeOfDay,
      swirlAngle,
    });
    mat.userData.clayChannel = channel;
    return mat;
  };

  const primary = makeClay(
    'primary', pal.primaryCol, 0, pal.primaryMarble, pal.primaryShadow, pal.primaryRim,
    pal.primaryColorA, pal.primaryColorB, pal.primaryBlendColor,
  );
  const accent = makeClay('accent', pal.accentCol, -0.02, pal.accentMarble, pal.accentShadow, pal.accentRim);
  const cream = makeClay('cream', pal.creamCol, 0.04, 0.06, pal.creamShadow, pal.creamRim);
  const blush = makeClay('blush', pal.blushCol, 0.08, 0.06, pal.blushShadow, pal.blushRim);
  const crimson = makeClay('crimson', pal.crimsonCol, -0.03, 0.06, pal.crimsonShadow, pal.crimsonRim);
  const jade = makeClay('jade', pal.jadeCol, 0.0, 0.06, pal.jadeShadow, pal.jadeRim);
  const navy = makeClay('navy', pal.navyCol, 0.06, 0.05, pal.navyShadow, pal.navyRim);
  const charcoal = makeClay('charcoal', pal.charcoalCol, 0.06, 0.04, pal.charcoalShadow, pal.charcoalRim);

  const clayMaterials: THREE.ShaderMaterial[] = [
    primary,
    accent,
    cream,
    blush,
    crimson,
    jade,
    navy,
    charcoal,
  ];

  const gold = new THREE.MeshStandardMaterial({
    color: '#F3B63A',
    roughness: 0.32,
    metalness: 0.24,
    bumpMap: bump,
    bumpScale: 0.008,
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
    bumpMap: bump,
    bumpScale: 0.04,
  });

  const paper = new THREE.MeshStandardMaterial({
    color: '#FFF9EC',
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const all: THREE.Material[] = [
    ...clayMaterials,
    gold,
    eye,
    bamboo,
    straw,
    wood,
    fur,
    paper,
  ];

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
    primaryColor: pal.primaryCol,
    clayMaterials,
    applyAtmosphere: (atmo: FestivalTimeOfDay) => {
      for (const m of clayMaterials) {
        updateClayMaterialAtmosphere(m, atmo);
      }
    },
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
