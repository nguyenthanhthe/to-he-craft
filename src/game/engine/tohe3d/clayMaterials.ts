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

let cachedClayBump: THREE.CanvasTexture | null = null;
let cachedBambooTex: THREE.CanvasTexture | null = null;
let cachedWovenTrayTex: THREE.CanvasTexture | null = null;
let cachedStrawTex: THREE.CanvasTexture | null = null;
let cachedWoodTex: THREE.CanvasTexture | null = null;
let cachedGrooveTrough: GrooveTroughTextures | null = null;

export interface GrooveTroughTextures {
  normalMap: THREE.CanvasTexture;
  aoColorMap: THREE.CanvasTexture;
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

/** Subtle organic satin rice-dough bump map (micro-grain + hand-rolled warmth). */
export function getClayBumpTexture(): THREE.CanvasTexture {
  if (cachedClayBump) return cachedClayBump;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sampleGrooveHeight(u: number, v: number): number {
  const ax = Math.abs((u - 0.5) * 2);
  const endFade = smoothstep(0, 0.14, v) * smoothstep(0, 0.14, 1 - v);
  let profile = 0;
  if (ax < 0.62) {
    const t = ax / 0.62;
    profile -= 0.88 * Math.pow(Math.cos(t * Math.PI * 0.5), 1.5);
  }
  if (ax > 0.52 && ax < 0.94) {
    const lipT = (ax - 0.52) / 0.42;
    profile += 0.24 * Math.sin(lipT * Math.PI);
  }
  return profile * endFade;
}

/**
 * Procedural tangent-space normal map + warm ambient-occlusion/alpha map for flush
 * recessed bamboo-comb clay grooves with soft displaced clay lips and tapered ends.
 * Returns null gracefully when `document` is unavailable (e.g. headless Node tests).
 */
export function getGrooveTroughTextures(): GrooveTroughTextures | null {
  if (cachedGrooveTrough) return cachedGrooveTrough;
  if (typeof document === 'undefined') return null;

  const w = 64;
  const h = 64;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nctx = normalCanvas.getContext('2d');

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = w;
  aoCanvas.height = h;
  const actx = aoCanvas.getContext('2d');

  if (nctx && actx) {
    const nImg = nctx.createImageData(w, h);
    const aImg = actx.createImageData(w, h);
    const eps = 1 / w;
    const slopeStrength = 0.62;

    for (let py = 0; py < h; py += 1) {
      // Three.js CanvasTexture defaults to flipY = true, so py=0 is v=1
      const v = 1 - py / (h - 1);
      const endFade = smoothstep(0, 0.14, v) * smoothstep(0, 0.14, 1 - v);
      for (let px = 0; px < w; px += 1) {
        const u = px / (w - 1);
        const ax = Math.abs((u - 0.5) * 2);

        const dhdu =
          (sampleGrooveHeight(Math.min(1, u + eps), v) - sampleGrooveHeight(Math.max(0, u - eps), v)) /
          (2 * eps);
        const dhdv =
          (sampleGrooveHeight(u, Math.min(1, v + eps)) - sampleGrooveHeight(u, Math.max(0, v - eps))) /
          (2 * eps);

        let nx = -dhdu * slopeStrength;
        let ny = -dhdv * slopeStrength;
        let nz = 1;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const idx = (py * w + px) * 4;
        nImg.data[idx] = Math.round(128 + nx * 127);
        nImg.data[idx + 1] = Math.round(128 + ny * 127);
        nImg.data[idx + 2] = Math.round(128 + nz * 127);
        nImg.data[idx + 3] = 255;

        // Warm recessed AO in the concave center, subtle sunlit clay lip on both flanks
        const troughDepth = ax < 0.62 ? Math.pow(Math.cos((ax / 0.62) * Math.PI * 0.5), 1.45) : 0;
        const lipLift = ax > 0.56 && ax < 0.92 ? Math.sin(((ax - 0.56) / 0.36) * Math.PI) : 0;
        const aoR = Math.min(255, Math.round(255 * (1 - troughDepth * 0.54 * endFade + lipLift * 0.08 * endFade)));
        const aoG = Math.min(255, Math.round(255 * (1 - troughDepth * 0.60 * endFade + lipLift * 0.06 * endFade)));
        const aoB = Math.min(255, Math.round(255 * (1 - troughDepth * 0.64 * endFade + lipLift * 0.03 * endFade)));
        const edgeAlpha = 1 - smoothstep(0.76, 1.0, ax);
        const alpha = Math.round(255 * Math.min(1, edgeAlpha * endFade * 0.94));

        aImg.data[idx] = aoR;
        aImg.data[idx + 1] = aoG;
        aImg.data[idx + 2] = aoB;
        aImg.data[idx + 3] = alpha;
      }
    }
    nctx.putImageData(nImg, 0, 0);
    actx.putImageData(aImg, 0, 0);
  }

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.ClampToEdgeWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;

  const aoColorMap = new THREE.CanvasTexture(aoCanvas);
  aoColorMap.colorSpace = THREE.SRGBColorSpace;
  aoColorMap.wrapS = THREE.ClampToEdgeWrapping;
  aoColorMap.wrapT = THREE.ClampToEdgeWrapping;

  cachedGrooveTrough = { normalMap, aoColorMap };
  return cachedGrooveTrough;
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
 * Derive a lively, multi-tone hand-sculpted Tò He clay palette from `FigurineDNA`.
 * Never washes the whole figurine in flat monochrome: preserves contrasting accent fins,
 * warm cream bellies, rosy cheeks, glossy sesame eyes, and golden folk trim!
 */
export function createClayMaterials(dna: FigurineDNA, glaze = false): ClayMaterialSet {
  const bump = getClayBumpTexture();
  const blend = mixPigments(dna.p1, dna.p2, Math.max(0.65, dna.mix / 100));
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

  const clayRough = glaze ? 0.24 : 0.48;
  const clayClearcoat = glaze ? 0.72 : 0.16;
  const clayClearRough = glaze ? 0.14 : 0.38;

  const makeClay = (color: THREE.ColorRepresentation, roughOffset = 0) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: Math.max(0.14, Math.min(0.85, clayRough + roughOffset)),
      metalness: 0.0,
      clearcoat: clayClearcoat,
      clearcoatRoughness: clayClearRough,
      sheen: 0.36,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#FFF7E8'),
      bumpMap: bump,
      bumpScale: 0.015,
    });

  const primary = makeClay(primaryCol);
  const accent = makeClay(accentCol, -0.02);
  const cream = makeClay('#FFF5E2', 0.04);
  const blush = makeClay('#F27885', 0.08);
  const crimson = makeClay('#D63228', -0.03);
  const jade = makeClay('#2D9A61', 0.0);
  const navy = makeClay('#243354', 0.06);
  const charcoal = makeClay('#2B2626', 0.06);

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
      for (const m of all) m.dispose();
    },
  };
}
