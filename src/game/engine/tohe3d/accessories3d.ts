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
  decodeGroovePitch,
  decodeGrooveYaw,
  type AccessoryId,
  type GrooveStroke,
} from '@/atelier/engine/figurineDna';
import type { ClayMaterialSet } from './clayMaterials';
import { attachClayThickness, ensureClayThicknessOnGroup } from './clayThickness';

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

export type Scale3D = readonly [number, number, number];

export interface ClayScaleParams {
  squash: number;
  bounce?: number;
  morphSX?: number;
  morphSY?: number;
}

/**
 * Compute the non-uniform `(sx, sy, sz)` scale applied exclusively to the deformable
 * `clayBodyGroup` from Plumpness (`dna.squash`), elastic bounce, and Phase 2 sculpt morphing.
 */
export function computeClayBodyScale(params: ClayScaleParams): [number, number, number] {
  const squashFactor = 1 + (params.squash / 100) * 0.36;
  const bounce = params.bounce ?? 0;
  const bounceX = 1 + bounce * 0.14;
  const bounceY = 1 - bounce * 0.10;
  const morphSX = params.morphSX ?? 1;
  const morphSY = params.morphSY ?? 1;
  const sx = squashFactor * bounceX * morphSX;
  const sy = (1 / Math.sqrt(squashFactor)) * bounceY * morphSY;
  return [sx, sy, sx];
}

/**
 * Map an unscaled clay-surface anchor coordinate into `rigidPropsGroup` space under `clayScale`.
 */
export function computeScaledAnchorPosition(
  anchor: readonly [number, number, number],
  clayScale: Scale3D,
): [number, number, number] {
  return [anchor[0] * clayScale[0], anchor[1] * clayScale[1], anchor[2] * clayScale[2]];
}

/**
 * Compute the translation offset to apply to a rigid accessory root group so clay-anchored
 * props (headwear and `sensu`) track the scaled clay surface while `lantern` stays fixed on
 * the unscaled bamboo skewer at `(0, clampY, 0)`.
 */
export function computeScaledAccessoryOffset(
  accId: AccessoryId,
  sockets: MascotSockets,
  clayScale: Scale3D,
): [number, number, number] {
  if (accId === 'none' || accId === 'lantern') {
    return [0, 0, 0];
  }
  const anchor = accId === 'sensu' ? sockets.fanPos : sockets.headPos;
  return [
    anchor[0] * (clayScale[0] - 1),
    anchor[1] * (clayScale[1] - 1),
    anchor[2] * (clayScale[2] - 1),
  ];
}

/**
 * Compute the 3D position of the magnetic socket halo ring in `rigidPropsGroup` space.
 */
export function computeScaledSocketRingPosition(
  accId: Exclude<AccessoryId, 'none'>,
  sockets: MascotSockets,
  clayScale: Scale3D,
): [number, number, number] {
  if (accId === 'sensu') {
    return computeScaledAnchorPosition(sockets.fanPos, clayScale);
  }
  if (accId === 'lantern') {
    return [sockets.lanternSideX, sockets.lanternStickY + 0.34, 0.08];
  }
  const [hx, hy, hz] = computeScaledAnchorPosition(sockets.headPos, clayScale);
  return [hx, hy + 0.04, hz];
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  ensureClayThicknessOnGroup(obj);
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
  attachClayThickness(bulb, 'medium');
  whistleGroup.add(bulb);

  // Tapered mouthpiece barrel angling slightly outward
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 0.22, 14), mats.crimson);
  mouth.rotation.z = -Math.PI * 0.36;
  mouth.position.set(0.18, 0.045, 0.06);
  attachClayThickness(mouth, 'thin');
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

    // Radial stitched bamboo palm-leaf spokes ("nan nón") & inner crown ring
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(rimR * 1.92, 0.008, 0.012), mats.bamboo);
      spoke.name = 'nonla-spoke';
      spoke.position.set(0, coneH * 0.04, 0);
      spoke.rotation.y = a;
      hat.add(spoke);
    }
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.68, 0.018, 8, 24), mats.bamboo);
    crownRing.name = 'nonla-crown-ring';
    crownRing.rotation.x = Math.PI * 0.5;
    crownRing.position.y = 0.06;
    hat.add(crownRing);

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

    // Traditional golden binyeo hairpin piercing the back & pearl garland trim
    const binyeo = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, r * 3.1, 10), mats.gold);
    binyeo.name = 'hanbok-binyeo';
    binyeo.rotation.z = Math.PI * 0.5;
    binyeo.position.set(0, h * 0.24, -r * 0.56);
    crown.add(binyeo);
    for (const side of [-1, 1]) {
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), mats.cream);
      pearl.name = 'hanbok-pearl-trim';
      pearl.position.set(side * r * 1.56, h * 0.24, -r * 0.56);
      attachClayThickness(pearl, 'thin');
      crown.add(pearl);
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

    // Golden artist enamel pin & subtle folded welt seam
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.14, hr * 0.14, 0.032, 16), mats.gold);
    badge.name = 'beret-badge';
    badge.rotation.x = Math.PI * 0.42;
    badge.position.set(hr * 0.48, hr * 0.24, hr * 0.86);
    beret.add(badge);

    const welt = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.80, 0.018, 8, 26), mats.gold);
    welt.name = 'beret-welt';
    welt.rotation.x = Math.PI * 0.5;
    welt.position.y = 0.06;
    beret.add(welt);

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

    // Quilted crown seam ridge
    const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.018, 8, 24, Math.PI), mats.gold);
    seam.name = 'ushanka-seam';
    seam.position.y = -hr * 0.06;
    hat.add(seam);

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

      // Braided earflap tie cord with bead tip
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, hr * 0.30, 8), mats.crimson);
      cord.name = 'ushanka-cord';
      cord.position.set(0, -hr * 0.46, 0.02);
      attachClayThickness(cord, 'thin');
      flapGroup.add(cord);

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

    // Golden outer arc rim & dangling crimson silk tassel from pivot
    const fanRim = new THREE.Mesh(new THREE.TorusGeometry(fanR * 0.96, 0.014, 8, 28, totalSpan), mats.gold);
    fanRim.name = 'sensu-rim';
    fanRim.rotation.z = (Math.PI - totalSpan) * 0.5;
    fan.add(fanRim);

    const fanTassel = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 10), mats.crimson);
    fanTassel.name = 'sensu-tassel';
    fanTassel.position.set(0, -0.14, 0.01);
    attachClayThickness(fanTassel, 'thin');
    fan.add(fanTassel);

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
    (lanternMat.uniforms.uEmissive.value as THREE.Color).set('#FF6A2A');
    lanternMat.uniforms.uEmissiveIntensity.value = 0.52;

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.205, 22, 16), lanternMat);
    globe.scale.set(1.06, 0.90, 1.06);
    attachClayThickness(globe, 'thin');
    lanternGroup.add(globe);

    // Subtle golden meridian ribs around the silk lantern
    for (let i = 0; i < 4; i += 1) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.009, 8, 24), mats.gold);
      rib.rotation.y = (i / 4) * Math.PI;
      rib.scale.set(1.05, 0.90, 1.05);
      lanternGroup.add(rib);
    }

    // Gold top & bottom lantern caps + hanging hoop ring
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.045, 16), mats.gold);
    topCap.position.y = 0.185;
    lanternGroup.add(topCap);

    const hookRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 16), mats.gold);
    hookRing.name = 'lantern-hook-ring';
    hookRing.position.y = 0.225;
    lanternGroup.add(hookRing);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.045, 16), mats.gold);
    botCap.position.y = -0.185;
    lanternGroup.add(botCap);

    // Hanging crimson silk tassel + silk knot collar + gold bead
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.gold);
    bead.position.y = -0.235;
    lanternGroup.add(bead);

    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 16), mats.crimson);
    knot.name = 'lantern-knot';
    knot.rotation.x = Math.PI * 0.5;
    knot.position.y = -0.265;
    attachClayThickness(knot, 'thin');
    lanternGroup.add(knot);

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

export interface CarveGroovesOptions {
  /** Optional figurine squash factor (-30..30) matching ToHe3DScene pivot scaling. */
  squash?: number;
}

export interface CarveGroovesResult {
  modifiedMeshes: number;
  carvedVertices: number;
  totalHits: number;
  maxAppliedDepth: number;
}

const CANONICAL_CAM_FOV = 34;
const CANONICAL_CAM_POS: readonly [number, number, number] = [0, 1.15, 5.75];
const CANONICAL_CAM_LOOK: readonly [number, number, number] = [0, 0.05, 0];
const CANONICAL_PIVOT_POS: readonly [number, number, number] = [0, 0.34, 0.15];

const TOOTH_OFFSETS_UV: readonly number[] = [-0.017, 0, 0.017];
const GROOVE_HALF_WIDTH = 0.027;
const BASE_INDENT_DEPTH = 0.030;
const MAX_THICKNESS_RATIO = 0.35;
const MAX_CUMULATIVE_THICKNESS_RATIO = 0.45;
const MAX_SEGMENT_BRIDGE_DIST = 0.22;

interface HitSegment {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  nx: number;
  ny: number;
  nz: number;
}

/**
 * Collect all carveable clay meshes under a mascot group, excluding glossy eyes,
 * facial details (`userData.nonCarveable`), and unlit basic materials.
 */
export function getCarveableClayMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  const visit = (obj: THREE.Object3D) => {
    if (obj.userData?.nonCarveable) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry?.attributes?.position) {
      const mat = mesh.material;
      if (!Array.isArray(mat) && !(mat instanceof THREE.MeshBasicMaterial)) {
        meshes.push(mesh);
      }
    }
    for (const child of obj.children) {
      visit(child);
    }
  };
  visit(root);
  return meshes;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  pz: number,
  seg: HitSegment,
): number {
  const abx = seg.bx - seg.ax;
  const aby = seg.by - seg.ay;
  const abz = seg.bz - seg.az;
  const apx = px - seg.ax;
  const apy = py - seg.ay;
  const apz = pz - seg.az;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (abLenSq > 1e-10) {
    t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / abLenSq));
  }
  const cx = seg.ax + abx * t - px;
  const cy = seg.ay + aby * t - py;
  const cz = seg.az + abz * t - pz;
  return cx * cx + cy * cy + cz * cz;
}

function ensureVertexColorSupport(mesh: THREE.Mesh): THREE.BufferAttribute {
  const geo = mesh.geometry;
  let colorAttr = geo.attributes.color as THREE.BufferAttribute | undefined;
  if (!colorAttr) {
    const count = (geo.attributes.position as THREE.BufferAttribute).count;
    const colors = new Float32Array(count * 3);
    colors.fill(1);
    colorAttr = new THREE.BufferAttribute(colors, 3);
    geo.setAttribute('color', colorAttr);
  }
  if (!mesh.userData.hasClonedCarveMat && mesh.material && !Array.isArray(mesh.material)) {
    const cloned = mesh.material.clone();
    cloned.vertexColors = true;
    cloned.needsUpdate = true;
    mesh.material = cloned;
    mesh.userData.hasClonedCarveMat = true;
  }
  return colorAttr;
}

/**
 * Raycast quantized bamboo-comb strokes (legacy 4-tuple or turntable-aware 6-tuple)
 * onto carveable clay meshes in `mascotGroup`, displacing nearby vertices inward along
 * their surface normal with thickness clamping, subtle trough darkening, and recomputed normals.
 */
export function buildCarvedGrooves3D(
  grooves: readonly GrooveStroke[],
  mascotGroup: THREE.Group,
  options: CarveGroovesOptions = {},
): CarveGroovesResult {
  const result: CarveGroovesResult = {
    modifiedMeshes: 0,
    carvedVertices: 0,
    totalHits: 0,
    maxAppliedDepth: 0,
  };
  if (grooves.length === 0) return result;

  const carveableMeshes = getCarveableClayMeshes(mascotGroup);
  if (carveableMeshes.length === 0) return result;

  const savedPos = mascotGroup.position.clone();
  const savedRot = mascotGroup.rotation.clone();
  const savedScale = mascotGroup.scale.clone();

  const squash = options.squash ?? 0;
  const squashFactor = 1 + (squash / 100) * 0.36;
  const squashY = 1 / Math.sqrt(Math.max(0.25, squashFactor));

  // Precompute each clay part's world-space minimum half-thickness (at neutral orientation)
  // so thin parts like dragonfly wings and lotus petals clamp depth safely without self-intersection.
  mascotGroup.position.set(0, 0, 0);
  mascotGroup.rotation.set(0, 0, 0);
  mascotGroup.scale.set(squashFactor, squashY, squashFactor);
  mascotGroup.updateMatrixWorld(true);

  const meshHalfThickness = new Map<THREE.Mesh, number>();
  const meshCumulativeDepth = new Map<THREE.Mesh, Float32Array>();
  const touchedMeshes = new Set<THREE.Mesh>();
  const tmpScale = new THREE.Vector3();

  for (const mesh of carveableMeshes) {
    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    mesh.getWorldScale(tmpScale);
    if (bb) {
      const hx = Math.abs((bb.max.x - bb.min.x) * 0.5 * tmpScale.x);
      const hy = Math.abs((bb.max.y - bb.min.y) * 0.5 * tmpScale.y);
      const hz = Math.abs((bb.max.z - bb.min.z) * 0.5 * tmpScale.z);
      meshHalfThickness.set(mesh, Math.max(0.004, Math.min(hx, hy, hz)));
    } else {
      meshHalfThickness.set(mesh, 0.25);
    }
  }

  const camera = new THREE.PerspectiveCamera(CANONICAL_CAM_FOV, 1, 0.1, 40);
  camera.position.set(CANONICAL_CAM_POS[0], CANONICAL_CAM_POS[1], CANONICAL_CAM_POS[2]);
  camera.lookAt(CANONICAL_CAM_LOOK[0], CANONICAL_CAM_LOOK[1], CANONICAL_CAM_LOOK[2]);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const invMatrixWorld = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const vLocal = new THREE.Vector3();
  const vWorld = new THREE.Vector3();
  const nLocal = new THREE.Vector3();
  const nWorld = new THREE.Vector3();
  const hitNormalWorld = new THREE.Vector3();
  const hitNormalMatrix = new THREE.Matrix3();

  try {
    for (const stroke of grooves) {
      let u0: number;
      let v0: number;
      let u1: number;
      let v1: number;
      let yaw = 0;
      let pitch = 0;

      if (stroke.length === 6) {
        u0 = stroke[0] / 255;
        v0 = stroke[1] / 255;
        u1 = stroke[2] / 255;
        v1 = stroke[3] / 255;
        yaw = decodeGrooveYaw(stroke[4]);
        pitch = decodeGroovePitch(stroke[5]);
      } else {
        // Legacy 4-integer strokes were normalized to the front figurine box (25%..75% x, 22%..74% y)
        u0 = 0.25 + (stroke[0] / 255) * 0.5;
        v0 = 0.22 + (stroke[1] / 255) * 0.52;
        u1 = 0.25 + (stroke[2] / 255) * 0.5;
        v1 = 0.22 + (stroke[3] / 255) * 0.52;
      }

      const du = u1 - u0;
      const dv = v1 - v0;
      const len = Math.hypot(du, dv);
      if (len < 1e-4) continue;
      const pu = -dv / len;
      const pv = du / len;

      mascotGroup.position.set(
        CANONICAL_PIVOT_POS[0],
        CANONICAL_PIVOT_POS[1],
        CANONICAL_PIVOT_POS[2],
      );
      mascotGroup.rotation.set(pitch, yaw, 0, 'XYZ');
      mascotGroup.scale.set(squashFactor, squashY, squashFactor);
      mascotGroup.updateMatrixWorld(true);

      const segmentsByMesh = new Map<THREE.Mesh, HitSegment[]>();
      const steps = Math.max(8, Math.min(24, Math.ceil(len * 45)));

      for (const toothOffset of TOOTH_OFFSETS_UV) {
        let prevMesh: THREE.Mesh | null = null;
        let prevPt: THREE.Vector3 | null = null;
        let prevNorm: THREE.Vector3 | null = null;
        let prevLinked = false;

        for (let s = 0; s <= steps; s += 1) {
          const f = s / steps;
          const su = u0 + du * f + pu * toothOffset;
          const sv = v0 + dv * f + pv * toothOffset;
          ndc.set(su * 2 - 1, 1 - sv * 2);
          raycaster.setFromCamera(ndc, camera);
          const hits = raycaster.intersectObjects(carveableMeshes, false);
          if (hits.length === 0) {
            if (prevMesh && prevPt && prevNorm && !prevLinked) {
              const list = segmentsByMesh.get(prevMesh) ?? [];
              list.push({
                ax: prevPt.x,
                ay: prevPt.y,
                az: prevPt.z,
                bx: prevPt.x,
                by: prevPt.y,
                bz: prevPt.z,
                nx: prevNorm.x,
                ny: prevNorm.y,
                nz: prevNorm.z,
              });
              segmentsByMesh.set(prevMesh, list);
            }
            prevMesh = null;
            prevPt = null;
            prevNorm = null;
            prevLinked = false;
            continue;
          }

          const hit = hits[0];
          const hitMesh = hit.object as THREE.Mesh;
          result.totalHits += 1;

          if (hit.face) {
            hitNormalMatrix.getNormalMatrix(hitMesh.matrixWorld);
            hitNormalWorld.copy(hit.face.normal).applyMatrix3(hitNormalMatrix).normalize();
          } else {
            hitNormalWorld.copy(raycaster.ray.direction).negate().normalize();
          }
          const curPt = hit.point.clone();
          const curNorm = hitNormalWorld.clone();

          if (
            prevMesh === hitMesh &&
            prevPt &&
            prevNorm &&
            prevPt.distanceTo(curPt) <= MAX_SEGMENT_BRIDGE_DIST
          ) {
            const list = segmentsByMesh.get(hitMesh) ?? [];
            const avgN = prevNorm.clone().add(curNorm).normalize();
            list.push({
              ax: prevPt.x,
              ay: prevPt.y,
              az: prevPt.z,
              bx: curPt.x,
              by: curPt.y,
              bz: curPt.z,
              nx: avgN.x,
              ny: avgN.y,
              nz: avgN.z,
            });
            segmentsByMesh.set(hitMesh, list);
            prevLinked = true;
          } else {
            if (prevMesh && prevPt && prevNorm && !prevLinked) {
              const list = segmentsByMesh.get(prevMesh) ?? [];
              list.push({
                ax: prevPt.x,
                ay: prevPt.y,
                az: prevPt.z,
                bx: prevPt.x,
                by: prevPt.y,
                bz: prevPt.z,
                nx: prevNorm.x,
                ny: prevNorm.y,
                nz: prevNorm.z,
              });
              segmentsByMesh.set(prevMesh, list);
            }
            prevLinked = false;
          }

          prevMesh = hitMesh;
          prevPt = curPt;
          prevNorm = curNorm;
        }

        if (prevMesh && prevPt && prevNorm && !prevLinked) {
          const list = segmentsByMesh.get(prevMesh) ?? [];
          list.push({
            ax: prevPt.x,
            ay: prevPt.y,
            az: prevPt.z,
            bx: prevPt.x,
            by: prevPt.y,
            bz: prevPt.z,
            nx: prevNorm.x,
            ny: prevNorm.y,
            nz: prevNorm.z,
          });
          segmentsByMesh.set(prevMesh, list);
        }
      }

      // Displace vertices inward on each hit clay mesh
      const radiusSq = GROOVE_HALF_WIDTH * GROOVE_HALF_WIDTH;
      for (const [mesh, segs] of segmentsByMesh.entries()) {
        if (segs.length === 0) continue;

        const geo = mesh.geometry;
        const posAttr = geo.attributes.position as THREE.BufferAttribute;
        if (!geo.attributes.normal) {
          geo.computeVertexNormals();
        }
        const normAttr = geo.attributes.normal as THREE.BufferAttribute;
        const colorAttr = ensureVertexColorSupport(mesh);

        const halfThickness = meshHalfThickness.get(mesh) ?? 0.25;
        const maxSingleDepth = Math.min(BASE_INDENT_DEPTH, halfThickness * MAX_THICKNESS_RATIO);
        const maxCumulativeDepth = Math.min(
          BASE_INDENT_DEPTH * 1.35,
          halfThickness * MAX_CUMULATIVE_THICKNESS_RATIO,
        );

        let cumDepth = meshCumulativeDepth.get(mesh);
        if (!cumDepth) {
          cumDepth = new Float32Array(posAttr.count);
          meshCumulativeDepth.set(mesh, cumDepth);
        }

        // World-space AABB around all tooth segments for fast vertex rejection
        let minX = Infinity;
        let minY = Infinity;
        let minZ = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        let maxZ = -Infinity;
        for (const seg of segs) {
          if (seg.ax < minX) minX = seg.ax;
          if (seg.bx < minX) minX = seg.bx;
          if (seg.ay < minY) minY = seg.ay;
          if (seg.by < minY) minY = seg.by;
          if (seg.az < minZ) minZ = seg.az;
          if (seg.bz < minZ) minZ = seg.bz;
          if (seg.ax > maxX) maxX = seg.ax;
          if (seg.bx > maxX) maxX = seg.bx;
          if (seg.ay > maxY) maxY = seg.ay;
          if (seg.by > maxY) maxY = seg.by;
          if (seg.az > maxZ) maxZ = seg.az;
          if (seg.bz > maxZ) maxZ = seg.bz;
        }
        const pad = GROOVE_HALF_WIDTH * 1.1;
        minX -= pad;
        minY -= pad;
        minZ -= pad;
        maxX += pad;
        maxY += pad;
        maxZ += pad;

        invMatrixWorld.copy(mesh.matrixWorld).invert();
        normalMatrix.getNormalMatrix(mesh.matrixWorld);

        let meshModified = false;
        for (let i = 0; i < posAttr.count; i += 1) {
          vLocal.fromBufferAttribute(posAttr, i);
          vWorld.copy(vLocal).applyMatrix4(mesh.matrixWorld);

          if (
            vWorld.x < minX ||
            vWorld.x > maxX ||
            vWorld.y < minY ||
            vWorld.y > maxY ||
            vWorld.z < minZ ||
            vWorld.z > maxZ
          ) {
            continue;
          }

          nLocal.fromBufferAttribute(normAttr, i);
          nWorld.copy(nLocal).applyMatrix3(normalMatrix).normalize();

          let bestDistSq = radiusSq;
          for (let j = 0; j < segs.length; j += 1) {
            const seg = segs[j];
            // Prevent front-side carving from pulling opposite back-face vertices on thin meshes
            if (nWorld.x * seg.nx + nWorld.y * seg.ny + nWorld.z * seg.nz < 0.25) {
              continue;
            }
            const d2 = pointToSegmentDistSq(vWorld.x, vWorld.y, vWorld.z, seg);
            if (d2 < bestDistSq) {
              bestDistSq = d2;
            }
          }

          if (bestDistSq < radiusSq) {
            const dist = Math.sqrt(bestDistSq);
            const t = 1 - dist / GROOVE_HALF_WIDTH;
            const weight = t * t * (3 - 2 * t);
            const desiredDisp = weight * maxSingleDepth;
            const remaining = Math.max(0, maxCumulativeDepth - cumDepth[i]);
            const appliedDisp = Math.min(desiredDisp, remaining);

            if (appliedDisp > 1e-6) {
              vWorld.addScaledVector(nWorld, -appliedDisp);
              vLocal.copy(vWorld).applyMatrix4(invMatrixWorld);
              posAttr.setXYZ(i, vLocal.x, vLocal.y, vLocal.z);

              cumDepth[i] += appliedDisp;
              if (cumDepth[i] > result.maxAppliedDepth) {
                result.maxAppliedDepth = cumDepth[i];
              }
              const shadeT = Math.min(1, cumDepth[i] / Math.max(1e-4, maxSingleDepth));
              colorAttr.setXYZ(
                i,
                1 - shadeT * 0.30,
                1 - shadeT * 0.35,
                1 - shadeT * 0.40,
              );
              result.carvedVertices += 1;
              meshModified = true;
            }
          }
        }

        if (meshModified) {
          posAttr.needsUpdate = true;
          colorAttr.needsUpdate = true;
          geo.computeVertexNormals();
          geo.computeBoundingBox();
          geo.computeBoundingSphere();
          touchedMeshes.add(mesh);
        }
      }
    }
  } finally {
    mascotGroup.position.copy(savedPos);
    mascotGroup.rotation.copy(savedRot);
    mascotGroup.scale.copy(savedScale);
    mascotGroup.updateMatrixWorld(true);
  }

  result.modifiedMeshes = touchedMeshes.size;
  return result;
}
