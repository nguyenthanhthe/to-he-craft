/**
 * Cached lazy loader and graceful fallback resolver for the 7 editorial gloss dictionaries.
 * Uses explicit static dynamic-import branches so Next.js/Turbopack emits 7 separate lazy chunks
 * and never bundles unused editorial dictionaries into the initial JS payload.
 */
import type { PolitenessTier } from '@/atelier/engine/figurineDna';
import { GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { GlossLang } from '@/game/store/game-ui-store';
import type { CanonicalAudioKey, GlossDictionary } from './types';

type DictionaryImporter = (lang: GameLangId) => Promise<GlossDictionary>;

const defaultImporter: DictionaryImporter = async (lang) => {
  switch (lang) {
    case 'en':
      return (await import('./en')).default;
    case 'kr':
      return (await import('./kr')).default;
    case 'jp':
      return (await import('./jp')).default;
    case 'fr':
      return (await import('./fr')).default;
    case 'cn':
      return (await import('./cn')).default;
    case 'ru':
      return (await import('./ru')).default;
    case 'vi':
      return (await import('./vi')).default;
  }
};

let activeImporter: DictionaryImporter = defaultImporter;

const dictCache = new Map<GameLangId, GlossDictionary>();
const inFlight = new Map<GameLangId, Promise<GlossDictionary | null>>();

/** Synchronous cache read for an already-loaded gloss dictionary. */
export function getCachedGlossDictionary(glossLang: GlossLang): GlossDictionary | null {
  if (glossLang === 'off') return null;
  return dictCache.get(glossLang) ?? null;
}

/**
 * Dynamically loads and caches only the requested gloss dictionary chunk.
 * Never throws on offline or chunk-load failures — returns `null` so callers
 * degrade gracefully to canonical lexicon `native` strings.
 */
export async function loadGlossDictionary(
  glossLang: GlossLang,
): Promise<GlossDictionary | null> {
  if (glossLang === 'off') return null;
  const cached = dictCache.get(glossLang);
  if (cached) return cached;

  const existing = inFlight.get(glossLang);
  if (existing) return existing;

  const promise = activeImporter(glossLang)
    .then((dict) => {
      dictCache.set(glossLang, dict);
      inFlight.delete(glossLang);
      return dict;
    })
    .catch(() => {
      inFlight.delete(glossLang);
      return null;
    });

  inFlight.set(glossLang, promise);
  return promise;
}

/** Look up the canonical lexicon `native` string in `glossLang` for a given `audioKey`. */
export function getCanonicalLexiconFallback(
  glossLang: GameLangId,
  audioKey: string,
): string {
  const prof = GAME_LANG_PROFILES[glossLang];
  if (!prof) return '';
  if (audioKey === 'greet_order') return prof.orderGreeting.native;
  if (audioKey === 'cheer') return prof.cheerLine.native;
  for (const card of prof.handoverCards) {
    if (card.audioKey === audioKey) return card.native;
  }
  for (const w of Object.values(prof.dyes)) {
    if (w.audioKey === audioKey) return w.native;
  }
  for (const w of Object.values(prof.mixes)) {
    if (w.audioKey === audioKey) return w.native;
  }
  for (const w of Object.values(prof.bases)) {
    if (w.audioKey === audioKey) return w.native;
  }
  for (const w of Object.values(prof.accessories)) {
    if (w.audioKey === audioKey) return w.native;
  }
  return '';
}

/**
 * Resolves the editorial gloss for a vocabulary entry or greeting card.
 * - Returns `''` when gloss is `'off'` or matches the target language.
 * - Uses the loaded editorial dictionary when available.
 * - Degrades gracefully to the canonical lexicon `native` string in `glossLang`
 *   (or `fallbackNative`) while loading or when offline.
 */
export function resolveGlossEntry(
  dict: GlossDictionary | null,
  glossLang: GlossLang,
  targetLang: GameLangId,
  audioKey: string,
  fallbackNative?: string,
): string {
  if (glossLang === 'off' || glossLang === targetLang) return '';
  if (dict && dict.lang === glossLang) {
    const editorial = dict.entries[audioKey as CanonicalAudioKey];
    if (editorial) return editorial;
  }
  const canonical = getCanonicalLexiconFallback(glossLang, audioKey);
  if (canonical) return canonical;
  return fallbackNative ?? '';
}

/**
 * Resolves the cultural politeness register explanation for a handover card.
 * - When `glossLang` is active and its dictionary is loaded, returns the editorial
 *   note explaining `targetLang`'s politeness register (`tier`) in the player's `glossLang`.
 * - Falls back gracefully to `UI_STRINGS_V6[glossLang].handoverHints[tier]` if offline/loading,
 *   or `fallbackHint` when gloss is `'off'`.
 */
export function resolveHandoverNote(
  dict: GlossDictionary | null,
  glossLang: GlossLang,
  targetLang: GameLangId,
  tier: PolitenessTier,
  fallbackHint: string,
): string {
  if (glossLang === 'off') return fallbackHint;
  if (dict && dict.lang === glossLang) {
    const note = dict.handoverNotes[targetLang]?.[tier];
    if (note) return note;
  }
  return getUiStringsV6(glossLang).handoverHints[tier] || fallbackHint;
}

/** Test-only helper to reset cache and optionally inject a custom importer (e.g. offline failure). */
export function _resetGlossDictionaryLoaderForTest(
  importer?: DictionaryImporter,
): void {
  dictCache.clear();
  inFlight.clear();
  activeImporter = importer ?? defaultImporter;
}
