/**
 * Tò He Cultural Heritage Codex, Botanical Dye Guide, and Seasonal Festival Themes.
 * Pure framework-free TypeScript shared by StudioApp, StudioWorkshop, and StudioCodexModal.
 */

import {
  FOLK_PIGMENTS,
  mixPigments,
  type PigmentBlendResult,
  type PigmentId,
} from '@/atelier/engine/pigmentRecipes';
import type { FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import type { StudioLang } from './copy';

export const STUDIO_FESTIVAL_IDS = ['default', 'tet', 'trungthu', 'village'] as const;
export type StudioFestivalId = (typeof STUDIO_FESTIVAL_IDS)[number];

export const STUDIO_FESTIVAL_STORAGE_KEY = 'tohe_studio_festival_v1';

export interface StudioFestivalMeta {
  id: StudioFestivalId;
  nameVi: string;
  nameEn: string;
  seasonVi: string;
  seasonEn: string;
  descVi: string;
  descEn: string;
  recommendedLight: FestivalTimeOfDay;
  swatches: readonly [string, string, string];
}

export const STUDIO_FESTIVALS: readonly StudioFestivalMeta[] = [
  {
    id: 'default',
    nameVi: 'Giấy Dó Cổ Truyền',
    nameEn: 'Artisan Dó Paper',
    seasonVi: 'Quanh năm',
    seasonEn: 'Year-round',
    descVi: 'Tông giấy dó mộc mạc cùng khung son nâu cổ điển của sạp nặn Tò He.',
    descEn: 'Warm handmade Dó paper with classic vermilion-and-ochre artisan stall framing.',
    recommendedLight: 'morning',
    swatches: ['#faedcf', '#972d1b', '#d29449'],
  },
  {
    id: 'tet',
    nameVi: 'Tết Nguyên Đán',
    nameEn: 'Lunar New Year (Tết)',
    seasonVi: 'Mùa Xuân',
    seasonEn: 'Spring',
    descVi: 'Sắc đào phai, son đỏ lì xì và ánh nắng vàng ấm mừng năm mới sum vầy.',
    descEn: 'Peach blossom cream, festive vermilion red, and golden spring sunlight for Lunar New Year.',
    recommendedLight: 'golden',
    swatches: ['#fde7df', '#b91c1c', '#eab308'],
  },
  {
    id: 'trungthu',
    nameVi: 'Tết Trung Thu',
    nameEn: 'Mid-Autumn Moon Festival',
    seasonVi: 'Rằm tháng Tám',
    seasonEn: 'Autumn Full Moon',
    descVi: 'Ánh đèn lồng hổ phách dịu ấm hòa cùng sắc đêm rước đèn phá cỗ.',
    descEn: 'Warm lantern amber and moonlit indigo inspired by star-lantern Mid-Autumn parades.',
    recommendedLight: 'lantern',
    swatches: ['#1f2937', '#f59e0b', '#fbbf24'],
  },
  {
    id: 'village',
    nameVi: 'Lễ Hội Làng Quê',
    nameEn: 'Village Harvest Festival',
    seasonVi: 'Hội Xuân & Hội Mùa',
    seasonEn: 'Harvest & Courtyard Fair',
    descVi: 'Sắc xanh tre làng thanh mát kết hợp ánh nắng sân đình rộn ràng tiếng trống hội.',
    descEn: 'Fresh bamboo jade and sunlit courtyard ochre celebrating lively rural fairs.',
    recommendedLight: 'morning',
    swatches: ['#e8f2e4', '#166534', '#c58b2b'],
  },
] as const;

export interface HeritageChapter {
  id: string;
  tagVi: string;
  tagEn: string;
  titleVi: string;
  titleEn: string;
  bodyVi: string;
  bodyEn: string;
}

export const HERITAGE_CHAPTERS: readonly HeritageChapter[] = [
  {
    id: 'origins',
    tagVi: 'Di sản lâu đời',
    tagEn: 'Long-standing Craft',
    titleVi: 'Nghề Nặn Tò He Đồng Bằng Bắc Bộ',
    titleEn: 'Rice-Dough Sculpting of the Northern Delta',
    bodyVi:
      'Tò He là đồ chơi dân gian truyền thống của Việt Nam, được nặn thủ công từ bột gạo nếp pha gạo tẻ hấp chín. Ban đầu những hình thú, hoa quả bằng bột được dùng làm lễ vật cúng tế trong hội làng, rồi dần trở thành món quà tuổi thơ rực rỡ sắc màu.',
    bodyEn:
      'Tò He is a centuries-old Vietnamese folk toy sculpted entirely by hand from steamed glutinous rice dough. Originally crafted as edible ceremonial offerings shaped like animals and blossoms, these vibrant figurines became beloved childhood treasures at village fairs.',
  },
  {
    id: 'whistle',
    tagVi: 'Nguồn gốc tên gọi',
    tagEn: 'Origin of the Name',
    titleVi: 'Tiếng Còi "Tò Te" Trên Que Tre',
    titleEn: 'The "Tò Te" Bamboo Whistle',
    bodyVi:
      'Xưa kia, nghệ nhân thường gắn một chiếc kèn ống nhỏ làm từ thân trúc hoặc lá kè dưới chân con giống. Khi trẻ em thổi vào sẽ vang lên âm thanh "tò te, tò he" vui tai — từ đó cái tên Tò He thân thương ra đời.',
    bodyEn:
      'Historically, artisans mounted figurines on slender bamboo sticks fitted with a tiny reed whistle at the base. When children blew into the pipe, it sang out a cheerful "tò te" note — inspiring the affectionate name Tò He.',
  },
  {
    id: 'dough-craft',
    tagVi: 'Kỹ thuật thủ công',
    tagEn: 'Artisan Technique',
    titleVi: 'Bột Nếp Dẻo & Lược Tre Tạo Hình',
    titleEn: 'Steamed Rice Dough & Bamboo Comb',
    bodyVi:
      'Gạo nếp cái hoa vàng được ngâm kỹ, xay ướt, luộc chín rồi nhào đều tay đến khi mịn dẻo không dính. Nghệ nhân chỉ cần đôi bàn tay khéo léo, một chiếc lược tre nhỏ và que tăm để vuốt dáng, khắc vảy rồng, cánh sen hay nếp áo.',
    bodyEn:
      'Artisans soak and wet-grind glutinous rice, boil the paste, and knead it until silky and pliable. Using only fingertips, a tiny bamboo comb, and a wooden pin, they pinch petals, carve dragon scales, and coax lively expressions out of warm dough.',
  },
  {
    id: 'world-folk',
    tagVi: 'Giao thoa văn hóa',
    tagEn: 'Global Folk Traditions',
    titleVi: 'Sắc Màu Thiên Nhiên & Tượng Đất Dân Gian Thế Giới',
    titleEn: 'Botanical Pigments & World Folk Figurines',
    bodyVi:
      'Màu truyền thống bắt nguồn từ thảo mộc: đỏ quả gấc, vàng hoa hòe, xanh lá chàm, đen nhọ nồi và trắng bột gạo; nay nhiều nghệ nhân cũng dùng thêm màu thực phẩm. Trong xưởng Tò He, sắc bột Việt còn hòa quyện cùng các biểu tượng dân gian thế giới như Daruma Nhật Bản, búp bê Hanbok Hàn Quốc hay linh thú Alebrije Mexico.',
    bodyEn:
      'Traditional dyes come from plants: ripe gấc fruit red, pagoda-tree blossom gold, crushed indigo leaf green, false daisy ink, and rice white; modern makers may also use food coloring. In the Studio, this Vietnamese palette celebrates global folk clay traditions including Japanese Daruma, Korean Hanbok dolls, and Mexican Alebrijes.',
  },
  {
    id: 'craft-dough-colors',
    tagVi: 'Sổ nghề · Bột & Màu',
    tagEn: 'Craft Note · Dough & Color',
    titleVi: 'Bột gạo và sắc màu tự nhiên',
    titleEn: 'Rice Dough and Natural Colors',
    bodyVi:
      'Bột tò he làm từ gạo tẻ trộn gạo nếp, ngâm xay, nhào kỹ rồi luộc chín. Theo nghệ nhân Đặng Văn Hậu, thợ phải chỉnh độ dẻo theo thời tiết. Truyền thống dùng bốn màu từ quả gấc, hoa hòe, lá chàm và nhọ nồi, còn nay nhiều thợ dùng thêm màu thực phẩm.',
    bodyEn:
      'Tò he dough mixes plain and glutinous rice, soaked, ground, kneaded, and boiled. Artisan Đặng Văn Hậu notes that dough softness must be adjusted for the weather. Traditional accounts cite four plant dyes from gấc fruit, pagoda tree buds, indigo leaves, and false daisy leaves, while modern makers also use food coloring.',
  },
  {
    id: 'craft-bare-hands',
    tagVi: 'Sổ nghề · Dụng cụ tay',
    tagEn: 'Craft Note · Hand Tools',
    titleVi: 'Đôi tay trần, que tre và chiếc lược nhỏ',
    titleEn: 'Bare Hands, Bamboo Stick, and a Small Comb',
    bodyVi:
      'Dụng cụ nặn tò he rất giản dị: que tre, dao nhỏ, sáp ong chống dính và một chiếc lược. Nghệ nhân Đặng Đình Hơn chia sẻ ông ấn, vuốt, tạo vân bằng que tre và lược gãy, không cần khuôn đúc hay bản vẽ, hoàn thành hình nặn chỉ trong vài phút.',
    bodyEn:
      'Tò he tools stay remarkably simple: a bamboo stick, a small knife, beeswax to prevent sticking, and a repurposed small comb. Artisan Đặng Đình Hơn shares that he presses, smooths, and carves textures using only a bamboo stick and a small comb, sculpting figurines freehand in minutes without molds or sketches.',
  },
  {
    id: 'craft-ritual-to-gift',
    tagVi: 'Sổ nghề · Lịch sử & Quà tặng',
    tagEn: 'Craft Note · Heritage & Gift',
    titleVi: 'Từ lễ cúng xưa đến món quà tuổi thơ',
    titleEn: 'From Ritual Offerings to a Childhood Gift',
    bodyVi:
      'Xưa, con giống bột dùng để cúng lễ, sau đó chia cho trẻ nhỏ chơi và hấp ăn. Khi gắn thêm còi thổi kêu "tò te", tên gọi dần thành tò he. Nay nghệ nhân Nguyễn Văn Thành đưa tò he vào trường học, còn học viên của Đặng Văn Hậu mang tặng trẻ em bệnh viện.',
    bodyEn:
      'Historically, rice-dough figurines served as ritual offerings before being shared with children to play with and steam to eat. Adding a tiny whistle sounding "tò te" inspired the name tò he. Today, artisan Nguyễn Văn Thành teaches tò he in schools, while Đặng Văn Hậu\'s apprentices gift figurines to children in hospitals.',
  },
] as const;

export interface BotanicalDyeRecipe {
  id: string;
  p1: PigmentId;
  p2: PigmentId;
  blend: PigmentBlendResult;
  sourceVi: string;
  sourceEn: string;
}

const CURATED_PAIRS: readonly (readonly [PigmentId, PigmentId])[] = [
  ['gac', 'hoe'],
  ['gac', 'rice'],
  ['cham', 'hoe'],
  ['cham', 'gac'],
  ['cham', 'rice'],
  ['hoe', 'rice'],
  ['nhonoi', 'rice'],
  ['gac', 'nhonoi'],
  ['hoe', 'nhonoi'],
  ['cham', 'nhonoi'],
] as const;

const PIGMENT_BY_ID = Object.fromEntries(
  FOLK_PIGMENTS.map((p) => [p.id, p]),
) as Record<PigmentId, (typeof FOLK_PIGMENTS)[number]>;

export const BOTANICAL_DYE_RECIPES: readonly BotanicalDyeRecipe[] = CURATED_PAIRS.map(
  ([p1, p2]) => {
    const blend = mixPigments(p1, p2);
    const m1 = PIGMENT_BY_ID[p1];
    const m2 = PIGMENT_BY_ID[p2];
    return {
      id: blend.recipeKey,
      p1,
      p2,
      blend,
      sourceVi: `${m1.shortVi} + ${m2.shortVi}`,
      sourceEn: `${m1.shortEn} + ${m2.shortEn}`,
    };
  },
);

export function isStudioFestivalId(value: string): value is StudioFestivalId {
  return (STUDIO_FESTIVAL_IDS as readonly string[]).includes(value);
}

export function getStudioFestivalMeta(id: StudioFestivalId): StudioFestivalMeta {
  return STUDIO_FESTIVALS.find((f) => f.id === id) ?? STUDIO_FESTIVALS[0];
}

export function loadStudioFestival(storage?: Pick<Storage, 'getItem'>): StudioFestivalId {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = target?.getItem(STUDIO_FESTIVAL_STORAGE_KEY);
    if (raw && isStudioFestivalId(raw)) return raw;
  } catch {
    // Ignore storage read errors.
  }
  return 'default';
}

export function saveStudioFestival(
  id: StudioFestivalId,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.setItem(STUDIO_FESTIVAL_STORAGE_KEY, id);
  } catch {
    // Ignore storage write errors.
  }
}

export interface CodexUiStrings {
  buttonLabel: string;
  title: string;
  subtitle: string;
  close: string;
  tabHeritage: string;
  tabDyes: string;
  tabFestivals: string;
  rawPigmentsHeading: string;
  curatedBlendsHeading: string;
  tryBlend: string;
  applyFestival: string;
  activeFestival: string;
  blendAppliedToast: (name: string) => string;
  festivalAppliedToast: (name: string) => string;
}

const EN_CODEX_UI: CodexUiStrings = {
  buttonLabel: 'Codex',
  title: 'Cultural Heritage Codex',
  subtitle: 'Authentic Vietnamese Tò He craft lore, natural plant dyes, and seasonal festival themes.',
  close: 'Close Codex',
  tabHeritage: 'Heritage',
  tabDyes: 'Botanical Dyes',
  tabFestivals: 'Festivals',
  rawPigmentsHeading: '5 Traditional Botanical Pigments',
  curatedBlendsHeading: '10 Curated Artisan Blends',
  tryBlend: 'Mix on bench',
  applyFestival: 'Use theme',
  activeFestival: 'Active',
  blendAppliedToast: (name) => `Loaded botanical blend: ${name}`,
  festivalAppliedToast: (name) => `Festival theme: ${name}`,
};

const CODEX_UI_BY_LANG: Record<StudioLang, CodexUiStrings> = {
  vi: {
    buttonLabel: 'Di sản',
    title: 'Cẩm Nang Di Sản Tò He',
    subtitle: 'Lịch sử nghề nặn Tò He dân gian, bảng màu thảo mộc tự nhiên và chủ đề lễ hội bốn mùa.',
    close: 'Đóng cẩm nang',
    tabHeritage: 'Di sản',
    tabDyes: 'Màu thảo mộc',
    tabFestivals: 'Lễ hội',
    rawPigmentsHeading: '5 Sắc Màu Thảo Mộc Cổ Truyền',
    curatedBlendsHeading: '10 Công Thức Pha Màu Nghệ Nhân',
    tryBlend: 'Pha lên bàn nặn',
    applyFestival: 'Chọn lễ hội',
    activeFestival: 'Đang dùng',
    blendAppliedToast: (name) => `Đã nạp màu thảo mộc: ${name}`,
    festivalAppliedToast: (name) => `Chủ đề lễ hội: ${name}`,
  },
  en: EN_CODEX_UI,
  ja: {
    ...EN_CODEX_UI,
    buttonLabel: '伝承',
    title: 'Tò He 文化伝承コデックス',
    subtitle: '伝統の米粉細工の歴史、天然植物染料、季節の祭りテーマ。',
    close: '閉じる',
    tabHeritage: '伝統',
    tabDyes: '植物染料',
    tabFestivals: '季節の祭り',
    rawPigmentsHeading: '伝統の4色植物染料と米粉',
    curatedBlendsHeading: '職人の調合レシピ10選',
    tryBlend: '台で混ぜる',
    applyFestival: 'テーマ適用',
    activeFestival: '適用中',
    blendAppliedToast: (name) => `植物色を適用しました：${name}`,
    festivalAppliedToast: (name) => `祭りテーマ：${name}`,
  },
  ko: {
    ...EN_CODEX_UI,
    buttonLabel: '유산',
    title: 'Tò He 문화유산 도감',
    subtitle: '베트남 전통 쌀반죽 공예 이야기, 천연 식물 염료, 계절 축제 테마.',
    close: '닫기',
    tabHeritage: '문화유산',
    tabDyes: '천연 염료',
    tabFestivals: '계절 축제',
    rawPigmentsHeading: '전통 4색 식물 염료와 쌀반죽',
    curatedBlendsHeading: '장인의 배합 레시피 10선',
    tryBlend: '작업대에 적용',
    applyFestival: '테마 적용',
    activeFestival: '적용 중',
    blendAppliedToast: (name) => `식물 염료 적용됨: ${name}`,
    festivalAppliedToast: (name) => `축제 테마: ${name}`,
  },
  zh: {
    ...EN_CODEX_UI,
    buttonLabel: '传承',
    title: 'Tò He 文化典籍',
    subtitle: '传统米面工艺故事、天然植物染色配方与四季节庆主题。',
    close: '关闭',
    tabHeritage: '工艺传承',
    tabDyes: '草木染色',
    tabFestivals: '节庆主题',
    rawPigmentsHeading: '传统四色植物染料与米粉',
    curatedBlendsHeading: '匠人十款配色配方',
    tryBlend: '载入调色',
    applyFestival: '应用主题',
    activeFestival: '已启用',
    blendAppliedToast: (name) => `已应用植物色：${name}`,
    festivalAppliedToast: (name) => `节庆主题：${name}`,
  },
  fr: {
    ...EN_CODEX_UI,
    buttonLabel: 'Patrimoine',
    title: 'Codex du Patrimoine Tò He',
    subtitle: 'Histoire de l’artisanat, pigments végétaux naturels et thèmes festifs saisonniers.',
    close: 'Fermer',
    tabHeritage: 'Patrimoine',
    tabDyes: 'Pigments',
    tabFestivals: 'Festivals',
    rawPigmentsHeading: '4 teintures végétales et pâte de riz',
    curatedBlendsHeading: '10 recettes d’artisan',
    tryBlend: 'Appliquer',
    applyFestival: 'Activer',
    activeFestival: 'Actif',
    blendAppliedToast: (name) => `Teinture appliquée : ${name}`,
    festivalAppliedToast: (name) => `Thème de fête : ${name}`,
  },
  es: {
    ...EN_CODEX_UI,
    buttonLabel: 'Legado',
    title: 'Códice de Patrimonio Tò He',
    subtitle: 'Historia artesanal, tintes botánicos naturales y temas festivos de temporada.',
    close: 'Cerrar',
    tabHeritage: 'Patrimonio',
    tabDyes: 'Tintes',
    tabFestivals: 'Festivales',
    rawPigmentsHeading: '5 pigmentos botánicos tradicionales',
    curatedBlendsHeading: '10 mezclas artesanales selectas',
    tryBlend: 'Usar mezcla',
    applyFestival: 'Aplicar tema',
    activeFestival: 'Activo',
    blendAppliedToast: (name) => `Mezcla botánica cargada: ${name}`,
    festivalAppliedToast: (name) => `Tema festivo: ${name}`,
  },
  de: {
    ...EN_CODEX_UI,
    buttonLabel: 'Erbe',
    title: 'Tò-He-Kulturkodex',
    subtitle: 'Traditionelle Handwerkskunst, natürliche Pflanzenfarben und saisonale Festthemen.',
    close: 'Schließen',
    tabHeritage: 'Kulturerbe',
    tabDyes: 'Pflanzenfarben',
    tabFestivals: 'Feste',
    rawPigmentsHeading: '5 traditionelle Pflanzenfarben',
    curatedBlendsHeading: '10 kuratierte Handwerksmischungen',
    tryBlend: 'Mischung laden',
    applyFestival: 'Thema nutzen',
    activeFestival: 'Aktiv',
    blendAppliedToast: (name) => `Pflanzenfarbe geladen: ${name}`,
    festivalAppliedToast: (name) => `Festthema: ${name}`,
  },
  th: {
    ...EN_CODEX_UI,
    buttonLabel: 'มรดก',
    title: 'สมุดบันทึกมรดกวัฒนธรรม Tò He',
    subtitle: 'เรื่องราวงานปั้นแป้งข้าวเหนียว สีธรรมชาติจากพืช และธีมเทศกาลประจำฤดูกาล',
    close: 'ปิด',
    tabHeritage: 'มรดก',
    tabDyes: 'สีธรรมชาติ',
    tabFestivals: 'เทศกาล',
    rawPigmentsHeading: '5 สีจากพืชธรรมชาติแบบดั้งเดิม',
    curatedBlendsHeading: '10 สูตรผสมสีของช่างฝีมือ',
    tryBlend: 'ลองผสมสี',
    applyFestival: 'ใช้ธีมนี้',
    activeFestival: 'ใช้งานอยู่',
    blendAppliedToast: (name) => `โหลดสีจากพืชแล้ว: ${name}`,
    festivalAppliedToast: (name) => `ธีมเทศกาล: ${name}`,
  },
  id: {
    ...EN_CODEX_UI,
    buttonLabel: 'Warisan',
    title: 'Kodeks Warisan Budaya Tò He',
    subtitle: 'Kisah kerajinan tradisional, pewarna nabati alami, dan tema festival musiman.',
    close: 'Tutup',
    tabHeritage: 'Warisan',
    tabDyes: 'Pewarna Alami',
    tabFestivals: 'Festival',
    rawPigmentsHeading: '5 Pewarna Nabati Tradisional',
    curatedBlendsHeading: '10 Racikan Warna Perajin',
    tryBlend: 'Pakai warna',
    applyFestival: 'Terapkan',
    activeFestival: 'Aktif',
    blendAppliedToast: (name) => `Racikan warna dimuat: ${name}`,
    festivalAppliedToast: (name) => `Tema festival: ${name}`,
  },
  pt: {
    ...EN_CODEX_UI,
    buttonLabel: 'Legado',
    title: 'Códice do Patrimônio Tò He',
    subtitle: 'História do artesanato, pigmentos botânicos naturais e temas festivos sazonais.',
    close: 'Fechar',
    tabHeritage: 'Patrimônio',
    tabDyes: 'Pigmentos',
    tabFestivals: 'Festivais',
    rawPigmentsHeading: '5 pigmentos botânicos tradicionais',
    curatedBlendsHeading: '10 misturas artesanais selecionadas',
    tryBlend: 'Usar mistura',
    applyFestival: 'Usar tema',
    activeFestival: 'Ativo',
    blendAppliedToast: (name) => `Mistura botânica aplicada: ${name}`,
    festivalAppliedToast: (name) => `Tema festivo: ${name}`,
  },
  ar: {
    ...EN_CODEX_UI,
    buttonLabel: 'التراث',
    title: 'موسوعة تراث Tò He',
    subtitle: 'تاريخ الحرفة التقليدية والأصباغ النباتية الطبيعية وأجواء المهرجانات الموسمية.',
    close: 'إغلاق',
    tabHeritage: 'التراث',
    tabDyes: 'الأصباغ النباتية',
    tabFestivals: 'المهرجانات',
    rawPigmentsHeading: '5 أصباغ نباتية تقليدية',
    curatedBlendsHeading: '10 خلطات حرفية مختارة',
    tryBlend: 'جرب المزيج',
    applyFestival: 'تفعيل السمة',
    activeFestival: 'مفعل',
    blendAppliedToast: (name) => `تم تحميل المزيج النباتي: ${name}`,
    festivalAppliedToast: (name) => `سمة المهرجان: ${name}`,
  },
  'zh-TW': {
    ...EN_CODEX_UI,
    buttonLabel: '傳承',
    title: 'Tò He 文化典籍',
    subtitle: '傳統米麵工藝故事、天然植物染色配方與四季節慶主題。',
    close: '關閉',
    tabHeritage: '工藝傳承',
    tabDyes: '草木染色',
    tabFestivals: '節慶主題',
    rawPigmentsHeading: '傳統四色植物染料與米粉',
    curatedBlendsHeading: '匠人十款配色配方',
    tryBlend: '載入調色',
    applyFestival: '套用主題',
    activeFestival: '已啟用',
    blendAppliedToast: (name) => `已套用植物色：${name}`,
    festivalAppliedToast: (name) => `節慶主題：${name}`,
  },
  ru: {
    ...EN_CODEX_UI,
    buttonLabel: 'Наследие',
    title: 'Кодекс наследия Tò He',
    subtitle: 'История ремесла, натуральные растительные красители и сезонные темы праздников.',
    close: 'Закрыть',
    tabHeritage: 'Наследие',
    tabDyes: 'Красители',
    tabFestivals: 'Праздники',
    rawPigmentsHeading: '4 растительных красителя и рисовое тесто',
    curatedBlendsHeading: '10 рецептов мастеров',
    tryBlend: 'Применить',
    applyFestival: 'Выбрать тему',
    activeFestival: 'Активно',
    blendAppliedToast: (name) => `Краситель применён: ${name}`,
    festivalAppliedToast: (name) => `Праздничная тема: ${name}`,
  },
};

export function getCodexUi(lang: StudioLang): CodexUiStrings {
  return CODEX_UI_BY_LANG[lang] ?? EN_CODEX_UI;
}
