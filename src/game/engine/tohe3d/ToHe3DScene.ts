/**
 * Real-Time 3D Clay Workshop Scene Engine (`ToHe3DScene`) & Offscreen 3D Snapshot Renderer.
 *
 * Renders the unified 3D Vietnamese Folk Craft Stall:
 *  - Handcrafted wooden workbench + 3D braided bamboo tray ("mẹt tre") + 3D ceramic dye bowls
 *  - Dynamic Morning / Golden Hour / Lantern Night lighting + floating motes/petals/fireflies
 *  - Phase 1 (`dye`): Deformable 3D soft-body marbled rice dough + 3D bamboo comb + 3D red whistle
 *  - Phase 2 (`sculpt`): Morphing colored clay mound -> sculpted 3D mascot with elastic pop
 *  - Phase 3 & 4 (`style`/`serve`): Full 3D multi-tone mascot on continuous bamboo skewer +
 *    physically attached 3D accessories + 3D carved comb grooves + interactive 360° turntable!
 */
import * as THREE from 'three';
import type { AccessoryId, FigurineDNA } from '@/atelier/engine/figurineDna';
import { getPigmentMeta, mixPigments } from '@/atelier/engine/pigmentRecipes';
import type { CraftPhase, FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import {
  createClayMaterials,
  getBambooTexture,
  getClayBumpTexture,
  getWoodTableTexture,
  getWovenTrayTexture,
  paintMarbledDoughCanvas,
  type ClayMaterialSet,
} from './clayMaterials';
import {
  buildAccessory3D,
  buildBambooSkewerAndWhistle,
  buildCarvedGrooves3D,
  type MascotSockets,
  type SkewerAssembly,
} from './accessories3d';
import { buildMascot3D } from './mascots3d';
import {
  DEFAULT_VOLUMETRIC_REMESH_BUDGET_MS,
  extractChunkSurfaceNet,
  flushDirtyChunksBudgeted,
  srgbToLinear,
  updateChunkVertexColorsInPlace,
} from './volumetricMesher';
import {
  VOLUME_MAX,
  VOLUME_MIN,
  type VolumetricSdfVolume,
} from './volumetricSdf';

export interface VolumetricHitResult {
  localPoint: [number, number, number];
  localNormal: [number, number, number];
  hitClay: boolean;
  worldDepth: number;
}

interface VolumetricChunkEntry {
  mesh: THREE.Mesh;
  vertexCount: number;
  vertexCapacity: number;
  indexCapacity: number;
}

export interface DragPreview3D {
  accId: Exclude<AccessoryId, 'none'>;
  /** Normalized canvas pointer coordinates 0..1 */
  nx: number;
  ny: number;
  snapped: boolean;
}

export interface Scene3DState {
  phase: CraftPhase;
  dna: FigurineDNA;
  timeOfDay: FestivalTimeOfDay;
  glaze: boolean;
  /** 0..1 kneading mix swirl angle */
  swirlAngle: number;
  /** Last knead finger dent in -1..1 tray space */
  dentX: number;
  dentY: number;
  dentStrength: number;
  /** 0..2 sculpt step progress */
  sculptStep: number;
  sculptStrokeProgress: number;
  /** Interactive 360° turntable yaw (radians) */
  yaw: number;
  pitch: number;
  /** Elastic spring impulses */
  bounce: number;
  whistlePulse: number;
  flickOffset: number;
  /** Glowing magnetic socket halo */
  showSocketForAcc: Exclude<AccessoryId, 'none'> | null;
  dragPreviewAcc: DragPreview3D | null;
  /** Isolated volumetric SDF clay sculpting mode (Free Sculpt only) */
  volumetricMode?: boolean;
  /** Optional camera zoom distance in volumetric mode */
  volumetricZoom?: number;
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) m.dispose();
      } else {
        mesh.material.dispose();
      }
    }
  });
}

export class ToHe3DStudio {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private tableGroup: THREE.Group;
  private stageRoot: THREE.Group;
  private doughGroup: THREE.Group;
  private doughMesh: THREE.Mesh;
  private doughBasePos: Float32Array;
  private doughCanvas: HTMLCanvasElement;
  private doughTexture: THREE.CanvasTexture;
  private doughMat: THREE.MeshPhysicalMaterial;
  private doughWhistleRings: THREE.Mesh[];
  private figurinePivot: THREE.Group;
  private socketRing: THREE.Mesh;
  private particlePoints: THREE.Points;
  private particlePositions: Float32Array;
  private particleSeeds: Float32Array;
  private lanternPropsGroup: THREE.Group;

  private activeClayMats: ClayMaterialSet | null = null;
  private activeSkewer: SkewerAssembly | null = null;
  private activeSockets: MascotSockets | null = null;
  private activePreviewGroup: THREE.Group | null = null;
  private activePreviewKey = '';
  private lastModelKey = '';
  private lastDoughPaintKey = '';
  private lastAtmo: FestivalTimeOfDay | null = null;
  private bgTextures: Partial<Record<FestivalTimeOfDay, THREE.CanvasTexture>> = {};
  private volumetricGroup: THREE.Group;
  private volumetricChunkMeshes = new Map<number, VolumetricChunkEntry>();
  private volumetricChunkTargets: THREE.Mesh[] = [];
  private volumetricChunkTargetsDirty = true;
  private volumetricMat: THREE.MeshPhysicalMaterial;
  private volumetricVolume: VolumetricSdfVolume | null = null;
  private volumetricChunksPerAxis = 0;
  private volumetricSkewerGroup: THREE.Group | null = null;
  private volumetricRaycaster = new THREE.Raycaster();
  private volumetricBrushFocus: [number, number, number] | null = null;
  private raycastNdcScratch = new THREE.Vector2();
  private raycastWorldScratch = new THREE.Vector3();
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    this.camera.position.set(0, 1.35, 6.2);
    this.camera.lookAt(0, -0.05, 0);

    // 3-point warm studio lighting
    this.hemiLight = new THREE.HemisphereLight('#FFF8EC', '#C89B62', 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF5E0', 2.0);
    this.keyLight.position.set(-3.2, 5.4, 4.4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 16;
    this.keyLight.shadow.camera.left = -3.4;
    this.keyLight.shadow.camera.right = 3.4;
    this.keyLight.shadow.camera.top = 3.4;
    this.keyLight.shadow.camera.bottom = -3.4;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#FFE4B8', 0.75);
    this.fillLight.position.set(3.8, 2.2, 3.2);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#FFD89B', 0.65);
    this.rimLight.position.set(0.5, 3.8, -4.2);
    this.scene.add(this.rimLight);

    // 1. Handcrafted wooden tabletop + 3D braided bamboo tray ("mẹt tre")
    this.tableGroup = this.buildWorkbenchEnvironment();
    this.scene.add(this.tableGroup);

    // 2. Hanging overhead silk lanterns (visible in Lantern Night atmosphere)
    this.lanternPropsGroup = this.buildOverheadLanterns();
    this.scene.add(this.lanternPropsGroup);

    // 3. Stage root holding either Phase 1/2 Dough Bench or Phase 3/4 Sculpted Figurine
    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);

    // Phase 1 deformable 3D marbled rice dough + 3D comb + 3D red whistle
    this.doughCanvas = document.createElement('canvas');
    this.doughCanvas.width = 256;
    this.doughCanvas.height = 256;
    paintMarbledDoughCanvas(this.doughCanvas, '#FFF5E2', '#FFF5E2', '#FAF2E1', 0, 0);
    this.doughTexture = new THREE.CanvasTexture(this.doughCanvas);
    this.doughTexture.colorSpace = THREE.SRGBColorSpace;

    this.doughMat = new THREE.MeshPhysicalMaterial({
      map: this.doughTexture,
      roughness: 0.48,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.42,
      sheen: 0.4,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#FFF7E8'),
      bumpMap: getClayBumpTexture(),
      bumpScale: 0.018,
    });

    const doughGeo = new THREE.SphereGeometry(0.95, 36, 26);
    const posAttr = doughGeo.attributes.position as THREE.BufferAttribute;
    // Slightly flatten into a plump steamed rice-dough mound resting on the tray
    for (let i = 0; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const flatY = y < 0 ? y * 0.48 : y * 0.72;
      posAttr.setXYZ(i, x * 1.12, flatY, z * 1.04);
    }
    doughGeo.computeVertexNormals();
    this.doughBasePos = new Float32Array(posAttr.array);
    this.doughMesh = new THREE.Mesh(doughGeo, this.doughMat);
    this.doughMesh.castShadow = true;
    this.doughMesh.receiveShadow = true;

    const { group: doughGroup, whistleRings } = this.buildDoughBenchGroup(this.doughMesh);
    this.doughGroup = doughGroup;
    this.doughWhistleRings = whistleRings;
    this.stageRoot.add(this.doughGroup);

    // Phase 3/4 Figurine turntable pivot
    this.figurinePivot = new THREE.Group();
    this.figurinePivot.position.set(0, 0.34, 0.15);
    this.stageRoot.add(this.figurinePivot);

    // Glowing 3D magnetic socket ring for drag-and-snap accessory fitting
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.socketRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 32), ringMat);
    this.socketRing.visible = false;
    this.figurinePivot.add(this.socketRing);

    // Volumetric SDF clay group (only visible in Free Sculpt volumetric mode)
    this.volumetricMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.36,
      sheen: 0.38,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#FFF7E8'),
      bumpMap: getClayBumpTexture(),
      bumpScale: 0.014,
    });
    this.volumetricGroup = new THREE.Group();
    this.volumetricGroup.visible = false;
    this.figurinePivot.add(this.volumetricGroup);

    // Floating sunlit dust motes / golden petals / lantern fireflies
    const count = 28;
    this.particlePositions = new Float32Array(count * 3);
    this.particleSeeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      this.particleSeeds[i * 3] = ((i * 73) % 100) / 100;
      this.particleSeeds[i * 3 + 1] = ((i * 41) % 100) / 100;
      this.particleSeeds[i * 3 + 2] = ((i * 97) % 100) / 100;
      this.particlePositions[i * 3] = (this.particleSeeds[i * 3] - 0.5) * 4.8;
      this.particlePositions[i * 3 + 1] = (this.particleSeeds[i * 3 + 1] - 0.3) * 3.4;
      this.particlePositions[i * 3 + 2] = (this.particleSeeds[i * 3 + 2] - 0.5) * 2.4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#FFF3C4',
      size: 0.085,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(pGeo, pMat);
    this.scene.add(this.particlePoints);
  }

  private buildWorkbenchEnvironment(): THREE.Group {
    const env = new THREE.Group();
    env.position.set(0, -1.72, 0);

    // Warm handcrafted wooden tabletop
    const tableMat = new THREE.MeshStandardMaterial({
      map: getWoodTableTexture(),
      roughness: 0.72,
      metalness: 0.0,
    });
    const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.28, 48), tableMat);
    tabletop.position.y = -0.18;
    tabletop.receiveShadow = true;
    env.add(tabletop);

    // Circular woven bamboo craft tray ("mẹt tre")
    const trayMat = new THREE.MeshStandardMaterial({
      map: getWovenTrayTexture(),
      roughness: 0.76,
      metalness: 0.0,
    });
    const trayDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.30, 0.08, 48), trayMat);
    trayDisc.position.y = 0.02;
    trayDisc.receiveShadow = true;
    env.add(trayDisc);

    // Braided bamboo outer rim torus
    const bambooMat = new THREE.MeshStandardMaterial({
      map: getBambooTexture(),
      roughness: 0.56,
      metalness: 0.0,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.105, 14, 56), bambooMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.09;
    rim.castShadow = true;
    rim.receiveShadow = true;
    env.add(rim);

    // Subtle handcrafted ceramic dye bowls resting outside the back-left & back-right of the tray
    const bowlColors = ['#D63228', '#EAB308', '#2D9A61'];
    const bowlCoords: Array<[number, number]> = [
      [-2.48, -1.55],
      [2.52, -1.45],
      [2.05, -2.05],
    ];
    const ceramicMat = new THREE.MeshStandardMaterial({ color: '#F5EFE2', roughness: 0.35 });
    for (let i = 0; i < bowlColors.length; i += 1) {
      const [bx, bz] = bowlCoords[i];
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.16, 20), ceramicMat);
      bowl.position.set(bx, 0.06, bz);
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      env.add(bowl);

      const dye = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 10),
        new THREE.MeshStandardMaterial({ color: bowlColors[i], roughness: 0.52 }),
      );
      dye.scale.set(1, 0.52, 1);
      dye.position.set(bx, 0.12, bz);
      env.add(dye);
    }

    return env;
  }

  private buildOverheadLanterns(): THREE.Group {
    const group = new THREE.Group();
    const silkMat = new THREE.MeshStandardMaterial({
      color: '#D93025',
      emissive: '#FF7A2E',
      emissiveIntensity: 0.85,
      roughness: 0.55,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#F2B438', roughness: 0.35, metalness: 0.25 });

    for (const [lx, ly, lz] of [
      [-2.15, 1.95, -1.35],
      [2.18, 1.88, -1.40],
    ]) {
      const l = new THREE.Group();
      l.position.set(lx, ly, lz);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), goldMat);
      cord.position.y = 0.45;
      l.add(cord);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), silkMat);
      globe.scale.set(1.05, 0.88, 1.05);
      l.add(globe);
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.05, 14), goldMat);
      capTop.position.y = 0.24;
      l.add(capTop);
      const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.05, 14), goldMat);
      capBot.position.y = -0.24;
      l.add(capBot);
      const pt = new THREE.PointLight('#FFA640', 2.4, 7.5, 1.5);
      l.add(pt);
      group.add(l);
    }
    group.visible = false;
    return group;
  }

  private buildDoughBenchGroup(doughMesh: THREE.Mesh): {
    group: THREE.Group;
    whistleRings: THREE.Mesh[];
  } {
    const group = new THREE.Group();
    group.position.set(0, -1.32, 0.05);

    doughMesh.position.set(-0.14, 0.18, 0.06);
    group.add(doughMesh);

    const bambooMat = new THREE.MeshStandardMaterial({
      map: getBambooTexture(),
      roughness: 0.56,
    });
    const crimsonMat = new THREE.MeshPhysicalMaterial({
      color: '#D63228',
      roughness: 0.36,
      clearcoat: 0.35,
      bumpMap: getClayBumpTexture(),
      bumpScale: 0.012,
    });

    // Real 3D wooden bamboo comb resting cleanly at back-right on the tray
    const comb = new THREE.Group();
    comb.position.set(0.96, -0.24, -0.58);
    comb.rotation.set(Math.PI * 0.48, 0.18, -0.58);
    const spine = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.92, 8, 12), bambooMat);
    spine.rotation.z = Math.PI * 0.5;
    spine.position.y = 0.16;
    comb.add(spine);
    for (let i = -5; i <= 5; i += 1) {
      const tooth = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.34, 8), bambooMat);
      tooth.position.set(i * 0.082, -0.02, 0);
      comb.add(tooth);
    }
    comb.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    group.add(comb);

    // Real 3D bamboo skewer + crimson clay "tò te" whistle resting at lower-right on the tray
    const restStick = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 1.55, 14), bambooMat);
    restStick.position.set(0.84, -0.27, 0.64);
    restStick.rotation.set(Math.PI * 0.49, 0.04, 0.78);
    restStick.castShadow = true;
    group.add(restStick);

    const whistle = new THREE.Group();
    whistle.position.set(1.12, -0.18, 0.84);
    whistle.rotation.y = -0.55;
    const wBody = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 14), crimsonMat);
    wBody.scale.set(1.22, 0.85, 0.95);
    wBody.castShadow = true;
    whistle.add(wBody);
    const wMouth = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 0.22, 12), crimsonMat);
    wMouth.rotation.z = Math.PI * 0.42;
    wMouth.position.set(-0.18, 0.02, 0);
    whistle.add(wMouth);

    const whistleRings: THREE.Mesh[] = [];
    for (let i = 0; i < 2; i += 1) {
      const rm = new THREE.MeshBasicMaterial({
        color: i === 0 ? '#E11D48' : '#F59E0B',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const r = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.25, 24), rm);
      r.rotation.x = -Math.PI * 0.35;
      r.position.set(0, 0.16, 0.04);
      whistle.add(r);
      whistleRings.push(r);
    }
    group.add(whistle);

    return { group, whistleRings };
  }

  private getBackdropTexture(timeOfDay: FestivalTimeOfDay): THREE.CanvasTexture {
    const cached = this.bgTextures[timeOfDay];
    if (cached) return cached;
    const w = 512;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (timeOfDay === 'morning') {
        grad.addColorStop(0, '#F7ECD5');
        grad.addColorStop(0.55, '#EFE0BE');
        grad.addColorStop(1, '#DEC497');
      } else if (timeOfDay === 'golden') {
        grad.addColorStop(0, '#F4C688');
        grad.addColorStop(0.52, '#E9AE72');
        grad.addColorStop(1, '#CC8650');
      } else {
        grad.addColorStop(0, '#18142B');
        grad.addColorStop(0.55, '#292142');
        grad.addColorStop(1, '#3D2938');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft warm sunlit window / lantern halo behind the center workbench
      const glow = ctx.createRadialGradient(w * 0.36, h * 0.26, 20, w * 0.44, h * 0.36, w * 0.62);
      if (timeOfDay === 'morning') {
        glow.addColorStop(0, 'rgba(255, 253, 244, 0.65)');
        glow.addColorStop(1, 'rgba(255, 248, 224, 0)');
      } else if (timeOfDay === 'golden') {
        glow.addColorStop(0, 'rgba(255, 232, 168, 0.58)');
        glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
      } else {
        glow.addColorStop(0, 'rgba(255, 186, 86, 0.36)');
        glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Subtle painted wooden stall eaves & dappled bamboo leaf silhouettes at top corners
      ctx.fillStyle = timeOfDay === 'lantern' ? 'rgba(18, 10, 22, 0.52)' : 'rgba(122, 76, 36, 0.14)';
      ctx.fillRect(0, 0, w, 28);
      for (let x = 0; x < w; x += 48) {
        ctx.beginPath();
        ctx.arc(x + 24, 28, 22, 0, Math.PI);
        ctx.fill();
      }
      // Delicate dappled bamboo leaves upper-left & upper-right
      ctx.save();
      ctx.fillStyle = timeOfDay === 'lantern' ? 'rgba(255, 210, 130, 0.08)' : 'rgba(116, 86, 44, 0.09)';
      for (const [lx, ly, rot, sx] of [
        [52, 78, 0.45, 1],
        [94, 62, 0.68, 0.85],
        [36, 116, 0.22, 0.78],
        [462, 86, -0.52, 1],
        [424, 64, -0.75, 0.82],
      ]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 48 * sx, 11 * sx, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.bgTextures[timeOfDay] = tex;
    return tex;
  }

  private applyAtmosphere(timeOfDay: FestivalTimeOfDay): void {
    if (this.lastAtmo === timeOfDay) return;
    this.lastAtmo = timeOfDay;
    const pMat = this.particlePoints.material as THREE.PointsMaterial;
    this.scene.background = this.getBackdropTexture(timeOfDay);

    if (timeOfDay === 'morning') {
      this.hemiLight.color.set('#FFF9EE');
      this.hemiLight.groundColor.set('#CCA268');
      this.hemiLight.intensity = 1.25;
      this.keyLight.color.set('#FFF6E5');
      this.keyLight.intensity = 2.05;
      this.keyLight.position.set(-3.0, 5.4, 4.4);
      this.fillLight.color.set('#FFE9C4');
      this.fillLight.intensity = 0.78;
      this.rimLight.color.set('#FFF2D6');
      this.rimLight.intensity = 0.55;
      this.lanternPropsGroup.visible = false;
      pMat.color.set('#FFF8DF');
      pMat.size = 0.075;
    } else if (timeOfDay === 'golden') {
      this.hemiLight.color.set('#FFE4BA');
      this.hemiLight.groundColor.set('#B4773C');
      this.hemiLight.intensity = 1.12;
      this.keyLight.color.set('#FFC978');
      this.keyLight.intensity = 2.25;
      this.keyLight.position.set(-4.4, 3.8, 3.6);
      this.fillLight.color.set('#FFAE78');
      this.fillLight.intensity = 0.68;
      this.rimLight.color.set('#FFD482');
      this.rimLight.intensity = 0.92;
      this.lanternPropsGroup.visible = false;
      pMat.color.set('#FFB6C1');
      pMat.size = 0.11;
    } else {
      // Lantern Night: moody indigo backdrop with rich warm lantern pools lighting the bamboo & clay!
      this.hemiLight.color.set('#808AC4');
      this.hemiLight.groundColor.set('#7A4B24');
      this.hemiLight.intensity = 0.82;
      this.keyLight.color.set('#FFCE84');
      this.keyLight.intensity = 1.95;
      this.keyLight.position.set(-2.4, 4.8, 4.6);
      this.fillLight.color.set('#FF9C54');
      this.fillLight.intensity = 0.65;
      this.rimLight.color.set('#96A8FF');
      this.rimLight.intensity = 0.78;
      this.lanternPropsGroup.visible = true;
      pMat.color.set('#FFE175');
      pMat.size = 0.105;
    }
  }

  private syncFigurineModel(dna: FigurineDNA, glaze: boolean): void {
    const groovesKey = dna.grooves.map((g) => g.join(',')).join(';');
    const key = `${dna.baseId}|${dna.p1}|${dna.p2}|${Math.round(dna.mix / 5)}|${dna.faceId}|${dna.accId}|${glaze ? 1 : 0}|${groovesKey}`;
    if (key === this.lastModelKey) return;
    this.lastModelKey = key;

    // Clear previous figurine meshes cleanly (keep socketRing, volumetricGroup, volumetricSkewerGroup)
    const toRemove = this.figurinePivot.children.filter(
      (c) =>
        c !== this.socketRing &&
        c !== this.activePreviewGroup &&
        c !== this.volumetricGroup &&
        c !== this.volumetricSkewerGroup,
    );
    for (const c of toRemove) {
      this.figurinePivot.remove(c);
      disposeObjectTree(c);
    }
    this.activeClayMats?.dispose();

    const mats = createClayMaterials(dna, glaze);
    this.activeClayMats = mats;

    const skewer = buildBambooSkewerAndWhistle(mats);
    this.activeSkewer = skewer;
    this.figurinePivot.add(skewer.group);

    const mascot = buildMascot3D(dna.baseId, dna.faceId, mats);
    this.activeSockets = mascot.sockets;
    this.figurinePivot.add(mascot.group);

    const acc = buildAccessory3D(dna.accId, mascot.sockets, mats);
    if (acc) this.figurinePivot.add(acc);

    const carved = buildCarvedGrooves3D(dna.grooves, mascot.sockets, mats);
    this.figurinePivot.add(carved);
  }

  private syncDragPreview(preview: DragPreview3D | null): void {
    const key = preview ? `${preview.accId}|${this.lastModelKey}` : '';
    if (!preview || !this.activeClayMats || !this.activeSockets) {
      if (this.activePreviewGroup) {
        this.figurinePivot.remove(this.activePreviewGroup);
        disposeObjectTree(this.activePreviewGroup);
        this.activePreviewGroup = null;
        this.activePreviewKey = '';
      }
      return;
    }

    if (key !== this.activePreviewKey) {
      if (this.activePreviewGroup) {
        this.figurinePivot.remove(this.activePreviewGroup);
        disposeObjectTree(this.activePreviewGroup);
      }
      const grp = buildAccessory3D(preview.accId, this.activeSockets, this.activeClayMats);
      if (grp) {
        grp.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.isMesh && m.material && !Array.isArray(m.material)) {
            const clone = m.material.clone();
            clone.transparent = true;
            clone.opacity = 0.78;
            m.material = clone;
            m.castShadow = false;
          }
        });
        this.activePreviewGroup = grp;
        this.activePreviewKey = key;
        this.figurinePivot.add(grp);
      }
    }

    if (this.activePreviewGroup) {
      if (preview.snapped) {
        this.activePreviewGroup.position.set(0, 0.04, 0);
        this.activePreviewGroup.scale.setScalar(1.04);
      } else {
        // Float gently toward pointer in camera plane
        const wx = (preview.nx - 0.5) * 3.0;
        const wy = (0.5 - preview.ny) * 2.6;
        this.activePreviewGroup.position.set(wx * 0.45, wy * 0.45, 0.42);
        this.activePreviewGroup.scale.setScalar(0.92);
      }
    }
  }

  /** Project the active accessory's 3D socket into normalized [0..1] canvas coordinates for drag-drop snapping. */
  getAccessorySocketNormalized(accId: Exclude<AccessoryId, 'none'>): { nx: number; ny: number } {
    if (!this.activeSockets) return { nx: 0.5, ny: 0.30 };
    const s = this.activeSockets;
    let worldPos: THREE.Vector3;
    if (accId === 'sensu') {
      worldPos = new THREE.Vector3(...s.fanPos);
    } else if (accId === 'lantern') {
      worldPos = new THREE.Vector3(s.lanternSideX, s.lanternStickY + 0.34, 0.08);
    } else {
      worldPos = new THREE.Vector3(...s.headPos);
    }
    this.figurinePivot.updateMatrixWorld(true);
    worldPos.applyMatrix4(this.figurinePivot.matrixWorld);
    worldPos.project(this.camera);
    return {
      nx: (worldPos.x + 1) * 0.5,
      ny: (1 - worldPos.y) * 0.5,
    };
  }

  /** Project whistle position to normalized [0..1] canvas coords for hit-testing whistle clicks. */
  getWhistleNormalized(phase: CraftPhase): { nx: number; ny: number } {
    const wp = phase === 'dye'
      ? new THREE.Vector3(1.12, -1.50, 0.89)
      : new THREE.Vector3(0.08, -1.32, 0.08).applyMatrix4(this.figurinePivot.matrixWorld);
    wp.project(this.camera);
    return { nx: (wp.x + 1) * 0.5, ny: (1 - wp.y) * 0.5 };
  }

  private clearVolumetricChunkMeshes(): void {
    for (const entry of this.volumetricChunkMeshes.values()) {
      this.volumetricGroup.remove(entry.mesh);
      entry.mesh.geometry.dispose();
    }
    this.volumetricChunkMeshes.clear();
    this.volumetricChunkTargets.length = 0;
    this.volumetricChunkTargetsDirty = true;
  }

  private getVolumetricRaycastTargets(): THREE.Mesh[] {
    if (this.volumetricChunkTargetsDirty) {
      this.volumetricChunkTargets.length = 0;
      for (const entry of this.volumetricChunkMeshes.values()) {
        if (entry.mesh.visible) {
          this.volumetricChunkTargets.push(entry.mesh);
        }
      }
      this.volumetricChunkTargetsDirty = false;
    }
    return this.volumetricChunkTargets;
  }

  private updateGeometryBounds(
    geo: THREE.BufferGeometry,
    positions: Float32Array,
    vertexCount: number,
  ): void {
    if (vertexCount <= 0) {
      geo.boundingBox = null;
      geo.boundingSphere = null;
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    const len = vertexCount * 3;
    for (let i = 0; i < len; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const z = positions[i + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
    if (!geo.boundingBox) geo.boundingBox = new THREE.Box3();
    geo.boundingBox.min.set(minX, minY, minZ);
    geo.boundingBox.max.set(maxX, maxY, maxZ);

    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    let maxRadiusSq = 0;
    for (let i = 0; i < len; i += 3) {
      const dx = positions[i] - cx;
      const dy = positions[i + 1] - cy;
      const dz = positions[i + 2] - cz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > maxRadiusSq) maxRadiusSq = dSq;
    }
    if (!geo.boundingSphere) geo.boundingSphere = new THREE.Sphere();
    geo.boundingSphere.center.set(cx, cy, cz);
    geo.boundingSphere.radius = Math.sqrt(maxRadiusSq);
  }

  /** Set the latest brush point in volume local space to prioritize nearby dirty chunks. */
  setVolumetricBrushFocus(point: readonly [number, number, number] | null): void {
    if (!point) {
      this.volumetricBrushFocus = null;
      return;
    }
    if (!this.volumetricBrushFocus) {
      this.volumetricBrushFocus = [point[0], point[1], point[2]];
    } else {
      this.volumetricBrushFocus[0] = point[0];
      this.volumetricBrushFocus[1] = point[1];
      this.volumetricBrushFocus[2] = point[2];
    }
  }

  /** Returns true when dirty volumetric chunks remain queued for subsequent animation frames. */
  hasPendingVolumetricChunks(): boolean {
    return Boolean(!this.disposed && this.volumetricVolume?.hasDirtyChunks());
  }

  private ensureVolumetricSkewer(): void {
    if (this.volumetricSkewerGroup) return;
    const bambooMat = new THREE.MeshStandardMaterial({
      map: getBambooTexture(),
      roughness: 0.56,
      metalness: 0.0,
    });
    const crimsonMat = new THREE.MeshPhysicalMaterial({
      color: '#D63228',
      roughness: 0.36,
      clearcoat: 0.35,
      bumpMap: getClayBumpTexture(),
      bumpScale: 0.012,
    });
    const group = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 2.2, 16), bambooMat);
    stick.position.set(0, -1.05, 0);
    stick.castShadow = true;
    stick.receiveShadow = true;
    group.add(stick);

    const whistle = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), crimsonMat);
    whistle.scale.set(1.18, 0.86, 0.95);
    whistle.position.set(0.08, -1.32, 0.04);
    whistle.castShadow = true;
    group.add(whistle);

    group.visible = false;
    this.volumetricSkewerGroup = group;
    this.figurinePivot.add(group);
  }

  /** Attach a `VolumetricSdfVolume` instance for real-time chunked Surface Nets rendering. */
  attachVolumetricVolume(volume: VolumetricSdfVolume | null): void {
    if (this.volumetricVolume !== volume) {
      this.clearVolumetricChunkMeshes();
      this.volumetricVolume = volume;
      this.volumetricChunksPerAxis = volume ? volume.chunksPerAxis : 0;
      if (volume) {
        volume.markAllChunksDirty();
      }
    }
    this.syncDirtyVolumetricChunks();
  }

  /**
   * Remesh dirty 8×8×8 chunks up to `budgetMs` per frame, prioritizing chunks nearest
   * the latest brush focus. Color-only dirty chunks (from Paint strokes) update vertex
   * colors in place without invoking Surface Nets or disposing `BufferGeometry`.
   */
  syncDirtyVolumetricChunks(
    budgetMs: number = DEFAULT_VOLUMETRIC_REMESH_BUDGET_MS,
    focusPoint?: readonly [number, number, number] | null,
  ): number {
    const vol = this.volumetricVolume;
    if (!vol || this.disposed) return 0;

    if (this.volumetricChunksPerAxis !== vol.chunksPerAxis) {
      this.clearVolumetricChunkMeshes();
      this.volumetricChunksPerAxis = vol.chunksPerAxis;
      vol.markAllChunksDirty();
    }

    if (!vol.hasDirtyChunks()) return 0;

    const focus = focusPoint !== undefined ? focusPoint : this.volumetricBrushFocus;

    const result = flushDirtyChunksBudgeted(
      vol,
      {
        onColorOnlyChunk: (chunkIdx) => {
          const entry = this.volumetricChunkMeshes.get(chunkIdx);
          if (!entry || !entry.mesh.visible || entry.vertexCount === 0) return;
          const posAttr = entry.mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
          const colAttr = entry.mesh.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
          if (!posAttr || !colAttr) return;
          updateChunkVertexColorsInPlace(
            vol,
            posAttr.array as Float32Array,
            colAttr.array as Float32Array,
            entry.vertexCount,
          );
          colAttr.needsUpdate = true;
        },
        onGeometryChunk: (chunkIdx, cx, cy, cz) => {
          const data = extractChunkSurfaceNet(vol, cx, cy, cz, { reuseOutput: true });
          const entry = this.volumetricChunkMeshes.get(chunkIdx);

          if (data.triangleCount === 0) {
            if (entry) {
              entry.vertexCount = 0;
              entry.mesh.geometry.setDrawRange(0, 0);
              entry.mesh.geometry.boundingBox = null;
              entry.mesh.geometry.boundingSphere = null;
              if (entry.mesh.visible) {
                entry.mesh.visible = false;
                this.volumetricChunkTargetsDirty = true;
              }
            }
            return;
          }

          const neededVerts = data.vertexCount;
          const neededIndices = data.triangleCount * 3;

          if (entry && entry.vertexCapacity >= neededVerts && entry.indexCapacity >= neededIndices) {
            const geo = entry.mesh.geometry;
            const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
            const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
            const colAttr = geo.getAttribute('color') as THREE.BufferAttribute;
            const idxAttr = geo.getIndex() as THREE.BufferAttribute;

            const posArr = posAttr.array as Float32Array;
            const normArr = normAttr.array as Float32Array;
            const colArr = colAttr.array as Float32Array;
            const idxArr = idxAttr.array as Uint32Array;

            posArr.set(data.positions);
            normArr.set(data.normals);
            const colLen = data.colors.length;
            for (let i = 0; i < colLen; i += 1) {
              colArr[i] = srgbToLinear(data.colors[i]);
            }
            idxArr.set(data.indices);

            posAttr.needsUpdate = true;
            normAttr.needsUpdate = true;
            colAttr.needsUpdate = true;
            idxAttr.needsUpdate = true;
            geo.setDrawRange(0, neededIndices);
            this.updateGeometryBounds(geo, posArr, neededVerts);

            entry.vertexCount = neededVerts;
            if (!entry.mesh.visible) {
              entry.mesh.visible = true;
              this.volumetricChunkTargetsDirty = true;
            }
            return;
          }

          // Allocate with modest headroom so subsequent edits fit in place without reallocating
          const vertCap = Math.max(neededVerts, Math.ceil(neededVerts * 1.25));
          const idxCap = Math.max(neededIndices, Math.ceil(neededIndices * 1.25));

          const posArr = new Float32Array(vertCap * 3);
          const normArr = new Float32Array(vertCap * 3);
          const colArr = new Float32Array(vertCap * 3);
          const idxArr = new Uint32Array(idxCap);

          posArr.set(data.positions);
          normArr.set(data.normals);
          const colLen = data.colors.length;
          for (let i = 0; i < colLen; i += 1) {
            colArr[i] = srgbToLinear(data.colors[i]);
          }
          idxArr.set(data.indices);

          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
          geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
          geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
          geo.setDrawRange(0, neededIndices);
          this.updateGeometryBounds(geo, posArr, neededVerts);

          if (entry) {
            entry.mesh.geometry.dispose();
            entry.mesh.geometry = geo;
            entry.vertexCount = neededVerts;
            entry.vertexCapacity = vertCap;
            entry.indexCapacity = idxCap;
            if (!entry.mesh.visible) {
              entry.mesh.visible = true;
              this.volumetricChunkTargetsDirty = true;
            }
          } else {
            const mesh = new THREE.Mesh(geo, this.volumetricMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.volumetricGroup.add(mesh);
            this.volumetricChunkMeshes.set(chunkIdx, {
              mesh,
              vertexCount: neededVerts,
              vertexCapacity: vertCap,
              indexCapacity: idxCap,
            });
            this.volumetricChunkTargetsDirty = true;
          }
        },
      },
      { budgetMs, focus },
    );

    return result.processed;
  }

  private projectCurrentRayAtDepth(worldDepth: number): [number, number, number] {
    this.volumetricRaycaster.ray.at(worldDepth, this.raycastWorldScratch);
    const localPt = this.figurinePivot.worldToLocal(this.raycastWorldScratch);
    const pad = 0.08;
    const cx = Math.max(VOLUME_MIN[0] + pad, Math.min(VOLUME_MAX[0] - pad, localPt.x));
    const cy = Math.max(VOLUME_MIN[1] + pad, Math.min(VOLUME_MAX[1] - pad, localPt.y));
    const cz = Math.max(VOLUME_MIN[2] + pad, Math.min(VOLUME_MAX[2] - pad, localPt.z));
    return [cx, cy, cz];
  }

  /**
   * Project normalized device coordinates directly onto `worldDepth` along the camera ray
   * without running a mesh intersection test. Pass `reuseCurrentRay = true` immediately
   * after `raycastVolumetricClay` for the same NDC coordinates to reuse the active ray.
   */
  projectVolumetricRayAtDepth(
    ndcX: number,
    ndcY: number,
    worldDepth: number,
    reuseCurrentRay = false,
  ): [number, number, number] | null {
    if (this.disposed || !this.volumetricVolume || !Number.isFinite(worldDepth)) return null;
    if (!reuseCurrentRay) {
      this.camera.updateMatrixWorld();
      this.figurinePivot.updateMatrixWorld(true);
      this.raycastNdcScratch.set(ndcX, ndcY);
      this.volumetricRaycaster.setFromCamera(this.raycastNdcScratch, this.camera);
    }
    return this.projectCurrentRayAtDepth(worldDepth);
  }

  /**
   * Raycast normalized device coordinates `[-1..1]` against the volumetric clay mesh.
   * When `fallbackWorldDepth` is provided (e.g., while pulling clay outward during an active
   * Add Clay stroke), projects onto a camera-facing plane at that depth if the ray leaves the mesh.
   */
  raycastVolumetricClay(
    ndcX: number,
    ndcY: number,
    fallbackWorldDepth?: number,
  ): VolumetricHitResult | null {
    if (this.disposed || !this.volumetricVolume) return null;
    this.camera.updateMatrixWorld();
    this.figurinePivot.updateMatrixWorld(true);
    this.raycastNdcScratch.set(ndcX, ndcY);
    this.volumetricRaycaster.setFromCamera(this.raycastNdcScratch, this.camera);

    const targets = this.getVolumetricRaycastTargets();
    if (targets.length > 0) {
      const hits = this.volumetricRaycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hit = hits[0];
        this.raycastWorldScratch.copy(hit.point);
        const localPt = this.figurinePivot.worldToLocal(this.raycastWorldScratch);
        const n = this.volumetricVolume.computeGradientNormal(localPt.x, localPt.y, localPt.z);
        return {
          localPoint: [localPt.x, localPt.y, localPt.z],
          localNormal: n,
          hitClay: true,
          worldDepth: hit.distance,
        };
      }
    }

    if (fallbackWorldDepth !== undefined && Number.isFinite(fallbackWorldDepth)) {
      return {
        localPoint: this.projectCurrentRayAtDepth(fallbackWorldDepth),
        localNormal: [0, 1, 0],
        hitClay: false,
        worldDepth: fallbackWorldDepth,
      };
    }

    return null;
  }

  /** Capture a crisp square baked snapshot of the live 3D studio canvas for Shelf & Postcards. */
  captureSnapshotDataUrl(size = 384): string | null {
    if (this.disposed || typeof document === 'undefined') return null;
    try {
      if (this.volumetricVolume?.hasDirtyChunks()) {
        this.syncDirtyVolumetricChunks(Infinity);
        this.renderer.render(this.scene, this.camera);
      }
      const src = this.renderer.domElement;
      if (src.width === 0 || src.height === 0) return null;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      const side = Math.min(src.width, src.height);
      const sx = (src.width - side) * 0.5;
      const sy = (src.height - side) * 0.5;
      ctx.drawImage(src, sx, sy, side, side, 0, 0, size, size);
      const webp = out.toDataURL('image/webp', 0.84);
      if (webp.startsWith('data:image/webp')) return webp;
      return out.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  resize(widthCss: number, heightCss: number, dpr: number): void {
    if (this.disposed) return;
    const w = Math.max(1, Math.round(widthCss));
    const h = Math.max(1, Math.round(heightCss));
    this.renderer.setPixelRatio(Math.min(2, Math.max(1, dpr)));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(state: Scene3DState, timeSec: number): void {
    if (this.disposed) return;
    this.applyAtmosphere(state.timeOfDay);

    if (state.volumetricMode) {
      this.ensureVolumetricSkewer();
      this.doughGroup.visible = false;
      this.figurinePivot.visible = true;
      this.socketRing.visible = false;

      // Hide any procedural mascot meshes while in volumetric mode
      for (const child of this.figurinePivot.children) {
        if (child === this.volumetricGroup || child === this.volumetricSkewerGroup) {
          child.visible = true;
        } else {
          child.visible = false;
        }
      }

      // Sync glaze finish onto volumetric clay material
      this.volumetricMat.roughness = state.glaze ? 0.24 : 0.44;
      this.volumetricMat.clearcoat = state.glaze ? 0.72 : 0.22;
      this.syncDirtyVolumetricChunks();

      const targetCamY = 1.02;
      const targetCamZ = state.volumetricZoom ?? 5.15;
      const targetLookY = 0.22;
      this.camera.position.y += (targetCamY - this.camera.position.y) * 0.16;
      this.camera.position.z += (targetCamZ - this.camera.position.z) * 0.16;
      this.camera.lookAt(0, targetLookY, 0);

      // Keep volumetric pivot rock-steady for accurate 3D raycast sculpting
      this.figurinePivot.scale.set(1, 1, 1);
      this.figurinePivot.position.set(0, 0.34, 0.15);
      this.figurinePivot.rotation.set(state.pitch, state.yaw, 0);

      // Update ambient motes
      for (let i = 0; i < this.particleSeeds.length / 3; i += 1) {
        const s0 = this.particleSeeds[i * 3];
        const s1 = this.particleSeeds[i * 3 + 1];
        const s2 = this.particleSeeds[i * 3 + 2];
        const drift = state.timeOfDay === 'golden' ? -0.22 : 0.14;
        this.particlePositions[i * 3] = (s0 - 0.5) * 4.8 + Math.sin(timeSec * 0.7 + i) * 0.25;
        const rawY = (s1 + timeSec * drift * 0.12) % 1;
        this.particlePositions[i * 3 + 1] = ((rawY < 0 ? rawY + 1 : rawY) - 0.3) * 3.4;
        this.particlePositions[i * 3 + 2] = (s2 - 0.5) * 2.2 + Math.cos(timeSec * 0.6 + i) * 0.18;
      }
      (this.particlePoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Ensure volumetric meshes are hidden when in guided / procedural modes
    this.volumetricGroup.visible = false;
    if (this.volumetricSkewerGroup) this.volumetricSkewerGroup.visible = false;
    for (const child of this.figurinePivot.children) {
      if (child !== this.volumetricGroup && child !== this.volumetricSkewerGroup && child !== this.socketRing) {
        child.visible = true;
      }
    }

    const isDoughView = state.phase === 'dye';
    const isMorphingSculpt = state.phase === 'sculpt' && state.sculptStep < 2;

    // Smooth camera framing per phase
    const targetCamY = isDoughView ? 3.25 : 1.15;
    const targetCamZ = isDoughView ? 4.45 : 5.75;
    const targetLookY = isDoughView ? -1.18 : 0.05;
    this.camera.position.y += (targetCamY - this.camera.position.y) * 0.14;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * 0.14;
    this.camera.lookAt(0, targetLookY, 0);

    // Update ambient motes / petals / fireflies
    for (let i = 0; i < this.particleSeeds.length / 3; i += 1) {
      const s0 = this.particleSeeds[i * 3];
      const s1 = this.particleSeeds[i * 3 + 1];
      const s2 = this.particleSeeds[i * 3 + 2];
      const drift = state.timeOfDay === 'golden' ? -0.22 : 0.14;
      this.particlePositions[i * 3] = (s0 - 0.5) * 4.8 + Math.sin(timeSec * 0.7 + i) * 0.25;
      const rawY = (s1 + timeSec * drift * 0.12) % 1;
      this.particlePositions[i * 3 + 1] = ((rawY < 0 ? rawY + 1 : rawY) - 0.3) * 3.4;
      this.particlePositions[i * 3 + 2] = (s2 - 0.5) * 2.2 + Math.cos(timeSec * 0.6 + i) * 0.18;
    }
    (this.particlePoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    if (isDoughView) {
      this.doughGroup.visible = true;
      this.figurinePivot.visible = false;

      // Update dynamic swirling marbled texture on the 3D rice dough
      const p1Hex = getPigmentMeta(state.dna.p1).hex;
      const p2Hex = getPigmentMeta(state.dna.p2).hex;
      const blendHex = mixPigments(state.dna.p1, state.dna.p2, 1).hex;
      const paintKey = `${p1Hex}|${p2Hex}|${Math.round(state.dna.mix / 2)}|${Math.round(state.swirlAngle * 10)}`;
      if (paintKey !== this.lastDoughPaintKey) {
        this.lastDoughPaintKey = paintKey;
        paintMarbledDoughCanvas(this.doughCanvas, p1Hex, p2Hex, blendHex, state.dna.mix, state.swirlAngle);
        this.doughTexture.needsUpdate = true;
      }

      // Organic soft-body vertex deformation under kneading fingertip!
      const posAttr = this.doughMesh.geometry.attributes.position as THREE.BufferAttribute;
      const breathe = 1 + Math.sin(timeSec * 2.4) * 0.018;
      for (let i = 0; i < posAttr.count; i += 1) {
        const bx = this.doughBasePos[i * 3];
        const by = this.doughBasePos[i * 3 + 1];
        const bz = this.doughBasePos[i * 3 + 2];
        const dist = Math.hypot(bx - state.dentX * 0.85, bz - state.dentY * 0.85);
        const dent = state.dentStrength * Math.exp(-dist * dist * 3.4);
        const bulge = state.dentStrength * 0.24 * Math.exp(-Math.pow(dist - 0.65, 2) * 3.0);
        const yOff = by > 0 ? -dent * 0.26 + bulge * 0.14 : 0;
        posAttr.setXYZ(i, bx * (breathe + bulge * 0.12), by * breathe + yOff, bz * (breathe + bulge * 0.12));
      }
      posAttr.needsUpdate = true;
      this.doughMesh.geometry.computeVertexNormals();
      this.doughMesh.rotation.y = state.swirlAngle * 0.35;

      // Animate Phase 1 whistle soundwave rings
      this.doughWhistleRings.forEach((ring, idx) => {
        const mat = ring.material as THREE.MeshBasicMaterial;
        if (state.whistlePulse > 0.02) {
          const s = 1 + (1 - state.whistlePulse) * 2.2 + idx * 0.45;
          ring.scale.setScalar(s);
          mat.opacity = state.whistlePulse * (idx === 0 ? 0.82 : 0.65);
        } else {
          mat.opacity = 0;
        }
      });
    } else {
      this.doughGroup.visible = false;
      this.figurinePivot.visible = true;
      this.syncFigurineModel(state.dna, state.glaze);
      this.syncDragPreview(state.dragPreviewAcc);

      // Smooth sculpt morph scale during Phase 2 before final step finishes
      const morphT = isMorphingSculpt
        ? Math.min(1, (state.sculptStep + state.sculptStrokeProgress * 0.85) / 2)
        : 1;
      const squashFactor = 1 + (state.dna.squash / 100) * 0.36;
      const bounceX = 1 + state.bounce * 0.14;
      const bounceY = 1 - state.bounce * 0.10;
      const morphSX = isMorphingSculpt ? 1.18 - morphT * 0.18 : 1;
      const morphSY = isMorphingSculpt ? 0.66 + morphT * 0.34 : 1;

      this.figurinePivot.scale.set(
        squashFactor * bounceX * morphSX,
        (1 / Math.sqrt(squashFactor)) * bounceY * morphSY,
        squashFactor * bounceX * morphSX,
      );
      this.figurinePivot.position.y =
        0.34 + Math.abs(Math.sin(state.bounce * Math.PI)) * 0.20 + state.flickOffset * 2.2;

      const idleSway = Math.sin(timeSec * 1.9) * 0.055;
      this.figurinePivot.rotation.y = state.yaw + idleSway;
      this.figurinePivot.rotation.x = state.pitch;
      this.figurinePivot.rotation.z = Math.sin(timeSec * 1.3) * 0.024;

      // Whistle pulse & gentle lantern sway
      if (this.activeSkewer) {
        const wp = state.whistlePulse;
        this.activeSkewer.whistleGroup.scale.setScalar(1 + wp * 0.22);
        this.activeSkewer.waveRings.forEach((ring, idx) => {
          const mat = ring.material as THREE.MeshBasicMaterial;
          if (wp > 0.02) {
            ring.scale.setScalar(1 + (1 - wp) * 2.4 + idx * 0.48);
            mat.opacity = wp * (idx === 0 ? 0.85 : 0.65);
          } else {
            mat.opacity = 0;
          }
        });
      }

      // Glowing magnetic socket ring in Style phase
      const targetSockAcc = state.dragPreviewAcc?.accId ?? state.showSocketForAcc;
      if (targetSockAcc && this.activeSockets) {
        this.socketRing.visible = true;
        const s = this.activeSockets;
        if (targetSockAcc === 'sensu') {
          this.socketRing.position.set(...s.fanPos);
          this.socketRing.rotation.set(0, 0, 0);
        } else if (targetSockAcc === 'lantern') {
          this.socketRing.position.set(s.lanternSideX, s.lanternStickY + 0.34, 0.08);
          this.socketRing.rotation.set(0, 0, 0);
        } else {
          this.socketRing.position.set(s.headPos[0], s.headPos[1] + 0.04, s.headPos[2]);
          this.socketRing.rotation.set(Math.PI * 0.45, 0, 0);
        }
        const pulse = 1 + Math.sin(timeSec * 5.2) * 0.12;
        this.socketRing.scale.setScalar(state.dragPreviewAcc?.snapped ? 1.22 : pulse);
        const rm = this.socketRing.material as THREE.MeshBasicMaterial;
        rm.color.set(state.dragPreviewAcc?.snapped ? '#22C55E' : '#F59E0B');
        rm.opacity = state.dragPreviewAcc ? 0.92 : 0.58 + Math.sin(timeSec * 4) * 0.2;
      } else {
        this.socketRing.visible = false;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearVolumetricChunkMeshes();
    this.volumetricMat.dispose();
    this.activeClayMats?.dispose();
    for (const tex of Object.values(this.bgTextures)) tex?.dispose();
    this.doughTexture.dispose();
    this.doughMat.dispose();
    disposeObjectTree(this.scene);
    this.renderer.dispose();
  }
}

/* ---------------------------------------------------------------------------
 * Shared Offscreen 3D Snapshot Pool (for /qa/anchors, Postcards & AR Booth!)
 * ------------------------------------------------------------------------- */
let sharedOffscreenCanvas: HTMLCanvasElement | null = null;
let sharedOffscreenStudio: ToHe3DStudio | null = null;

/**
 * Render ANY `FigurineDNA` into a crisp 3D snapshot canvas using the exact production
 * `ToHe3DStudio` renderer (shared single WebGL context so 70-tile QA grids never hit
 * browser WebGL context limits!). Returns null gracefully if WebGL is unavailable.
 */
export function renderToHe3DSnapshot(
  dna: FigurineDNA,
  options: {
    size?: number;
    timeOfDay?: FestivalTimeOfDay;
    glaze?: boolean;
    yaw?: number;
    transparentBg?: boolean;
    showSocketForAcc?: Exclude<AccessoryId, 'none'> | null;
  } = {},
): HTMLCanvasElement | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const size = options.size ?? 320;

  try {
    if (!sharedOffscreenCanvas || !sharedOffscreenStudio) {
      sharedOffscreenCanvas = document.createElement('canvas');
      sharedOffscreenStudio = new ToHe3DStudio(sharedOffscreenCanvas);
    }
    sharedOffscreenStudio.resize(size, size, 1);

    // Optional transparent backdrop (used for AR Photo Booth & Postcard compositing!)
    const sceneRef = (sharedOffscreenStudio as unknown as {
      scene: THREE.Scene;
      tableGroup: THREE.Group;
      particlePoints: THREE.Points;
      camera: THREE.PerspectiveCamera;
    });
    const prevTableVis = sceneRef.tableGroup.visible;
    const prevPartVis = sceneRef.particlePoints.visible;
    if (options.transparentBg) {
      sceneRef.tableGroup.visible = false;
      sceneRef.particlePoints.visible = false;
    }

    // Snap camera immediately without lerp lag
    sceneRef.camera.position.set(0, 1.15, 5.75);
    sceneRef.camera.lookAt(0, 0.05, 0);

    sharedOffscreenStudio.render(
      {
        phase: 'style',
        dna,
        timeOfDay: options.timeOfDay ?? 'morning',
        glaze: Boolean(options.glaze),
        swirlAngle: 0,
        dentX: 0,
        dentY: 0,
        dentStrength: 0,
        sculptStep: 2,
        sculptStrokeProgress: 1,
        yaw: options.yaw ?? 0.14,
        pitch: 0,
        bounce: 0,
        whistlePulse: 0,
        flickOffset: 0,
        showSocketForAcc: options.showSocketForAcc ?? null,
        dragPreviewAcc: null,
      },
      0,
    );

    if (options.transparentBg) {
      // Re-render once with null background for crisp RGBA alpha cutout
      const prevBg = sceneRef.scene.background;
      sceneRef.scene.background = null;
      (sharedOffscreenStudio as unknown as { renderer: THREE.WebGLRenderer }).renderer.setClearColor(0x000000, 0);
      (sharedOffscreenStudio as unknown as { renderer: THREE.WebGLRenderer }).renderer.render(sceneRef.scene, sceneRef.camera);
      sceneRef.scene.background = prevBg;
      sceneRef.tableGroup.visible = prevTableVis;
      sceneRef.particlePoints.visible = prevPartVis;
    }

    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const octx = out.getContext('2d');
    if (!octx) return null;
    octx.drawImage(sharedOffscreenCanvas, 0, 0, size, size);
    return out;
  } catch {
    return null;
  }
}
