/**
 * 12 Vietnamese Folkloric & International Hand-Sculpted 3D Clay Tò He Mascots
 * (Japan, Korea, China, France, Russia, India, Mexico, Egypt, Vietnam Legends, Peru).
 *
 * Uses the exact same clay thickness shader, sesame eyes, and socket anchor pipeline
 * as the 10 classic Vietnamese mascots in `mascots3d.ts`.
 */
import * as THREE from 'three';
import type { FaceId } from '@/atelier/engine/figurineDna';
import type { WorldBaseId } from '@/studio/worldCatalog';
import type { ClayMaterialSet } from './clayMaterials';
import { attachClayThickness } from './clayThickness';
import { addClayFace, addNeckFillet, enableShadows, type BuiltMascot3D } from './mascots3d';

function buildManeki(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 52, 38), mats.primary);
  body.scale.set(1.04, 1.12, 0.96);
  body.position.set(0, -0.10, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Smooth hand-pinched clay neck fillet joining torso and head
  addNeckFillet(g, 0.25, 0.01, 0.28, 0.34, 0.22, mats.primary);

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

  const kobanRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 22), mats.accent);
  kobanRim.name = 'maneki-koban-emboss';
  kobanRim.scale.set(0.82, 1.24, 1);
  kobanRim.position.set(0, -0.14, 0.445);
  attachClayThickness(kobanRim, 'thin');
  g.add(kobanRim);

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

  // High beckoning right paw + rosy clay paw pad + coin-holding left paw
  const beckonPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 12, 20), mats.primary);
  beckonPaw.position.set(0.46, 0.34, 0.16);
  beckonPaw.rotation.set(-0.22, 0, -0.24);
  attachClayThickness(beckonPaw, 'medium');
  g.add(beckonPaw);

  const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), mats.blush);
  pawPad.name = 'maneki-paw-pad';
  pawPad.scale.set(1.0, 0.85, 0.45);
  pawPad.position.set(0.49, 0.46, 0.25);
  attachClayThickness(pawPad, 'thin');
  g.add(pawPad);

  const holdPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 12, 20), mats.primary);
  holdPaw.position.set(-0.34, -0.06, 0.28);
  holdPaw.rotation.set(0.42, 0, 0.48);
  attachClayThickness(holdPaw, 'medium');
  g.add(holdPaw);

  // Curled lucky cat tail hugging the back hip
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.40, -0.34),
    new THREE.Vector3(-0.34, -0.32, -0.32),
    new THREE.Vector3(-0.46, -0.04, -0.14),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 22, 0.068, 14, false), mats.accent);
  tail.name = 'maneki-tail';
  attachClayThickness(tail, 'thin');
  g.add(tail);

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

  addNeckFillet(g, 0.25, 0.02, 0.28, 0.34, 0.22, mats.primary);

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

  // Sculpted cloud-scroll brow tufts above eyes
  for (const side of [-1, 1]) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), mats.cream);
    tuft.name = 'haetae-brow-tuft';
    tuft.scale.set(1.35, 0.72, 0.65);
    tuft.position.set(side * 0.20, 0.77, 0.36);
    tuft.rotation.z = side * 0.24;
    attachClayThickness(tuft, 'thin');
    g.add(tuft);
  }

  // Auspicious golden forehead horn
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 16), mats.gold);
  horn.position.set(0, 0.92, 0.16);
  horn.rotation.x = 0.25;
  g.add(horn);

  // Snout + paws + curled guardian tail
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

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.34, -0.36),
    new THREE.Vector3(0.22, -0.14, -0.52),
    new THREE.Vector3(0.08, 0.18, -0.48),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 22, 0.078, 14, false), mats.accent);
  tail.name = 'haetae-tail';
  attachClayThickness(tail, 'thin');
  g.add(tail);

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

  addNeckFillet(g, 0.26, 0.01, 0.28, 0.35, 0.20, mats.charcoal);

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

  // Round charcoal panda ears, eye patches, arms & seated feet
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

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), mats.charcoal);
    foot.name = 'panda-foot';
    foot.scale.set(1.05, 0.78, 1.25);
    foot.position.set(side * 0.26, -0.50, 0.26);
    attachClayThickness(foot, 'medium');
    g.add(foot);
  }

  // Fresh jade bamboo shoot + sprouting leaf held across paws
  const bambooShoot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.52, 16), mats.jade);
  bambooShoot.position.set(0.06, -0.02, 0.42);
  bambooShoot.rotation.z = 0.32;
  attachClayThickness(bambooShoot, 'thin');
  g.add(bambooShoot);

  const bambooLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), mats.jade);
  bambooLeaf.name = 'panda-bamboo-leaf';
  bambooLeaf.scale.set(1.6, 0.36, 0.62);
  bambooLeaf.position.set(-0.08, 0.22, 0.44);
  bambooLeaf.rotation.z = -0.45;
  attachClayThickness(bambooLeaf, 'thin');
  g.add(bambooLeaf);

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

  addNeckFillet(g, 0.32, 0.04, 0.24, 0.31, 0.22, mats.primary);

  // Feathered neck ruff collar
  const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.052, 10, 26), mats.accent);
  ruff.name = 'rooster-ruff';
  ruff.rotation.x = Math.PI * 0.5;
  ruff.position.set(0, 0.28, 0.04);
  attachClayThickness(ruff, 'thin');
  g.add(ruff);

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

  // Layered wings, golden feet & arching rooster tail feathers
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.30, 34, 24), mats.accent);
    wing.scale.set(0.52, 1.08, 1.18);
    wing.position.set(side * 0.44, 0.02, -0.04);
    wing.rotation.z = -side * 0.18;
    attachClayThickness(wing, 'thin');
    g.add(wing);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), mats.gold);
    foot.name = 'rooster-spur';
    foot.scale.set(1.0, 0.52, 1.45);
    foot.position.set(side * 0.17, -0.52, 0.10);
    g.add(foot);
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

  // Kerchief knot tucked under chin + decorative folk skirt hem & shawl trim
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 12), mats.accent);
  knot.scale.set(1.3, 0.72, 0.75);
  knot.position.set(0, 0.32, 0.34);
  attachClayThickness(knot, 'thin');
  g.add(knot);

  const shawlTrim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.026, 10, 28), mats.gold);
  shawlTrim.name = 'matryoshka-shawl-trim';
  shawlTrim.scale.set(1.04, 0.94, 1.0);
  shawlTrim.position.set(0, 0.60, 0.32);
  g.add(shawlTrim);

  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.042, 10, 32), mats.accent);
  hem.name = 'matryoshka-hem';
  hem.rotation.x = Math.PI * 0.5;
  hem.position.set(0, -0.44, 0);
  attachClayThickness(hem, 'thin');
  g.add(hem);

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

  addNeckFillet(g, 0.24, 0.02, 0.28, 0.35, 0.22, mats.primary);

  // Ceremonial crimson & gold saddle blanket
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(0.47, 40, 28, 0, Math.PI * 2, 0.4, 1.5), mats.crimson);
  blanket.scale.set(1.04, 0.92, 0.98);
  blanket.position.set(0, -0.06, -0.02);
  attachClayThickness(blanket, 'thin');
  g.add(blanket);

  const blanketTrim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.032, 10, 32), mats.gold);
  blanketTrim.name = 'elephant-blanket-trim';
  blanketTrim.rotation.x = Math.PI * 0.5;
  blanketTrim.position.set(0, -0.22, -0.02);
  g.add(blanketTrim);

  // Seated elephant feet
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), mats.primary);
    foot.name = 'elephant-foot';
    foot.scale.set(1.05, 0.72, 1.18);
    foot.position.set(side * 0.28, -0.52, 0.22);
    attachClayThickness(foot, 'medium');
    g.add(foot);
  }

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

  addNeckFillet(g, 0.25, 0.02, 0.28, 0.33, 0.22, mats.primary);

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

  // Sweeping aquatic finned tail + dorsal spine crest
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 28, 12), mats.accent);
  tail.name = 'axolotl-tail-fin';
  tail.scale.set(0.45, 1.0, 1.15);
  tail.position.set(0.24, -0.44, -0.34);
  tail.rotation.set(-0.7, 0.35, -0.5);
  attachClayThickness(tail, 'thin');
  g.add(tail);

  const dorsalCrest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), mats.crimson);
  dorsalCrest.name = 'axolotl-dorsal-crest';
  dorsalCrest.scale.set(0.28, 1.35, 0.72);
  dorsalCrest.position.set(0, -0.04, -0.40);
  attachClayThickness(dorsalCrest, 'thin');
  g.add(dorsalCrest);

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

  addNeckFillet(g, 0.34, 0.02, 0.22, 0.27, 0.20, mats.primary);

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

  // Seated regal front paws with golden anklets
  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 10, 16), mats.primary);
    paw.name = 'bastet-paw';
    paw.position.set(side * 0.16, -0.36, 0.32);
    paw.rotation.x = 0.22;
    attachClayThickness(paw, 'medium');
    g.add(paw);

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.018, 8, 18), mats.gold);
    anklet.name = 'bastet-anklet';
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(side * 0.16, -0.44, 0.34);
    g.add(anklet);
  }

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

function buildGiong(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Armored hero torso with crimson sash & golden chest plate
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 52, 38), mats.primary);
  body.scale.set(1.06, 1.12, 0.94);
  body.position.set(0, -0.10, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  addNeckFillet(g, 0.28, 0.01, 0.24, 0.31, 0.20, mats.cream);

  const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.44, 24), mats.navy);
  chestPlate.position.set(0, -0.02, 0.14);
  chestPlate.scale.set(1.0, 1.0, 0.65);
  attachClayThickness(chestPlate, 'medium');
  g.add(chestPlate);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.068, 12, 28), mats.accent);
  sash.rotation.x = Math.PI * 0.5;
  sash.position.set(0, -0.22, 0.02);
  attachClayThickness(sash, 'medium');
  g.add(sash);

  const heroMedal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 18), mats.gold);
  heroMedal.rotation.x = Math.PI * 0.5;
  heroMedal.position.set(0, 0.04, 0.37);
  g.add(heroMedal);

  // Flowing crimson hero cape behind shoulders
  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.88, 24, 10), mats.crimson);
  cape.position.set(0, -0.08, -0.24);
  cape.rotation.x = 0.28;
  cape.scale.set(1.05, 1.0, 0.38);
  attachClayThickness(cape, 'thin');
  g.add(cape);

  // Sculpted head + warrior helmet crest
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.41, 52, 38), mats.cream);
  head.scale.set(1.04, 0.98, 0.96);
  head.position.set(0, 0.58, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  const browGuard = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 10, 26), mats.gold);
  browGuard.rotation.x = Math.PI * 0.5;
  browGuard.position.set(0, 0.80, 0.02);
  g.add(browGuard);

  // Raised arms, armored golden shoulder pauldrons & warrior boots
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.24, 12, 18), mats.primary);
    arm.position.set(side * 0.44, 0.08, 0.14);
    arm.rotation.set(-0.25, 0, -side * 0.42);
    attachClayThickness(arm, 'medium');
    g.add(arm);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), mats.gold);
    pauldron.name = 'giong-pauldron';
    pauldron.scale.set(1.12, 0.72, 1.05);
    pauldron.position.set(side * 0.42, 0.26, 0.04);
    g.add(pauldron);

    const boot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), mats.navy);
    boot.name = 'giong-boot';
    boot.scale.set(0.95, 0.72, 1.32);
    boot.position.set(side * 0.22, -0.52, 0.12);
    attachClayThickness(boot, 'medium');
    g.add(boot);
  }

  const bambooStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.28, 14), mats.bamboo);
  bambooStaff.position.set(0.56, 0.22, 0.20);
  bambooStaff.rotation.z = -0.16;
  g.add(bambooStaff);

  const bambooLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mats.jade);
  bambooLeaf.scale.set(1.5, 0.42, 0.65);
  bambooLeaf.position.set(0.68, 0.78, 0.20);
  bambooLeaf.rotation.z = 0.35;
  attachClayThickness(bambooLeaf, 'thin');
  g.add(bambooLeaf);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.62,
    eyeZ: 0.37,
    eyeSpread: 0.16,
    eyeR: 0.064,
    cheekY: 0.51,
    cheekSpread: 0.27,
    mouthY: 0.45,
    mouthZ: 0.39,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.94, 0.02],
      headRadius: 0.42,
      headTiltX: -0.14,
      fanPos: [-0.56, 0.12, 0.18],
      fanRot: [0.06, 0.18, 0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.10, 0.02],
      bodyRadius: [0.46, 0.46, 0.43],
    },
  };
}

function buildTurtle(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Plump jade clay turtle body + domed golden-rimmed hexagonal shell
  const plastron = new THREE.Mesh(new THREE.SphereGeometry(0.46, 52, 36), mats.cream);
  plastron.scale.set(1.12, 0.72, 1.04);
  plastron.position.set(0, -0.20, 0.02);
  attachClayThickness(plastron, 'thick');
  g.add(plastron);

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.50, 48, 34), mats.primary);
  shell.scale.set(1.08, 0.92, 1.02);
  shell.position.set(0, 0.04, -0.06);
  attachClayThickness(shell, 'thick');
  g.add(shell);

  const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.068, 12, 32), mats.accent);
  shellRim.rotation.x = Math.PI * 0.5;
  shellRim.position.set(0, -0.16, -0.04);
  attachClayThickness(shellRim, 'medium');
  g.add(shellRim);

  // Decorative golden shell scutes
  const topScute = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.08, 6), mats.gold);
  topScute.position.set(0, 0.48, -0.06);
  g.add(topScute);

  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const scute = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 6), mats.accent);
    scute.position.set(Math.cos(a) * 0.34, 0.20, -0.06 + Math.sin(a) * 0.32);
    scute.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    attachClayThickness(scute, 'thin');
    g.add(scute);
  }

  // Forward-reaching friendly turtle head & smooth neck fillet
  addNeckFillet(g, 0.34, 0.38, 0.18, 0.22, 0.18, mats.primary);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 12, 20), mats.primary);
  neck.position.set(0, 0.26, 0.36);
  neck.rotation.x = 0.35;
  attachClayThickness(neck, 'medium');
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 34), mats.primary);
  head.scale.set(1.06, 0.94, 1.02);
  head.position.set(0, 0.56, 0.40);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Tapered sculpted turtle tail behind shell
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 14), mats.primary);
  tail.name = 'turtle-tail';
  tail.position.set(0, -0.26, -0.56);
  tail.rotation.x = -1.18;
  attachClayThickness(tail, 'thin');
  g.add(tail);

  // Four rounded stubby flippers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const flipper = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 16), mats.primary);
      flipper.scale.set(1.15, 0.65, 1.25);
      flipper.position.set(sx * 0.42, -0.34, sz * 0.28);
      attachClayThickness(flipper, 'medium');
      g.add(flipper);
    }
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.61,
    eyeZ: 0.69,
    eyeSpread: 0.14,
    eyeR: 0.058,
    cheekY: 0.50,
    cheekSpread: 0.24,
    mouthY: 0.45,
    mouthZ: 0.72,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.86, 0.40],
      headRadius: 0.35,
      headTiltX: -0.12,
      fanPos: [0.58, 0.12, 0.10],
      fanRot: [0.06, -0.18, -0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.02, 0.0],
      bodyRadius: [0.52, 0.46, 0.50],
    },
  };
}

function buildDaruma(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Round roly-poly Japanese Daruma body with golden belly crest
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 56, 42), mats.primary);
  body.scale.set(1.04, 1.12, 0.98);
  body.position.set(0, 0.16, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Recessed cream face oval framed by gold trim
  const faceOval = new THREE.Mesh(new THREE.SphereGeometry(0.38, 42, 30), mats.cream);
  faceOval.scale.set(1.12, 0.82, 0.48);
  faceOval.position.set(0, 0.40, 0.46);
  attachClayThickness(faceOval, 'medium');
  g.add(faceOval);

  const faceTrim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 12, 30), mats.gold);
  faceTrim.scale.set(1.10, 0.82, 1.0);
  faceTrim.position.set(0, 0.40, 0.52);
  g.add(faceTrim);

  // Expressive sculpted crane-brows & turtle-mustache accents
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 10, 14), mats.charcoal);
    brow.position.set(side * 0.17, 0.56, 0.62);
    brow.rotation.z = side * 1.25;
    attachClayThickness(brow, 'thin');
    g.add(brow);

    const whisker = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 10, 14), mats.charcoal);
    whisker.position.set(side * 0.18, 0.24, 0.60);
    whisker.rotation.z = -side * 1.15;
    attachClayThickness(whisker, 'thin');
    g.add(whisker);

    // Traditional golden belly calligraphy stripe flanking fortune medallion
    const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.26, 8, 12), mats.gold);
    stripe.name = 'daruma-gold-stripe';
    stripe.position.set(side * 0.30, -0.16, 0.50);
    stripe.rotation.z = -side * 0.18;
    g.add(stripe);
  }

  // Golden fortune medallion on belly + sculpted crimson robe sash
  const bellyCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 22), mats.gold);
  bellyCrest.rotation.x = Math.PI * 0.5;
  bellyCrest.position.set(0, -0.18, 0.56);
  g.add(bellyCrest);

  const collarArc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 24, Math.PI), mats.accent);
  collarArc.name = 'daruma-collar-trim';
  collarArc.rotation.z = Math.PI;
  collarArc.position.set(0, 0.12, 0.52);
  attachClayThickness(collarArc, 'thin');
  g.add(collarArc);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 28), mats.accent);
  baseRing.rotation.x = Math.PI * 0.5;
  baseRing.position.set(0, -0.44, 0);
  attachClayThickness(baseRing, 'medium');
  g.add(baseRing);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.44,
    eyeZ: 0.63,
    eyeSpread: 0.16,
    eyeR: 0.072,
    cheekY: 0.34,
    cheekSpread: 0.28,
    mouthY: 0.29,
    mouthZ: 0.64,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.84, 0.0],
      headRadius: 0.54,
      headTiltX: -0.10,
      fanPos: [0.64, 0.12, 0.12],
      fanRot: [0.05, -0.18, -0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.88,
      bodyCenter: [0, 0.14, 0.0],
      bodyRadius: [0.62, 0.66, 0.60],
    },
  };
}

function buildLlama(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Fluffy Andean llama body wrapped in a colorful woven saddle blanket
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 52, 38), mats.primary);
  body.scale.set(0.98, 0.96, 1.18);
  body.position.set(0, -0.16, -0.04);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Seamless hand-pinched clay neck fillet joining woolly chest and tall neck
  addNeckFillet(g, 0.04, 0.12, 0.20, 0.28, 0.20, mats.primary);

  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.58), mats.crimson);
  blanket.position.set(0, -0.10, -0.06);
  attachClayThickness(blanket, 'thin');
  g.add(blanket);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.10, 0.61), mats.accent);
  trim.position.set(0, -0.26, -0.06);
  attachClayThickness(trim, 'thin');
  g.add(trim);

  // Sturdy sculpted llama legs & fluffy back tail
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 10, 14), mats.primary);
      leg.name = 'llama-leg';
      leg.position.set(sx * 0.24, -0.52, -0.04 + sz * 0.26);
      attachClayThickness(leg, 'medium');
      g.add(leg);
    }
  }

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), mats.primary);
  tail.name = 'llama-tail';
  tail.scale.set(0.85, 1.25, 0.90);
  tail.position.set(0, -0.04, -0.56);
  attachClayThickness(tail, 'thin');
  g.add(tail);

  // Tall woolly neck & charming llama head
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.44, 14, 24), mats.primary);
  neck.position.set(0, 0.28, 0.14);
  attachClayThickness(neck, 'thick');
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 48, 36), mats.primary);
  head.scale.set(0.96, 0.94, 1.12);
  head.position.set(0, 0.66, 0.20);
  attachClayThickness(head, 'thick');
  g.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.17, 26, 20), mats.cream);
  snout.scale.set(1.0, 0.82, 1.08);
  snout.position.set(0, 0.56, 0.46);
  attachClayThickness(snout, 'medium');
  g.add(snout);

  // Iconic curved banana-shaped llama ears + festive ear tassels
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 10, 16), mats.primary);
    ear.position.set(side * 0.20, 1.00, 0.16);
    ear.rotation.z = -side * 0.22;
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), side < 0 ? mats.crimson : mats.accent);
    tassel.position.set(side * 0.28, 0.90, 0.22);
    attachClayThickness(tassel, 'thin');
    g.add(tassel);
  }

  // Festive necklace pom-poms around neck
  for (let i = -2; i <= 2; i += 1) {
    const a = i * 0.38;
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 14, 12),
      Math.abs(i) % 2 === 0 ? mats.accent : mats.jade,
    );
    pom.position.set(Math.sin(a) * 0.24, 0.22, 0.14 + Math.cos(a) * 0.22);
    attachClayThickness(pom, 'thin');
    g.add(pom);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.70,
    eyeZ: 0.50,
    eyeSpread: 0.14,
    eyeR: 0.058,
    cheekY: 0.60,
    cheekSpread: 0.24,
    mouthY: 0.52,
    mouthZ: 0.60,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.96, 0.20],
      headRadius: 0.34,
      headTiltX: -0.12,
      fanPos: [0.54, 0.08, 0.14],
      fanRot: [0.06, -0.18, -0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.82,
      bodyCenter: [0, -0.14, 0.0],
      bodyRadius: [0.46, 0.44, 0.52],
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
    case 'giong': return buildGiong(faceId, mats);
    case 'turtle': return buildTurtle(faceId, mats);
    case 'daruma': return buildDaruma(faceId, mats);
    case 'llama': return buildLlama(faceId, mats);
  }
}
