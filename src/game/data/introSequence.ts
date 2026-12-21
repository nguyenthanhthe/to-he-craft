/**
 * Four-shot silent craft intro sequence data & responsive framing rules.
 *
 * Reuses the four verified 1376x768 wordless Stitch frames (project 11673422221021147263)
 * compressed to optimized WebP assets under `public/game-art/intro/`.
 *
 * Framing rules:
 * - Landscape (16:9): full-bleed `object-cover` centered at `50% 50%` with gentle scale drift (1.03 -> 1.00).
 * - Portrait (9:16): per-shot `object-position` and gentle pan so dough hands (Shot 2) and
 *   hero + flanking figurines (Shot 4) remain legible without edge bleed.
 * - Reduced motion: instant still cuts (`duration: 0`), `scale: 1`, fixed focal `object-position`.
 */

export interface IntroShotSpec {
  readonly id: 'knead' | 'mix' | 'shape' | 'lineup';
  readonly stitchNodeId: string;
  readonly src: string;
  /** Accessible screen-reader-only description of the craft beat (never rendered visibly). */
  readonly srDescription: string;
  /** Hold duration in milliseconds before advancing to the next shot or cutting to the workshop. */
  readonly durationMs: number;
  /** Reduced-motion hold duration in milliseconds for clean still cuts. */
  readonly reducedDurationMs: number;
  /** Portrait (9:16) framing coordinates so key craft subjects are never clipped. */
  readonly portrait: {
    readonly fromObjectPosition: string;
    readonly toObjectPosition: string;
    readonly reducedObjectPosition: string;
  };
}

export interface ResolvedIntroShotFraming {
  readonly initialScale: number;
  readonly animateScale: number;
  readonly initialObjectPosition: string;
  readonly animateObjectPosition: string;
  readonly crossfadeSeconds: number;
  readonly motionDurationSeconds: number;
}

export const INTRO_CROSSFADE_SECONDS = 0.38;
export const INTRO_CROSSFADE_EASE = [0.22, 1, 0.36, 1] as const;
export const INTRO_SCALE_FROM = 1.03;
export const INTRO_SCALE_TO = 1.0;
export const INTRO_LANDSCAPE_OBJECT_POSITION = '50% 50%';

export const INTRO_SHOTS: readonly IntroShotSpec[] = [
  {
    id: 'knead',
    stitchNodeId: 'node_700842365930949819',
    src: '/game-art/intro/shot-01-knead.webp',
    srDescription: 'Shot 1 of 4: Hands kneading vermilion rice dough on a woven bamboo mat.',
    durationMs: 1750,
    reducedDurationMs: 1400,
    portrait: {
      fromObjectPosition: '50% 52%',
      toObjectPosition: '50% 50%',
      reducedObjectPosition: '50% 52%',
    },
  },
  {
    id: 'mix',
    stitchNodeId: 'node_1264216364103986761',
    src: '/game-art/intro/shot-02-mix.webp',
    srDescription: 'Shot 2 of 4: Artisan hands arranging red, yellow, green, and white rice dough.',
    durationMs: 1850,
    reducedDurationMs: 1400,
    portrait: {
      // Pans smoothly across the center dough bowl from the left hand to the right hand so hands stay legible on 9:16.
      fromObjectPosition: '38% 58%',
      toObjectPosition: '60% 58%',
      reducedObjectPosition: '60% 58%',
    },
  },
  {
    id: 'shape',
    stitchNodeId: 'node_14729264261852086023',
    src: '/game-art/intro/shot-03-shape.webp',
    srDescription: 'Shot 3 of 4: Shaping a rice-dough figurine onto a bamboo stick with a wooden tool.',
    durationMs: 1750,
    reducedDurationMs: 1400,
    portrait: {
      fromObjectPosition: '50% 44%',
      toObjectPosition: '50% 48%',
      reducedObjectPosition: '50% 46%',
    },
  },
  {
    id: 'lineup',
    stitchNodeId: 'node_4578360609347000567',
    src: '/game-art/intro/shot-04-lineup.webp',
    srDescription: 'Shot 4 of 4: Finished lineup of colorful Tò He figurines standing on bamboo sticks.',
    durationMs: 1950,
    reducedDurationMs: 1500,
    portrait: {
      // Pans gently across the center red hero figurine and flanking folk figures on 9:16.
      fromObjectPosition: '42% 52%',
      toObjectPosition: '58% 52%',
      reducedObjectPosition: '52% 52%',
    },
  },
] as const;

export function getIntroShotFraming(
  shot: IntroShotSpec,
  isPortrait: boolean,
  prefersReduced: boolean,
): ResolvedIntroShotFraming {
  if (prefersReduced) {
    const pos = isPortrait ? shot.portrait.reducedObjectPosition : INTRO_LANDSCAPE_OBJECT_POSITION;
    return {
      initialScale: 1,
      animateScale: 1,
      initialObjectPosition: pos,
      animateObjectPosition: pos,
      crossfadeSeconds: 0,
      motionDurationSeconds: 0,
    };
  }

  return {
    initialScale: INTRO_SCALE_FROM,
    animateScale: INTRO_SCALE_TO,
    initialObjectPosition: isPortrait ? shot.portrait.fromObjectPosition : INTRO_LANDSCAPE_OBJECT_POSITION,
    animateObjectPosition: isPortrait ? shot.portrait.toObjectPosition : INTRO_LANDSCAPE_OBJECT_POSITION,
    crossfadeSeconds: INTRO_CROSSFADE_SECONDS,
    motionDurationSeconds: shot.durationMs / 1000,
  };
}
