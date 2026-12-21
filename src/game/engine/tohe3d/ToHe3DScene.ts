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
  applyLaplacianSmooth,
  applySculptBrush,
  createClayBufferGeometry,
  createDeformableClayMeshData,
  evaluate3DClayShapeMatch,
  extractSculptProportions,
  projectSocketsOntoSculptedMesh,
  resetClayMeshData,
  sampleMascotTargetShell,
  stepRelaxClayTowardTarget,
  type DeformableClayMeshData,
  type SculptProportions,
  type SculptShapeMatchResult,
  type SculptToolId,
  type TargetSilhouetteShell,
} from './sculptClayEngine';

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
  /** Whether a mascot silhouette has been picked in Phase 2 */
  mascotPicked?: boolean;
  /** Whether Phase 2 3D sculpting is completed */
  sculptCompleted?: boolean;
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
  private activeMascotGroup: THREE.Group | null = null;
  private activeAccessoryGroup: THREE.Group | null = null;
  private activeGroovesGroup: THREE.Group | null = null;
  private activeSockets: MascotSockets | null = null;
  private activePreviewGroup: THREE.Group | null = null;
  private activePreviewKey = '';
  private lastModelKey = '';
  private lastDoughPaintKey = '';
  private lastAtmo: FestivalTimeOfDay | null = null;
  private bgTextures: Partial<Record<FestivalTimeOfDay, THREE.CanvasTexture>> = {};
  private disposed = false;

  // Phase 2 direct 3D vertex clay sculpting & translucent target ghost silhouette
  private sculptClayData: DeformableClayMeshData;
  private sculptClayGeo: THREE.BufferGeometry;
  private sculptClayMat: THREE.MeshPhysicalMaterial;
  private sculptClayMesh: THREE.Mesh;
  private ghostSilhouetteGroup: THREE.Group | null = null;
  private ghostMat: THREE.MeshPhysicalMaterial;
  private sculptTargetShell: TargetSilhouetteShell | null = null;
  private sculptTargetBaseKey = '';
  private bakedProportions: SculptProportions = { scaleX: 1, scaleY: 1, scaleZ: 1, squash: 0 };
  private sculptSettleT = 1;
  private lastSculptCompleted = false;
  private tapAssistActive = false;
  private raycaster = new THREE.Raycaster();
  private sculptDragActive = false;
  private sculptDragPlane = new THREE.Plane();
  private sculptLastWorldHit = new THREE.Vector3();
  private sculptLastLocalNormal = new THREE.Vector3(0, 0, 1);
  private sculptStrokeCount = 0;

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

    // Phase 2 direct-deformable subdivided 3D rice-dough clay mesh mounted on the bamboo skewer
    this.sculptClayData = createDeformableClayMeshData();
    this.sculptClayGeo = createClayBufferGeometry(this.sculptClayData);
    this.sculptClayMat = new THREE.MeshPhysicalMaterial({
      color: '#E68A3E',
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.38,
      sheen: 0.45,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#FFF7E8'),
      bumpMap: getClayBumpTexture(),
      bumpScale: 0.018,
      transparent: true,
      opacity: 1,
    });
    this.sculptClayMesh = new THREE.Mesh(this.sculptClayGeo, this.sculptClayMat);
    this.sculptClayMesh.name = 'sculpt-deformable-clay';
    this.sculptClayMesh.castShadow = true;
    this.sculptClayMesh.receiveShadow = true;
    this.sculptClayMesh.visible = false;
    this.figurinePivot.add(this.sculptClayMesh);

    // Translucent 3D ghost silhouette material derived from target mascot geometry
    this.ghostMat = new THREE.MeshPhysicalMaterial({
      color: '#E59A38',
      emissive: '#D97706',
      emissiveIntensity: 0.28,
      roughness: 0.38,
      metalness: 0.0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.FrontSide,
    });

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
    const propKey = `${Math.round(this.bakedProportions.scaleX * 100)},${Math.round(this.bakedProportions.scaleY * 100)},${Math.round(this.bakedProportions.scaleZ * 100)}`;
    const key = `${dna.baseId}|${dna.p1}|${dna.p2}|${Math.round(dna.mix / 5)}|${dna.faceId}|${dna.accId}|${glaze ? 1 : 0}|${groovesKey}|${propKey}`;
    if (key === this.lastModelKey) return;
    this.lastModelKey = key;

    // Clear previous figurine meshes cleanly (keep socketRing, activePreviewGroup, sculptClayMesh, ghostSilhouetteGroup)
    const keepSet = new Set<THREE.Object3D>([this.socketRing, this.sculptClayMesh]);
    if (this.activePreviewGroup) keepSet.add(this.activePreviewGroup);
    if (this.ghostSilhouetteGroup) keepSet.add(this.ghostSilhouetteGroup);
    const toRemove = this.figurinePivot.children.filter((c) => !keepSet.has(c));
    for (const c of toRemove) {
      this.figurinePivot.remove(c);
      disposeObjectTree(c);
    }
    this.activeClayMats?.dispose();

    const mats = createClayMaterials(dna, glaze);
    this.activeClayMats = mats;

    // Keep the Phase 2 clay mound dyed to match the player's blended rice dough color & glaze
    const blendColor = mixPigments(dna.p1, dna.p2, dna.mix / 100).hex;
    this.sculptClayMat.color.set(blendColor);
    this.sculptClayMat.roughness = glaze ? 0.18 : 0.44;
    this.sculptClayMat.clearcoat = glaze ? 0.82 : 0.18;

    const skewer = buildBambooSkewerAndWhistle(mats);
    this.activeSkewer = skewer;
    this.figurinePivot.add(skewer.group);

    const mascot = buildMascot3D(dna.baseId, dna.faceId, mats);
    mascot.group.scale.set(
      this.bakedProportions.scaleX,
      this.bakedProportions.scaleY,
      this.bakedProportions.scaleZ,
    );
    this.activeMascotGroup = mascot.group;
    this.figurinePivot.add(mascot.group);

    // Recompute/project MascotSockets onto the sculpted mascot surface so hats, fans, lanterns & grooves sit flush
    const projectedSockets = projectSocketsOntoSculptedMesh(
      mascot.sockets,
      mascot.group,
      this.bakedProportions,
    );
    this.activeSockets = projectedSockets;

    const acc = buildAccessory3D(dna.accId, projectedSockets, mats);
    this.activeAccessoryGroup = acc;
    if (acc) this.figurinePivot.add(acc);

    const carved = buildCarvedGrooves3D(dna.grooves, projectedSockets, mats);
    this.activeGroovesGroup = carved;
    this.figurinePivot.add(carved);
  }

  /**
   * Build/refresh the translucent 3D ghost silhouette & target surface shell for Phase 2 sculpting.
   */
  private syncSculptTarget(dna: FigurineDNA, glaze: boolean): void {
    const targetKey = dna.baseId;
    if (targetKey === this.sculptTargetBaseKey && this.ghostSilhouetteGroup && this.sculptTargetShell) {
      return;
    }
    this.sculptTargetBaseKey = targetKey;

    if (this.ghostSilhouetteGroup) {
      this.figurinePivot.remove(this.ghostSilhouetteGroup);
      // Dispose cloned geometries only (shared ghostMat is kept)
      this.ghostSilhouetteGroup.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh && m.geometry) m.geometry.dispose();
      });
      this.ghostSilhouetteGroup = null;
    }

    // Build target mascot in local space to extract both ghost silhouette & target surface points
    const tempMats = this.activeClayMats ?? createClayMaterials(dna, glaze);
    const built = buildMascot3D(dna.baseId, dna.faceId, tempMats);
    const ghostGroup = new THREE.Group();
    ghostGroup.name = 'sculpt-ghost-silhouette';

    built.group.updateMatrixWorld(true);
    this.sculptTargetShell = sampleMascotTargetShell(built.group, this.sculptClayData, 180);

    built.group.traverse((child) => {
      const m = child as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const cloneGeo = m.geometry.clone();
      const ghostMesh = new THREE.Mesh(cloneGeo, this.ghostMat);
      ghostMesh.matrixAutoUpdate = false;
      ghostMesh.matrix.copy(m.matrixWorld);
      ghostMesh.castShadow = false;
      ghostMesh.receiveShadow = false;
      ghostMesh.renderOrder = 2;
      ghostGroup.add(ghostMesh);
    });

    // Dispose temporary built mascot geometries
    built.group.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.geometry) m.geometry.dispose();
    });
    if (!this.activeClayMats) tempMats.dispose();

    this.ghostSilhouetteGroup = ghostGroup;
    this.figurinePivot.add(ghostGroup);

    // Reset deformable clay mound cleanly whenever the target mascot silhouette changes
    resetClayMeshData(this.sculptClayData);
    (this.sculptClayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.sculptClayGeo.computeVertexNormals();
    this.sculptStrokeCount = 0;
    this.tapAssistActive = false;
    this.bakedProportions = { scaleX: 1, scaleY: 1, scaleZ: 1, squash: 0 };
    this.lastModelKey = '';
  }

  /** Reset the Phase 2 deformable clay mound & baked proportions (e.g. on new order or mascot change). */
  resetSculptSession(): void {
    resetClayMeshData(this.sculptClayData);
    (this.sculptClayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.sculptClayGeo.computeVertexNormals();
    this.sculptTargetBaseKey = '';
    this.sculptStrokeCount = 0;
    this.tapAssistActive = false;
    this.sculptDragActive = false;
    this.sculptSettleT = 1;
    this.lastSculptCompleted = false;
    this.bakedProportions = { scaleX: 1, scaleY: 1, scaleZ: 1, squash: 0 };
    this.lastModelKey = '';
  }

  /** Start a 3D raycast sculpt brush stroke at normalized canvas coords `nx, ny` in [0..1]. */
  beginSculptStroke(
    nx: number,
    ny: number,
    tool: Exclude<SculptToolId, 'orbit'>,
  ): { hit: boolean; match?: SculptShapeMatchResult } {
    if (this.disposed || !this.sculptClayMesh.visible) return { hit: false };
    this.figurinePivot.updateMatrixWorld(true);
    const ndc = new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.sculptClayMesh, false);
    if (hits.length === 0) {
      this.sculptDragActive = false;
      return { hit: false };
    }

    const hit = hits[0];
    this.sculptDragActive = true;
    this.sculptLastWorldHit.copy(hit.point);

    // Camera-facing drag plane passing through the 3D surface hit point
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    this.sculptDragPlane.setFromNormalAndCoplanarPoint(camDir, hit.point);

    // Local hit position & surface normal
    const invPivot = new THREE.Matrix4().copy(this.figurinePivot.matrixWorld).invert();
    const localHit = hit.point.clone().applyMatrix4(invPivot);
    if (hit.face) {
      this.sculptLastLocalNormal.copy(hit.face.normal).normalize();
    } else {
      this.sculptLastLocalNormal.copy(localHit).normalize();
    }

    // Immediate tactile feedback on pointerdown for pinch/smooth
    if (tool === 'pinch' || tool === 'smooth') {
      applySculptBrush(this.sculptClayData, {
        tool,
        center: [localHit.x, localHit.y, localHit.z],
        delta: [0, 0, 0],
        normal: [this.sculptLastLocalNormal.x, this.sculptLastLocalNormal.y, this.sculptLastLocalNormal.z],
        radius: tool === 'pinch' ? 0.42 : 0.48,
        strength: 0.85,
      });
      (this.sculptClayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.sculptClayGeo.computeVertexNormals();
    }

    const match = this.sculptTargetShell
      ? evaluate3DClayShapeMatch(this.sculptClayData, this.sculptTargetShell)
      : undefined;
    return { hit: true, match };
  }

  /** Continue an active 3D sculpt brush stroke; returns updated 3D shape match score. */
  moveSculptStroke(
    nx: number,
    ny: number,
    tool: Exclude<SculptToolId, 'orbit'>,
  ): SculptShapeMatchResult | null {
    if (this.disposed || !this.sculptDragActive || !this.sculptClayMesh.visible) return null;
    this.figurinePivot.updateMatrixWorld(true);
    const ndc = new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.camera);

    const invPivot = new THREE.Matrix4().copy(this.figurinePivot.matrixWorld).invert();
    const worldPoint = new THREE.Vector3();

    if (tool === 'pull') {
      // Intersect camera-aligned drag plane so pulling ears/tails outward beyond the mound works seamlessly
      if (!this.raycaster.ray.intersectPlane(this.sculptDragPlane, worldPoint)) {
        return null;
      }
    } else {
      const hits = this.raycaster.intersectObject(this.sculptClayMesh, false);
      if (hits.length > 0) {
        worldPoint.copy(hits[0].point);
        if (hits[0].face) this.sculptLastLocalNormal.copy(hits[0].face.normal).normalize();
      } else if (!this.raycaster.ray.intersectPlane(this.sculptDragPlane, worldPoint)) {
        return null;
      }
    }

    const prevLocal = this.sculptLastWorldHit.clone().applyMatrix4(invPivot);
    const currLocal = worldPoint.clone().applyMatrix4(invPivot);
    const deltaLocal = currLocal.clone().sub(prevLocal);
    this.sculptLastWorldHit.copy(worldPoint);

    const affected = applySculptBrush(this.sculptClayData, {
      tool,
      center: [prevLocal.x, prevLocal.y, prevLocal.z],
      delta: [deltaLocal.x * 1.15, deltaLocal.y * 1.15, deltaLocal.z * 1.15],
      normal: [this.sculptLastLocalNormal.x, this.sculptLastLocalNormal.y, this.sculptLastLocalNormal.z],
      radius: tool === 'pull' ? 0.46 : tool === 'pinch' ? 0.42 : 0.50,
      strength: 1.0,
    });

    if (affected > 0) {
      this.sculptStrokeCount += 1;
      // Periodic global smoothing keeps clay organic and eliminates high-frequency artifacts
      if (this.sculptStrokeCount % 14 === 0) {
        applyLaplacianSmooth(this.sculptClayData, 0.06);
      }
      (this.sculptClayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.sculptClayGeo.computeVertexNormals();
    }

    return this.sculptTargetShell
      ? evaluate3DClayShapeMatch(this.sculptClayData, this.sculptTargetShell)
      : null;
  }

  /** Finish a 3D sculpt brush stroke with light smoothing polish and return match + proportions. */
  endSculptStroke(): { match: SculptShapeMatchResult; proportions: SculptProportions } | null {
    if (!this.sculptDragActive) return null;
    this.sculptDragActive = false;
    applyLaplacianSmooth(this.sculptClayData, 0.08);
    (this.sculptClayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.sculptClayGeo.computeVertexNormals();

    if (!this.sculptTargetShell) return null;
    const match = evaluate3DClayShapeMatch(this.sculptClayData, this.sculptTargetShell);
    const proportions = extractSculptProportions(this.sculptClayData, this.sculptTargetShell);
    if (match.complete) {
      this.bakedProportions = proportions;
      this.lastModelKey = '';
    }
    return { match, proportions };
  }

  /** Trigger animated vertex-relaxation tap-assist that pulls the clay smoothly toward the target mascot. */
  triggerTapAssistRelax(): void {
    if (!this.sculptTargetShell) return;
    this.tapAssistActive = true;
  }

  /** Advance tap-assist vertex relaxation by `dt` seconds; returns convergence state. */
  stepTapAssistRelax(dt: number): {
    active: boolean;
    finishedNow: boolean;
    match: SculptShapeMatchResult | null;
    proportions: SculptProportions;
  } {
    if (!this.tapAssistActive || !this.sculptTargetShell) {
      return {
        active: false,
        finishedNow: false,
        match: null,
        proportions: this.bakedProportions,
      };
    }

    const maxDelta = stepRelaxClayTowardTarget(this.sculptClayData, this.sculptTargetShell, dt, 6.8);
    (this.sculptClayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.sculptClayGeo.computeVertexNormals();

    const match = evaluate3DClayShapeMatch(this.sculptClayData, this.sculptTargetShell);
    const converged = match.complete || maxDelta < 0.035;
    if (converged) {
      this.tapAssistActive = false;
      const proportions = extractSculptProportions(this.sculptClayData, this.sculptTargetShell);
      this.bakedProportions = proportions;
      this.lastModelKey = '';
      return { active: false, finishedNow: true, match, proportions };
    }

    return {
      active: true,
      finishedNow: false,
      match,
      proportions: this.bakedProportions,
    };
  }

  /** Return current baked proportions (including compact quantized `FigurineDNA.squash`). */
  getSculptProportions(): SculptProportions {
    return this.bakedProportions;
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

    const isDoughView = state.phase === 'dye';
    const mascotPicked = state.mascotPicked ?? true;
    const sculptCompleted = state.sculptCompleted ?? state.sculptStep >= 2;
    const isActiveSculpt = state.phase === 'sculpt' && !sculptCompleted;

    // Smooth settle transition when Phase 2 sculpting finishes into the multi-tone folk clay mascot
    if (state.phase === 'sculpt') {
      if (sculptCompleted && !this.lastSculptCompleted) {
        this.sculptSettleT = 0;
      } else if (!sculptCompleted) {
        this.sculptSettleT = 0;
      }
      this.lastSculptCompleted = sculptCompleted;
    } else {
      this.sculptSettleT = 1;
      this.lastSculptCompleted = true;
    }
    if (sculptCompleted && this.sculptSettleT < 1) {
      this.sculptSettleT = Math.min(1, this.sculptSettleT + 0.045);
    }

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

      if (state.phase === 'sculpt' && mascotPicked) {
        this.syncSculptTarget(state.dna, state.glaze);
      }

      // Phase 2 active sculpting: show deformable 3D clay mound on bamboo skewer + translucent ghost silhouette
      // Phase 2 settle -> Phase 3/4: smoothly transition into the multi-tone sculpted folk clay mascot
      const settling = state.phase === 'sculpt' && sculptCompleted && this.sculptSettleT < 0.99;
      if (isActiveSculpt) {
        this.sculptClayMesh.visible = true;
        this.sculptClayMat.opacity = 1;
        this.sculptClayMat.depthWrite = true;
        if (this.ghostSilhouetteGroup) {
          this.ghostSilhouetteGroup.visible = mascotPicked;
          // Gentle luminous breathing on the 3D ghost silhouette so players see target contours clearly
          this.ghostMat.opacity = 0.27 + Math.sin(timeSec * 2.6) * 0.05;
        }
        if (this.activeMascotGroup) this.activeMascotGroup.visible = false;
        if (this.activeAccessoryGroup) this.activeAccessoryGroup.visible = false;
        if (this.activeGroovesGroup) this.activeGroovesGroup.visible = false;
      } else if (settling) {
        const ease = 1 - Math.pow(1 - this.sculptSettleT, 3);
        this.sculptClayMesh.visible = ease < 0.85;
        this.sculptClayMat.opacity = Math.max(0, 1 - ease * 1.2);
        this.sculptClayMat.depthWrite = false;
        if (this.ghostSilhouetteGroup) {
          this.ghostSilhouetteGroup.visible = ease < 0.6;
          this.ghostMat.opacity = Math.max(0, 0.24 * (1 - ease * 1.7));
        }
        if (this.activeMascotGroup) {
          this.activeMascotGroup.visible = true;
          const popScale = 0.88 + ease * 0.12;
          this.activeMascotGroup.scale.set(
            this.bakedProportions.scaleX * popScale,
            this.bakedProportions.scaleY * popScale,
            this.bakedProportions.scaleZ * popScale,
          );
        }
        if (this.activeAccessoryGroup) this.activeAccessoryGroup.visible = true;
        if (this.activeGroovesGroup) this.activeGroovesGroup.visible = true;
      } else {
        this.sculptClayMesh.visible = false;
        if (this.ghostSilhouetteGroup) this.ghostSilhouetteGroup.visible = false;
        if (this.activeMascotGroup) {
          this.activeMascotGroup.visible = true;
          this.activeMascotGroup.scale.set(
            this.bakedProportions.scaleX,
            this.bakedProportions.scaleY,
            this.bakedProportions.scaleZ,
          );
        }
        if (this.activeAccessoryGroup) this.activeAccessoryGroup.visible = true;
        if (this.activeGroovesGroup) this.activeGroovesGroup.visible = true;
      }

      const squashFactor = 1 + (state.dna.squash / 100) * 0.36;
      const bounceX = 1 + state.bounce * 0.14;
      const bounceY = 1 - state.bounce * 0.10;

      if (isActiveSculpt) {
        // Keep 1:1 scale during direct 3D vertex sculpting so raycast brush coordinates match 100%
        this.figurinePivot.scale.set(bounceX, bounceY, bounceX);
      } else {
        this.figurinePivot.scale.set(
          squashFactor * bounceX,
          (1 / Math.sqrt(squashFactor)) * bounceY,
          squashFactor * bounceX,
        );
      }
      this.figurinePivot.position.y =
        0.34 + Math.abs(Math.sin(state.bounce * Math.PI)) * 0.20 + state.flickOffset * 2.2;

      const idleSway = isActiveSculpt ? 0 : Math.sin(timeSec * 1.9) * 0.055;
      this.figurinePivot.rotation.y = state.yaw + idleSway;
      this.figurinePivot.rotation.x = state.pitch;
      this.figurinePivot.rotation.z = isActiveSculpt ? 0 : Math.sin(timeSec * 1.3) * 0.024;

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
    this.activeClayMats?.dispose();
    for (const tex of Object.values(this.bgTextures)) tex?.dispose();
    this.doughTexture.dispose();
    this.doughMat.dispose();
    this.sculptClayGeo.dispose();
    this.sculptClayMat.dispose();
    this.ghostMat.dispose();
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
