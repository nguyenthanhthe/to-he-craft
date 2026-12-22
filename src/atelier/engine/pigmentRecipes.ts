/**
 * Traditional Vietnamese Folk Natural Pigment System & Curated Two-Dye Clay Mixing Engine.
 * Pure framework-free TypeScript — shared by Canvas renderer, Postcard exporter, and Stage wall.
 */

export const PIGMENT_IDS = ['rice', 'gac', 'hoe', 'cham', 'nhonoi'] as const;
export type PigmentId = (typeof PIGMENT_IDS)[number];

export interface PigmentMeta {
  id: PigmentId;
  hex: string;
  highlightHex: string;
  shadowHex: string;
  rimHex: string;
  nameVi: string;
  nameEn: string;
  shortVi: string;
  shortEn: string;
  sourceVi: string;
  sourceEn: string;
  loreVi: string;
  loreEn: string;
}

export interface PigmentBlendResult {
  hex: string;
  highlightHex: string;
  shadowHex: string;
  rimHex: string;
  nameVi: string;
  nameEn: string;
  recipeKey: string;
}

export const FOLK_PIGMENTS: readonly PigmentMeta[] = [
  {
    id: 'rice',
    hex: '#F8F4EA',
    highlightHex: '#FFFFFF',
    shadowHex: '#D8CEB8',
    rimHex: '#FFFDF8',
    nameVi: 'Trắng Bột Gạo',
    nameEn: 'Sticky Rice White',
    shortVi: 'Bột Gạo',
    shortEn: 'Rice',
    sourceVi: 'Gạo nếp cái hoa vàng',
    sourceEn: 'Glutinous rice flour',
    loreVi: 'Cốt bột nếp dẻo thơm ngâm giã mịn, làm sáng dịu mọi sắc màu tự nhiên.',
    loreEn: 'Soft steamed glutinous rice dough that brightens and softens every natural dye.',
  },
  {
    id: 'gac',
    hex: '#E11D48',
    highlightHex: '#FB7185',
    shadowHex: '#9F1239',
    rimHex: '#FDA4AF',
    nameVi: 'Đỏ Quả Gấc',
    nameEn: 'Crimson Gac Fruit',
    shortVi: 'Quả Gấc',
    shortEn: 'Gac Red',
    sourceVi: 'Màng đỏ quả gấc chín',
    sourceEn: 'Ripe Vietnamese gac fruit',
    loreVi: 'Sắc son ấm áp tượng trưng cho niềm vui lễ hội và may mắn đầu xuân.',
    loreEn: 'Festive vermilion-crimson from ripe gac fruit symbolizing joy and good fortune.',
  },
  {
    id: 'hoe',
    hex: '#EAB308',
    highlightHex: '#FDE047',
    shadowHex: '#A16207',
    rimHex: '#FEF08A',
    nameVi: 'Vàng Hoa Hòe',
    nameEn: 'Golden Hoa Hoe',
    shortVi: 'Hoa Hòe',
    shortEn: 'Gold',
    sourceVi: 'Nụ hoa hòe & quả dành dành',
    sourceEn: 'Pagoda-tree blossom & gardenia',
    loreVi: 'Vàng rực rỡ như ánh nắng đồng quê, pha cùng gấc ra sắc cam hoàng hôn.',
    loreEn: 'Sunlit golden yellow brewed from pagoda blossoms and gardenia pods.',
  },
  {
    id: 'cham',
    hex: '#059669',
    highlightHex: '#34D399',
    shadowHex: '#065F46',
    rimHex: '#6EE7B7',
    nameVi: 'Xanh Lá Chàm',
    nameEn: 'Forest Indigo Leaf',
    shortVi: 'Lá Chàm',
    shortEn: 'Indigo',
    sourceVi: 'Lá chàm & lá riềng giã nhuyễn',
    sourceEn: 'Crushed indigo & galangal leaves',
    loreVi: 'Sắc xanh mướt của lũy tre làng và lá sen đồng bằng Bắc Bộ.',
    loreEn: 'Fresh herbal emerald drawn from crushed indigo and galangal leaves.',
  },
  {
    id: 'nhonoi',
    hex: '#1E293B',
    highlightHex: '#475569',
    shadowHex: '#090E1A',
    rimHex: '#64748B',
    nameVi: 'Đen Nhọ Nồi',
    nameEn: 'Charcoal Ink Black',
    shortVi: 'Nhọ Nồi',
    shortEn: 'Ink',
    sourceVi: 'Than rơm nếp & cây nhọ nồi',
    sourceEn: 'Roasted rice straw & ink plant',
    loreVi: 'Màu mực dân gian giúp điểm nhãn sống động và tạo sắc sơn mài trầm ấm.',
    loreEn: 'Traditional folk ink used for sparkling eyes and deep lacquer accents.',
  },
] as const;

const PIGMENT_MAP: Record<PigmentId, PigmentMeta> = {
  rice: FOLK_PIGMENTS[0],
  gac: FOLK_PIGMENTS[1],
  hoe: FOLK_PIGMENTS[2],
  cham: FOLK_PIGMENTS[3],
  nhonoi: FOLK_PIGMENTS[4],
};

interface CuratedRecipe {
  hex: string;
  highlightHex: string;
  shadowHex: string;
  rimHex: string;
  nameVi: string;
  nameEn: string;
}

/** Curated recipes keyed by alphabetically sorted `${a}+${b}` so every pair looks luminous. */
const PAIR_RECIPES: Record<string, CuratedRecipe> = {
  'gac+hoe': {
    hex: '#F97316',
    highlightHex: '#FDBA74',
    shadowHex: '#C2410C',
    rimHex: '#FED7AA',
    nameVi: 'Cam Hoàng Hôn',
    nameEn: 'Sunset Persimmon',
  },
  'gac+rice': {
    hex: '#F472B6',
    highlightHex: '#FBCFE8',
    shadowHex: '#BE185D',
    rimHex: '#FCE7F3',
    nameVi: 'Hồng Cánh Sen',
    nameEn: 'Lotus Petal Pink',
  },
  'cham+hoe': {
    hex: '#65A30D',
    highlightHex: '#BEF264',
    shadowHex: '#3F6212',
    rimHex: '#D9F99D',
    nameVi: 'Xanh Đọt Tre',
    nameEn: 'Young Bamboo Green',
  },
  'cham+gac': {
    hex: '#7C3AED',
    highlightHex: '#C4B5FD',
    shadowHex: '#4C1D95',
    rimHex: '#DDD6FE',
    nameVi: 'Tím Cố Đô Huế',
    nameEn: 'Royal Hue Purple',
  },
  'cham+rice': {
    hex: '#34D399',
    highlightHex: '#A7F3D0',
    shadowHex: '#047857',
    rimHex: '#D1FAE5',
    nameVi: 'Xanh Ngọc Bích',
    nameEn: 'Jade Mist',
  },
  'hoe+rice': {
    hex: '#FDE047',
    highlightHex: '#FEF9C3',
    shadowHex: '#CA8A04',
    rimHex: '#FEFCE8',
    nameVi: 'Vàng Cốm Non',
    nameEn: 'Sticky-Rice Cream',
  },
  'nhonoi+rice': {
    hex: '#64748B',
    highlightHex: '#CBD5E1',
    shadowHex: '#334155',
    rimHex: '#E2E8F0',
    nameVi: 'Xám Men Gốm',
    nameEn: 'Ceramic Mist',
  },
  'gac+nhonoi': {
    hex: '#9F1239',
    highlightHex: '#F43F5E',
    shadowHex: '#4C0519',
    rimHex: '#FB7185',
    nameVi: 'Đỏ Sơn Mài',
    nameEn: 'Lacquer Crimson',
  },
  'hoe+nhonoi': {
    hex: '#B45309',
    highlightHex: '#F59E0B',
    shadowHex: '#78350F',
    rimHex: '#FCD34D',
    nameVi: 'Nâu Đất Nung',
    nameEn: 'Warm Terracotta',
  },
  'cham+nhonoi': {
    hex: '#0F766E',
    highlightHex: '#2DD4BF',
    shadowHex: '#115E59',
    rimHex: '#99F6E4',
    nameVi: 'Xanh Lam Chàm',
    nameEn: 'Deep Indigo Teal',
  },
};

export function getPigmentMeta(id: PigmentId): PigmentMeta {
  return PIGMENT_MAP[id] ?? FOLK_PIGMENTS[0];
}

export function getRecipeKey(p1: PigmentId, p2: PigmentId): string {
  if (p1 === p2) return p1;
  return p1 < p2 ? `${p1}+${p2}` : `${p2}+${p1}`;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function interpolateHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = r1 + (r2 - r1) * clamped;
  const g = g1 + (g2 - g1) * clamped;
  const b = b1 + (b2 - b1) * clamped;
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`.toUpperCase();
}

/** True when a clay surface hex is dark enough to need cream/gold lacquer contrast accents. */
export function isDarkClayHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma < 0.34;
}

/**
 * Deterministic botanical pigment blending with continuous ratio support.
 * `ratio` (`0..1`, default `0.5`):
 *  - `0`   -> pure `p1`
 *  - `0.5` -> curated 50/50 botanical midpoint (order-invariant)
 *  - `1`   -> pure `p2`
 * Values in `(0, 0.5)` interpolate from `p1` to the curated midpoint;
 * values in `(0.5, 1)` interpolate from the curated midpoint to `p2`.
 */
export function mixPigments(
  p1: PigmentId,
  p2: PigmentId,
  ratio = 0.5,
): PigmentBlendResult {
  const m1 = getPigmentMeta(p1);
  const m2 = getPigmentMeta(p2);
  const recipeKey = getRecipeKey(p1, p2);
  const clampedRatio = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0.5));

  if (p1 === p2) {
    return {
      hex: m1.hex,
      highlightHex: m1.highlightHex,
      shadowHex: m1.shadowHex,
      rimHex: m1.rimHex,
      nameVi: m1.nameVi,
      nameEn: m1.nameEn,
      recipeKey,
    };
  }

  if (clampedRatio <= 0.001) {
    return {
      hex: m1.hex,
      highlightHex: m1.highlightHex,
      shadowHex: m1.shadowHex,
      rimHex: m1.rimHex,
      nameVi: m1.nameVi,
      nameEn: m1.nameEn,
      recipeKey,
    };
  }

  if (clampedRatio >= 0.999) {
    return {
      hex: m2.hex,
      highlightHex: m2.highlightHex,
      shadowHex: m2.shadowHex,
      rimHex: m2.rimHex,
      nameVi: m2.nameVi,
      nameEn: m2.nameEn,
      recipeKey,
    };
  }

  const recipe = PAIR_RECIPES[recipeKey];
  if (!recipe) {
    return {
      hex: interpolateHex(m1.hex, m2.hex, clampedRatio),
      highlightHex: interpolateHex(m1.highlightHex, m2.highlightHex, clampedRatio),
      shadowHex: interpolateHex(m1.shadowHex, m2.shadowHex, clampedRatio),
      rimHex: interpolateHex(m1.rimHex, m2.rimHex, clampedRatio),
      nameVi: `${m1.nameVi} + ${m2.nameVi}`,
      nameEn: `${m1.nameEn} + ${m2.nameEn}`,
      recipeKey,
    };
  }

  if (Math.abs(clampedRatio - 0.5) <= 0.001) {
    return {
      ...recipe,
      recipeKey,
    };
  }

  if (clampedRatio < 0.5) {
    const t = clampedRatio * 2;
    return {
      hex: interpolateHex(m1.hex, recipe.hex, t),
      highlightHex: interpolateHex(m1.highlightHex, recipe.highlightHex, t),
      shadowHex: interpolateHex(m1.shadowHex, recipe.shadowHex, t),
      rimHex: interpolateHex(m1.rimHex, recipe.rimHex, t),
      nameVi: recipe.nameVi,
      nameEn: recipe.nameEn,
      recipeKey,
    };
  }

  const t = (clampedRatio - 0.5) * 2;
  return {
    hex: interpolateHex(recipe.hex, m2.hex, t),
    highlightHex: interpolateHex(recipe.highlightHex, m2.highlightHex, t),
    shadowHex: interpolateHex(recipe.shadowHex, m2.shadowHex, t),
    rimHex: interpolateHex(recipe.rimHex, m2.rimHex, t),
    nameVi: recipe.nameVi,
    nameEn: recipe.nameEn,
    recipeKey,
  };
}
