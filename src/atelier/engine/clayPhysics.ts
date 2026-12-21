/**
 * Pure zero-allocation 2.5D soft-body clay physics simulation, fixed-pool particle engine,
 * 16-point tactile pointer dust trail, and elastic `snapPop` squash-and-stretch spring.
 * Runs outside React state at 60fps with strict fixed-timestep clamping (dt <= 0.033s).
 */

export const CLAY_NODE_COUNT = 16;
export const PARTICLE_POOL_SIZE = 64;
export const TRAIL_POINT_COUNT = 16;
export const MAX_DT_SEC = 0.033;

export interface ClayNode {
  angle: number;
  radius: number;
  restRadius: number;
  radialVel: number;
}

export type ClayParticleKind = 'flour' | 'sparkle' | 'petal' | 'ribbon' | 'note';

export interface ClayParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: ClayParticleKind;
  rotation: number;
  rotVel: number;
}

/** Pre-allocated normalized (0..1 canvas space) pointer dust trail node — zero GC allocations. */
export interface PointerTrailPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
  radius: number;
}

export interface ClaySimState {
  nodes: ClayNode[];
  particles: ClayParticle[];
  particleCursor: number;
  trail: PointerTrailPoint[];
  trailCursor: number;
  swirlAngle: number;
  swirlVel: number;
  kneadProgress: number;
  centerX: number;
  centerY: number;
  centerVx: number;
  centerVy: number;
  bouncePhase: number;
  bounceAmp: number;
  /** Elastic squash-and-stretch spring displacement for Step 3 / Free part switches. */
  snapScale: number;
  snapVel: number;
  lastSquishIntensity: number;
}

const SPRING_STIFFNESS = 76;
const NEIGHBOR_COUPLING = 28;
const RADIAL_DAMPING = 7.4;
const CENTER_STIFFNESS = 68;
const CENTER_DAMPING = 9.5;
const SNAP_STIFFNESS = 195;
const SNAP_DAMPING = 14.5;
const MIN_RADIUS = 0.56;
const MAX_RADIUS = 1.48;
const PLASTIC_YIELD_THRESHOLD = 0.045;
const PLASTIC_YIELD_RATE = 4.5;
const MIN_REST_RADIUS = 0.72;
const MAX_REST_RADIUS = 1.28;

function clampKneadProgress(progress: number): number {
  return Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
}

export function createClaySim(kneadProgress = 0): ClaySimState {
  const nodes: ClayNode[] = Array.from({ length: CLAY_NODE_COUNT }, (_, i) => ({
    angle: (i / CLAY_NODE_COUNT) * Math.PI * 2,
    radius: 1,
    restRadius: 1,
    radialVel: 0,
  }));

  const particles: ClayParticle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 3,
    life: 0,
    maxLife: 0.6,
    color: '#FFFDF8',
    kind: 'flour',
    rotation: 0,
    rotVel: 0,
  }));

  const trail: PointerTrailPoint[] = Array.from({ length: TRAIL_POINT_COUNT }, () => ({
    x: 0,
    y: 0,
    life: 0,
    maxLife: 0.32,
    color: '#FFFDF8',
    radius: 6,
  }));

  return {
    nodes,
    particles,
    particleCursor: 0,
    trail,
    trailCursor: 0,
    swirlAngle: 0,
    swirlVel: 0,
    kneadProgress: clampKneadProgress(kneadProgress),
    centerX: 0,
    centerY: 0,
    centerVx: 0,
    centerVy: 0,
    bouncePhase: 0,
    bounceAmp: 0,
    snapScale: 0,
    snapVel: 0,
    lastSquishIntensity: 0,
  };
}

export function resetClaySim(sim: ClaySimState, kneadProgress = 0): void {
  for (let i = 0; i < sim.nodes.length; i += 1) {
    sim.nodes[i].radius = 1;
    sim.nodes[i].restRadius = 1;
    sim.nodes[i].radialVel = 0;
  }
  for (let i = 0; i < sim.particles.length; i += 1) {
    sim.particles[i].life = 0;
  }
  for (let i = 0; i < sim.trail.length; i += 1) {
    sim.trail[i].life = 0;
  }
  sim.trailCursor = 0;
  sim.swirlAngle = 0;
  sim.swirlVel = 0;
  sim.kneadProgress = clampKneadProgress(kneadProgress);
  sim.centerX = 0;
  sim.centerY = 0;
  sim.centerVx = 0;
  sim.centerVy = 0;
  sim.bouncePhase = 0;
  sim.bounceAmp = 0;
  sim.snapScale = 0;
  sim.snapVel = 0;
  sim.lastSquishIntensity = 0;
}

function emitParticle(
  sim: ClaySimState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  color: string,
  kind: ClayParticleKind,
  rotation = 0,
  rotVel = 0,
): void {
  const idx = sim.particleCursor % PARTICLE_POOL_SIZE;
  sim.particleCursor = (idx + 1) % PARTICLE_POOL_SIZE;
  const p = sim.particles[idx];
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.life = maxLife;
  p.maxLife = maxLife;
  p.color = color;
  p.kind = kind;
  p.rotation = rotation;
  p.rotVel = rotVel;
}

/**
 * Push a tactile pointer dust sample into the fixed 16-point ring buffer (zero allocations).
 * Coordinates `(normX, normY)` are normalized `0..1` relative to the clay bench canvas.
 */
export function pushPointerTrail(
  sim: ClaySimState,
  rawNormX: number,
  rawNormY: number,
  color = '#FFFDF8',
  radius = 6.5,
  maxLife = 0.34,
): void {
  if (!Number.isFinite(rawNormX) || !Number.isFinite(rawNormY)) return;
  const idx = sim.trailCursor % TRAIL_POINT_COUNT;
  sim.trailCursor = (idx + 1) % TRAIL_POINT_COUNT;
  const pt = sim.trail[idx];
  pt.x = Math.max(0, Math.min(1, rawNormX));
  pt.y = Math.max(0, Math.min(1, rawNormY));
  pt.color = color;
  pt.radius = Number.isFinite(radius) ? Math.max(2, Math.min(18, radius)) : 6.5;
  const safeLife = Number.isFinite(maxLife) && maxLife > 0.05 ? Math.min(1, maxLife) : 0.34;
  pt.life = safeLife;
  pt.maxLife = safeLife;
}

/**
 * Trigger an elastic squash-and-stretch clay spring impulse whenever the player switches
 * folk base, expression, or cultural accessory in Step 3 / Free Atelier.
 */
export function triggerClaySnapPop(sim: ClaySimState, rawImpulse = 3.1): void {
  const impulse = Number.isFinite(rawImpulse)
    ? Math.max(-5, Math.min(5, rawImpulse))
    : 3.1;
  sim.snapScale = Math.max(-0.24, Math.min(0.24, sim.snapScale - impulse * 0.032));
  sim.snapVel = Math.max(-6.5, Math.min(6.5, sim.snapVel + impulse));
  sim.bounceAmp = Math.min(1, Math.max(sim.bounceAmp, 0.36));
}

/**
 * Apply tactile pointer drag / press impulse in normalized blob coordinates
 * where `(0, 0)` is clay center and `1.0` is base clay radius.
 */
export function applyPointerImpulse(
  sim: ClaySimState,
  rawNx: number,
  rawNy: number,
  rawVx: number,
  rawVy: number,
  accentHex = '#FFFDF8',
): void {
  const nx = Number.isFinite(rawNx) ? Math.max(-2, Math.min(2, rawNx)) : 0;
  const ny = Number.isFinite(rawNy) ? Math.max(-2, Math.min(2, rawNy)) : 0;
  const vx = Number.isFinite(rawVx) ? Math.max(-14, Math.min(14, rawVx)) : 0;
  const vy = Number.isFinite(rawVy) ? Math.max(-14, Math.min(14, rawVy)) : 0;

  const speed = Math.hypot(vx, vy);
  const pointerAngle = Math.atan2(ny, nx);
  const dist = Math.hypot(nx, ny);

  // Even a zero-velocity tap creates a soft satisfying dough dimple without NaN.
  const isTap = speed < 0.08;
  const pushStrength = isTap ? 1.55 : Math.min(4.8, 0.9 + speed * 0.48);

  // Tangential cross-product drives dough swirl direction naturally.
  const cross = nx * vy - ny * vx;
  const swirlImpulse = isTap ? 1.4 : Math.max(-7.5, Math.min(7.5, cross * 1.15 + Math.sign(vx || 1) * speed * 0.25));
  sim.swirlVel = Math.max(-11, Math.min(11, sim.swirlVel + swirlImpulse));

  // Center nudge for soft weight shift
  sim.centerVx = Math.max(-3.5, Math.min(3.5, sim.centerVx + vx * 0.08));
  sim.centerVy = Math.max(-3.5, Math.min(3.5, sim.centerVy + vy * 0.08));

  for (let i = 0; i < CLAY_NODE_COUNT; i += 1) {
    const node = sim.nodes[i];
    const diff = Math.atan2(
      Math.sin(node.angle - pointerAngle),
      Math.cos(node.angle - pointerAngle),
    );
    const alignment = Math.cos(diff);
    const bulge = Math.cos(diff * 2);

    if (dist < 0.45) {
      // Pressing center squashes clay outward evenly like pressing dough with palm
      node.radialVel += (0.55 + 0.35 * bulge) * pushStrength;
    } else {
      // Side kneading indents contact face while bulging orthogonal faces (volume conservation)
      const indent = alignment > 0.35 ? -alignment * pushStrength * 0.95 : 0;
      const sideBulge = -bulge * pushStrength * 0.42;
      node.radialVel += indent + sideBulge;
    }
    node.radialVel = Math.max(-10, Math.min(10, node.radialVel));
  }

  const progressGain = isTap ? 0.055 : Math.min(0.085, 0.012 + speed * 0.0085);
  sim.kneadProgress = Math.min(1, sim.kneadProgress + progressGain);
  sim.bounceAmp = Math.min(1, sim.bounceAmp + (isTap ? 0.28 : 0.16));
  sim.lastSquishIntensity = Math.min(1, Math.max(0.2, speed * 0.18 + (isTap ? 0.35 : 0)));

  // Emit subtle rice-flour specks near pointer
  const count = isTap ? 3 : 2;
  for (let k = 0; k < count; k += 1) {
    const jitterAngle = pointerAngle + (k - 0.5) * 1.1 + sim.swirlAngle * 0.4;
    const sp = 0.45 + (k + 1) * 0.35;
    emitParticle(
      sim,
      nx * 0.85,
      ny * 0.85,
      Math.cos(jitterAngle) * sp + vx * 0.08,
      Math.sin(jitterAngle) * sp - 0.35 + vy * 0.08,
      2.6 + (k % 2) * 1.6,
      0.42 + k * 0.12,
      k === 0 ? '#FFFDF8' : accentHex,
      k === 0 ? 'flour' : 'sparkle',
    );
  }
}

/**
 * Accessible 1-tap Auto-Knead burst for elementary children who tap instead of dragging.
 * 6 taps reliably converge `kneadProgress` to `1.0` with lively visual squish.
 */
export function applyAutoKneadBurst(sim: ClaySimState, accentHex = '#FDBA74'): void {
  const phase = sim.swirlAngle * 1.3 + sim.kneadProgress * Math.PI * 3;
  for (let i = 0; i < CLAY_NODE_COUNT; i += 1) {
    const node = sim.nodes[i];
    const wave = Math.sin(node.angle * 2 + phase) * 3.1 + Math.cos(node.angle * 3 - phase) * 1.2;
    node.radialVel = Math.max(-9, Math.min(9, node.radialVel + wave));
  }
  sim.swirlVel = Math.min(10, sim.swirlVel + 4.8);
  sim.kneadProgress = Math.min(1, sim.kneadProgress + 0.185);
  sim.bounceAmp = 0.85;
  sim.lastSquishIntensity = 0.72;

  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2 + phase;
    emitParticle(
      sim,
      Math.cos(a) * 0.78,
      Math.sin(a) * 0.78,
      Math.cos(a) * 1.15,
      Math.sin(a) * 1.15 - 0.3,
      3.2 + (k % 2) * 1.5,
      0.58,
      k % 2 === 0 ? '#FFFDF8' : accentHex,
      k % 2 === 0 ? 'flour' : 'sparkle',
    );
  }
}

/**
 * Spawn celebratory floating lotus-petal & golden-ribbon confetti bursts plus
 * tiny musical notes (`♪`) rising from the crimson "tò te" whistle without growing the pool.
 */
export function spawnCelebrationBurst(
  sim: ClaySimState,
  primaryHex: string,
  accentHex: string,
): void {
  const petalPalette = ['#F472B6', '#FB7185', '#FDA4AF', '#FFFDF8', primaryHex];
  const ribbonPalette = ['#EAB308', '#FACC15', '#E11D48', '#1D4ED8', '#10B981', accentHex];

  // 1. Floating lotus-petal burst (14 sculpted petals drifting outward & gently down)
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.18;
    const speed = 0.95 + (i % 4) * 0.32;
    emitParticle(
      sim,
      Math.cos(a) * 0.22,
      Math.sin(a) * 0.18 - 0.18,
      Math.cos(a) * speed,
      Math.sin(a) * speed - 0.78,
      8.0 + (i % 3) * 2.0,
      1.2 + (i % 4) * 0.2,
      petalPalette[i % petalPalette.length],
      'petal',
      a,
      (i % 2 === 0 ? 1 : -1) * (2.2 + (i % 3) * 0.9),
    );
  }

  // 2. Fluttering golden-ribbon confetti streamers (14 ribbons)
  for (let i = 0; i < 14; i += 1) {
    const a = -Math.PI * 0.92 + (i / 13) * Math.PI * 0.84;
    const speed = 1.2 + (i % 5) * 0.32;
    emitParticle(
      sim,
      Math.cos(a) * 0.16,
      -0.25 + (i % 3) * 0.06,
      Math.cos(a) * speed * 1.15,
      Math.sin(a) * speed - 0.45,
      6.8 + (i % 3) * 1.7,
      1.15 + (i % 4) * 0.18,
      ribbonPalette[i % ribbonPalette.length],
      'ribbon',
      i * 0.55,
      (i % 2 === 0 ? 1 : -1) * (3.6 + (i % 3) * 1.1),
    );
  }

  // 3. 4-point craft star sparkles (8 sparkles)
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    emitParticle(
      sim,
      Math.cos(a) * 0.28,
      Math.sin(a) * 0.22 - 0.14,
      Math.cos(a) * 1.25,
      Math.sin(a) * 1.1 - 0.55,
      4.4 + (i % 2) * 1.8,
      0.85 + (i % 3) * 0.16,
      i % 2 === 0 ? '#FACC15' : '#FFFDF8',
      'sparkle',
    );
  }

  // 4. Tiny rising musical notes (`♪`) floating up from the flanks of the crimson "tò te" whistle
  // (`y = 0.78` aligns 1:1 with `getFigurineLayout().whistleY = bodyCy + unit * 0.78`)
  for (let i = 0; i < 6; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const lane = i % 3;
    const startX = side * (0.24 + lane * 0.1);
    const startY = 0.76 + (i % 2) * 0.06;
    emitParticle(
      sim,
      startX,
      startY,
      side * (0.28 + lane * 0.14),
      -0.84 - lane * 0.2,
      8.5 + (i % 2) * 2.2,
      1.25 + lane * 0.18,
      i % 2 === 0 ? '#E11D48' : '#D97706',
      'note',
      side * 0.16,
      side * 0.32,
    );
  }

  sim.bounceAmp = 1;
  triggerClaySnapPop(sim, 3.4);
}

/**
 * Advance soft-body spring-mass ring, snapPop spring, trail buffer, and particle pool
 * by clamped fixed timestep `dt <= 0.033s`.
 */
export function stepClaySim(sim: ClaySimState, rawDtSec: number): void {
  const dt = Number.isFinite(rawDtSec) && rawDtSec > 0 ? Math.min(rawDtSec, MAX_DT_SEC) : 0.016;

  // Two substeps guarantee unconditionally smooth spring stability even at dt = 0.033
  const subDt = dt * 0.5;
  const yieldStep = Math.min(1, PLASTIC_YIELD_RATE * subDt);
  for (let step = 0; step < 2; step += 1) {
    let meanRadius = 0;
    let meanRestRadius = 0;
    for (let i = 0; i < CLAY_NODE_COUNT; i += 1) {
      const node = sim.nodes[i];
      const prev = sim.nodes[(i - 1 + CLAY_NODE_COUNT) % CLAY_NODE_COUNT];
      const next = sim.nodes[(i + 1) % CLAY_NODE_COUNT];

      const strain = node.radius - node.restRadius;
      const prevStrain = prev.radius - prev.restRadius;
      const nextStrain = next.radius - next.restRadius;

      const springForce = -strain * SPRING_STIFFNESS;
      const neighborForce = ((prevStrain + nextStrain) * 0.5 - strain) * NEIGHBOR_COUPLING;
      const dampingForce = -node.radialVel * RADIAL_DAMPING;

      node.radialVel += (springForce + neighborForce + dampingForce) * subDt;
      node.radialVel = Math.max(-12, Math.min(12, node.radialVel));
      node.radius += node.radialVel * subDt;
      node.radius = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, node.radius));

      // Plastic yield: when deformation exceeds threshold, shift restRadius partially toward radius
      const nextStrainVal = node.radius - node.restRadius;
      if (Math.abs(nextStrainVal) > PLASTIC_YIELD_THRESHOLD) {
        const excess = nextStrainVal - Math.sign(nextStrainVal) * PLASTIC_YIELD_THRESHOLD;
        node.restRadius = Math.max(
          MIN_REST_RADIUS,
          Math.min(MAX_REST_RADIUS, node.restRadius + excess * yieldStep),
        );
      }

      meanRadius += node.radius;
      meanRestRadius += node.restRadius;
    }

    // Preserve average rest radius near 1.0 for incompressible plastic dough
    const restNorm = (1 - meanRestRadius / CLAY_NODE_COUNT) * 0.35;
    let normalizedMeanRest = 0;
    for (let i = 0; i < CLAY_NODE_COUNT; i += 1) {
      sim.nodes[i].restRadius = Math.max(
        MIN_REST_RADIUS,
        Math.min(MAX_REST_RADIUS, sim.nodes[i].restRadius + restNorm),
      );
      normalizedMeanRest += sim.nodes[i].restRadius;
    }

    // Gentle area/volume conservation pull toward plastic rest mean so dough settles cleanly
    const areaCorrection = (normalizedMeanRest / CLAY_NODE_COUNT - meanRadius / CLAY_NODE_COUNT) * 0.25;
    for (let i = 0; i < CLAY_NODE_COUNT; i += 1) {
      sim.nodes[i].radius = Math.max(
        MIN_RADIUS,
        Math.min(MAX_RADIUS, sim.nodes[i].radius + areaCorrection),
      );
    }

    // Center elastic rebound
    sim.centerVx += (-sim.centerX * CENTER_STIFFNESS - sim.centerVx * CENTER_DAMPING) * subDt;
    sim.centerVy += (-sim.centerY * CENTER_STIFFNESS - sim.centerVy * CENTER_DAMPING) * subDt;
    sim.centerX = Math.max(-0.28, Math.min(0.28, sim.centerX + sim.centerVx * subDt));
    sim.centerY = Math.max(-0.28, Math.min(0.28, sim.centerY + sim.centerVy * subDt));

    // Elastic snapPop squash-and-stretch spring
    sim.snapVel += (-sim.snapScale * SNAP_STIFFNESS - sim.snapVel * SNAP_DAMPING) * subDt;
    sim.snapVel = Math.max(-10, Math.min(10, sim.snapVel));
    sim.snapScale = Math.max(-0.32, Math.min(0.35, sim.snapScale + sim.snapVel * subDt));
  }

  sim.swirlAngle += sim.swirlVel * dt;
  sim.swirlVel *= Math.exp(-3.4 * dt);

  sim.bouncePhase += dt * 7.5;
  sim.bounceAmp *= Math.exp(-4.2 * dt);

  for (let i = 0; i < TRAIL_POINT_COUNT; i += 1) {
    const t = sim.trail[i];
    if (t.life > 0) {
      t.life = Math.max(0, t.life - dt);
    }
  }

  for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
    const p = sim.particles[i];
    if (p.life <= 0) continue;
    p.life = Math.max(0, p.life - dt);
    p.rotation += p.rotVel * dt;

    if (p.kind === 'note') {
      // Musical notes float gently upward with playful sinusoidal sway
      p.x += (p.vx + Math.sin(p.life * 6.5 + p.rotation * 3) * 0.24) * dt;
      p.y += p.vy * dt;
      p.vy -= 0.28 * dt;
      p.vx *= Math.exp(-1.5 * dt);
    } else if (p.kind === 'petal' || p.kind === 'ribbon') {
      // Lotus petals & golden ribbons flutter softly with air resistance
      p.x += (p.vx + Math.sin(p.rotation * 1.8) * 0.28) * dt;
      p.y += p.vy * dt;
      p.vy += 0.72 * dt;
      p.vx *= Math.exp(-2.1 * dt);
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'sparkle' ? 1.8 : 0.85) * dt;
      p.vx *= Math.exp(-1.9 * dt);
    }
  }
}

/** Return true while clay soft-body motion, bounce, snapPop, trail, swirl, or particles are active. */
export function isClaySimActive(sim: ClaySimState): boolean {
  if (
    sim.bounceAmp > 0.008 ||
    Math.abs(sim.snapScale) > 0.004 ||
    Math.abs(sim.snapVel) > 0.02 ||
    Math.abs(sim.swirlVel) > 0.03 ||
    Math.abs(sim.centerX) > 0.005 ||
    Math.abs(sim.centerY) > 0.005 ||
    Math.abs(sim.centerVx) > 0.01 ||
    Math.abs(sim.centerVy) > 0.01
  ) {
    return true;
  }
  for (let i = 0; i < sim.nodes.length; i += 1) {
    const n = sim.nodes[i];
    if (Math.abs(n.radius - n.restRadius) > 0.005 || Math.abs(n.radialVel) > 0.01) {
      return true;
    }
  }
  for (let i = 0; i < sim.trail.length; i += 1) {
    if (sim.trail[i].life > 0) return true;
  }
  for (let i = 0; i < sim.particles.length; i += 1) {
    if (sim.particles[i].life > 0) return true;
  }
  return false;
}

export interface FlickLaunchState {
  offset: number;
  vel: number;
}

/**
 * Launch velocity scaled to canvas height so flick-to-plant clears any desktop/4K canvas
 * cleanly in ~0.35s without asymptotically stalling off-screen.
 */
export function startFlickLaunch(canvasHeight: number): FlickLaunchState {
  const safeH = Number.isFinite(canvasHeight) && canvasHeight > 0 ? canvasHeight : 480;
  return {
    offset: 0,
    vel: -Math.max(2200, safeH * 3.8),
  };
}

/** Advance flick-to-plant offset and reset to `{0, 0}` on completion; returns `true` on reset frame. */
export function stepFlickLaunch(
  state: FlickLaunchState,
  rawDtSec: number,
  canvasHeight: number,
): boolean {
  if (state.vel === 0 && state.offset === 0) return false;
  const dt = Number.isFinite(rawDtSec) && rawDtSec > 0 ? Math.min(rawDtSec, MAX_DT_SEC) : 0.016;
  const safeH = Number.isFinite(canvasHeight) && canvasHeight > 0 ? canvasHeight : 480;
  state.offset += state.vel * dt;
  state.vel *= Math.exp(-1.1 * dt);
  if (Math.abs(state.offset) >= safeH * 1.1 || Math.abs(state.vel) < 40) {
    state.offset = 0;
    state.vel = 0;
    return true;
  }
  return false;
}
