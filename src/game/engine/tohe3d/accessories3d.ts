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
import type { AccessoryId, GrooveStroke } from '@/atelier/engine/figurineDna';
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

/**
 * Project quantized bamboo-comb strokes (`[x0, y0, x1, y1]` in 0..255) directly onto
 * the 3D figurine's curved ellipsoidal clay torso as 3 parallel carved grooves!
 */
export function buildCarvedGrooves3D(
  grooves: readonly GrooveStroke[],
  sockets: MascotSockets,
  mats: ClayMaterialSet,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'carved-grooves-3d';
  if (grooves.length === 0) return group;

  const [cx, cy, cz] = sockets.bodyCenter;
  const [rx, ry, rz] = sockets.bodyRadius;

  const darkMat = new THREE.MeshStandardMaterial({
    color: mats.primaryColor.clone().multiplyScalar(0.55),
    roughness: 0.72,
    metalness: 0.0,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: mats.primaryColor.clone().lerp(new THREE.Color('#FFF8EC'), 0.38),
    roughness: 0.36,
    metalness: 0.0,
  });

  const projectToBody = (u: number, v: number): THREE.Vector3 => {
    // Map normalized [0..1] into [-0.72..0.72] across the front of the body ellipsoid
    const nx = (u - 0.5) * 1.44;
    const ny = (0.5 - v) * 1.44;
    const r2 = nx * nx + ny * ny;
    const clampScale = r2 > 0.88 ? Math.sqrt(0.88 / r2) : 1;
    const ex = nx * clampScale;
    const ey = ny * clampScale;
    const ez = Math.sqrt(Math.max(0.08, 1 - ex * ex - ey * ey));
    return new THREE.Vector3(cx + ex * rx, cy + ey * ry, cz + ez * rz + 0.008);
  };

  for (const [qx0, qy0, qx1, qy1] of grooves) {
    const u0 = qx0 / 255;
    const v0 = qy0 / 255;
    const u1 = qx1 / 255;
    const v1 = qy1 / 255;
    const du = u1 - u0;
    const dv = v1 - v0;
    const len = Math.hypot(du, dv) || 1;
    const pu = -dv / len;
    const pv = du / len;

    // 3 parallel bamboo-comb teeth
    for (const toothOffset of [-0.042, 0, 0.042]) {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 7; s += 1) {
        const f = s / 7;
        pts.push(projectToBody(u0 + du * f + pu * toothOffset, v0 + dv * f + pv * toothOffset));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const recess = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.011, 6, false), darkMat);
      group.add(recess);

      // Subtle sunlit upper catchlight ridge beside the tooth channel
      const lipPts = pts.map((p) => new THREE.Vector3(p.x, p.y + 0.011, p.z + 0.004));
      const lipCurve = new THREE.CatmullRomCurve3(lipPts);
      const lip = new THREE.Mesh(new THREE.TubeGeometry(lipCurve, 10, 0.006, 5, false), lipMat);
      group.add(lip);
    }
  }

  return group;
}
