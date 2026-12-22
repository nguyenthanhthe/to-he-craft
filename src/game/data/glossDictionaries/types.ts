/**
 * Shared types and canonical 31-key registry for lazy-loaded editorial gloss dictionaries.
 */
import type { PolitenessTier } from '@/atelier/engine/figurineDna';
import type { GameLangId } from '@/game/data/lexicon';

export const CANONICAL_AUDIO_KEYS = [
  // Greetings & handover cards (5)
  'greet_order',
  'cheer',
  'greet_blunt',
  'greet_friendly',
  'greet_respectful',
  // Botanical rice-dough dyes (5)
  'dye_rice',
  'dye_gac',
  'dye_hoe',
  'dye_cham',
  'dye_nhonoi',
  // Blended colors (5)
  'mix_orange',
  'mix_pink',
  'mix_bamboo',
  'mix_purple',
  'mix_jade',
  // Folk mascots (10)
  'base_carp',
  'base_lotus',
  'base_dragon',
  'base_cat',
  'base_dragonfly',
  'base_rabbit',
  'base_phoenix',
  'base_buffalo',
  'base_teu',
  'base_monkey',
  // Cultural accessories (6)
  'acc_nonla',
  'acc_sensu',
  'acc_beret',
  'acc_hanbok',
  'acc_lantern',
  'acc_ushanka',
] as const;

export type CanonicalAudioKey = (typeof CANONICAL_AUDIO_KEYS)[number];

export const POLITENESS_TIERS: readonly PolitenessTier[] = [
  'blunt',
  'friendly',
  'respectful',
] as const;

export interface GlossDictionary {
  lang: GameLangId;
  /** Concise editorial meanings & botanical dye descriptions for all 31 canonical audio keys. */
  entries: Record<CanonicalAudioKey, string>;
  /** Target-language cultural politeness register notes keyed by learning language & tier. */
  handoverNotes: Record<GameLangId, Record<PolitenessTier, string>>;
}
