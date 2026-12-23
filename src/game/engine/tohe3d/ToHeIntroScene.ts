import * as THREE from 'three';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import {
  createClayMaterials,
  getBambooTexture,
  getStudioEnvironmentTexture,
  getWoodTableTexture,
  getWovenTrayTexture,
} from './clayMaterials';
import { buildMascot3D } from './mascots3d';

export interface IntroShotSpec {
  id: 'village' | 'materials' | 'dot-eye' | 'settle';
  startSec: number;
  endSec: number;
  subtitleVi: string;
  subtitleEn: string;
}

export const INTRO_DURATION_SEC = 11.2;

export const INTRO_SHOTS: readonly IntroShotSpec[] = [
  {
    id: 'village',
    startSec: 0,
    endSec: 3.2,
    subtitleVi: 'Ánh đèn lồng lượn qua mái đình, về bên mẹt tò he ấm lửa.',
    subtitleEn: 'Lantern light sweeps over the village eaves to the warm craft tray.',
  },
  {
    id: 'materials',
    startSec: 3.2,
    endSec: 6.2,
    subtitleVi: 'Bột gạo luộc dẻo, bốn sắc thảo mộc, que tre và chiếc lược nhỏ.',
    subtitleEn: 'Boiled rice dough, four botanical dyes, a bamboo stick, and a small comb.',
  },
  {
    id: 'dot-eye',
    startSec: 6.2,
    endSec: 9.0,
    subtitleVi: 'Chấm đôi mắt vừng đen — ánh đèn ấm thổi hồn cho chú cá.',
    subtitleEn: 'A sesame-black eye lands — warm lantern light wakes the carp.',
  },
  {
    id: 'settle',
    startSec: 9.0,
    endSec: INTRO_DURATION_SEC,
    subtitleVi: 'Đến lượt bạn nặn một chú tò he mang dấu tay riêng.',
    subtitleEn: 'Now it’s your turn to shape a tò he figurine by hand.',
  },
] as const;

export interface IntroBeatSample {
  shotIndex: number;
  shotId: IntroShotSpec['id'];
  progress: number;
  shotProgress: number;
  eyeDotProgress: number;
  spiritBurst: number;
  carpBlink: number;
  carpWag: number;
  subtitleIndex: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
};

/**
 * Pure deterministic timeline sampler for the 11.2s procedural Three.js intro.
 * Safe to unit-test in Node without WebGL.
 */
export function sampleIntroBeat(timeSec: number, reducedMotion: boolean): IntroBeatSample {
  if (reducedMotion) {
    return {
      shotIndex: 3,
      shotId: 'settle',
      progress: 1,
      shotProgress: 1,
      eyeDotProgress: 1,
      spiritBurst: 0,
      carpBlink: 0,
      carpWag: 0,
      subtitleIndex: 3,
    };
  }

  const safeTime = Number.isFinite(timeSec) ? Math.max(0, Math.min(INTRO_DURATION_SEC, timeSec)) : 0;
  let shotIndex = INTRO_SHOTS.length - 1;
  for (let i = 0; i < INTRO_SHOTS.length; i += 1) {
    if (safeTime < INTRO_SHOTS[i].endSec) {
      shotIndex = i;
      break;
    }
  }
  const shot = INTRO_SHOTS[shotIndex];
  const shotProgress = clamp01((safeTime - shot.startSec) / Math.max(1e-5, shot.endSec - shot.startSec));

  // Act 3 climax: sesame eye glides in (6.35–7.25s), warm light wakes carp (7.20–9.05s),
  // carp blinks (7.66–7.98s) and wags playfully (7.25–10.6s).
  const eyeDotProgress = smoothstep(6.35, 7.25, safeTime);
  const burstIn = smoothstep(7.20, 7.55, safeTime);
  const burstOut = 1 - smoothstep(7.85, 9.05, safeTime);
  const spiritBurst = (burstIn * burstOut) || 0;
  const blinkEnv = Math.max(0, 1 - Math.abs(safeTime - 7.82) / 0.16);
  const carpBlink = (blinkEnv * blinkEnv) || 0;
  const wagEnv = smoothstep(7.25, 7.65, safeTime) * (1 - smoothstep(8.9, 10.6, safeTime));
  const carpWag = (wagEnv * Math.sin((safeTime - 7.25) * 9.5) * 0.24) || 0;

  return {
    shotIndex,
    shotId: shot.id,
    progress: safeTime / INTRO_DURATION_SEC,
    shotProgress,
    eyeDotProgress,
    spiritBurst,
    carpBlink,
    carpWag,
    subtitleIndex: shotIndex,
  };
}

function makeSoftGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, innerHex);
  grad.addColorStop(0.28, midHex);
  grad.addColorStop(0.65, 'rgba(255, 168, 64, 0.14)');
  grad.addColorStop(1.0, 'rgba(255, 120, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function disposeTree(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geos.add(mesh.geometry);
    const m = mesh.material;
    if (Array.isArray(m)) m.forEach((item) => mats.add(item));
    else if (m) mats.add(m);
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

/**
 * Pure procedural Three.js cinematic intro (~11.2s, warm Pixar-lantern courtyard mood).
 * Zero Blender files, zero external 3D models, responsive aspect framing, clean disposal.
 */
export class ToHeIntroScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly camCurve: THREE.CatmullRomCurve3;
  private readonly lookCurve: THREE.CatmullRomCurve3;
  private readonly camPos = new THREE.Vector3();
  private readonly lookPos = new THREE.Vector3();
  private readonly ribbonPos = new THREE.Vector3();
  private readonly ownedTextures: THREE.Texture[] = [];

  private readonly lanternGroups: THREE.Group[] = [];
  private readonly lanternLight: THREE.PointLight;
  private readonly haloLight: THREE.PointLight;
  private readonly clayMats: ReturnType<typeof createClayMaterials>;
  private readonly carpPivot: THREE.Group;
  private readonly carpEyes: ReturnType<typeof buildMascot3D>['rigidEyes'];
  private readonly floatingEye: THREE.Mesh;
  private readonly stylusGroup: THREE.Group;
  private readonly eyeHomePos = new THREE.Vector3(0.20, 0.56, 0.34);
  private readonly spiritSprite: THREE.Sprite;
  private readonly haloSprite: THREE.Sprite;
  private readonly haloMat: THREE.SpriteMaterial;
  private readonly ribbonCurve: THREE.CatmullRomCurve3;
  private readonly ribbonMat: THREE.ShaderMaterial;
  private readonly ribbonProgress = { value: 0 };
  private readonly ribbonOpacity = { value: 0.85 };
  private readonly fireflies: THREE.Points;
  private readonly fireflySeeds: Float32Array;
  private readonly fireflyArr: Float32Array;
  private readonly fireflyUniformScale = { value: 1 };
  private portraitPullback = 1;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    const lowPower =
      typeof window !== 'undefined' &&
      (window.innerWidth < 600 || (navigator.hardwareConcurrency || 4) <= 2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !lowPower,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !lowPower;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#2d1814');
    this.scene.fog = new THREE.FogExp2('#4b2419', 0.036);
    this.scene.environment = getStudioEnvironmentTexture('lantern');
    this.scene.environmentIntensity = 0.95;

    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 80);

    // Smooth 4-act camera spline with generous headroom & dye-bowl clearance above caption bar.
    this.camCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.5, 3.0, 9.2),    // Act 1: wide warm dusk village courtyard
      new THREE.Vector3(-2.1, 1.9, 6.6),    // Act 1 -> 2: swoop beneath glowing lanterns
      new THREE.Vector3(1.55, 1.38, 5.15),  // Act 2: full carp + 4 dye bowls + dough + comb
      new THREE.Vector3(-0.35, 1.24, 4.75), // Act 2 -> 3: gliding arc with full headroom
      new THREE.Vector3(0.55, 1.12, 4.45),  // Act 3 climax: full carp head + eyes + stylus
      new THREE.Vector3(0.18, 1.18, 5.05),  // Act 3 -> 4: warm awakening hold
      new THREE.Vector3(0.0, 1.18, 6.15),   // Act 4: balanced hero settle framing tray + lanterns
    ], false, 'centripetal');

    this.lookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.72, -1.8),
      new THREE.Vector3(0.0, 0.22, -0.3),
      new THREE.Vector3(0.08, -0.58, 0.08),
      new THREE.Vector3(0.0, -0.18, 0.12),
      new THREE.Vector3(0.02, -0.06, 0.15),
      new THREE.Vector3(0.0, -0.12, 0.12),
      new THREE.Vector3(0.0, -0.26, 0.05),
    ], false, 'centripetal');

    // Warm sunset-to-lantern 3-point Pixar lighting
    const hemi = new THREE.HemisphereLight('#FFE4B8', '#6B341B', 1.35);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFDBA0', 2.45);
    key.position.set(-3.2, 5.0, 4.8);
    key.castShadow = !lowPower;
    key.shadow.mapSize.set(lowPower ? 512 : 1024, lowPower ? 512 : 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 16;
    const d = 3.8;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#FFAA55', 1.25);
    rim.position.set(3.4, 3.2, -3.8);
    this.scene.add(rim);

    const coolFill = new THREE.DirectionalLight('#8FA9F5', 0.55);
    coolFill.position.set(4.0, 2.2, 3.0);
    this.scene.add(coolFill);

    this.lanternLight = new THREE.PointLight('#FFB347', 5.2, 14, 1.5);
    this.lanternLight.position.set(0, 2.55, 0.8);
    this.scene.add(this.lanternLight);

    this.haloLight = new THREE.PointLight('#FFE394', 0, 6.0, 1.8);
    this.haloLight.position.set(0, 0.65, 0.9);
    this.scene.add(this.haloLight);

    const softGlowTex = makeSoftGlowTexture('rgba(255,250,210,1)', 'rgba(255,204,96,0.58)');
    const warmHaloTex = makeSoftGlowTexture('rgba(255,244,185,0.85)', 'rgba(255,178,72,0.34)');
    if (softGlowTex) this.ownedTextures.push(softGlowTex);
    if (warmHaloTex) this.ownedTextures.push(warmHaloTex);

    // 1. Warm dusk sky dome + village pavilion + ribbed glowing lanterns + distant bokeh
    this.buildSkyDome();
    this.buildVillageBackdrop(warmHaloTex);

    // 2. Wooden stall table + braided bamboo tray ("mẹt tre")
    const woodMat = new THREE.MeshStandardMaterial({
      map: getWoodTableTexture(),
      roughness: 0.78,
      metalness: 0.04,
      color: '#C78E56',
    });
    const table = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.38, 4.8), woodMat);
    table.position.set(0, -1.84, -0.2);
    table.receiveShadow = true;
    this.scene.add(table);

    const trayMat = new THREE.MeshStandardMaterial({
      map: getWovenTrayTexture(),
      roughness: 0.84,
      metalness: 0.02,
    });
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.84, 0.09, 48), trayMat);
    tray.position.set(0, -1.61, 0.08);
    tray.receiveShadow = true;
    this.scene.add(tray);

    const rimMat = new THREE.MeshStandardMaterial({
      map: getBambooTexture(),
      roughness: 0.58,
      color: '#D49E52',
    });
    const trayRim = new THREE.Mesh(new THREE.TorusGeometry(1.87, 0.068, 12, 48), rimMat);
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.set(0, -1.56, 0.08);
    this.scene.add(trayRim);

    // 3. Four glazed ceramic botanical dye bowls (gấc, pagoda buds, indigo, false daisy)
    const dyes = [
      { x: -1.26, z: 0.62, hex: '#D63B22' },
      { x: -0.82, z: 1.02, hex: '#E6A817' },
      { x: 0.90, z: 0.96, hex: '#256B4E' },
      { x: 1.28, z: 0.54, hex: '#25252C' },
    ];
    const ceramicMat = new THREE.MeshStandardMaterial({ color: '#F2E2C9', roughness: 0.34, metalness: 0.04 });
    for (const dye of dyes) {
      const bowl = new THREE.Mesh(
        new THREE.LatheGeometry([
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.18, 0),
          new THREE.Vector2(0.28, 0.14),
          new THREE.Vector2(0.29, 0.22),
          new THREE.Vector2(0.25, 0.22),
          new THREE.Vector2(0.16, 0.06),
        ], 24),
        ceramicMat,
      );
      bowl.position.set(dye.x, -1.56, dye.z);
      bowl.castShadow = !lowPower;
      bowl.receiveShadow = true;
      this.scene.add(bowl);

      const paste = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 18, 12),
        new THREE.MeshStandardMaterial({ color: dye.hex, roughness: 0.38 }),
      );
      paste.scale.set(1.05, 0.56, 1.05);
      paste.position.set(dye.x, -1.43, dye.z);
      this.scene.add(paste);
    }

    // Plump warm rice-dough ball + bamboo comb resting beside the tray
    const doughBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 18),
      new THREE.MeshStandardMaterial({ color: '#FBF3DF', roughness: 0.54 }),
    );
    doughBall.scale.set(1.12, 0.72, 1.02);
    doughBall.position.set(-1.12, -1.35, -0.35);
    doughBall.castShadow = !lowPower;
    this.scene.add(doughBall);

    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.24), rimMat);
    comb.position.set(1.08, -1.52, -0.38);
    comb.rotation.y = -0.46;
    comb.castShadow = !lowPower;
    this.scene.add(comb);

    // 4. Actual 3D Carp Figurine from mascots3d.ts (100% visual continuity with the bench!)
    this.carpPivot = new THREE.Group();
    this.carpPivot.position.set(0, 0.16, 0.15);
    this.scene.add(this.carpPivot);

    const skewer = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 2.0, 14), rimMat);
    skewer.position.set(0, -0.92, 0);
    skewer.castShadow = !lowPower;
    this.carpPivot.add(skewer);

    const dna = createDefaultDna({ baseId: 'carp', p1: 'gac', p2: 'hoe', mix: 35, accId: 'none' });
    this.clayMats = createClayMaterials(dna, true, 'lantern');
    const built = buildMascot3D('carp', 'smile', this.clayMats);
    this.carpPivot.add(built.group);
    this.carpEyes = built.rigidEyes;
    // CRITICAL: addClayFace() returns rigidEyes detached — attach them to carpPivot so eyes render & dispose cleanly!
    for (const eye of this.carpEyes) {
      this.carpPivot.add(eye.group);
    }

    // Floating glossy sesame eye bead + graceful bamboo stylus for Act 3 "Điểm nhãn"
    this.floatingEye = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 14),
      new THREE.MeshStandardMaterial({ color: '#171313', roughness: 0.14, metalness: 0.12 }),
    );
    this.carpPivot.add(this.floatingEye);
    this.stylusGroup = this.buildBambooStylus(rimMat);
    this.carpPivot.add(this.stylusGroup);

    // 5. Soft wavy golden-amber spirit ribbon swooping from eaves into the carp
    this.ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.0, 3.0, -3.1),
      new THREE.Vector3(-2.1, 2.35, -1.3),
      new THREE.Vector3(1.6, 1.5, 0.7),
      new THREE.Vector3(-1.1, 0.95, 1.25),
      new THREE.Vector3(0.65, 0.62, 0.92),
      new THREE.Vector3(0.0, 0.45, 0.32),
    ], false, 'centripetal');

    const ribbonGeo = new THREE.TubeGeometry(this.ribbonCurve, 128, 0.042, 8, false);
    this.ribbonMat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: this.ribbonProgress,
        uOpacity: this.ribbonOpacity,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float tail = smoothstep(uProgress - 0.32, uProgress - 0.02, vUv.x);
          float head = 1.0 - smoothstep(uProgress - 0.02, uProgress + 0.03, vUv.x);
          float edge = pow(sin(vUv.y * 3.14159), 1.4);
          vec3 col = mix(vec3(0.95, 0.56, 0.18), vec3(1.0, 0.91, 0.58), smoothstep(0.0, 0.7, tail));
          float alpha = tail * head * edge * 0.78 * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, this.ribbonMat);
    this.scene.add(ribbonMesh);

    // Soft additive sprites instead of hard-edged spheres/rings!
    this.spiritSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softGlowTex ?? undefined,
        color: '#FFE9A3',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.spiritSprite.scale.set(0.75, 0.75, 1);
    this.scene.add(this.spiritSprite);

    this.haloMat = new THREE.SpriteMaterial({
      map: warmHaloTex ?? undefined,
      color: '#FFCF6E',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.haloSprite = new THREE.Sprite(this.haloMat);
    this.haloSprite.position.set(0, 0.38, 0.0);
    this.haloSprite.scale.set(2.4, 2.4, 1);
    this.scene.add(this.haloSprite);

    // 6. Soft circular fireflies (never square quads!)
    const count = 38;
    this.fireflySeeds = new Float32Array(count * 3);
    this.fireflyArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      this.fireflySeeds[i * 3] = ((i * 53) % 100) / 100;
      this.fireflySeeds[i * 3 + 1] = ((i * 29) % 100) / 100;
      this.fireflySeeds[i * 3 + 2] = ((i * 71) % 100) / 100;
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(this.fireflyArr, 3));
    const fMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: softGlowTex },
        uScale: this.fireflyUniformScale,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uScale;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(24.0 * uScale / max(1.4, -mv.z), 3.0, 16.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float alpha = smoothstep(0.5, 0.04, d) * 0.85;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(vec3(1.0, 0.87, 0.48), alpha);
        }
      `,
    });
    this.fireflies = new THREE.Points(fGeo, fMat);
    this.scene.add(this.fireflies);
  }

  private buildSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(32, 32, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPos;
        void main() {
          float h = clamp((vPos.y + 4.0) / 28.0, 0.0, 1.0);
          vec3 ground = vec3(0.22, 0.11, 0.08);
          vec3 horizon = vec3(0.68, 0.30, 0.15);
          vec3 zenith = vec3(0.16, 0.10, 0.18);
          vec3 col = mix(ground, horizon, smoothstep(0.0, 0.22, h));
          col = mix(col, zenith, smoothstep(0.22, 0.88, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  private buildVillageBackdrop(glowTex: THREE.CanvasTexture | null): void {
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#6E321D', roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#4A2418', roughness: 0.86 });
    const capMat = new THREE.MeshStandardMaterial({ color: '#2E160E', roughness: 0.55 });
    const bambooMat = new THREE.MeshStandardMaterial({ color: '#3E6540', roughness: 0.68 });

    // Pavilion pillars framing the warm courtyard craft stall
    for (const x of [-4.2, 4.2]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 6.2, 16), pillarMat);
      pillar.position.set(x, 1.2, -3.6);
      this.scene.add(pillar);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.3, 0.36), pillarMat);
    crossBeam.position.set(0, 3.6, -3.6);
    this.scene.add(crossBeam);

    // Tiered Vietnamese pavilion roof with upturned eaves silhouette
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 1.55, 4), roofMat);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.scale.set(1.42, 1.0, 0.62);
    lowerRoof.position.set(0, 4.45, -4.0);
    this.scene.add(lowerRoof);

    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 0.28), capMat);
    upperBeam.position.set(0, 5.1, -4.0);
    this.scene.add(upperBeam);

    // Soft glowing festival lanterns with dark wood caps & silk tassels
    const lanternColors = ['#E64624', '#F6A62D', '#E64624', '#F2C144'];
    const lanternXs = [-3.1, -1.35, 1.35, 3.1];
    lanternXs.forEach((lx, idx) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 3.45, -2.55 + (idx % 2) * 0.45);
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.45, 6),
        new THREE.MeshBasicMaterial({ color: '#D6A454' }),
      );
      cord.position.y = -0.22;
      lg.add(cord);

      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.30, 20, 14),
        new THREE.MeshStandardMaterial({
          color: lanternColors[idx],
          emissive: lanternColors[idx],
          emissiveIntensity: 1.5,
          roughness: 0.42,
        }),
      );
      globe.scale.set(1.02, 1.15, 1.02);
      globe.position.y = -0.76;
      lg.add(globe);

      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.07, 14), capMat);
      topCap.position.y = -0.43;
      lg.add(topCap);

      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.06, 14), capMat);
      botCap.position.y = -1.10;
      lg.add(botCap);

      const tassel = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.28, 10),
        new THREE.MeshStandardMaterial({ color: '#C72B1C', roughness: 0.7 }),
      );
      tassel.position.y = -1.26;
      lg.add(tassel);

      if (glowTex) {
        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: lanternColors[idx],
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        halo.position.y = -0.76;
        halo.scale.set(1.85, 1.85, 1);
        lg.add(halo);
      }

      this.scene.add(lg);
      this.lanternGroups.push(lg);
    });

    // Distant warm village lantern bokeh sprites for cinematic depth
    if (glowTex) {
      const bokehPositions: [number, number, number, number][] = [
        [-6.4, 1.8, -8.5, 2.2],
        [-3.6, 2.6, -10.5, 2.8],
        [3.9, 2.2, -9.8, 2.6],
        [6.8, 1.5, -8.2, 2.1],
      ];
      for (const [bx, by, bz, bs] of bokehPositions) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: '#FFA84B',
            transparent: true,
            opacity: 0.34,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        sp.position.set(bx, by, bz);
        sp.scale.set(bs, bs, 1);
        this.scene.add(sp);
      }
    }

    // Stylised bamboo grove silhouettes along left & right horizon
    for (const [bx, bz, bh] of [[-5.4, -5.2, 6.2], [-4.8, -5.8, 5.4], [5.1, -5.4, 6.4], [4.4, -5.9, 5.2]]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, bh, 10), bambooMat);
      stalk.position.set(bx, bh * 0.5 - 2.2, bz);
      stalk.rotation.z = bx < 0 ? -0.07 : 0.06;
      this.scene.add(stalk);
    }

    // Courtyard ground plane
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(22, 36),
      new THREE.MeshStandardMaterial({ color: '#45281C', roughness: 0.92 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.04;
    this.scene.add(ground);
  }

  private buildBambooStylus(bambooMat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 1.15, 10), bambooMat);
    shaft.rotation.z = -0.62;
    shaft.rotation.x = 0.25;
    shaft.position.set(0.46, 0.28, 0.14);
    g.add(shaft);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: '#241B18', roughness: 0.35 }),
    );
    tip.rotation.z = Math.PI - 0.62;
    tip.rotation.x = 0.25;
    tip.position.set(0.07, -0.03, 0.02);
    g.add(tip);
    return g;
  }

  resize(width: number, height: number, dpr: number): void {
    if (this.disposed) return;
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const aspect = safeW / safeH;
    const maxDpr = safeW < 600 ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(maxDpr, Math.max(1, dpr)));
    this.renderer.setSize(safeW, safeH, false);
    this.camera.aspect = aspect;
    // Pull camera back on portrait mobile so all 4 dye bowls, tray & carp stay in frame.
    this.portraitPullback = aspect < 1 ? Math.min(1.65, 1.0 + (1.0 - aspect) * 1.15) : 1;
    this.camera.fov = aspect < 1 ? 46 : 40;
    this.fireflyUniformScale.value = Math.min(maxDpr, Math.max(1, dpr));
    this.camera.updateProjectionMatrix();
  }

  render(timeSec: number, reducedMotion: boolean): IntroBeatSample {
    const sample = sampleIntroBeat(timeSec, reducedMotion);
    if (this.disposed) return sample;

    if (reducedMotion) {
      this.camera.position.set(0.0, 1.18, 6.15 * this.portraitPullback);
      this.camera.lookAt(0, -0.26, 0.05);
      this.ribbonOpacity.value = 0;
      this.spiritSprite.visible = false;
      this.haloMat.opacity = 0.28;
      this.haloLight.intensity = 1.6;
      this.floatingEye.visible = false;
      this.stylusGroup.visible = false;
      for (const eye of this.carpEyes) {
        eye.group.visible = true;
        eye.group.scale.set(1, 1, 1);
      }
      this.carpPivot.rotation.set(0, 0.16, 0);
      this.carpPivot.position.set(0, 0.16, 0.15);
      this.renderer.render(this.scene, this.camera);
      return sample;
    }

    // Spline camera & portrait pullback
    const camT = Math.min(1, sample.progress);
    this.camCurve.getPointAt(camT, this.camPos);
    this.lookCurve.getPointAt(camT, this.lookPos);
    if (this.portraitPullback > 1) {
      this.camPos.sub(this.lookPos).multiplyScalar(this.portraitPullback).add(this.lookPos);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.lookPos);

    // Lantern gentle sway
    for (let i = 0; i < this.lanternGroups.length; i += 1) {
      this.lanternGroups[i].rotation.z = Math.sin(timeSec * 1.45 + i * 1.3) * 0.08;
    }
    this.lanternLight.intensity = 4.9 + Math.sin(timeSec * 2.6) * 0.45;

    // Warm spirit ribbon swoops from eaves (0..7.45s) directly into carp
    const rProg = clamp01(timeSec / 7.45);
    this.ribbonProgress.value = rProg;
    this.ribbonOpacity.value = rProg < 0.99 ? 0.88 : Math.max(0, 1 - (timeSec - 7.45) / 0.8);
    this.ribbonCurve.getPointAt(Math.min(1, rProg), this.ribbonPos);
    this.spiritSprite.visible = timeSec < 7.65;
    this.spiritSprite.position.copy(this.ribbonPos);
    const orbScale = 0.62 + Math.sin(timeSec * 10) * 0.12 + sample.spiritBurst * 0.55;
    this.spiritSprite.scale.set(orbScale, orbScale, 1);

    // Act 3 climax: bamboo stylus gently dots the right eye bead into the socket with zero overlap.
    const dotIn = sample.eyeDotProgress;
    const approach = smoothstep(5.9, 6.45, timeSec) * (1 - smoothstep(7.35, 8.2, timeSec));
    this.floatingEye.visible = timeSec >= 5.9 && dotIn < 0.99;
    this.floatingEye.position.set(
      this.eyeHomePos.x + (1 - dotIn) * 0.34,
      this.eyeHomePos.y + (1 - dotIn) * 0.22,
      this.eyeHomePos.z + (1 - dotIn) * 0.42,
    );
    this.stylusGroup.visible = approach > 0.02;
    this.stylusGroup.position.set(
      this.eyeHomePos.x + (1 - dotIn) * 0.36 + (1 - approach) * 0.45,
      this.eyeHomePos.y + (1 - dotIn) * 0.22 + (1 - approach) * 0.3,
      this.eyeHomePos.z + (1 - dotIn) * 0.42 + (1 - approach) * 0.35,
    );

    // Carp glossy sesame eyes open right on dot-eye landing, blink joyfully, stay open in Act 4!
    for (let i = 0; i < this.carpEyes.length; i += 1) {
      const eye = this.carpEyes[i];
      eye.group.visible = i === 0 || dotIn >= 0.99;
      eye.group.scale.set(1, Math.max(0.08, 1 - 0.9 * sample.carpBlink), 1);
    }

    this.carpPivot.rotation.y = Math.sin(timeSec * 0.85) * 0.18 + sample.carpWag;
    this.carpPivot.rotation.z = sample.carpWag * 0.28;
    this.carpPivot.position.y = 0.16 + sample.spiritBurst * 0.12;

    this.haloMat.opacity = sample.spiritBurst * 0.62;
    const hScale = 1.6 + sample.spiritBurst * 1.4;
    this.haloSprite.scale.set(hScale, hScale, 1);
    this.haloLight.intensity = sample.spiritBurst * 3.0;

    // Soft circular fireflies drift lazily across courtyard
    for (let i = 0; i < this.fireflySeeds.length / 3; i += 1) {
      const s0 = this.fireflySeeds[i * 3];
      const s1 = this.fireflySeeds[i * 3 + 1];
      const s2 = this.fireflySeeds[i * 3 + 2];
      this.fireflyArr[i * 3] = (s0 - 0.5) * 8.2 + Math.sin(timeSec * 0.7 + i) * 0.35;
      this.fireflyArr[i * 3 + 1] = -0.6 + ((s1 + timeSec * 0.04) % 1) * 4.4;
      this.fireflyArr[i * 3 + 2] = (s2 - 0.5) * 6.0 + Math.cos(timeSec * 0.55 + i) * 0.28;
    }
    (this.fireflies.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
    return sample;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    disposeTree(this.scene);
    this.clayMats.dispose();
    this.ownedTextures.forEach((tex) => tex.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
