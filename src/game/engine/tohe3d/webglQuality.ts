/**
 * Adaptive WebGL quality tier detection and profile resolution for `ToHe3DStudio`.
 *
 * Mobile / coarse-pointer viewports use a capped pixel ratio (<= 1.25x) and a 1024x1024
 * PCF shadow map to cut backing-buffer fill rate by >60% and shadow texels by 75%
 * while preserving full 2x DPR + crisp 2048x2048 PCFSoftShadowMap studio shadows on desktop.
 */

export type WebGLQualityTier = 'desktop' | 'mobile';
export type WebGLShadowFilter = 'pcf-soft' | 'pcf';

export interface WebGLQualityProfile {
  tier: WebGLQualityTier;
  maxDpr: number;
  shadowMapSize: number;
  shadowFilter: WebGLShadowFilter;
  antialias: boolean;
  /** Enable full HDR EffectComposer (N8AO + Bloom + ACES ToneMapping + SMAA). */
  postProcessing: boolean;
  /** Enable N8AO screen-space crevice ambient occlusion inside the composer. */
  aoEnabled: boolean;
  /** N8AO hemisphere sample count (0 when disabled). */
  aoSamples: number;
  /** Compute N8AO at half resolution (false on desktop for sharp petal/scale crevices). */
  aoHalfRes: boolean;
}

export interface WebGLTierEnvironment {
  innerWidth?: number;
  coarsePointer?: boolean;
}

export const MOBILE_VIEWPORT_MAX_WIDTH = 768;

const DESKTOP_PROFILE: WebGLQualityProfile = {
  tier: 'desktop',
  maxDpr: 2,
  shadowMapSize: 2048,
  shadowFilter: 'pcf-soft',
  antialias: true,
  postProcessing: true,
  aoEnabled: true,
  aoSamples: 16,
  aoHalfRes: false,
};

const MOBILE_PROFILE: WebGLQualityProfile = {
  tier: 'mobile',
  maxDpr: 1.25,
  shadowMapSize: 1024,
  shadowFilter: 'pcf',
  antialias: true,
  postProcessing: false,
  aoEnabled: false,
  aoSamples: 0,
  aoHalfRes: true,
};

/**
 * Detect whether the current runtime should use the mobile WebGL quality tier.
 * Triggers on coarse pointers (touch-first phones/tablets) or narrow mobile viewports.
 */
export function detectWebGLQualityTier(env?: WebGLTierEnvironment): WebGLQualityTier {
  const coarsePointer =
    env?.coarsePointer ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false);
  if (coarsePointer) return 'mobile';

  const width =
    env?.innerWidth ?? (typeof window !== 'undefined' ? window.innerWidth : undefined);
  if (typeof width === 'number' && width > 0 && width <= MOBILE_VIEWPORT_MAX_WIDTH) {
    return 'mobile';
  }
  return 'desktop';
}

export function resolveWebGLQualityProfile(tier: WebGLQualityTier): WebGLQualityProfile {
  return tier === 'mobile' ? MOBILE_PROFILE : DESKTOP_PROFILE;
}

export function clampStudioDpr(rawDpr: number, profile: WebGLQualityProfile): number {
  const safeDpr = Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
  return Math.min(profile.maxDpr, Math.max(1, safeDpr));
}
