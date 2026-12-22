'use client';

import { useToHeGameStore } from '@/game/store/game-ui-store';
import type { GameLangId } from '@/game/data/lexicon';

export type { GameLangId };

export const SUPPORTED_LANGS: readonly GameLangId[] = [
  'en',
  'kr',
  'jp',
  'fr',
  'cn',
  'ru',
  'vi',
];

export const HTML_LANG_MAP: Record<GameLangId, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

export interface LangMeta {
  id: GameLangId;
  code: string;
  nativeLabel: string;
}

export const LANG_META: Record<GameLangId, LangMeta> = {
  en: { id: 'en', code: 'EN', nativeLabel: 'English' },
  kr: { id: 'kr', code: 'KR', nativeLabel: '한국어' },
  jp: { id: 'jp', code: 'JP', nativeLabel: '日本語' },
  fr: { id: 'fr', code: 'FR', nativeLabel: 'Français' },
  cn: { id: 'cn', code: 'CN', nativeLabel: '中文' },
  ru: { id: 'ru', code: 'RU', nativeLabel: 'Русский' },
  vi: { id: 'vi', code: 'VI', nativeLabel: 'Tiếng Việt' },
};

export const SWITCHER_ARIA: Record<GameLangId, string> = {
  en: 'Select interface language',
  kr: '인터페이스 언어 선택',
  jp: '表示言語を選択',
  fr: 'Choisir la langue de l’interface',
  cn: '选择界面语言',
  ru: 'Выбрать язык интерфейса',
  vi: 'Chọn ngôn ngữ giao diện',
};

export function useGameLang(): GameLangId {
  return useToHeGameStore((s) => s.lang);
}

export function useSetGameLang(): (lang: GameLangId) => void {
  return useToHeGameStore((s) => s.setLang);
}
