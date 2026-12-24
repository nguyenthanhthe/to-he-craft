/**
 * Diverse Game Challenges & Artisan Trials Engine (Milestone 8).
 *
 * Pure, framework-free, SSR-safe definitions and reward bonus math for
 * selectable Challenge variants: Classic Order (60s), Festival Rush (90s),
 * Precision Artisan Trial (75s), and Botanical Alchemy Sprint (45s).
 */
import type { StudioLang } from './copy';

export const CHALLENGE_MODE_IDS = [
  'classic',
  'festival_rush',
  'precision_trial',
  'alchemy_sprint',
] as const;

export type ChallengeModeId = (typeof CHALLENGE_MODE_IDS)[number];

export interface ChallengeModeMeta {
  id: ChallengeModeId;
  durationMs: number;
  coinMultiplier: number;
  masteryBonusCoins: number;
  nameVi: string;
  nameEn: string;
  taglineVi: string;
  taglineEn: string;
}

export const CHALLENGE_MODES: readonly ChallengeModeMeta[] = [
  {
    id: 'classic',
    durationMs: 60_000,
    coinMultiplier: 1.0,
    masteryBonusCoins: 0,
    nameVi: 'Đơn Hội Chuẩn',
    nameEn: 'Classic Order',
    taglineVi: '60 giây · Nhịp nặn tiêu chuẩn của hội làng',
    taglineEn: '60s · Traditional village stall pace',
  },
  {
    id: 'festival_rush',
    durationMs: 90_000,
    coinMultiplier: 1.5,
    masteryBonusCoins: 10,
    nameVi: 'Hội Làng Tăng Tốc',
    nameEn: 'Festival Rush',
    taglineVi: '90 giây · Thưởng xu ×1.5 & +10 xu khi đạt 3 sao',
    taglineEn: '90s · 1.5× coin multiplier & +10 fever bonus at 3★',
  },
  {
    id: 'precision_trial',
    durationMs: 75_000,
    coinMultiplier: 1.35,
    masteryBonusCoins: 20,
    nameVi: 'Thử Thách Nghệ Nhân',
    nameEn: 'Precision Artisan Trial',
    taglineVi: '75 giây · +20 xu khi nặn chuẩn ≥85% & khắc ≥2 nét',
    taglineEn: '75s · +20 bonus for ≥85% sculpt precision & ≥2 carved grooves',
  },
  {
    id: 'alchemy_sprint',
    durationMs: 45_000,
    coinMultiplier: 1.25,
    masteryBonusCoins: 15,
    nameVi: 'Pha Màu Thảo Mộc',
    nameEn: 'Botanical Alchemy Sprint',
    taglineVi: '45 giây · +15 xu khi pha đúng sắc bột trong ≤25 giây',
    taglineEn: '45s · +15 speed bonus for exact pigment blend in ≤25s',
  },
] as const;

export interface ChallengeModeBonusInput {
  modeId: ChallengeModeId;
  stars: number;
  baseRewardTotal: number;
  sculptQuality: number;
  grooveCount: number;
  elapsedSec: number;
  pigmentMatched: boolean;
}

export interface ChallengeModeBonusResult {
  modeId: ChallengeModeId;
  multiplierBonus: number;
  masteryBonus: number;
  extraCoins: number;
  total: number;
}

export function getChallengeModeMeta(id: ChallengeModeId): ChallengeModeMeta {
  return CHALLENGE_MODES.find((m) => m.id === id) ?? CHALLENGE_MODES[0];
}

function clampNonNegInt(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

export function calculateChallengeModeBonus(
  input: ChallengeModeBonusInput,
): ChallengeModeBonusResult {
  const mode = getChallengeModeMeta(input.modeId);
  const safeBase = clampNonNegInt(input.baseRewardTotal);
  const safeStars = clampNonNegInt(input.stars);
  const safeQuality = Number.isFinite(input.sculptQuality)
    ? Math.max(0, Math.min(1, input.sculptQuality))
    : 0;
  const safeGrooves = clampNonNegInt(input.grooveCount);
  const safeElapsed = Number.isFinite(input.elapsedSec) && input.elapsedSec >= 0
    ? input.elapsedSec
    : Number.POSITIVE_INFINITY;

  if (safeStars === 0) {
    return {
      modeId: mode.id,
      multiplierBonus: 0,
      masteryBonus: 0,
      extraCoins: 0,
      total: safeBase,
    };
  }

  const multiplierBonus = clampNonNegInt(Math.round(safeBase * (mode.coinMultiplier - 1)));
  let masteryBonus = 0;

  if (mode.id === 'festival_rush' && safeStars >= 3) {
    masteryBonus = mode.masteryBonusCoins;
  } else if (
    mode.id === 'precision_trial' &&
    safeQuality >= 0.85 &&
    safeGrooves >= 2
  ) {
    masteryBonus = mode.masteryBonusCoins;
  } else if (
    mode.id === 'alchemy_sprint' &&
    input.pigmentMatched &&
    safeElapsed <= 25
  ) {
    masteryBonus = mode.masteryBonusCoins;
  }

  const extraCoins = multiplierBonus + masteryBonus;
  return {
    modeId: mode.id,
    multiplierBonus,
    masteryBonus,
    extraCoins,
    total: safeBase + extraCoins,
  };
}

export interface ChallengeModeUiStrings {
  selectorLabel: string;
  modeBonusLabel: (extra: number) => string;
  modeNames: Record<ChallengeModeId, string>;
}

const CHALLENGE_UI_BY_LANG: Record<StudioLang, ChallengeModeUiStrings> = {
  vi: {
    selectorLabel: 'Chọn chế độ thử thách',
    modeBonusLabel: (extra) => `Thưởng chế độ +${extra} xu`,
    modeNames: {
      classic: 'Đơn Chuẩn · 60s',
      festival_rush: 'Hội Tăng Tốc · 90s',
      precision_trial: 'Nghệ Nhân · 75s',
      alchemy_sprint: 'Pha Màu · 45s',
    },
  },
  en: {
    selectorLabel: 'Choose Challenge Trial',
    modeBonusLabel: (extra) => `Trial bonus +${extra} coins`,
    modeNames: {
      classic: 'Classic · 60s',
      festival_rush: 'Festival Rush · 90s',
      precision_trial: 'Precision Trial · 75s',
      alchemy_sprint: 'Alchemy Sprint · 45s',
    },
  },
  ja: {
    selectorLabel: 'チャレンジ種別を選択',
    modeBonusLabel: (extra) => `試練ボーナス +${extra}`,
    modeNames: {
      classic: '定番 · 60秒',
      festival_rush: '祭りラッシュ · 90秒',
      precision_trial: '匠の精密 · 75秒',
      alchemy_sprint: '調色スプリント · 45秒',
    },
  },
  ko: {
    selectorLabel: '도전 모드 선택',
    modeBonusLabel: (extra) => `도전 보너스 +${extra}`,
    modeNames: {
      classic: '클래식 · 60초',
      festival_rush: '축제 러시 · 90초',
      precision_trial: '장인 정밀 · 75초',
      alchemy_sprint: '조색 스프린트 · 45초',
    },
  },
  zh: {
    selectorLabel: '选择挑战模式',
    modeBonusLabel: (extra) => `挑战奖励 +${extra}`,
    modeNames: {
      classic: '经典 · 60秒',
      festival_rush: '庙会冲刺 · 90秒',
      precision_trial: '匠心精雕 · 75秒',
      alchemy_sprint: '草木调色 · 45秒',
    },
  },
  fr: {
    selectorLabel: 'Choisir une épreuve',
    modeBonusLabel: (extra) => `Bonus épreuve +${extra}`,
    modeNames: {
      classic: 'Classique · 60s',
      festival_rush: 'Rush Festival · 90s',
      precision_trial: 'Précision · 75s',
      alchemy_sprint: 'Alchimie · 45s',
    },
  },
  es: {
    selectorLabel: 'Elegir prueba',
    modeBonusLabel: (extra) => `Bono de prueba +${extra}`,
    modeNames: {
      classic: 'Clásico · 60s',
      festival_rush: 'Frenesí Festival · 90s',
      precision_trial: 'Precisión · 75s',
      alchemy_sprint: 'Alquimia · 45s',
    },
  },
  de: {
    selectorLabel: 'Prüfung wählen',
    modeBonusLabel: (extra) => `Prüfungsbonus +${extra}`,
    modeNames: {
      classic: 'Klassisch · 60s',
      festival_rush: 'Festival-Rush · 90s',
      precision_trial: 'Präzision · 75s',
      alchemy_sprint: 'Alchemie · 45s',
    },
  },
  th: {
    selectorLabel: 'เลือกรูปแบบการท้าทาย',
    modeBonusLabel: (extra) => `โบนัสโหมด +${extra}`,
    modeNames: {
      classic: 'คลาสสิก · 60 วิ',
      festival_rush: 'เทศกาลเร่งด่วน · 90 วิ',
      precision_trial: 'ช่างฝีมือแม่นยำ · 75 วิ',
      alchemy_sprint: 'ผสมสีสมุนไพร · 45 วิ',
    },
  },
  id: {
    selectorLabel: 'Pilih Mode Tantangan',
    modeBonusLabel: (extra) => `Bonus mode +${extra}`,
    modeNames: {
      classic: 'Klasik · 60d',
      festival_rush: 'Festival Kilat · 90d',
      precision_trial: 'Presisi Perajin · 75d',
      alchemy_sprint: 'Alkimia Cepat · 45d',
    },
  },
  pt: {
    selectorLabel: 'Escolher Desafio',
    modeBonusLabel: (extra) => `Bônus do modo +${extra}`,
    modeNames: {
      classic: 'Clássico · 60s',
      festival_rush: 'Corrida Festival · 90s',
      precision_trial: 'Precisão · 75s',
      alchemy_sprint: 'Alquimia · 45s',
    },
  },
  ar: {
    selectorLabel: 'اختر نوع التحدي',
    modeBonusLabel: (extra) => `مكافأة التحدي +${extra}`,
    modeNames: {
      classic: 'كلاسيكي · 60ث',
      festival_rush: 'اندفاع المهرجان · 90ث',
      precision_trial: 'اختبار الدقة · 75ث',
      alchemy_sprint: 'مزج الألوان · 45ث',
    },
  },
  'zh-TW': {
    selectorLabel: '選擇挑戰模式',
    modeBonusLabel: (extra) => `挑戰獎勵 +${extra}`,
    modeNames: {
      classic: '經典 · 60秒',
      festival_rush: '廟會衝刺 · 90秒',
      precision_trial: '匠心精雕 · 75秒',
      alchemy_sprint: '草木調色 · 45秒',
    },
  },
  ru: {
    selectorLabel: 'Выберите испытание',
    modeBonusLabel: (extra) => `Бонус режима +${extra}`,
    modeNames: {
      classic: 'Классика · 60с',
      festival_rush: 'Ритм ярмарки · 90с',
      precision_trial: 'Точность мастера · 75с',
      alchemy_sprint: 'Алхимия цвета · 45с',
    },
  },
};

export function getChallengeModeUi(lang: StudioLang): ChallengeModeUiStrings {
  return CHALLENGE_UI_BY_LANG[lang] ?? CHALLENGE_UI_BY_LANG.en;
}
