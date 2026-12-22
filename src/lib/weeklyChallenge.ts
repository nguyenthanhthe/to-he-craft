/**
 * Deterministic Weekly Folk Challenge Schedule (`weeklyChallenge.ts`).
 *
 * Anchored to a fixed UTC Monday epoch (2026-01-05T00:00:00Z) so every region
 * worldwide sees the exact same active weekly theme and leaderboard window.
 * Zero free-text — all themes use fixed enum IDs and curated 7-language copy.
 */
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { GameLangId } from '@/game/data/lexicon';

const WEEKLY_EPOCH_UTC = Date.UTC(2026, 0, 5); // Monday 2026-01-05 00:00:00 UTC
const WEEK_MS = 7 * 86_400_000;
const DAY_MS = 86_400_000;

export const WEEKLY_THEME_IDS = [
  'lantern-dragon',
  'lotus-pond',
  'golden-carp',
  'moon-rabbit',
  'phoenix-dawn',
  'harvest-buffalo',
  'jester-festival',
  'monkey-legend',
] as const;

export type WeeklyThemeId = (typeof WEEKLY_THEME_IDS)[number];

export interface WeeklyFolkTheme {
  id: WeeklyThemeId;
  featuredBaseId: FolkBaseId;
  featuredAccId: Exclude<AccessoryId, 'none'>;
  featuredP1: PigmentId;
  featuredP2: PigmentId;
  accentHex: string;
  titles: Record<GameLangId, string>;
  prompts: Record<GameLangId, string>;
}

export interface WeeklyChallengeSpec {
  weekId: string;
  weekNumber: number;
  startsAt: number;
  endsAt: number;
  daysRemaining: number;
  theme: WeeklyFolkTheme;
}

export const WEEKLY_FOLK_THEMES: readonly WeeklyFolkTheme[] = [
  {
    id: 'lantern-dragon',
    featuredBaseId: 'dragon',
    featuredAccId: 'lantern',
    featuredP1: 'gac',
    featuredP2: 'hoe',
    accentHex: '#C93B2B',
    titles: {
      en: 'Lantern Dragon Night',
      kr: '등불 용의 밤',
      jp: '提灯と龍の夜',
      fr: 'Nuit du Dragon Lanterne',
      cn: '灯笼舞龙之夜',
      ru: 'Ночь Дракона и Фонарей',
      vi: 'Đêm Rồng Đèn Lồng',
    },
    prompts: {
      en: 'Sculpt a glowing festival dragon crowned with a warm lantern.',
      kr: '따뜻한 등불을 든 축제 용을 빚어 보세요.',
      jp: '温かな提灯を添えた祭りの龍を練ってみましょう。',
      fr: 'Modelez un dragon de fête illuminé par une lanterne.',
      cn: '捏制一条提着温暖灯笼的节日飞龙。',
      ru: 'Слепите праздничного дракона с тёплым фонариком.',
      vi: 'Nặn chú Rồng lễ hội rực rỡ cùng chiếc đèn lồng ấm áp.',
    },
  },
  {
    id: 'lotus-pond',
    featuredBaseId: 'lotus',
    featuredAccId: 'nonla',
    featuredP1: 'gac',
    featuredP2: 'rice',
    accentHex: '#DB2777',
    titles: {
      en: 'Morning Lotus Bloom',
      kr: '아침 연꽃 피어남',
      jp: '朝露の蓮の花',
      fr: 'Lotus du Matin',
      cn: '晨露荷花韵',
      ru: 'Утренний Лотос',
      vi: 'Sen Hồng Sớm Mai',
    },
    prompts: {
      en: 'Blend soft lotus pink with a graceful Nón Lá.',
      kr: '은은한 연꽃 분홍빛과 Nón Lá를 어우러지게 빚어 보세요.',
      jp: '柔らかな蓮の桃色にNón Láを合わせてみましょう。',
      fr: 'Mélangez un rose lotus doux avec un Nón Lá élégant.',
      cn: '调出柔和的荷花粉，搭配一顶优雅的斗笠。',
      ru: 'Смешайте нежный розовый лотос со шляпой Nón Lá.',
      vi: 'Pha sắc hồng cánh sen dịu dàng cùng chiếc Nón Lá duyên dáng.',
    },
  },
  {
    id: 'golden-carp',
    featuredBaseId: 'carp',
    featuredAccId: 'sensu',
    featuredP1: 'gac',
    featuredP2: 'hoe',
    accentHex: '#D97706',
    titles: {
      en: 'Carp & Dragon Gate',
      kr: '황금 잉어의 도약',
      jp: '登竜門の黄金鯉',
      fr: 'Carpe de la Porte du Dragon',
      cn: '金鲤跃龙门',
      ru: 'Золотой Карп Удачи',
      vi: 'Cá Chép Hóa Rồng',
    },
    prompts: {
      en: 'Craft a sunset-orange carp paired with a folding fan.',
      kr: '노을빛 주황 잉어에 부채 장식을 더해 보세요.',
      jp: '夕焼け色の鯉に扇子を添えて仕上げましょう。',
      fr: 'Façonnez une carpe orange crépuscule avec un éventail.',
      cn: '用晚霞橙捏出跃水金鲤，再配上折扇。',
      ru: 'Слепите закатного карпа и украсьте его веером.',
      vi: 'Tạo hình Cá Chép sắc cam hoàng hôn kết hợp quạt giấy tinh tế.',
    },
  },
  {
    id: 'moon-rabbit',
    featuredBaseId: 'rabbit',
    featuredAccId: 'lantern',
    featuredP1: 'hoe',
    featuredP2: 'rice',
    accentHex: '#CA8A04',
    titles: {
      en: 'Mid-Autumn Moon Rabbit',
      kr: '추석 달토끼',
      jp: '中秋の月のうさぎ',
      fr: 'Lapin de la Lune',
      cn: '中秋玉兔灯',
      ru: 'Лунный Кролик Осени',
      vi: 'Thỏ Ngọc Đêm Trăng',
    },
    prompts: {
      en: 'Shape a bright moon rabbit ready for the lantern parade.',
      kr: '등불 행렬을 준비하는 밝은 달토끼를 만들어 보세요.',
      jp: '提灯行列へ出かける月のうさぎを形づくりましょう。',
      fr: 'Sculptez un lapin lunaire prêt pour la parade des lanternes.',
      cn: '捏一只提着花灯参加游园的中秋玉兔。',
      ru: 'Слепите лунного кролика к параду фонариков.',
      vi: 'Nặn chú Thỏ Ngọc sáng bừng chuẩn bị cho đêm rước đèn.',
    },
  },
  {
    id: 'phoenix-dawn',
    featuredBaseId: 'phoenix',
    featuredAccId: 'hanbok',
    featuredP1: 'gac',
    featuredP2: 'hoe',
    accentHex: '#E11D48',
    titles: {
      en: 'Folk Phoenix Dawn',
      kr: '새벽의 봉황',
      jp: '暁の鳳凰',
      fr: 'Aube du Phénix',
      cn: '晨曦彩凤',
      ru: 'Рассвет Феникса',
      vi: 'Phượng Hoàng Bình Minh',
    },
    prompts: {
      en: 'Sculpt a radiant phoenix crowned in festival gold.',
      kr: '축제의 황금 왕관을 쓴 찬란한 봉황을 빚어 보세요.',
      jp: '祝祭の冠をいただく華やかな鳳凰を練りましょう。',
      fr: 'Modelez un phénix rayonnant paré d’une couronne de fête.',
      cn: '捏制一只戴着节日金冠的璀璨凤凰。',
      ru: 'Создайте сияющего феникса в праздничной короне.',
      vi: 'Nặn chim Phượng Hoàng rực rỡ đội vương miện lễ hội.',
    },
  },
  {
    id: 'harvest-buffalo',
    featuredBaseId: 'buffalo',
    featuredAccId: 'nonla',
    featuredP1: 'hoe',
    featuredP2: 'cham',
    accentHex: '#15803D',
    titles: {
      en: 'Golden Harvest Buffalo',
      kr: '황금 들녘 물소',
      jp: '実りの黄金水牛',
      fr: 'Buffle des Moissons',
      cn: '金秋丰收牛',
      ru: 'Буйвол Золотого Урожая',
      vi: 'Trâu Vàng Mùa Gặt',
    },
    prompts: {
      en: 'Celebrate the harvest with a cheerful village buffalo.',
      kr: '풍요로운 수확을 기념하는 정겨운 물소를 빚어 보세요.',
      jp: '実りの季節を祝う愛らしい水牛を練ってみましょう。',
      fr: 'Célébrez la récolte avec un joyeux buffle des champs.',
      cn: '捏一头欢庆丰收的田园金牛。',
      ru: 'Отпразднуйте урожай весёлым деревенским буйволом.',
      vi: 'Chào mùa gặt bội thu với chú Trâu Vàng vui vẻ.',
    },
  },
  {
    id: 'jester-festival',
    featuredBaseId: 'teu',
    featuredAccId: 'beret',
    featuredP1: 'gac',
    featuredP2: 'cham',
    accentHex: '#7C3AED',
    titles: {
      en: 'Chú Tễu Stage Carnival',
      kr: 'Chú Tễu 축제 무대',
      jp: 'Chú Tễuの祭り舞台',
      fr: 'Carnaval de Chú Tễu',
      cn: 'Chú Tễu 民俗嘉年华',
      ru: 'Карнавал Chú Tễu',
      vi: 'Hội Diễn Chú Tễu',
    },
    prompts: {
      en: 'Give folk jester Chú Tễu a playful cross-cultural twist.',
      kr: '유쾌한 Chú Tễu에게 개성 넘치는 축제의 색을 입혀 보세요.',
      jp: '陽気なChú Tễuに遊び心ある彩りを添えましょう。',
      fr: 'Offrez au joyeux Chú Tễu une touche créative originale.',
      cn: '为幽默的 Chú Tễu 打造一套跨文化创意造型。',
      ru: 'Придумайте яркий праздничный образ для весельчака Chú Tễu.',
      vi: 'Sáng tạo diện mạo giao lưu văn hóa thật hóm hỉnh cho Chú Tễu.',
    },
  },
  {
    id: 'monkey-legend',
    featuredBaseId: 'monkey',
    featuredAccId: 'ushanka',
    featuredP1: 'gac',
    featuredP2: 'hoe',
    accentHex: '#B45309',
    titles: {
      en: 'Monkey King Adventure',
      kr: '손오공의 모험',
      jp: '孫悟空の大冒険',
      fr: 'Légende du Roi Singe',
      cn: '齐天大圣奇遇',
      ru: 'Легенда о Царе Обезьян',
      vi: 'Hành Trình Tôn Ngộ Không',
    },
    prompts: {
      en: 'Craft a daring Monkey King with carved comb patterns.',
      kr: '대나무 빗 무늬를 새긴 용감한 손오공을 완성해 보세요.',
      jp: '竹櫛の模様を刻んだ勇敢な孫悟空を仕上げましょう。',
      fr: 'Sculptez un Roi Singe audacieux orné de motifs au peigne.',
      cn: '用竹梳刻出精致纹路，塑造英勇的孙悟空。',
      ru: 'Слепите отважного Царя Обезьян с резным узором.',
      vi: 'Khắc họa tiết lược tre tinh xảo cho nhân vật Tôn Ngộ Không.',
    },
  },
] as const;

export function getWeeklyChallengeById(themeId: string | null | undefined): WeeklyFolkTheme | null {
  if (!themeId) return null;
  return WEEKLY_FOLK_THEMES.find((t) => t.id === themeId) ?? null;
}

/** Format deterministic UTC week ID (`YYYY-Www`) from the Monday UTC start timestamp. */
export function formatUtcWeekId(mondayUtcMs: number): string {
  const d = new Date(mondayUtcMs);
  // ISO-8601 week year is based on the Thursday of that Monday-anchored week.
  const thu = new Date(mondayUtcMs + 3 * DAY_MS);
  const year = thu.getUTCFullYear();
  const jan4 = Date.UTC(year, 0, 4);
  const jan4Dow = (new Date(jan4).getUTCDay() + 6) % 7; // Mon=0..Sun=6
  const week1Mon = jan4 - jan4Dow * DAY_MS;
  const weekNum = Math.floor((d.getTime() - week1Mon) / WEEK_MS) + 1;
  return `${year}-W${String(Math.max(1, Math.min(53, weekNum))).padStart(2, '0')}`;
}

export function getWeeklyChallengeForDate(date: Date = new Date()): WeeklyChallengeSpec {
  const nowMs = date.getTime();
  const weekIndex = Math.max(0, Math.floor((nowMs - WEEKLY_EPOCH_UTC) / WEEK_MS));
  const startsAt = WEEKLY_EPOCH_UTC + weekIndex * WEEK_MS;
  const endsAt = startsAt + WEEK_MS;
  const daysRemaining = Math.max(1, Math.ceil((endsAt - nowMs) / DAY_MS));
  const theme = WEEKLY_FOLK_THEMES[weekIndex % WEEKLY_FOLK_THEMES.length] ?? WEEKLY_FOLK_THEMES[0];

  return {
    weekId: formatUtcWeekId(startsAt),
    weekNumber: weekIndex + 1,
    startsAt,
    endsAt,
    daysRemaining,
    theme,
  };
}
