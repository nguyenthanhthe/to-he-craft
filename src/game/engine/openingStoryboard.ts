/**
 * Deterministic 7.2-second Real-Time 3D Stall Opening Storyboard (`openingStoryboard.ts`).
 *
 * Four-shot camera & staging sequence that opens Tò He Craft inside the single persistent
 * `ToHe3DStudio` canvas and hands the final frame directly to interactive Order 1
 * (`ord-carp-sunset`, `phase = 'dye'`, camera `(0, 3.25, 4.45)` -> lookAt `(0, -1.18, 0)`).
 *
 * Pure math module (no DOM / Three.js side effects) for deterministic unit tests and
 * smooth 60fps desktop / >=30fps mobile evaluation.
 */

export const OPENING_DURATION_SEC = 7.2;
export const OPENING_HUD_REVEAL_SEC = 6.2;
export const OPENING_SKIP_EASE_SEC = 0.25;

export const OPENING_SHOT_BOUNDARIES = [0, 1.8, 3.6, 5.4, 7.2] as const;

export type OpeningShotId = 1 | 2 | 3 | 4;

export interface OpeningCameraPose {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

export interface OpeningFrameState {
  /** Clamped timeline position in seconds (0..7.2). */
  t: number;
  /** Active storyboard shot (1..4). */
  shot: OpeningShotId;
  /** Real-time camera position & lookAt target. */
  camera: OpeningCameraPose;
  /** Show the wooden stall dough bench (rice dough, bamboo comb, skewer & whistle). */
  showDoughBench: boolean;
  /** Show the rim-lit Order 1 carp silhouette preview on its bamboo skewer. */
  showCarpSilhouette: boolean;
  /** 0..1 visibility/scale factor for the Shot 3 carp silhouette reveal & dissolve. */
  carpOpacity: number;
  /** Vertical lift offset (world units, 0..0.35) for the Shot 3 carp silhouette. */
  carpLiftY: number;
  /** Y-axis rotation in radians (0..25 deg) for the Shot 3 carp silhouette. */
  carpYawRad: number;
  /** Gentle marbling swirl angle on the rice dough during Shot 1. */
  doughSwirlAngle: number;
  /** 0..1 marbling intensity on the rice dough (peaks in Shot 1, clears before Order 1). */
  doughMarbleMix: number;
  /** Subtle hand-knead squash-and-stretch impulse in Shot 2 (0..1). */
  doughKneadPulse: number;
  /** Subtle tilt angle (radians) on the resting bamboo skewer in Shot 2. */
  skewerTiltRad: number;
  /** Extra warm rim-light intensity boost during Shot 3 carp silhouette. */
  rimBoost: number;
  /** 0..1 opacity for Order 1 guest prompt & dye palette HUD fade-in (6.2s..7.2s). */
  hudOpacity: number;
  /** True once t >= 7.2s and interactive Order 1 input is unlocked. */
  interactive: boolean;
  /** True when prefers-reduced-motion: reduce is active. */
  reducedMotion: boolean;
}

/** Exact interactive Order 1 `dye` camera preset matching `ToHe3DScene.ts`. */
export const ORDER1_DYE_CAMERA_POSE: OpeningCameraPose = {
  pos: [0.0, 3.25, 4.45],
  lookAt: [0.0, -1.18, 0.0],
};

/** Hero elevation framing matching `ToHe3DScene.ts` sculpt/style framing. */
export const HERO_CARP_CAMERA_POSE: OpeningCameraPose = {
  pos: [0.0, 1.15, 5.75],
  lookAt: [0.0, 0.05, 0.0],
};

/** Static hero composition for `prefers-reduced-motion: reduce`. */
export const REDUCED_MOTION_HERO_POSE: OpeningCameraPose = {
  pos: [0.0, 1.65, 5.85],
  lookAt: [0.0, -0.22, 0.0],
};

const SHOT1_START_POS: [number, number, number] = [-1.4, 1.55, 3.6];
const SHOT1_END_POS: [number, number, number] = [-0.6, 1.75, 3.85];
const SHOT1_LOOK: [number, number, number] = [0.0, -0.85, 0.2];

const SHOT2_END_POS: [number, number, number] = [1.15, 2.15, 3.95];
const SHOT2_END_LOOK: [number, number, number] = [0.15, -0.95, 0.0];

const MAX_CARP_TURN_RAD = (25 * Math.PI) / 180;

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return a + (b - a) * t;
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** Smooth cubic ease-in-out. */
export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Smooth cubic ease-out. */
export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Evaluate the deterministic storyboard frame at `elapsedSec` (0..7.2s).
 * Under `reducedMotion = true`, returns a single static hero frame showing the
 * stall, dye bowls, woven bamboo tray, rice dough, skewer, and carp silhouette
 * with zero camera sweep, zero dough oscillation, and zero floating motes.
 */
export function evaluateOpeningFrame(
  elapsedSec: number,
  reducedMotion: boolean,
): OpeningFrameState {
  if (reducedMotion) {
    return {
      t: 0,
      shot: 3,
      camera: {
        pos: [...REDUCED_MOTION_HERO_POSE.pos],
        lookAt: [...REDUCED_MOTION_HERO_POSE.lookAt],
      },
      showDoughBench: true,
      showCarpSilhouette: true,
      carpOpacity: 1,
      carpLiftY: 0.2,
      carpYawRad: 0.22,
      doughSwirlAngle: 0,
      doughMarbleMix: 26,
      doughKneadPulse: 0,
      skewerTiltRad: 0,
      rimBoost: 0.75,
      hudOpacity: 0,
      interactive: false,
      reducedMotion: true,
    };
  }

  const t = Math.max(0, Math.min(OPENING_DURATION_SEC, elapsedSec));

  // Shot 1 (0.0s .. 1.8s): Color and rice dough
  if (t < 1.8) {
    const u = easeInOutCubic(t / 1.8);
    return {
      t,
      shot: 1,
      camera: {
        pos: lerpVec3(SHOT1_START_POS, SHOT1_END_POS, u),
        lookAt: [...SHOT1_LOOK],
      },
      showDoughBench: true,
      showCarpSilhouette: false,
      carpOpacity: 0,
      carpLiftY: 0,
      carpYawRad: 0,
      doughSwirlAngle: u * 2.4,
      doughMarbleMix: lerp(18, 38, u),
      doughKneadPulse: 0,
      skewerTiltRad: 0,
      rimBoost: 0,
      hudOpacity: 0,
      interactive: false,
      reducedMotion: false,
    };
  }

  // Shot 2 (1.8s .. 3.6s): Bamboo tray, comb, and stick
  if (t < 3.6) {
    const rawU = (t - 1.8) / 1.8;
    const u = easeInOutCubic(rawU);
    // Single organic hand-knead squash-and-stretch pulse peaking mid-shot
    const kneadPulse = Math.sin(rawU * Math.PI);
    const skewerTilt = Math.sin(rawU * Math.PI) * 0.16;
    return {
      t,
      shot: 2,
      camera: {
        pos: lerpVec3(SHOT1_END_POS, SHOT2_END_POS, u),
        lookAt: lerpVec3(SHOT1_LOOK, SHOT2_END_LOOK, u),
      },
      showDoughBench: true,
      showCarpSilhouette: false,
      carpOpacity: 0,
      carpLiftY: 0,
      carpYawRad: 0,
      doughSwirlAngle: 2.4 + u * 0.6,
      doughMarbleMix: lerp(38, 22, u),
      doughKneadPulse: kneadPulse,
      skewerTiltRad: skewerTilt,
      rimBoost: 0,
      hudOpacity: 0,
      interactive: false,
      reducedMotion: false,
    };
  }

  // Shot 3 (3.6s .. 5.4s): Rim-lit 3D carp silhouette
  if (t < 5.4) {
    const rawU = (t - 3.6) / 1.8;
    // Pull back cleanly into hero framing during first 0.45s of Shot 3
    const camU = easeInOutCubic(clamp01(rawU / 0.25));
    const camPos = lerpVec3(SHOT2_END_POS, HERO_CARP_CAMERA_POSE.pos, camU);
    const camLook = lerpVec3(SHOT2_END_LOOK, HERO_CARP_CAMERA_POSE.lookAt, camU);

    // Carp rises 0.35 units, turns 25 degrees, then dissolves softly back into raw dough
    const fadeIn = easeOutCubic(clamp01(rawU / 0.2));
    const fadeOut = 1 - easeInOutCubic(clamp01((rawU - 0.72) / 0.28));
    const carpOpacity = clamp01(Math.min(fadeIn, fadeOut));
    const carpLiftY = easeOutCubic(clamp01(rawU / 0.72)) * 0.35;
    const carpYawRad = easeInOutCubic(rawU) * MAX_CARP_TURN_RAD;

    return {
      t,
      shot: 3,
      camera: {
        pos: camPos,
        lookAt: camLook,
      },
      showDoughBench: rawU >= 0.68,
      showCarpSilhouette: carpOpacity > 0.01,
      carpOpacity,
      carpLiftY,
      carpYawRad,
      doughSwirlAngle: 0,
      doughMarbleMix: 0,
      doughKneadPulse: 0,
      skewerTiltRad: 0,
      rimBoost: carpOpacity * 0.95,
      hudOpacity: 0,
      interactive: false,
      reducedMotion: false,
    };
  }

  // Shot 4 (5.4s .. 7.2s): Direct handoff to Order 1 dye bench
  const rawU = clamp01((t - 5.4) / 1.8);
  const u = easeInOutCubic(rawU);
  const hudU =
    t < OPENING_HUD_REVEAL_SEC
      ? 0
      : easeOutCubic(clamp01((t - OPENING_HUD_REVEAL_SEC) / (OPENING_DURATION_SEC - OPENING_HUD_REVEAL_SEC)));

  return {
    t,
    shot: 4,
    camera: {
      pos: lerpVec3(HERO_CARP_CAMERA_POSE.pos, ORDER1_DYE_CAMERA_POSE.pos, u),
      lookAt: lerpVec3(HERO_CARP_CAMERA_POSE.lookAt, ORDER1_DYE_CAMERA_POSE.lookAt, u),
    },
    showDoughBench: true,
    showCarpSilhouette: false,
    carpOpacity: 0,
    carpLiftY: 0,
    carpYawRad: 0,
    doughSwirlAngle: 0,
    doughMarbleMix: 0,
    doughKneadPulse: 0,
    skewerTiltRad: 0,
    rimBoost: 0,
    hudOpacity: hudU,
    interactive: t >= OPENING_DURATION_SEC,
    reducedMotion: false,
  };
}

/**
 * Evaluate the 250 ms smooth camera handoff triggered by `Play` or `Skip`
 * (or 0 ms instant snap under `reducedMotion = true`).
 */
export function evaluateSkipEase(
  fromPose: OpeningCameraPose,
  elapsedSec: number,
  reducedMotion: boolean,
): { camera: OpeningCameraPose; done: boolean } {
  if (reducedMotion || elapsedSec >= OPENING_SKIP_EASE_SEC) {
    return {
      camera: {
        pos: [...ORDER1_DYE_CAMERA_POSE.pos],
        lookAt: [...ORDER1_DYE_CAMERA_POSE.lookAt],
      },
      done: true,
    };
  }
  const u = easeOutCubic(clamp01(elapsedSec / OPENING_SKIP_EASE_SEC));
  return {
    camera: {
      pos: lerpVec3(fromPose.pos, ORDER1_DYE_CAMERA_POSE.pos, u),
      lookAt: lerpVec3(fromPose.lookAt, ORDER1_DYE_CAMERA_POSE.lookAt, u),
    },
    done: false,
  };
}
