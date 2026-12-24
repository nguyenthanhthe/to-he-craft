import type { CarpMark } from '../../../atelier/engine/carpForm';
import { previewTail } from './carpRelief';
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
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
// @ts-expect-error n8ao 2.1.2 ships ESM JavaScript without bundled TypeScript declarations.
import { N8AOPostPass } from 'n8ao';
import { awakeningAccent, awakeningPose } from '../awakening';
import { CarpAwakeningController, CarpTailShadow } from './carpAwakening';
import { GlazeLight } from './glazeLight';
import { createDefaultDna, type AccessoryId, type FigurineDNA, type GrooveStroke } from '@/atelier/engine/figurineDna';
import type { CraftPhase, FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import {
  CLAY_PART_CHANNELS,
  createClayMaterials,
  createDoughClayMaterial,
  getBambooTexture,
  getClayBumpTexture,
  getContactShadowTexture,
  getStudioEnvironmentTexture,
  getWoodTableTexture,
  getWovenTrayTexture,
  isClayPartChannel,
  syncClayMaterials,
  syncDoughClayMaterial,
  type ClayMaterialSet,
  type ClayPartChannel,
  type ClayPartColors,
} from './clayMaterials';
import { isClayShaderMaterial, updateClayMaterialAtmosphere } from './clayShader';
import { initDoughThickness, updateDoughThickness } from './clayThickness';
import {
  buildAccessory3D,
  buildBambooSkewerAndWhistle,
  buildCarvedGrooves3D,
  computeClayBodyScale,
  computeScaledAccessoryOffset,
  computeScaledAnchorPosition,
  computeScaledSocketRingPosition,
  getCarveableClayMeshes,
  type MascotSockets,
  type Scale3D,
  type SkewerAssembly,
} from './accessories3d';
import { buildMascot3D, type RigidEyeNode } from './mascots3d';
import { buildWorldMascot3D } from './worldMascots3d';
import { buildWorldAccessory3D } from './worldAccessories3d';
import {
  isWorldAccessoryId,
  isWorldBaseId,
  type StudioAccessoryId,
  type StudioBaseId,
} from '@/studio/worldCatalog';
import type { StudioFinishId } from '@/studio/studioEconomy';
import {
  applyPlasticDoughStamp,
  DEFAULT_STAMP_RADIUS,
  DOUGH_ELASTIC_EPSILON,
  shouldRebuildDoughGeometry,
} from './doughPlasticity';
import {
  clampStudioDpr,
  detectWebGLQualityTier,
  resolveWebGLQualityProfile,
  type WebGLQualityProfile,
  type WebGLQualityTier,
} from './webglQuality';
import {
  computeCombOrientationBasis,
  shouldPerformSurfaceRaycast,
} from './surfaceCursorMath';
import {
  applyClayBrushToMeshes,
  computeMeshHalfThicknessMap,
  computePhase2SculptEmergence,
  encodeClaySculptOp,
  replayClaySculptOps,
  type ClayBrushTool,
  type ClaySculptOp,
} from './clayBrushEngine';

export { applyPlasticDoughStamp } from './doughPlasticity';
export {
  clampStudioDpr,
  detectWebGLQualityTier,
  resolveWebGLQualityProfile,
  type WebGLQualityProfile,
  type WebGLQualityTier,
};

export interface ToHe3DStudioOptions {
  /** Enable alpha compositing on the WebGL drawing buffer (default false for live opaque canvas). */
  alpha?: boolean;
  /** Preserve drawing buffer across frames (default false to avoid mobile framebuffer copies). */
  preserveDrawingBuffer?: boolean;
  /** Explicit quality tier override; defaults to runtime detection from viewport and pointer type. */
  qualityTier?: WebGLQualityTier;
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
  /** Active bamboo comb tool state in Style mode */
  combActive: boolean;
  carpEditing?: boolean;
  /** Direct 3D tap-to-paint mode in Style phase */
  paintActive?: boolean;
  /** Hex color of the active paint pigment swatch for the 3D surface reticle */
  paintSwatchHex?: string;
  /** When true, primary part paint flattens marbling into a solid coat instead of preserving kneaded veins */
  solidPrimary?: boolean;
  /** Direct 3D clay brush sculpting mode in Style phase */
  brushActive?: boolean;
  brushTool?: ClayBrushTool;
  brushRadius?: number;
  brushStrength?: number;
  brushSymmetry?: boolean;
  /** Persisted quantized 3D clay brush sculpt ops replayed on geometry rebuild */
  sculptOps?: readonly ClaySculptOp[];
  /** Normalized canvas pointer hover coordinates (0..1) */
  pointerNx: number;
  pointerNy: number;
  pointerOver: boolean;
  pointerDown: boolean;
  /** Normalized 2D screen drag tangent vector */
  strokeDirX: number;
  strokeDirY: number;
  /** True while player is actively orbiting the turntable */
  isOrbiting?: boolean;
  /** True when prefers-reduced-motion is enabled (snaps tool/reticle poses) */
  reducedMotion?: boolean;
  /** Camera zoom factor (0.78..1.35, default 1.0) for pinch/wheel zoom */
  zoom?: number;
  /** Optional multi-dough clay channel overrides painted directly in Studio */
  partColors?: ClayPartColors;
  /** Optional expanded Studio figurine base override (10 Vietnamese + 8 international) */
  studioBaseId?: StudioBaseId;
  /** Optional expanded Studio accessory/headwear override (16 cultural styles) */
  studioAccId?: StudioAccessoryId;
  /** Optional unlockable Studio Finish (`lotus_glaze`, `festival_gold`) wired into clayShader.ts */
  activeFinish?: StudioFinishId | null;
}

/**
 * Returns the start index of newly appended comb grooves when `nextGrooves` is a
 * strict prefix-extension of `prevGrooves` under a compatible `squash` value, or
 * `-1` when a full mascot geometry rebuild is required (e.g., undo, clear, or squash change).
 */
export function canIncrementallyCarveGrooves(
  prevGrooves: readonly GrooveStroke[],
  nextGrooves: readonly GrooveStroke[],
  prevSquash: number,
  nextSquash: number,
): number {
  if (nextGrooves.length <= prevGrooves.length) return -1;
  if (prevGrooves.length > 0 && prevSquash !== nextSquash) return -1;
  for (let i = 0; i < prevGrooves.length; i += 1) {
    const a = prevGrooves[i];
    const b = nextGrooves[i];
    if (a.length !== b.length) return -1;
    for (let j = 0; j < a.length; j += 1) {
      if (a[j] !== b[j]) return -1;
    }
  }
  return prevGrooves.length;
}

export function collectClayMaterialSet(mats: ClayMaterialSet | null): Set<THREE.Material> {
  const shared = new Set<THREE.Material>();
  if (!mats) return shared;
  shared.add(mats.primary);
  shared.add(mats.accent);
  shared.add(mats.cream);
  shared.add(mats.blush);
  shared.add(mats.crimson);
  shared.add(mats.jade);
  shared.add(mats.navy);
  shared.add(mats.charcoal);
  shared.add(mats.gold);
  shared.add(mats.eye);
  shared.add(mats.bamboo);
  shared.add(mats.straw);
  shared.add(mats.wood);
  shared.add(mats.fur);
  shared.add(mats.paper);
  return shared;
}

export function disposeObjectTree(
  root: THREE.Object3D,
  sharedMaterials?: ReadonlySet<THREE.Material>,
): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) {
          if (!sharedMaterials || !sharedMaterials.has(m)) m.dispose();
        }
      } else if (!sharedMaterials || !sharedMaterials.has(mesh.material)) {
        mesh.material.dispose();
      }
    }
  });
}

export function serializePartColorsKey(
  partColors?: ClayPartColors,
  solidPrimary = false,
): string {
  const channels = partColors
    ? CLAY_PART_CHANNELS.map((ch) => partColors[ch] ?? '').join(',')
    : '';
  return `${channels}|${solidPrimary ? '1' : '0'}`;
}

interface DisposableLike {
  dispose?: () => void;
}

interface N8AOPassHandle {
  configuration: {
    aoRadius: number;
    distanceFalloff: number;
    intensity: number;
    color: THREE.Color;
    gammaCorrection: boolean;
    halfRes: boolean;
    biasOffset: number;
    biasMultiplier: number;
    accumulate: boolean;
  };
  setQualityMode: (mode: string) => void;
  effectShaderQuad?: DisposableLike | null;
  poissonBlurQuad?: DisposableLike | null;
  standardDenoiseMaterial?: DisposableLike | null;
  neuralDenoiseMaterial?: DisposableLike | null;
  effectCompositerQuad?: DisposableLike | null;
  standardCompositerMaterial?: DisposableLike | null;
  neuralCompositerMaterial?: DisposableLike | null;
  copyQuad?: DisposableLike | null;
  accumulationQuad?: DisposableLike | null;
  depthDownsampleQuad?: DisposableLike | null;
  depthDownsampleTarget?: DisposableLike | null;
  depthCopyPass?: DisposableLike | null;
  transparencyRenderTargetDWFalse?: DisposableLike | null;
  transparencyRenderTargetDWTrue?: DisposableLike | null;
  writeTargetInternal?: DisposableLike | null;
  readTargetInternal?: DisposableLike | null;
  outputTargetInternal?: DisposableLike | null;
  accumulationRenderTarget?: DisposableLike | null;
  depthMipAtlas?: DisposableLike | null;
  bluenoise?: DisposableLike | null;
}

function disposeN8AOPassResources(pass: N8AOPassHandle | null): void {
  if (!pass) return;
  pass.effectShaderQuad?.dispose?.();
  pass.poissonBlurQuad?.dispose?.();
  pass.standardDenoiseMaterial?.dispose?.();
  pass.neuralDenoiseMaterial?.dispose?.();
  pass.effectCompositerQuad?.dispose?.();
  pass.standardCompositerMaterial?.dispose?.();
  pass.neuralCompositerMaterial?.dispose?.();
  pass.copyQuad?.dispose?.();
  pass.accumulationQuad?.dispose?.();
  pass.depthDownsampleQuad?.dispose?.();
  pass.depthDownsampleTarget?.dispose?.();
  pass.depthCopyPass?.dispose?.();
  pass.transparencyRenderTargetDWFalse?.dispose?.();
  pass.transparencyRenderTargetDWTrue?.dispose?.();
  pass.writeTargetInternal?.dispose?.();
  pass.readTargetInternal?.dispose?.();
  pass.outputTargetInternal?.dispose?.();
  pass.accumulationRenderTarget?.dispose?.();
  pass.depthMipAtlas?.dispose?.();
  pass.bluenoise?.dispose?.();
}

export class ToHe3DStudio {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private n8aoPass: N8AOPassHandle | null = null;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private studioEnvRT: THREE.WebGLRenderTarget | null = null;
  private postProcessingFailed = false;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private tableGroup: THREE.Group;
  private stageRoot: THREE.Group;
  private doughGroup: THREE.Group;
  private doughMesh: THREE.Mesh;
  private readonly contact = new THREE.Vector2();
  private hasContact = false;
  private doughBasePos: Float32Array;
  private doughPlasticPos: Float32Array;
  private doughBaseThickness: Float32Array;
  private doughPlasticDirty = false;
  private doughWasElasticActive = false;
  private raycaster = new THREE.Raycaster();
  private rayNdc = new THREE.Vector2();
  private doughPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private doughPlaneUp = new THREE.Vector3(0, 1, 0);
  private rayHitWorld = new THREE.Vector3();
  private rayHitLocal = new THREE.Vector3();
  private doughMat: THREE.ShaderMaterial;
  private doughWhistleRings: THREE.Mesh[];
  private bambooCombGroup: THREE.Group;
  private figurinePivot: THREE.Group;
  private figurineContactShadow: THREE.Mesh;
  private clayBodyGroup: THREE.Group;
  private rigidPropsGroup: THREE.Group;
  private sculptBlankMesh: THREE.Mesh;
  private sculptBlankBasePos: Float32Array;
  private socketRing: THREE.Mesh;
  private surfaceReticle: THREE.Group;
  private reticleOuterMat: THREE.MeshBasicMaterial;
  private reticleInnerMat: THREE.MeshBasicMaterial;
  private particlePoints: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly glazeLight = new GlazeLight();
  private readonly carpAwakening = new CarpAwakeningController();
  private readonly carpTailShadow = new CarpTailShadow();
  private readonly baseKeyLightPos = new THREE.Vector3(-3.2, 5.2, 4.2);
  private baseKeyLightIntensity = 2.85;
  private particlePositions: Float32Array;
  private particleSeeds: Float32Array;
  private lanternPropsGroup: THREE.Group;
  private pooledLanternLight: THREE.PointLight | null = null;

  private activeClayMats: ClayMaterialSet | null = null;
  private activeSkewer: SkewerAssembly | null = null;
  private activeSockets: MascotSockets | null = null;
  private activeMascotGroup: THREE.Group | null = null;
  private activeHalfThicknessMap: Map<THREE.Mesh, number> | null = null;
  private liveAppliedOpsKey = '';
  private activeAccessoryGroup: THREE.Group | null = null;
  private activeAccessoryId: StudioAccessoryId = 'none';
  private activeRigidEyes: RigidEyeNode[] = [];
  private activePreviewGroup: THREE.Group | null = null;
  private activePreviewKey = '';
  private lastModelKey = '';
  private lastGeometryKey = '';
  private lastMascotCoreKey = '';
  private lastAppliedGrooves: GrooveStroke[] = [];
  private lastGrooveSquash = 0;
  private lastAccessoryKey = '';
  private lastMaterialKey = '';
  private lastAtmo: FestivalTimeOfDay | null = null;
  private bgTextures: Partial<Record<FestivalTimeOfDay, THREE.CanvasTexture>> = {};
  private readonly qualityProfile: WebGLQualityProfile;
  private lastSurfaceHit = false;
  private disposed = false;

  // Reusable scratch math objects for 3D surface cursor & comb (zero per-frame allocations)
  private readonly rayHits: THREE.Intersection[] = [];
  private readonly scratchNdc = new THREE.Vector2();
  private readonly scratchPos = new THREE.Vector3();
  private readonly scratchNormal = new THREE.Vector3();
  private readonly scratchNormalMatrix = new THREE.Matrix3();
  private readonly scratchBasisX = new THREE.Vector3();
  private readonly scratchBasisY = new THREE.Vector3();
  private readonly scratchBasisZ = new THREE.Vector3();
  private readonly scratchCamRight = new THREE.Vector3();
  private readonly scratchCamUp = new THREE.Vector3();
  private readonly scratchMat4 = new THREE.Matrix4();
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly scratchRakeQuat = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    0.24,
  );
  private readonly unitZ = new THREE.Vector3(0, 0, 1);
  private readonly combRestPos = new THREE.Vector3(0.96, -1.56, -0.53);
  private readonly combRestQuat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(Math.PI * 0.48, 0.18, -0.58),
  );

  constructor(canvas: HTMLCanvasElement, options: ToHe3DStudioOptions = {}) {
    const tier = options.qualityTier ?? detectWebGLQualityTier();
    this.qualityProfile = resolveWebGLQualityProfile(tier);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.qualityProfile.antialias,
      alpha: options.alpha ?? false,
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#3C2518', 0.042);

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    this.camera.position.set(0, 1.35, 6.2);
    this.camera.lookAt(0, -0.05, 0);

    // Studio IBL reflections via PMREM + RoomEnvironment (glazed clay, brass, sesame eyes)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      const roomEnv = new RoomEnvironment();
      this.studioEnvRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      this.pmremGenerator = pmrem;
      this.scene.environment = this.studioEnvRT.texture;
      this.scene.environmentIntensity = 0.72;
    } catch {
      this.studioEnvRT = null;
      this.pmremGenerator = null;
      this.scene.environment = getStudioEnvironmentTexture('morning');
    }

    // 3-point softbox lighting: warm crisp Key + cool soft Fill + warm silhouette Rim
    this.hemiLight = new THREE.HemisphereLight('#FFF6E6', '#4A2B14', 0.52);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF4DF', 2.85);
    this.keyLight.position.set(-3.2, 5.2, 4.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(
      this.qualityProfile.shadowMapSize,
      this.qualityProfile.shadowMapSize,
    );
    this.keyLight.shadow.camera.near = 1.4;
    this.keyLight.shadow.camera.far = 14;
    this.keyLight.shadow.camera.left = -2.35;
    this.keyLight.shadow.camera.right = 2.35;
    this.keyLight.shadow.camera.top = 2.35;
    this.keyLight.shadow.camera.bottom = -2.35;
    this.keyLight.shadow.bias = -0.0002;
    this.keyLight.shadow.normalBias = 0.016;
    this.keyLight.shadow.radius = this.qualityProfile.shadowFilter === 'pcf-soft' ? 2.4 : 1;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#C6DCFF', 0.58);
    this.fillLight.position.set(4.0, 2.2, 2.6);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#FFCF8A', 1.35);
    this.rimLight.position.set(0.9, 3.6, -4.4);
    this.scene.add(this.rimLight);

    this.initPostProcessing(Math.max(1, canvas.width || 512), Math.max(1, canvas.height || 512));

    // 1. Handcrafted wooden tabletop + 3D braided bamboo tray ("mẹt tre")
    this.tableGroup = this.buildWorkbenchEnvironment();
    this.scene.add(this.tableGroup);

    // 2. Hanging overhead silk lanterns (visible in Lantern Night atmosphere)
    this.lanternPropsGroup = this.buildOverheadLanterns();
    this.scene.add(this.lanternPropsGroup);

    // 3. Stage root holding either Phase 1/2 Dough Bench or Phase 3/4 Sculpted Figurine
    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);

    // Phase 1 deformable 3D marbled rice dough using the dedicated custom clay shader
    this.doughMat = createDoughClayMaterial(createDefaultDna(), 'morning', false);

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
    doughGeo.computeBoundingSphere();
    this.doughBasePos = new Float32Array(posAttr.array);
    this.doughPlasticPos = new Float32Array(this.doughBasePos);
    this.doughBaseThickness = initDoughThickness(doughGeo);
    this.doughMesh = new THREE.Mesh(doughGeo, this.doughMat);
    this.doughMesh.castShadow = true;
    this.doughMesh.receiveShadow = true;

    const { group: doughGroup, whistleRings, comb } = this.buildDoughBenchGroup(this.doughMesh);
    this.doughGroup = doughGroup;
    this.doughWhistleRings = whistleRings;
    this.stageRoot.add(this.doughGroup);

    // Reparent 3D bamboo comb directly onto stageRoot so it persists into Style carving
    this.bambooCombGroup = comb;
    this.bambooCombGroup.position.copy(this.combRestPos);
    this.bambooCombGroup.quaternion.copy(this.combRestQuat);
    this.stageRoot.add(this.bambooCombGroup);

    // Soft grounded contact shadow disc on the woven tray beneath the Phase 3/4 figurine
    const contactMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.figurineContactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), contactMat);
    this.figurineContactShadow.rotation.x = -Math.PI * 0.5;
    this.figurineContactShadow.position.set(0, -1.655, 0.15);
    this.figurineContactShadow.visible = false;
    this.stageRoot.add(this.figurineContactShadow);
    this.stageRoot.add(this.carpTailShadow.group);

    // Phase 3/4 Figurine turntable pivot (unit scale for rotation & vertical bounce)
    this.figurinePivot = new THREE.Group();
    this.figurinePivot.position.set(0, 0.34, 0.15);
    this.stageRoot.add(this.figurinePivot);
    this.stageRoot.add(this.glazeLight.points);

    // Persistent child groups decoupling deformable clay scaling from rigid props & sesame eyes
    this.clayBodyGroup = new THREE.Group();
    this.clayBodyGroup.name = 'clay-body-group';
    this.figurinePivot.add(this.clayBodyGroup);

    this.rigidPropsGroup = new THREE.Group();
    this.rigidPropsGroup.name = 'rigid-props-group';
    this.figurinePivot.add(this.rigidPropsGroup);

    // Phase 2 dyed clay blank mounted on the bamboo skewer; progressively melts into the emerging mascot
    const blankGeo = new THREE.SphereGeometry(0.68, 28, 22);
    const blankPos = blankGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < blankPos.count; i += 1) {
      const bx = blankPos.getX(i);
      const by = blankPos.getY(i);
      const bz = blankPos.getZ(i);
      // Soft pear-shaped hand-rolled rice-dough blank on the stick
      const taper = 1 - Math.max(0, by) * 0.14;
      blankPos.setXYZ(i, bx * taper, by * 1.12, bz * taper * 0.94);
    }
    blankGeo.computeVertexNormals();
    this.sculptBlankBasePos = new Float32Array(blankPos.array);
    this.sculptBlankMesh = new THREE.Mesh(blankGeo, this.doughMat);
    this.sculptBlankMesh.name = 'phase2-sculpt-blank';
    this.sculptBlankMesh.position.set(0, 0.08, 0);
    this.sculptBlankMesh.castShadow = true;
    this.sculptBlankMesh.receiveShadow = true;
    this.sculptBlankMesh.visible = false;
    this.figurinePivot.add(this.sculptBlankMesh);

    // Surface-aligned 3D brush reticle (world space)
    this.surfaceReticle = new THREE.Group();
    this.reticleOuterMat = new THREE.MeshBasicMaterial({
      color: '#FFFDF8',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.reticleInnerMat = new THREE.MeshBasicMaterial({
      color: '#C93B2B',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const reticleOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.115, 0.148, 32),
      this.reticleOuterMat,
    );
    const reticleInner = new THREE.Mesh(
      new THREE.RingGeometry(0.088, 0.115, 32),
      this.reticleInnerMat,
    );
    this.surfaceReticle.add(reticleOuter);
    this.surfaceReticle.add(reticleInner);
    this.surfaceReticle.visible = false;
    this.scene.add(this.surfaceReticle);

    // Glowing 3D magnetic socket ring for drag-and-snap accessory fitting
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.socketRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 32), ringMat);
    this.socketRing.visible = false;
    this.rigidPropsGroup.add(this.socketRing);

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
    // A single shared alpha falloff keeps small motes soft even at low mobile DPR.
    const rgba = new Uint8Array(32 * 32 * 4).fill(255);
    for (let i = 0; i < 32 * 32; i++) {
      const radius = Math.hypot(i % 32 - 15.5, Math.floor(i / 32) - 15.5) / 16;
      rgba[4 * i + 3] = Math.round(255 * Math.exp(-5 * radius * radius));
    }
    const glow = new THREE.DataTexture(rgba, 32, 32);
    glow.magFilter = glow.minFilter = THREE.LinearFilter;
    glow.needsUpdate = true;
    const pMat = new THREE.PointsMaterial({
      map: glow,
      color: '#FFF3C4',
      size: 0.085,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(pGeo, pMat);
    this.scene.add(this.particlePoints);
  }

  private initPostProcessing(width: number, height: number): void {
    if (!this.qualityProfile.postProcessing || !this.renderer.capabilities.isWebGL2) {
      return;
    }
    try {
      const composer = new EffectComposer(this.renderer, {
        frameBufferType: THREE.HalfFloatType,
        depthBuffer: true,
        stencilBuffer: false,
      });
      composer.addPass(new RenderPass(this.scene, this.camera));

      let aoPass: N8AOPassHandle | null = null;
      if (this.qualityProfile.aoEnabled) {
        const created = new N8AOPostPass(this.scene, this.camera, width, height) as N8AOPassHandle;
        created.setQualityMode('Medium');
        created.configuration.aoRadius = 0.85;
        created.configuration.distanceFalloff = 0.72;
        created.configuration.intensity = 2.8;
        created.configuration.color = new THREE.Color(0x2a1408);
        created.configuration.gammaCorrection = false;
        created.configuration.halfRes = this.qualityProfile.aoHalfRes;
        created.configuration.biasOffset = 0.004;
        created.configuration.accumulate = false;
        composer.addPass(created as unknown as RenderPass);
        aoPass = created;
      }

      const bloomEffect = new BloomEffect({
        mipmapBlur: true,
        luminanceThreshold: 1.04,
        luminanceSmoothing: 0.24,
        intensity: 0.26,
        radius: 0.6,
      });
      const toneMappingEffect = new ToneMappingEffect({
        mode: ToneMappingMode.ACES_FILMIC,
      });
      composer.addPass(new EffectPass(this.camera, bloomEffect, toneMappingEffect));

      // Run SMAA after tone mapping so edge detection sees perceptual LDR luminance.
      const smaaEffect = new SMAAEffect({ preset: SMAAPreset.HIGH });
      composer.addPass(new EffectPass(this.camera, smaaEffect));

      this.renderer.toneMapping = THREE.NoToneMapping;
      this.composer = composer;
      this.n8aoPass = aoPass;
    } catch {
      this.disablePostProcessing();
    }
  }

  private disablePostProcessing(): void {
    this.postProcessingFailed = true;
    disposeN8AOPassResources(this.n8aoPass);
    this.n8aoPass = null;
    this.composer?.dispose();
    this.composer = null;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  }

  private renderActivePipeline(): void {
    if (this.composer && !this.postProcessingFailed) {
      try {
        this.composer.render();
        return;
      } catch {
        this.disablePostProcessing();
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  private buildWorkbenchEnvironment(): THREE.Group {
    const env = new THREE.Group();
    env.position.set(0, -1.72, 0);

    // Oiled warm-lacquer wooden tabletop
    const tableMat = new THREE.MeshStandardMaterial({
      map: getWoodTableTexture(),
      roughness: 0.48,
      metalness: 0.05,
      envMapIntensity: 0.9,
    });
    const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.28, 48), tableMat);
    tabletop.position.y = -0.18;
    tabletop.receiveShadow = true;
    env.add(tabletop);

    // Circular woven bamboo craft tray ("mẹt tre")
    const trayMat = new THREE.MeshStandardMaterial({
      map: getWovenTrayTexture(),
      roughness: 0.66,
      metalness: 0.0,
      envMapIntensity: 0.75,
    });
    const trayDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.30, 0.08, 48), trayMat);
    trayDisc.position.y = 0.02;
    trayDisc.receiveShadow = true;
    env.add(trayDisc);

    // Subtle inlaid brass bezel ring around tray base for studio craft polish
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#D9A546',
      roughness: 0.28,
      metalness: 0.78,
      envMapIntensity: 1.25,
    });
    const inlay = new THREE.Mesh(new THREE.TorusGeometry(2.49, 0.022, 10, 64), brassMat);
    inlay.rotation.x = Math.PI * 0.5;
    inlay.position.y = -0.028;
    inlay.receiveShadow = true;
    env.add(inlay);

    // Braided bamboo outer rim torus
    const bambooMat = new THREE.MeshStandardMaterial({
      map: getBambooTexture(),
      roughness: 0.44,
      metalness: 0.0,
      envMapIntensity: 0.95,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.105, 14, 56), bambooMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.09;
    rim.castShadow = true;
    rim.receiveShadow = true;
    env.add(rim);

    // Handcrafted glazed ceramic dye bowls resting behind the tray
    const bowlColors = ['#C4241C', '#E2A212', '#1F8A54'];
    const bowlCoords: Array<[number, number]> = [
      [-2.48, -1.55],
      [2.52, -1.45],
      [2.05, -2.05],
    ];
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: '#EDE3CE',
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.15,
    });
    for (let i = 0; i < bowlColors.length; i += 1) {
      const [bx, bz] = bowlCoords[i];
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.16, 24), ceramicMat);
      bowl.position.set(bx, 0.06, bz);
      bowl.castShadow = true;
      bowl.receiveShadow = true;
      env.add(bowl);

      const dye = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12),
        new THREE.MeshPhysicalMaterial({
          color: bowlColors[i],
          roughness: 0.34,
          clearcoat: 0.55,
          clearcoatRoughness: 0.18,
        }),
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
      emissive: '#FF7824',
      emissiveIntensity: 1.45,
      roughness: 0.52,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#EBB032',
      roughness: 0.28,
      metalness: 0.74,
      envMapIntensity: 1.25,
    });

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
      group.add(l);
    }
    // Single pooled warm lantern PointLight shared by both silk lanterns to halve fragment light loops
    const pooledLight = new THREE.PointLight('#FFA640', 3.0, 9.5, 1.4);
    pooledLight.position.set(0, 1.85, -1.15);
    group.add(pooledLight);
    this.pooledLanternLight = pooledLight;
    group.visible = false;
    return group;
  }

  private buildDoughBenchGroup(doughMesh: THREE.Mesh): {
    group: THREE.Group;
    whistleRings: THREE.Mesh[];
    comb: THREE.Group;
  } {
    const group = new THREE.Group();
    group.position.set(0, -1.32, 0.05);

    doughMesh.position.set(-0.14, 0.18, 0.06);
    group.add(doughMesh);

    // Grounded contact-occlusion shadow disc directly beneath the dough mound
    const doughShadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const doughShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 2.24), doughShadowMat);
    doughShadow.rotation.x = -Math.PI * 0.5;
    doughShadow.position.set(-0.14, -0.325, 0.06);
    group.add(doughShadow);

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

    // Real 3D wooden bamboo comb (parented to stageRoot by constructor so it stays available in Style mode)
    const comb = new THREE.Group();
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

    return { group, whistleRings, comb };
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
      // Rich dark warm-lacquer studio backdrop gradient with soft atmospheric depth
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (timeOfDay === 'morning') {
        grad.addColorStop(0, '#2B1B11');
        grad.addColorStop(0.42, '#4A3120');
        grad.addColorStop(0.78, '#5E3E26');
        grad.addColorStop(1, '#2B190E');
      } else if (timeOfDay === 'golden') {
        grad.addColorStop(0, '#26140C');
        grad.addColorStop(0.46, '#5A2E1A');
        grad.addColorStop(0.80, '#6B381E');
        grad.addColorStop(1, '#24110A');
      } else {
        grad.addColorStop(0, '#0B0917');
        grad.addColorStop(0.52, '#1A1530');
        grad.addColorStop(0.82, '#2B1B2B');
        grad.addColorStop(1, '#120C17');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft studio key halo behind centerpiece figurine for unmistakable figure-ground separation
      const glow = ctx.createRadialGradient(w * 0.48, h * 0.42, 18, w * 0.48, h * 0.44, w * 0.56);
      if (timeOfDay === 'morning') {
        glow.addColorStop(0, 'rgba(246, 214, 160, 0.58)');
        glow.addColorStop(0.42, 'rgba(186, 134, 82, 0.24)');
        glow.addColorStop(1, 'rgba(43, 27, 17, 0)');
      } else if (timeOfDay === 'golden') {
        glow.addColorStop(0, 'rgba(255, 192, 112, 0.62)');
        glow.addColorStop(0.44, 'rgba(196, 102, 52, 0.26)');
        glow.addColorStop(1, 'rgba(38, 20, 12, 0)');
      } else {
        glow.addColorStop(0, 'rgba(255, 168, 76, 0.34)');
        glow.addColorStop(0.45, 'rgba(130, 62, 68, 0.16)');
        glow.addColorStop(1, 'rgba(11, 9, 23, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Subtle out-of-focus warm lacquer bokeh / lantern globes deep in stall background
      ctx.save();
      const bokehColor =
        timeOfDay === 'lantern'
          ? 'rgba(255, 174, 82, 0.14)'
          : timeOfDay === 'golden'
            ? 'rgba(255, 208, 136, 0.11)'
            : 'rgba(255, 236, 196, 0.08)';
      for (const [bx, by, br] of [
        [72, 118, 46],
        [136, 86, 26],
        [436, 124, 52],
        [378, 92, 28],
        [458, 232, 34],
        [52, 248, 30],
      ]) {
        const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
        bg.addColorStop(0, bokehColor);
        bg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Gentle dark radial vignette anchoring edges under the floating lacquer HUD
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.22, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(12,6,4,0.52)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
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
    this.scene.environment = this.studioEnvRT?.texture ?? getStudioEnvironmentTexture(timeOfDay);
    this.activeClayMats?.applyAtmosphere(timeOfDay);
    this.clayBodyGroup.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && !Array.isArray(m.material) && isClayShaderMaterial(m.material)) {
        updateClayMaterialAtmosphere(m.material, timeOfDay);
      }
    });
    updateClayMaterialAtmosphere(this.doughMat, timeOfDay);

    const fog = this.scene.fog instanceof THREE.FogExp2 ? this.scene.fog : null;
    if (timeOfDay === 'morning') {
      if (fog) {
        fog.color.set('#3F291A');
        fog.density = 0.042;
      }
      this.scene.environmentIntensity = 0.72;
      this.renderer.toneMappingExposure = 1.02;
      this.hemiLight.color.set('#FFF6E6');
      this.hemiLight.groundColor.set('#4A2B14');
      this.hemiLight.intensity = 0.52;
      this.keyLight.color.set('#FFF4DF');
      this.keyLight.intensity = 2.85;
      this.keyLight.position.set(-3.2, 5.2, 4.2);
      this.fillLight.color.set('#C6DCFF');
      this.fillLight.intensity = 0.58;
      this.rimLight.color.set('#FFCF8A');
      this.rimLight.intensity = 1.35;
      this.lanternPropsGroup.visible = false;
      pMat.color.set('#FFF2C8');
      pMat.size = 0.075;
    } else if (timeOfDay === 'golden') {
      if (fog) {
        fog.color.set('#422114');
        fog.density = 0.046;
      }
      this.scene.environmentIntensity = 0.76;
      this.renderer.toneMappingExposure = 1.06;
      this.hemiLight.color.set('#FFD7A0');
      this.hemiLight.groundColor.set('#3D1F0D');
      this.hemiLight.intensity = 0.48;
      this.keyLight.color.set('#FFC168');
      this.keyLight.intensity = 3.1;
      this.keyLight.position.set(-4.3, 3.8, 3.6);
      this.fillLight.color.set('#99B2E6');
      this.fillLight.intensity = 0.48;
      this.rimLight.color.set('#FFAE54');
      this.rimLight.intensity = 1.65;
      this.lanternPropsGroup.visible = false;
      pMat.color.set('#FFC090');
      pMat.size = 0.11;
    } else {
      // Lantern Night: moody indigo-lacquer backdrop with rich glowing lantern warmth
      if (fog) {
        fog.color.set('#141026');
        fog.density = 0.052;
      }
      this.scene.environmentIntensity = 0.62;
      this.renderer.toneMappingExposure = 1.14;
      this.hemiLight.color.set('#5E6BB0');
      this.hemiLight.groundColor.set('#361C0E');
      this.hemiLight.intensity = 0.42;
      this.keyLight.color.set('#FFC470');
      this.keyLight.intensity = 2.45;
      this.keyLight.position.set(-2.4, 4.8, 4.6);
      this.fillLight.color.set('#7A94E0');
      this.fillLight.intensity = 0.52;
      this.rimLight.color.set('#8FA6FF');
      this.rimLight.intensity = 1.35;
      this.lanternPropsGroup.visible = true;
      pMat.color.set('#FFE175');
      pMat.size = 0.17;
    }
    this.baseKeyLightPos.copy(this.keyLight.position);
    this.baseKeyLightIntensity = this.keyLight.intensity;
  }

  private syncFigurineModel(
    dna: FigurineDNA,
    glaze: boolean,
    partColors?: ClayPartColors,
    studioBaseId?: StudioBaseId,
    studioAccId?: StudioAccessoryId,
    activeFinish?: StudioFinishId | null,
    swirlAngle = 0,
    solidPrimary = false,
    sculptOps?: readonly ClaySculptOp[],
  ): void {
    const effectiveBaseId: StudioBaseId = studioBaseId ?? dna.baseId;
    const effectiveAccId: StudioAccessoryId = studioAccId ?? dna.accId;
    const effectiveOps = sculptOps && sculptOps.length > 0 ? sculptOps : (dna.ops ?? []);
    const opsKey = effectiveOps.map((op) => op.join(',')).join(';');
    const groovesKey = dna.grooves.map((g) => g.join(',')).join(';');
    const squashKey = dna.grooves.length > 0 ? dna.squash : 0;
    const partKey = serializePartColorsKey(partColors, solidPrimary);
    const finishKey = activeFinish ?? '';
    const swirlKey = Math.round(swirlAngle * 100);

    const materialKey = `${dna.p1}|${dna.p2}|${dna.mix}|${dna.seed}|${glaze ? 1 : 0}|${finishKey}|${swirlKey}|${partKey}`;
    const shapeKey = effectiveBaseId === 'carp' && dna.carpForm ? dna.carpForm.flat().join(',') : '';
    const mascotCoreKey = `${effectiveBaseId}|${dna.faceId}|${shapeKey}|${opsKey}`;
    const baseGeometryKey = `${effectiveBaseId}|${dna.faceId}|${shapeKey}|${squashKey}|${groovesKey}`;
    const geometryKey = `${baseGeometryKey}|${opsKey}`;
    const accessoryKey = `${effectiveAccId}`;
    const fullKey = `${geometryKey}|${accessoryKey}|${materialKey}`;
    if (fullKey === this.lastModelKey) return;
    this.lastModelKey = fullKey;

    const needsInit = !this.activeClayMats;
    const skipLiveOpsRebuild =
      !needsInit &&
      this.activeMascotGroup !== null &&
      this.liveAppliedOpsKey.length > 0 &&
      opsKey === this.liveAppliedOpsKey &&
      this.lastGeometryKey.startsWith(`${baseGeometryKey}|`);

    const coreMatchesCurrentMascot =
      mascotCoreKey === this.lastMascotCoreKey ||
      (this.liveAppliedOpsKey.length > 0 &&
        opsKey === this.liveAppliedOpsKey &&
        this.lastMascotCoreKey.startsWith(`${effectiveBaseId}|${dna.faceId}|${shapeKey}|`));

    const incrementalGrooveStart =
      !needsInit &&
      !skipLiveOpsRebuild &&
      this.activeMascotGroup !== null &&
      coreMatchesCurrentMascot
        ? canIncrementallyCarveGrooves(
            this.lastAppliedGrooves,
            dna.grooves,
            this.lastGrooveSquash,
            dna.squash,
          )
        : -1;

    const needsGeometry =
      needsInit ||
      (!skipLiveOpsRebuild && incrementalGrooveStart < 0 && geometryKey !== this.lastGeometryKey);
    if (skipLiveOpsRebuild) {
      this.lastGeometryKey = geometryKey;
      this.lastMascotCoreKey = mascotCoreKey;
    }
    const needsAccessory = needsInit || needsGeometry || accessoryKey !== this.lastAccessoryKey;
    const needsMaterial = needsInit || materialKey !== this.lastMaterialKey;

    if (needsInit) {
      const mats = createClayMaterials(
        dna,
        glaze,
        this.lastAtmo ?? 'morning',
        partColors,
        activeFinish,
        swirlAngle,
        solidPrimary,
      );
      this.activeClayMats = mats;
      const skewer = buildBambooSkewerAndWhistle(mats);
      this.activeSkewer = skewer;
      this.rigidPropsGroup.add(skewer.group);
    } else if (needsMaterial && this.activeClayMats) {
      syncClayMaterials(this.activeClayMats, dna, glaze, partColors, activeFinish, swirlAngle, solidPrimary);
      if (this.lastAtmo) {
        this.activeClayMats.applyAtmosphere(this.lastAtmo);
      }
    }
    this.lastMaterialKey = materialKey;

    const mats = this.activeClayMats!;
    const sharedMats = collectClayMaterialSet(this.activeClayMats);

    if (incrementalGrooveStart >= 0 && this.activeMascotGroup) {
      buildCarvedGrooves3D(
        dna.grooves.slice(incrementalGrooveStart),
        this.activeMascotGroup,
        { squash: dna.squash },
      );
      this.lastAppliedGrooves = dna.grooves.map((g) => [...g] as GrooveStroke);
      this.lastGrooveSquash = dna.squash;
      this.lastMascotCoreKey = mascotCoreKey;
      this.lastGeometryKey = geometryKey;
    } else if (needsGeometry) {
      // Clear previous clay body meshes & rigid eyes (keep skewer, socketRing, preview, and accessory if unchanged)
      for (const c of [...this.clayBodyGroup.children]) {
        this.clayBodyGroup.remove(c);
        disposeObjectTree(c, sharedMats);
      }
      for (const eyeNode of this.activeRigidEyes) {
        this.rigidPropsGroup.remove(eyeNode.group);
        disposeObjectTree(eyeNode.group, sharedMats);
      }
      this.activeMascotGroup = null;
      this.activeHalfThicknessMap = null;
      this.activeRigidEyes = [];

      const mascot = isWorldBaseId(effectiveBaseId)
        ? buildWorldMascot3D(effectiveBaseId, dna.faceId, mats)
        : buildMascot3D(effectiveBaseId, dna.faceId, mats, dna.carpForm);
      this.activeSockets = mascot.sockets;
      this.activeMascotGroup = mascot.group;

      this.clayBodyGroup.add(mascot.group);
      if (effectiveOps.length > 0) {
        replayClaySculptOps(mascot.group, effectiveOps);
      }
      this.activeHalfThicknessMap = computeMeshHalfThicknessMap(
        getCarveableClayMeshes(mascot.group),
        mascot.group,
      );
      this.liveAppliedOpsKey = opsKey;

      if (dna.grooves.length > 0) {
        buildCarvedGrooves3D(dna.grooves, mascot.group, { squash: dna.squash });
      }

      this.activeRigidEyes = mascot.rigidEyes;
      for (const eyeNode of mascot.rigidEyes) {
        this.rigidPropsGroup.add(eyeNode.group);
      }
      this.lastMascotCoreKey = mascotCoreKey;
      this.lastAppliedGrooves = dna.grooves.map((g) => [...g] as GrooveStroke);
      this.lastGrooveSquash = dna.squash;
      this.lastGeometryKey = geometryKey;
    }

    if (needsAccessory && this.activeSockets) {
      if (this.activeAccessoryGroup) {
        this.rigidPropsGroup.remove(this.activeAccessoryGroup);
        disposeObjectTree(this.activeAccessoryGroup, sharedMats);
        this.activeAccessoryGroup = null;
      }
      this.activeAccessoryId = effectiveAccId;
      const acc = isWorldAccessoryId(effectiveAccId)
        ? buildWorldAccessory3D(effectiveAccId, this.activeSockets, mats)
        : buildAccessory3D(effectiveAccId, this.activeSockets, mats);
      if (acc) {
        this.activeAccessoryGroup = acc;
        this.rigidPropsGroup.add(acc);
      }
      this.lastAccessoryKey = accessoryKey;
    }
  }

  private syncDragPreview(preview: DragPreview3D | null, clayScale: Scale3D): void {
    const key = preview ? `${preview.accId}|${this.lastModelKey}` : '';
    const sharedMats = collectClayMaterialSet(this.activeClayMats);
    if (!preview || !this.activeClayMats || !this.activeSockets) {
      if (this.activePreviewGroup) {
        this.rigidPropsGroup.remove(this.activePreviewGroup);
        disposeObjectTree(this.activePreviewGroup, sharedMats);
        this.activePreviewGroup = null;
        this.activePreviewKey = '';
      }
      return;
    }

    if (key !== this.activePreviewKey) {
      if (this.activePreviewGroup) {
        this.rigidPropsGroup.remove(this.activePreviewGroup);
        disposeObjectTree(this.activePreviewGroup, sharedMats);
      }
      const grp = buildAccessory3D(preview.accId, this.activeSockets, this.activeClayMats);
      if (grp) {
        grp.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.isMesh && m.material && !Array.isArray(m.material)) {
            const clone = m.material.clone();
            clone.transparent = true;
            clone.opacity = 0.78;
            if (isClayShaderMaterial(clone) && clone.uniforms?.uOpacity) {
              clone.uniforms.uOpacity.value = 0.78;
            }
            m.material = clone;
            m.castShadow = false;
          }
        });
        this.activePreviewGroup = grp;
        this.activePreviewKey = key;
        this.rigidPropsGroup.add(grp);
      }
    }

    if (this.activePreviewGroup) {
      if (preview.snapped) {
        const [ox, oy, oz] = computeScaledAccessoryOffset(preview.accId, this.activeSockets, clayScale);
        this.activePreviewGroup.position.set(ox, oy + 0.04, oz);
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
    let spaceMatrix: THREE.Matrix4;
    this.figurinePivot.updateMatrixWorld(true);
    if (accId === 'sensu') {
      worldPos = new THREE.Vector3(...s.fanPos);
      spaceMatrix = this.clayBodyGroup.matrixWorld;
    } else if (accId === 'lantern') {
      worldPos = new THREE.Vector3(s.lanternSideX, s.lanternStickY + 0.34, 0.08);
      spaceMatrix = this.rigidPropsGroup.matrixWorld;
    } else {
      worldPos = new THREE.Vector3(...s.headPos);
      spaceMatrix = this.clayBodyGroup.matrixWorld;
    }
    worldPos.applyMatrix4(spaceMatrix);
    worldPos.project(this.camera);
    return {
      nx: (worldPos.x + 1) * 0.5,
      ny: (1 - worldPos.y) * 0.5,
    };
  }

  /**
   * Raycast a normalized [0..1] canvas drag segment against carveable clay meshes in `mascot.group`
   * at the active turntable orientation so stray drags in empty air are ignored.
   */
  hitTestMascotStroke(nx0: number, ny0: number, nx1: number, ny1: number): boolean {
    if (this.disposed || !this.activeMascotGroup) return false;
    const clayMeshes = getCarveableClayMeshes(this.activeMascotGroup);
    if (clayMeshes.length === 0) return false;

    this.figurinePivot.updateMatrixWorld(true);
    const ndc = new THREE.Vector2();
    const samples = 5;
    for (let i = 0; i <= samples; i += 1) {
      const t = i / samples;
      const nx = nx0 + (nx1 - nx0) * t;
      const ny = ny0 + (ny1 - ny0) * t;
      ndc.set(nx * 2 - 1, 1 - ny * 2);
      this.raycaster.setFromCamera(ndc, this.camera);
      if (this.raycaster.intersectObjects(clayMeshes, false).length > 0) {
        return true;
      }
    }
    return false;
  }

  /** Project whistle position to normalized [0..1] canvas coords for hit-testing whistle clicks. */
  getWhistleNormalized(phase: CraftPhase): { nx: number; ny: number } {
    this.figurinePivot.updateMatrixWorld(true);
    const wp = phase === 'dye'
      ? new THREE.Vector3(1.12, -1.50, 0.89)
      : new THREE.Vector3(0.08, -1.32, 0.08).applyMatrix4(this.rigidPropsGroup.matrixWorld);
    wp.project(this.camera);
    return { nx: (wp.x + 1) * 0.5, ny: (1 - wp.y) * 0.5 };
  }

  getQualityProfile(): WebGLQualityProfile {
    return this.qualityProfile;
  }

  isContextLost(): boolean {
    if (this.disposed) return true;
    return this.renderer.getContext().isContextLost();
  }

  resize(widthCss: number, heightCss: number, dpr: number): void {
    if (this.disposed) return;
    const w = Math.max(1, Math.round(widthCss));
    const h = Math.max(1, Math.round(heightCss));
    this.renderer.setPixelRatio(clampStudioDpr(dpr, this.qualityProfile));
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Capture a live canvas snapshot on demand. Performs one synchronous render
   * immediately before 2D canvas readback so snapshots remain non-blank with
   * `preserveDrawingBuffer: false`.
   */
  captureSnapshotDataUrl(
    maxSize = 512,
    mimeType = 'image/webp',
    quality = 0.86,
  ): string | null {
    if (this.disposed || typeof document === 'undefined') return null;
    if (this.renderer.getContext().isContextLost()) return null;
    if (this.composer && !this.postProcessingFailed) this.renderActivePipeline();
    else this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;
    if (src.width === 0 || src.height === 0) return null;
    const scale = Math.min(1, maxSize / Math.max(src.width, src.height));
    const outW = Math.max(1, Math.round(src.width * scale));
    const outH = Math.max(1, Math.round(src.height * scale));
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0, outW, outH);
    const url = out.toDataURL(mimeType, quality);
    if (url && url !== 'data:,') return url;
    return out.toDataURL('image/png');
  }

  /**
   * Raycast a WebGL NDC coordinate onto the Phase 1 3D dough mesh and stamp a persistent
   * plastic impression into `doughPlasticPos`. Falls back to intersecting the dough's
   * horizontal plane (clamped to the mound rim) when fast drags overshoot the mesh silhouette.
   */
  stampDoughImpression(
    ndcX: number,
    ndcY: number,
    strength: number,
    radius = DEFAULT_STAMP_RADIUS,
    dragX = 0, dragY = 0,
  ): boolean {
    if (this.disposed) return false;
    if (
      !Number.isFinite(ndcX) ||
      !Number.isFinite(ndcY) ||
      !Number.isFinite(strength) ||
      strength <= 0
    ) {
      return false;
    }

    const clampedX = Math.max(-1.5, Math.min(1.5, ndcX));
    const clampedY = Math.max(-1.5, Math.min(1.5, ndcY));
    this.camera.updateMatrixWorld();
    this.doughGroup.updateMatrixWorld(true);
    this.rayNdc.set(clampedX, clampedY);
    this.raycaster.setFromCamera(this.rayNdc, this.camera);

    const hits = this.raycaster.intersectObject(this.doughMesh, false);
    if (hits.length > 0) {
      this.rayHitLocal.copy(hits[0].point);
      this.doughMesh.worldToLocal(this.rayHitLocal);
    } else {
      this.doughMesh.getWorldPosition(this.rayHitWorld);
      this.doughPlane.setFromNormalAndCoplanarPoint(this.doughPlaneUp, this.rayHitWorld);
      const planeHit = this.raycaster.ray.intersectPlane(this.doughPlane, this.rayHitWorld);
      if (!planeHit) return false;
      this.rayHitLocal.copy(this.rayHitWorld);
      this.doughMesh.worldToLocal(this.rayHitLocal);

      // Clamp fallback plane hit to dough rim so fast off-edge drags never produce wild offsets
      const xzDist = Math.hypot(this.rayHitLocal.x, this.rayHitLocal.z);
      const maxRim = 1.05;
      if (xzDist > maxRim) {
        const s = maxRim / xzDist;
        this.rayHitLocal.x *= s;
        this.rayHitLocal.z *= s;
      }
      this.rayHitLocal.y = Math.max(0, Math.min(0.7, this.rayHitLocal.y));
    }

    if (
      !Number.isFinite(this.rayHitLocal.x) ||
      !Number.isFinite(this.rayHitLocal.y) ||
      !Number.isFinite(this.rayHitLocal.z)
    ) {
      return false;
    }

    const c = Math.cos(this.doughMesh.rotation.y), s = Math.sin(this.doughMesh.rotation.y);
    this.contact.set(this.rayHitLocal.x,this.rayHitLocal.z);
    this.hasContact = true;
    const stamped = applyPlasticDoughStamp(
      this.doughBasePos,
      this.doughPlasticPos,
      this.rayHitLocal,
      strength,
      radius,
      dragX*c - dragY*s,
      dragX*s + dragY*c,
    );
    if (stamped) {
      this.doughPlasticDirty = true;
    }
    return stamped;
  }

  /** Restore the 3D rice-dough mesh and Phase 2 clay blank to their smooth initial shapes. */
  resetDoughShape(): void {
    this.hasContact = false;
    if (this.disposed) return;
    this.doughPlasticPos.set(this.doughBasePos);
    this.doughPlasticDirty = false;
    this.doughWasElasticActive = false;
    const posAttr = this.doughMesh.geometry.attributes.position as THREE.BufferAttribute;
    (posAttr.array as Float32Array).set(this.doughBasePos);
    posAttr.needsUpdate = true;
    this.doughMesh.geometry.computeVertexNormals();
    const thickAttr = this.doughMesh.geometry.attributes.aThickness as THREE.BufferAttribute | undefined;
    if (thickAttr) {
      (thickAttr.array as Float32Array).set(this.doughBaseThickness);
      thickAttr.needsUpdate = true;
    }

    const blankAttr = this.sculptBlankMesh.geometry.attributes.position as THREE.BufferAttribute;
    (blankAttr.array as Float32Array).set(this.sculptBlankBasePos);
    blankAttr.needsUpdate = true;
    this.sculptBlankMesh.geometry.computeVertexNormals();
  }

  /**
   * Raycast a normalized [0..1] canvas pointer onto the Phase 2 dyed clay blank and press a
   * gentle sculptural dent into it as the figurine emerges underneath.
   */
  stampSculptBlank(nx: number, ny: number, strength = 0.09): boolean {
    if (this.disposed || !this.sculptBlankMesh.visible) return false;
    if (!Number.isFinite(nx) || !Number.isFinite(ny) || strength <= 0) return false;

    this.camera.updateMatrixWorld();
    this.figurinePivot.updateMatrixWorld(true);
    this.rayNdc.set(nx * 2 - 1, 1 - ny * 2);
    this.raycaster.setFromCamera(this.rayNdc, this.camera);

    const hits = this.raycaster.intersectObject(this.sculptBlankMesh, false);
    if (hits.length === 0) return false;

    this.rayHitLocal.copy(hits[0].point);
    this.sculptBlankMesh.worldToLocal(this.rayHitLocal);

    const posAttr = this.sculptBlankMesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const radius = 0.34;
    const r2 = radius * radius;
    const cx = this.rayHitLocal.x;
    const cy = this.rayHitLocal.y;
    const cz = this.rayHitLocal.z;
    let moved = false;

    for (let i = 0; i < posAttr.count; i += 1) {
      const idx = i * 3;
      const vx = arr[idx];
      const vy = arr[idx + 1];
      const vz = arr[idx + 2];
      const dx = vx - cx;
      const dy = vy - cy;
      const dz = vz - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      const w = Math.exp((-2.5 * d2) / r2);
      const len = Math.hypot(vx, vy, vz) || 1;
      const push = -strength * w * 0.45;
      const nextX = vx + (vx / len) * push;
      const nextY = vy + (vy / len) * push;
      const nextZ = vz + (vz / len) * push;
      // Clamp displacement relative to original blank so it never collapses through the skewer
      const bx = this.sculptBlankBasePos[idx];
      const by = this.sculptBlankBasePos[idx + 1];
      const bz = this.sculptBlankBasePos[idx + 2];
      const delta = Math.hypot(nextX - bx, nextY - by, nextZ - bz);
      if (delta <= 0.18) {
        arr[idx] = nextX;
        arr[idx + 1] = nextY;
        arr[idx + 2] = nextZ;
        moved = true;
      }
    }

    if (moved) {
      posAttr.needsUpdate = true;
      this.sculptBlankMesh.geometry.computeVertexNormals();
    }
    return moved;
  }

  /**
   * Raycast a normalized [0..1] canvas coordinate onto the active mascot's carveable clay meshes,
   * apply a live 3D sculpting brush stamp in mascot-local space, and return the compact quantized
   * `ClaySculptOp` for undo/DNA v2/keepsake persistence.
   */
  applyClayBrushAt(
    nx: number,
    ny: number,
    tool: ClayBrushTool,
    radius: number,
    strength: number,
    symmetry: boolean,
  ): ClaySculptOp | null {
    if (this.disposed || !this.activeMascotGroup) return null;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return null;

    const clayMeshes = getCarveableClayMeshes(this.activeMascotGroup);
    if (clayMeshes.length === 0) return null;

    this.camera.updateMatrixWorld();
    this.figurinePivot.updateMatrixWorld(true);
    this.rayNdc.set(nx * 2 - 1, 1 - ny * 2);
    this.raycaster.setFromCamera(this.rayNdc, this.camera);

    const hits = this.raycaster.intersectObjects(clayMeshes, false);
    if (hits.length === 0) return null;

    this.rayHitLocal.copy(hits[0].point);
    this.activeMascotGroup.worldToLocal(this.rayHitLocal);

    const op = encodeClaySculptOp({
      tool,
      x: this.rayHitLocal.x,
      y: this.rayHitLocal.y,
      z: this.rayHitLocal.z,
      radius,
      strength,
      symmetry,
    });

    const halfThickness =
      this.activeHalfThicknessMap ??
      computeMeshHalfThicknessMap(clayMeshes, this.activeMascotGroup);
    this.activeHalfThicknessMap = halfThickness;

    const res = applyClayBrushToMeshes(this.activeMascotGroup, op, halfThickness);
    if (res.displacedVertices === 0) return null;

    const opStr = op.join(',');
    this.liveAppliedOpsKey = this.liveAppliedOpsKey ? `${this.liveAppliedOpsKey};${opStr}` : opStr;
    return op;
  }

  previewCarpTail(tail: CarpMark) {
    if (this.activeMascotGroup) previewTail(this.activeMascotGroup, tail);
  }

  // Work in fish coordinates so the same stroke survives orbit, zoom and resize.
  carpPoint(nx: number, ny: number, tail: boolean) {
    const root = this.activeMascotGroup;
    if (!root || this.disposed || !Number.isFinite(nx+ny)) return null;
    this.camera.updateMatrixWorld();
    root.updateWorldMatrix(true,true);
    this.rayNdc.set(nx*2-1, 1-ny*2);
    this.raycaster.setFromCamera(this.rayNdc,this.camera);
    if (tail) {
      const ray = this.raycaster.ray.clone().applyMatrix4(root.matrixWorld.clone().invert());
      if (Math.abs(ray.direction.z) < .28) return null;
      return ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-.06),new THREE.Vector3());
    }
    const targets = root.children.filter(m => m.name === 'carp-body');
    const hit = this.raycaster.intersectObjects(targets,false)[0];
    return hit ? root.worldToLocal(hit.point) : null;
  }

  replayAwakening() {
    this.glazeLight.replay();
    this.carpAwakening.replay();
  }

  render(state: Scene3DState, timeSec: number): void {
    if (this.disposed) return;
    const figureId = state.studioBaseId ?? state.dna.baseId;
    const hasCarpForm = Boolean(state.dna.carpForm && state.dna.carpForm.length > 0);
    if (this.isContextLost()) {
      this.carpAwakening.update({
        figureId,
        hasCarpForm,
        phase: state.phase,
        glazed: state.glaze,
        reducedMotion: Boolean(state.reducedMotion),
        pointerDown: false,
        isOrbiting: false,
        yaw: state.yaw,
        toolBlocked: false,
        contextLost: true,
        timeSec,
      });
      return;
    }
    this.applyAtmosphere(state.timeOfDay);

    const isCarpWithForm = figureId === 'carp' && hasCarpForm;
    const carpFrame = this.carpAwakening.update({
      figureId,
      hasCarpForm,
      phase: state.phase,
      glazed: state.glaze,
      reducedMotion: Boolean(state.reducedMotion),
      pointerDown: state.pointerDown,
      isOrbiting: Boolean(state.isOrbiting),
      yaw: state.yaw,
      toolBlocked: Boolean(state.combActive || state.brushActive || state.paintActive || state.carpEditing),
      timeSec,
    });
    if (carpFrame.active) {
      this.keyLight.position.set(
        this.baseKeyLightPos.x + carpFrame.lightSweepX,
        this.baseKeyLightPos.y + carpFrame.lightSweepY,
        this.baseKeyLightPos.z + carpFrame.lightSweepZ,
      );
      this.keyLight.intensity = this.baseKeyLightIntensity + carpFrame.lightIntensityBoost;
    } else {
      this.keyLight.position.copy(this.baseKeyLightPos);
      this.keyLight.intensity = this.baseKeyLightIntensity;
    }
    const progress = this.glazeLight.update(
      state.glaze,
      state.phase === 'style' && !state.reducedMotion && !isCarpWithForm,
      timeSec,
      this.renderer.getPixelRatio(),
      figureId,
    );
    const gesture = isCarpWithForm || state.pointerDown || state.combActive || state.brushActive || state.paintActive ? 0 : progress;
    const awakened = awakeningPose(figureId, gesture);
    const accent = awakeningAccent(figureId, gesture);
    const arc = Math.sin(gesture * Math.PI) ** 2;
    const isDoughView = state.phase === 'dye';
    const isMorphingSculpt = state.phase === 'sculpt' && state.sculptStep < 2;

    // Smooth camera framing per phase (with optional pinch/wheel zoom)
    const zoom = Math.max(0.78, Math.min(1.35, state.zoom ?? 1));
    const carpPullback = isCarpWithForm && carpFrame.active ? Math.sin(carpFrame.progress * Math.PI) * 0.35 : 0;
    const targetCamY = (isDoughView ? 3.25 : 1.15) + (isCarpWithForm ? carpFrame.cameraDipY : 0);
    const targetCamZ = (isDoughView ? 4.45 : 5.75 + carpPullback) / zoom;
    const targetLookY = (isDoughView ? -1.18 : 0.05) + (isCarpWithForm ? carpFrame.cameraLookOffsetY : 0);
    const easing = state.reducedMotion ? 1 : 0.14;
    this.camera.position.y += (targetCamY - this.camera.position.y) * easing;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * easing;
    // A short arc around the skewer. Never write a cinematic pose into player yaw.
    this.camera.position.x = isCarpWithForm ? 0 : arc * .72 * Math.sin(gesture * Math.PI * 2);
    this.camera.lookAt(0, targetLookY + .09 * arc, 0);

    // Subtle warm breathing on the pooled lantern PointLight at night
    if (this.pooledLanternLight && this.lanternPropsGroup.visible) {
      this.pooledLanternLight.intensity = 3.8 + Math.sin(timeSec * 3.1) * 0.24;
    }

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
      this.figurineContactShadow.visible = false;
      this.carpTailShadow.group.visible = false;

      // Update dynamic 3D domain-warped marbling shader uniforms on the 3D rice dough
      syncDoughClayMaterial(this.doughMat, state.dna, state.swirlAngle, state.glaze, state.activeFinish);

      // Animate subtle breathing via transform scale (zero CPU/GPU buffer upload when idle)
      const breathe = 1 + Math.sin(timeSec * 2.4) * 0.012;
      const doughRot = state.swirlAngle * 0.35;
      this.doughMesh.rotation.y = doughRot;
      this.doughMesh.scale.set(breathe, breathe, breathe);

      const elasticStrength = state.dentStrength;
      if (shouldRebuildDoughGeometry(this.doughPlasticDirty, elasticStrength, this.doughWasElasticActive)) {
        const posAttr = this.doughMesh.geometry.attributes.position as THREE.BufferAttribute;
        const cosR = Math.cos(doughRot);
        const sinR = Math.sin(doughRot);
        const rawDentX = state.dentX * 0.85;
        const rawDentZ = state.dentY * 0.85;
        const localDentX = this.hasContact ? this.contact.x : rawDentX * cosR - rawDentZ * sinR;
        const localDentZ = this.hasContact ? this.contact.y : rawDentX * sinR + rawDentZ * cosR;
        const hasElastic = elasticStrength > DOUGH_ELASTIC_EPSILON;

        for (let i = 0; i < posAttr.count; i += 1) {
          const idx = i * 3;
          const by = this.doughBasePos[idx + 1];
          const px = this.doughPlasticPos[idx];
          const py = this.doughPlasticPos[idx + 1];
          const pz = this.doughPlasticPos[idx + 2];

          if (by <= 0 || !hasElastic) {
            posAttr.setXYZ(i, px, py, pz);
            continue;
          }

          const dist = Math.hypot(px - localDentX, pz - localDentZ);
          const dent = elasticStrength * Math.exp(-dist * dist * 3.8);
          const bulge = elasticStrength * 0.2 * Math.exp(-Math.pow(dist - 0.62, 2) * 3.2);
          const yOff = -dent * 0.085 + bulge * 0.045;
          const radialScale = 1 + bulge * 0.045;
          const safeY = Math.max(0.02, py + yOff);
          posAttr.setXYZ(i, localDentX + (px-localDentX)*radialScale, safeY, localDentZ + (pz-localDentZ)*radialScale);
        }
        posAttr.needsUpdate = true;
        this.doughMesh.geometry.computeVertexNormals();
        updateDoughThickness(
          this.doughMesh.geometry,
          this.doughBasePos,
          this.doughBaseThickness,
          state.dentX,
          state.dentY,
          state.dentStrength,
        );
        this.doughPlasticDirty = false;
        this.doughWasElasticActive = hasElastic;
      }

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
      this.figurineContactShadow.visible = true;
      this.syncFigurineModel(
        state.dna,
        state.glaze,
        state.partColors,
        state.studioBaseId,
        state.studioAccId,
        state.activeFinish,
        state.swirlAngle,
        Boolean(state.solidPrimary),
        state.sculptOps,
      );

      // Phase 2 progressive clay-to-mascot emergence (replaces uniform whole-mascot scaling)
      const emergence = isMorphingSculpt
        ? computePhase2SculptEmergence(state.sculptStep, state.sculptStrokeProgress)
        : null;

      if (emergence && !emergence.complete) {
        syncDoughClayMaterial(this.doughMat, state.dna, state.swirlAngle, state.glaze);
        this.sculptBlankMesh.visible = emergence.blankOpacity > 0.02;
        this.sculptBlankMesh.scale.set(
          emergence.blankScale[0],
          emergence.blankScale[1],
          emergence.blankScale[2],
        );
        if (isClayShaderMaterial(this.doughMat) && this.doughMat.uniforms?.uOpacity) {
          this.doughMat.uniforms.uOpacity.value = emergence.blankOpacity;
        }
        this.doughMat.transparent = emergence.blankOpacity < 0.99;

        // Progressively emerge core body/head first (step 0), then extremities/wings/ears (step 1)
        if (this.activeMascotGroup) {
          const coreS = emergence.coreEmergence;
          const detailS = emergence.detailEmergence;
          for (const child of this.activeMascotGroup.children) {
            const mesh = child as THREE.Mesh;
            if (!mesh.userData.baseScale) {
              mesh.userData.baseScale = mesh.scale.clone();
            }
            const baseS = mesh.userData.baseScale as THREE.Vector3;
            const radialDist = Math.hypot(mesh.position.x, mesh.position.z);
            const isDetail = radialDist > 0.28 || Math.abs(mesh.position.y) > 0.62;
            const factor = isDetail ? detailS : coreS;
            mesh.scale.set(baseS.x * factor, baseS.y * factor, baseS.z * factor);
          }
        }
      } else {
        this.sculptBlankMesh.visible = false;
        if (isClayShaderMaterial(this.doughMat) && this.doughMat.uniforms?.uOpacity) {
          this.doughMat.uniforms.uOpacity.value = 1;
        }
        this.doughMat.transparent = false;
        if (this.activeMascotGroup) {
          for (const child of this.activeMascotGroup.children) {
            const baseS = child.userData.baseScale as THREE.Vector3 | undefined;
            if (baseS) {
              child.scale.copy(baseS);
            }
          }
        }
      }

      const clayScale = computeClayBodyScale({
        squash: state.dna.squash,
        bounce: state.bounce,
        morphSX: 1,
        morphSY: 1,
      });

      this.clayBodyGroup.scale.set(clayScale[0], clayScale[1], clayScale[2]);
      this.syncDragPreview(state.dragPreviewAcc, clayScale);

      // Keep rigid accessories and sesame eyes at unit scale while tracking the scaled clay surface
      if (this.activeAccessoryGroup && this.activeSockets) {
        const offsetAccId: AccessoryId = isWorldAccessoryId(this.activeAccessoryId)
          ? 'nonla'
          : this.activeAccessoryId;
        const [ox, oy, oz] = computeScaledAccessoryOffset(
          offsetAccId,
          this.activeSockets,
          clayScale,
        );
        this.activeAccessoryGroup.position.set(ox, oy, oz);
      }
      const eyeFactor = emergence ? emergence.eyeScale : 1;
      for (const eyeNode of this.activeRigidEyes) {
        const [ex, ey, ez] = computeScaledAnchorPosition(eyeNode.anchor, clayScale);
        eyeNode.group.position.set(ex, ey, ez);
        eyeNode.group.visible = eyeFactor > 0.02;
        eyeNode.group.scale.setScalar(Math.max(0.01, eyeFactor));
        // A quick blink before the five-note phrase resolves.
        const blink = Math.max(0, 1 - Math.abs(gesture - .58) / .075);
        eyeNode.group.scale.y *= 1 - .93 * blink;
      }

      const lift = awakened.lift + Math.abs(Math.sin(state.bounce * Math.PI)) * 0.20 + state.flickOffset * 2.2;
      this.figurinePivot.position.x = accent.slide;
      this.figurinePivot.position.y = 0.34 + lift;
      const shadowScale = Math.max(0.55, 1 - Math.max(0, lift) * 0.45);
      this.figurineContactShadow.scale.setScalar(shadowScale);
      (this.figurineContactShadow.material as THREE.MeshBasicMaterial).opacity =
        Math.max(0.24, 0.72 * shadowScale);
      if (carpFrame.shadowVisible && state.dna.carpForm && state.dna.carpForm.length > 0) {
        this.carpTailShadow.syncTail(state.dna.carpForm[0]);
        this.carpTailShadow.applyFrame(
          carpFrame,
          state.yaw,
          this.keyLight.position.x,
          this.keyLight.position.z,
          this.keyLight.position.y,
        );
      } else {
        this.carpTailShadow.group.visible = false;
      }

      // Hold figurine steady while the bamboo comb or clay brush is active so strokes align 1:1 with the pointer
      const sculptToolSteady = state.phase === 'style' && (state.carpEditing || state.combActive || Boolean(state.brushActive));
      const idleSway = sculptToolSteady ? 0 : Math.sin(timeSec * 1.9) * 0.055;
      this.figurinePivot.rotation.y = state.yaw + idleSway + awakened.turn;
      this.figurinePivot.rotation.x = state.pitch + accent.pitch;
      this.figurinePivot.rotation.z = sculptToolSteady ? 0 : Math.sin(timeSec * 1.3) * 0.024 + awakened.lean;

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
        const [rx, ry, rz] = computeScaledSocketRingPosition(
          targetSockAcc,
          this.activeSockets,
          clayScale,
        );
        this.socketRing.position.set(rx, ry, rz);
        if (targetSockAcc === 'sensu' || targetSockAcc === 'lantern') {
          this.socketRing.rotation.set(0, 0, 0);
        } else {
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

    this.updateSurfaceCursorAndComb(state);
    this.renderActivePipeline();
  }

  /** Returns true when the latest render frame raycasted a hit on the active clay mesh. */
  hasSurfaceHit(): boolean {
    return this.lastSurfaceHit;
  }

  /**
   * Raycast the figurine + equipped accessory at normalized canvas coordinates [0..1]
   * and return the clay part channel (`primary`, `accent`, `cream`, `blush`, `crimson`,
   * `jade`, `navy`, `charcoal`) tagged on the nearest hit clay mesh, or null if none.
   */
  pickClayChannelAt(nx: number, ny: number): ClayPartChannel | null {
    if (this.disposed || !this.activeMascotGroup) return null;
    this.camera.updateMatrixWorld();
    this.figurinePivot.updateMatrixWorld(true);
    this.scratchNdc.set(nx * 2 - 1, -(ny * 2 - 1));
    this.raycaster.setFromCamera(this.scratchNdc, this.camera);
    this.rayHits.length = 0;
    this.raycaster.intersectObject(this.activeMascotGroup, true, this.rayHits);
    if (this.activeAccessoryGroup) {
      this.raycaster.intersectObject(this.activeAccessoryGroup, true, this.rayHits);
    }
    this.rayHits.sort((a, b) => a.distance - b.distance);
    for (const hit of this.rayHits) {
      const mesh = hit.object as THREE.Mesh;
      if (!mesh.isMesh) continue;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const channel = mat?.userData?.clayChannel;
        if (isClayPartChannel(channel)) {
          return channel;
        }
      }
    }
    return null;
  }

  private updateSurfaceCursorAndComb(state: Scene3DState): void {
    const canRaycast =
      shouldPerformSurfaceRaycast(
        state.phase,
        state.combActive,
        state.pointerOver,
        Boolean(state.isOrbiting),
        Boolean(state.paintActive),
      ) && !state.dragPreviewAcc;

    let hit: THREE.Intersection | null = null;
    if (canRaycast) {
      this.camera.updateMatrixWorld();
      this.scratchNdc.set(state.pointerNx * 2 - 1, -(state.pointerNy * 2 - 1));
      this.raycaster.setFromCamera(this.scratchNdc, this.camera);
      this.rayHits.length = 0;

      if (state.phase === 'dye') {
        this.doughGroup.updateMatrixWorld(true);
        this.raycaster.intersectObject(this.doughMesh, false, this.rayHits);
      } else if (this.activeMascotGroup) {
        this.figurinePivot.updateMatrixWorld(true);
        this.raycaster.intersectObject(this.activeMascotGroup, true, this.rayHits);
        if (state.phase === 'style' && state.paintActive && this.activeAccessoryGroup) {
          this.raycaster.intersectObject(this.activeAccessoryGroup, true, this.rayHits);
          this.rayHits.sort((a, b) => a.distance - b.distance);
        }
      }

      if (this.rayHits.length > 0 && this.rayHits[0].face) {
        hit = this.rayHits[0];
      }
    }

    const reducedMotion = Boolean(state.reducedMotion);

    if (hit && hit.face) {
      this.lastSurfaceHit = true;

      // Compute accurate world-space normal (safe under non-uniform mascot scaling)
      this.scratchNormalMatrix.getNormalMatrix(hit.object.matrixWorld);
      this.scratchNormal
        .copy(hit.face.normal)
        .applyMatrix3(this.scratchNormalMatrix)
        .normalize();
      if (this.scratchNormal.dot(this.raycaster.ray.direction) > 0) {
        this.scratchNormal.negate();
      }

      // Position & align 3D reticle flush with curved clay surface
      const isDye = state.phase === 'dye';
      const isCombCarve = state.phase === 'style' && state.combActive;
      const isPaint = state.phase === 'style' && Boolean(state.paintActive) && !state.combActive;
      const normalOffset = isDye && state.pointerDown ? 0.008 : 0.018;
      this.scratchPos.copy(hit.point).addScaledVector(this.scratchNormal, normalOffset);
      this.scratchQuat.setFromUnitVectors(this.unitZ, this.scratchNormal);

      if (reducedMotion || !this.surfaceReticle.visible) {
        this.surfaceReticle.position.copy(this.scratchPos);
        this.surfaceReticle.quaternion.copy(this.scratchQuat);
      } else {
        this.surfaceReticle.position.lerp(this.scratchPos, 0.45);
        this.surfaceReticle.quaternion.slerp(this.scratchQuat, 0.45);
      }

      const targetScale = isDye
        ? state.pointerDown
          ? 0.76
          : Math.max(0.82, 1.08 - state.dentStrength * 0.24)
        : isCombCarve
          ? state.pointerDown
            ? 0.72
            : 0.88
          : state.pointerDown
            ? 0.84
            : 0.96;

      if (reducedMotion || !this.surfaceReticle.visible) {
        this.surfaceReticle.scale.setScalar(targetScale);
      } else {
        const nextScale =
          this.surfaceReticle.scale.x + (targetScale - this.surfaceReticle.scale.x) * 0.32;
        this.surfaceReticle.scale.setScalar(nextScale);
      }

      if (isDye) {
        this.reticleInnerMat.color.set('#C93B2B');
        this.reticleInnerMat.opacity = state.pointerDown ? 0.92 : 0.68;
        this.reticleOuterMat.opacity = state.pointerDown ? 0.96 : 0.86;
      } else if (isCombCarve) {
        this.reticleInnerMat.color.set('#F59E0B');
        this.reticleInnerMat.opacity = state.pointerDown ? 0.88 : 0.56;
        this.reticleOuterMat.opacity = 0.76;
      } else if (isPaint) {
        this.reticleInnerMat.color.set(state.paintSwatchHex ?? '#F59E0B');
        this.reticleInnerMat.opacity = state.pointerDown ? 0.95 : 0.85;
        this.reticleOuterMat.opacity = 0.94;
      } else {
        this.reticleInnerMat.color.set('#F59E0B');
        this.reticleInnerMat.opacity = state.pointerDown ? 0.92 : 0.75;
        this.reticleOuterMat.opacity = 0.9;
      }
      this.surfaceReticle.visible = true;
    } else {
      this.lastSurfaceHit = false;
      this.surfaceReticle.visible = false;
    }

    // Animate or park the reparented 3D bamboo comb
    if (state.phase === 'dye') {
      this.bambooCombGroup.visible = true;
      this.bambooCombGroup.position.copy(this.combRestPos);
      this.bambooCombGroup.quaternion.copy(this.combRestQuat);
      this.bambooCombGroup.scale.setScalar(1);
    } else if (state.phase === 'style' && state.combActive) {
      this.bambooCombGroup.visible = true;
      if (hit && hit.face) {
        const activeScale = 0.78;
        // Tooth tips sit at local y = -0.19; keep spine outside mascot core while pressing teeth lightly on drag
        const toothTipDist = 0.19 * activeScale;
        const hoverOrPressGap = state.pointerDown ? -0.015 : 0.085;
        this.scratchPos
          .copy(hit.point)
          .addScaledVector(this.scratchNormal, toothTipDist + hoverOrPressGap);

        this.scratchCamRight.setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
        this.scratchCamUp.setFromMatrixColumn(this.camera.matrixWorld, 1).normalize();
        computeCombOrientationBasis(
          this.scratchNormal,
          state.strokeDirX,
          state.strokeDirY,
          this.scratchCamRight,
          this.scratchCamUp,
          this.scratchBasisX,
          this.scratchBasisY,
          this.scratchBasisZ,
        );
        this.scratchMat4.makeBasis(this.scratchBasisX, this.scratchBasisY, this.scratchBasisZ);
        this.scratchQuat.setFromRotationMatrix(this.scratchMat4);
        // Subtle ergonomic rake tilt so spine & teeth stay clearly readable from camera
        this.scratchQuat.multiply(this.scratchRakeQuat);

        if (reducedMotion) {
          this.bambooCombGroup.position.copy(this.scratchPos);
          this.bambooCombGroup.quaternion.copy(this.scratchQuat);
          this.bambooCombGroup.scale.setScalar(activeScale);
        } else {
          this.bambooCombGroup.position.lerp(this.scratchPos, 0.3);
          this.bambooCombGroup.quaternion.slerp(this.scratchQuat, 0.26);
          const s =
            this.bambooCombGroup.scale.x + (activeScale - this.bambooCombGroup.scale.x) * 0.24;
          this.bambooCombGroup.scale.setScalar(s);
        }
      } else if (reducedMotion) {
        this.bambooCombGroup.position.copy(this.combRestPos);
        this.bambooCombGroup.quaternion.copy(this.combRestQuat);
        this.bambooCombGroup.scale.setScalar(1);
      } else {
        this.bambooCombGroup.position.lerp(this.combRestPos, 0.18);
        this.bambooCombGroup.quaternion.slerp(this.combRestQuat, 0.18);
        const s = this.bambooCombGroup.scale.x + (1 - this.bambooCombGroup.scale.x) * 0.18;
        this.bambooCombGroup.scale.setScalar(s);
      }
    } else {
      this.bambooCombGroup.visible = false;
      this.bambooCombGroup.position.copy(this.combRestPos);
      this.bambooCombGroup.quaternion.copy(this.combRestQuat);
      this.bambooCombGroup.scale.setScalar(1);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.carpAwakening.reset();
    this.carpTailShadow.dispose();
    this.activeClayMats?.dispose();
    for (const tex of Object.values(this.bgTextures)) tex?.dispose();
    this.particlePoints.material.map?.dispose();
    this.doughMat.dispose();
    disposeN8AOPassResources(this.n8aoPass);
    this.n8aoPass = null;
    this.composer?.dispose();
    this.composer = null;
    this.studioEnvRT?.dispose();
    this.studioEnvRT = null;
    this.pmremGenerator?.dispose();
    this.pmremGenerator = null;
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
    studioBaseId?: StudioBaseId;
    studioAccId?: StudioAccessoryId;
    partColors?: ClayPartColors;
    activeFinish?: StudioFinishId | null;
    sculptOps?: readonly ClaySculptOp[];
  } = {},
): HTMLCanvasElement | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const size = options.size ?? 320;

  try {
    if (!sharedOffscreenCanvas || !sharedOffscreenStudio || sharedOffscreenStudio.isContextLost()) {
      sharedOffscreenStudio?.dispose();
      sharedOffscreenCanvas = document.createElement('canvas');
      sharedOffscreenStudio = new ToHe3DStudio(sharedOffscreenCanvas, {
        alpha: true,
        preserveDrawingBuffer: false,
        qualityTier: 'desktop',
      });
    }
    sharedOffscreenStudio.resize(size, size, 1);

    // Optional transparent backdrop (used for AR Photo Booth & Postcard compositing!)
    const sceneRef = (sharedOffscreenStudio as unknown as {
      scene: THREE.Scene;
      tableGroup: THREE.Group;
      particlePoints: THREE.Points;
      carpTailShadow: CarpTailShadow;
      camera: THREE.PerspectiveCamera;
    });
    const prevTableVis = sceneRef.tableGroup.visible;
    const prevPartVis = sceneRef.particlePoints.visible;
    const prevShadowVis = sceneRef.carpTailShadow.group.visible;
    if (options.transparentBg) {
      sceneRef.tableGroup.visible = false;
      sceneRef.particlePoints.visible = false;
      sceneRef.carpTailShadow.group.visible = false;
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
        combActive: false,
        studioBaseId: options.studioBaseId,
        studioAccId: options.studioAccId,
        partColors: options.partColors,
        activeFinish: options.activeFinish,
        sculptOps: options.sculptOps ?? dna.ops,
        pointerNx: 0.5,
        pointerNy: 0.5,
        pointerOver: false,
        pointerDown: false,
        strokeDirX: 0,
        strokeDirY: 0,
        isOrbiting: false,
        reducedMotion: true,
      },
      0,
    );

    if (options.transparentBg) {
      // Re-render directly with ACESFilmicToneMapping and null background for crisp RGBA alpha cutout
      const prevBg = sceneRef.scene.background;
      const prevFog = sceneRef.scene.fog;
      const rendererRef = (sharedOffscreenStudio as unknown as { renderer: THREE.WebGLRenderer }).renderer;
      const prevToneMapping = rendererRef.toneMapping;
      sceneRef.scene.background = null;
      sceneRef.scene.fog = null;
      rendererRef.toneMapping = THREE.ACESFilmicToneMapping;
      rendererRef.setClearColor(0x000000, 0);
      rendererRef.render(sceneRef.scene, sceneRef.camera);
      rendererRef.toneMapping = prevToneMapping;
      sceneRef.scene.background = prevBg;
      sceneRef.scene.fog = prevFog;
      sceneRef.tableGroup.visible = prevTableVis;
      sceneRef.particlePoints.visible = prevPartVis;
      sceneRef.carpTailShadow.group.visible = prevShadowVis;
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
