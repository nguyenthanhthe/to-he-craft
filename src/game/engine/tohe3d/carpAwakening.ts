import * as THREE from 'three';
import type { CarpMark } from '../../../atelier/engine/carpForm';
import type { CraftPhase } from '@/game/engine/craftLoopEngine';
import type { StudioBaseId } from '@/studio/worldCatalog';

export const CARP_AWAKENING_DURATION = 6.0;
export const TAIL_WAG_DELAY = 0.22;
export const TAIL_WAG_DURATION = 0.85;
export const OPENING_WAG_START = 1.05;

export interface CarpAwakeningInput {
  figureId: StudioBaseId;
  hasCarpForm: boolean;
  phase: CraftPhase;
  glazed: boolean;
  reducedMotion: boolean;
  pointerDown: boolean;
  isOrbiting: boolean;
  yaw: number;
  toolBlocked: boolean;
  contextLost?: boolean;
  timeSec: number;
}

export interface CarpAwakeningFrame {
  active: boolean;
  progress: number;
  cameraDipY: number;
  cameraLookOffsetY: number;
  lightSweepX: number;
  lightSweepY: number;
  lightSweepZ: number;
  lightIntensityBoost: number;
  wagPhase: number;
  shadowVisible: boolean;
  shadowOpacity: number;
}

const IDLE_SHADOW_OPACITY = 0.26;
const YAW_INTERACT_THRESHOLD = 0.025; // Exceeds GameBenchCanvas idle settle drift (~0.011/frame at 30fps).

function zeroFrame(frame: CarpAwakeningFrame): CarpAwakeningFrame {
  frame.active = false;
  frame.progress = 0;
  frame.cameraDipY = 0;
  frame.cameraLookOffsetY = 0;
  frame.lightSweepX = 0;
  frame.lightSweepY = 0;
  frame.lightSweepZ = 0;
  frame.lightIntensityBoost = 0;
  frame.wagPhase = 0;
  frame.shadowVisible = false;
  frame.shadowOpacity = 0;
  return frame;
}

/**
 * Pure state machine and kinematics for Phase 4.3 carp awakening (<= 6.0s).
 * Reuses a single mutable frame object to avoid per-frame allocations.
 */
export class CarpAwakeningController {
  private activeFigure?: StudioBaseId;
  private prevHasCarpForm = false;
  private prevGlazed: boolean | undefined;
  private startedAt = -Infinity;
  private lastTimeSec = -Infinity;
  private pendingReplay = false;
  private wasInteracting = false;
  private hadInteraction = false;
  private lastYaw = 0;
  private lastMoveAt = -Infinity;
  private wagStartAt = -Infinity;
  private wagTriggeredForStop = false;
  private openingWagUsed = false;

  private readonly frame: CarpAwakeningFrame = {
    active: false,
    progress: 0,
    cameraDipY: 0,
    cameraLookOffsetY: 0,
    lightSweepX: 0,
    lightSweepY: 0,
    lightSweepZ: 0,
    lightIntensityBoost: 0,
    wagPhase: 0,
    shadowVisible: false,
    shadowOpacity: 0,
  };

  replay(): void {
    if (this.prevGlazed === true) {
      this.pendingReplay = true;
    }
  }

  reset(): void {
    this.startedAt = -Infinity;
    this.lastTimeSec = -Infinity;
    this.pendingReplay = false;
    this.wasInteracting = false;
    this.hadInteraction = false;
    this.lastMoveAt = -Infinity;
    this.wagStartAt = -Infinity;
    this.wagTriggeredForStop = false;
    this.openingWagUsed = false;
    zeroFrame(this.frame);
  }

  private clearRunState(yaw: number): void {
    this.wasInteracting = false;
    this.hadInteraction = false;
    this.lastYaw = yaw;
    this.lastMoveAt = -Infinity;
    this.wagStartAt = -Infinity;
    this.wagTriggeredForStop = false;
    this.openingWagUsed = false;
  }

  update(input: CarpAwakeningInput): CarpAwakeningFrame {
    const f = this.frame;
    const isCarpWithForm = input.figureId === 'carp' && input.hasCarpForm;

    if (input.contextLost) {
      this.reset();
      this.prevGlazed = undefined;
      return f;
    }

    // Switching figures or carp-form availability must not inherit an unfinished beat.
    if (this.activeFigure !== input.figureId || this.prevHasCarpForm !== input.hasCarpForm) {
      this.activeFigure = input.figureId;
      this.prevHasCarpForm = input.hasCarpForm;
      this.prevGlazed = undefined;
      this.reset();
      this.lastYaw = input.yaw;
    }

    // Never auto-play when loading a saved glazed keepsake on the first frame.
    if (this.prevGlazed === undefined) {
      this.prevGlazed = input.glazed;
      this.lastYaw = input.yaw;
    }

    const baseVisible = isCarpWithForm && input.glazed && input.phase === 'style';

    if (input.reducedMotion) {
      this.startedAt = -Infinity;
      this.lastTimeSec = -Infinity;
      this.pendingReplay = false;
      this.prevGlazed = input.glazed;
      this.lastYaw = input.yaw;
      zeroFrame(f);
      if (baseVisible) {
        f.shadowVisible = true;
        f.shadowOpacity = IDLE_SHADOW_OPACITY;
      }
      return f;
    }

    if (!baseVisible) {
      this.startedAt = -Infinity;
      this.lastTimeSec = -Infinity;
      this.pendingReplay = false;
      this.clearRunState(input.yaw);
      this.prevGlazed = input.glazed;
      return zeroFrame(f);
    }

    if (input.toolBlocked) {
      this.startedAt = -Infinity;
      this.lastTimeSec = -Infinity;
      this.pendingReplay = false;
      this.clearRunState(input.yaw);
      this.prevGlazed = input.glazed;
      zeroFrame(f);
      f.shadowVisible = true;
      f.shadowOpacity = IDLE_SHADOW_OPACITY;
      return f;
    }

    // Clamp time monotonically during an active beat to ignore tiny clock jitter.
    const now = this.startedAt > -Infinity ? Math.max(this.lastTimeSec, input.timeSec) : input.timeSec;
    this.lastTimeSec = now;

    if (this.prevGlazed === false || this.pendingReplay) {
      this.startedAt = now;
      this.lastTimeSec = now;
      this.pendingReplay = false;
      this.clearRunState(input.yaw);
    }
    this.prevGlazed = input.glazed;

    const elapsed = now - this.startedAt;
    if (!(elapsed >= 0 && elapsed < CARP_AWAKENING_DURATION)) {
      this.startedAt = -Infinity;
      this.lastTimeSec = -Infinity;
      this.clearRunState(input.yaw);
      zeroFrame(f);
      f.shadowVisible = true;
      f.shadowOpacity = IDLE_SHADOW_OPACITY;
      return f;
    }

    const progress = elapsed / CARP_AWAKENING_DURATION;
    const env = Math.sin(progress * Math.PI);
    const dipEnv = env ** 1.4;

    f.active = true;
    f.progress = progress;
    // Gentle dip that preserves generous top margin above the conical hat apex.
    f.cameraDipY = -0.10 * dipEnv;
    f.cameraLookOffsetY = 0.08 * dipEnv;
    f.lightSweepX = 2.4 * env * Math.sin(progress * Math.PI * 1.25);
    f.lightSweepY = -1.35 * env;
    f.lightSweepZ = -1.1 * env * Math.cos(progress * Math.PI);
    f.lightIntensityBoost = 0.22 * env;

    const interacting =
      input.pointerDown ||
      input.isOrbiting ||
      Math.abs(input.yaw - this.lastYaw) > YAW_INTERACT_THRESHOLD;
    this.lastYaw = input.yaw;

    if (interacting) {
      this.wagStartAt = -Infinity;
      this.hadInteraction = true;
      this.wasInteracting = true;
      this.wagTriggeredForStop = false;
      this.lastMoveAt = now;
    } else if (this.wasInteracting) {
      this.wasInteracting = false;
      this.lastMoveAt = now;
    }

    if (
      !interacting &&
      this.hadInteraction &&
      !this.wagTriggeredForStop &&
      now - this.lastMoveAt >= TAIL_WAG_DELAY
    ) {
      this.wagStartAt = this.lastMoveAt + TAIL_WAG_DELAY;
      this.wagTriggeredForStop = true;
    } else if (
      !interacting &&
      !this.hadInteraction &&
      !this.openingWagUsed &&
      elapsed >= OPENING_WAG_START
    ) {
      this.wagStartAt = this.startedAt + OPENING_WAG_START;
      this.openingWagUsed = true;
    }

    let wagPhase = 0;
    if (this.wagStartAt > -Infinity && !interacting) {
      const wt = (now - this.wagStartAt) / TAIL_WAG_DURATION;
      if (wt >= 0 && wt < 1) {
        const remaining = CARP_AWAKENING_DURATION - elapsed;
        const endFade = remaining < 0.35 ? Math.max(0, remaining / 0.35) : 1;
        wagPhase = Math.sin(wt * Math.PI * 2) * Math.sin(wt * Math.PI) * endFade;
      }
    }

    f.wagPhase = wagPhase;
    f.shadowVisible = true;
    f.shadowOpacity = IDLE_SHADOW_OPACITY + 0.14 * env;
    return f;
  }
}

const SEG_T = 14;
const SEG_W = 7;
const VERT_COUNT = (SEG_T + 1) * (SEG_W + 1);
const SHADOW_Y = -1.642;
const SHADOW_BASE_Z = 0.15;

function createLeafGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(VERT_COUNT * 3);
  const uvs = new Float32Array(VERT_COUNT * 2);
  const indices: number[] = [];

  let vi = 0;
  for (let it = 0; it <= SEG_T; it += 1) {
    const t = it / SEG_T;
    for (let iw = 0; iw <= SEG_W; iw += 1) {
      const w = iw / SEG_W;
      uvs[vi * 2] = t;
      uvs[vi * 2 + 1] = w;
      vi += 1;
    }
  }

  for (let it = 0; it < SEG_T; it += 1) {
    for (let iw = 0; iw < SEG_W; iw += 1) {
      const a = it * (SEG_W + 1) + iw;
      const b = a + 1;
      const c = a + (SEG_W + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Pre-allocated 2-leaf tail shadow projected flat onto the braided bamboo tray.
 * Derives its silhouette directly from `carpForm[0]` and deforms vertices in-place
 * with zero per-frame GPU allocations.
 */
export class CarpTailShadow {
  readonly group: THREE.Group;
  readonly leftMesh: THREE.Mesh;
  readonly rightMesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;
  private readonly opacityUniform = { value: 0 };
  private readonly baseLeft = new Float32Array(VERT_COUNT * 2);
  private readonly baseRight = new Float32Array(VERT_COUNT * 2);
  private readonly lastTail: [number, number, number, number] = [-1, -1, -1, -1];
  private lastWagPhase = NaN;
  private lastShiftX = NaN;
  private lastShiftZ = NaN;
  private lastYaw = NaN;
  private tailDirty = true;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'carp-tail-shadow';
    this.group.position.set(0, SHADOW_Y, SHADOW_BASE_Z);
    this.group.renderOrder = 2;
    this.group.visible = false;

    this.material = new THREE.ShaderMaterial({
      uniforms: { uOpacity: this.opacityUniform },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float rootFade = smoothstep(0.0, 0.16, vUv.x);
          float tipFade = 1.0 - smoothstep(0.76, 1.0, vUv.x);
          float sideFade = 1.0 - smoothstep(0.32, 0.5, abs(vUv.y - 0.5));
          float alpha = uOpacity * rootFade * tipFade * sideFade;
          gl_FragColor = vec4(0.263, 0.149, 0.078, alpha);
        }
      `,
    });

    this.leftMesh = new THREE.Mesh(createLeafGeometry(), this.material);
    this.leftMesh.name = 'carp-tail-shadow-left';
    this.leftMesh.frustumCulled = false;
    this.rightMesh = new THREE.Mesh(createLeafGeometry(), this.material);
    this.rightMesh.name = 'carp-tail-shadow-right';
    this.rightMesh.frustumCulled = false;

    this.group.add(this.leftMesh, this.rightMesh);
  }

  private fillLeafBase(base: Float32Array, side: -1 | 1, tail: CarpMark): void {
    const i = side === -1 ? 0 : 2;
    const reach = tail[i] / 100;
    const drop = tail[i + 1] / 100;
    const length = Math.max(0.001, Math.hypot(reach, drop));

    let vi = 0;
    for (let it = 0; it <= SEG_T; it += 1) {
      const t = it / SEG_T;
      const arc = Math.sin(t * Math.PI);
      const envelope = Math.sqrt(Math.max(0, arc)) * (0.68 + 0.68 * t);
      const breadth = Math.min(0.26, length * 0.44) * envelope * 1.35;
      // Flatten twin tail lobes distinctly onto tray XZ plane; collar anchored at (0, 0).
      // Centerline tangent is (side * reach, -drop); orthogonal normal is (drop, side * reach).
      const cx = side * (0.09 + reach * t * 1.32 + 0.06 * arc);
      const cz = -(drop * t * 1.32);
      const perpX = drop / length;
      const perpZ = (side * reach) / length;

      for (let iw = 0; iw <= SEG_W; iw += 1) {
        const w = (iw / SEG_W) * 2 - 1;
        const across = -w * breadth;
        base[vi * 2] = cx + across * perpX;
        base[vi * 2 + 1] = cz + across * perpZ;
        vi += 1;
      }
    }
  }

  syncTail(tail: CarpMark): void {
    if (
      this.lastTail[0] === tail[0] &&
      this.lastTail[1] === tail[1] &&
      this.lastTail[2] === tail[2] &&
      this.lastTail[3] === tail[3]
    ) {
      return;
    }
    this.lastTail[0] = tail[0];
    this.lastTail[1] = tail[1];
    this.lastTail[2] = tail[2];
    this.lastTail[3] = tail[3];
    this.fillLeafBase(this.baseLeft, -1, tail);
    this.fillLeafBase(this.baseRight, 1, tail);
    this.tailDirty = true;
  }

  private deformLeaf(
    mesh: THREE.Mesh,
    base: Float32Array,
    wagPhase: number,
    cosY: number,
    sinY: number,
    shiftX: number,
    shiftZ: number,
  ): void {
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    let vi = 0;
    for (let it = 0; it <= SEG_T; it += 1) {
      const t = it / SEG_T;
      // Keep the tail root strictly anchored at t=0; bend grows smoothly toward tip.
      const bend = wagPhase * 0.24 * t * t;
      const castX = shiftX * t;
      const castZ = shiftZ * t;
      for (let iw = 0; iw <= SEG_W; iw += 1) {
        // Keep both tail lobes clearly separated on the tray plane (no folding)
        // while shifting cast vector smoothly opposite keyLight.
        const lx = base[vi * 2] + bend;
        const lz = base[vi * 2 + 1];
        const rx = lx * cosY + lz * sinY;
        const rz = -lx * sinY + lz * cosY;
        arr[vi * 3] = rx + castX;
        arr[vi * 3 + 1] = 0;
        arr[vi * 3 + 2] = rz * 0.85 + castZ;
        vi += 1;
      }
    }
    pos.needsUpdate = true;
  }

  applyFrame(
    frame: CarpAwakeningFrame,
    yaw: number,
    keyLightX: number,
    keyLightZ: number,
    keyLightY = 5.0,
  ): void {
    this.group.visible = frame.shadowVisible;
    if (!frame.shadowVisible) return;

    this.opacityUniform.value = frame.shadowOpacity;

    // Directional shadow vector strictly opposite keyLight on the tray XZ plane.
    // Bounded so twin tail lobes remain readable on the woven bamboo tray.
    const safeY = Math.max(2.2, Math.abs(keyLightY));
    const shiftX = Math.max(-0.34, Math.min(0.34, (-keyLightX / safeY) * 0.32));
    const shiftZ = Math.max(-0.34, Math.min(0.34, (-keyLightZ / safeY) * 0.32));
    const rootLen = Math.max(0.001, Math.hypot(keyLightX, keyLightZ));
    this.group.position.set(
      (-keyLightX / rootLen) * 0.08,
      SHADOW_Y,
      SHADOW_BASE_Z + (-keyLightZ / rootLen) * 0.08,
    );
    this.group.rotation.set(0, 0, 0);

    if (
      this.tailDirty ||
      frame.wagPhase !== this.lastWagPhase ||
      shiftX !== this.lastShiftX ||
      shiftZ !== this.lastShiftZ ||
      yaw !== this.lastYaw
    ) {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      this.deformLeaf(this.leftMesh, this.baseLeft, frame.wagPhase, cosY, sinY, shiftX, shiftZ);
      this.deformLeaf(this.rightMesh, this.baseRight, frame.wagPhase, cosY, sinY, shiftX, shiftZ);
      this.lastWagPhase = frame.wagPhase;
      this.lastShiftX = shiftX;
      this.lastShiftZ = shiftZ;
      this.lastYaw = yaw;
      this.tailDirty = false;
    }
  }

  dispose(): void {
    this.leftMesh.geometry.dispose();
    this.rightMesh.geometry.dispose();
    this.material.dispose();
  }
}
