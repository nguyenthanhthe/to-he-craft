/**
 * Browser locale mapping and native-language onboarding prompt copy for the gloss picker.
 * Kept lightweight (<1.5 KB) so it can live in the initial landing bundle without pulling
 * any of the seven editorial gloss dictionaries.
 */
import type { GameLangId } from './lexicon';

/**
 * Maps a BCP-47 browser locale (e.g. `ja-JP`, `ko`, `zh-TW`, `fr-CA`) to a supported
 * `GameLangId`, or `null` if the locale is not among the 7 supported languages.
 */
export function mapBrowserLocaleToGlossLang(
  locale: string | null | undefined,
): GameLangId | null {
  if (!locale || typeof locale !== 'string') return null;
  const primary = locale.trim().toLowerCase().split(/[-_]/)[0];
  switch (primary) {
    case 'en':
      return 'en';
    case 'ko':
    case 'kr':
      return 'kr';
    case 'ja':
    case 'jp':
      return 'jp';
    case 'fr':
      return 'fr';
    case 'zh':
    case 'cn':
      return 'cn';
    case 'ru':
      return 'ru';
    case 'vi':
      return 'vi';
    default:
      return null;
  }
}

export interface GlossOnboardingCopy {
  /** Short native prompt shown on first visit when browser locale differs from target language. */
  prompt: string;
  /** One-tap accept button label. */
  acceptBtn: string;
  /** One-tap dismiss button label. */
  dismissBtn: string;
  /** Short label for "Off" inside the header gloss selector menu. */
  offOption: string;
  /** Menu header inside the compact gloss selector popover. */
  menuTitle: string;
}

export const GLOSS_ONBOARDING_COPY: Record<GameLangId, GlossOnboardingCopy> = {
  en: {
    prompt: 'Show English meanings & cultural notes?',
    acceptBtn: 'Use English',
    dismissBtn: 'Off',
    offOption: 'Off (immersion)',
    menuTitle: 'Native Gloss',
  },
  kr: {
    prompt: '한국어 뜻풀이와 문화 예절 해설을 켤까요?',
    acceptBtn: '한국어 켜기',
    dismissBtn: '끄기',
    offOption: '끄기 (몰입)',
    menuTitle: '모국어 해설',
  },
  jp: {
    prompt: '日本語の補助訳と敬語・文化メモを表示しますか？',
    acceptBtn: '日本語をオン',
    dismissBtn: 'オフ',
    offOption: 'オフ（没入）',
    menuTitle: '母語の補助訳',
  },
  fr: {
    prompt: 'Afficher les gloses et notes culturelles en français ?',
    acceptBtn: 'Activer FR',
    dismissBtn: 'Non',
    offOption: 'Désactivé',
    menuTitle: 'Glose native',
  },
  cn: {
    prompt: '开启中文释义与礼仪文化注释吗？',
    acceptBtn: '开启中文',
    dismissBtn: '关闭',
    offOption: '关闭（沉浸）',
    menuTitle: '母语释义',
  },
  ru: {
    prompt: 'Включить пояснения и культурные заметки на русском?',
    acceptBtn: 'Включить RU',
    dismissBtn: 'Выкл',
    offOption: 'Выкл (погружение)',
    menuTitle: 'Подсказки',
  },
  vi: {
    prompt: 'Bật nghĩa tiếng Việt và ghi chú lễ nghi văn hóa?',
    acceptBtn: 'Bật Tiếng Việt',
    dismissBtn: 'Tắt',
    offOption: 'Tắt (đắm chìm)',
    menuTitle: 'Chú thích tiếng mẹ đẻ',
  },
};
