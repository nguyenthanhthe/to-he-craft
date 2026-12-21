/**
 * Pure Deterministic Craft Loop Engine (`craftLoopEngine.ts`) for Tò He Craft.
 *
 * Framework-free, zero React/DOM dependencies — imported directly by both UI
 * components and Node unit tests (`npm run test`).
 *
 * Covers:
 *  - 4-phase craft progression (`dye -> sculpt -> style -> serve`)
 *  - 12 curated Festival Day orders across Morning (`clear`), Golden Hour (`story`),
 *    and Lantern Night (`master`) atmospheres
 *  - Starter & fast-unlocking rare mascots + Ceramic Glaze progression
 *  - Smoothness-aware kneading evaluator (accessibility-friendly, rewards real swirling)
 *  - 2-stroke tactile sculpting mini-game state machine
 *  - Craft delivery scoring, coin tips, artisan rank ladder, and unlock resolution
 *  - 60-second Festival Rush combo, Fever, and time-bonus evaluator
 *  - Deterministic UTC Daily Festival Order generator
 */
import {
  FOLK_BASE_IDS,
  type AccessoryId,
  type FigurineDNA,
  type FolkBaseId,
  type PolitenessTier,
} from '@/atelier/engine/figurineDna';
import { getRecipeKey, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { GameOrderPreset } from '@/game/data/lexicon';

export type CraftPhase = 'dye' | 'sculpt' | 'style' | 'serve';
export type FestivalTimeOfDay = 'morning' | 'golden' | 'lantern';
export type KneadQuality = 'good' | 'silky' | 'master';
export type SculptQuality = 'good' | 'great' | 'masterpiece';
export type ArtisanRankId = 'apprentice' | 'crafter' | 'artisan' | 'grandmaster';
export type ClueTier = 'clear' | 'story' | 'master';

export interface FestivalOrderSpec extends GameOrderPreset {
  id: string;
  index: number;
  timeOfDay: FestivalTimeOfDay;
  clueTier: ClueTier;
  baseCoins: number;
  targetP1: PigmentId;
  targetP2: PigmentId;
  targetBase: FolkBaseId;
  targetAcc: Exclude<AccessoryId, 'none'>;
  role: 'peer' | 'elder';
  targetTier: PolitenessTier;
  clueKey: string;
}

export interface MascotUnlockRule {
  baseId: FolkBaseId;
  unlockCoins: number;
  unlockOrders: number;
}

/** 6 joyful folk mascots available immediately from the player's very first order. */
export const STARTER_MASCOTS: readonly FolkBaseId[] = [
  'carp',
  'lotus',
  'dragon',
  'cat',
  'dragonfly',
  'rabbit',
] as const;

/**
 * 4 rare festival mascots with fast, rewarding unlock cadence
 * (1/2/3/4 completed orders OR 50/110/170/230 coins).
 */
export const UNLOCKABLE_MASCOTS: readonly MascotUnlockRule[] = [
  { baseId: 'phoenix', unlockCoins: 50, unlockOrders: 1 },
  { baseId: 'buffalo', unlockCoins: 110, unlockOrders: 2 },
  { baseId: 'teu', unlockCoins: 170, unlockOrders: 3 },
  { baseId: 'monkey', unlockCoins: 230, unlockOrders: 4 },
] as const;

export const GLAZE_UNLOCK_COINS = 150;
export const GLAZE_UNLOCK_ORDERS = 3;

export const KNEAD_READY_THRESHOLD = 80;
export const SCULPT_TOTAL_STEPS = 2 as const;
export const SCULPT_MIN_ACCURACY = 0.4;
export const SCULPT_TAP_ASSIST_ACCURACY = 0.78;

export const RUSH_INITIAL_SECONDS = 60;
export const RUSH_FEVER_THRESHOLD = 3;

export const ARTISAN_RANK_THRESHOLDS: readonly { rank: ArtisanRankId; minCoins: number }[] = [
  { rank: 'apprentice', minCoins: 0 },
  { rank: 'crafter', minCoins: 120 },
  { rank: 'artisan', minCoins: 300 },
  { rank: 'grandmaster', minCoins: 600 },
] as const;

/**
 * 12 curated orders spanning a full Vietnamese Folk Festival Day:
 *  - Orders 0..3: Morning (`clear` clues), starter mascots, friendly/elder mix
 *  - Orders 4..7: Golden Hour (`story` clues), narrative cultural tier
 *  - Orders 8..11: Lantern Night (`master` clues), grand festival finale with rich tips
 */
export const FESTIVAL_ORDERS: readonly FestivalOrderSpec[] = [
  // Morning (0..3) — Clear visual recipes with starter mascots
  {
    id: 'ord-carp-sunset',
    index: 0,
    timeOfDay: 'morning',
    clueTier: 'clear',
    baseCoins: 40,
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBase: 'carp',
    targetAcc: 'nonla',
    role: 'peer',
    targetTier: 'friendly',
    clueKey: 'ord-carp-sunset',
  },
  {
    id: 'ord-lotus-pink',
    index: 1,
    timeOfDay: 'morning',
    clueTier: 'clear',
    baseCoins: 45,
    targetP1: 'gac',
    targetP2: 'rice',
    targetBase: 'lotus',
    targetAcc: 'sensu',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-lotus-pink',
  },
  {
    id: 'ord-dragon-bamboo',
    index: 2,
    timeOfDay: 'morning',
    clueTier: 'clear',
    baseCoins: 45,
    targetP1: 'cham',
    targetP2: 'hoe',
    targetBase: 'dragon',
    targetAcc: 'lantern',
    role: 'peer',
    targetTier: 'friendly',
    clueKey: 'ord-dragon-bamboo',
  },
  {
    id: 'ord-cat-purple',
    index: 3,
    timeOfDay: 'morning',
    clueTier: 'clear',
    baseCoins: 50,
    targetP1: 'gac',
    targetP2: 'cham',
    targetBase: 'cat',
    targetAcc: 'hanbok',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-cat-purple',
  },

  // Golden Hour (4..7) — Playful cultural story clues
  {
    id: 'ord-dragonfly-jade',
    index: 4,
    timeOfDay: 'golden',
    clueTier: 'story',
    baseCoins: 55,
    targetP1: 'cham',
    targetP2: 'rice',
    targetBase: 'dragonfly',
    targetAcc: 'beret',
    role: 'peer',
    targetTier: 'friendly',
    clueKey: 'ord-dragonfly-jade',
  },
  {
    id: 'ord-rabbit-gold',
    index: 5,
    timeOfDay: 'golden',
    clueTier: 'story',
    baseCoins: 55,
    targetP1: 'hoe',
    targetP2: 'rice',
    targetBase: 'rabbit',
    targetAcc: 'ushanka',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-rabbit-gold',
  },
  {
    id: 'ord-phoenix-gold',
    index: 6,
    timeOfDay: 'golden',
    clueTier: 'story',
    baseCoins: 60,
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBase: 'phoenix',
    targetAcc: 'lantern',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-phoenix-gold',
  },
  {
    id: 'ord-buffalo-harvest',
    index: 7,
    timeOfDay: 'golden',
    clueTier: 'story',
    baseCoins: 60,
    targetP1: 'hoe',
    targetP2: 'rice',
    targetBase: 'buffalo',
    targetAcc: 'nonla',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-buffalo-harvest',
  },

  // Lantern Night (8..11) — Grand festival master finale orders
  {
    id: 'ord-teu-festive',
    index: 8,
    timeOfDay: 'lantern',
    clueTier: 'master',
    baseCoins: 65,
    targetP1: 'gac',
    targetP2: 'rice',
    targetBase: 'teu',
    targetAcc: 'nonla',
    role: 'peer',
    targetTier: 'friendly',
    clueKey: 'ord-teu-festive',
  },
  {
    id: 'ord-monkey-hero',
    index: 9,
    timeOfDay: 'lantern',
    clueTier: 'master',
    baseCoins: 70,
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBase: 'monkey',
    targetAcc: 'sensu',
    role: 'peer',
    targetTier: 'friendly',
    clueKey: 'ord-monkey-hero',
  },
  {
    id: 'ord-dragon-lantern',
    index: 10,
    timeOfDay: 'lantern',
    clueTier: 'master',
    baseCoins: 75,
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBase: 'dragon',
    targetAcc: 'lantern',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-dragon-lantern',
  },
  {
    id: 'ord-phoenix-finale',
    index: 11,
    timeOfDay: 'lantern',
    clueTier: 'master',
    baseCoins: 85,
    targetP1: 'gac',
    targetP2: 'cham',
    targetBase: 'phoenix',
    targetAcc: 'hanbok',
    role: 'elder',
    targetTier: 'respectful',
    clueKey: 'ord-phoenix-finale',
  },
] as const;

export interface KneadMetrics {
  totalArc: number;
  smoothArc: number;
  reversals: number;
  usedAutoAssist: boolean;
}

export interface KneadEvaluation {
  quality: KneadQuality;
  smoothnessPct: number;
  bonusCoins: number;
  readyToSculpt: boolean;
}

export function createInitialKneadMetrics(): KneadMetrics {
  return {
    totalArc: 0,
    smoothArc: 0,
    reversals: 0,
    usedAutoAssist: false,
  };
}

export function getKneadBonusCoins(quality: KneadQuality): number {
  if (quality === 'master') return 20;
  if (quality === 'silky') return 10;
  return 0;
}

/**
 * Evaluate kneading quality and Sculpt unlock readiness.
 * Requires `mixPct >= 80` (or explicit Auto-Assist fill to 100%) to unlock Sculpt.
 * Accessibility Auto-Assist is never penalized (`'good'`), while real smooth swirling
 * earns `'silky'` (+10 coins) or `'master'` (+20 coins).
 */
export function evaluateKneadQuality(
  metrics: KneadMetrics,
  mixPct: number,
): KneadEvaluation {
  const safeMix = Number.isFinite(mixPct) ? Math.max(0, Math.min(100, mixPct)) : 0;
  const safeTotal = Number.isFinite(metrics.totalArc) ? Math.max(0, metrics.totalArc) : 0;
  const safeSmooth = Number.isFinite(metrics.smoothArc)
    ? Math.max(0, Math.min(safeTotal, metrics.smoothArc))
    : 0;
  const safeReversals = Number.isFinite(metrics.reversals)
    ? Math.max(0, Math.floor(metrics.reversals))
    : 0;

  const readyToSculpt = safeMix >= KNEAD_READY_THRESHOLD;

  const rawRatio = safeTotal > 1e-4 ? safeSmooth / safeTotal : 0;
  const reversalPenalty = Math.min(0.35, Math.max(0, safeReversals - 2) * 0.05);
  const adjustedRatio = Math.max(0, Math.min(1, rawRatio - reversalPenalty));

  const smoothnessPct = metrics.usedAutoAssist
    ? safeTotal > 1e-4
      ? Math.round(adjustedRatio * 100)
      : readyToSculpt
        ? 70
        : 0
    : Math.round(adjustedRatio * 100);

  if (!readyToSculpt || metrics.usedAutoAssist) {
    return {
      quality: 'good',
      smoothnessPct,
      bonusCoins: 0,
      readyToSculpt,
    };
  }

  let quality: KneadQuality = 'good';
  if (smoothnessPct >= 85 && safeReversals <= 2 && safeTotal >= 0.5) {
    quality = 'master';
  } else if (smoothnessPct >= 65 && safeTotal >= 0.25) {
    quality = 'silky';
  }

  return {
    quality,
    smoothnessPct,
    bonusCoins: getKneadBonusCoins(quality),
    readyToSculpt,
  };
}

export interface SculptChallengeState {
  baseId: FolkBaseId;
  stepIndex: 0 | 1 | 2;
  completed: boolean;
  accuracies: number[];
  quality: SculptQuality;
  /** Real-time 3D silhouette match percentage (0..100). */
  shapeMatchPct?: number;
}

export interface SculptStrokeResult {
  next: SculptChallengeState;
  stepJustCompleted: boolean;
  finishedNow: boolean;
  bonusCoins: number;
}

export function getSculptBonusCoins(quality: SculptQuality): number {
  if (quality === 'masterpiece') return 20;
  if (quality === 'great') return 10;
  return 0;
}

function classifySculptQuality(accuracies: readonly number[]): SculptQuality {
  if (accuracies.length === 0) return 'good';
  const sum = accuracies.reduce((acc, v) => acc + v, 0);
  const avg = sum / accuracies.length;
  if (avg >= 0.85) return 'masterpiece';
  if (avg >= 0.68) return 'great';
  return 'good';
}

export function createSculptChallenge(baseId: FolkBaseId): SculptChallengeState {
  return {
    baseId,
    stepIndex: 0,
    completed: false,
    accuracies: [],
    quality: 'good',
    shapeMatchPct: 0,
  };
}

/**
 * Advance the 2-stroke tactile sculpting mini-game state machine.
 * Supports both real pointer gesture accuracy (`0.4..1.0`) and accessible tap-assist (`0.78`).
 */
export function recordSculptStroke(
  state: SculptChallengeState,
  accuracy01: number,
): SculptStrokeResult {
  if (state.completed || state.stepIndex >= SCULPT_TOTAL_STEPS) {
    return {
      next: state,
      stepJustCompleted: false,
      finishedNow: false,
      bonusCoins: 0,
    };
  }

  const clampedAcc = Number.isFinite(accuracy01)
    ? Math.max(0, Math.min(1, accuracy01))
    : 0;

  if (clampedAcc < SCULPT_MIN_ACCURACY) {
    return {
      next: state,
      stepJustCompleted: false,
      finishedNow: false,
      bonusCoins: 0,
    };
  }

  const nextAccuracies = [...state.accuracies, clampedAcc];
  const nextStepIndex = Math.min(SCULPT_TOTAL_STEPS, state.stepIndex + 1) as 0 | 1 | 2;
  const finishedNow = nextStepIndex >= SCULPT_TOTAL_STEPS;
  const quality = classifySculptQuality(nextAccuracies);

  const next: SculptChallengeState = {
    baseId: state.baseId,
    stepIndex: nextStepIndex,
    completed: finishedNow,
    accuracies: nextAccuracies,
    quality,
    shapeMatchPct: finishedNow ? 100 : Math.max(state.shapeMatchPct ?? 0, nextStepIndex * 50),
  };

  return {
    next,
    stepJustCompleted: true,
    finishedNow,
    bonusCoins: finishedNow ? getSculptBonusCoins(quality) : 0,
  };
}

/**
 * Update sculpting progress from a real-time 3D shape-similarity evaluation against
 * the target mascot silhouette. Unlocks milestone step 1 at `matchScore01 >= 0.38`
 * and completes Phase 2 once `matchScore01 >= completeThreshold` (default `0.72`).
 */
export function recordSculptShapeMatch(
  state: SculptChallengeState,
  matchScore01: number,
  accuracy01: number,
  options?: { completeThreshold?: number; halfwayThreshold?: number; usedTapAssist?: boolean },
): SculptStrokeResult {
  if (state.completed) {
    return {
      next: state,
      stepJustCompleted: false,
      finishedNow: false,
      bonusCoins: 0,
    };
  }

  const completeThreshold = options?.completeThreshold ?? 0.72;
  const halfwayThreshold = options?.halfwayThreshold ?? 0.38;
  const clampedMatch = Number.isFinite(matchScore01) ? Math.max(0, Math.min(1, matchScore01)) : 0;
  const shapeMatchPct = Math.round(clampedMatch * 100);
  const effectiveAcc = options?.usedTapAssist
    ? SCULPT_TAP_ASSIST_ACCURACY
    : Number.isFinite(accuracy01)
      ? Math.max(SCULPT_MIN_ACCURACY, Math.min(1, accuracy01))
      : SCULPT_MIN_ACCURACY;

  if (clampedMatch >= completeThreshold) {
    const nextAccuracies = [...state.accuracies, effectiveAcc];
    const quality = classifySculptQuality(nextAccuracies);
    const next: SculptChallengeState = {
      baseId: state.baseId,
      stepIndex: SCULPT_TOTAL_STEPS,
      completed: true,
      accuracies: nextAccuracies,
      quality,
      shapeMatchPct: Math.max(shapeMatchPct, Math.round(completeThreshold * 100)),
    };
    return {
      next,
      stepJustCompleted: true,
      finishedNow: true,
      bonusCoins: getSculptBonusCoins(quality),
    };
  }

  if (state.stepIndex === 0 && clampedMatch >= halfwayThreshold) {
    const nextAccuracies = [...state.accuracies, effectiveAcc];
    const next: SculptChallengeState = {
      baseId: state.baseId,
      stepIndex: 1,
      completed: false,
      accuracies: nextAccuracies,
      quality: classifySculptQuality(nextAccuracies),
      shapeMatchPct,
    };
    return {
      next,
      stepJustCompleted: true,
      finishedNow: false,
      bonusCoins: 0,
    };
  }

  return {
    next: {
      ...state,
      shapeMatchPct,
    },
    stepJustCompleted: false,
    finishedNow: false,
    bonusCoins: 0,
  };
}

export function getArtisanRank(coins: number): ArtisanRankId {
  const safeCoins = Number.isFinite(coins) ? Math.max(0, coins) : 0;
  let current: ArtisanRankId = 'apprentice';
  for (const tier of ARTISAN_RANK_THRESHOLDS) {
    if (safeCoins >= tier.minCoins) {
      current = tier.rank;
    }
  }
  return current;
}

export function isGlazeUnlockedForProgress(
  coins: number,
  completedCount: number,
): boolean {
  const safeCoins = Number.isFinite(coins) ? Math.max(0, coins) : 0;
  const safeCount = Number.isFinite(completedCount) ? Math.max(0, Math.floor(completedCount)) : 0;
  return safeCoins >= GLAZE_UNLOCK_COINS || safeCount >= GLAZE_UNLOCK_ORDERS;
}

export function getUnlockedMascotsForProgress(
  coins: number,
  completedCount: number,
  existing: readonly FolkBaseId[] = STARTER_MASCOTS,
): FolkBaseId[] {
  const safeCoins = Number.isFinite(coins) ? Math.max(0, coins) : 0;
  const safeCount = Number.isFinite(completedCount) ? Math.max(0, Math.floor(completedCount)) : 0;
  const unlockedSet = new Set<FolkBaseId>(STARTER_MASCOTS);

  for (const id of existing) {
    if ((FOLK_BASE_IDS as readonly string[]).includes(id)) {
      unlockedSet.add(id);
    }
  }

  for (const rule of UNLOCKABLE_MASCOTS) {
    if (safeCoins >= rule.unlockCoins || safeCount >= rule.unlockOrders) {
      unlockedSet.add(rule.baseId);
    }
  }

  return FOLK_BASE_IDS.filter((id) => unlockedSet.has(id));
}

export function getTimeOfDayForOrder(
  orderIdx: number,
  override: 'auto' | FestivalTimeOfDay = 'auto',
): FestivalTimeOfDay {
  if (override !== 'auto') return override;
  const safeIdx = Number.isFinite(orderIdx) ? Math.floor(orderIdx) : 0;
  const len = FESTIVAL_ORDERS.length;
  const wrapped = ((safeIdx % len) + len) % len;
  return FESTIVAL_ORDERS[wrapped].timeOfDay;
}

export interface CraftDeliveryInput {
  order: FestivalOrderSpec;
  dna: FigurineDNA;
  pickedTier: PolitenessTier;
  kneadQuality: KneadQuality;
  sculptQuality: SculptQuality;
  voiceBadge: boolean;
  currentStreak: number;
  completedOrderCount: number;
  currentCoins: number;
  elapsedSec: number;
  existingUnlockedMascots?: readonly FolkBaseId[];
  alreadyUnlockedGlaze?: boolean;
}

export interface CraftDeliveryResult {
  registerMatched: boolean;
  colorMatched: boolean;
  baseMatched: boolean;
  accMatched: boolean;
  stars: 1 | 2 | 3;
  baseCoins: number;
  kneadBonusCoins: number;
  sculptBonusCoins: number;
  carveBonus: number;
  speedTipCoins: number;
  streakBonusCoins: number;
  voiceBonusCoins: number;
  totalCoinsEarned: number;
  nextCoins: number;
  nextStreak: number;
  previousRank: ArtisanRankId;
  newRank: ArtisanRankId;
  rankedUp: boolean;
  newlyUnlockedMascots: FolkBaseId[];
  unlockedMascots: FolkBaseId[];
  glazeJustUnlocked: boolean;
  glazeUnlocked: boolean;
}

function computeSpeedTip(elapsedSec: number): number {
  const safeSec = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 999;
  if (safeSec <= 25) return 15;
  if (safeSec <= 45) return 10;
  if (safeSec <= 70) return 5;
  return 0;
}

/**
 * Evaluate a finished Tò He delivery: recipe match, politeness register, craft quality tips,
 * streak/voice/carving bonuses, artisan rank promotion, and newly unlocked mascots/glaze.
 */
export function evaluateCraftDelivery(input: CraftDeliveryInput): CraftDeliveryResult {
  const { order, dna, pickedTier } = input;

  const safeCoins = Number.isFinite(input.currentCoins)
    ? Math.max(0, Math.round(input.currentCoins))
    : 0;
  const safeStreak = Number.isFinite(input.currentStreak)
    ? Math.max(0, Math.floor(input.currentStreak))
    : 0;
  const safeCompletedCount = Number.isFinite(input.completedOrderCount)
    ? Math.max(0, Math.floor(input.completedOrderCount))
    : 0;

  const registerMatched = pickedTier === order.targetTier;
  const colorMatched =
    getRecipeKey(dna.p1, dna.p2) === getRecipeKey(order.targetP1, order.targetP2);
  const baseMatched = dna.baseId === order.targetBase;
  const accMatched = dna.accId === order.targetAcc;

  const previousRank = getArtisanRank(safeCoins);
  const prevUnlocked = getUnlockedMascotsForProgress(
    safeCoins,
    safeCompletedCount,
    input.existingUnlockedMascots ?? STARTER_MASCOTS,
  );
  const prevGlaze =
    input.alreadyUnlockedGlaze ??
    isGlazeUnlockedForProgress(safeCoins, safeCompletedCount);

  if (!registerMatched) {
    return {
      registerMatched: false,
      colorMatched,
      baseMatched,
      accMatched,
      stars: 1,
      baseCoins: 0,
      kneadBonusCoins: 0,
      sculptBonusCoins: 0,
      carveBonus: 0,
      speedTipCoins: 0,
      streakBonusCoins: 0,
      voiceBonusCoins: 0,
      totalCoinsEarned: 0,
      nextCoins: safeCoins,
      nextStreak: 0,
      previousRank,
      newRank: previousRank,
      rankedUp: false,
      newlyUnlockedMascots: [],
      unlockedMascots: prevUnlocked,
      glazeJustUnlocked: false,
      glazeUnlocked: prevGlaze,
    };
  }

  const matchedParts = Number(colorMatched) + Number(baseMatched) + Number(accMatched);
  const stars: 1 | 2 | 3 = matchedParts >= 3 ? 3 : matchedParts === 2 ? 2 : 1;

  const starFactor = stars === 3 ? 1 : stars === 2 ? 0.75 : 0.5;
  const baseCoins = Math.round(order.baseCoins * starFactor);
  const kneadBonusCoins = getKneadBonusCoins(input.kneadQuality);
  const sculptBonusCoins = getSculptBonusCoins(input.sculptQuality);
  const carveBonus = dna.grooves.length > 0 ? 10 : 0;
  const speedTipCoins = computeSpeedTip(input.elapsedSec);
  const nextStreak = safeStreak + 1;
  const streakBonusCoins = Math.min(25, Math.max(0, nextStreak - 1) * 5);
  const voiceBonusCoins = input.voiceBadge ? 15 : 0;

  const totalCoinsEarned =
    baseCoins +
    kneadBonusCoins +
    sculptBonusCoins +
    carveBonus +
    speedTipCoins +
    streakBonusCoins +
    voiceBonusCoins;

  const nextCoins = safeCoins + totalCoinsEarned;
  const nextCompletedCount = safeCompletedCount + 1;
  const newRank = getArtisanRank(nextCoins);
  const rankedUp = newRank !== previousRank;

  const unlockedMascots = getUnlockedMascotsForProgress(
    nextCoins,
    nextCompletedCount,
    prevUnlocked,
  );
  const prevUnlockedSet = new Set(prevUnlocked);
  const newlyUnlockedMascots = unlockedMascots.filter((id) => !prevUnlockedSet.has(id));

  const glazeUnlocked =
    prevGlaze || isGlazeUnlockedForProgress(nextCoins, nextCompletedCount);
  const glazeJustUnlocked = !prevGlaze && glazeUnlocked;

  return {
    registerMatched: true,
    colorMatched,
    baseMatched,
    accMatched,
    stars,
    baseCoins,
    kneadBonusCoins,
    sculptBonusCoins,
    carveBonus,
    speedTipCoins,
    streakBonusCoins,
    voiceBonusCoins,
    totalCoinsEarned,
    nextCoins,
    nextStreak,
    previousRank,
    newRank,
    rankedUp,
    newlyUnlockedMascots,
    unlockedMascots,
    glazeJustUnlocked,
    glazeUnlocked,
  };
}

export interface RushOrderInput {
  order: FestivalOrderSpec;
  dna: FigurineDNA;
  combo: number;
}

export interface RushOrderResult {
  colorMatched: boolean;
  baseMatched: boolean;
  accMatched: boolean;
  matchedParts: number;
  perfect: boolean;
  points: number;
  timeBonusSec: number;
  nextCombo: number;
  feverActive: boolean;
}

/**
 * Evaluate a fast-served order in 60s Festival Rush mode.
 * Rewards combo chains, Fever multiplier (`combo >= 3`), and clock time extensions.
 */
export function evaluateRushOrder(input: RushOrderInput): RushOrderResult {
  const { order, dna } = input;
  const safeCombo = Number.isFinite(input.combo) ? Math.max(0, Math.floor(input.combo)) : 0;

  const colorMatched =
    getRecipeKey(dna.p1, dna.p2) === getRecipeKey(order.targetP1, order.targetP2);
  const baseMatched = dna.baseId === order.targetBase;
  const accMatched = dna.accId === order.targetAcc;
  const matchedParts = Number(colorMatched) + Number(baseMatched) + Number(accMatched);
  const perfect = matchedParts === 3;

  const nextCombo = matchedParts >= 2 ? safeCombo + 1 : 0;
  const feverActive = nextCombo >= RUSH_FEVER_THRESHOLD;
  const comboMultiplier = Math.max(1, Math.min(4, nextCombo));
  const feverMultiplier = feverActive ? 1.5 : 1;

  const basePoints =
    matchedParts === 0 ? 20 : 60 + matchedParts * 60 + (perfect ? 60 : 0);
  const points = Math.round(basePoints * comboMultiplier * feverMultiplier);
  const timeBonusSec = perfect ? (feverActive ? 5 : 4) : matchedParts === 2 ? 2 : 0;

  return {
    colorMatched,
    baseMatched,
    accMatched,
    matchedParts,
    perfect,
    points,
    timeBonusSec,
    nextCombo,
    feverActive,
  };
}

/**
 * Deterministic Daily Festival Order seeded strictly by UTC calendar date (`YYYY-MM-DD`).
 */
export function getDailyFestivalOrder(
  now?: Date,
): FestivalOrderSpec & { dateKey: string } {
  const date = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const dateKey = date.toISOString().slice(0, 10);

  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const h = hash >>> 0;

  const dyePairs: ReadonlyArray<readonly [PigmentId, PigmentId]> = [
    ['gac', 'hoe'],
    ['gac', 'rice'],
    ['cham', 'hoe'],
    ['cham', 'gac'],
    ['cham', 'rice'],
  ];
  const accessories: readonly Exclude<AccessoryId, 'none'>[] = [
    'nonla',
    'hanbok',
    'sensu',
    'beret',
    'lantern',
    'ushanka',
  ];
  const timesOfDay: readonly FestivalTimeOfDay[] = ['morning', 'golden', 'lantern'];

  const pair = dyePairs[h % dyePairs.length];
  const targetBase = FOLK_BASE_IDS[(h >>> 4) % FOLK_BASE_IDS.length];
  const targetAcc = accessories[(h >>> 9) % accessories.length];
  const isElder = ((h >>> 13) & 1) === 1;
  const timeOfDay = timesOfDay[(h >>> 15) % timesOfDay.length];
  const matchingOrder =
    FESTIVAL_ORDERS.find((o) => o.targetBase === targetBase) ?? FESTIVAL_ORDERS[0];

  return {
    id: `daily-${dateKey}`,
    dateKey,
    index: 0,
    timeOfDay,
    clueTier: 'story',
    baseCoins: 70,
    targetP1: pair[0],
    targetP2: pair[1],
    targetBase,
    targetAcc,
    role: isElder ? 'elder' : 'peer',
    targetTier: isElder ? 'respectful' : 'friendly',
    clueKey: matchingOrder.clueKey,
  };
}
