/**
 * 7-Language UI Dictionary for Free Sculpt 3D Clay Brushes (`en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`).
 * Guarantees ZERO leftover Vietnamese diacritics in all 6 non-Vietnamese locales.
 */
import type { SculptBrushTool } from '@/atelier/engine/figurineDna';
import type { GameLangId } from './lexicon';

export interface SculptBrushUiStrings {
  panelTitle: string;
  brushLabels: Record<SculptBrushTool, string>;
  mirrorLabel: string;
  orbitLabel: string;
  brushSizeLabel: string;
  strengthLabel: string;
  undoStrokeBtn: string;
  resetClayBtn: string;
  startingClayHeading: string;
  blankMoundLabel: string;
  finishAndStyleCta: string;
  saveToShelfBtn: string;
  savedToShelfToast: string;
  strokeLimitToast: string;
  canvasHintForBrush: (tool: SculptBrushTool, orbitMode: boolean) => string;
}

export const SCULPT_UI_STRINGS: Record<GameLangId, SculptBrushUiStrings> = {
  en: {
    panelTitle: 'Clay Brushes',
    brushLabels: {
      pull: 'Pull',
      push: 'Push',
      pinch: 'Pinch',
      smooth: 'Smooth',
    },
    mirrorLabel: 'Mirror',
    orbitLabel: 'Orbit',
    brushSizeLabel: 'Brush Size',
    strengthLabel: 'Strength',
    undoStrokeBtn: 'Undo Stroke',
    resetClayBtn: 'Reset Clay',
    startingClayHeading: 'Starting Clay',
    blankMoundLabel: 'Blank Mound',
    finishAndStyleCta: 'Finish & Style',
    saveToShelfBtn: 'Save to Shelf',
    savedToShelfToast: 'Saved sculpted figurine to your shelf!',
    strokeLimitToast: 'Brush stroke limit reached (24/24) — Undo or Reset to keep sculpting',
    canvasHintForBrush: (tool, orbitMode) =>
      orbitMode
        ? 'Drag to orbit 360° · Pick a brush to sculpt'
        : `Drag clay to ${tool} · Right-drag to orbit`,
  },
  kr: {
    panelTitle: '점토 브러시',
    brushLabels: {
      pull: '당기기',
      push: '누르기',
      pinch: '꼬집기',
      smooth: '다듬기',
    },
    mirrorLabel: '대칭',
    orbitLabel: '회전',
    brushSizeLabel: '브러시 크기',
    strengthLabel: '강도',
    undoStrokeBtn: '실행 취소',
    resetClayBtn: '점토 초기화',
    startingClayHeading: '시작 점토',
    blankMoundLabel: '빈 점토 덩이',
    finishAndStyleCta: '꾸미기 및 완성',
    saveToShelfBtn: '선반에 저장',
    savedToShelfToast: '조각한 작품을 선반에 저장했어요!',
    strokeLimitToast: '브러시 횟수 한도(24/24)에 도달했어요',
    canvasHintForBrush: (_tool, orbitMode) =>
      orbitMode
        ? '드래그하여 360° 회전 · 브러시로 전환해 조각'
        : '점토를 드래그해 조각 · 우클릭 드래그로 회전',
  },
  jp: {
    panelTitle: '粘土ブラシ',
    brushLabels: {
      pull: '引き出す',
      push: '押し込む',
      pinch: 'つまむ',
      smooth: 'なめらか',
    },
    mirrorLabel: '左右対称',
    orbitLabel: '回転',
    brushSizeLabel: 'ブラシサイズ',
    strengthLabel: '強さ',
    undoStrokeBtn: '1手戻す',
    resetClayBtn: '粘土リセット',
    startingClayHeading: 'ベースの粘土',
    blankMoundLabel: '無地の粘土玉',
    finishAndStyleCta: '仕上げ・飾り付け',
    saveToShelfBtn: '棚に保存',
    savedToShelfToast: '彫刻した作品を棚に保存しました！',
    strokeLimitToast: 'ブラシ回数上限（24/24）に達しました',
    canvasHintForBrush: (_tool, orbitMode) =>
      orbitMode
        ? 'ドラッグで360°回転 · ブラシ選択で造形'
        : '粘土をドラッグして造形 · 右ドラッグで回転',
  },
  fr: {
    panelTitle: 'Outils d’argile',
    brushLabels: {
      pull: 'Tirer',
      push: 'Pousser',
      pinch: 'Pincer',
      smooth: 'Lisser',
    },
    mirrorLabel: 'Miroir',
    orbitLabel: 'Orbite',
    brushSizeLabel: 'Taille du pinceau',
    strengthLabel: 'Intensité',
    undoStrokeBtn: 'Annuler trait',
    resetClayBtn: 'Réinitialiser',
    startingClayHeading: 'Argile de départ',
    blankMoundLabel: 'Boule vierge',
    finishAndStyleCta: 'Finir et décorer',
    saveToShelfBtn: 'Garder sur l’étagère',
    savedToShelfToast: 'Figurine sculptée enregistrée sur votre étagère !',
    strokeLimitToast: 'Limite de 24 traits atteinte — Annulez ou réinitialisez',
    canvasHintForBrush: (_tool, orbitMode) =>
      orbitMode
        ? 'Glissez pour tourner à 360° · Choisissez un outil'
        : 'Glissez sur l’argile pour sculpter · Clic droit pour tourner',
  },
  cn: {
    panelTitle: '塑形画笔',
    brushLabels: {
      pull: '拉出',
      push: '按压',
      pinch: '捏尖',
      smooth: '抹平',
    },
    mirrorLabel: '镜像',
    orbitLabel: '旋转',
    brushSizeLabel: '画笔大小',
    strengthLabel: '力度',
    undoStrokeBtn: '撤销一笔',
    resetClayBtn: '重置面团',
    startingClayHeading: '起始面团',
    blankMoundLabel: '空白面团',
    finishAndStyleCta: '装饰并完成',
    saveToShelfBtn: '保存到陈列架',
    savedToShelfToast: '已将雕塑作品保存到陈列架！',
    strokeLimitToast: '已达到画笔步数上限（24/24）',
    canvasHintForBrush: (_tool, orbitMode) =>
      orbitMode
        ? '拖动以360°旋转视角 · 选择画笔继续塑形'
        : '在面团上拖动塑形 · 右键拖动旋转视角',
  },
  ru: {
    panelTitle: 'Кисти для глины',
    brushLabels: {
      pull: 'Вытянуть',
      push: 'Вдавить',
      pinch: 'Защип',
      smooth: 'Сгладить',
    },
    mirrorLabel: 'Зеркало',
    orbitLabel: 'Орбита',
    brushSizeLabel: 'Размер кисти',
    strengthLabel: 'Сила',
    undoStrokeBtn: 'Отменить шаг',
    resetClayBtn: 'Сбросить глину',
    startingClayHeading: 'Основа из глины',
    blankMoundLabel: 'Чистый комок',
    finishAndStyleCta: 'Украсить и завершить',
    saveToShelfBtn: 'На полку',
    savedToShelfToast: 'Фигурка сохранена на вашу полку!',
    strokeLimitToast: 'Достигнут лимит шагов (24/24)',
    canvasHintForBrush: (_tool, orbitMode) =>
      orbitMode
        ? 'Тяните для вращения 360° · Выберите кисть для лепки'
        : 'Тяните по глине для лепки · ПКМ для вращения',
  },
  vi: {
    panelTitle: 'Cọ Nặn Bột',
    brushLabels: {
      pull: 'Kéo nổi',
      push: 'Ấn lõm',
      pinch: 'Véo nhọn',
      smooth: 'Vuốt mịn',
    },
    mirrorLabel: 'Đối xứng',
    orbitLabel: 'Xoay 360°',
    brushSizeLabel: 'Cỡ đầu cọ',
    strengthLabel: 'Lực ấn',
    undoStrokeBtn: 'Hoàn tác nét',
    resetClayBtn: 'Đặt lại bột',
    startingClayHeading: 'Khối bột khởi đầu',
    blankMoundLabel: 'Khối bột trơn',
    finishAndStyleCta: 'Trang trí & Hoàn thiện',
    saveToShelfBtn: 'Lưu vào kệ',
    savedToShelfToast: 'Đã lưu tác phẩm nặn vào kệ của bạn!',
    strokeLimitToast: 'Đã đạt giới hạn 24 nét cọ — Hoàn tác hoặc Đặt lại để nặn tiếp',
    canvasHintForBrush: (_tool, orbitMode) =>
      orbitMode
        ? 'Kéo để xoay 360° · Chọn cọ để tiếp tục nặn'
        : 'Kéo trực tiếp lên bột để nặn · Chuột phải để xoay',
  },
};

export function getSculptUiStrings(lang: GameLangId): SculptBrushUiStrings {
  return SCULPT_UI_STRINGS[lang] ?? SCULPT_UI_STRINGS.en;
}
