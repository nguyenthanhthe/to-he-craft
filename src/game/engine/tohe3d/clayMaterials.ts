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
  dispose: () => void;
}

let cachedClayNormal: THREE.DataTexture | null = null;
let cachedClayRoughness: THREE.DataTexture | null = null;
let cachedBambooTex: THREE.CanvasTexture | null = null;
let cachedWovenTrayTex: THREE.CanvasTexture | null = null;
let cachedStrawTex: THREE.CanvasTexture | null = null;
let cachedWoodTex: THREE.CanvasTexture | null = null;

export interface ClayShaderUniforms {
  uSssShadowColor: { value: THREE.Color };
  uSssRimColor: { value: THREE.Color };
  uSssStrength: { value: number };
  uMarbleColorA: { value: THREE.Color };
  uMarbleColorB: { value: THREE.Color };
  uMarbleBlendColor: { value: THREE.Color };
  uMarbleMix: { value: number };
  uMarbleSeed: { value: THREE.Vector3 };
  uMarbleStrength: { value: number };
}

export interface ClayShaderOptions {
  shadowHex: string;
  rimHex: string;
  sssStrength?: number;
  marbleColorA?: string;
  marbleColorB?: string;
  marbleBlendColor?: THREE.ColorRepresentation;
  marbleMix?: number;
  marbleSeed?: number;
  marbleStrength?: number;
}

const CLAY_SHADER_CACHE_KEY = 'tohe-clay-sss-marble-v1';
const clayUniformsRegistry = new WeakMap<THREE.Material, ClayShaderUniforms>();

export function getClayShaderUniforms(material: THREE.Material): ClayShaderUniforms | undefined {
  return clayUniformsRegistry.get(material);
}

export function updateClayShaderSssColors(
  material: THREE.Material,
  shadowHex: string,
  rimHex: string,
): void {
  const uniforms = clayUniformsRegistry.get(material);
  if (!uniforms) return;
  uniforms.uSssShadowColor.value.set(shadowHex);
  uniforms.uSssRimColor.value.set(rimHex);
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

function makePeriodicGrid(gridSize: number, rnd: () => number): Float32Array {
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i += 1) {
    grid[i] = rnd();
  }
  return grid;
}

function samplePeriodicGrid(grid: Float32Array, gridSize: number, u: number, v: number): number {
  const gx = u * gridSize;
  const gy = v * gridSize;
  const x0 = Math.floor(gx) % gridSize;
  const y0 = Math.floor(gy) % gridSize;
  const x1 = (x0 + 1) % gridSize;
  const y1 = (y0 + 1) % gridSize;
  const fx = gx - Math.floor(gx);
  const fy = gy - Math.floor(gy);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = grid[y0 * gridSize + x0];
  const n10 = grid[y0 * gridSize + x1];
  const n01 = grid[y1 * gridSize + x0];
  const n11 = grid[y1 * gridSize + x1];
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/**
 * Lazily generate and cache deterministic 512×512 seamlessly tileable procedural
 * rice-dough normal & roughness maps (soft thumb-smoothed undulations + fine rice-flour micro-grain).
 */
function ensureClaySurfaceMaps(): { normal: THREE.DataTexture; roughness: THREE.DataTexture } {
  if (cachedClayNormal && cachedClayRoughness) {
    return { normal: cachedClayNormal, roughness: cachedClayRoughness };
  }

  const size = 512;
  const rnd = mulberry(42071);

  // Seamless periodic noise layers: broad thumb-smoothing, kneaded folds, fine flour grain
  const gridThumb = makePeriodicGrid(8, rnd);
  const gridFold = makePeriodicGrid(16, rnd);
  const gridMicro = makePeriodicGrid(48, rnd);
  const gridFlour = makePeriodicGrid(128, rnd);

  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const thumb = samplePeriodicGrid(gridThumb, 8, u, v);
      const fold = samplePeriodicGrid(gridFold, 16, u, v);
      const micro = samplePeriodicGrid(gridMicro, 48, u, v);
      const flour = samplePeriodicGrid(gridFlour, 128, u, v);
      const speck = rnd() > 0.965 ? (rnd() - 0.5) * 0.28 : 0;

      // Heightfield for tangent-space normal map
      const h = thumb * 0.52 + fold * 0.24 + micro * 0.14 + flour * 0.10 + speck * 0.22;
      height[y * size + x] = h;

      // Roughness map multiplier in [0.76, 1.0]:
      // Thumb-smoothed high areas are slightly satiny; powdery rice-flour grain is matte.
      const thumbPolish = 1 - thumb * 0.16 - fold * 0.06;
      const flourMatte = (flour - 0.5) * 0.10 + (micro - 0.5) * 0.06 + Math.max(0, speck) * 0.35;
      const roughNorm = Math.max(0.76, Math.min(1.0, thumbPolish + flourMatte));
      const rb = Math.round(roughNorm * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rb;
      roughData[idx + 1] = rb;
      roughData[idx + 2] = rb;
      roughData[idx + 3] = 255;
    }
  }

  // Derive tangent-space normal map via wrapped central differences
  const normalData = new Uint8Array(size * size * 4);
  const normalStrength = 4.2;
  for (let y = 0; y < size; y += 1) {
    const ym = (y - 1 + size) & (size - 1);
    const yp = (y + 1) & (size - 1);
    for (let x = 0; x < size; x += 1) {
      const xm = (x - 1 + size) & (size - 1);
      const xp = (x + 1) & (size - 1);
      const dx = (height[y * size + xp] - height[y * size + xm]) * normalStrength;
      const dy = (height[yp * size + x] - height[ym * size + x]) * normalStrength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;
    }
  }

  const normalTex = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalTex.colorSpace = THREE.NoColorSpace;
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(2, 2);
  normalTex.magFilter = THREE.LinearFilter;
  normalTex.minFilter = THREE.LinearMipmapLinearFilter;
  normalTex.generateMipmaps = true;
  normalTex.needsUpdate = true;

  const roughTex = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(2, 2);
  roughTex.magFilter = THREE.LinearFilter;
  roughTex.minFilter = THREE.LinearMipmapLinearFilter;
  roughTex.generateMipmaps = true;
  roughTex.needsUpdate = true;

  cachedClayNormal = normalTex;
  cachedClayRoughness = roughTex;
  return { normal: normalTex, roughness: roughTex };
}

/** Cached 512×512 procedural rice-dough tangent-space normal map. */
export function getClayNormalTexture(): THREE.DataTexture {
  return ensureClaySurfaceMaps().normal;
}

/** Cached 512×512 procedural rice-dough roughness map (thumb-smoothed satin + flour micro-grain). */
export function getClayRoughnessTexture(): THREE.DataTexture {
  return ensureClaySurfaceMaps().roughness;
}

function seedToVec3(seed: number): THREE.Vector3 {
  const rnd = mulberry((seed >>> 0) ^ 0x9e3779b9);
  return new THREE.Vector3(rnd() * 19.3, rnd() * 19.3, rnd() * 19.3);
}

/**
 * Inject lightweight wrap-diffuse + view-dependent back-scatter subsurface scattering
 * and deterministic 3D object-space marbling into a `MeshPhysicalMaterial` via `onBeforeCompile`.
 * Uses a stable `customProgramCacheKey` so Three.js reuses compiled WebGL programs across
 * pigment changes, glaze toggles, and clay swatches.
 */
export function applyClayShader(
  material: THREE.MeshPhysicalMaterial,
  opts: ClayShaderOptions,
): ClayShaderUniforms {
  const uniforms: ClayShaderUniforms = {
    uSssShadowColor: { value: new THREE.Color(opts.shadowHex) },
    uSssRimColor: { value: new THREE.Color(opts.rimHex) },
    uSssStrength: { value: opts.sssStrength ?? 0.82 },
    uMarbleColorA: { value: new THREE.Color(opts.marbleColorA ?? '#FFF5E2') },
    uMarbleColorB: { value: new THREE.Color(opts.marbleColorB ?? '#FFF5E2') },
    uMarbleBlendColor: { value: new THREE.Color(opts.marbleBlendColor ?? material.color) },
    uMarbleMix: { value: Math.max(0, Math.min(1, opts.marbleMix ?? 1)) },
    uMarbleSeed: { value: seedToVec3(opts.marbleSeed ?? 0) },
    uMarbleStrength: { value: opts.marbleStrength ?? 0 },
  };

  clayUniformsRegistry.set(material, uniforms);
  material.customProgramCacheKey = () => CLAY_SHADER_CACHE_KEY;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSssShadowColor = uniforms.uSssShadowColor;
    shader.uniforms.uSssRimColor = uniforms.uSssRimColor;
    shader.uniforms.uSssStrength = uniforms.uSssStrength;
    shader.uniforms.uMarbleColorA = uniforms.uMarbleColorA;
    shader.uniforms.uMarbleColorB = uniforms.uMarbleColorB;
    shader.uniforms.uMarbleBlendColor = uniforms.uMarbleBlendColor;
    shader.uniforms.uMarbleMix = uniforms.uMarbleMix;
    shader.uniforms.uMarbleSeed = uniforms.uMarbleSeed;
    shader.uniforms.uMarbleStrength = uniforms.uMarbleStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vClayObjPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vClayObjPos = position;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vClayObjPos;
uniform vec3 uSssShadowColor;
uniform vec3 uSssRimColor;
uniform float uSssStrength;
uniform vec3 uMarbleColorA;
uniform vec3 uMarbleColorB;
uniform vec3 uMarbleBlendColor;
uniform float uMarbleMix;
uniform vec3 uMarbleSeed;
uniform float uMarbleStrength;

float clayHash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float clayNoise3D(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(clayHash31(i + vec3(0.0, 0.0, 0.0)), clayHash31(i + vec3(1.0, 0.0, 0.0)), u.x),
      mix(clayHash31(i + vec3(0.0, 1.0, 0.0)), clayHash31(i + vec3(1.0, 1.0, 0.0)), u.x),
      u.y
    ),
    mix(
      mix(clayHash31(i + vec3(0.0, 0.0, 1.0)), clayHash31(i + vec3(1.0, 0.0, 1.0)), u.x),
      mix(clayHash31(i + vec3(0.0, 1.0, 1.0)), clayHash31(i + vec3(1.0, 1.0, 1.0)), u.x),
      u.y
    ),
    u.z
  );
}

float clayFbm3D(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * clayNoise3D(p);
    p = p * 2.03 + vec3(17.1, 31.7, 11.3);
    a *= 0.5;
  }
  return v;
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
if (uMarbleStrength > 0.001) {
  vec3 mp = vClayObjPos * (2.5 + uMarbleMix * 1.45) + uMarbleSeed;
  float warp1 = clayFbm3D(mp);
  float warp2 = clayFbm3D(mp + vec3(warp1 * 2.2, -warp1 * 1.8, warp1 * 1.5) + vec3(4.3, 1.9, 7.1));
  float swirlPhase = (mp.x * 1.15 + mp.y * 1.45 - mp.z * 0.85) + warp2 * (3.6 + uMarbleMix * 2.6);
  float band = 0.5 + 0.5 * sin(swirlPhase * 3.14159265);
  float ribbon = smoothstep(0.24, 0.76, band);
  float fineVein = smoothstep(0.42, 0.58, 0.5 + 0.5 * sin(swirlPhase * 6.2831853 + warp1 * 4.0));
  vec3 swirled = mix(uMarbleColorA, uMarbleColorB, ribbon);
  float ribbonWeight = mix(0.86, 0.16, pow(uMarbleMix, 0.85));
  vec3 marbled = mix(uMarbleBlendColor, swirled, ribbonWeight);
  marbled = mix(marbled, mix(uMarbleColorA, uMarbleColorB, fineVein), 0.065 * (1.0 - 0.35 * uMarbleMix));
  diffuseColor.rgb = mix(diffuseColor.rgb, marbled, uMarbleStrength);
}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
if (uSssStrength > 0.001) {
  vec3 sssAccum = vec3(0.0);
  float sssFresnel = pow(1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), 2.35);
  vec3 sssWrapTint = mix(diffuseColor.rgb, uSssShadowColor, 0.72);
  vec3 sssL;
  vec3 sssLightCol;
  float sssNdotL;
  float sssWrap;
  float sssWrapExcess;
  vec3 sssBackDir;
  float sssBack;
  #if ( NUM_DIR_LIGHTS > 0 )
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
      sssL = directionalLights[ i ].direction;
      sssLightCol = directionalLights[ i ].color;
      sssNdotL = dot(geometryNormal, sssL);
      sssWrap = clamp((sssNdotL + 0.55) / 1.55, 0.0, 1.0);
      sssWrapExcess = max(0.0, sssWrap - max(0.0, sssNdotL));
      sssBackDir = normalize(sssL + geometryNormal * 0.45);
      sssBack = pow(clamp(dot(geometryViewDir, -sssBackDir), 0.0, 1.0), 3.0);
      sssAccum += sssLightCol * sssWrapTint * sssWrapExcess * 0.28;
      sssAccum += sssLightCol * uSssRimColor * (sssBack * 0.38 + sssFresnel * (0.16 + 0.34 * sssWrap) * 0.34);
    }
    #pragma unroll_loop_end
  #endif
  #if ( NUM_POINT_LIGHTS > 0 )
    IncidentLight sssPtLight;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      getPointLightInfo( pointLights[ i ], geometryPosition, sssPtLight );
      sssL = sssPtLight.direction;
      sssLightCol = sssPtLight.color;
      sssNdotL = dot(geometryNormal, sssL);
      sssWrap = clamp((sssNdotL + 0.55) / 1.55, 0.0, 1.0);
      sssWrapExcess = max(0.0, sssWrap - max(0.0, sssNdotL));
      sssBackDir = normalize(sssL + geometryNormal * 0.45);
      sssBack = pow(clamp(dot(geometryViewDir, -sssBackDir), 0.0, 1.0), 3.0);
      sssAccum += sssLightCol * sssWrapTint * sssWrapExcess * 0.22;
      sssAccum += sssLightCol * uSssRimColor * (sssBack * 0.32 + sssFresnel * (0.14 + 0.28 * sssWrap) * 0.28);
    }
    #pragma unroll_loop_end
  #endif
  reflectedLight.directDiffuse += sssAccum * uSssStrength * RECIPROCAL_PI;
}`,
      );
  };

  return uniforms;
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

function blendHexToward(baseHex: string, targetHex: string, amount: number): string {
  const c = new THREE.Color(baseHex).lerp(new THREE.Color(targetHex), amount);
  return `#${c.getHexString()}`;
}

/**
 * Derive a lively, multi-tone hand-sculpted Tò He clay palette from `FigurineDNA`.
 * Never washes the whole figurine in flat monochrome: preserves contrasting accent fins,
 * warm cream bellies, rosy cheeks, glossy sesame eyes, and golden folk trim!
 */
export function createClayMaterials(dna: FigurineDNA, glaze = false): ClayMaterialSet {
  const normalMap = getClayNormalTexture();
  const roughnessMap = getClayRoughnessTexture();
  const mixRatio = Math.max(0, Math.min(1, dna.mix / 100));
  const blend = mixPigments(dna.p1, dna.p2, mixRatio);
  const p1Meta = getPigmentMeta(dna.p1);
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

  // Compensate slightly for the roughnessMap's ~0.88 average multiplier so unglazed dough
  // stays soft-satin and glazed dough stays glossy with micro-grain breakup.
  const clayRough = glaze ? 0.26 : 0.54;
  const clayClearcoat = glaze ? 0.72 : 0.16;
  const clayClearRough = glaze ? 0.14 : 0.38;
  const clayNormalScale = new THREE.Vector2(glaze ? 0.22 : 0.34, glaze ? 0.22 : 0.34);

  const makeClay = (
    color: THREE.ColorRepresentation,
    roughOffset = 0,
    shaderOpts?: Partial<ClayShaderOptions>,
  ) => {
    const baseHex = `#${new THREE.Color(color).getHexString()}`;
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: Math.max(0.16, Math.min(0.92, clayRough + roughOffset)),
      metalness: 0.0,
      clearcoat: clayClearcoat,
      clearcoatRoughness: clayClearRough,
      sheen: 0.36,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#FFF7E8'),
      normalMap,
      normalScale: clayNormalScale.clone(),
      roughnessMap,
    });
    applyClayShader(mat, {
      shadowHex: shaderOpts?.shadowHex ?? blendHexToward(baseHex, blend.shadowHex, 0.38),
      rimHex: shaderOpts?.rimHex ?? blendHexToward(baseHex, blend.rimHex, 0.45),
      sssStrength: shaderOpts?.sssStrength ?? 0.62,
      marbleColorA: shaderOpts?.marbleColorA,
      marbleColorB: shaderOpts?.marbleColorB,
      marbleBlendColor: shaderOpts?.marbleBlendColor ?? color,
      marbleMix: shaderOpts?.marbleMix ?? mixRatio,
      marbleSeed: shaderOpts?.marbleSeed ?? dna.seed,
      marbleStrength: shaderOpts?.marbleStrength ?? 0,
    });
    return mat;
  };

  const hasDualPigments = dna.p1 !== dna.p2;
  const accentHex = `#${accentCol.getHexString()}`;
  const accentRibbonA = blendHexToward(p1Meta.hex, accentHex, 0.42);
  const accentRibbonB = blendHexToward(p2Meta.hex, accentHex, 0.42);

  const primary = makeClay(primaryCol, 0, {
    shadowHex: blend.shadowHex,
    rimHex: blend.rimHex,
    sssStrength: 0.88,
    marbleColorA: p1Meta.hex,
    marbleColorB: hasDualPigments ? p2Meta.hex : p1Meta.highlightHex,
    marbleBlendColor: primaryCol,
    marbleMix: mixRatio,
    marbleSeed: dna.seed,
    marbleStrength: hasDualPigments ? 1.0 : 0.24,
  });
  const accent = makeClay(accentCol, -0.02, {
    shadowHex: blend.shadowHex,
    rimHex: blend.rimHex,
    sssStrength: 0.92,
    marbleColorA: accentRibbonA,
    marbleColorB: hasDualPigments ? accentRibbonB : p2Meta.highlightHex,
    marbleBlendColor: accentCol,
    marbleMix: mixRatio,
    marbleSeed: (dna.seed + 137) >>> 0,
    marbleStrength: hasDualPigments ? 0.48 : 0.16,
  });
  const cream = makeClay('#FFF5E2', 0.04, { sssStrength: 0.58 });
  const blush = makeClay('#F27885', 0.08, { sssStrength: 0.72 });
  const crimson = makeClay('#D63228', -0.03, { sssStrength: 0.68 });
  const jade = makeClay('#2D9A61', 0.0, { sssStrength: 0.64 });
  const navy = makeClay('#243354', 0.06, { sssStrength: 0.36 });
  const charcoal = makeClay('#2B2626', 0.06, { sssStrength: 0.28 });

  const gold = new THREE.MeshStandardMaterial({
    color: '#F3B63A',
    roughness: 0.34,
    metalness: 0.24,
    normalMap,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap,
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
    roughness: 0.94,
    metalness: 0.0,
    normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap,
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
    dispose: () => {
      for (const m of all) {
        clayUniformsRegistry.delete(m);
        m.dispose();
      }
    },
  };
}
