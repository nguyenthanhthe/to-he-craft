import type { AtelierLangId } from '@/atelier/engine/figurineDna';
import type { FacultyTrackId } from '@/data/ulisMultilangData';
import type { GameLangId, UiLocale } from '@/game/data/lexicon';

/**
 * Union of all application-level language identifiers across the game,
 * atelier, faculty study tracks, and UI locale toggles.
 */
export type AppLangId = GameLangId | FacultyTrackId | AtelierLangId | UiLocale;

/** Canonical BCP-47 language tags emitted on `<html lang>` and element `lang` attributes. */
export type Bcp47Tag = 'en' | 'ko' | 'ja' | 'fr' | 'zh-CN' | 'ru' | 'vi';

export const BCP47_BY_APP_LANG: Readonly<Record<AppLangId, Bcp47Tag>> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

/**
 * Normalizes any app language ID (`GameLangId`, `FacultyTrackId`, `AtelierLangId`,
 * `UiLocale`) into a valid BCP-47 language tag (`en`, `ko`, `ja`, `fr`, `zh-CN`, `ru`, `vi`).
 */
export function toBcp47(
  lang: AppLangId | null | undefined,
  fallback: Bcp47Tag = 'en',
): Bcp47Tag {
  if (!lang) return fallback;
  return BCP47_BY_APP_LANG[lang] ?? fallback;
}
