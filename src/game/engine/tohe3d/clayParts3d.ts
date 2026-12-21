/**
 * Procedural 3D Modular Clay Lump Primitives for Free Sculpt Mode.
 *
 * Builds smooth, tactile Vietnamese folk rice-dough clay pieces in 5 classic artisan shapes:
 *   1. `ball`      — Hand-rolled round dough bead / cheek / snout (tapers subtly along +Y)
 *   2. `teardrop`  — Pinched petal / ear / flame / tail droplet
 *   3. `coil`      — Rolled curving clay noodle / tail / horn / whisker
 *   4. `ribbon`    — Flattened wavy clay sash / wing / fin / mane
 *   5. `pinch_ear` — Cupped thumb-pinched folk animal ear / crest
 *
 * Every primitive originates near local y = 0 and extends along local +Y so that aligning
 * local +Y to the raycasted figurine surface normal embeds the base snugly into the clay!
 */
import * as THREE from 'three';
import {
  dequantizeClayPart,
  type ClayLumpPart,
  type ClayLumpShape,
  type ClayLumpTuple,
} from '@/atelier/engine/figurineDna';
import { getPigmentMeta, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import { getClayBumpTexture } from './clayMaterials';

function createPigmentClayMaterial(pigment: PigmentId, glaze: boolean): THREE.MeshPhysicalMaterial {
  const meta = getPigmentMeta(pigment);
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(meta.hex),
    roughness: glaze ? 0.24 : 0.44,
    metalness: 0.0,
    clearcoat: glaze ? 0.65 : 0.14,
    clearcoatRoughness: glaze ? 0.18 : 0.40,
    sheen: 0.42,
    sheenRoughness: 0.60,
    sheenColor: new THREE.Color('#FFF7E8'),
    bumpMap: getClayBumpTexture(),
    bumpScale: 0.015,
  });
}

function buildBallGeometry(sizeScale: number, stretchScale: number, taper01: number): THREE.BufferGeometry {
  const r = 0.16 * sizeScale;
  const h = r * 2.0 * stretchScale;
  const steps = 14;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps; // 0 at base, 1 at tip
    const ang = t * Math.PI;
    // Slight taper narrows upper half when taper01 > 0
    const taperFactor = 1 - taper01 * 0.45 * Math.pow(t, 1.4);
    const rad = Math.max(0.004, Math.sin(ang) * r * taperFactor);
    const y = (t - 0.18) * h; // Embed bottom 18% smoothly into surface
    pts.push(new THREE.Vector2(rad, y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function buildTeardropGeometry(sizeScale: number, stretchScale: number, taper01: number): THREE.BufferGeometry {
  const r = 0.15 * sizeScale;
  const h = 0.34 * sizeScale * stretchScale;
  const steps = 16;
  const pts: THREE.Vector2[] = [];
  const tipSharp = 0.75 + taper01 * 1.15;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    // Plump belly near t=0.28, pinching smoothly toward t=1.0
    const belly = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const tipPinch = Math.pow(1 - t, tipSharp * 0.55);
    const rad = i === 0 || i === steps ? 0.004 : Math.max(0.004, r * belly * (0.45 + 0.72 * tipPinch));
    const y = (t - 0.14) * h;
    pts.push(new THREE.Vector2(rad, y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function buildCoilGeometry(sizeScale: number, stretchScale: number, taper01: number): THREE.BufferGeometry {
  const len = 0.44 * sizeScale * stretchScale;
  const baseRadius = 0.068 * sizeScale;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04 * sizeScale, 0),
    new THREE.Vector3(0.04 * sizeScale, len * 0.30, 0.02 * sizeScale),
    new THREE.Vector3(0.11 * sizeScale, len * 0.64, -0.02 * sizeScale),
    new THREE.Vector3(0.05 * sizeScale, len * 0.94, 0.04 * sizeScale),
    new THREE.Vector3(-0.02 * sizeScale, len * 1.02, 0.07 * sizeScale),
  ]);
  const tubularSegs = 22;
  const radialSegs = 12;
  const geo = new THREE.TubeGeometry(curve, tubularSegs, baseRadius, radialSegs, false);

  // Taper radius smoothly from base to tip without tearing
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  const ringVerts = radialSegs + 1;
  for (let i = 0; i <= tubularSegs; i += 1) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    const scale = Math.max(0.18, 1 - taper01 * 0.72 * Math.pow(t, 1.1));
    for (let j = 0; j < ringVerts; j += 1) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildRibbonGeometry(sizeScale: number, stretchScale: number, taper01: number): THREE.BufferGeometry {
  const width = 0.19 * sizeScale;
  const length = 0.40 * sizeScale * stretchScale;
  const thickness = 0.042 * sizeScale;
  const geo = new THREE.BoxGeometry(width, length, thickness, 6, 16, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const rawY = pos.getY(i);
    const z = pos.getZ(i);
    const t = (rawY + length * 0.5) / Math.max(0.001, length); // 0..1
    const y = (t - 0.12) * length;
    // Gentle organic S-wave flutter + tapered tip width & rounded edges
    const edgeRound = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI * 0.92 + 0.08);
    const widthScale = Math.max(0.16, (1 - taper01 * 0.75 * t) * (0.65 + 0.35 * edgeRound));
    const waveZ = Math.sin(t * Math.PI * 1.6) * 0.055 * sizeScale * stretchScale;
    const thickScale = Math.max(0.35, 1 - taper01 * 0.5 * t);
    pos.setXYZ(i, x * widthScale, y, z * thickScale + waveZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildPinchEarGeometry(sizeScale: number, stretchScale: number, taper01: number): THREE.BufferGeometry {
  const r = 0.16 * sizeScale;
  const h = 0.32 * sizeScale * stretchScale;
  const geo = new THREE.SphereGeometry(r, 20, 16);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const rawY = pos.getY(i);
    const z = pos.getZ(i);
    const t = (rawY + r) / (2 * r); // 0 at bottom, 1 at top
    // Flatten front-to-back into a hand-pinched ear & cup slightly forward
    const pinchX = 1 - taper01 * 0.58 * Math.pow(t, 1.35);
    const zScale = 0.42 - taper01 * 0.14 * t;
    const cupZ = -Math.pow(x / Math.max(0.01, r), 2) * 0.045 * sizeScale;
    const ny = (t - 0.16) * h;
    pos.setXYZ(i, x * 0.96 * pinchX, ny, z * zScale + cupZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildClayLumpGeometry(
  shape: ClayLumpShape,
  sizePct: number,
  stretchPct: number,
  taperPct: number,
): THREE.BufferGeometry {
  const sizeScale = 0.52 + (Math.max(10, Math.min(100, sizePct)) / 100) * 1.05;
  const stretchScale = 0.55 + (Math.max(10, Math.min(100, stretchPct)) / 100) * 1.15;
  const taper01 = Math.max(0, Math.min(100, taperPct)) / 100;

  switch (shape) {
    case 'ball':
      return buildBallGeometry(sizeScale, stretchScale, taper01);
    case 'teardrop':
      return buildTeardropGeometry(sizeScale, stretchScale, taper01);
    case 'coil':
      return buildCoilGeometry(sizeScale, stretchScale, taper01);
    case 'ribbon':
      return buildRibbonGeometry(sizeScale, stretchScale, taper01);
    case 'pinch_ear':
      return buildPinchEarGeometry(sizeScale, stretchScale, taper01);
  }
}

export function buildClayLumpMesh(
  part: ClayLumpPart,
  glaze: boolean,
  options?: { selected?: boolean; preview?: boolean; partIndex?: number },
): THREE.Group {
  const holder = new THREE.Group();
  holder.position.set(part.pos[0], part.pos[1], part.pos[2]);
  holder.rotation.set(part.rot[0], part.rot[1], part.rot[2], 'XYZ');

  const geo = buildClayLumpGeometry(part.shape, part.size, part.stretch, part.taper);
  const mat = createPigmentClayMaterial(part.pigment, glaze);
  if (options?.preview) {
    mat.transparent = true;
    mat.opacity = 0.72;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !options?.preview;
  mesh.receiveShadow = !options?.preview;
  if (typeof options?.partIndex === 'number') {
    mesh.userData.clayPartIndex = options.partIndex;
  }
  holder.add(mesh);

  // Warm golden glow outline when selected (matching approved Stitch design)
  if (options?.selected) {
    const haloGeo = geo.clone();
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#FECD66',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.78,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.scale.setScalar(1.13);
    halo.raycast = () => {}; // Never block pointer raycasts
    holder.add(halo);
  }

  return holder;
}

/** Build the complete 3D group of all attached Free Sculpt clay lumps for a figurine. */
export function buildAttachedClayParts3D(
  parts: readonly ClayLumpTuple[] | undefined,
  glaze: boolean,
  selectedPartIndex: number | null = null,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'attached-clay-parts';
  if (!parts || parts.length === 0) return group;

  for (let i = 0; i < parts.length; i += 1) {
    const part = dequantizeClayPart(parts[i]);
    const meshGroup = buildClayLumpMesh(part, glaze, {
      selected: selectedPartIndex === i,
      partIndex: i,
    });
    group.add(meshGroup);
  }
  return group;
}
