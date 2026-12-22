/**
 * Unified 7-Language Interactive Game Lexicon (EN, KR, JP, FR, CN, RU, VI).
 * Every touch on a botanical rice-dough dye, blended color, folk figurine, cultural accessory,
 * or greeting immediately displays a concise word bubble and plays a pre-baked
 * studio Neural MP3 clip from `/audio/voice/{lang}/{audioKey}.mp3`.
 */
import type {
  AccessoryId,
  FolkBaseId,
  PolitenessTier,
} from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';
import { getRecipeKey } from '@/atelier/engine/pigmentRecipes';

export type GameLangId = 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru' | 'vi';
export type GlossLang = 'off' | GameLangId;
export type UiLocale = 'vi' | 'en';

export interface WordEntry {
  native: string;
  phonetic: string;
  meaningVi: string;
  meaningEn: string;
  audioKey: string;
}

export interface GuestGreetingCard {
  tier: PolitenessTier;
  audioKey: string;
  native: string;
  phonetic: string;
  meaningVi: string;
  meaningEn: string;
  hintVi: string;
  hintEn: string;
}

export interface GameLangProfile {
  id: GameLangId;
  code: string;
  nameNative: string;
  nameVi: string;
  nameEn: string;
  guestName: string;
  guestTitleVi: string;
  guestTitleEn: string;
  guestRole: 'peer' | 'elder';
  targetTier: PolitenessTier;
  guestPortrait: string;
  accentHex: string;
  orderGreeting: WordEntry;
  cheerLine: WordEntry;
  handoverCards: readonly [GuestGreetingCard, GuestGreetingCard, GuestGreetingCard];
  dyes: Record<PigmentId, WordEntry>;
  mixes: Record<'orange' | 'pink' | 'bamboo' | 'purple' | 'jade', WordEntry>;
  bases: Record<FolkBaseId, WordEntry>;
  accessories: Record<Exclude<AccessoryId, 'none'>, WordEntry>;
}

export const GAME_LANG_ORDER: readonly GameLangId[] = ['en', 'kr', 'jp', 'fr', 'cn', 'ru', 'vi'];

export interface GameOrderPreset {
  id: string;
  targetP1: PigmentId;
  targetP2: PigmentId;
  targetBase: FolkBaseId;
  targetAcc: Exclude<AccessoryId, 'none'>;
  role: 'peer' | 'elder';
  targetTier: PolitenessTier;
}

/** 10 joyful folk orders featuring all 10 sculpted clay mascots across all 7 languages! */
export const FOLK_ORDER_PRESETS: readonly GameOrderPreset[] = [
  { id: 'ord-carp-sunset', targetP1: 'gac', targetP2: 'hoe', targetBase: 'carp', targetAcc: 'nonla', role: 'peer', targetTier: 'friendly' },
  { id: 'ord-phoenix-gold', targetP1: 'gac', targetP2: 'hoe', targetBase: 'phoenix', targetAcc: 'lantern', role: 'elder', targetTier: 'respectful' },
  { id: 'ord-lotus-pink', targetP1: 'gac', targetP2: 'rice', targetBase: 'lotus', targetAcc: 'sensu', role: 'elder', targetTier: 'respectful' },
  { id: 'ord-teu-festive', targetP1: 'gac', targetP2: 'rice', targetBase: 'teu', targetAcc: 'nonla', role: 'peer', targetTier: 'friendly' },
  { id: 'ord-dragon-bamboo', targetP1: 'cham', targetP2: 'hoe', targetBase: 'dragon', targetAcc: 'lantern', role: 'peer', targetTier: 'friendly' },
  { id: 'ord-buffalo-harvest', targetP1: 'hoe', targetP2: 'rice', targetBase: 'buffalo', targetAcc: 'nonla', role: 'elder', targetTier: 'respectful' },
  { id: 'ord-cat-purple', targetP1: 'gac', targetP2: 'cham', targetBase: 'cat', targetAcc: 'hanbok', role: 'elder', targetTier: 'respectful' },
  { id: 'ord-monkey-hero', targetP1: 'gac', targetP2: 'hoe', targetBase: 'monkey', targetAcc: 'sensu', role: 'peer', targetTier: 'friendly' },
  { id: 'ord-dragonfly-jade', targetP1: 'cham', targetP2: 'rice', targetBase: 'dragonfly', targetAcc: 'beret', role: 'peer', targetTier: 'friendly' },
  { id: 'ord-rabbit-gold', targetP1: 'hoe', targetP2: 'rice', targetBase: 'rabbit', targetAcc: 'ushanka', role: 'elder', targetTier: 'respectful' },
];

export const GAME_LANG_PROFILES: Record<GameLangId, GameLangProfile> = {
  en: {
    id: 'en',
    code: 'EN',
    nameNative: 'English',
    nameVi: 'Tiếng Anh',
    nameEn: 'English',
    guestName: 'Liam',
    guestTitleVi: 'Bạn trao đổi Anh',
    guestTitleEn: 'British Visitor',
    guestRole: 'peer',
    targetTier: 'friendly',
    guestPortrait: '/game-art/guest-en.webp',
    accentHex: '#3B82F6',
    orderGreeting: { native: 'Hello! Can you sculpt a Tò He for me?', phonetic: 'Heh-loh! Skulpt a Toh Heh!', meaningVi: 'Xin chào! Nặn giúp mình một que Tò He nhé!', meaningEn: 'Hello! Can you sculpt a Tò He for me?', audioKey: 'greet_order' },
    cheerLine: { native: 'Amazing! Thank you so much!', phonetic: 'Uh-MAY-zing! Thank yoo!', meaningVi: 'Tuyệt quá! Cảm ơn bạn nhiều lắm!', meaningEn: 'Amazing! Thank you so much!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: 'Take it. Next!', phonetic: 'Tayk it. Nekst!', meaningVi: 'Cầm lấy đi. Người sau!', meaningEn: 'Too abrupt', hintVi: 'Hơi cộc lốc rồi — thử lời ấm áp hơn nhé!', hintEn: 'A bit too abrupt — try a warmer greeting!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: 'Here you go! Enjoy your lucky Tò He!', phonetic: 'Heer yoo goh! En-joy yor Toh Heh!', meaningVi: 'Của cậu đây! Chúc cậu thích Tò He may mắn nhé!', meaningEn: 'Warm & friendly', hintVi: 'Thân thiện cho bạn cùng tuổi — chuẩn quá!', hintEn: 'Warm and natural for a friend!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: 'Please accept this handmade Tò He with my warm respects.', phonetic: 'Pleez ak-SEPT this Toh Heh...', meaningVi: 'Xin kính biếu que Tò He thủ công với lòng trân trọng.', meaningEn: 'Polite & respectful', hintVi: 'Rất trang trọng — hợp khi tặng thầy cô, người lớn tuổi!', hintEn: 'Gracious & respectful — ideal for elders & teachers!' },
    ],
    dyes: {
      rice: { native: 'White', phonetic: 'Wayt', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White Rice Dough', audioKey: 'dye_rice' },
      gac: { native: 'Red', phonetic: 'Red', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Crimson Red', audioKey: 'dye_gac' },
      hoe: { native: 'Yellow', phonetic: 'YEL-oh', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Golden Yellow', audioKey: 'dye_hoe' },
      cham: { native: 'Green', phonetic: 'Green', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Bamboo Green', audioKey: 'dye_cham' },
      nhonoi: { native: 'Black', phonetic: 'Blak', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Charcoal Ink', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: 'Orange', phonetic: 'OR-inj', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Sunset Orange', audioKey: 'mix_orange' },
      pink: { native: 'Pink', phonetic: 'Pink', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Lotus Pink', audioKey: 'mix_pink' },
      bamboo: { native: 'Spring Green', phonetic: 'Spring Green', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Spring Green', audioKey: 'mix_bamboo' },
      purple: { native: 'Purple', phonetic: 'PUR-pul', meaningVi: 'Tím Huế', meaningEn: 'Royal Purple', audioKey: 'mix_purple' },
      jade: { native: 'Jade', phonetic: 'Jayd', meaningVi: 'Xanh Ngọc', meaningEn: 'Jade Mist', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: 'Lucky Carp', phonetic: 'LUK-ee Karp', meaningVi: 'Cá Chép', meaningEn: 'Lucky Carp', audioKey: 'base_carp' },
      lotus: { native: 'Lotus', phonetic: 'LOH-tus', meaningVi: 'Hoa Sen', meaningEn: 'Lotus Flower', audioKey: 'base_lotus' },
      dragon: { native: 'Dragon', phonetic: 'DRAG-un', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: 'Lucky Cat', phonetic: 'LUK-ee Kat', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: 'Dragonfly', phonetic: 'DRAG-un-fly', meaningVi: 'Chuồn Chuồn', meaningEn: 'Bamboo Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: 'Moon Rabbit', phonetic: 'Moon RAB-it', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: 'Folk Phoenix', phonetic: 'Fohk FEE-niks', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: 'Golden Buffalo', phonetic: 'GOHL-dun BUF-uh-loh', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: 'Chú Tễu', phonetic: 'Choo Teh-oo', meaningVi: 'Chú Tễu', meaningEn: 'Folk Jester Chú Tễu', audioKey: 'base_teu' },
      monkey: { native: 'Monkey King', phonetic: 'MUN-kee King', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: 'Nón Lá Hat', phonetic: 'Non La Hat', meaningVi: 'Nón Lá', meaningEn: 'Conical Hat', audioKey: 'acc_nonla' },
      sensu: { native: 'Folding Fan', phonetic: 'FOHL-ding Fan', meaningVi: 'Quạt Xếp', meaningEn: 'Folding Fan', audioKey: 'acc_sensu' },
      beret: { native: 'Beret', phonetic: 'buh-RAY', meaningVi: 'Mũ Nồi', meaningEn: 'French Beret', audioKey: 'acc_beret' },
      hanbok: { native: 'Hanbok Crown', phonetic: 'HAN-bok Krown', meaningVi: 'Mũ Hanbok', meaningEn: 'Hanbok Crown', audioKey: 'acc_hanbok' },
      lantern: { native: 'Red Lantern', phonetic: 'Red LAN-tern', meaningVi: 'Đèn Lồng', meaningEn: 'Red Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: 'Fur Hat', phonetic: 'Fur Hat', meaningVi: 'Mũ Lông', meaningEn: 'Warm Fur Hat', audioKey: 'acc_ushanka' },
    },
  },

  kr: {
    id: 'kr',
    code: 'KR',
    nameNative: '한국어',
    nameVi: 'Tiếng Hàn',
    nameEn: 'Korean',
    guestName: 'Min-ji · 민지',
    guestTitleVi: 'Khách Hàn Quốc',
    guestTitleEn: 'Korean Visitor',
    guestRole: 'peer',
    targetTier: 'friendly',
    guestPortrait: '/game-art/guest-kr.webp',
    accentHex: '#EC4899',
    orderGreeting: { native: '안녕하세요! 예쁜 또헤 만들어 주세요!', phonetic: 'An-nyeong-ha-se-yo! To-he man-deu-reo ju-se-yo!', meaningVi: 'Xin chào! Làm giúp mình que Tò He xinh nhé!', meaningEn: 'Hello! Please sculpt a pretty Tò He!', audioKey: 'greet_order' },
    cheerLine: { native: '와, 정말 예뻐요! 감사합니다!', phonetic: 'Wa, jeong-mal ye-ppeo-yo! Gam-sa-ham-ni-da!', meaningVi: 'Oa, đẹp quá! Cảm ơn nhiều lắm!', meaningEn: 'Wow, so pretty! Thank you!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: '자, 가져가!', phonetic: 'Ja, ga-jeo-ga!', meaningVi: 'Nè, cầm đi! (nói trống không)', meaningEn: 'Blunt banmal', hintVi: 'Tiếng Hàn nói trống không (반말) với khách mới là thiếu lịch sự đó!', hintEn: 'Speaking blunt banmal to a new guest feels rude in Korea!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: '여기 있어요! 예쁘게 간직해요!', phonetic: 'Yeo-gi i-sseo-yo! Ye-ppeu-ge gan-jik-hae-yo!', meaningVi: 'Của bạn đây ạ! Giữ làm kỷ niệm thật đẹp nhé!', meaningEn: 'Warm polite 해요체', hintVi: 'Đuôi -요 ấm áp, thân thiện chuẩn mực cho bạn mới!', hintEn: 'Warm polite -yo style fits a friendly peer!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: '정성껏 빚은 또헤입니다. 감사히 받아 주세요.', phonetic: 'Jeong-seong-kkeot bi-jeun to-he-im-ni-da.', meaningVi: 'Tò He cháu nặn bằng cả tấm lòng, kính mời bác nhận ạ.', meaningEn: 'Formal honorific 합니다체', hintVi: 'Kính ngữ trang trọng (합니다체) cực kỳ ghi điểm với người lớn tuổi!', hintEn: 'Formal honorifics earn deep respect from elders!' },
    ],
    dyes: {
      rice: { native: '하얀색', phonetic: 'Ha-yan-saek', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White', audioKey: 'dye_rice' },
      gac: { native: '빨간색', phonetic: 'Ppal-gan-saek', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Red', audioKey: 'dye_gac' },
      hoe: { native: '노란색', phonetic: 'No-ran-saek', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Yellow', audioKey: 'dye_hoe' },
      cham: { native: '초록색', phonetic: 'Cho-rok-saek', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Green', audioKey: 'dye_cham' },
      nhonoi: { native: '검은색', phonetic: 'Geom-eun-saek', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Black', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: '주황색', phonetic: 'Ju-hwang-saek', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Orange', audioKey: 'mix_orange' },
      pink: { native: '분홍색', phonetic: 'Bun-hong-saek', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Pink', audioKey: 'mix_pink' },
      bamboo: { native: '연두색', phonetic: 'Yeon-du-saek', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Spring Green', audioKey: 'mix_bamboo' },
      purple: { native: '보라색', phonetic: 'Bo-ra-saek', meaningVi: 'Tím Huế', meaningEn: 'Purple', audioKey: 'mix_purple' },
      jade: { native: '민트색', phonetic: 'Min-teu-saek', meaningVi: 'Xanh Ngọc', meaningEn: 'Jade Mint', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: '잉어', phonetic: 'Ing-eo', meaningVi: 'Cá Chép', meaningEn: 'Carp', audioKey: 'base_carp' },
      lotus: { native: '연꽃', phonetic: 'Yeon-kkot', meaningVi: 'Hoa Sen', meaningEn: 'Lotus', audioKey: 'base_lotus' },
      dragon: { native: '아기 용', phonetic: 'A-gi Yong', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: '복 고양이', phonetic: 'Bok Go-yang-i', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: '잠자리', phonetic: 'Jam-ja-ri', meaningVi: 'Chuồn Chuồn', meaningEn: 'Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: '달 토끼', phonetic: 'Dal To-kki', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: '봉황', phonetic: 'Bong-hwang', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: '황금 물소', phonetic: 'Hwang-geum Mul-so', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: '광대 떼우', phonetic: 'Gwang-dae Tte-u', meaningVi: 'Chú Tễu', meaningEn: 'Folk Jester', audioKey: 'base_teu' },
      monkey: { native: '손오공', phonetic: 'Son O-gong', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: '논라 모자', phonetic: 'Non-la Mo-ja', meaningVi: 'Nón Lá', meaningEn: 'Nón Lá', audioKey: 'acc_nonla' },
      sensu: { native: '부채', phonetic: 'Bu-chae', meaningVi: 'Quạt Xếp', meaningEn: 'Fan', audioKey: 'acc_sensu' },
      beret: { native: '베레모', phonetic: 'Be-re-mo', meaningVi: 'Mũ Nồi', meaningEn: 'Beret', audioKey: 'acc_beret' },
      hanbok: { native: '족두리', phonetic: 'Jok-du-ri', meaningVi: 'Mũ Hanbok', meaningEn: 'Hanbok Crown', audioKey: 'acc_hanbok' },
      lantern: { native: '등불', phonetic: 'Deung-bul', meaningVi: 'Đèn Lồng', meaningEn: 'Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: '털모자', phonetic: 'Teol-mo-ja', meaningVi: 'Mũ Lông', meaningEn: 'Fur Hat', audioKey: 'acc_ushanka' },
    },
  },

  jp: {
    id: 'jp',
    code: 'JP',
    nameNative: '日本語',
    nameVi: 'Tiếng Nhật',
    nameEn: 'Japanese',
    guestName: 'Haruto · はると',
    guestTitleVi: 'Khách Nhật Bản',
    guestTitleEn: 'Japanese Visitor',
    guestRole: 'elder',
    targetTier: 'respectful',
    guestPortrait: '/game-art/guest-jp.webp',
    accentHex: '#E11D48',
    orderGreeting: { native: 'こんにちは！かわいいトーヘを作ってください！', phonetic: 'Kon-ni-chi-wa! Ka-wa-ii To-he o tsu-kut-te ku-da-sai!', meaningVi: 'Xin chào! Nặn giúp mình que Tò He dễ thương nhé!', meaningEn: 'Hello! Please make a cute Tò He!', audioKey: 'greet_order' },
    cheerLine: { native: 'わあ、すてき！ありがとうございます！', phonetic: 'Waa, su-te-ki! A-ri-ga-tou go-za-i-ma-su!', meaningVi: 'Oa, tinh tế quá! Xin cảm ơn rất nhiều!', meaningEn: 'Wow, lovely! Thank you so much!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: 'ほら、これ。', phonetic: 'Ho-ra, ko-re.', meaningVi: 'Nè, cầm lấy.', meaningEn: 'Blunt casual', hintVi: 'Nói "Hora, kore" hơi suồng sã quá — thử câu lịch sự hơn nhé!', hintEn: '"Hora, kore" is too abrupt in Japanese!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: 'はい、どうぞ！喜んでくれたら嬉しいな！', phonetic: 'Hai, dou-zo! Yo-ro-kon-de ku-re-ta-ra u-re-shii na!', meaningVi: 'Gửi bạn nè! Mong bạn sẽ thích nhé!', meaningEn: 'Warm & cheerful', hintVi: 'Gần gũi, vui vẻ — rất hợp khi tặng bạn cùng lứa!', hintEn: 'Bright and friendly — great for a peer!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: '心を込めてお作りしました。どうぞお納めください。', phonetic: 'Ko-ko-ro o ko-me-te o-tsu-ku-ri shi-ma-shi-ta.', meaningVi: 'Cháu dồn cả tâm huyết nặn tặng, kính xin bác nhận ạ.', meaningEn: 'Polite Keigo (敬語)', hintVi: 'Kính ngữ Keigo trang trọng, đậm tinh thần hiếu khách Nhật Bản!', hintEn: 'Respectful Keigo honors elders and mentors!' },
    ],
    dyes: {
      rice: { native: '白 (しろ)', phonetic: 'Shi-ro', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White', audioKey: 'dye_rice' },
      gac: { native: '赤 (あか)', phonetic: 'A-ka', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Red', audioKey: 'dye_gac' },
      hoe: { native: '黄色 (きいろ)', phonetic: 'Kii-ro', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Yellow', audioKey: 'dye_hoe' },
      cham: { native: '緑 (みどり)', phonetic: 'Mi-do-ri', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Green', audioKey: 'dye_cham' },
      nhonoi: { native: '黒 (くろ)', phonetic: 'Ku-ro', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Black', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: 'オレンジ', phonetic: 'O-ren-ji', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Orange', audioKey: 'mix_orange' },
      pink: { native: '桃色 (ももいろ)', phonetic: 'Mo-mo-i-ro', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Pink', audioKey: 'mix_pink' },
      bamboo: { native: '若葉色', phonetic: 'Wa-ka-ba-i-ro', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Young Leaf Green', audioKey: 'mix_bamboo' },
      purple: { native: '紫 (むらさき)', phonetic: 'Mu-ra-sa-ki', meaningVi: 'Tím Huế', meaningEn: 'Purple', audioKey: 'mix_purple' },
      jade: { native: '翡翠色', phonetic: 'Hi-su-i-i-ro', meaningVi: 'Xanh Ngọc', meaningEn: 'Jade', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: '鯉 (こい)', phonetic: 'Koi', meaningVi: 'Cá Chép', meaningEn: 'Koi Carp', audioKey: 'base_carp' },
      lotus: { native: '蓮の花', phonetic: 'Ha-su no Ha-na', meaningVi: 'Hoa Sen', meaningEn: 'Lotus', audioKey: 'base_lotus' },
      dragon: { native: '子供の龍', phonetic: 'Ko-do-mo no Ryuu', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: '招き猫', phonetic: 'Ma-ne-ki-ne-ko', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: '蜻蛉 (とんぼ)', phonetic: 'Ton-bo', meaningVi: 'Chuồn Chuồn', meaningEn: 'Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: '月のうさぎ', phonetic: 'Tsu-ki no U-sa-gi', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: '鳳凰 (ほうおう)', phonetic: 'Hou-ou', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: '金の水牛', phonetic: 'Kin no Sui-gyuu', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: '道化師テウ', phonetic: 'Dou-ke-shi Teu', meaningVi: 'Chú Tễu', meaningEn: 'Folk Jester', audioKey: 'base_teu' },
      monkey: { native: '孫悟空', phonetic: 'Son Go-kuu', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: 'ノンラー', phonetic: 'Non-raa', meaningVi: 'Nón Lá', meaningEn: 'Nón Lá', audioKey: 'acc_nonla' },
      sensu: { native: '扇子 (せんす)', phonetic: 'Sen-su', meaningVi: 'Quạt Xếp', meaningEn: 'Sensu Fan', audioKey: 'acc_sensu' },
      beret: { native: 'ベレー帽', phonetic: 'Be-ree-bou', meaningVi: 'Mũ Nồi', meaningEn: 'Beret', audioKey: 'acc_beret' },
      hanbok: { native: '花冠', phonetic: 'Kan-mu-ri', meaningVi: 'Mũ Hanbok', meaningEn: 'Crown', audioKey: 'acc_hanbok' },
      lantern: { native: '提灯 (ちょうちん)', phonetic: 'Chou-chin', meaningVi: 'Đèn Lồng', meaningEn: 'Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: '冬の帽子', phonetic: 'Fu-yu no Bou-shi', meaningVi: 'Mũ Lông', meaningEn: 'Winter Hat', audioKey: 'acc_ushanka' },
    },
  },

  fr: {
    id: 'fr',
    code: 'FR',
    nameNative: 'Français',
    nameVi: 'Tiếng Pháp',
    nameEn: 'French',
    guestName: 'Chloé',
    guestTitleVi: 'Sinh viên Pháp',
    guestTitleEn: 'French Art Student',
    guestRole: 'peer',
    targetTier: 'friendly',
    guestPortrait: '/game-art/guest-fr.webp',
    accentHex: '#8B5CF6',
    orderGreeting: { native: 'Bonjour ! Pouvez-vous sculpter un Tò He pour moi ?', phonetic: 'Bon-zhoor! Poo-vay voo skool-tay un Toh Heh?', meaningVi: 'Xin chào! Bạn nặn giúp mình một que Tò He nhé?', meaningEn: 'Hello! Can you sculpt a Tò He for me?', audioKey: 'greet_order' },
    cheerLine: { native: 'Magnifique ! Merci beaucoup !', phonetic: 'Man-yee-feek! Mehr-see boh-koo!', meaningVi: 'Đẹp mê ly! Cảm ơn bạn rất nhiều!', meaningEn: 'Magnificent! Thank you so much!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: 'Tiens, prends ça !', phonetic: 'Tyan, prahn sah!', meaningVi: 'Nè, cầm đi!', meaningEn: 'Too curt', hintVi: 'Hơi cộc lốc — ở Pháp luôn nên kèm một câu chúc duyên dáng nhé!', hintEn: 'A bit curt — French greetings shine with warmth!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: 'Tiens, voilà ton Tò He porte-bonheur !', phonetic: 'Tyan, vwah-lah ton Toh Heh port-bon-ur!', meaningVi: 'Gửi cậu que Tò He mang may mắn nè!', meaningEn: 'Friendly "tu"', hintVi: 'Dùng "tu" ấm áp, thân tình với bạn cùng tuổi!', hintEn: 'Friendly "tu" feels cozy with peers!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: 'Je vous offre ce Tò He façonné à la main avec tout mon respect.', phonetic: 'Zhuh vooz of-ruh suh Toh Heh...', meaningVi: 'Cháu kính tặng ngài que Tò He thủ công với tất cả sự trân trọng.', meaningEn: 'Polite "vous"', hintVi: 'Dùng "vous" trang trọng, tinh tế chuẩn mực với bậc tiền bối!', hintEn: 'Polite "vous" shows refined respect for elders!' },
    ],
    dyes: {
      rice: { native: 'Blanc', phonetic: 'Blahn', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White', audioKey: 'dye_rice' },
      gac: { native: 'Rouge', phonetic: 'Roozh', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Red', audioKey: 'dye_gac' },
      hoe: { native: 'Jaune', phonetic: 'Zhohn', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Yellow', audioKey: 'dye_hoe' },
      cham: { native: 'Vert', phonetic: 'Vehr', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Green', audioKey: 'dye_cham' },
      nhonoi: { native: 'Noir', phonetic: 'Nwahr', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Black', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: 'Orange', phonetic: 'Oh-rahnzh', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Orange', audioKey: 'mix_orange' },
      pink: { native: 'Rose', phonetic: 'Rohz', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Pink', audioKey: 'mix_pink' },
      bamboo: { native: 'Vert tendre', phonetic: 'Vehr tahn-druh', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Spring Green', audioKey: 'mix_bamboo' },
      purple: { native: 'Violet', phonetic: 'Vyo-leh', meaningVi: 'Tím Huế', meaningEn: 'Purple', audioKey: 'mix_purple' },
      jade: { native: 'Vert jade', phonetic: 'Vehr zhad', meaningVi: 'Xanh Ngọc', meaningEn: 'Jade', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: 'Carpe', phonetic: 'Kahrp', meaningVi: 'Cá Chép', meaningEn: 'Carp', audioKey: 'base_carp' },
      lotus: { native: 'Lotus', phonetic: 'Loh-toos', meaningVi: 'Hoa Sen', meaningEn: 'Lotus', audioKey: 'base_lotus' },
      dragon: { native: 'Petit dragon', phonetic: 'Puh-tee drah-gon', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: 'Chat chanceux', phonetic: 'Shah shahn-suh', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: 'Libellule', phonetic: 'Lee-beh-lool', meaningVi: 'Chuồn Chuồn', meaningEn: 'Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: 'Lapin de lune', phonetic: 'Lah-pan duh loon', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: 'Phénix', phonetic: 'Fay-neeks', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: 'Buffle d’or', phonetic: 'Boo-fluh dor', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: 'Bouffon Tễu', phonetic: 'Boo-fon Teu', meaningVi: 'Chú Tễu', meaningEn: 'Folk Jester', audioKey: 'base_teu' },
      monkey: { native: 'Roi Singe', phonetic: 'Rwah Sanzh', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: 'Chapeau Nón Lá', phonetic: 'Shah-poh Non La', meaningVi: 'Nón Lá', meaningEn: 'Conical Hat', audioKey: 'acc_nonla' },
      sensu: { native: 'Éventail', phonetic: 'Ay-vahn-tai', meaningVi: 'Quạt Xếp', meaningEn: 'Fan', audioKey: 'acc_sensu' },
      beret: { native: 'Béret', phonetic: 'Beh-reh', meaningVi: 'Mũ Nồi', meaningEn: 'Beret', audioKey: 'acc_beret' },
      hanbok: { native: 'Couronne', phonetic: 'Koo-rohn', meaningVi: 'Mũ Hanbok', meaningEn: 'Crown', audioKey: 'acc_hanbok' },
      lantern: { native: 'Lanterne', phonetic: 'Lahn-tehrn', meaningVi: 'Đèn Lồng', meaningEn: 'Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: 'Chapka', phonetic: 'Shahp-kah', meaningVi: 'Mũ Lông', meaningEn: 'Fur Hat', audioKey: 'acc_ushanka' },
    },
  },

  cn: {
    id: 'cn',
    code: 'CN',
    nameNative: '中文',
    nameVi: 'Tiếng Trung',
    nameEn: 'Chinese',
    guestName: 'Xiao Lin · 小林',
    guestTitleVi: 'Khách Trung Quốc',
    guestTitleEn: 'Chinese Visitor',
    guestRole: 'peer',
    targetTier: 'friendly',
    guestPortrait: '/game-art/guest-cn.webp',
    accentHex: '#D97706',
    orderGreeting: { native: '你好！能帮我捏一个越南面人吗？', phonetic: 'Nǐ hǎo! Néng bāng wǒ niē yī gè miànrén ma?', meaningVi: 'Xin chào! Nặn giúp mình một que Tò He nhé?', meaningEn: 'Hello! Can you sculpt a Tò He for me?', audioKey: 'greet_order' },
    cheerLine: { native: '太可爱了！非常感谢！', phonetic: 'Tài kě-ài le! Fēi-cháng gǎn-xiè!', meaningVi: 'Dễ thương quá! Cảm ơn rất nhiều!', meaningEn: 'So adorable! Thank you so much!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: '拿去吧！', phonetic: 'Ná qù ba!', meaningVi: 'Cầm đi!', meaningEn: 'Too blunt', hintVi: '"Ná qù ba!" hơi lạnh nhạt — thêm lời chúc sẽ giữ thể diện (Mianzi) hơn!', hintEn: 'Too abrupt — warm phrasing honors Mianzi!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: '给你啦！希望你喜欢这只小面人！', phonetic: 'Gěi nǐ la! Xī-wàng nǐ xǐ-huan!', meaningVi: 'Tặng cậu nè! Mong cậu sẽ thích chú Tò He này!', meaningEn: 'Warm & friendly', hintVi: 'Vui vẻ, gần gũi với bạn đồng trang lứa!', hintEn: 'Cheerful and warm for a buddy!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: '这是我亲手捏制的面人，请您笑纳。', phonetic: 'Zhè shì wǒ qīn-shǒu niē-zhì de, qǐng nín xiào-nà.', meaningVi: 'Tò He cháu tự tay nặn, kính mời ngài vui lòng đón nhận.', meaningEn: 'Respectful "请您笑纳"', hintVi: '"Qǐng nín xiào-nà" (Kính mời nhận) cực chuẩn lễ nghi với trưởng bối!', hintEn: '"Qǐng nín xiào-nà" is classic respectful Chinese!' },
    ],
    dyes: {
      rice: { native: '白色', phonetic: 'Bái-sè', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White', audioKey: 'dye_rice' },
      gac: { native: '朱红', phonetic: 'Zhū-hóng', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Crimson Red', audioKey: 'dye_gac' },
      hoe: { native: '金黄', phonetic: 'Jīn-huáng', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Gold Yellow', audioKey: 'dye_hoe' },
      cham: { native: '翠绿', phonetic: 'Cuì-lǜ', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Jade Green', audioKey: 'dye_cham' },
      nhonoi: { native: '墨黑', phonetic: 'Mò-hēi', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Ink Black', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: '日落橙', phonetic: 'Rì-luò Chéng', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Sunset Orange', audioKey: 'mix_orange' },
      pink: { native: '荷花粉', phonetic: 'Hé-huā Fěn', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Lotus Pink', audioKey: 'mix_pink' },
      bamboo: { native: '嫩竹绿', phonetic: 'Nèn-zhú Lǜ', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Bamboo Green', audioKey: 'mix_bamboo' },
      purple: { native: '宫廷紫', phonetic: 'Gōng-tíng Zǐ', meaningVi: 'Tím Huế', meaningEn: 'Royal Purple', audioKey: 'mix_purple' },
      jade: { native: '翡翠青', phonetic: 'Fěi-cuì Qīng', meaningVi: 'Xanh Ngọc', meaningEn: 'Jade', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: '鲤鱼', phonetic: 'Lǐ-yú', meaningVi: 'Cá Chép', meaningEn: 'Lucky Carp', audioKey: 'base_carp' },
      lotus: { native: '莲花', phonetic: 'Lián-huā', meaningVi: 'Hoa Sen', meaningEn: 'Lotus', audioKey: 'base_lotus' },
      dragon: { native: '小青龙', phonetic: 'Xiǎo Qīng-lóng', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: '招财猫', phonetic: 'Zhāo-cái Māo', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: '竹蜻蜓', phonetic: 'Zhú Qīng-tíng', meaningVi: 'Chuồn Chuồn', meaningEn: 'Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: '玉兔', phonetic: 'Yù-tù', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: '凤凰', phonetic: 'Fèng-huáng', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: '金水牛', phonetic: 'Jīn Shuǐ-niú', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: '阿丑木偶', phonetic: 'Ā-chǒu Mù-ǒu', meaningVi: 'Chú Tễu', meaningEn: 'Folk Jester', audioKey: 'base_teu' },
      monkey: { native: '孙悟空', phonetic: 'Sūn Wù-kōng', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: '斗笠', phonetic: 'Dǒu-lì', meaningVi: 'Nón Lá', meaningEn: 'Conical Hat', audioKey: 'acc_nonla' },
      sensu: { native: '折扇', phonetic: 'Zhé-shàn', meaningVi: 'Quạt Xếp', meaningEn: 'Folding Fan', audioKey: 'acc_sensu' },
      beret: { native: '贝雷帽', phonetic: 'Bèi-léi Mào', meaningVi: 'Mũ Nồi', meaningEn: 'Beret', audioKey: 'acc_beret' },
      hanbok: { native: '花冠', phonetic: 'Huā-guān', meaningVi: 'Mũ Hanbok', meaningEn: 'Crown', audioKey: 'acc_hanbok' },
      lantern: { native: '红灯笼', phonetic: 'Hóng Dēng-long', meaningVi: 'Đèn Lồng', meaningEn: 'Red Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: '毛绒帽', phonetic: 'Máo-róng Mào', meaningVi: 'Mũ Lông', meaningEn: 'Fur Hat', audioKey: 'acc_ushanka' },
    },
  },

  ru: {
    id: 'ru',
    code: 'RU',
    nameNative: 'Русский',
    nameVi: 'Tiếng Nga',
    nameEn: 'Russian',
    guestName: 'Sasha · Саша',
    guestTitleVi: 'Khách Nga',
    guestTitleEn: 'Russian Visitor',
    guestRole: 'peer',
    targetTier: 'friendly',
    guestPortrait: '/game-art/guest-ru.webp',
    accentHex: '#059669',
    orderGreeting: { native: 'Привет! Слепи, пожалуйста, фигурку То Хе!', phonetic: 'Pri-vyet! Sle-pi po-zha-luy-sta To Khe!', meaningVi: 'Chào cậu! Nặn giúp mình một que Tò He nhé!', meaningEn: 'Hi! Please sculpt a Tò He figurine!', audioKey: 'greet_order' },
    cheerLine: { native: 'Чудесно! Большое спасибо!', phonetic: 'Chu-des-no! Bol-sho-ye spa-si-bo!', meaningVi: 'Tuyệt vời! Cảm ơn rất nhiều!', meaningEn: 'Wonderful! Thank you very much!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: 'На, забирай!', phonetic: 'Na, za-bi-ray!', meaningVi: 'Nè, cầm đi!', meaningEn: 'Too rough', hintVi: '"Na, zabiray!" hơi gắt — thử câu chúc ấm áp hơn nhé!', hintEn: 'Too abrupt — try a warmer Russian greeting!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: 'Держи! Пусть эта фигурка принесёт удачу!', phonetic: 'Der-zhi! Pust u-da-chu pri-ne-syot!', meaningVi: 'Của cậu đây! Chúc que Tò He mang thật nhiều may mắn!', meaningEn: 'Warm "ты"', hintVi: 'Tự nhiên, ấm áp chuẩn tình bạn Nga!', hintEn: 'Warm, cheerful peer greeting in Russian!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: 'Примите, пожалуйста, эту фигурку То Хе с глубоким уважением.', phonetic: 'Pri-mi-te po-zha-luy-sta s u-va-zhe-ni-yem.', meaningVi: 'Xin trân trọng kính biếu ngài que Tò He này ạ.', meaningEn: 'Formal "Вы"', hintVi: 'Dùng "Вы" lịch thiệp, cực chuẩn khi biếu thầy cô!', hintEn: 'Formal "Vy" shows gracious respect for elders!' },
    ],
    dyes: {
      rice: { native: 'Белый', phonetic: 'Bye-lyy', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White', audioKey: 'dye_rice' },
      gac: { native: 'Красный', phonetic: 'Kras-nyy', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Red', audioKey: 'dye_gac' },
      hoe: { native: 'Жёлтый', phonetic: 'Zhol-tyy', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Yellow', audioKey: 'dye_hoe' },
      cham: { native: 'Зелёный', phonetic: 'Ze-lyo-nyy', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Green', audioKey: 'dye_cham' },
      nhonoi: { native: 'Чёрный', phonetic: 'Chor-nyy', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Black', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: 'Оранжевый', phonetic: 'O-ran-zhe-vyy', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Orange', audioKey: 'mix_orange' },
      pink: { native: 'Розовый', phonetic: 'Ro-zo-vyy', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Pink', audioKey: 'mix_pink' },
      bamboo: { native: 'Весенний', phonetic: 'Ve-sen-niy', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Spring Green', audioKey: 'mix_bamboo' },
      purple: { native: 'Фиолетовый', phonetic: 'Fi-o-le-to-vyy', meaningVi: 'Tím Huế', meaningEn: 'Purple', audioKey: 'mix_purple' },
      jade: { native: 'Нефритовый', phonetic: 'Nef-ri-to-vyy', meaningVi: 'Xanh Ngọc', meaningEn: 'Jade', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: 'Карп', phonetic: 'Karp', meaningVi: 'Cá Chép', meaningEn: 'Carp', audioKey: 'base_carp' },
      lotus: { native: 'Лотос', phonetic: 'Lo-tos', meaningVi: 'Hoa Sen', meaningEn: 'Lotus', audioKey: 'base_lotus' },
      dragon: { native: 'Дракончик', phonetic: 'Dra-kon-chik', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: 'Кот удачи', phonetic: 'Kot u-da-chi', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: 'Стрекоза', phonetic: 'Stre-ko-za', meaningVi: 'Chuồn Chuồn', meaningEn: 'Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: 'Лунный кролик', phonetic: 'Lun-nyy kro-lik', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: 'Птица Феникс', phonetic: 'Pti-tsa Fe-niks', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: 'Золотой буйвол', phonetic: 'Zo-lo-toy buy-vol', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: 'Весёлый Тэу', phonetic: 'Ve-syo-lyy Te-u', meaningVi: 'Chú Tễu', meaningEn: 'Folk Jester', audioKey: 'base_teu' },
      monkey: { native: 'Царь Обезьян', phonetic: 'Tsar O-bez-yan', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: 'Нон-ла', phonetic: 'Non-la', meaningVi: 'Nón Lá', meaningEn: 'Conical Hat', audioKey: 'acc_nonla' },
      sensu: { native: 'Веер', phonetic: 'Ve-yer', meaningVi: 'Quạt Xếp', meaningEn: 'Fan', audioKey: 'acc_sensu' },
      beret: { native: 'Берет', phonetic: 'Be-ret', meaningVi: 'Mũ Nồi', meaningEn: 'Beret', audioKey: 'acc_beret' },
      hanbok: { native: 'Корона', phonetic: 'Ko-ro-na', meaningVi: 'Mũ Hanbok', meaningEn: 'Crown', audioKey: 'acc_hanbok' },
      lantern: { native: 'Фонарик', phonetic: 'Fo-na-rik', meaningVi: 'Đèn Lồng', meaningEn: 'Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: 'Ушанка', phonetic: 'U-shan-ka', meaningVi: 'Mũ Lông', meaningEn: 'Ushanka', audioKey: 'acc_ushanka' },
    },
  },

  vi: {
    id: 'vi',
    code: 'VI',
    nameNative: 'Tiếng Việt',
    nameVi: 'Tiếng Việt',
    nameEn: 'Vietnamese',
    guestName: 'Bé An · Làng Tò He',
    guestTitleVi: 'Bạn nhỏ Việt Nam',
    guestTitleEn: 'Vietnamese Friend',
    guestRole: 'peer',
    targetTier: 'friendly',
    guestPortrait: '/game-art/guest-vi.webp',
    accentHex: '#C93B2B',
    orderGreeting: { native: 'Xin chào! Nặn giúp mình một que Tò He thật xinh nhé!', phonetic: 'Sin chow! Nan zoop min mot kweh Toh Heh!', meaningVi: 'Xin chào! Nặn giúp mình một que Tò He thật xinh nhé!', meaningEn: 'Hello! Please sculpt a pretty Vietnamese Tò He!', audioKey: 'greet_order' },
    cheerLine: { native: 'Tò te! Đẹp quá, cảm ơn bạn nhiều lắm!', phonetic: 'Toh teh! Dep kwah, kahm uhn ban!', meaningVi: 'Tò te! Đẹp quá, cảm ơn bạn nhiều lắm!', meaningEn: 'Toh teh! So beautiful, thank you so much!', audioKey: 'cheer' },
    handoverCards: [
      { tier: 'blunt', audioKey: 'greet_blunt', native: 'Cầm lấy đi!', phonetic: 'Kahm lay dee!', meaningVi: 'Nói trống không', meaningEn: 'Too abrupt in Vietnamese', hintVi: 'Nói trống không chưa vui đâu — thêm "nhé" hoặc "ạ" nhé!', hintEn: 'Try adding warm Vietnamese particles like "nhé" or "ạ"!' },
      { tier: 'friendly', audioKey: 'greet_friendly', native: 'Của bạn đây! Chúc bạn thật nhiều may mắn nhé!', phonetic: 'Koo-ah ban day! Chook ban may man nyeh!', meaningVi: 'Ấm áp, thân thiện', meaningEn: 'Warm friendly Vietnamese', hintVi: 'Ngọt ngào, thân thiện với bạn bè cùng tuổi!', hintEn: 'Warm and friendly for same-age friends!' },
      { tier: 'respectful', audioKey: 'greet_respectful', native: 'Cháu kính biếu que Tò He thủ công ạ!', phonetic: 'Chow king byoo kweh Toh Heh too kohng ah!', meaningVi: 'Lễ phép kính biếu ("ạ")', meaningEn: 'Respectful Vietnamese ("ạ")', hintVi: 'Lễ phép, có chữ "ạ" cực chuẩn văn hóa Việt khi tặng người lớn!', hintEn: 'Polite "cháu ... ạ" shows genuine Vietnamese respect!' },
    ],
    dyes: {
      rice: { native: 'Bột Gạo', phonetic: 'Boht Gow', meaningVi: 'Trắng Bột Gạo', meaningEn: 'White Rice Dough', audioKey: 'dye_rice' },
      gac: { native: 'Quả Gấc', phonetic: 'Kwah Guk', meaningVi: 'Đỏ Quả Gấc', meaningEn: 'Red Gấc Fruit', audioKey: 'dye_gac' },
      hoe: { native: 'Hoa Hòe', phonetic: 'Hwah Hweh', meaningVi: 'Vàng Hoa Hòe', meaningEn: 'Golden Pagoda Flower', audioKey: 'dye_hoe' },
      cham: { native: 'Lá Chàm', phonetic: 'Lah Cham', meaningVi: 'Xanh Lá Chàm', meaningEn: 'Green Indigo Leaf', audioKey: 'dye_cham' },
      nhonoi: { native: 'Nhọ Nồi', phonetic: 'Nyo Noy', meaningVi: 'Đen Nhọ Nồi', meaningEn: 'Charcoal Ink', audioKey: 'dye_nhonoi' },
    },
    mixes: {
      orange: { native: 'Cam Hoàng Hôn', phonetic: 'Kam Hwang Hohn', meaningVi: 'Cam Hoàng Hôn', meaningEn: 'Sunset Orange', audioKey: 'mix_orange' },
      pink: { native: 'Hồng Cánh Sen', phonetic: 'Hohng Kang Sen', meaningVi: 'Hồng Cánh Sen', meaningEn: 'Lotus Pink', audioKey: 'mix_pink' },
      bamboo: { native: 'Xanh Đọt Tre', phonetic: 'Sang Dot Cheh', meaningVi: 'Xanh Đọt Tre', meaningEn: 'Young Bamboo Green', audioKey: 'mix_bamboo' },
      purple: { native: 'Tím Huế', phonetic: 'Teem Hweh', meaningVi: 'Tím Huế', meaningEn: 'Hue Royal Purple', audioKey: 'mix_purple' },
      jade: { native: 'Xanh Ngọc', phonetic: 'Sang Ngawk', meaningVi: 'Xanh Ngọc Bích', meaningEn: 'Jade Mist', audioKey: 'mix_jade' },
    },
    bases: {
      carp: { native: 'Cá Chép', phonetic: 'Kah Chep', meaningVi: 'Cá Chép', meaningEn: 'Lucky Carp', audioKey: 'base_carp' },
      lotus: { native: 'Hoa Sen', phonetic: 'Hwah Sen', meaningVi: 'Hoa Sen', meaningEn: 'Lotus Flower', audioKey: 'base_lotus' },
      dragon: { native: 'Rồng Con', phonetic: 'Zohng Kon', meaningVi: 'Rồng Con', meaningEn: 'Baby Dragon', audioKey: 'base_dragon' },
      cat: { native: 'Mèo Thần Tài', phonetic: 'Meh-oh Thun Tai', meaningVi: 'Mèo Thần Tài', meaningEn: 'Lucky Cat', audioKey: 'base_cat' },
      dragonfly: { native: 'Chuồn Chuồn', phonetic: 'Chwon Chwon', meaningVi: 'Chuồn Chuồn Tre', meaningEn: 'Bamboo Dragonfly', audioKey: 'base_dragonfly' },
      rabbit: { native: 'Thỏ Ngọc', phonetic: 'Thaw Ngawk', meaningVi: 'Thỏ Ngọc', meaningEn: 'Moon Rabbit', audioKey: 'base_rabbit' },
      phoenix: { native: 'Phượng Hoàng', phonetic: 'Fwung Hwang', meaningVi: 'Phượng Hoàng', meaningEn: 'Folk Phoenix', audioKey: 'base_phoenix' },
      buffalo: { native: 'Trâu Vàng', phonetic: 'Chow Vahng', meaningVi: 'Trâu Vàng', meaningEn: 'Golden Buffalo', audioKey: 'base_buffalo' },
      teu: { native: 'Chú Tễu', phonetic: 'Choo Teh-oo', meaningVi: 'Chú Tễu Rối Nước', meaningEn: 'Folk Jester Chú Tễu', audioKey: 'base_teu' },
      monkey: { native: 'Tôn Ngộ Không', phonetic: 'Tohn Ngoh Kohng', meaningVi: 'Tôn Ngộ Không', meaningEn: 'Monkey King', audioKey: 'base_monkey' },
    },
    accessories: {
      nonla: { native: 'Nón Lá', phonetic: 'Non Lah', meaningVi: 'Nón Lá Việt Nam', meaningEn: 'Vietnamese Conical Hat', audioKey: 'acc_nonla' },
      sensu: { native: 'Quạt Xếp', phonetic: 'Kwat Sep', meaningVi: 'Quạt Xếp Nhật', meaningEn: 'Japanese Folding Fan', audioKey: 'acc_sensu' },
      beret: { native: 'Mũ Nồi', phonetic: 'Moo Noy', meaningVi: 'Mũ Nồi Pháp', meaningEn: 'French Beret', audioKey: 'acc_beret' },
      hanbok: { native: 'Mũ Hanbok', phonetic: 'Moo Han-bok', meaningVi: 'Mũ Hoa Hanbok', meaningEn: 'Hanbok Crown', audioKey: 'acc_hanbok' },
      lantern: { native: 'Đèn Lồng', phonetic: 'Den Lohng', meaningVi: 'Đèn Lồng Đỏ', meaningEn: 'Red Lantern', audioKey: 'acc_lantern' },
      ushanka: { native: 'Mũ Lông', phonetic: 'Moo Lohng', meaningVi: 'Mũ Lông Nga', meaningEn: 'Russian Fur Hat', audioKey: 'acc_ushanka' },
    },
  },
};

/** Resolve mixed dye pair into its named vocabulary word in the active learning language. */
export function getMixedWord(lang: GameLangId, p1: PigmentId, p2: PigmentId): WordEntry {
  const profile = GAME_LANG_PROFILES[lang];
  if (p1 === p2) return profile.dyes[p1];
  const key = getRecipeKey(p1, p2);
  if (key === 'gac+hoe') return profile.mixes.orange;
  if (key === 'gac+rice') return profile.mixes.pink;
  if (key === 'cham+hoe') return profile.mixes.bamboo;
  if (key === 'cham+gac') return profile.mixes.purple;
  if (key === 'cham+rice') return profile.mixes.jade;
  return profile.dyes[p1 !== 'rice' ? p1 : p2];
}

interface LexiconGlossEntry {
  native: string;
  meaningVi: string;
  meaningEn: string;
}

const LEXICON_INDEX: Record<GameLangId, Record<string, LexiconGlossEntry>> = (() => {
  const index = {} as Record<GameLangId, Record<string, LexiconGlossEntry>>;
  for (const langId of GAME_LANG_ORDER) {
    const profile = GAME_LANG_PROFILES[langId];
    const entries: Record<string, LexiconGlossEntry> = {};
    const register = (item: LexiconGlossEntry & { audioKey: string }) => {
      entries[item.audioKey] = {
        native: item.native,
        meaningVi: item.meaningVi,
        meaningEn: item.meaningEn,
      };
    };
    register(profile.orderGreeting);
    register(profile.cheerLine);
    for (const card of profile.handoverCards) register(card);
    for (const dye of Object.values(profile.dyes)) register(dye);
    for (const mix of Object.values(profile.mixes)) register(mix);
    for (const base of Object.values(profile.bases)) register(base);
    for (const acc of Object.values(profile.accessories)) register(acc);
    index[langId] = entries;
  }
  return index;
})();

/**
 * Pure 7-language gloss lookup derived from the 31 canonical `audioKey` entries
 * across `GAME_LANG_PROFILES`.
 *
 * - Returns `''` when `glossLang === 'off'`, `glossLang === targetLang`, or the key is unknown.
 * - Prefers `meaningVi` / `meaningEn` from `targetLang` when `glossLang` is `'vi'` or `'en'`.
 * - Returns the corresponding `native` text from `GAME_LANG_PROFILES[glossLang]` for
 *   `'kr'`, `'jp'`, `'fr'`, `'cn'`, and `'ru'`.
 */
export function getGlossText(
  audioKey: string,
  targetLang: GameLangId,
  glossLang: GlossLang,
): string {
  if (!audioKey || glossLang === 'off' || glossLang === targetLang) {
    return '';
  }
  if (glossLang === 'vi') {
    const targetEntry = LEXICON_INDEX[targetLang]?.[audioKey];
    return targetEntry?.meaningVi || LEXICON_INDEX.vi?.[audioKey]?.native || '';
  }
  if (glossLang === 'en') {
    const targetEntry = LEXICON_INDEX[targetLang]?.[audioKey];
    return targetEntry?.meaningEn || LEXICON_INDEX.en?.[audioKey]?.native || '';
  }
  return LEXICON_INDEX[glossLang]?.[audioKey]?.native || '';
}

/** Deterministic Wordle-style Daily Mystery Tò He Order seeded strictly by UTC calendar day (YYYY-MM-DD). */
export function getDailyOrder(dateKey?: string): GameOrderPreset & { dateKey: string } {
  const key = dateKey ?? new Date().toISOString().slice(0, 10);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const h = hash >>> 0;
  const dyePairs: ReadonlyArray<readonly [PigmentId, PigmentId]> = [
    ['gac', 'hoe'],
    ['gac', 'rice'],
    ['cham', 'hoe'],
    ['cham', 'gac'],
    ['cham', 'rice'],
  ];
  const bases: readonly FolkBaseId[] = [
    'phoenix',
    'buffalo',
    'teu',
    'monkey',
    'carp',
    'lotus',
    'dragon',
    'cat',
    'dragonfly',
    'rabbit',
  ];
  const accs: readonly Exclude<AccessoryId, 'none'>[] = [
    'nonla',
    'hanbok',
    'sensu',
    'beret',
    'lantern',
    'ushanka',
  ];
  const pair = dyePairs[h % dyePairs.length];
  const targetBase = bases[(h >>> 4) % bases.length];
  const targetAcc = accs[(h >>> 9) % accs.length];
  const isElder = ((h >>> 13) & 1) === 1;
  return {
    id: `daily-${key}`,
    dateKey: key,
    targetP1: pair[0],
    targetP2: pair[1],
    targetBase,
    targetAcc,
    role: isElder ? 'elder' : 'peer',
    targetTier: isElder ? 'respectful' : 'friendly',
  };
}
