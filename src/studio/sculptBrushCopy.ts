import type { StudioLang } from './copy';
import type { ClayBrushTool } from '@/game/engine/tohe3d/clayBrushEngine';

export interface SculptBrushCopy {
  toggleOn: string;
  toggleOff: string;
  panelTitle: string;
  tools: Record<ClayBrushTool, string>;
  sizeLabel: string;
  strengthLabel: string;
  symmetryOn: string;
  symmetryOff: string;
  undoStroke: string;
  resetSculpt: string;
  hint: (used: number, max: number) => string;
}

export const SCULPT_BRUSH_COPY: Record<StudioLang, SculptBrushCopy> = {
  vi: {
    toggleOn: 'Nặn 3D',
    toggleOff: 'Xoay mô hình',
    panelTitle: 'Cọ nặn đất sét 3D',
    tools: {
      push: 'Đẩy lõm',
      inflate: 'Phồng lên',
      pinch: 'Véo nhọn',
      smooth: 'Vuốt mịn',
    },
    sizeLabel: 'Cỡ cọ',
    strengthLabel: 'Lực nặn',
    symmetryOn: 'Đối xứng X: Bật',
    symmetryOff: 'Đối xứng X: Tắt',
    undoStroke: 'Hoàn tác nét nặn',
    resetSculpt: 'Đặt lại dáng gốc',
    hint: (used, max) => `Kéo trực tiếp trên thân tượng để nặn đất sét (${used}/${max} điểm).`,
  },
  en: {
    toggleOn: '3D Sculpt',
    toggleOff: 'Rotate Figurine',
    panelTitle: '3D Clay Sculpting Brushes',
    tools: {
      push: 'Push',
      inflate: 'Inflate',
      pinch: 'Pinch',
      smooth: 'Smooth',
    },
    sizeLabel: 'Brush size',
    strengthLabel: 'Strength',
    symmetryOn: 'X-Symmetry: On',
    symmetryOff: 'X-Symmetry: Off',
    undoStroke: 'Undo sculpt stroke',
    resetSculpt: 'Reset sculpt',
    hint: (used, max) => `Drag directly on the figurine to sculpt clay (${used}/${max} stamps).`,
  },
  ja: {
    toggleOn: '3D造形',
    toggleOff: '回転に戻る',
    panelTitle: '3D粘土ブラシ',
    tools: {
      push: '押す',
      inflate: '膨らませる',
      pinch: 'つまむ',
      smooth: '滑らか',
    },
    sizeLabel: 'サイズ',
    strengthLabel: '強さ',
    symmetryOn: '左右対称: オン',
    symmetryOff: '左右対称: オフ',
    undoStroke: '造形を戻す',
    resetSculpt: '造形リセット',
    hint: (used, max) => `人形を直接ドラッグして粘土を造形 (${used}/${max})。`,
  },
  ko: {
    toggleOn: '3D 조형',
    toggleOff: '회전 모드',
    panelTitle: '3D 점토 브러시',
    tools: {
      push: '누르기',
      inflate: '부풀리기',
      pinch: '꼬집기',
      smooth: '다듬기',
    },
    sizeLabel: '브러시 크기',
    strengthLabel: '강도',
    symmetryOn: '좌우 대칭: 켜짐',
    symmetryOff: '좌우 대칭: 꺼짐',
    undoStroke: '조형 실행 취소',
    resetSculpt: '조형 초기화',
    hint: (used, max) => `인형 표면을 직접 드래그해 점토를 다듬으세요 (${used}/${max}).`,
  },
  zh: {
    toggleOn: '3D塑形',
    toggleOff: '旋转查看',
    panelTitle: '3D泥塑画笔',
    tools: {
      push: '按压',
      inflate: '膨起',
      pinch: '捏尖',
      smooth: '抹平',
    },
    sizeLabel: '笔刷大小',
    strengthLabel: '力度',
    symmetryOn: '左右对称：开',
    symmetryOff: '左右对称：关',
    undoStroke: '撤销塑形',
    resetSculpt: '重置塑形',
    hint: (used, max) => `直接在人偶表面拖动塑形 (${used}/${max})。`,
  },
  fr: {
    toggleOn: 'Sculpter 3D',
    toggleOff: 'Tourner',
    panelTitle: 'Pinceaux d’argile 3D',
    tools: {
      push: 'Pousser',
      inflate: 'Gonfler',
      pinch: 'Pincer',
      smooth: 'Lisser',
    },
    sizeLabel: 'Taille',
    strengthLabel: 'Force',
    symmetryOn: 'Symétrie X : Oui',
    symmetryOff: 'Symétrie X : Non',
    undoStroke: 'Annuler le trait',
    resetSculpt: 'Réinitialiser',
    hint: (used, max) => `Glissez sur la figurine pour sculpter l’argile (${used}/${max}).`,
  },
  es: {
    toggleOn: 'Esculpir 3D',
    toggleOff: 'Rotar figura',
    panelTitle: 'Pinceles de arcilla 3D',
    tools: {
      push: 'Empujar',
      inflate: 'Inflar',
      pinch: 'Pellizcar',
      smooth: 'Suavizar',
    },
    sizeLabel: 'Tamaño',
    strengthLabel: 'Fuerza',
    symmetryOn: 'Simetría X: Sí',
    symmetryOff: 'Simetría X: No',
    undoStroke: 'Deshacer trazo',
    resetSculpt: 'Reiniciar escultura',
    hint: (used, max) => `Arrastra sobre la figura para modelar la arcilla (${used}/${max}).`,
  },
  de: {
    toggleOn: '3D-Formen',
    toggleOff: 'Figur drehen',
    panelTitle: '3D-Tonpinsel',
    tools: {
      push: 'Drücken',
      inflate: 'Aufblasen',
      pinch: 'Kneifen',
      smooth: 'Glätten',
    },
    sizeLabel: 'Größe',
    strengthLabel: 'Stärke',
    symmetryOn: 'X-Symmetrie: An',
    symmetryOff: 'X-Symmetrie: Aus',
    undoStroke: 'Strich rückgängig',
    resetSculpt: 'Form zurücksetzen',
    hint: (used, max) => `Direkt über die Figur ziehen, um den Ton zu formen (${used}/${max}).`,
  },
  th: {
    toggleOn: 'ปั้น 3D',
    toggleOff: 'หมุนตุ๊กตา',
    panelTitle: 'แปรงปั้นดินเหนียว 3D',
    tools: {
      push: 'กดลง',
      inflate: 'พองขึ้น',
      pinch: 'หยิกแหลม',
      smooth: 'เกลี่ยเรียบ',
    },
    sizeLabel: 'ขนาดแปรง',
    strengthLabel: 'แรงกด',
    symmetryOn: 'สมมาตร X: เปิด',
    symmetryOff: 'สมมาตร X: ปิด',
    undoStroke: 'เลิกทำรอยปั้น',
    resetSculpt: 'รีเซ็ตรูปปั้น',
    hint: (used, max) => `ลากบนตัวตุ๊กตาเพื่อปั้นดินโดยตรง (${used}/${max})`,
  },
  id: {
    toggleOn: 'Pahat 3D',
    toggleOff: 'Putar Figur',
    panelTitle: 'Kuas Tanah Liat 3D',
    tools: {
      push: 'Tekan',
      inflate: 'Gembungkan',
      pinch: 'Cubit',
      smooth: 'Haluskan',
    },
    sizeLabel: 'Ukuran kuas',
    strengthLabel: 'Kekuatan',
    symmetryOn: 'Simetri X: Aktif',
    symmetryOff: 'Simetri X: Mati',
    undoStroke: 'Urungkan pahatan',
    resetSculpt: 'Atur ulang pahatan',
    hint: (used, max) => `Seret langsung pada figur untuk memahat tanah liat (${used}/${max}).`,
  },
  pt: {
    toggleOn: 'Esculpir 3D',
    toggleOff: 'Girar figura',
    panelTitle: 'Pincéis de argila 3D',
    tools: {
      push: 'Empurrar',
      inflate: 'Inflar',
      pinch: 'Beliscar',
      smooth: 'Suavizar',
    },
    sizeLabel: 'Tamanho',
    strengthLabel: 'Força',
    symmetryOn: 'Simetria X: Sim',
    symmetryOff: 'Simetria X: Não',
    undoStroke: 'Desfazer traço',
    resetSculpt: 'Redefinir escultura',
    hint: (used, max) => `Arraste sobre a figura para esculpir a argila (${used}/${max}).`,
  },
  ar: {
    toggleOn: 'نحت ثلاثي الأبعاد',
    toggleOff: 'تدوير المجسم',
    panelTitle: 'فرش نحت الصلصال ثلاثي الأبعاد',
    tools: {
      push: 'دفع',
      inflate: 'نفخ',
      pinch: 'قرص',
      smooth: 'تنعيم',
    },
    sizeLabel: 'حجم الفرشاة',
    strengthLabel: 'القوة',
    symmetryOn: 'تماثل X: مفعل',
    symmetryOff: 'تماثل X: متوقف',
    undoStroke: 'تراجع عن النحت',
    resetSculpt: 'إعادة تعيين النحت',
    hint: (used, max) => `اسحب مباشرة على المجسم لنحت الصلصال (${used}/${max}).`,
  },
};

export function getSculptBrushCopy(lang: StudioLang): SculptBrushCopy {
  return SCULPT_BRUSH_COPY[lang] ?? SCULPT_BRUSH_COPY.en;
}
