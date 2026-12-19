/**
 * Offline deterministic phrase-block evaluator (master spec §3.2).
 * 3 columns × 3 blocks = 27 combos, resolved instantly — zero AI, zero latency.
 */

import type { NPCEmotion, PhraseBlock } from '@/types';

export interface PhraseEvaluation {
  totalClarityDelta: number;
  totalVibeDelta: number;
  npcEmotion: NPCEmotion;
  /** totalVibeDelta >= 15 → "CRITICAL CULTURAL COMBO (1.5x)!" */
  isCombo: boolean;
}

export function evaluatePhraseCombo(
  blocks: [PhraseBlock, PhraseBlock, PhraseBlock],
): PhraseEvaluation {
  const totalClarityDelta = blocks.reduce((s, b) => s + b.clarityDelta, 0);
  const totalVibeDelta = blocks.reduce((s, b) => s + b.vibeDelta, 0);

  let npcEmotion: NPCEmotion;
  if (totalVibeDelta >= 15) npcEmotion = 'impressed';
  else if (totalVibeDelta >= 0) npcEmotion = 'happy';
  else npcEmotion = totalVibeDelta <= -25 ? 'angry' : 'shocked';

  return {
    totalClarityDelta,
    totalVibeDelta,
    npcEmotion,
    isCombo: totalVibeDelta >= 15,
  };
}

/** Default (untouched) selection state. */
export interface PhraseSelection {
  opening: string | null;
  core: string | null;
  closer: string | null;
}

export const EMPTY_SELECTION: PhraseSelection = {
  opening: null,
  core: null,
  closer: null,
};

export function isSelectionComplete(sel: PhraseSelection): boolean {
  return sel.opening !== null && sel.core !== null && sel.closer !== null;
}
