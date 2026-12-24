import type { CarpForm } from '../../../atelier/engine/carpForm';
import { carveScales, scaleInlay, shapeLeaf } from './carpRelief';
/**
 * 10 Original Hand-Sculpted Multi-Tone 3D Clay Tò He Mascots.
 *
 * Every mascot is constructed from plump organic clay primitives (lathes, smooth capsules,
 * spheres, curved tubes) using a lively multi-color folk clay palette (primary dyed dough +
 * contrasting accent fins/ears/belly + glossy black sesame eyes + rosy clay cheeks) and
 * exports exact 3D attachment sockets so every hat, fan, and bamboo-hook lantern fits naturally!
 */
import * as THREE from 'three';
import type { FaceId, FolkBaseId } from '@/atelier/engine/figurineDna';
import type { ClayMaterialSet } from './clayMaterials';
import { attachClayThickness, ensureClayThicknessOnGroup } from './clayThickness';
import type { MascotSockets } from './accessories3d';

export interface RigidEyeNode {
  group: THREE.Group;
  anchor: readonly [number, number, number];
}

export interface BuiltMascot3D {
  group: THREE.Group;
  sockets: MascotSockets;
  rigidEyes: RigidEyeNode[];
}

export interface FaceConfig {
  eyeY: number;
  eyeZ: number;
  eyeSpread: number;
  eyeR: number;
  cheekY: number;
  cheekSpread: number;
  mouthY: number;
  mouthZ?: number;
}

export function addClayFace(parent: THREE.Group, faceId: FaceId, mats: ClayMaterialSet, cfg: FaceConfig): RigidEyeNode[] {
  const { eyeY, eyeZ, eyeSpread, eyeR, cheekY, cheekSpread, mouthY } = cfg;
  const mouthZ = cfg.mouthZ ?? eyeZ + 0.01;
  const faceGroup = new THREE.Group();
  faceGroup.name = 'clay-face';
  faceGroup.userData.nonCarveable = true;
  const rigidEyes: RigidEyeNode[] = [];

  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#FFFDF8' });
  const irisWarmMat = new THREE.MeshStandardMaterial({
    color: '#5C2C14',
    roughness: 0.28,
    metalness: 0.04,
    emissive: '#3D1A08',
    emissiveIntensity: 0.28,
  });

  // Soulful layered sesame eyes + sculpted upper eyelids + expressive brows
  for (const side of [-1, 1]) {
    if (faceId === 'wink' && side === 1) {
      // Joyful upturned clay wink arc with subtle lash flick
      const wink = new THREE.Mesh(
        new THREE.TorusGeometry(eyeR * 1.18, eyeR * 0.3, 10, 20, Math.PI),
        mats.eye,
      );
      wink.name = 'clay-wink-arc';
      wink.position.set(side * eyeSpread, eyeY - eyeR * 0.12, eyeZ + 0.014);
      faceGroup.add(wink);

      const lash = new THREE.Mesh(
        new THREE.CapsuleGeometry(eyeR * 0.14, eyeR * 0.36, 4, 8),
        mats.charcoal,
      );
      lash.position.set(side * (eyeSpread + eyeR * 1.16), eyeY + eyeR * 0.04, eyeZ + 0.012);
      lash.rotation.z = -0.68;
      faceGroup.add(lash);
    } else {
      const r = faceId === 'awe' ? eyeR * 1.26 : eyeR * 1.04;
      const anchor: readonly [number, number, number] = [side * eyeSpread, eyeY, eyeZ];
      const eyeGroup = new THREE.Group();
      eyeGroup.name = side < 0 ? 'sesame-eye-left' : 'sesame-eye-right';
      eyeGroup.position.set(anchor[0], anchor[1], anchor[2]);

      // Glossy obsidian sesame cornea (slightly taller than wide for warm folk charm)
      const eye = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mats.eye);
      eye.scale.set(1.0, 1.08, 0.74);
      eyeGroup.add(eye);

      // Subtle warm dark-amber lower iris crescent for soulful studio depth
      const irisGlow = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.54, r * 0.15, 8, 16, Math.PI),
        irisWarmMat,
      );
      irisGlow.name = 'eye-iris-glow';
      irisGlow.rotation.z = Math.PI;
      irisGlow.position.set(0, -r * 0.06, r * 0.56);
      eyeGroup.add(irisGlow);

      // Primary upper-left studio catchlight orb
      const glintPrimary = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 10, 10), catchlightMat);
      glintPrimary.name = 'eye-catchlight-primary';
      glintPrimary.position.set(-r * 0.28, r * 0.34, r * 0.66);
      eyeGroup.add(glintPrimary);

      // Secondary lower-right bounce sparkle for lifelike gaze across all angles
      const glintSecondary = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 8, 8), catchlightMat);
      glintSecondary.name = 'eye-catchlight-secondary';
      glintSecondary.position.set(r * 0.24, -r * 0.24, r * 0.64);
      eyeGroup.add(glintSecondary);

      // Sculpted upper eyelid rim hugging the eye socket for crisp facial framing
      const eyelid = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.06, r * 0.18, 8, 18, Math.PI * 0.92),
        mats.charcoal,
      );
      eyelid.name = 'eye-upper-lid';
      eyelid.rotation.z = 0.04;
      eyelid.position.set(0, r * 0.12, r * 0.36);
      eyeGroup.add(eyelid);

      eyeGroup.traverse((child) => {
        child.userData.nonCarveable = true;
      });
      enableShadows(eyeGroup);
      rigidEyes.push({ group: eyeGroup, anchor });
    }

    // Expressive sculpted clay eyebrows tailored to each FaceId
    const browLength = faceId === 'proud' ? eyeR * 1.06 : eyeR * 0.84;
    const browRadius = faceId === 'proud' ? eyeR * 0.22 : eyeR * 0.16;
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(browRadius, browLength, 6, 10),
      mats.charcoal,
    );
    brow.name = side < 0 ? 'clay-brow-left' : 'clay-brow-right';
    if (faceId === 'proud') {
      brow.rotation.z = Math.PI * 0.5 - side * 0.28;
      brow.position.set(side * eyeSpread, eyeY + eyeR * 1.48, eyeZ + 0.022);
    } else if (faceId === 'awe') {
      brow.rotation.z = Math.PI * 0.5 + side * 0.22;
      brow.position.set(side * eyeSpread, eyeY + eyeR * 1.72, eyeZ + 0.018);
    } else if (faceId === 'wink') {
      const winkLift = side === 1 ? 1.46 : 1.56;
      brow.rotation.z = Math.PI * 0.5 + side * 0.16;
      brow.position.set(side * eyeSpread, eyeY + eyeR * winkLift, eyeZ + 0.018);
    } else {
      // Gentle arched friendly smile brows
      brow.rotation.z = Math.PI * 0.5 + side * 0.14;
      brow.position.set(side * eyeSpread, eyeY + eyeR * 1.44, eyeZ + 0.016);
    }
    faceGroup.add(brow);

    // Rosy hand-rolled clay cheek dots (warmer flush, gently flattened into face)
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.12, 14, 12), mats.blush);
    cheek.scale.set(1.28, 0.72, 0.38);
    cheek.position.set(side * cheekSpread, cheekY, eyeZ - 0.036);
    faceGroup.add(cheek);
  }

  // Sculpted 3D mouth with expressive depth
  if (faceId === 'awe') {
    const oMouth = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 0.64, eyeR * 0.24, 10, 20), mats.crimson);
    oMouth.position.set(0, mouthY, mouthZ + 0.004);
    faceGroup.add(oMouth);

    const mouthHollow = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.44, 10, 10), mats.charcoal);
    mouthHollow.scale.set(1, 1, 0.45);
    mouthHollow.position.set(0, mouthY, mouthZ - 0.006);
    faceGroup.add(mouthHollow);
  } else {
    const smileR = faceId === 'proud' ? eyeR * 1.28 : eyeR * 1.08;
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(smileR, eyeR * 0.24, 10, 20, Math.PI),
      mats.charcoal,
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, mouthY + smileR * 0.32, mouthZ + 0.004);
    faceGroup.add(smile);

    // Subtle rosy lower-lip smile warmth & tiny corner dimples
    const lipWarmth = new THREE.Mesh(
      new THREE.SphereGeometry(eyeR * 0.46, 10, 8),
      mats.blush,
    );
    lipWarmth.scale.set(1.35, 0.56, 0.42);
    lipWarmth.position.set(0, mouthY - eyeR * 0.34, mouthZ - 0.004);
    faceGroup.add(lipWarmth);

    for (const side of [-1, 1]) {
      const dimple = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.18, 8, 8), mats.charcoal);
      dimple.position.set(side * smileR, mouthY + smileR * 0.32, mouthZ + 0.004);
      faceGroup.add(dimple);
    }
  }

  faceGroup.traverse((child) => {
    child.userData.nonCarveable = true;
  });
  parent.add(faceGroup);
  return rigidEyes;
}

export function enableShadows(group: THREE.Group): void {
  ensureClayThicknessOnGroup(group);
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Smoothly blends head-to-torso clay transitions with a softly flared collar fillet
 * so figurines read as hand-pinched continuous rice dough rather than stacked spheres.
 */
export function addNeckFillet(
  parent: THREE.Group,
  y: number,
  z: number,
  rTop: number,
  rBot: number,
  height: number,
  mat: THREE.Material,
): void {
  const halfH = height * 0.5;
  const rMid = (rTop + rBot) * 0.46;
  const pts = [
    new THREE.Vector2(rBot, -halfH),
    new THREE.Vector2(rMid, 0),
    new THREE.Vector2(rTop, halfH),
  ];
  const curve = new THREE.SplineCurve(pts).getPoints(14);
  const fillet = new THREE.Mesh(new THREE.LatheGeometry(curve, 32), mat);
  fillet.name = 'clay-neck-fillet';
  fillet.position.set(0, y, z);
  attachClayThickness(fillet, 'thick');
  parent.add(fillet);
}

function buildCarp(faceId: FaceId, mats: ClayMaterialSet, form?: CarpForm): BuiltMascot3D {
  const g = new THREE.Group();

  // Plump teardrop clay fish body (lathe profile from tail waist to rounded head)
  const profile = [
    new THREE.Vector2(0.06, -0.58),
    new THREE.Vector2(0.18, -0.44),
    new THREE.Vector2(0.39, -0.18),
    new THREE.Vector2(0.49, 0.14),
    new THREE.Vector2(0.46, 0.46),
    new THREE.Vector2(0.36, 0.74),
    new THREE.Vector2(0.20, 0.90),
    new THREE.Vector2(0.01, 0.95),
  ];
  const detailed = form && form.length > 1;
  const smoothProfile = new THREE.SplineCurve(profile).getPoints(detailed ? 88 : 44);
  const body = new THREE.Mesh(new THREE.LatheGeometry(smoothProfile, detailed ? 128 : 56), mats.primary);
  body.name = 'carp-body';
  body.scale.set(1.0, 1.0, 0.88);
  if (form) carveScales(body,form);
  attachClayThickness(body, 'thick');
  g.add(body);

  // A joined work surface for hand-carved scales. The old separate belly
  // intersected the skin at oblique angles. Preserve it on pre-workshop fish.
  if (!form) {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 40, 30), mats.cream);
    belly.scale.set(0.84, 1.08, 0.52);
    belly.position.set(0, 0.02, 0.27);
    attachClayThickness(belly, 'medium');
    g.add(belly);
  } else {
    for (const mark of form.slice(1)) {
      const line = new THREE.Mesh(scaleInlay(smoothProfile,mark),mats.gold);
      line.userData.nonCarveable = true;
      attachClayThickness(line,'thin');
      g.add(line);
    }
  }

  // Sculpted gill-cover crescents ("mang cá") framing the cheeks & body transition
  for (const side of [-1, 1]) {
    const gill = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.028, 10, 20, Math.PI * 0.78),
      mats.accent,
    );
    gill.name = 'carp-gill';
    gill.position.set(side * 0.36, 0.42, 0.16);
    gill.rotation.set(0.12, side * 0.68, side * 0.32 + (side < 0 ? Math.PI * 0.65 : -Math.PI * 0.42));
    attachClayThickness(gill, 'thin');
    g.add(gill);
  }

  // Golden forehead fortune pearl & tail-peduncle clay band blending body into forked tail
  const foreheadPearl = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), mats.gold);
  foreheadPearl.name = 'carp-forehead-pearl';
  foreheadPearl.scale.set(1.15, 0.88, 0.56);
  foreheadPearl.position.set(0, 0.78, 0.29);
  g.add(foreheadPearl);

  const tailBand = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.036, 10, 24), mats.gold);
  tailBand.name = 'carp-tail-band';
  tailBand.rotation.x = Math.PI * 0.5;
  tailBand.position.set(0, -0.49, 0.0);
  g.add(tailBand);

  // Proudly sculpted overlapping folk clay scales along BOTH flanks & shoulders
  const rows = [
    { y: 0.30, count: 5, rx: 0.48, rz: 0.42 },
    { y: 0.14, count: 6, rx: 0.50, rz: 0.44 },
    { y: -0.03, count: 6, rx: 0.46, rz: 0.40 },
    { y: -0.20, count: 5, rx: 0.38, rz: 0.34 },
  ];
  for (const row of rows) {
    for (let i = 0; i < row.count; i += 1) {
      const ang = -1.65 + (i / Math.max(1, row.count - 1)) * 3.3;
      // Leave clean cream center belly clear
      if (form ? Math.abs(ang) < 1.45 : Math.abs(ang) < 0.42 && row.y < 0.22) continue;
      const scale = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), mats.accent);
      scale.scale.set(1.05, 0.82, 0.44);
      scale.position.set(Math.sin(ang) * row.rx * 0.96, row.y, Math.cos(ang) * row.rz * 0.92);
      scale.rotation.y = ang;
      attachClayThickness(scale, 'thin');
      g.add(scale);
    }
  }

  // Sculpted plush rounded rice-dough pectoral fins & curved teardrop forked tail
  const makePlushFinGeo = (maxR: number, len: number, radialSegs = 28) => {
    const h = len * 0.5;
    const pts = [
      new THREE.Vector2(0.002, -h),
      new THREE.Vector2(maxR * 0.46, -h * 0.80),
      new THREE.Vector2(maxR * 0.88, -h * 0.36),
      new THREE.Vector2(maxR * 1.00, h * 0.08),
      new THREE.Vector2(maxR * 0.82, h * 0.56),
      new THREE.Vector2(maxR * 0.42, h * 0.88),
      new THREE.Vector2(0.002, h),
    ];
    return new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), radialSegs);
  };
  const pectoralGeo = makePlushFinGeo(0.145, 0.40);
  const pelvicGeo = makePlushFinGeo(0.095, 0.25, 24);
  const tailLobeGeo = makePlushFinGeo(0.175, 0.54, 32);

  for (const side of [-1, 1] as const) {
    const fin = new THREE.Mesh(pectoralGeo.clone(), mats.accent);
    fin.scale.set(0.95, 1.0, 0.34);
    fin.position.set(side * 0.52, 0.20, 0.02);
    fin.rotation.set(0.14, -side * 0.22, -side * 1.15);
    attachClayThickness(fin, 'thin');
    g.add(fin);

    const pFin = new THREE.Mesh(pelvicGeo.clone(), mats.accent);
    pFin.scale.set(0.9, 1.0, 0.32);
    pFin.position.set(side * 0.34, -0.24, 0.02);
    pFin.rotation.z = -side * 1.25;
    attachClayThickness(pFin, 'thin');
    g.add(pFin);

    if (form) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1,32,24), mats.accent);
      leaf.userData.leafSide = side;
      leaf.name = side < 0 ? 'carp-left' : 'carp-right';
      shapeLeaf(leaf.geometry,side,form[0]);
      attachClayThickness(leaf,'thin');
      g.add(leaf);
      continue;
    }
    // Soft hand-pinched teardrop carp tail lobe (no sharp triangular corners)
    const tailLobe = new THREE.Mesh(tailLobeGeo.clone(), mats.accent);
    tailLobe.scale.set(0.92, 1.0, 0.30);
    tailLobe.position.set(side * 0.24, -0.66, 0.01);
    tailLobe.rotation.z = side * 2.52;
    attachClayThickness(tailLobe, 'thin');
    g.add(tailLobe);
  }
  pectoralGeo.dispose();
  pelvicGeo.dispose();
  tailLobeGeo.dispose();

  // Dorsal spine ridge on back
  for (let i = 0; i < 4; i += 1) {
    const finSeg = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mats.accent);
    finSeg.scale.set(0.45, 1.1, 1.35);
    finSeg.position.set(0, 0.38 - i * 0.16, -0.38 - (i === 1 ? 0.04 : 0));
    attachClayThickness(finSeg, 'thin');
    g.add(finSeg);
  }

  // Cute carp barbels (whiskers)
  for (const side of [-1, 1]) {
    const barbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.18, 0.44, 0.34),
      new THREE.Vector3(side * 0.32, 0.40, 0.38),
      new THREE.Vector3(side * 0.38, 0.32, 0.32),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(barbCurve, 8, 0.018, 6, false), mats.gold));
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.60,
    eyeZ: 0.35,
    eyeSpread: 0.21,
    eyeR: 0.068,
    cheekY: 0.49,
    cheekSpread: 0.29,
    mouthY: 0.46,
    mouthZ: 0.40,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.90, 0.0],
      headRadius: 0.40,
      headTiltX: -0.18,
      fanPos: [0.56, 0.24, 0.06],
      fanRot: [0.06, -0.14, -0.36],
      lanternStickY: -0.96,
      lanternSideX: 0.78,
      bodyCenter: [0, 0.06, 0.0],
      bodyRadius: [0.47, 0.44, 0.41],
    },
  };
}

function buildLotus(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Jade stem-calyx collar ("cuống sen") joining the blossom smoothly to the bamboo skewer
  addNeckFillet(g, -0.44, 0, 0.26, 0.12, 0.26, mats.jade);

  // Jade calyx leaves cupping the flower base
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 22), mats.jade);
    leaf.scale.set(0.75, 0.32, 1.38);
    leaf.position.set(Math.sin(ang) * 0.32, -0.34, Math.cos(ang) * 0.32);
    leaf.rotation.set(0.28, ang, 0);
    attachClayThickness(leaf, 'thin');
    g.add(leaf);
  }

  // Outer ring of 8 lush cupped lotus petals
  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const pHolder = new THREE.Group();
    pHolder.rotation.y = ang;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.32, 36, 26), mats.primary);
    petal.scale.set(0.76, 1.38, 0.36);
    petal.position.set(0, 0.14, 0.46);
    petal.rotation.x = 0.46;
    attachClayThickness(petal, 'thin');
    pHolder.add(petal);
    g.add(pHolder);
  }

  // Inner ring of 6 higher upright petals in accent/highlight tone
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pHolder = new THREE.Group();
    pHolder.rotation.y = ang;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 24), mats.accent);
    petal.scale.set(0.72, 1.36, 0.32);
    petal.position.set(0, 0.34, 0.30);
    petal.rotation.x = 0.20;
    attachClayThickness(petal, 'thin');
    pHolder.add(petal);
    g.add(pHolder);
  }

  // Warm plump golden-cream smiling lotus heart pod ("đài sen")
  const pod = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 36), mats.cream);
  pod.scale.set(1.0, 0.96, 0.92);
  pod.position.set(0, 0.24, 0.12);
  attachClayThickness(pod, 'thick');
  g.add(pod);

  // Delicate golden stamen halo ("nhị sen") framing the lotus pod
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const stamen = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 6, 8), mats.gold);
    stamen.name = 'lotus-stamen';
    stamen.position.set(Math.sin(a) * 0.40, 0.04, 0.10 + Math.cos(a) * 0.36);
    stamen.rotation.set(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45);
    g.add(stamen);
  }

  // Golden crown seeds around top of pod
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), mats.gold);
    seed.position.set(Math.sin(a) * 0.16, 0.58, 0.12 + Math.cos(a) * 0.12);
    g.add(seed);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.30,
    eyeZ: 0.48,
    eyeSpread: 0.16,
    eyeR: 0.062,
    cheekY: 0.20,
    cheekSpread: 0.24,
    mouthY: 0.16,
    mouthZ: 0.50,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.64, 0.10],
      headRadius: 0.42,
      headTiltX: -0.20,
      fanPos: [0.68, 0.24, 0.08],
      fanRot: [0.05, -0.18, -0.34],
      lanternStickY: -0.92,
      lanternSideX: 0.86,
      bodyCenter: [0, 0.22, 0.10],
      bodyRadius: [0.43, 0.40, 0.40],
    },
  };
}

function buildDragon(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Plump coiled dragon torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 52, 38), mats.primary);
  torso.scale.set(0.95, 1.15, 0.92);
  torso.position.set(0, -0.08, 0);
  attachClayThickness(torso, 'thick');
  g.add(torso);

  // Smooth tapered clay neck fillet joining torso and head seamlessly
  addNeckFillet(g, 0.27, 0.03, 0.28, 0.34, 0.26, mats.primary);

  // Cream belly plates
  for (let i = 0; i < 4; i += 1) {
    const plate = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 12, 20), mats.cream);
    plate.rotation.z = Math.PI * 0.5;
    plate.position.set(0, -0.30 + i * 0.14, 0.32 - Math.abs(i - 1.5) * 0.03);
    attachClayThickness(plate, 'medium');
    g.add(plate);
  }

  // Charming sculpted dragon head perched upright
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 48, 36), mats.primary);
  head.scale.set(1.06, 0.96, 1.02);
  head.position.set(0, 0.58, 0.06);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Cute rounded snout with sculpted folk nostrils
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.24, 36, 26), mats.accent);
  snout.scale.set(1.18, 0.72, 0.92);
  snout.position.set(0, 0.48, 0.34);
  attachClayThickness(snout, 'medium');
  g.add(snout);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.charcoal);
    nostril.name = 'dragon-nostril';
    nostril.scale.set(1.0, 0.78, 0.65);
    nostril.position.set(side * 0.085, 0.52, 0.54);
    g.add(nostril);
  }

  // Twin golden folk horns, ruffled Lý/Trần cheek mane ("bờm rồng"), whiskers & paws
  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, 0.86, 0.02),
      new THREE.Vector3(side * 0.24, 1.02, -0.06),
      new THREE.Vector3(side * 0.20, 1.12, -0.10),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 10, 0.038, 8, false), mats.gold));

    // Layered ruffled golden-accent cheek & nape mane tufts
    for (let m = 0; m < 3; m += 1) {
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.19, 12),
        m === 1 ? mats.gold : mats.accent,
      );
      tuft.name = 'dragon-mane';
      tuft.position.set(side * (0.38 - m * 0.03), 0.66 - m * 0.14, 0.04 - m * 0.09);
      tuft.rotation.set(-0.22 - m * 0.14, side * 0.35, -side * (1.28 + m * 0.18));
      attachClayThickness(tuft, 'thin');
      g.add(tuft);
    }

    // Dragon whiskers sweeping cheerfully
    const wCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.20, 0.46, 0.48),
      new THREE.Vector3(side * 0.42, 0.52, 0.44),
      new THREE.Vector3(side * 0.50, 0.62, 0.32),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 10, 0.022, 8, false), mats.gold));

    // Chubby front paws with golden claw-tip beads
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.18, 12, 20), mats.primary);
    paw.rotation.set(0.35, 0, side * 0.65);
    paw.position.set(side * 0.38, 0.06, 0.18);
    attachClayThickness(paw, 'medium');
    g.add(paw);

    const clawPad = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.gold);
    clawPad.scale.set(1.15, 0.72, 0.9);
    clawPad.position.set(side * 0.44, -0.02, 0.27);
    g.add(clawPad);
  }

  // Scalloped golden dorsal spine crest & curled clay tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.36, -0.22),
    new THREE.Vector3(0.32, -0.44, -0.36),
    new THREE.Vector3(0.56, -0.22, -0.22),
    new THREE.Vector3(0.52, 0.04, -0.14),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 36, 0.10, 20, false), mats.primary));
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mats.gold);
  tailTuft.position.set(0.52, 0.08, -0.12);
  g.add(tailTuft);

  for (let i = 0; i < 4; i += 1) {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), mats.gold);
    ridge.rotation.x = -0.8;
    ridge.position.set(0, 0.66 - i * 0.24, -0.34);
    g.add(ridge);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.66,
    eyeZ: 0.40,
    eyeSpread: 0.18,
    eyeR: 0.068,
    cheekY: 0.52,
    cheekSpread: 0.30,
    mouthY: 0.42,
    mouthZ: 0.52,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.94, 0.04],
      headRadius: 0.41,
      headTiltX: -0.16,
      fanPos: [0.54, 0.16, 0.18],
      fanRot: [0.08, -0.2, -0.32],
      lanternStickY: -0.94,
      lanternSideX: -0.82,
      bodyCenter: [0, -0.06, 0.02],
      bodyRadius: [0.40, 0.44, 0.38],
    },
  };
}

function buildCat(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Chubby lucky-cat body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 52, 38), mats.primary);
  body.scale.set(1.02, 1.12, 0.94);
  body.position.set(0, -0.10, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Warm cream bib / belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 38, 28), mats.cream);
  belly.scale.set(0.92, 0.96, 0.55);
  belly.position.set(0, -0.14, 0.26);
  g.add(belly);

  // Crimson collar + golden lucky bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 10, 26), mats.crimson);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.26, 0.02);
  g.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), mats.gold);
  bell.position.set(0, 0.22, 0.38);
  g.add(bell);

  // Plump rounded cat head with smooth neck fillet & golden auspicious forehead mark
  addNeckFillet(g, 0.28, 0.01, 0.30, 0.34, 0.22, mats.primary);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.43, 52, 38), mats.primary);
  head.scale.set(1.08, 0.95, 0.98);
  head.position.set(0, 0.58, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  const foreheadMark = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), mats.gold);
  foreheadMark.name = 'cat-forehead-mark';
  foreheadMark.scale.set(1.25, 0.72, 0.45);
  foreheadMark.position.set(0, 0.80, 0.37);
  g.add(foreheadMark);

  // Twin triangular clay ears with rosy pink inner clay
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.30, 26, 12), mats.primary);
    ear.position.set(side * 0.28, 0.96, 0.0);
    ear.rotation.z = -side * 0.28;
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.19, 12), mats.blush);
    innerEar.position.set(side * 0.27, 0.94, 0.075);
    innerEar.rotation.z = -side * 0.28;
    attachClayThickness(innerEar, 'thin');
    g.add(innerEar);

    // Whiskers
    for (const wy of [0.54, 0.48]) {
      const wh = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.18, 4, 6), mats.charcoal);
      wh.rotation.z = Math.PI * 0.5 + (wy > 0.5 ? side * 0.14 : -side * 0.1);
      wh.position.set(side * 0.42, wy, 0.26);
      g.add(wh);
    }
  }

  // Raised beckoning left paw with rosy toe-bean pad + tucked right paw
  const raisedPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 12, 20), mats.cream);
  raisedPaw.position.set(-0.44, 0.24, 0.18);
  raisedPaw.rotation.set(-0.25, 0, 0.32);
  attachClayThickness(raisedPaw, 'medium');
  g.add(raisedPaw);

  const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.blush);
  pawPad.name = 'cat-paw-pad';
  pawPad.scale.set(1.0, 0.9, 0.48);
  pawPad.position.set(-0.47, 0.31, 0.28);
  g.add(pawPad);

  const restPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 12, 20), mats.cream);
  restPaw.position.set(0.36, -0.02, 0.26);
  restPaw.rotation.set(0.45, 0, -0.45);
  attachClayThickness(restPaw, 'medium');
  g.add(restPaw);

  // Curled clay tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, -0.42, -0.32),
    new THREE.Vector3(0.46, -0.34, -0.32),
    new THREE.Vector3(0.56, -0.02, -0.18),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 32, 0.075, 18, false), mats.accent));

  // Tiny pink clay nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), mats.blush);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, 0.55, 0.43);
  g.add(nose);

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
      fanPos: [0.54, 0.10, 0.20],
      fanRot: [0.08, -0.18, -0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.82,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.45, 0.46, 0.42],
    },
  };
}

function buildDragonfly(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Plump glossy-eyed head + smooth neck fillet into thorax
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 48, 36), mats.primary);
  head.scale.set(1.12, 0.96, 0.98);
  head.position.set(0, 0.62, 0.04);
  attachClayThickness(head, 'thick');
  g.add(head);

  addNeckFillet(g, 0.38, 0.02, 0.22, 0.26, 0.20, mats.primary);

  // Delicate curled bamboo-dragonfly antennae
  for (const side of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.88, 0.12),
      new THREE.Vector3(side * 0.20, 1.02, 0.16),
      new THREE.Vector3(side * 0.26, 1.06, 0.08),
    ]);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 10, 0.016, 8, false), mats.gold);
    ant.name = 'dragonfly-antenna';
    g.add(ant);
  }

  // Thorax
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 36), mats.primary);
  thorax.scale.set(0.95, 1.12, 0.92);
  thorax.position.set(0, 0.14, 0);
  attachClayThickness(thorax, 'thick');
  g.add(thorax);

  // Segmented slender banded abdomen
  for (let i = 0; i < 5; i += 1) {
    const r = 0.20 - i * 0.022;
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(r, 28, 22),
      i % 2 === 0 ? mats.primary : mats.accent,
    );
    seg.scale.set(0.95, 1.05, 0.95);
    seg.position.set(0, -0.18 - i * 0.15, 0);
    attachClayThickness(seg, 'medium');
    g.add(seg);
  }

  // 4 sculpted veined clay wings angled gracefully outward
  for (const side of [-1, 1]) {
    // Upper wide wings + delicate golden wing-spar rib
    const upWing = new THREE.Mesh(new THREE.SphereGeometry(0.46, 42, 30), mats.accent);
    upWing.scale.set(1.55, 0.38, 0.14);
    upWing.position.set(side * 0.66, 0.28, -0.06);
    upWing.rotation.set(0.16, -side * 0.12, side * 0.22);
    attachClayThickness(upWing, 'thin');
    g.add(upWing);

    const wingRib = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.78, 6, 8), mats.gold);
    wingRib.name = 'dragonfly-wing-rib';
    wingRib.position.set(side * 0.64, 0.31, -0.01);
    wingRib.rotation.set(0.14, -side * 0.12, Math.PI * 0.5 + side * 0.22);
    g.add(wingRib);

    // Lower wings
    const loWing = new THREE.Mesh(new THREE.SphereGeometry(0.38, 38, 28), mats.cream);
    loWing.scale.set(1.48, 0.34, 0.13);
    loWing.position.set(side * 0.56, 0.02, -0.08);
    loWing.rotation.set(0.12, -side * 0.10, -side * 0.18);
    attachClayThickness(loWing, 'thin');
    g.add(loWing);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.66,
    eyeZ: 0.34,
    eyeSpread: 0.19,
    eyeR: 0.082,
    cheekY: 0.54,
    cheekSpread: 0.26,
    mouthY: 0.50,
    mouthZ: 0.38,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.92, 0.04],
      headRadius: 0.38,
      headTiltX: -0.18,
      fanPos: [0.54, -0.22, 0.14],
      fanRot: [0.08, -0.15, -0.45],
      lanternStickY: -0.96,
      lanternSideX: 0.80,
      bodyCenter: [0, 0.12, 0],
      bodyRadius: [0.32, 0.36, 0.30],
    },
  };
}

function buildRabbit(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Seated chubby moon rabbit body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 52, 38), mats.primary);
  body.scale.set(0.98, 1.15, 0.96);
  body.position.set(0, -0.12, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Smooth neck fillet & festive Mid-Autumn crimson ribbon collar
  addNeckFillet(g, 0.25, 0.01, 0.26, 0.31, 0.22, mats.primary);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 10, 24), mats.crimson);
  collar.name = 'rabbit-collar';
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.24, 0.02);
  attachClayThickness(collar, 'thin');
  g.add(collar);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.30, 38, 28), mats.cream);
  belly.scale.set(0.88, 1.0, 0.56);
  belly.position.set(0, -0.14, 0.25);
  attachClayThickness(belly, 'medium');
  g.add(belly);

  // Cute front paws clutching a golden moon pearl + seated hind feet
  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 12, 20), mats.primary);
    paw.position.set(side * 0.22, -0.02, 0.34);
    paw.rotation.set(0.55, 0, -side * 0.55);
    attachClayThickness(paw, 'medium');
    g.add(paw);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), mats.cream);
    foot.name = 'rabbit-foot';
    foot.scale.set(0.92, 0.65, 1.25);
    foot.position.set(side * 0.24, -0.48, 0.22);
    attachClayThickness(foot, 'medium');
    g.add(foot);
  }
  const moonPearl = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), mats.gold);
  moonPearl.position.set(0, -0.04, 0.42);
  g.add(moonPearl);

  // Fluffy cream cotton tail puff
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 26, 20), mats.cream);
  tail.position.set(0, -0.32, -0.40);
  attachClayThickness(tail, 'medium');
  g.add(tail);

  // Plump rabbit head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.40, 48, 36), mats.primary);
  head.scale.set(1.06, 0.96, 0.98);
  head.position.set(0, 0.54, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Tall twin clay ears angled slightly outward so hats nest snugly between them!
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.46, 14, 28), mats.primary);
    ear.scale.set(0.96, 1.0, 0.62);
    ear.position.set(side * 0.24, 1.08, -0.04);
    ear.rotation.set(side === 1 ? 0.16 : -0.06, 0, -side * 0.26);
    attachClayThickness(ear, 'thin');
    g.add(ear);

    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 12), mats.blush);
    inner.scale.set(0.85, 1.0, 0.38);
    inner.position.set(side * 0.24, 1.07, 0.02);
    inner.rotation.set(side === 1 ? 0.16 : -0.06, 0, -side * 0.26);
    attachClayThickness(inner, 'thin');
    g.add(inner);
  }

  // Pink button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), mats.blush);
  nose.scale.set(1.25, 0.85, 0.85);
  nose.position.set(0, 0.52, 0.41);
  g.add(nose);

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.59,
    eyeZ: 0.37,
    eyeSpread: 0.17,
    eyeR: 0.066,
    cheekY: 0.48,
    cheekSpread: 0.28,
    mouthY: 0.42,
    mouthZ: 0.40,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.90, 0.02],
      headRadius: 0.40,
      headTiltX: -0.16,
      fanPos: [0.52, 0.08, 0.20],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.78,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.42, 0.46, 0.40],
    },
  };
}

function buildPhoenix(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Regal sculpted bird chest & torso
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 52, 38), mats.primary);
  body.scale.set(0.95, 1.24, 0.96);
  body.position.set(0, -0.02, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Graceful tapered neck fillet & scalloped golden neck-ruffle feathers
  addNeckFillet(g, 0.34, 0.03, 0.22, 0.30, 0.28, mats.primary);
  for (let i = 0; i < 6; i += 1) {
    const ang = -1.15 + (i / 5) * 2.3;
    const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.15, 10), mats.gold);
    ruff.name = 'phoenix-ruffle';
    ruff.position.set(Math.sin(ang) * 0.27, 0.28, 0.03 + Math.cos(ang) * 0.25);
    ruff.rotation.set(Math.PI + 0.32, ang, 0);
    attachClayThickness(ruff, 'thin');
    g.add(ruff);
  }

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 36, 26), mats.gold);
  chest.scale.set(0.88, 1.05, 0.58);
  chest.position.set(0, -0.02, 0.22);
  g.add(chest);

  // Graceful head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 36), mats.primary);
  head.position.set(0, 0.62, 0.06);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Golden beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.20, 12), mats.gold);
  beak.rotation.x = Math.PI * 0.54;
  beak.position.set(0, 0.54, 0.42);
  g.add(beak);

  // 3 swept golden crown plumes leaning backward so hats sit cleanly
  for (const side of [-1, 0, 1]) {
    const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.26, 8, 12), mats.gold);
    plume.position.set(side * 0.10, 0.96, -0.14);
    plume.rotation.set(-0.55, 0, -side * 0.22);
    g.add(plume);
  }

  // Layered outstretched wings (primary + secondary accent + gold tips)
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.38, 38, 28), mats.primary);
    wing.scale.set(1.42, 0.58, 0.24);
    wing.position.set(side * 0.56, 0.16, -0.04);
    wing.rotation.set(0.12, -side * 0.18, side * 0.46);
    attachClayThickness(wing, 'thin');
    g.add(wing);

    const wingMid = new THREE.Mesh(new THREE.SphereGeometry(0.29, 30, 22), mats.accent);
    wingMid.name = 'phoenix-wing-secondary';
    wingMid.scale.set(1.36, 0.44, 0.21);
    wingMid.position.set(side * 0.62, 0.04, -0.08);
    wingMid.rotation.set(0.14, -side * 0.16, side * 0.28);
    attachClayThickness(wingMid, 'thin');
    g.add(wingMid);

    const wingTip = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 24), mats.gold);
    wingTip.scale.set(1.38, 0.42, 0.20);
    wingTip.position.set(side * 0.72, 0.34, -0.06);
    wingTip.rotation.set(0.12, -side * 0.18, side * 0.55);
    g.add(wingTip);
  }

  // Dramatic 3-plume sweeping phoenix tail feathers with golden medallions
  for (const side of [-1, 0, 1]) {
    const plume = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), side === 0 ? mats.accent : mats.primary);
    plume.scale.set(0.62, 1.55, 0.24);
    plume.position.set(side * 0.24, -0.62, -0.14);
    plume.rotation.z = side * 0.34;
    attachClayThickness(plume, 'thin');
    g.add(plume);

    const eyeSpot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mats.gold);
    eyeSpot.scale.set(1, 1.2, 0.45);
    eyeSpot.position.set(side * 0.28, -0.76, -0.06);
    g.add(eyeSpot);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.66,
    eyeZ: 0.35,
    eyeSpread: 0.16,
    eyeR: 0.064,
    cheekY: 0.56,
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
      headRadius: 0.36,
      headTiltX: -0.18,
      fanPos: [0.62, -0.10, 0.12],
      fanRot: [0.06, -0.18, -0.40],
      lanternStickY: -0.98,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.02, 0.02],
      bodyRadius: [0.38, 0.46, 0.36],
    },
  };
}

function buildBuffalo(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Stout adorable folk buffalo body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 52, 38), mats.primary);
  body.scale.set(1.06, 1.04, 0.98);
  body.position.set(0, -0.12, 0);
  attachClayThickness(body, 'thick');
  g.add(body);

  // Smooth hand-pinched neck fillet bridging head to stout torso
  addNeckFillet(g, 0.24, 0.02, 0.34, 0.38, 0.22, mats.primary);

  // Cute tucked legs with charcoal hoof caps
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.20, 12, 20), mats.primary);
    leg.position.set(side * 0.26, -0.44, 0.22);
    leg.rotation.x = 0.42;
    attachClayThickness(leg, 'medium');
    g.add(leg);

    const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), mats.charcoal);
    hoof.name = 'buffalo-hoof';
    hoof.scale.set(1.06, 0.62, 1.12);
    hoof.position.set(side * 0.26, -0.53, 0.30);
    attachClayThickness(hoof, 'medium');
    g.add(hoof);
  }

  // Curved folk buffalo tail with tufted charcoal tip
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, -0.44),
    new THREE.Vector3(0.14, -0.36, -0.52),
    new THREE.Vector3(0.24, -0.46, -0.42),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.036, 10, false), mats.primary);
  tail.name = 'buffalo-tail';
  attachClayThickness(tail, 'thin');
  g.add(tail);

  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), mats.charcoal);
  tailTuft.scale.set(0.85, 1.35, 0.85);
  tailTuft.position.set(0.24, -0.48, -0.40);
  attachClayThickness(tailTuft, 'thin');
  g.add(tailTuft);

  // Broad friendly buffalo head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 52, 38), mats.primary);
  head.scale.set(1.10, 0.96, 0.98);
  head.position.set(0, 0.54, 0.04);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Wide gentle cream snout + sculpted nostrils + golden nose ring
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 38, 28), mats.cream);
  snout.scale.set(1.24, 0.78, 0.84);
  snout.position.set(0, 0.40, 0.36);
  attachClayThickness(snout, 'medium');
  g.add(snout);

  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), mats.charcoal);
    nostril.name = 'buffalo-nostril';
    nostril.scale.set(1.15, 0.78, 0.55);
    nostril.position.set(side * 0.11, 0.43, 0.57);
    attachClayThickness(nostril, 'thin');
    g.add(nostril);
  }

  const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.020, 8, 20), mats.gold);
  noseRing.position.set(0, 0.30, 0.54);
  g.add(noseRing);

  // Sweeping crescent ivory horns & floppy side ears
  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, 0.78, 0.02),
      new THREE.Vector3(side * 0.54, 0.88, 0.06),
      new THREE.Vector3(side * 0.58, 1.06, 0.14),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.056, 10, false), mats.cream);
    attachClayThickness(horn, 'thin');
    g.add(horn);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mats.accent);
    ear.scale.set(1.35, 0.58, 0.44);
    ear.position.set(side * 0.48, 0.60, 0.0);
    ear.rotation.z = -side * 0.26;
    attachClayThickness(ear, 'thin');
    g.add(ear);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.62,
    eyeZ: 0.41,
    eyeSpread: 0.20,
    eyeR: 0.068,
    cheekY: 0.49,
    cheekSpread: 0.32,
    mouthY: 0.33,
    mouthZ: 0.56,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.90, 0.04],
      headRadius: 0.43,
      headTiltX: -0.15,
      fanPos: [0.58, 0.08, 0.18],
      fanRot: [0.06, -0.18, -0.34],
      lanternStickY: -0.94,
      lanternSideX: 0.84,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.47, 0.46, 0.44],
    },
  };
}

function buildTeu(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Iconic jolly plump Vietnamese Chú Tễu folk jester torso
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.48, 52, 38), mats.cream);
  belly.scale.set(1.06, 1.08, 0.98);
  belly.position.set(0, -0.12, 0);
  attachClayThickness(belly, 'thick');
  g.add(belly);

  // Smooth cream clay neck fillet bridging round jester head to shoulders
  addNeckFillet(g, 0.28, 0.01, 0.30, 0.36, 0.22, mats.cream);

  // Traditional festive golden collar trim framing Chú Tễu's neckline
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 10, 28), mats.gold);
  collar.name = 'teu-collar';
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.24, 0.02);
  g.add(collar);

  // Festive dyed traditional folk vest/tunic skirt & golden waist sash
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.44, 48, 16), mats.primary);
  skirt.position.set(0, -0.34, 0);
  attachClayThickness(skirt, 'thick');
  g.add(skirt);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.065, 10, 28), mats.gold);
  sash.rotation.x = Math.PI * 0.5;
  sash.position.set(0, -0.16, 0);
  g.add(sash);

  // Open crimson vest lapels framing his cheerful belly + tucked folk feet
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.SphereGeometry(0.24, 30, 24), mats.crimson);
    lapel.scale.set(0.76, 1.25, 0.65);
    lapel.position.set(side * 0.28, 0.06, 0.18);
    attachClayThickness(lapel, 'thin');
    g.add(lapel);

    // Outstretched welcoming arms
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 12, 20), mats.cream);
    arm.position.set(side * 0.52, 0.14, 0.08);
    arm.rotation.z = side * 0.92;
    attachClayThickness(arm, 'medium');
    g.add(arm);

    // Seated folk slipper feet peeking beneath the tunic hem
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), mats.charcoal);
    foot.name = 'teu-foot';
    foot.scale.set(1.05, 0.62, 1.32);
    foot.position.set(side * 0.21, -0.55, 0.24);
    attachClayThickness(foot, 'medium');
    g.add(foot);
  }

  // Round warm smiling head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.41, 52, 38), mats.cream);
  head.scale.set(1.06, 0.98, 0.98);
  head.position.set(0, 0.60, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  // Cute twin black side hair buns ("chỏm tóc") tied with crimson bows
  for (const side of [-1, 1]) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), mats.charcoal);
    bun.position.set(side * 0.36, 0.84, -0.02);
    g.add(bun);

    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.026, 8, 16), mats.crimson);
    tie.position.set(side * 0.32, 0.80, -0.02);
    tie.rotation.y = side * 0.8;
    g.add(tie);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.64,
    eyeZ: 0.39,
    eyeSpread: 0.17,
    eyeR: 0.066,
    cheekY: 0.53,
    cheekSpread: 0.28,
    mouthY: 0.46,
    mouthZ: 0.41,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.96, 0.02],
      headRadius: 0.42,
      headTiltX: -0.15,
      fanPos: [0.64, 0.22, 0.12],
      fanRot: [0.06, -0.15, -0.25],
      lanternStickY: -0.96,
      lanternSideX: -0.84,
      bodyCenter: [0, -0.12, 0.02],
      bodyRadius: [0.48, 0.48, 0.46],
    },
  };
}

function buildMonkey(faceId: FaceId, mats: ClayMaterialSet): BuiltMascot3D {
  const g = new THREE.Group();

  // Heroic folk Monkey King tunic torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.72, 48, 24), mats.primary);
  torso.position.set(0, -0.10, 0);
  attachClayThickness(torso, 'thick');
  g.add(torso);

  // Smooth clay neck fillet bridging head to heroic armor collar
  addNeckFillet(g, 0.28, 0.01, 0.26, 0.31, 0.22, mats.primary);

  // Golden armor breastplate, shoulder pauldrons & crimson sash
  const armor = new THREE.Mesh(new THREE.SphereGeometry(0.26, 34, 26), mats.gold);
  armor.scale.set(1.05, 0.92, 0.56);
  armor.position.set(0, 0.04, 0.22);
  g.add(armor);

  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 16), mats.gold);
    pauldron.name = 'monkey-pauldron';
    pauldron.scale.set(1.22, 0.62, 0.96);
    pauldron.position.set(side * 0.34, 0.20, 0.03);
    pauldron.rotation.z = -side * 0.32;
    g.add(pauldron);
  }

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 24), mats.crimson);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.set(0, -0.18, 0);
  attachClayThickness(belt, 'thin');
  g.add(belt);

  // Curled agile monkey tail arching behind the tunic
  const monkeyTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.30, -0.34),
    new THREE.Vector3(0.26, -0.22, -0.50),
    new THREE.Vector3(0.40, 0.02, -0.44),
    new THREE.Vector3(0.30, 0.14, -0.36),
  ]);
  const monkeyTail = new THREE.Mesh(
    new THREE.TubeGeometry(monkeyTailCurve, 18, 0.044, 10, false),
    mats.primary,
  );
  monkeyTail.name = 'monkey-tail';
  attachClayThickness(monkeyTail, 'thin');
  g.add(monkeyTail);

  // Sculpted monkey head + heart-shaped cream face mask
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 48, 36), mats.primary);
  head.position.set(0, 0.58, 0.02);
  attachClayThickness(head, 'thick');
  g.add(head);

  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.31, 38, 28), mats.cream);
  mask.scale.set(1.05, 0.92, 0.58);
  mask.position.set(0, 0.55, 0.22);
  attachClayThickness(mask, 'medium');
  g.add(mask);

  // Round monkey ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.primary);
    ear.scale.set(0.85, 1.0, 0.55);
    ear.position.set(side * 0.39, 0.60, 0.0);
    attachClayThickness(ear, 'thin');
    g.add(ear);
  }

  // Golden headband circlet ("vòng kim cô") + trailing crimson ribbons
  const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 10, 28), mats.gold);
  circlet.rotation.x = Math.PI * 0.5;
  circlet.position.set(0, 0.78, 0.02);
  g.add(circlet);

  for (const side of [-1, 1]) {
    const ribbon = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.22, 8, 12), mats.crimson);
    ribbon.name = 'monkey-circlet-ribbon';
    ribbon.position.set(side * 0.14, 0.70, -0.36);
    ribbon.rotation.set(0.45, 0, side * 0.36);
    attachClayThickness(ribbon, 'thin');
    g.add(ribbon);
  }

  // Arms & Golden Staff ("gậy Như Ý") resting across left shoulder
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 12, 20), mats.primary);
    arm.position.set(side * 0.42, 0.08, 0.08);
    arm.rotation.z = side * 0.72;
    g.add(arm);
  }
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.38, 12), mats.gold);
  staff.position.set(-0.46, 0.22, -0.02);
  staff.rotation.z = 0.22;
  g.add(staff);
  for (const sy of [0.88, -0.44]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 12), mats.crimson);
    cap.position.set(-0.46 - sy * 0.22, 0.22 + sy * 0.96, -0.02);
    cap.rotation.z = 0.22;
    g.add(cap);
  }

  const rigidEyes = addClayFace(g, faceId, mats, {
    eyeY: 0.61,
    eyeZ: 0.38,
    eyeSpread: 0.15,
    eyeR: 0.064,
    cheekY: 0.50,
    cheekSpread: 0.24,
    mouthY: 0.44,
    mouthZ: 0.39,
  });

  enableShadows(g);
  return {
    group: g,
    rigidEyes,
    sockets: {
      headPos: [0, 0.92, 0.02],
      headRadius: 0.39,
      headTiltX: -0.15,
      fanPos: [0.54, 0.12, 0.14],
      fanRot: [0.06, -0.18, -0.32],
      lanternStickY: -0.94,
      lanternSideX: 0.80,
      bodyCenter: [0, -0.08, 0.02],
      bodyRadius: [0.38, 0.42, 0.36],
    },
  };
}

export function buildMascot3D(
  baseId: FolkBaseId,
  faceId: FaceId,
  mats: ClayMaterialSet,
  form?: CarpForm,
): BuiltMascot3D {
  switch (baseId) {
    case 'carp':
      return buildCarp(faceId, mats, form);
    case 'lotus':
      return buildLotus(faceId, mats);
    case 'dragon':
      return buildDragon(faceId, mats);
    case 'cat':
      return buildCat(faceId, mats);
    case 'dragonfly':
      return buildDragonfly(faceId, mats);
    case 'rabbit':
      return buildRabbit(faceId, mats);
    case 'phoenix':
      return buildPhoenix(faceId, mats);
    case 'buffalo':
      return buildBuffalo(faceId, mats);
    case 'teu':
      return buildTeu(faceId, mats);
    case 'monkey':
      return buildMonkey(faceId, mats);
  }
}
