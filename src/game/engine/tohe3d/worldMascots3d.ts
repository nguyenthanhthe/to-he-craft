/**
 * 8 International Hand-Sculpted 3D Clay Tò He Mascots (Japan, Korea, China, France,
 * Russia, India, Mexico, Egypt).
 *
 * Uses the exact same clay thickness shader, sesame eyes, and socket anchor pipeline
 * as the 10 classic Vietnamese mascots in `mascots3d.ts`.
 */
import * as THREE from 'three';
import type { FaceId } from '@/atelier/engine/figurineDna';
import type { WorldBaseId } from '@/studio/worldCatalog';
import type { ClayMaterialSet } from './clayMaterials';
import { attachClayThickness } from './clayThickness';
import { addClayFace, enableShadows, type BuiltMascot3D } from './mascots3d';

function buildManeki(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 52, 38), mats.primary);
  body.scale.set(1.04, 1.12, 0.96);
  body.position.set(0, -0.10, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Red ceremonial bib + golden Koban lucky coin
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.30, 36, 26), mats.crimson);
  bib.scale.set(1.08, 0.72, 0.54);
  bib.position.set(0, 0.14, 0.28);
  attachClayThickness(bib, 'thin');
  g.add(bib);

  const koban = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24), mats.gold);
  koban.rotation.x = Math.PI * 0.5;
  koban.scale.set(0.82, 1, 1.24);
  koban.position.set(0, -0.14, 0.42);
  g.add(koban);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.43, 52, 38), mats.primary);
  head.scale.set(1.10, 0.94, 0.98);
  head.position.set(0, 0.58, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Calico ear patches & pointy ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.30, 24, 10), side < 0 ? mats.accent : mats.primary);
    ear.position.set(side * 0.28, 0.95, 0.0);
    ear.rotation.z = -side * 0.28;
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.18, 14), mats.crimson);
    innerEar.position.set(side * 0.27, 0.93, 0.075);
    innerEar.rotation.z = -side * 0.28;
    attachClayThickness(innerEar, 'thin');
    g.add(innerEar);
  }

  // High beckoning right paw + coin-holding left paw
  const beckonPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 12, 20), mats.primary);
  beckonPaw.position.set(0.46, 0.34, 0.16);
  beckonPaw.rotation.set(-0.22, 0, -0.24);
  attachClayThickness(beckonPaw, 'medium');
  g.add(beckonPaw);

  const holdPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 12, 20), mats.primary);
  holdPaw.position.set(-0.34, -0.06, 0.28);
  holdPaw.rotation.set(0.42, 0, 0.48);
  attachClayThickness(holdPaw, 'medium');
  g.add(holdPaw);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), mats.gold);
  bell.position.set(0, 0.22, 0.41);
  g.add(bell);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.63,
    eyeZ: 0.39,
    eyeSpread: 0.18,
    eyeR: 0.068,
    cheekY: 0.51,
    cheekSpread: 0.30,
    mouthY: 0.45,
    mouthZ: 0.42,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.94, 0.02],
      headRadius: 0.44,
      headTiltX: -0.16,
      fanPos: [-0.56, 0.10, 0.20],
      fanRot: [0.08, 0.18, 0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.10, 0.02],
      bodyRadius: [0.46, 0.46, 0.43],
    },
  };
}

function buildHaetae(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.44, 52, 38), mats.primary);
  body.scale.set(1.02, 1.12, 0.96);
  body.position.set(0, -0.10, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.30, 38, 28), mats.cream);
  chest.scale.set(0.96, 1.0, 0.56);
  chest.position.set(0, -0.06, 0.28);
  attachClayThickness(chest, 'medium');
  g.add(chest);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 52, 38), mats.primary);
  head.scale.set(1.08, 0.98, 0.98);
  head.position.set(0, 0.58, 0.04);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Curly Korean Haetae cloud mane curls encircling the head
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2;
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), i % 2 === 0 ? mats.accent : mats.cream);
    curl.position.set(Math.cos(ang) * 0.42, 0.56 + Math.sin(ang) * 0.34, -0.08);
    attachClayThickness(curl, 'thin');
    g.add(curl);
  }

  // Auspicious golden forehead horn
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 16), mats.gold);
  horn.position.set(0, 0.92, 0.16);
  horn.rotation.x = 0.25;
  g.add(horn);

  // Snout + paws
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 30, 24), mats.cream);
  snout.scale.set(1.22, 0.72, 0.78);
  snout.position.set(0, 0.46, 0.34);
  attachClayThickness(snout, 'medium');
  g.add(snout);

  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.20, 12, 20), mats.primary);
    paw.position.set(side * 0.36, -0.14, 0.24);
    paw.rotation.set(0.4, 0, -side * 0.35);
    attachClayThickness(paw, 'medium');
    g.add(paw);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.64,
    eyeZ: 0.40,
    eyeSpread: 0.19,
    eyeR: 0.070,
    cheekY: 0.51,
    cheekSpread: 0.31,
    mouthY: 0.41,
    mouthZ: 0.46,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.96, 0.02],
      headRadius: 0.43,
      headTiltX: -0.16,
      fanPos: [0.58, 0.10, 0.18],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: -0.84,
      bodyCenter: [0, -0.10, 0.02],
      bodyRadius: [0.45, 0.46, 0.43],
    },
  };
}

function buildPanda(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Plump cream rice-dough belly + charcoal shoulder band
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.47, 52, 38), mats.primary);
  body.scale.set(1.06, 1.08, 0.98);
  body.position.set(0, -0.12, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  const shoulderBand = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.11, 14, 32), mats.charcoal);
  shoulderBand.rotation.x = Math.PI * 0.5;
  shoulderBand.position.set(0, 0.14, 0);
  attachClayThickness(shoulderBand, 'medium');
  g.add(shoulderBand);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.43, 52, 38), mats.primary);
  head.scale.set(1.08, 0.95, 0.98);
  head.position.set(0, 0.58, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Round charcoal panda ears, eye patches & limbs
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), mats.charcoal);
    ear.position.set(side * 0.33, 0.92, -0.02);
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 16), mats.charcoal);
    patch.scale.set(1.05, 0.88, 0.42);
    patch.position.set(side * 0.18, 0.62, 0.35);
    patch.rotation.z = side * 0.25;
    attachClayThickness(patch, 'thin');
    g.add(patch);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 12, 20), mats.charcoal);
    arm.position.set(side * 0.38, 0.04, 0.20);
    arm.rotation.set(0.35, 0, -side * 0.58);
    attachClayThickness(arm, 'medium');
    g.add(arm);
  }

  // Fresh jade bamboo shoot held across paws
  const bambooShoot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.52, 16), mats.jade);
  bambooShoot.position.set(0.06, -0.02, 0.42);
  bambooShoot.rotation.z = 0.32;
  attachClayThickness(bambooShoot, 'thin');
  g.add(bambooShoot);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), mats.charcoal);
  nose.scale.set(1.3, 0.85, 0.75);
  nose.position.set(0, 0.53, 0.42);
  g.add(nose);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.63,
    eyeZ: 0.40,
    eyeSpread: 0.18,
    eyeR: 0.064,
    cheekY: 0.50,
    cheekSpread: 0.30,
    mouthY: 0.44,
    mouthZ: 0.42,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.94, 0.02],
      headRadius: 0.43,
      headTiltX: -0.15,
      fanPos: [0.58, 0.10, 0.18],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.47, 0.46, 0.44],
    },
  };
}

function buildRooster(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Proud puffed rooster chest & teardrop bird body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.43, 52, 38), mats.primary);
  body.scale.set(0.98, 1.15, 1.02);
  body.position.set(0, -0.06, 0.02);
  attachClayThickness(body, 'thick');
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 48, 36), mats.primary);
  head.position.set(0, 0.60, 0.06);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Crimson sculpted scalloped comb (leaning slightly back so hats fit)
  for (let i = 0; i < 3; i += 1) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.11 - i * 0.014, 18, 14), mats.crimson);
    lobe.scale.set(0.55, 1.25, 0.95);
    lobe.position.set(0, 0.96 - i * 0.04, 0.04 - i * 0.13);
    attachClayThickness(lobe, 'thin');
    g.add(lobe);
  }

  // Golden beak & crimson wattle
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.20, 14), mats.gold);
  beak.rotation.x = Math.PI * 0.54;
  beak.position.set(0, 0.53, 0.42);
  g.add(beak);

  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), mats.crimson);
  wattle.scale.set(0.85, 1.25, 0.72);
  wattle.position.set(0, 0.41, 0.38);
  attachClayThickness(wattle, 'thin');
  g.add(wattle);

  // Layered wings & arching rooster tail feathers
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.30, 34, 24), mats.accent);
    wing.scale.set(0.52, 1.08, 1.18);
    wing.position.set(side * 0.44, 0.02, -0.04);
    wing.rotation.z = -side * 0.18;
    attachClayThickness(wing, 'thin');
    g.add(wing);
  }
  for (let i = 0; i < 3; i += 1) {
    const feather = new THREE.Mesh(new THREE.SphereGeometry(0.20, 26, 20), i === 1 ? mats.navy : mats.jade);
    feather.scale.set(0.42, 1.55, 0.75);
    feather.position.set((i - 1) * 0.14, 0.04, -0.44 - (i === 1 ? 0.06 : 0));
    feather.rotation.x = -0.35;
    attachClayThickness(feather, 'thin');
    g.add(feather);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.65,
    eyeZ: 0.36,
    eyeSpread: 0.16,
    eyeR: 0.064,
    cheekY: 0.54,
    cheekSpread: 0.24,
    mouthY: 0.46,
    mouthZ: 0.37,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.92, 0.04],
      headRadius: 0.37,
      headTiltX: -0.18,
      fanPos: [0.56, 0.04, 0.14],
      fanRot: [0.06, -0.18, -0.36],
      lanternStickY: -0.96,
      lanternSideX: 0.82,
      bodyCenter: [0, -0.06, 0.02],
      bodyRadius: [0.43, 0.46, 0.42],
    },
  };
}

function buildMatryoshka(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Iconic hourglass Matryoshka lathe body
  const profile = [
    new THREE.Vector2(0.02, -0.56),
    new THREE.Vector2(0.36, -0.54),
    new THREE.Vector2(0.50, -0.26),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.34, 0.34),
    new THREE.Vector2(0.42, 0.58),
    new THREE.Vector2(0.36, 0.82),
    new THREE.Vector2(0.18, 0.94),
    new THREE.Vector2(0.01, 0.96),
  ];
  const smoothProfile = new THREE.SplineCurve(profile).getPoints(48);
  const body = new THREE.Mesh(new THREE.LatheGeometry(smoothProfile, 56), mats.primary);
  body.scale.set(1.0, 1.0, 0.94);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Cream porcelain face oval framed by floral shawl
  const faceOval = new THREE.Mesh(new THREE.SphereGeometry(0.30, 40, 30), mats.cream);
  faceOval.scale.set(1.04, 0.94, 0.52);
  faceOval.position.set(0, 0.60, 0.25);
  attachClayThickness(faceOval, 'medium');
  g.add(faceOval);

  // Painted floral apron panel on front belly
  const apron = new THREE.Mesh(new THREE.SphereGeometry(0.34, 38, 28), mats.cream);
  apron.scale.set(0.95, 1.12, 0.42);
  apron.position.set(0, -0.14, 0.33);
  attachClayThickness(apron, 'thin');
  g.add(apron);

  // Sculpted folk blossom medallions on apron
  const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), mats.gold);
  flowerCenter.scale.set(1, 1, 0.48);
  flowerCenter.position.set(0, -0.10, 0.48);
  g.add(flowerCenter);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), mats.crimson);
    petal.scale.set(1, 1, 0.45);
    petal.position.set(Math.cos(a) * 0.11, -0.10 + Math.sin(a) * 0.11, 0.47);
    attachClayThickness(petal, 'thin');
    g.add(petal);
  }

  // Kerchief knot tucked under chin
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 12), mats.accent);
  knot.scale.set(1.3, 0.72, 0.75);
  knot.position.set(0, 0.32, 0.34);
  attachClayThickness(knot, 'thin');
  g.add(knot);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.63,
    eyeZ: 0.39,
    eyeSpread: 0.15,
    eyeR: 0.062,
    cheekY: 0.53,
    cheekSpread: 0.24,
    mouthY: 0.47,
    mouthZ: 0.41,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.94, 0.02],
      headRadius: 0.40,
      headTiltX: -0.16,
      fanPos: [0.54, 0.06, 0.16],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.82,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.48, 0.48, 0.44],
    },
  };
}

function buildElephant(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 52, 38), mats.primary);
  body.scale.set(1.06, 1.06, 0.98);
  body.position.set(0, -0.12, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Ceremonial crimson & gold saddle blanket
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(0.47, 40, 28, 0, Math.PI * 2, 0.4, 1.5), mats.crimson);
  blanket.scale.set(1.04, 0.92, 0.98);
  blanket.position.set(0, -0.06, -0.02);
  attachClayThickness(blanket, 'thin');
  g.add(blanket);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.41, 52, 38), mats.primary);
  head.scale.set(1.05, 0.98, 0.98);
  head.position.set(0, 0.56, 0.04);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Golden forehead tilak jewel
  const tilak = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.gold);
  tilak.scale.set(0.8, 1.2, 0.45);
  tilak.position.set(0, 0.72, 0.42);
  g.add(tilak);

  // Happy curled elephant trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.48, 0.36),
    new THREE.Vector3(0, 0.36, 0.58),
    new THREE.Vector3(0.02, 0.24, 0.62),
    new THREE.Vector3(0.04, 0.34, 0.68),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 22, 0.095, 14, false), mats.primary);
  attachClayThickness(trunk, 'medium');
  g.add(trunk);

  // Large joyful sculpted fan ears + tiny ivory tusks
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.32, 34, 24), mats.primary);
    ear.scale.set(0.88, 1.15, 0.24);
    ear.position.set(side * 0.52, 0.56, -0.04);
    ear.rotation.y = -side * 0.28;
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const earTrim = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), mats.accent);
    earTrim.scale.set(0.82, 1.05, 0.20);
    earTrim.position.set(side * 0.50, 0.55, 0.02);
    earTrim.rotation.y = -side * 0.28;
    attachClayThickness(earTrim, 'thin');
    g.add(earTrim);

    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 12), mats.cream);
    tusk.position.set(side * 0.16, 0.38, 0.44);
    tusk.rotation.set(1.2, 0, -side * 0.32);
    attachClayThickness(tusk, 'thin');
    g.add(tusk);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.62,
    eyeZ: 0.40,
    eyeSpread: 0.20,
    eyeR: 0.064,
    cheekY: 0.50,
    cheekSpread: 0.31,
    mouthY: 0.36,
    mouthZ: 0.42,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.92, 0.04],
      headRadius: 0.42,
      headTiltX: -0.15,
      fanPos: [0.60, 0.04, 0.18],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.86,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.47, 0.46, 0.44],
    },
  };
}

function buildAxolotl(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 52, 38), mats.primary);
  body.scale.set(0.96, 1.14, 0.92);
  body.position.set(0, -0.10, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.30, 38, 28), mats.cream);
  belly.scale.set(0.88, 1.04, 0.52);
  belly.position.set(0, -0.10, 0.26);
  attachClayThickness(belly, 'medium');
  g.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 52, 38), mats.primary);
  head.scale.set(1.16, 0.92, 0.96);
  head.position.set(0, 0.56, 0.03);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Six iconic feathery coral gill fronds (3 per side)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const frond = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 10, 18), mats.crimson);
      const angle = (i - 1) * 0.44;
      frond.position.set(side * (0.54 + (i === 1 ? 0.04 : 0)), 0.56 + (i - 1) * 0.16, -0.02);
      frond.rotation.z = side * (Math.PI * 0.5 - angle);
      attachClayThickness(frond, 'thin');
      g.add(frond);
    }

    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 10, 16), mats.primary);
    paw.position.set(side * 0.36, -0.02, 0.22);
    paw.rotation.set(0.4, 0, -side * 0.55);
    attachClayThickness(paw, 'medium');
    g.add(paw);
  }

  // Sweeping aquatic finned tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 28, 12), mats.accent);
  tail.scale.set(0.45, 1.0, 1.15);
  tail.position.set(0.24, -0.44, -0.34);
  tail.rotation.set(-0.7, 0.35, -0.5);
  attachClayThickness(tail, 'thin');
  g.add(tail);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.60,
    eyeZ: 0.39,
    eyeSpread: 0.22,
    eyeR: 0.066,
    cheekY: 0.49,
    cheekSpread: 0.32,
    mouthY: 0.44,
    mouthZ: 0.41,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.90, 0.02],
      headRadius: 0.42,
      headTiltX: -0.16,
      fanPos: [0.58, 0.06, 0.18],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.10, 0.02],
      bodyRadius: [0.42, 0.46, 0.39],
    },
  };
}

function buildBastet(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Graceful seated Egyptian Nile cat silhouette
  const profile = [
    new THREE.Vector2(0.02, -0.56),
    new THREE.Vector2(0.36, -0.52),
    new THREE.Vector2(0.42, -0.22),
    new THREE.Vector2(0.34, 0.12),
    new THREE.Vector2(0.26, 0.32),
    new THREE.Vector2(0.08, 0.40),
  ];
  const smoothProfile = new THREE.SplineCurve(profile).getPoints(40);
  const body = new THREE.Mesh(new THREE.LatheGeometry(smoothProfile, 52), mats.primary);
  body.scale.set(1.0, 1.0, 0.96);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Broad golden Usekh ceremonial collar + jade scarab medallion
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 12, 32), mats.gold);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.26, 0.02);
  g.add(collar);

  const scarab = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), mats.jade);
  scarab.scale.set(0.85, 1.15, 0.48);
  scarab.position.set(0, 0.16, 0.34);
  attachClayThickness(scarab, 'thin');
  g.add(scarab);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 52, 38), mats.primary);
  head.scale.set(1.02, 0.98, 0.98);
  head.position.set(0, 0.60, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Tall regal Bastet ears with golden ear rings
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.36, 24, 12), mats.primary);
    ear.position.set(side * 0.24, 1.00, 0.0);
    ear.rotation.z = -side * 0.18;
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 16), mats.gold);
    earRing.position.set(side * 0.35, 0.88, 0.04);
    earRing.rotation.y = Math.PI * 0.5;
    g.add(earRing);
  }

  // Curled golden-tipped tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.44, -0.28),
    new THREE.Vector3(0.42, -0.36, -0.26),
    new THREE.Vector3(0.48, -0.08, -0.06),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 28, 0.068, 16, false), mats.primary);
  attachClayThickness(tail, 'thin');
  g.add(tail);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.64,
    eyeZ: 0.36,
    eyeSpread: 0.16,
    eyeR: 0.066,
    cheekY: 0.52,
    cheekSpread: 0.26,
    mouthY: 0.46,
    mouthZ: 0.38,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.94, 0.02],
      headRadius: 0.39,
      headTiltX: -0.15,
      fanPos: [0.54, 0.10, 0.16],
      fanRot: [0.06, -0.18, -0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.80,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.40, 0.45, 0.38],
    },
  };
}

export function buildWorldMascot3D(
  baseId: WorldBaseId,
  faceId: FaceId,
  mats: ClayMaterialSet,
): BuiltMascot3D {
  switch (baseId) {
    case 'maneki': return buildManeki(faceId, mats);
    case 'haetae': return buildHaetae(faceId, mats);
    case 'panda': return buildPanda(faceId, mats);
    case 'rooster': return buildRooster(faceId, mats);
    case 'matryoshka': return buildMatryoshka(faceId, mats);
    case 'elephant': return buildElephant(faceId, mats);
    case 'axolotl': return buildAxolotl(faceId, mats);
    case 'bastet': return buildBastet(faceId, mats);
  }
}
