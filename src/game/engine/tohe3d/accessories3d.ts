/**
 * Physically Attached 3D Accessories, Continuous Tapered Bamboo Skewer, Crimson "Tò Te" Whistle,
 * and 3D Carved Bamboo-Comb Grooves for the Tò He 3D Clay Studio.
 *
 * Design invariants:
 *  - ZERO floating stickers: every hat conforms snugly to each mascot's 3D head socket with
 *    natural tilt & cast shadow; Sensu fan anchors to the mascot's side fin/paw; Lantern hangs
 *    from a real S-curved bamboo arm clamped onto the main bamboo skewer!
 *  - Continuous authentic bamboo skewer with node rings + crimson clay whistle + wooden stand.
 */
import * as THREE from 'three';
import {
  getGrooveViewAngles,
  type AccessoryId,
  type GrooveStroke,
} from '@/atelier/engine/figurineDna';
import { getGrooveTroughTextures, type ClayMaterialSet } from './clayMaterials';

export interface MascotSockets {
  /** Top-center of the mascot's skull where headwear rests snugly. */
  headPos: readonly [number, number, number];
  /** Reference skull radius so headwear scales harmoniously per mascot. */
  headRadius: number;
  /** Gentle backward tilt (radians, negative = tilts back) so eyes stay 100% open. */
  headTiltX: number;
  /** Physical attachment point on flank/paw for the 3D Sensu folding fan. */
  fanPos: readonly [number, number, number];
  fanRot: readonly [number, number, number];
  /** Main skewer Y height & lateral offset where the curved lantern bamboo hook attaches. */
  lanternStickY: number;
  lanternSideX: number;
  /** Ellipsoidal front body surface used to project 3D carved comb grooves accurately. */
  bodyCenter: readonly [number, number, number];
  bodyRadius: readonly [number, number, number];
}

export interface SkewerAssembly {
  group: THREE.Group;
  whistleGroup: THREE.Group;
  waveRings: THREE.Mesh[];
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Build the continuous 3D tapered bamboo skewer ("que tre") anchored into a crafted
 * bamboo-wood base peg, plus the signature crimson clay "tò te" whistle with animated wave rings!
 */
export function buildBambooSkewerAndWhistle(mats: ClayMaterialSet): SkewerAssembly {
  const group = new THREE.Group();
  group.name = 'bamboo-skewer-assembly';

  // 1. Continuous tapered bamboo skewer rising up through the figurine body
  const stickGeo = new THREE.CylinderGeometry(0.048, 0.068, 2.55, 16);
  const stick = new THREE.Mesh(stickGeo, mats.bamboo);
  stick.position.set(0, -0.78, 0);
  group.add(stick);

  // Two subtle bamboo node rings along lower shaft
  for (const ny of [-0.95, -1.52]) {
    const node = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 10, 20), mats.bamboo);
    node.rotation.x = Math.PI * 0.5;
    node.position.set(0, ny, 0);
    group.add(node);
  }

  // 2. Sculpted wooden stand / rice-dough anchor mound at the bottom of the stick
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 24), mats.wood);
  standBase.position.set(0, -2.02, 0);
  group.add(standBase);

  const standRim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.032, 12, 28), mats.bamboo);
  standRim.rotation.x = Math.PI * 0.5;
  standRim.position.set(0, -1.96, 0);
  group.add(standRim);

  // 3. Hand-pinched crimson clay "tò te" whistle bound onto the stick
  const whistleGroup = new THREE.Group();
  whistleGroup.name = 'whistle-tote';
  whistleGroup.position.set(0, -1.32, 0.02);

  // Main glossy red clay whistle body (teardrop/pea-whistle bulb)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), mats.crimson);
  bulb.scale.set(1.15, 0.92, 0.98);
  bulb.position.set(0.05, 0, 0.06);
  whistleGroup.add(bulb);

  // Tapered mouthpiece barrel angling slightly outward
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 0.22, 14), mats.crimson);
  mouth.rotation.z = -Math.PI * 0.36;
  mouth.position.set(0.18, 0.045, 0.06);
  whistleGroup.add(mouth);

  // Dark sound slit hole on top of whistle
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.06), mats.eye);
  slit.position.set(0.08, 0.115, 0.08);
  whistleGroup.add(slit);

  // Golden thread coil binding the whistle onto the bamboo stick
  for (const ty of [-0.045, 0, 0.045]) {
    const twine = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 8, 18), mats.gold);
    twine.rotation.x = Math.PI * 0.5;
    twine.position.set(0, ty, -0.02);
    whistleGroup.add(twine);
  }

  // Animated soundwave rings radiating when whistle is tapped
  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i += 1) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: i === 0 ? '#E11D48' : '#F59E0B',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.20, 28), ringMat);
    ring.position.set(0.24, 0.05, 0.14);
    whistleGroup.add(ring);
    waveRings.push(ring);
  }

  group.add(whistleGroup);
  enableShadows(group, true, true);
  for (const r of waveRings) {
    r.castShadow = false;
    r.receiveShadow = false;
  }

  return { group, whistleGroup, waveRings };
}

/**
 * Build one of the 6 physically integrated 3D cultural accessories positioned cleanly
 * onto the mascot's 3D sockets.
 */
export function buildAccessory3D(
  accId: AccessoryId,
  sockets: MascotSockets,
  mats: ClayMaterialSet,
): THREE.Group | null {
  if (accId === 'none') return null;
  const root = new THREE.Group();
  root.name = `acc3d-${accId}`;

  const [hx, hy, hz] = sockets.headPos;
  const hr = sockets.headRadius;

  if (accId === 'nonla') {
    const hat = new THREE.Group();
    // Seat snugly onto upper skull with slight graceful backward tilt so eyes shine
    hat.position.set(hx, hy - hr * 0.12, hz - hr * 0.05);
    hat.rotation.x = sockets.headTiltX;

    // Curved woven conical palm-leaf profile (authentic Vietnamese Nón Lá flare)
    const rimR = hr * 1.62;
    const coneH = hr * 1.12;
    const profile = [
      new THREE.Vector2(0.01, coneH),
      new THREE.Vector2(rimR * 0.36, coneH * 0.64),
      new THREE.Vector2(rimR * 0.72, coneH * 0.28),
      new THREE.Vector2(rimR, 0.0),
      new THREE.Vector2(rimR * 0.96, -0.025),
      new THREE.Vector2(rimR * 0.52, coneH * 0.22),
      new THREE.Vector2(0.02, coneH * 0.86),
    ];
    const coneGeo = new THREE.LatheGeometry(profile, 36);
    const cone = new THREE.Mesh(coneGeo, mats.straw);
    hat.add(cone);

    // Hand-stitched outer bamboo rim hoop (vành nón)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR * 0.99, 0.024, 10, 36), mats.bamboo);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = -0.006;
    hat.add(rim);

    // Delicate inner bamboo rib rings visible on outer cone
    for (const frac of [0.35, 0.68]) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(rimR * frac, 0.011, 8, 32),
        mats.bamboo,
      );
      rib.rotation.x = Math.PI * 0.5;
      rib.position.y = coneH * (1 - frac) * 0.98;
      hat.add(rib);
    }

    // Crimson silk top-knot ("chóp nón")
    const topKnot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), mats.crimson);
    topKnot.scale.set(1, 0.78, 1);
    topKnot.position.y = coneH + 0.015;
    hat.add(topKnot);

    // Delicate crimson silk chin strap curving cleanly OUTSIDE the cheeks & tied neatly under the right brim
    for (const side of [-1, 1]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * hr * 1.02, 0.01, -0.02),
        new THREE.Vector3(side * hr * 1.14, -hr * 0.28, hr * 0.14),
        new THREE.Vector3(side * hr * 0.96, -hr * 0.56, hr * 0.28),
      ]);
      const strap = new THREE.Mesh(
        new THREE.TubeGeometry(strapCurve, 14, 0.017, 8, false),
        mats.crimson,
      );
      hat.add(strap);
    }

    // Cute crimson ribbon knot tucked neatly beneath the right brim edge
    const bowSide = new THREE.Group();
    bowSide.position.set(rimR * 0.58, -0.04, rimR * 0.34);
    bowSide.rotation.set(0.15, 0.55, -0.18);
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.015, 8, 16), mats.crimson);
      loop.position.set(s * 0.04, 0, 0);
      loop.scale.set(1.22, 0.72, 0.65);
      bowSide.add(loop);
    }
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), mats.crimson);
    bowSide.add(bowCenter);
    hat.add(bowSide);

    root.add(hat);
  } else if (accId === 'hanbok') {
    const crown = new THREE.Group();
    crown.position.set(hx, hy - hr * 0.02, hz - hr * 0.04);
    crown.rotation.x = sockets.headTiltX * 0.55;

    const r = hr * 0.58;
    const h = hr * 0.56;
    // Faceted royal Jokduri hexagonal velvet crown
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 0.82, h, 6), mats.navy);
    body.position.y = h * 0.5;
    crown.add(body);

    const topCap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.navy);
    topCap.scale.set(1, 0.32, 1);
    topCap.position.y = h * 0.94;
    crown.add(topCap);

    // Golden royal rim trim
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.024, 10, 24), mats.gold);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.04;
    crown.add(goldRim);

    // Front jewel cluster (ruby center, jade & pearl flanking gems, gold crown finial)
    const jewels: Array<{ pos: [number, number, number]; radius: number; mat: THREE.Material }> = [
      { pos: [0, h * 0.56, r * 0.96], radius: 0.058, mat: mats.crimson },
      { pos: [-r * 0.44, h * 0.44, r * 0.82], radius: 0.044, mat: mats.jade },
      { pos: [r * 0.44, h * 0.44, r * 0.82], radius: 0.044, mat: mats.jade },
      { pos: [0, h * 0.92, r * 0.58], radius: 0.042, mat: mats.cream },
      { pos: [0, h * 1.18, 0], radius: 0.062, mat: mats.gold },
    ];
    for (const j of jewels) {
      const gem = new THREE.Mesh(new THREE.SphereGeometry(j.radius, 14, 12), j.mat);
      gem.position.set(...j.pos);
      crown.add(gem);
    }

    // Twin flowing crimson silk ribbons draping behind the head
    for (const side of [-1, 1]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * r * 0.35, h * 0.35, -r * 0.78),
        new THREE.Vector3(side * r * 0.56, -hr * 0.25, -hr * 0.78),
        new THREE.Vector3(side * r * 0.72, -hr * 0.78, -hr * 0.62),
      ]);
      const ribbon = new THREE.Mesh(
        new THREE.TubeGeometry(ribCurve, 12, 0.026, 8, false),
        mats.crimson,
      );
      crown.add(ribbon);
    }

    root.add(crown);
  } else if (accId === 'beret') {
    const beret = new THREE.Group();
    beret.position.set(hx - hr * 0.06, hy - hr * 0.06, hz - hr * 0.02);
    beret.rotation.set(sockets.headTiltX * 0.7, 0.08, -0.22);

    const r = hr * 1.18;
    // Snug dark crimson headband hugging the skull
    const band = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.78, 0.048, 12, 28), mats.crimson);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.02;
    beret.add(band);

    // Puffy hand-molded beret crown
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mats.crimson);
    puff.scale.set(1.06, 0.42, 1.02);
    puff.position.set(-hr * 0.08, hr * 0.26, 0);
    beret.add(puff);

    // Iconic curved French beret stem on top
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-hr * 0.08, hr * 0.64, 0),
      new THREE.Vector3(-hr * 0.02, hr * 0.80, -0.02),
      new THREE.Vector3(hr * 0.14, hr * 0.76, -0.03),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.028, 8, false), mats.crimson);
    beret.add(stem);

    root.add(beret);
  } else if (accId === 'ushanka') {
    const hat = new THREE.Group();
    hat.position.set(hx, hy - hr * 0.10, hz - hr * 0.02);
    hat.rotation.x = sockets.headTiltX * 0.5;

    const r = hr * 1.04;
    // Rounded quilted slate-navy crown cap
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      mats.navy,
    );
    dome.scale.set(1.04, 0.82, 1.02);
    dome.position.y = -hr * 0.08;
    hat.add(dome);

    // Plush cream fur front cuff perched neatly above brows
    const cuff = new THREE.Mesh(new THREE.CapsuleGeometry(hr * 0.26, hr * 1.08, 10, 18), mats.fur);
    cuff.rotation.z = Math.PI * 0.5;
    cuff.position.set(0, hr * 0.22, hr * 0.72);
    cuff.scale.set(1, 1, 0.58);
    hat.add(cuff);

    // Golden star emblem centered on front fur cuff
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(hr * 0.14, 0), mats.gold);
    star.scale.set(1, 1, 0.36);
    star.position.set(0, hr * 0.24, hr * 0.88);
    hat.add(star);

    // True 3D plush earflaps hugging gently down BOTH sides of the cheeks!
    for (const side of [-1, 1]) {
      const flapGroup = new THREE.Group();
      flapGroup.position.set(side * hr * 1.02, -hr * 0.18, hr * 0.04);
      flapGroup.rotation.z = side * 0.14;

      const outerFlap = new THREE.Mesh(
        new THREE.CapsuleGeometry(hr * 0.18, hr * 0.54, 8, 14),
        mats.navy,
      );
      outerFlap.scale.set(0.62, 1, 1.05);
      flapGroup.add(outerFlap);

      const furLining = new THREE.Mesh(
        new THREE.CapsuleGeometry(hr * 0.15, hr * 0.48, 8, 14),
        mats.fur,
      );
      furLining.scale.set(0.45, 0.96, 0.96);
      furLining.position.set(-side * hr * 0.055, 0, 0.02);
      flapGroup.add(furLining);

      hat.add(flapGroup);
    }

    root.add(hat);
  } else if (accId === 'sensu') {
    // Physically held pleated 3D Japanese folding fan tucked directly into the mascot's side socket
    const fan = new THREE.Group();
    fan.position.set(...sockets.fanPos);
    fan.rotation.set(...sockets.fanRot);

    // Short sculpted bamboo stem anchoring cleanly into body/fin
    const mountPin = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.26, 10), mats.bamboo);
    mountPin.rotation.z = Math.PI * 0.35;
    mountPin.position.set(-0.08, -0.04, -0.02);
    fan.add(mountPin);

    // Golden rivet pivot
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mats.gold);
    fan.add(rivet);

    // 9 pleated folding ribs & ivory paper leaves spanning 116 degrees
    const leafCount = 9;
    const totalSpan = 1.95;
    const fanR = 0.56;
    for (let i = 0; i < leafCount; i += 1) {
      const frac = i / (leafCount - 1);
      const ang = -totalSpan * 0.5 + frac * totalSpan;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, fanR * 0.98, 0.012), mats.bamboo);
      rib.position.set(Math.sin(ang) * fanR * 0.48, Math.cos(ang) * fanR * 0.48, 0);
      rib.rotation.z = -ang;
      fan.add(rib);

      if (i < leafCount - 1) {
        const midAng = ang + (totalSpan / (leafCount - 1)) * 0.5;
        const leafW = (totalSpan / (leafCount - 1)) * fanR * 0.86;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, fanR * 0.62, 0.012), mats.paper);
        leaf.position.set(
          Math.sin(midAng) * fanR * 0.66,
          Math.cos(midAng) * fanR * 0.66,
          i % 2 === 0 ? 0.012 : -0.012,
        );
        leaf.rotation.z = -midAng;
        leaf.rotation.y = i % 2 === 0 ? 0.28 : -0.28;
        fan.add(leaf);
      }
    }

    // Crimson sun medallion painted on the center of the fan
    const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.026, 22), mats.crimson);
    sun.rotation.x = Math.PI * 0.5;
    sun.position.set(0, fanR * 0.64, 0.018);
    fan.add(sun);

    root.add(fan);
  } else if (accId === 'lantern') {
    // REAL curved miniature bamboo arm clamped straight onto the main bamboo skewer!
    const side = sockets.lanternSideX >= 0 ? 1 : -1;
    const clampY = sockets.lanternStickY;
    const tipX = sockets.lanternSideX;
    const tipY = clampY + 0.58;

    // Crimson twine clamp wrapping the main bamboo stick
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.022, 10, 18), mats.crimson);
    clamp.rotation.x = Math.PI * 0.5;
    clamp.position.set(0, clampY, 0);
    root.add(clamp);

    // Graceful S-curved miniature bamboo arm rising from the skewer to hold the lantern
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, clampY, 0),
      new THREE.Vector3(side * Math.abs(tipX) * 0.42, clampY + 0.16, 0.06),
      new THREE.Vector3(side * Math.abs(tipX) * 0.92, tipY + 0.16, 0.08),
      new THREE.Vector3(tipX, tipY + 0.04, 0.06),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 22, 0.022, 8, false), mats.bamboo);
    root.add(arm);

    // Hanging cord from arm tip to lantern top ring
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), mats.gold);
    cord.position.set(tipX, tipY - 0.04, 0.06);
    root.add(cord);

    // Ribbed crimson silk festival lantern globe
    const lanternGroup = new THREE.Group();
    lanternGroup.name = 'lantern-pendulum';
    lanternGroup.position.set(tipX, tipY - 0.28, 0.06);

    const lanternMat = mats.crimson.clone();
    lanternMat.emissive = new THREE.Color('#FF6A2A');
    lanternMat.emissiveIntensity = 0.52;

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.205, 22, 16), lanternMat);
    globe.scale.set(1.06, 0.90, 1.06);
    lanternGroup.add(globe);

    // Subtle golden meridian ribs around the silk lantern
    for (let i = 0; i < 4; i += 1) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.009, 8, 24), mats.gold);
      rib.rotation.y = (i / 4) * Math.PI;
      rib.scale.set(1.05, 0.90, 1.05);
      lanternGroup.add(rib);
    }

    // Gold top & bottom lantern caps
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.045, 16), mats.gold);
    topCap.position.y = 0.185;
    lanternGroup.add(topCap);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.045, 16), mats.gold);
    botCap.position.y = -0.185;
    lanternGroup.add(botCap);

    // Hanging crimson silk tassel + gold bead
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.gold);
    bead.position.y = -0.235;
    lanternGroup.add(bead);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 12), mats.crimson);
    tassel.position.y = -0.34;
    lanternGroup.add(tassel);

    // Warm golden festival PointLight radiating onto the clay figurine!
    const lanternLight = new THREE.PointLight('#FFB04A', 1.8, 3.2, 1.8);
    lanternLight.position.set(0, 0, 0.08);
    lanternGroup.add(lanternLight);

    root.add(lanternGroup);
  }

  enableShadows(root, true, true);
  return root;
}

/** Canonical mascot-space view-plane framing for 6-integer 3D raycasted comb strokes. */
export const CARVE_VIEW_CENTER_Y = 0.12;
export const CARVE_VIEW_HALF_EXTENT = 1.45;

const GROOVE_TOOTH_SPACING = 0.042;
const GROOVE_RIBBON_HALF_WIDTH = 0.019;
const GROOVE_SURFACE_LIFT = 0.0022;
const GROOVE_DEPTH_JUMP_THRESHOLD = 0.14;
const GROOVE_NORMAL_DOT_THRESHOLD = 0.25;
const GROOVE_RAY_ORIGIN_Z = 3.2;

/**
 * Collect only carvable clay meshes inside a mascot group (excludes glossy sesame eyes
 * and unlit white eye-glint spheres).
 */
export function collectCarvableClayMeshes(
  mascotGroup: THREE.Group,
  mats: ClayMaterialSet,
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  mascotGroup.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    const mat = mesh.material;
    if (!mat || Array.isArray(mat)) return;
    if (mat === mats.eye) return;
    if (mat instanceof THREE.MeshBasicMaterial) return;
    meshes.push(mesh);
  });
  return meshes;
}

interface RibbonSample {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  depth: number;
  color: THREE.Color;
}

function getMeshClayColor(mesh: THREE.Object3D, fallback: THREE.Color): THREE.Color {
  const mat = (mesh as THREE.Mesh).material;
  if (mat && !Array.isArray(mat) && 'color' in mat && (mat as THREE.MeshStandardMaterial).color instanceof THREE.Color) {
    return (mat as THREE.MeshStandardMaterial).color;
  }
  return fallback;
}

function splitToothSamplesIntoSegments(
  samples: ReadonlyArray<RibbonSample | null>,
  maxStepDist: number,
): RibbonSample[][] {
  const segments: RibbonSample[][] = [];
  let current: RibbonSample[] = [];

  for (const sample of samples) {
    if (!sample) {
      if (current.length >= 2) segments.push(current);
      current = [];
      continue;
    }

    if (current.length > 0) {
      const prev = current[current.length - 1];
      const depthJump = Math.abs(sample.depth - prev.depth);
      const spatialJump = sample.point.distanceTo(prev.point);
      const normalDot = sample.normal.dot(prev.normal);
      if (
        depthJump > GROOVE_DEPTH_JUMP_THRESHOLD ||
        spatialJump > maxStepDist ||
        normalDot < GROOVE_NORMAL_DOT_THRESHOLD
      ) {
        if (current.length >= 2) segments.push(current);
        current = [sample];
        continue;
      }
    }

    current.push(sample);
  }

  if (current.length >= 2) segments.push(current);
  return segments;
}

function buildSurfaceRibbonGeometry(
  segment: readonly RibbonSample[],
  fallbackTangent: THREE.Vector3,
): THREE.BufferGeometry {
  const n = segment.length;
  const positions = new Float32Array(n * 2 * 3);
  const normals = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = new Uint16Array((n - 1) * 6);

  // Arc-length parameterization along v for even end-cap tapering on curved surfaces
  const arcLen = new Float32Array(n);
  let totalLen = 0;
  for (let i = 1; i < n; i += 1) {
    totalLen += segment[i].point.distanceTo(segment[i - 1].point);
    arcLen[i] = totalLen;
  }
  const invTotalLen = totalLen > 1e-6 ? 1 / totalLen : 1 / Math.max(1, n - 1);

  const tangent = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const center = new THREE.Vector3();
  const left = new THREE.Vector3();
  const right = new THREE.Vector3();

  for (let i = 0; i < n; i += 1) {
    const sample = segment[i];
    const normal = sample.normal;

    if (i === 0) {
      tangent.subVectors(segment[1].point, segment[0].point);
    } else if (i === n - 1) {
      tangent.subVectors(segment[n - 1].point, segment[n - 2].point);
    } else {
      tangent.subVectors(segment[i + 1].point, segment[i - 1].point);
    }

    // Project tangent onto the local surface tangent plane
    tangent.addScaledVector(normal, -tangent.dot(normal));
    if (tangent.lengthSq() < 1e-8) {
      tangent.copy(fallbackTangent).addScaledVector(normal, -fallbackTangent.dot(normal));
    }
    if (tangent.lengthSq() < 1e-8) {
      const refAxis = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      tangent.crossVectors(normal, refAxis);
    }
    tangent.normalize();

    // B = N x T => T x B = +N so quad winding (L_i, L_{i+1}, R_i) faces outward along +N
    binormal.crossVectors(normal, tangent).normalize();

    center.copy(sample.point).addScaledVector(normal, GROOVE_SURFACE_LIFT);
    left.copy(center).addScaledVector(binormal, -GROOVE_RIBBON_HALF_WIDTH);
    right.copy(center).addScaledVector(binormal, GROOVE_RIBBON_HALF_WIDTH);

    const vCoord = totalLen > 1e-6 ? arcLen[i] * invTotalLen : i / (n - 1);
    const vIdx = i * 2;
    positions[vIdx * 3] = left.x;
    positions[vIdx * 3 + 1] = left.y;
    positions[vIdx * 3 + 2] = left.z;
    positions[(vIdx + 1) * 3] = right.x;
    positions[(vIdx + 1) * 3 + 1] = right.y;
    positions[(vIdx + 1) * 3 + 2] = right.z;

    normals[vIdx * 3] = normal.x;
    normals[vIdx * 3 + 1] = normal.y;
    normals[vIdx * 3 + 2] = normal.z;
    normals[(vIdx + 1) * 3] = normal.x;
    normals[(vIdx + 1) * 3 + 1] = normal.y;
    normals[(vIdx + 1) * 3 + 2] = normal.z;

    uvs[vIdx * 2] = 0;
    uvs[vIdx * 2 + 1] = vCoord;
    uvs[(vIdx + 1) * 2] = 1;
    uvs[(vIdx + 1) * 2 + 1] = vCoord;
  }

  for (let i = 0; i < n - 1; i += 1) {
    const base = i * 2;
    const tri = i * 6;
    indices[tri] = base;
    indices[tri + 1] = base + 2;
    indices[tri + 2] = base + 1;
    indices[tri + 3] = base + 1;
    indices[tri + 4] = base + 2;
    indices[tri + 5] = base + 3;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

/**
 * Raycast quantized bamboo-comb strokes (legacy 4-int front strokes or 6-int rotated strokes
 * `[x0, y0, x1, y1, yawQ, pitchQ]`) directly onto the mascot's 3D clay meshes and build
 * flush, surface-conforming recessed clay ribbon channels!
 */
export function buildCarvedGrooves3D(
  grooves: readonly GrooveStroke[],
  sockets: MascotSockets,
  mats: ClayMaterialSet,
  mascotGroup?: THREE.Group,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'carved-grooves-3d';
  if (grooves.length === 0 || !mascotGroup) return group;

  const carvableMeshes = collectCarvableClayMeshes(mascotGroup, mats);
  if (carvableMeshes.length === 0) return group;

  mascotGroup.updateMatrixWorld(true);
  const mascotWorldMatrix = mascotGroup.matrixWorld.clone();
  const invMascotWorldMatrix = mascotWorldMatrix.clone().invert();

  const troughTextures = getGrooveTroughTextures();
  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const getRibbonMaterial = (baseColor: THREE.Color): THREE.MeshStandardMaterial => {
    const key = baseColor.getHexString();
    const cached = matCache.get(key);
    if (cached) return cached;

    const mat = new THREE.MeshStandardMaterial({
      color: troughTextures ? baseColor.clone() : baseColor.clone().multiplyScalar(0.58),
      map: troughTextures?.aoColorMap ?? null,
      normalMap: troughTextures?.normalMap ?? null,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: Math.min(0.86, mats.primary.roughness + 0.14),
      metalness: 0.0,
      transparent: Boolean(troughTextures),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.FrontSide,
    });
    matCache.set(key, mat);
    return mat;
  };

  const raycaster = new THREE.Raycaster();
  const [cx, cy] = sockets.bodyCenter;
  const [rx, ry] = sockets.bodyRadius;

  const originLocal = new THREE.Vector3();
  const dirLocal = new THREE.Vector3();
  const originWorld = new THREE.Vector3();
  const dirWorld = new THREE.Vector3();
  const strokeDirLocal = new THREE.Vector3();

  for (const stroke of grooves) {
    const u0 = stroke[0] / 255;
    const v0 = stroke[1] / 255;
    const u1 = stroke[2] / 255;
    const v1 = stroke[3] / 255;
    const { yaw, pitch } = getGrooveViewAngles(stroke);

    const isFull3D = stroke.length === 6;
    const toViewXY = (u: number, v: number): [number, number] =>
      isFull3D
        ? [(u - 0.5) * 2 * CARVE_VIEW_HALF_EXTENT, CARVE_VIEW_CENTER_Y + (0.5 - v) * 2 * CARVE_VIEW_HALF_EXTENT]
        : [cx + (u - 0.5) * 1.44 * rx, cy + (0.5 - v) * 1.44 * ry];

    const [vx0, vy0] = toViewXY(u0, v0);
    const [vx1, vy1] = toViewXY(u1, v1);
    const dvx = vx1 - vx0;
    const dvy = vy1 - vy0;
    const strokeLen = Math.hypot(dvx, dvy);
    if (strokeLen < 0.01) continue;

    // Perpendicular unit vector in view space for the 3 parallel comb teeth
    const pvx = -dvy / strokeLen;
    const pvy = dvx / strokeLen;

    // Inverse of figurinePivot's (pitch, yaw) rotation transforms view rays into mascot-local space
    const qInv = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'XYZ')).invert();
    strokeDirLocal.set(dvx / strokeLen, dvy / strokeLen, 0).applyQuaternion(qInv).normalize();

    const sampleCount = Math.max(10, Math.min(28, Math.ceil(strokeLen / 0.035)));
    const maxStepDist = Math.max(0.18, (strokeLen / sampleCount) * 3.5);

    for (const toothIdx of [-1, 0, 1]) {
      const offX = pvx * GROOVE_TOOTH_SPACING * toothIdx;
      const offY = pvy * GROOVE_TOOTH_SPACING * toothIdx;
      const toothSamples: Array<RibbonSample | null> = [];

      for (let s = 0; s <= sampleCount; s += 1) {
        const f = s / sampleCount;
        const vx = vx0 + dvx * f + offX;
        const vy = vy0 + dvy * f + offY;

        originLocal.set(vx, vy, GROOVE_RAY_ORIGIN_Z).applyQuaternion(qInv);
        dirLocal.set(0, 0, -1).applyQuaternion(qInv).normalize();

        originWorld.copy(originLocal).applyMatrix4(mascotWorldMatrix);
        dirWorld.copy(dirLocal).transformDirection(mascotWorldMatrix).normalize();

        raycaster.set(originWorld, dirWorld);
        const hits = raycaster.intersectObjects(carvableMeshes, false);
        if (hits.length === 0) {
          toothSamples.push(null);
          continue;
        }

        const hit = hits[0];
        const pointLocal = hit.point.clone().applyMatrix4(invMascotWorldMatrix);
        const normalLocal = hit.face
          ? hit.face.normal
              .clone()
              .transformDirection(hit.object.matrixWorld)
              .transformDirection(invMascotWorldMatrix)
              .normalize()
          : dirLocal.clone().negate();

        // Ensure normal faces outward toward the ray origin
        if (normalLocal.dot(dirLocal) > 0) {
          normalLocal.negate();
        }

        toothSamples.push({
          point: pointLocal,
          normal: normalLocal,
          depth: hit.distance,
          color: getMeshClayColor(hit.object, mats.primary.color),
        });
      }

      const segments = splitToothSamplesIntoSegments(toothSamples, maxStepDist);
      for (const segment of segments) {
        const midSample = segment[Math.floor(segment.length * 0.5)];
        const geo = buildSurfaceRibbonGeometry(segment, strokeDirLocal);
        const ribbon = new THREE.Mesh(geo, getRibbonMaterial(midSample.color));
        ribbon.castShadow = false;
        ribbon.receiveShadow = true;
        ribbon.renderOrder = 2;
        group.add(ribbon);
      }
    }
  }

  return group;
}
