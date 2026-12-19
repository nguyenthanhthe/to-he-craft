/**
 * Curated bilingual craft & 6-language metadata for Global Tò He Atelier.
 */
import type {
  AccessoryId,
  AtelierLangId,
  FaceId,
  FolkBaseId,
} from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';

export interface FolkBaseMeta {
  id: FolkBaseId;
  nameVi: string;
  nameEn: string;
  meaningVi: string;
  meaningEn: string;
  defaultP1: PigmentId;
  defaultP2: PigmentId;
}

export interface ClayFaceMeta {
  id: FaceId;
  nameVi: string;
  nameEn: string;
}

export interface CulturalAccessoryMeta {
  id: AccessoryId;
  nameVi: string;
  nameEn: string;
  cultureVi: string;
  cultureEn: string;
  langHint?: AtelierLangId | 'vi';
}

export interface UlisLangMeta {
  id: AtelierLangId;
  code: string;
  nameVi: string;
  nameEn: string;
  nativeName: string;
  accentHex: string;
  softBgHex: string;
  greetingNative: string;
  greetingRom: string;
  greetingVi: string;
  greetingEn: string;
  sectorIndex: number;
}

export const FOLK_BASES: readonly FolkBaseMeta[] = [
  {
    id: 'carp',
    nameVi: 'Cá Chép',
    nameEn: 'Lucky Carp',
    meaningVi: 'Cá chép vượt vũ môn — biểu tượng học giỏi và kiên trì.',
    meaningEn: 'Leaping carp — classic Vietnamese symbol of study and perseverance.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
  },
  {
    id: 'lotus',
    nameVi: 'Hoa Sen',
    nameEn: 'Lotus Bloom',
    meaningVi: 'Quốc hoa thanh khiết vươn lên từ đầm bùn làng quê.',
    meaningEn: 'Vietnam’s national flower of grace, kindness, and calm.',
    defaultP1: 'gac',
    defaultP2: 'rice',
  },
  {
    id: 'dragon',
    nameVi: 'Rồng Xuân',
    nameEn: 'Spring Dragon',
    meaningVi: 'Rồng con làng nghề mang lời chúc mùa xuân an lành.',
    meaningEn: 'Friendly spring dragon bringing joyful festive blessings.',
    defaultP1: 'cham',
    defaultP2: 'hoe',
  },
  {
    id: 'cat',
    nameVi: 'Mèo Mướp',
    nameEn: 'Folk Cat',
    meaningVi: 'Chú mèo hiền lành quen thuộc trên từng que tò he hội làng.',
    meaningEn: 'Playful village cat perched happily on a bamboo skewer.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
  },
  {
    id: 'dragonfly',
    nameVi: 'Chuồn Chuồn',
    nameEn: 'Bamboo Dragonfly',
    meaningVi: 'Chuồn chuồn tre cân bằng bay lượn khắp tuổi thơ Việt Nam.',
    meaningEn: 'Balancing folk dragonfly beloved across Vietnamese childhood.',
    defaultP1: 'cham',
    defaultP2: 'rice',
  },
  {
    id: 'rabbit',
    nameVi: 'Thỏ Ngọc',
    nameEn: 'Moon Rabbit',
    meaningVi: 'Thỏ Ngọc đêm Trung thu bên mâm cỗ trông trăng.',
    meaningEn: 'Mid-Autumn Moon Rabbit carrying a golden rice-dough pearl.',
    defaultP1: 'gac',
    defaultP2: 'rice',
  },
  {
    id: 'phoenix',
    nameVi: 'Phượng Hoàng',
    nameEn: 'Folk Phoenix',
    meaningVi: 'Chim Phượng Hoàng múa cánh — biểu tượng thanh cao và cát tường.',
    meaningEn: 'Graceful folk phoenix symbolizing renewal, joy, and good fortune.',
    defaultP1: 'gac',
    defaultP2: 'hoe',
  },
  {
    id: 'buffalo',
    nameVi: 'Trâu Vàng',
    nameEn: 'Golden Buffalo',
    meaningVi: 'Chú trâu đồng quê hiền lành, gắn liền với ruộng lúa và tuổi thơ Việt.',
    meaningEn: 'Gentle village water buffalo — cherished friend of Vietnamese harvests.',
    defaultP1: 'hoe',
    defaultP2: 'rice',
  },
  {
    id: 'teu',
    nameVi: 'Chú Tễu',
    nameEn: 'Chú Tễu Jester',
    meaningVi: 'Chú Tễu vui tính dẫn chuyện mùa hội rối nước dân gian.',
    meaningEn: 'Cheerful Chú Tễu folk storyteller from traditional water-puppet festivals.',
    defaultP1: 'gac',
    defaultP2: 'rice',
  },
  {
    id: 'monkey',
    nameVi: 'Tôn Ngộ Không',
    nameEn: 'Monkey King',
    meaningVi: 'Nhân vật anh hùng kinh điển được trẻ em mê mẩn nhất trên mẹt Tò He.',
    meaningEn: 'Playful folk hero beloved by generations of kids at village craft stalls.',
    defaultP1: 'hoe',
    defaultP2: 'gac',
  },
] as const;

export const CLAY_FACES: readonly ClayFaceMeta[] = [
  { id: 'smile', nameVi: 'Cười tươi', nameEn: 'Sunny Smile' },
  { id: 'wink', nameVi: 'Nháy mắt', nameEn: 'Playful Wink' },
  { id: 'proud', nameVi: 'Tự hào', nameEn: 'Proud Grin' },
  { id: 'awe', nameVi: 'Mắt sao', nameEn: 'Starry Awe' },
] as const;

export const CULTURAL_ACCESSORIES: readonly CulturalAccessoryMeta[] = [
  {
    id: 'none',
    nameVi: 'Mộc truyền thống',
    nameEn: 'Pure Folk',
    cultureVi: 'Nguyên bản dân gian',
    cultureEn: 'Classic Folk',
    langHint: 'vi',
  },
  {
    id: 'nonla',
    nameVi: 'Nón Lá',
    nameEn: 'Nón Lá Hat',
    cultureVi: 'Việt Nam',
    cultureEn: 'Vietnam',
    langHint: 'vi',
  },
  {
    id: 'hanbok',
    nameVi: 'Trâm Hoa Hanbok',
    nameEn: 'Jokduri Crown',
    cultureVi: 'Hàn Quốc',
    cultureEn: 'Korea',
    langHint: 'kr',
  },
  {
    id: 'sensu',
    nameVi: 'Quạt Giấy Sensu',
    nameEn: 'Sensu Fan',
    cultureVi: 'Nhật Bản',
    cultureEn: 'Japan',
    langHint: 'jp',
  },
  {
    id: 'beret',
    nameVi: 'Mũ Nồi Paris',
    nameEn: 'Paris Beret',
    cultureVi: 'Pháp',
    cultureEn: 'France',
    langHint: 'fr',
  },
  {
    id: 'lantern',
    nameVi: 'Đèn Lồng Đỏ',
    nameEn: 'Festival Lantern',
    cultureVi: 'Trung Hoa',
    cultureEn: 'China',
    langHint: 'cn',
  },
  {
    id: 'ushanka',
    nameVi: 'Mũ Lông Ushanka',
    nameEn: 'Winter Ushanka',
    cultureVi: 'Nga',
    cultureEn: 'Russia',
    langHint: 'ru',
  },
] as const;

export const ULIS_LANGUAGES: readonly UlisLangMeta[] = [
  {
    id: 'en',
    code: 'EN',
    nameVi: 'Tiếng Anh',
    nameEn: 'English',
    nativeName: 'English',
    accentHex: '#1D4ED8',
    softBgHex: '#EFF6FF',
    greetingNative: 'Hello, friend!',
    greetingRom: 'heh-loh, frend',
    greetingVi: 'Xin chào bạn!',
    greetingEn: 'Hello, friend!',
    sectorIndex: 0,
  },
  {
    id: 'kr',
    code: 'KR',
    nameVi: 'Tiếng Hàn',
    nameEn: 'Korean',
    nativeName: '한국어',
    accentHex: '#E11D48',
    softBgHex: '#FFF1F2',
    greetingNative: '안녕하세요!',
    greetingRom: 'Annyeonghaseyo!',
    greetingVi: 'Xin chào (lịch sự)!',
    greetingEn: 'Hello (polite)!',
    sectorIndex: 1,
  },
  {
    id: 'jp',
    code: 'JP',
    nameVi: 'Tiếng Nhật',
    nameEn: 'Japanese',
    nativeName: '日本語',
    accentHex: '#D97706',
    softBgHex: '#FFFBEB',
    greetingNative: 'こんにちは！',
    greetingRom: 'Konnichiwa!',
    greetingVi: 'Xin chào buổi chiều!',
    greetingEn: 'Good afternoon!',
    sectorIndex: 2,
  },
  {
    id: 'fr',
    code: 'FR',
    nameVi: 'Tiếng Pháp',
    nameEn: 'French',
    nativeName: 'Français',
    accentHex: '#7C3AED',
    softBgHex: '#F5F3FF',
    greetingNative: 'Bonjour !',
    greetingRom: 'Bon-zhur!',
    greetingVi: 'Xin chào tốt lành!',
    greetingEn: 'Good day!',
    sectorIndex: 3,
  },
  {
    id: 'cn',
    code: 'CN',
    nameVi: 'Tiếng Trung',
    nameEn: 'Chinese',
    nativeName: '中文',
    accentHex: '#DC2626',
    softBgHex: '#FEF2F2',
    greetingNative: '你好！',
    greetingRom: 'Nǐ hǎo!',
    greetingVi: 'Xin chào bạn!',
    greetingEn: 'Hello there!',
    sectorIndex: 4,
  },
  {
    id: 'ru',
    code: 'RU',
    nameVi: 'Tiếng Nga',
    nameEn: 'Russian',
    nativeName: 'Русский',
    accentHex: '#059669',
    softBgHex: '#ECFDF5',
    greetingNative: 'Привет!',
    greetingRom: 'Privet!',
    greetingVi: 'Chào bạn thân!',
    greetingEn: 'Hi, buddy!',
    sectorIndex: 5,
  },
] as const;

export function getFolkBaseMeta(id: FolkBaseId): FolkBaseMeta {
  return FOLK_BASES.find((b) => b.id === id) ?? FOLK_BASES[0];
}

export function getAccessoryMeta(id: AccessoryId): CulturalAccessoryMeta {
  return CULTURAL_ACCESSORIES.find((a) => a.id === id) ?? CULTURAL_ACCESSORIES[0];
}

export function getUlisLangMeta(id: AtelierLangId): UlisLangMeta {
  return ULIS_LANGUAGES.find((l) => l.id === id) ?? ULIS_LANGUAGES[0];
}
