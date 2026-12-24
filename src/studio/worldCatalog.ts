/**
 * Expanded 3D Tò He Studio Multicultural Figurine & Cultural Headwear Catalog.
 *
 * Combines the 10 classic Vietnamese rice-dough figurines and 6 classic accessories
 * with 12 Vietnamese folkloric & international Tò He figurines and 14 Vietnamese &
 * world cultural headwear/props, each grounded in authentic craft heritage and priced
 * for the Studio Coin Shop.
 */
import { CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { StudioLang } from './copy';
import { ACCESSORY_I18N } from './worldCatalogAccI18n';
import { FIGURINE_I18N } from './worldCatalogI18n';

export const WORLD_BASE_IDS = [
  'maneki',
  'haetae',
  'panda',
  'rooster',
  'matryoshka',
  'elephant',
  'axolotl',
  'bastet',
  'giong',
  'turtle',
  'daruma',
  'llama',
] as const;
export type WorldBaseId = (typeof WORLD_BASE_IDS)[number];
export type StudioBaseId = FolkBaseId | WorldBaseId;

export const WORLD_ACCESSORY_IDS = [
  'khandong',
  'quaithao',
  'canhchuon',
  'mulan',
  'lotushalo',
  'gat',
  'kabuto',
  'sombrero',
  'nemes',
  'marigold',
  'kimco',
  'drum',
  'flute',
  'feathered',
] as const;
export type WorldAccessoryId = (typeof WORLD_ACCESSORY_IDS)[number];
export type StudioAccessoryId = AccessoryId | WorldAccessoryId;

export interface StudioFigurineMeta {
  id: StudioBaseId;
  nameVi: string;
  nameEn: string;
  countryVi: string;
  countryEn: string;
  meaningVi: string;
  meaningEn: string;
  defaultP1: PigmentId;
  defaultP2: PigmentId;
  isWorld: boolean;
  /** Coin price in the Studio Shop (0 = unlocked free by default). */
  price: number;
}

export interface StudioAccessoryMeta {
  id: StudioAccessoryId;
  nameVi: string;
  nameEn: string;
  cultureVi: string;
  cultureEn: string;
  heritageVi: string;
  heritageEn: string;
  isWorld: boolean;
  /** Coin price in the Studio Shop (0 = unlocked free by default). */
  price: number;
}

const WORLD_BASE_SET = new Set<string>(WORLD_BASE_IDS);
const WORLD_ACC_SET = new Set<string>(WORLD_ACCESSORY_IDS);

export function isWorldBaseId(id: string): id is WorldBaseId {
  return WORLD_BASE_SET.has(id);
}

export function isWorldAccessoryId(id: string): id is WorldAccessoryId {
  return WORLD_ACC_SET.has(id);
}

const VIETNAMESE_STARTER_FIGURINES: readonly StudioFigurineMeta[] = FOLK_BASES.map((base) => ({
  id: base.id,
  nameVi: base.nameVi,
  nameEn: base.nameEn,
  countryVi: 'Việt Nam',
  countryEn: 'Vietnam',
  meaningVi: base.meaningVi,
  meaningEn: base.meaningEn,
  defaultP1: base.defaultP1,
  defaultP2: base.defaultP2,
  isWorld: false,
  price: 0,
}));

const INTERNATIONAL_WORLD_FIGURINES: readonly StudioFigurineMeta[] = [
  {
    id: 'maneki',
    nameVi: 'Mèo Thần Tài',
    nameEn: 'Maneki-neko',
    countryVi: 'Nhật Bản',
    countryEn: 'Japan',
    meaningVi: 'Chú mèo vẫy tay ôm đồng tiền vàng Koban mang tài lộc xứ Phù Tang.',
    meaningEn: 'Japanese beckoning lucky cat holding a golden koban coin for good fortune.',
    defaultP1: 'rice',
    defaultP2: 'gac',
    isWorld: true,
    price: 45,
  },
  {
    id: 'haetae',
    nameVi: 'Kỳ Lân Haetae',
    nameEn: 'Guardian Haetae',
    countryVi: 'Hàn Quốc',
    countryEn: 'Korea',
    meaningVi: 'Linh thú Haetae canh giữ bình an và công lý trong văn hóa Triều Tiên.',
    meaningEn: 'Mythical Korean lion-dog guardian symbolizing justice, warmth, and protection.',
    defaultP1: 'cham',
    defaultP2: 'rice',
    isWorld: true,
    price: 55,
  },
  {
    id: 'panda',
    nameVi: 'Gấu Trúc Tre',
    nameEn: 'Bamboo Panda',
    countryVi: 'Trung Hoa',
    countryEn: 'China',
    meaningVi: 'Chú gấu trúc tròn trịa ôm măng trúc xanh biếc đầy hiền hòa.',
    meaningEn: 'Plump rice-dough giant panda hugging a fresh jade bamboo shoot.',
    defaultP1: 'rice',
    defaultP2: 'nhonoi',
    isWorld: true,
    price: 50,
  },
  {
    id: 'rooster',
    nameVi: 'Gà Trống Gô-loa',
    nameEn: 'Gallic Rooster',
    countryVi: 'Pháp',
    countryEn: 'France',
    meaningVi: 'Chú gà trống oai vệ đón bình minh — biểu tượng kiêu hãnh nước Pháp.',
    meaningEn: 'Proud sunrise rooster — classic folk emblem of French spirit and optimism.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
    isWorld: true,
    price: 60,
  },
  {
    id: 'matryoshka',
    nameVi: 'Búp Bê Matryoshka',
    nameEn: 'Matryoshka Doll',
    countryVi: 'Nga',
    countryEn: 'Russia',
    meaningVi: 'Búp bê gỗ Nga quàng khăn hoa ấm áp, biểu tượng tình thân sum vầy.',
    meaningEn: 'Iconic Russian nesting doll in a painted floral kerchief symbolizing family warmth.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
    isWorld: true,
    price: 65,
  },
  {
    id: 'elephant',
    nameVi: 'Voi Lễ Hội',
    nameEn: 'Festival Elephant',
    countryVi: 'Ấn Độ',
    countryEn: 'India',
    meaningVi: 'Chú voi con mang tấm choàng vàng lễ hội biểu trưng trí tuệ và may mắn.',
    meaningEn: 'Ceremonial Indian baby elephant adorned in festive gold for wisdom and luck.',
    defaultP1: 'cham',
    defaultP2: 'hoe',
    isWorld: true,
    price: 70,
  },
  {
    id: 'axolotl',
    nameVi: 'Kỳ Nhông Axolotl',
    nameEn: 'Smiling Axolotl',
    countryVi: 'Mexico',
    countryEn: 'Mexico',
    meaningVi: 'Tinh linh hồ nước Xochimilco với sáu nhánh mang hồng rực rỡ.',
    meaningEn: 'Cheerful Mexican lake sprite with six feathery coral gill fronds.',
    defaultP1: 'gac',
    defaultP2: 'rice',
    isWorld: true,
    price: 75,
  },
  {
    id: 'bastet',
    nameVi: 'Mèo Thần Bastet',
    nameEn: 'Royal Bastet',
    countryVi: 'Ai Cập',
    countryEn: 'Egypt',
    meaningVi: 'Mèo hoàng gia sông Nile đeo vòng cổ vàng rực rỡ bảo hộ niềm vui.',
    meaningEn: 'Regal Nile cat wearing a golden collar, guardian of joy and music.',
    defaultP1: 'nhonoi',
    defaultP2: 'hoe',
    isWorld: true,
    price: 85,
  },
  {
    id: 'giong',
    nameVi: 'Thánh Gióng',
    nameEn: 'Saint Gióng',
    countryVi: 'Việt Nam',
    countryEn: 'Vietnam',
    meaningVi: 'Anh hùng làng Phù Đổng cưỡi ngựa sắt cầm gậy tre vàng bảo vệ quê hương.',
    meaningEn: 'Legendary Vietnamese hero of Phù Đổng with iron armor and golden bamboo staff.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
    isWorld: true,
    price: 75,
  },
  {
    id: 'turtle',
    nameVi: 'Rùa Vàng Hồ Gươm',
    nameEn: 'Golden Turtle (Kim Quy)',
    countryVi: 'Việt Nam',
    countryEn: 'Vietnam',
    meaningVi: 'Thần Kim Quy linh thiêng gắn với truyền thuyết Hoàn Kiếm và bốn linh vật Tứ Linh.',
    meaningEn: 'Sacred Golden Turtle of Hoàn Kiếm Lake, one of the Four Mythical Guardians (Tứ Linh).',
    defaultP1: 'hoe',
    defaultP2: 'cham',
    isWorld: true,
    price: 65,
  },
  {
    id: 'daruma',
    nameVi: 'Búp Bê Daruma',
    nameEn: 'Daruma Doll',
    countryVi: 'Nhật Bản',
    countryEn: 'Japan',
    meaningVi: 'Búp bê lật đật đỏ cầu chúc kiên trì vượt khó và đạt trọn ước nguyện.',
    meaningEn: 'Traditional Japanese red roly-poly talisman symbolizing perseverance and fulfilled wishes.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
    isWorld: true,
    price: 55,
  },
  {
    id: 'llama',
    nameVi: 'Lạc Đà Andes',
    nameEn: 'Andean Festival Llama',
    countryVi: 'Peru',
    countryEn: 'Peru',
    meaningVi: 'Chú lạc đà Nam Mỹ khoác tấm thảm dệt thổ cẩm và tua len sặc sỡ vùng Andes.',
    meaningEn: 'Cheerful Andean llama draped in a woven highland blanket and colorful tassels.',
    defaultP1: 'rice',
    defaultP2: 'gac',
    isWorld: true,
    price: 70,
  },
] as const;

export const STUDIO_FIGURINES: readonly StudioFigurineMeta[] = [
  ...VIETNAMESE_STARTER_FIGURINES,
  ...INTERNATIONAL_WORLD_FIGURINES,
];

const CLASSIC_HERITAGE_NOTES: Record<AccessoryId, { vi: string; en: string }> = {
  none: { vi: 'Để mộc giữ trọn dáng bột gạo nặn tay.', en: 'Unadorned to highlight the hand-sculpted rice dough.' },
  nonla: { vi: 'Nón lá chóp nón thanh thoát — biểu tượng hồn quê Việt Nam.', en: 'Conical palm-leaf hat — timeless emblem of Vietnamese rural craft.' },
  sensu: { vi: 'Quạt giấy xếp Nhật Bản nở xòe mang làn gió mùa lễ hội.', en: 'Japanese folding paper fan opening gracefully behind the figurine.' },
  beret: { vi: 'Mũ nồi nghệ sĩ Paris nghiêng nhẹ đầy lãng mạn.', en: 'Tilted Parisian artist beret bringing atelier charm.' },
  hanbok: { vi: 'Mũ Jokduri thêu hoa của lễ phục Hanbok Hàn Quốc.', en: 'Embroidered Korean Jokduri ceremonial headpiece.' },
  lantern: { vi: 'Đèn lồng đỏ treo móc tre tỏa ánh sáng ấm áp đêm hội.', en: 'Crimson paper lantern hung on a bamboo hook for night festivals.' },
  ushanka: { vi: 'Mũ lông Ushanka ấm áp vùng tuyết trắng nước Nga.', en: 'Plush winter Ushanka hat with side earflaps from Russia.' },
};

const CLASSIC_STUDIO_ACCESSORIES: readonly StudioAccessoryMeta[] = CULTURAL_ACCESSORIES.map((acc) => ({
  id: acc.id,
  nameVi: acc.nameVi,
  nameEn: acc.nameEn,
  cultureVi: acc.cultureVi,
  cultureEn: acc.cultureEn,
  heritageVi: CLASSIC_HERITAGE_NOTES[acc.id].vi,
  heritageEn: CLASSIC_HERITAGE_NOTES[acc.id].en,
  isWorld: false,
  price: 0,
}));

const EXPANDED_CULTURAL_ACCESSORIES: readonly StudioAccessoryMeta[] = [
  {
    id: 'khandong',
    nameVi: 'Khăn Đóng',
    nameEn: 'Khăn Đóng Turban',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Khăn xếp nếp trang trọng gắn chữ Thọ vàng thường thấy trong lễ hội cổ truyền.',
    heritageEn: 'Pleated Vietnamese ceremonial turban with a golden longevity crest.',
    isWorld: true,
    price: 30,
  },
  {
    id: 'quaithao',
    nameVi: 'Nón Quai Thao',
    nameEn: 'Quan Họ Quai Thao Hat',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Chiếc nón ba tầm vành rộng có tua lụa đỏ đặc trưng vùng Kinh Bắc.',
    heritageEn: 'Wide flat-rimmed Northern Vietnamese Quan Họ festival hat with silk tassels.',
    isWorld: true,
    price: 35,
  },
  {
    id: 'canhchuon',
    nameVi: 'Mũ Cánh Chuồn',
    nameEn: 'Mandarin Winged Hat',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Mũ ô sa hai cánh chuồn biểu trưng cho học vị Trạng Nguyên và khoa bảng.',
    heritageEn: 'Scholarly winged mandarin hat symbolizing wisdom and imperial examination honors.',
    isWorld: true,
    price: 45,
  },
  {
    id: 'mulan',
    nameVi: 'Mũ Lân Trung Thu',
    nameEn: 'Lion Dance Crown',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Mão lân rực rỡ với sừng vàng và quả cầu bông của đêm rước đèn phá cỗ.',
    heritageEn: 'Festive Mid-Autumn lion dance headpiece with golden horn and pom-poms.',
    isWorld: true,
    price: 50,
  },
  {
    id: 'lotushalo',
    nameVi: 'Hào Quang Sen',
    nameEn: 'Lotus Blossom Halo',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Vòng cánh hoa sen nở rộ phía sau tôn vinh vẻ đẹp thanh cao dân gian.',
    heritageEn: 'Radiant sculpted lotus petal halo framing the figurine in folk serenity.',
    isWorld: true,
    price: 55,
  },
  {
    id: 'gat',
    nameVi: 'Mũ Gat Triều Tiên',
    nameEn: 'Joseon Gat Hat',
    cultureVi: 'Hàn Quốc',
    cultureEn: 'Korea',
    heritageVi: 'Chiếc mũ đen vành rộng kèm chuỗi hạt hổ phách thanh tao thời Joseon.',
    heritageEn: 'Wide-brimmed black horsehair scholar hat with amber beads from Korea.',
    isWorld: true,
    price: 45,
  },
  {
    id: 'kabuto',
    nameVi: 'Mũ Kabuto',
    nameEn: 'Samurai Kabuto',
    cultureVi: 'Nhật Bản',
    cultureEn: 'Japan',
    heritageVi: 'Mũ giáp Nhật Bản gắn vầng trăng khuyết vàng cầu chúc mạnh khỏe ngày lễ Thiếu nhi.',
    heritageEn: 'Traditional Japanese helmet with golden crescent crest celebrating courage.',
    isWorld: true,
    price: 60,
  },
  {
    id: 'sombrero',
    nameVi: 'Mũ Sombrero',
    nameEn: 'Fiesta Sombrero',
    cultureVi: 'Mexico',
    cultureEn: 'Mexico',
    heritageVi: 'Mũ rộng vành rực rỡ sắc màu lễ hội đường phố Mexico.',
    heritageEn: 'Wide-brimmed festive Mexican sombrero trimmed with golden braid.',
    isWorld: true,
    price: 50,
  },
  {
    id: 'nemes',
    nameVi: 'Khăn Nemes',
    nameEn: 'Pharaoh Nemes',
    cultureVi: 'Ai Cập',
    cultureEn: 'Egypt',
    heritageVi: 'Khăn sọc vàng xanh hoàng gia Ai Cập cổ đại gắn biểu tượng rắn Uraeus.',
    heritageEn: 'Striped gold-and-lapis ancient Egyptian royal headdress with Uraeus crest.',
    isWorld: true,
    price: 65,
  },
  {
    id: 'marigold',
    nameVi: 'Vòng Hoa Cúc Vạn Thọ',
    nameEn: 'Marigold Garland Crown',
    cultureVi: 'Ấn Độ',
    cultureEn: 'India',
    heritageVi: 'Vòng hoa cúc vạn thọ vàng rực mang ánh sáng và lời chúc cát tường mùa Diwali.',
    heritageEn: 'Bright golden-orange marigold garland crown for Indian festival celebrations.',
    isWorld: true,
    price: 40,
  },
  {
    id: 'kimco',
    nameVi: 'Vòng Kim Cô',
    nameEn: 'Golden Monkey Circlet',
    cultureVi: 'Đông Á · Dân Gian',
    cultureEn: 'East Asian Folklore',
    heritageVi: 'Vòng kim cô vàng óng uốn lượn đặc trưng của Tôn Ngộ Không trên mâm Tò He truyền thống.',
    heritageEn: 'Iconic curled golden headband of the Monkey King from classic Tò He village stalls.',
    isWorld: true,
    price: 45,
  },
  {
    id: 'drum',
    nameVi: 'Trống Bỏi Trung Thu',
    nameEn: 'Mid-Autumn Rattle Drum',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Chiếc trống bỏi mặt vàng viền đỏ rung lên tiếng tùng cắc rộn ràng mùa lễ hội.',
    heritageEn: 'Traditional crimson-and-gold hand rattle drum sounded at Vietnamese village festivals.',
    isWorld: true,
    price: 40,
  },
  {
    id: 'flute',
    nameVi: 'Sáo Trúc Đồng Quê',
    nameEn: 'Pastoral Bamboo Flute',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    heritageVi: 'Ống sáo trúc buộc tua lụa đỏ gắn liền hình ảnh mục đồng cưỡi trâu thổi sáo.',
    heritageEn: 'Hand-carved bamboo flute with a crimson tassel celebrating rural folk melodies.',
    isWorld: true,
    price: 35,
  },
  {
    id: 'feathered',
    nameVi: 'Mão Lông Vũ Andes',
    nameEn: 'Andean Sun Crown',
    cultureVi: 'Peru',
    cultureEn: 'Peru',
    heritageVi: 'Chiếc mão vàng gắn lông vũ ngũ sắc rực rỡ trong lễ hội mặt trời Inti Raymi.',
    heritageEn: 'Radiant golden headband crowned with colorful plumes for Andean sun festivals.',
    isWorld: true,
    price: 60,
  },
] as const;

export const STUDIO_ACCESSORIES: readonly StudioAccessoryMeta[] = [
  ...CLASSIC_STUDIO_ACCESSORIES,
  ...EXPANDED_CULTURAL_ACCESSORIES,
];

export function getStudioFigurineMeta(id: StudioBaseId): StudioFigurineMeta {
  return STUDIO_FIGURINES.find((f) => f.id === id) ?? STUDIO_FIGURINES[0];
}

export function getStudioAccessoryMeta(id: StudioAccessoryId): StudioAccessoryMeta {
  return STUDIO_ACCESSORIES.find((a) => a.id === id) ?? STUDIO_ACCESSORIES[0];
}

export function getLocalizedFigurine(
  meta: StudioFigurineMeta,
  lang: StudioLang,
): { name: string; country: string; meaning: string } {
  if (lang === 'vi') return { name: meta.nameVi, country: meta.countryVi, meaning: meta.meaningVi };
  if (lang === 'en') return { name: meta.nameEn, country: meta.countryEn, meaning: meta.meaningEn };
  const entry = FIGURINE_I18N[lang]?.[meta.id];
  if (entry) return { name: entry[0], country: entry[1], meaning: entry[2] };
  return { name: meta.nameEn, country: meta.countryEn, meaning: meta.meaningEn };
}

export function getLocalizedAccessory(
  meta: StudioAccessoryMeta,
  lang: StudioLang,
): { name: string; culture: string; heritage: string } {
  if (lang === 'vi') return { name: meta.nameVi, culture: meta.cultureVi, heritage: meta.heritageVi };
  if (lang === 'en') return { name: meta.nameEn, culture: meta.cultureEn, heritage: meta.heritageEn };
  const entry = ACCESSORY_I18N[lang]?.[meta.id];
  if (entry) return { name: entry[0], culture: entry[1], heritage: entry[2] };
  return { name: meta.nameEn, culture: meta.cultureEn, heritage: meta.heritageEn };
}
