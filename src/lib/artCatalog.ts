/**
 * Tò He — Danh mục Tác phẩm Đất Nặn Thủ Công Folk Clay & Nghệ nhân 6 Khoa Festival.
 * Ẩn dụ cốt lõi: "Nặn Tò He = Nặn Sắc Thái Từ Vựng"
 * Bột gạo thô (A2) → 4 màu thực vật gốc làng Folk Clay (Chàm · Nghệ/Hòe · Gấc · Nhọ nồi + Lam Festival) → Tượng ngũ sắc (C2).
 * Toàn bộ ảnh tách nền alpha AVIF/WebP được nén tại scripts/optimize-art.mjs (~153 KB tổng cho 7 tác phẩm).
 */

import type { FacultyTrackId } from '@/data/ulisMultilangData';

export interface ToHeFigurineMeta {
  trackId: FacultyTrackId;
  code: 'EN' | 'KR' | 'JP' | 'FR' | 'CN' | 'RU';
  /** Fallback WebP 512px path (also kept as `image` for ergonomic usage). */
  image: string;
  avif: string;
  webp: string;
  thumbAvif: string;
  thumbWebp: string;
  figurineName: string;
  craftSubtitle: string;
  culturalMotif: string;
  pigmentName: string;
  accentHex: string;
  tintBg: string;
  borderHex: string;
  defaultCampaignId: string;
  speechLang: string;
}

export const TOHE_HERO_ART = {
  avif: '/art/tohe-atelier-hero.avif',
  webp: '/art/tohe-atelier-hero.webp',
  width: 1280,
  height: 720,
} as const;

export const TOHE_PIGMENT_STEPS = [
  { level: 'A2', label: 'Bột Gạo', meaning: 'Thân mật · Nền mộc', hex: '#94A3B8', bg: '#F1F5F9' },
  { level: 'B1', label: 'Lá Chàm', meaning: 'Trung tính · Đúng mực', hex: '#059669', bg: '#ECFDF5' },
  { level: 'B2', label: 'Hoa Hòe', meaning: 'Rõ nét · Chuyên nghiệp', hex: '#D97706', bg: '#FFFBEB' },
  { level: 'C1', label: 'Quả Gấc', meaning: 'Tinh tế · Chuyên sâu', hex: '#E11D48', bg: '#FFF1F2' },
  { level: 'C2', label: 'Lam Cổ', meaning: 'Trang trọng · Bậc thầy', hex: '#1D4ED8', bg: '#EFF6FF' },
] as const;

export const TOHE_FIGURINES: Record<FacultyTrackId, ToHeFigurineMeta> = {
  en: {
    trackId: 'en',
    code: 'EN',
    image: '/art/tohe-en-512.webp',
    avif: '/art/tohe-en-512.avif',
    webp: '/art/tohe-en-512.webp',
    thumbAvif: '/art/tohe-en-160.avif',
    thumbWebp: '/art/tohe-en-160.webp',
    figurineName: 'Tò He Học giả Homies',
    craftSubtitle: 'Khoa Anh · Sắc thái Register A2→C2',
    culturalMotif: 'Khăn len nghệ & sổ tay học thuật',
    pigmentName: 'Lam Học Thuật',
    accentHex: '#1D4ED8',
    tintBg: '#EFF6FF',
    borderHex: '#BFDBFE',
    defaultCampaignId: 'en-academic-homies',
    speechLang: 'en-US',
  },
  kr: {
    trackId: 'kr',
    code: 'KR',
    image: '/art/tohe-kr-512.webp',
    avif: '/art/tohe-kr-512.avif',
    webp: '/art/tohe-kr-512.webp',
    thumbAvif: '/art/tohe-kr-160.avif',
    thumbWebp: '/art/tohe-kr-160.webp',
    figurineName: 'Tò He Tiền bối Hanbok',
    craftSubtitle: 'Khoa Hàn · Kính ngữ & Nunchi',
    culturalMotif: 'Áo Hanbok lá chàm & cúi chào chuẩn mực',
    pigmentName: 'Xanh Lá Chàm',
    accentHex: '#059669',
    tintBg: '#ECFDF5',
    borderHex: '#A7F3D0',
    defaultCampaignId: 'kr-sunbae-etiquette',
    speechLang: 'ko-KR',
  },
  jp: {
    trackId: 'jp',
    code: 'JP',
    image: '/art/tohe-jp-512.webp',
    avif: '/art/tohe-jp-512.avif',
    webp: '/art/tohe-jp-512.webp',
    thumbAvif: '/art/tohe-jp-160.avif',
    thumbWebp: '/art/tohe-jp-160.webp',
    figurineName: 'Tò He Giáo sư Quạt Sensu',
    craftSubtitle: 'Khoa Nhật · Honne & Tatemae',
    culturalMotif: 'Áo Haori chàm & quạt gấc hoa anh đào',
    pigmentName: 'Đỏ Quả Gấc',
    accentHex: '#E11D48',
    tintBg: '#FFF1F2',
    borderHex: '#FECDD3',
    defaultCampaignId: 'jp-honne-tatemae',
    speechLang: 'ja-JP',
  },
  fr: {
    trackId: 'fr',
    code: 'FR',
    image: '/art/tohe-fr-512.webp',
    avif: '/art/tohe-fr-512.avif',
    webp: '/art/tohe-fr-512.webp',
    thumbAvif: '/art/tohe-fr-160.avif',
    thumbWebp: '/art/tohe-fr-160.webp',
    figurineName: 'Tò He Triết gia Paris',
    craftSubtitle: 'Khoa Pháp · Phản biện & Pudeur',
    culturalMotif: 'Mũ nồi đỏ son & bút máy học thuật',
    pigmentName: 'Đỏ Son Gấc',
    accentHex: '#BE123C',
    tintBg: '#FFF1F2',
    borderHex: '#FECDD3',
    defaultCampaignId: 'khoa-phap',
    speechLang: 'fr-FR',
  },
  cn: {
    trackId: 'cn',
    code: 'CN',
    image: '/art/tohe-cn-512.webp',
    avif: '/art/tohe-cn-512.avif',
    webp: '/art/tohe-cn-512.webp',
    thumbAvif: '/art/tohe-cn-160.avif',
    thumbWebp: '/art/tohe-cn-160.webp',
    figurineName: 'Tò He Nghệ nhân Trà đạo',
    craftSubtitle: 'Khoa Trung · Thể diện & Mianzi',
    culturalMotif: 'Áo Đường trang chàm & chén trà tử sa',
    pigmentName: 'Vàng Hoa Hòe',
    accentHex: '#D97706',
    tintBg: '#FFFBEB',
    borderHex: '#FDE68A',
    defaultCampaignId: 'cn-kr-etiquette',
    speechLang: 'zh-CN',
  },
  ru: {
    trackId: 'ru',
    code: 'RU',
    image: '/art/tohe-ru-512.webp',
    avif: '/art/tohe-ru-512.avif',
    webp: '/art/tohe-ru-512.webp',
    thumbAvif: '/art/tohe-ru-160.avif',
    thumbWebp: '/art/tohe-ru-160.webp',
    figurineName: 'Tò He Văn hào Moscow',
    craftSubtitle: 'Khoa Nga · Xưng hô Ты/Вы & Văn phong',
    culturalMotif: 'Mũ Ushanka viền gấc & bút lông ngỗng',
    pigmentName: 'Chàm Mùa Đông',
    accentHex: '#4338CA',
    tintBg: '#EEF2FF',
    borderHex: '#C7D2FE',
    defaultCampaignId: 'ru-academic-moscow',
    speechLang: 'ru-RU',
  },
};

export function getFigurineByCampaignId(campaignId: string): ToHeFigurineMeta {
  const id = campaignId.toLowerCase();
  if (id.includes('jp') || id.includes('ho-dinh') || id.includes('japan')) return TOHE_FIGURINES.jp;
  if (id.includes('kr') && !id.includes('cn-kr')) return TOHE_FIGURINES.kr;
  if (id.includes('fr') || id.includes('phap')) return TOHE_FIGURINES.fr;
  if (id.includes('cn') || id.includes('gate')) return TOHE_FIGURINES.cn;
  if (id.includes('ru') || id.includes('nga') || id.includes('moscow')) return TOHE_FIGURINES.ru;
  return TOHE_FIGURINES.en;
}
