/**
 * 7-Language UI strings for the Multi-Dough Palette Tray & Direct 3D Clay Part Painting.
 * Covers all 7 game languages (`en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`) with zero Vietnamese leaks.
 */
import type { MascotPartId } from '@/atelier/engine/figurineDna';
import type { GameLangId } from './lexicon';

export interface ClayPaintStrings {
  paintTabLabel: string;
  doughTrayHeading: string;
  saveDoughBtn: string;
  emptySlotLabel: string;
  ratioLabel: string;
  paintPrompt: string;
  partSelectorLabel: string;
  resetPartsBtn: string;
  partPaintedToast: (partName: string) => string;
  doughSavedToast: (slotNum: number) => string;
  parts: Record<MascotPartId, string>;
}

export const CLAY_PAINT_STRINGS: Record<GameLangId, ClayPaintStrings> = {
  en: {
    paintTabLabel: 'Paint',
    doughTrayHeading: 'Dough Tray (4)',
    saveDoughBtn: 'Save Dough',
    emptySlotLabel: 'Empty',
    ratioLabel: 'Ratio',
    paintPrompt: 'Pick a dough ball, then tap a 3D part or choose below.',
    partSelectorLabel: 'Mascot Parts',
    resetPartsBtn: 'Reset',
    partPaintedToast: (partName) => `Pinched clay onto ${partName}!`,
    doughSavedToast: (slotNum) => `Saved to dough slot ${slotNum}!`,
    parts: {
      body: 'Body',
      accent: 'Accent',
      belly: 'Belly',
      trim: 'Trim',
      detail: 'Detail',
    },
  },
  kr: {
    paintTabLabel: '채색',
    doughTrayHeading: '반죽 트레이 (4)',
    saveDoughBtn: '반죽 저장',
    emptySlotLabel: '비어 있음',
    ratioLabel: '비율',
    paintPrompt: '반죽을 고른 뒤 3D 부위를 탭하거나 아래에서 선택하세요.',
    partSelectorLabel: '인형 부위',
    resetPartsBtn: '초기화',
    partPaintedToast: (partName) => `${partName}에 반죽을 입혔어요!`,
    doughSavedToast: (slotNum) => `반죽 슬롯 ${slotNum}에 저장했어요!`,
    parts: {
      body: '몸통',
      accent: '포인트',
      belly: '배',
      trim: '장식',
      detail: '디테일',
    },
  },
  jp: {
    paintTabLabel: '彩色',
    doughTrayHeading: '生地トレイ (4)',
    saveDoughBtn: '生地を保存',
    emptySlotLabel: '空き',
    ratioLabel: '比率',
    paintPrompt: '生地を選んで3Dパーツをタップ、または下から選択。',
    partSelectorLabel: 'パーツ選択',
    resetPartsBtn: 'リセット',
    partPaintedToast: (partName) => `${partName}に生地をのせました！`,
    doughSavedToast: (slotNum) => `スロット${slotNum}に保存しました！`,
    parts: {
      body: '本体',
      accent: 'アクセント',
      belly: 'お腹',
      trim: '飾り',
      detail: '細部',
    },
  },
  fr: {
    paintTabLabel: 'Peindre',
    doughTrayHeading: 'Plateau pâte (4)',
    saveDoughBtn: 'Enregistrer',
    emptySlotLabel: 'Vide',
    ratioLabel: 'Ratio',
    paintPrompt: 'Choisissez une boule puis touchez une zone 3D ou ci-dessous.',
    partSelectorLabel: 'Zones du modèle',
    resetPartsBtn: 'Réinitialiser',
    partPaintedToast: (partName) => `Pâte posée sur : ${partName} !`,
    doughSavedToast: (slotNum) => `Enregistré dans l'emplacement ${slotNum} !`,
    parts: {
      body: 'Corps',
      accent: 'Accent',
      belly: 'Ventre',
      trim: 'Bordure',
      detail: 'Détail',
    },
  },
  cn: {
    paintTabLabel: '上色',
    doughTrayHeading: '面团托盘 (4)',
    saveDoughBtn: '保存面团',
    emptySlotLabel: '空位',
    ratioLabel: '比例',
    paintPrompt: '选好面团后，点击3D部位或在下方选择上色。',
    partSelectorLabel: '捏塑部位',
    resetPartsBtn: '重置',
    partPaintedToast: (partName) => `已为${partName}捏上新面团！`,
    doughSavedToast: (slotNum) => `已存入第${slotNum}号面团槽！`,
    parts: {
      body: '主体',
      accent: '点缀',
      belly: '腹部',
      trim: '饰边',
      detail: '细节',
    },
  },
  ru: {
    paintTabLabel: 'Краски',
    doughTrayHeading: 'Лоток теста (4)',
    saveDoughBtn: 'Сохранить',
    emptySlotLabel: 'Пусто',
    ratioLabel: 'Пропорция',
    paintPrompt: 'Выберите шарик теста и коснитесь 3D-детали или списка ниже.',
    partSelectorLabel: 'Части фигурки',
    resetPartsBtn: 'Сброс',
    partPaintedToast: (partName) => `Тесто нанесено: ${partName}!`,
    doughSavedToast: (slotNum) => `Сохранено в слот ${slotNum}!`,
    parts: {
      body: 'Тело',
      accent: 'Акцент',
      belly: 'Живот',
      trim: 'Отделка',
      detail: 'Деталь',
    },
  },
  vi: {
    paintTabLabel: 'Tô bột',
    doughTrayHeading: 'Khay bột màu (4)',
    saveDoughBtn: 'Lưu viên bột',
    emptySlotLabel: 'Trống',
    ratioLabel: 'Tỉ lệ',
    paintPrompt: 'Chọn viên bột rồi chạm trực tiếp lên phần 3D hoặc chọn bên dưới.',
    partSelectorLabel: 'Các phần tượng',
    resetPartsBtn: 'Đặt lại',
    partPaintedToast: (partName) => `Đã đắp bột lên ${partName}!`,
    doughSavedToast: (slotNum) => `Đã lưu vào ô bột số ${slotNum}!`,
    parts: {
      body: 'Thân',
      accent: 'Điểm nhấn',
      belly: 'Bụng',
      trim: 'Viền',
      detail: 'Chi tiết',
    },
  },
};

export function getClayPaintStrings(lang: GameLangId): ClayPaintStrings {
  return CLAY_PAINT_STRINGS[lang] ?? CLAY_PAINT_STRINGS.en;
}
