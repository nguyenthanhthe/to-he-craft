/**
 * 12 Curated 6-Language Guest Orders (2 per Festival language: 1 Peer + 1 Elder/Mentor)
 * with native script, phonetic Romanization, VI/EN glosses, and 3-tier politeness handover.
 */
import type {
  AccessoryId,
  AtelierLangId,
  FigurineDNA,
  FolkBaseId,
  PolitenessTier,
} from '@/atelier/engine/figurineDna';
import { getRecipeKey, type PigmentId } from '@/atelier/engine/pigmentRecipes';

export type GuestRole = 'peer' | 'elder';

export interface PolitenessOption {
  tier: PolitenessTier;
  native: string;
  romanization: string;
  glossVi: string;
  glossEn: string;
  feedbackVi: string;
  feedbackEn: string;
}

export interface GuestOrder {
  id: string;
  lang: AtelierLangId;
  role: GuestRole;
  guestName: string;
  guestRoleVi: string;
  guestRoleEn: string;
  /** Portrait visual cues for custom vector guest avatar (zero emojis). */
  portrait: {
    skinHex: string;
    hairHex: string;
    shirtHex: string;
    glasses?: boolean;
    hatKind?: 'none' | 'beret' | 'cap' | 'bun';
  };
  requestNative: string;
  requestRom: string;
  requestVi: string;
  requestEn: string;
  targetP1: PigmentId;
  targetP2: PigmentId;
  targetBaseId: FolkBaseId;
  targetAccId: AccessoryId;
  targetTier: PolitenessTier;
  culturalTipVi: string;
  culturalTipEn: string;
  viCraftWord: string;
  viCraftMeaningEn: string;
  politenessOptions: readonly [PolitenessOption, PolitenessOption, PolitenessOption];
}

export interface HandoverEvaluation {
  registerMatched: boolean;
  colorMatched: boolean;
  baseMatched: boolean;
  accMatched: boolean;
  craftScore: number; // 0..3
  stars: 1 | 2 | 3;
  hintVi: string;
  hintEn: string;
}

export const GUEST_ORDERS: readonly GuestOrder[] = [
  /* ----------------------------- ENGLISH (EN) ----------------------------- */
  {
    id: 'en-peer-liam',
    lang: 'en',
    role: 'peer',
    guestName: 'Liam',
    guestRoleVi: 'Bạn sinh viên trao đổi · Cùng trang lứa',
    guestRoleEn: 'Exchange Buddy · Same-age Peer',
    portrait: { skinHex: '#F5CBA7', hairHex: '#92400E', shirtHex: '#1D4ED8', hatKind: 'cap' },
    requestNative: 'Hey! Could you sculpt an orange carp wearing a Nón Lá?',
    requestRom: 'Hey! Kud yoo skuhlp an OR-inj karp wair-ing a Non La?',
    requestVi: 'Chào cậu! Nặn giúp mình một chú cá chép màu cam đội nón lá nhé?',
    requestEn: 'Friendly buddy asking for an orange carp with a Vietnamese conical hat.',
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBaseId: 'carp',
    targetAccId: 'nonla',
    targetTier: 'friendly',
    culturalTipVi: 'Với bạn bè cùng tuổi, giọng tiếng Anh ấm áp thân thiện (“Here you go!”) tự nhiên hơn nhiều so với lời quá cứng nhắc.',
    culturalTipEn: 'With a same-age peer, warm friendly English (“Here you go!”) feels natural and welcoming.',
    viCraftWord: 'Cá chép · Quả gấc + Hoa hòe',
    viCraftMeaningEn: 'Lucky Carp · Gac Red + Hoa Hoe Yellow',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'Take it. Next!',
        romanization: 'Tayk it. Nekst!',
        glossVi: 'Cầm lấy đi. Người tiếp theo!',
        glossEn: 'Too abrupt and impatient.',
        feedbackVi: 'Hơi cộc lốc mất rồi! Liam là bạn mới ghé gian hàng, mình nói thân thiện hơn nhé.',
        feedbackEn: 'A bit too abrupt! Liam is a friendly visitor — try a warmer greeting.',
      },
      {
        tier: 'friendly',
        native: 'Here you go, Liam! Enjoy your lucky carp!',
        romanization: 'Heer yoo goh, LEE-am! En-joy yor LUK-ee karp!',
        glossVi: 'Của cậu đây, Liam! Chúc cậu thích chú cá chép may mắn nhé!',
        glossEn: 'Warm, cheerful peer greeting.',
        feedbackVi: 'Tuyệt vời! Liam cười rạng rỡ và thổi còi tò te ngay lập tức!',
        feedbackEn: 'Spot on! Liam lights up and blows the little clay whistle!',
      },
      {
        tier: 'respectful',
        native: 'Your Excellency, I humbly surrender this esteemed object.',
        romanization: 'Yor EK-suh-len-see, I HUM-blee suh-REN-der...',
        glossVi: 'Kính thưa Ngài, tại hạ xin dâng vật phẩm quý giá này.',
        glossEn: 'Overly ceremonial for a classmate.',
        feedbackVi: 'Trang trọng quá mức như triều đình rồi! Với bạn đồng trang lứa mình nói thân mật nhé.',
        feedbackEn: 'Whoa, that sounds like a royal ceremony! Try a relaxed friendly line for your buddy.',
      },
    ],
  },
  {
    id: 'en-elder-eleanor',
    lang: 'en',
    role: 'elder',
    guestName: 'Prof. Eleanor',
    guestRoleVi: 'Giáo sư thỉnh giảng · Bậc tiền bối',
    guestRoleEn: 'Visiting Professor · Respected Elder',
    portrait: { skinHex: '#F3D2B3', hairHex: '#94A3B8', shirtHex: '#0F766E', glasses: true, hatKind: 'bun' },
    requestNative: 'Good afternoon! May I request a pink lotus blossom, please?',
    requestRom: 'Gud af-ter-NOON! May I ree-KWEST a pink LOH-tus, pleez?',
    requestVi: 'Chào cháu! Cô có thể xin một đóa hoa sen hồng đội nón lá được không?',
    requestEn: 'Polite visiting professor requesting a pink lotus with Nón Lá.',
    targetP1: 'gac',
    targetP2: 'rice',
    targetBaseId: 'lotus',
    targetAccId: 'nonla',
    targetTier: 'respectful',
    culturalTipVi: 'Khi trao quà cho thầy cô hoặc người lớn tuổi, thêm danh xưng “Professor” và lời cảm ơn trang nhã thể hiện sự trân trọng.',
    culturalTipEn: 'Using a respectful title (“Professor”) and gracious thanks honors elders and mentors.',
    viCraftWord: 'Hoa sen · Quả gấc + Bột gạo',
    viCraftMeaningEn: 'Lotus Blossom · Gac Crimson + Sticky Rice White',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'Here, grab your flower.',
        romanization: 'Heer, grab yor FLOW-er.',
        glossVi: 'Đây, cầm hoa đi.',
        glossEn: 'Too casual and impolite.',
        feedbackVi: 'Cô Eleanor là giáo sư lớn tuổi — mình nên trao bằng hai tay với lời lẽ lịch sự hơn nhé!',
        feedbackEn: 'Prof. Eleanor is a respected elder — try a more polite expression!',
      },
      {
        tier: 'friendly',
        native: 'Yo Eleanor, cool pink lotus for ya!',
        romanization: 'Yoh EL-eh-nor, kool pink LOH-tus for ya!',
        glossVi: 'Ê Eleanor, hoa sen hồng cực chất cho bà nè!',
        glossEn: 'Too informal for a professor.',
        feedbackVi: 'Vui vẻ nhưng hơi suồng sã với Giáo sư rồi! Hãy chọn câu có danh xưng kính trọng nhé.',
        feedbackEn: 'Cheerful, but a bit too casual for a professor! Try the polite respectful greeting.',
      },
      {
        tier: 'respectful',
        native: 'Here is your pink lotus, Professor Eleanor. Thank you for visiting!',
        romanization: 'Heer iz yor pink LOH-tus, Pro-FES-or EL-eh-nor. Thank yoo!',
        glossVi: 'Cháu kính gửi cô Giáo sư Eleanor đóa sen hồng ạ. Cảm ơn cô đã ghé thăm!',
        glossEn: 'Gracious, respectful handover for an elder.',
        feedbackVi: 'Cô Eleanor vô cùng cảm động trước sự lễ phép và nét đẹp nghề nặn Tò He!',
        feedbackEn: 'Professor Eleanor smiles warmly at your gracious manners and artisan rice-dough craft!',
      },
    ],
  },

  /* ----------------------------- KOREAN (KR) ------------------------------ */
  {
    id: 'kr-peer-minji',
    lang: 'kr',
    role: 'peer',
    guestName: 'Min-ji · 민지',
    guestRoleVi: 'Bạn du học sinh Seoul · Cùng trang lứa',
    guestRoleEn: 'Seoul Exchange Friend · Same-age Peer',
    portrait: { skinHex: '#FCE0C8', hairHex: '#1E293B', shirtHex: '#E11D48', hatKind: 'none' },
    requestNative: '안녕! 분홍색 달토끼 만들어 줄래?',
    requestRom: 'Annyeong! Bunhongsaek daltokki mandeureo jullae?',
    requestVi: 'Chào cậu! Cậu nặn giúp mình bé thỏ ngọc hồng đội trâm hoa Hanbok nhé?',
    requestEn: 'Hi! Could you sculpt a lotus-pink moon rabbit with a Hanbok headpiece?',
    targetP1: 'gac',
    targetP2: 'rice',
    targetBaseId: 'rabbit',
    targetAccId: 'hanbok',
    targetTier: 'friendly',
    culturalTipVi: 'Trong tiếng Hàn, với bạn thân cùng tuổi ta dùng lối nói thân mật “반말” (Banmal) như “여기 있어!” nghe rất gần gũi.',
    culturalTipEn: 'In Korean, close same-age peers share friendly Banmal speech (“Yeogi isseo!”) with warm affection.',
    viCraftWord: 'Thỏ Ngọc · Hồng cánh sen',
    viCraftMeaningEn: 'Moon Rabbit · Lotus Petal Pink',
    politenessOptions: [
      {
        tier: 'blunt',
        native: '야, 빨리 가져가.',
        romanization: 'Ya, ppalli gajyeoga.',
        glossVi: 'Này, mau cầm đi.',
        glossEn: 'Rude and pushy.',
        feedbackVi: 'Từ “야” (Này!) hơi gắt quá rồi! Mình nói nhẹ nhàng thân thương với Min-ji nhé.',
        feedbackEn: 'Calling out “Ya!” feels rough! Pick the warm friendly greeting for Min-ji.',
      },
      {
        tier: 'friendly',
        native: '여기 있어, 민지야! 예쁘게 간직해!',
        romanization: 'Yeogi isseo, Minji-ya! Yeppeuge ganjikhae!',
        glossVi: 'Của cậu đây, Min-ji ơi! Giữ làm kỷ niệm thật đẹp nhé!',
        glossEn: 'Warm friendly peer Korean.',
        feedbackVi: 'Chuẩn tự nhiên luôn! Min-ji thích mê bé Thỏ Ngọc hồng bột nếp thủ công!',
        feedbackEn: 'So warm and natural! Min-ji adores her pink Vietnamese folk Moon Rabbit!',
      },
      {
        tier: 'respectful',
        native: '교수님, 삼가 올리옵니다.',
        romanization: 'Gyosunim, samga olliomnida.',
        glossVi: 'Thưa Giáo sư, thần xin cung kính dâng lên.',
        glossEn: 'Misaddressed archaic honorific.',
        feedbackVi: 'Ơ, Min-ji là bạn học chứ không phải Giáo sư đâu! Chọn câu thân thiện gọi tên “민지야” nhé.',
        feedbackEn: 'Haha, Min-ji is a student friend, not a professor! Try the friendly line with “Minji-ya”.',
      },
    ],
  },
  {
    id: 'kr-elder-park',
    lang: 'kr',
    role: 'elder',
    guestName: 'Prof. Park · 박 교수님',
    guestRoleVi: 'Giáo sư Khoa Hàn · Kính ngữ trang trọng',
    guestRoleEn: 'Korean Studies Professor · Respected Elder',
    portrait: { skinHex: '#F6D5B8', hairHex: '#475569', shirtHex: '#334155', glasses: true, hatKind: 'none' },
    requestNative: '안녕하세요? 연두색 봄 용을 부탁해도 될까요?',
    requestRom: 'Annyeonghaseyo? Yeondusaek bom yong-eul butakhaedo doelkkayo?',
    requestVi: 'Xin chào em! Thầy có thể đặt một chú rồng xuân xanh đọt tre đội trâm Hanbok không?',
    requestEn: 'Hello! May I ask for a young-bamboo green spring dragon with a Jokduri crown?',
    targetP1: 'cham',
    targetP2: 'hoe',
    targetBaseId: 'dragon',
    targetAccId: 'hanbok',
    targetTier: 'respectful',
    culturalTipVi: 'Kính ngữ “존댓말” (Jondaetmal) với đuôi “-입니다 / -세요” và danh xưng “교수님” (Gyosunim) là chìa khóa lịch sự trong văn hóa Hàn Quốc.',
    culturalTipEn: 'Korean honorific Jondaetmal (“-imnida / -seyo”) with “Gyosunim” shows deep respect to teachers and elders.',
    viCraftWord: 'Rồng Xuân · Lá chàm + Hoa hòe',
    viCraftMeaningEn: 'Spring Dragon · Indigo Leaf + Hoa Hoe',
    politenessOptions: [
      {
        tier: 'blunt',
        native: '자, 용 가져가.',
        romanization: 'Ja, yong gajyeoga.',
        glossVi: 'Nè, cầm rồng đi.',
        glossEn: 'Disrespectful bare command.',
        feedbackVi: 'Không dùng trống không với thầy Park được đâu! Hãy chọn câu có “교수님” và đuôi kính ngữ nhé.',
        feedbackEn: 'Too blunt for Professor Park! Choose the respectful Jondaetmal greeting.',
      },
      {
        tier: 'friendly',
        native: '여기 있어, 박! 멋지지?',
        romanization: 'Yeogi isseo, Park! Meotjiji?',
        glossVi: 'Đây nè Park! Ngầu không?',
        glossEn: 'Over-familiar Banmal to a professor.',
        feedbackVi: 'Gọi trống họ “박” và dùng Banmal với giáo sư là thất lễ trong văn hóa Hàn! Chọn kính ngữ nhé.',
        feedbackEn: 'Using casual Banmal to a professor breaks Korean etiquette! Try the respectful option.',
      },
      {
        tier: 'respectful',
        native: '교수님, 정성껏 빚은 용입니다. 건강하세요!',
        romanization: 'Gyosunim, jeongseongkkeot bijeun yong-imnida. Geonganghaseyo!',
        glossVi: 'Thưa Giáo sư, đây là chú rồng em nặn bằng cả tấm lòng ạ. Chúc thầy luôn mạnh khỏe!',
        glossEn: 'Polite honorific Korean with warm health blessing.',
        feedbackVi: 'Tuyệt hảo! Thầy Park gật đầu khen ngợi cả kính ngữ chuẩn lẫn sắc xanh lá chàm!',
        feedbackEn: 'Wonderful! Prof. Park praises both your impeccable honorifics and lush natural green clay!',
      },
    ],
  },

  /* ---------------------------- JAPANESE (JP) ----------------------------- */
  {
    id: 'jp-peer-haruto',
    lang: 'jp',
    role: 'peer',
    guestName: 'Haruto · はると',
    guestRoleVi: 'Bạn câu lạc bộ Tokyo · Cùng trang lứa',
    guestRoleEn: 'Tokyo Student Friend · Same-age Peer',
    portrait: { skinHex: '#FBE1C8', hairHex: '#0F172A', shirtHex: '#D97706', hatKind: 'none' },
    requestNative: 'やあ！オレンジの猫と扇子を作ってくれる？',
    requestRom: 'Yaa! Orenji no neko to sensu o tsukutte kureru?',
    requestVi: 'Chào bạn! Nặn cho tớ chú mèo cam cầm quạt giấy Sensu được không?',
    requestEn: 'Hey! Can you sculpt an orange folk cat with a Japanese folding fan?',
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBaseId: 'cat',
    targetAccId: 'sensu',
    targetTier: 'friendly',
    culturalTipVi: 'Khi tặng quà bạn thân ở Nhật, câu “はい、どうぞ！” (Hai, douzo!) đi kèm lời hẹn vui vẻ tạo sự gần gũi tức thì.',
    culturalTipEn: 'Offering a gift to a Japanese friend with “Hai, douzo!” feels bright, warm, and approachable.',
    viCraftWord: 'Mèo Mướp · Cam hoàng hôn',
    viCraftMeaningEn: 'Folk Cat · Sunset Persimmon',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'ほら、早く取って。',
        romanization: 'Hora, hayaku totte.',
        glossVi: 'Này, lấy nhanh lên.',
        glossEn: 'Impatient and brusque.',
        feedbackVi: 'Nói giục “早く取って” hơi lạnh lùng! Hãy gửi chú mèo cam thật vui tươi cho Haruto nhé.',
        feedbackEn: 'Rushing a friend feels chilly! Choose the warm cheerful Japanese line.',
      },
      {
        tier: 'friendly',
        native: 'はい、どうぞ！はると、また遊ぼうね！',
        romanization: 'Hai, douzo! Haruto, mata asobou ne!',
        glossVi: 'Của cậu đây! Haruto ơi, hôm sau lại chơi cùng nhau nhé!',
        glossEn: 'Warm, natural friend-to-friend Japanese.',
        feedbackVi: 'Tuyệt vời! Haruto giơ cao chú mèo tò he cầm quạt Sensu đầy tự hào!',
        feedbackEn: 'Awesome! Haruto holds up his orange cat with the Sensu fan grinning ear to ear!',
      },
      {
        tier: 'respectful',
        native: '閣下、謹んで献上申し上げます。',
        romanization: 'Kakka, tsutsushinde kenjou moushiagemasu.',
        glossVi: 'Thưa Điện hạ, xin cung kính tiến cống.',
        glossEn: 'Over-dramatic royal keigo.',
        feedbackVi: 'Hơi giống phim cổ trang Samurai rồi! Với bạn đồng trang lứa mình nói “はい、どうぞ！” nhé.',
        feedbackEn: 'That sounds like a samurai court drama! Pick the friendly everyday Japanese greeting.',
      },
    ],
  },
  {
    id: 'jp-elder-yuki',
    lang: 'jp',
    role: 'elder',
    guestName: 'Sensei Yuki · ゆき先生',
    guestRoleVi: 'Nghệ nhân thư pháp Kyoto · Bậc tiền bối',
    guestRoleEn: 'Kyoto Calligraphy Sensei · Respected Elder',
    portrait: { skinHex: '#F9DFC7', hairHex: '#64748B', shirtHex: '#059669', glasses: true, hatKind: 'bun' },
    requestNative: 'こんにちは。翡翠色のトンボをお願いできますか？',
    requestRom: 'Konnichiwa. Hisui-iro no tonbo o onegai dekimasu ka?',
    requestVi: 'Xin chào cháu. Cô có thể xin một chú chuồn chuồn xanh ngọc bích kèm quạt Sensu không?',
    requestEn: 'Good afternoon. May I kindly ask for a jade-mist dragonfly with a folding fan?',
    targetP1: 'cham',
    targetP2: 'rice',
    targetBaseId: 'dragonfly',
    targetAccId: 'sensu',
    targetTier: 'respectful',
    culturalTipVi: 'Với thầy cô hay nghệ nhân lớn tuổi tại Nhật, kính ngữ “Keigo” (“どうぞお受け取りくださいませ”) thể hiện tâm ý trân trọng sâu sắc.',
    culturalTipEn: 'Japanese Keigo (“Douzo o-uketori kudasaimase”) expresses heartfelt respect toward teachers and artisans.',
    viCraftWord: 'Chuồn Chuồn · Xanh ngọc bích',
    viCraftMeaningEn: 'Dragonfly · Jade Mist (Indigo + Rice)',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'はい、トンボ。',
        romanization: 'Hai, tonbo.',
        glossVi: 'Nè, chuồn chuồn.',
        glossEn: 'Way too terse for a Sensei.',
        feedbackVi: 'Ngắn quá! Cô Yuki là Sensei lớn tuổi — hãy dùng kính ngữ Keigo thật trang trọng nhé.',
        feedbackEn: 'Too abrupt for Sensei Yuki! Select the graceful Keigo handover.',
      },
      {
        tier: 'friendly',
        native: 'ゆきちゃん、これあげるよ！',
        romanization: 'Yuki-chan, kore ageru yo!',
        glossVi: 'Bé Yuki ơi, tớ cho nè!',
        glossEn: 'Childish suffix “-chan” used on a senior teacher.',
        feedbackVi: 'Gọi cô giáo là “-chan” trong tiếng Nhật là quá thân mật mất rồi! Hãy gọi “ゆき先生” (Yuki-sensei) nhé.',
        feedbackEn: 'Calling a senior Sensei “-chan” is too familiar! Use “Yuki-sensei” respectfully.',
      },
      {
        tier: 'respectful',
        native: 'ゆき先生、どうぞお受け取りくださいませ。ありがとうございます。',
        romanization: 'Yuki-sensei, douzo o-uketori kudasaimase. Arigatou gozaimasu.',
        glossVi: 'Thưa cô Yuki, xin kính mời cô đón nhận ạ. Cháu xin chân thành cảm ơn cô!',
        glossEn: 'Graceful Keigo gift handover to a Sensei.',
        feedbackVi: 'Hoàn hảo! Cô Yuki cúi chào nhẹ nhàng và trầm trồ trước đôi cánh chuồn chuồn bột gạo!',
        feedbackEn: 'Exquisite! Sensei Yuki bows warmly, admiring the delicate rice-dough dragonfly wings!',
      },
    ],
  },

  /* ----------------------------- FRENCH (FR) ------------------------------ */
  {
    id: 'fr-peer-chloe',
    lang: 'fr',
    role: 'peer',
    guestName: 'Chloé',
    guestRoleVi: 'Bạn sinh viên Lyon · Cùng trang lứa',
    guestRoleEn: 'Lyon Exchange Student · Same-age Peer',
    portrait: { skinHex: '#F7D5BA', hairHex: '#B45309', shirtHex: '#7C3AED', hatKind: 'beret' },
    requestNative: 'Salut ! Tu peux sculpter un chat violet avec un béret ?',
    requestRom: 'Sa-lu ! Tu peux skul-té un sha vio-lè a-vek un bé-rè ?',
    requestVi: 'Chào cậu! Nặn giúp mình chú mèo màu tím cố đô đội mũ nồi Paris nhé?',
    requestEn: 'Hi! Can you sculpt a royal-purple cat wearing a Parisian beret?',
    targetP1: 'gac',
    targetP2: 'cham',
    targetBaseId: 'cat',
    targetAccId: 'beret',
    targetTier: 'friendly',
    culturalTipVi: 'Tiếng Pháp phân biệt “Tu” (thân mật cùng bạn bè) và “Vous” (trang trọng). Với Chloé, “Tiens, voilà ton chat !” dùng “Tu” cực kỳ duyên dáng!',
    culturalTipEn: 'French distinguishes “Tu” (peers) and “Vous” (formal). “Tiens, voilà ton petit chat !” hits the warm sweet spot for a friend.',
    viCraftWord: 'Mèo Mướp · Tím Cố Đô (Gấc + Chàm)',
    viCraftMeaningEn: 'Folk Cat · Royal Purple (Gac + Indigo)',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'Prends ça et pars.',
        romanization: 'Pran sa é par.',
        glossVi: 'Cầm lấy rồi đi đi.',
        glossEn: 'Harsh and unwelcoming.',
        feedbackVi: 'Úi, câu đó nghe lạnh lùng quá! Mình trao chú mèo tím thật thân thương cho Chloé nhé.',
        feedbackEn: 'Oof, that sounds cold! Pick the friendly French greeting with “Tiens Chloé”.',
      },
      {
        tier: 'friendly',
        native: 'Tiens Chloé, voilà ton petit chat ! Bonne journée !',
        romanization: 'Ti-an Klo-é, vwa-la ton pe-ti sha ! Bon zhur-né !',
        glossVi: 'Này Chloé, chú mèo nhỏ của cậu đây! Chúc một ngày thật vui nhé!',
        glossEn: 'Charming warm peer French using “tu/ton”.',
        feedbackVi: 'Magnifique! Chloé mê mẩn màu tím pha từ quả gấc và lá chàm!',
        feedbackEn: 'Magnifique! Chloé loves the royal purple blended from gac fruit and indigo leaf!',
      },
      {
        tier: 'respectful',
        native: 'Madame la Présidente, agréez mes hommages solennels.',
        romanization: 'Ma-dam la Pré-zi-dant, a-gré-é mé-zo-mazh...',
        glossVi: 'Kính thưa Bà Chủ tịch, xin nhận lòng kính cẩn trang nghiêm.',
        glossEn: 'Way too stiff for a peer.',
        feedbackVi: 'Chloé phì cười vì nghe trang nghiêm như diễn văn ngoại giao! Dùng “Tu/Ton” thân thiện nhé.',
        feedbackEn: 'Chloé giggles — that sounds like a diplomatic speech! Try the warm peer line.',
      },
    ],
  },
  {
    id: 'fr-elder-laurent',
    lang: 'fr',
    role: 'elder',
    guestName: 'Mme. Laurent',
    guestRoleVi: 'Tùy viên văn hóa Pháp · Bậc tiền bối',
    guestRoleEn: 'French Cultural Attaché · Respected Elder',
    portrait: { skinHex: '#F4D1B6', hairHex: '#CBD5E1', shirtHex: '#1E3A8A', glasses: true, hatKind: 'bun' },
    requestNative: 'Bonjour ! Pourriez-vous façonner un lotus doré, s’il vous plaît ?',
    requestRom: 'Bon-zhur ! Pu-ryé-vu fa-so-né un lo-tus do-ré, sil vu plè ?',
    requestVi: 'Xin chào cháu! Cháu có thể nặn giúp cô một đóa sen vàng cốm đội mũ nồi không?',
    requestEn: 'Good day! Could you kindly craft a creamy-gold lotus with a beret, please?',
    targetP1: 'hoe',
    targetP2: 'rice',
    targetBaseId: 'lotus',
    targetAccId: 'beret',
    targetTier: 'respectful',
    culturalTipVi: 'Với người lớn hoặc khách quý nói tiếng Pháp, luôn dùng đại từ lịch sự “Vous / Votre” cùng danh xưng “Madame”.',
    culturalTipEn: 'In French, always use polite “Vous / Votre” with “Madame” when addressing elders and honored guests.',
    viCraftWord: 'Hoa Sen · Vàng Cốm Non (Hòe + Gạo)',
    viCraftMeaningEn: 'Lotus · Sticky-Rice Cream (Hoa Hoe + Rice)',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'Tiens, ta fleur.',
        romanization: 'Ti-an, ta fler.',
        glossVi: 'Nè, hoa của bà đó.',
        glossEn: 'Abrupt and disrespectful “ta”.',
        feedbackVi: 'Không dùng “ta” trống không với phu nhân Laurent nhé! Hãy chọn câu có “Votre” và “Madame”.',
        feedbackEn: 'Avoid abrupt “ta” with Mme. Laurent! Choose the respectful “Vous / Madame” phrase.',
      },
      {
        tier: 'friendly',
        native: 'Salut copine, voici ton lotus cool !',
        romanization: 'Sa-lu ko-pin, vwa-si ton lo-tus kul !',
        glossVi: 'Chào bạn hiền, sen cực chất của cậu nè!',
        glossEn: 'Too casual (“salut copine”) for a cultural attaché.',
        feedbackVi: 'Gọi cô Laurent là “copine” (bạn thân) hơi suồng sã rồi! Hãy dùng “Voici votre lotus, Madame”.',
        feedbackEn: 'Calling Mme. Laurent “copine” is too casual! Use polite “Vous” instead.',
      },
      {
        tier: 'respectful',
        native: 'Voici votre lotus, Madame Laurent. Merci de votre visite !',
        romanization: 'Vwa-si vo-tr lo-tus, Ma-dam Lo-ran. Mer-si de vo-tr vi-zit !',
        glossVi: 'Cháu kính gửi cô Laurent đóa hoa sen ạ. Cảm ơn cô đã ghé thăm!',
        glossEn: 'Refined, respectful French using “Vous / Madame”.',
        feedbackVi: 'Tuyệt vời! Cô Laurent khen ngợi nét thanh lịch và sắc vàng hoa hòe dịu mắt!',
        feedbackEn: 'Bravo! Mme. Laurent adores your graceful French etiquette and soft golden lotus!',
      },
    ],
  },

  /* ---------------------------- CHINESE (CN) ------------------------------ */
  {
    id: 'cn-peer-xiaolin',
    lang: 'cn',
    role: 'peer',
    guestName: 'Xiao Lin · 小林',
    guestRoleVi: 'Bạn sinh viên Bắc Kinh · Cùng trang lứa',
    guestRoleEn: 'Beijing Exchange Buddy · Same-age Peer',
    portrait: { skinHex: '#F9DAC0', hairHex: '#1E293B', shirtHex: '#DC2626', hatKind: 'cap' },
    requestNative: '嗨！能帮我捏一条带灯笼的橘色锦鲤吗？',
    requestRom: 'Hāi! Néng bāng wǒ niē yī tiáo dài dēnglong de júsè jǐnlǐ ma?',
    requestVi: 'Chào cậu! Nặn giúp tớ một chú cá chép cam cầm đèn lồng đỏ nhé?',
    requestEn: 'Hi! Could you sculpt an orange lucky carp with a red festival lantern?',
    targetP1: 'gac',
    targetP2: 'hoe',
    targetBaseId: 'carp',
    targetAccId: 'lantern',
    targetTier: 'friendly',
    culturalTipVi: 'Với bạn bè nói tiếng Trung, “给你！” (Gěi nǐ! — Của cậu đây!) kèm lời chúc vui vẻ là cách trao quà tự nhiên nhất.',
    culturalTipEn: 'With a Chinese peer, “Gěi nǐ!” paired with a happy wish feels warm, lively, and natural.',
    viCraftWord: 'Cá Chép · Gấc + Hoa Hòe',
    viCraftMeaningEn: 'Lucky Carp · Sunset Persimmon',
    politenessOptions: [
      {
        tier: 'blunt',
        native: '拿走，别挡路。',
        romanization: 'Názǒu, bié dǎnglù.',
        glossVi: 'Cầm đi, đừng chắn đường.',
        glossEn: 'Rude and dismissive.',
        feedbackVi: 'Câu này hơi gắt rồi! Xiao Lin là bạn đồng trang lứa rất dễ thương, chọn lời ấm áp hơn nhé.',
        feedbackEn: 'Too harsh! Pick the warm cheerful wish for your friend Xiao Lin.',
      },
      {
        tier: 'friendly',
        native: '给你，小林！祝你天天开心！',
        romanization: 'Gěi nǐ, Xiǎolín! Zhù nǐ tiāntiān kāixīn!',
        glossVi: 'Của cậu đây, Tiểu Lâm! Chúc cậu mỗi ngày đều vui vẻ nhé!',
        glossEn: 'Warm friendly peer Chinese.',
        feedbackVi: 'Quá chuẩn! Xiao Lin giơ cao chú cá chép đèn lồng cười tít mắt!',
        feedbackEn: 'Perfect! Xiao Lin beams holding up the glowing orange carp and lantern!',
      },
      {
        tier: 'respectful',
        native: '老先生，晚辈诚惶诚恐奉上。',
        romanization: 'Lǎo xiānsheng, wǎnbèi chénghuángchéngkǒng fèngshàng.',
        glossVi: 'Thưa Lão tiên sinh, vãn bối run rẩy kính dâng.',
        glossEn: 'Calling a young student “elderly sir”.',
        feedbackVi: 'Ấy, gọi bạn cùng tuổi là “Lão tiên sinh” thì ngại quá! Chọn câu “给你，小林！” nhé.',
        feedbackEn: 'Oops, calling a buddy “elderly sir” is way too formal! Try “Gěi nǐ, Xiǎolín!”.',
      },
    ],
  },
  {
    id: 'cn-elder-chen',
    lang: 'cn',
    role: 'elder',
    guestName: 'Master Chen · 陈老师',
    guestRoleVi: 'Thầy giáo thư pháp · Bậc tiền bối',
    guestRoleEn: 'Calligraphy Teacher · Respected Elder',
    portrait: { skinHex: '#F3D1B4', hairHex: '#64748B', shirtHex: '#9F1239', glasses: true, hatKind: 'none' },
    requestNative: '你好，可以请您捏一条朱红色的春龙吗？',
    requestRom: 'Nǐ hǎo, kěyǐ qǐng nín niē yī tiáo zhūhóngsè de chūnlóng ma?',
    requestVi: 'Chào em, thầy có thể nhờ em nặn một chú rồng xuân đỏ sơn mài kèm đèn lồng không?',
    requestEn: 'Hello, could I kindly ask for a lacquer-crimson spring dragon with a lantern?',
    targetP1: 'gac',
    targetP2: 'nhonoi',
    targetBaseId: 'dragon',
    targetAccId: 'lantern',
    targetTier: 'respectful',
    culturalTipVi: 'Trong tiếng Trung, chữ “您” (nín — có bộ Tâm 心 bên dưới) thay cho “你” (nǐ) và danh xưng “老师” (lǎoshī) thể hiện lòng kính trọng thầy cô.',
    culturalTipEn: 'Using “您” (nín — literally “you” resting on a heart) with “老师” (lǎoshī) honors teachers and elders.',
    viCraftWord: 'Rồng Xuân · Đỏ Sơn Mài (Gấc + Nhọ Nồi)',
    viCraftMeaningEn: 'Spring Dragon · Lacquer Crimson',
    politenessOptions: [
      {
        tier: 'blunt',
        native: '喂，拿去吧。',
        romanization: 'Wèi, ná qù ba.',
        glossVi: 'Ê, cầm lấy đi.',
        glossEn: 'Disrespectful to a teacher.',
        feedbackVi: 'Không gọi “喂” với thầy Trần được nhé! Hãy dùng “陈老师” và đại từ “您” lịch sự.',
        feedbackEn: 'Too abrupt for Master Chen! Use “Chén lǎoshī” and polite “nín”.',
      },
      {
        tier: 'friendly',
        native: '老陈，龙做好啦！',
        romanization: 'Lǎo Chén, lóng zuò hǎo la!',
        glossVi: 'Trần ơi, rồng xong rồi nè!',
        glossEn: 'Over-familiar nickname for a teacher.',
        feedbackVi: 'Gọi thầy giáo là “老陈” chỉ dành cho bạn thân lâu năm thôi! Chọn câu kính trọng “陈老师” nhé.',
        feedbackEn: '“Lǎo Chén” is for old buddies, not a respected teacher! Pick the respectful “lǎoshī” phrase.',
      },
      {
        tier: 'respectful',
        native: '陈老师，请您收下这条春龙，祝您身体健康！',
        romanization: 'Chén lǎoshī, qǐng nín shōuxià zhè tiáo chūnlóng, zhù nín shēntǐ jiànkāng!',
        glossVi: 'Thưa thầy Trần, kính mời thầy nhận chú rồng xuân này, chúc thầy luôn dồi dào sức khỏe ạ!',
        glossEn: 'Warm, respectful handover with “nín” and health blessing.',
        feedbackVi: 'Xuất sắc! Thầy Trần tấm tắc khen sắc đỏ sơn mài thảo mộc và phép lịch sự chuẩn mực!',
        feedbackEn: 'Wonderful! Master Chen admires both your lacquer-crimson clay and warm respect!',
      },
    ],
  },

  /* ----------------------------- RUSSIAN (RU) ----------------------------- */
  {
    id: 'ru-peer-sasha',
    lang: 'ru',
    role: 'peer',
    guestName: 'Sasha · Саша',
    guestRoleVi: 'Bạn du học sinh Moscow · Cùng trang lứa',
    guestRoleEn: 'Moscow Exchange Friend · Same-age Peer',
    portrait: { skinHex: '#F9DCC4', hairHex: '#D97706', shirtHex: '#059669', hatKind: 'none' },
    requestNative: 'Привет! Слепишь мне зайчика в ушанке, пожалуйста?',
    requestRom: 'Privet! Slepish’ mne zaychika v ushanke, pozhaluysta?',
    requestVi: 'Chào cậu! Nặn giúp tớ bé thỏ xám men gốm đội mũ lông Ushanka nhé?',
    requestEn: 'Hi! Would you sculpt a ceramic-grey rabbit in a winter Ushanka hat, please?',
    targetP1: 'nhonoi',
    targetP2: 'rice',
    targetBaseId: 'rabbit',
    targetAccId: 'ushanka',
    targetTier: 'friendly',
    culturalTipVi: 'Trong tiếng Nga, khi đưa quà cho bạn thân cùng tuổi, câu “Держи!” (Derzhi! — Cầm lấy nè!) vừa sôi nổi vừa tràn đầy tình bạn.',
    culturalTipEn: 'In Russian, handing a gift to a friend with “Derzhi!” and a cheerful wish is warm and upbeat.',
    viCraftWord: 'Thỏ Ngọc · Xám Men Gốm (Nhọ Nồi + Gạo)',
    viCraftMeaningEn: 'Moon Rabbit · Ceramic Mist',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'На, забирай.',
        romanization: 'Na, zabiray.',
        glossVi: 'Nè, lấy đi cho xong.',
        glossEn: 'Blunt and impatient.',
        feedbackVi: 'Hơi cụt lủn mất rồi! Hãy gửi lời chúc may mắn vui vẻ cho Sasha nhé.',
        feedbackEn: 'A bit curt! Choose the joyful peer wish for Sasha.',
      },
      {
        tier: 'friendly',
        native: 'Держи, Саша! Пусть зайчик принесёт удачу!',
        romanization: 'Derzhi, Sasha! Pust’ zaychik prinesyot udachu!',
        glossVi: 'Của cậu đây, Sasha! Chúc bé thỏ mang lại thật nhiều may mắn nhé!',
        glossEn: 'Warm friendly Russian with good-luck wish.',
        feedbackVi: 'Отлично! Sasha ôm chú thỏ đội mũ Ushanka vui như mở hội!',
        feedbackEn: 'Otlichno! Sasha beams holding the cozy Ushanka moon rabbit!',
      },
      {
        tier: 'respectful',
        native: 'Ваше Превосходительство, соблаговолите принять.',
        romanization: 'Vashe Prevoskhoditel’stvo, soblagovolite prinyat’.',
        glossVi: 'Thưa Ngài Toàn quyền, xin đoái thương tiếp nhận.',
        glossEn: 'Archaic imperial title for a student friend.',
        feedbackVi: 'Nghe như cung điện Sa hoàng xưa vậy! Với bạn cùng lớp mình nói “Держи, Саша!” nhé.',
        feedbackEn: 'Haha, that sounds like a royal palace! Pick the cheerful peer phrase for Sasha.',
      },
    ],
  },
  {
    id: 'ru-elder-ivanova',
    lang: 'ru',
    role: 'elder',
    guestName: 'Prof. Ivanova · Проф. Иванова',
    guestRoleVi: 'Giáo sư Văn hóa dân gian · Bậc tiền bối',
    guestRoleEn: 'Folklore Professor · Respected Elder',
    portrait: { skinHex: '#F7D9C4', hairHex: '#94A3B8', shirtHex: '#1D4ED8', glasses: true, hatKind: 'bun' },
    requestNative: 'Здравствуйте! Слепите, пожалуйста, фиолетовую стрекозу.',
    requestRom: 'Zdravstvuyte! Slepite, pozhaluysta, fioletovuyu strekozu.',
    requestVi: 'Xin chào cháu! Cháu hãy nặn giúp cô chú chuồn chuồn tím đội mũ Ushanka nhé.',
    requestEn: 'Hello! Could you please sculpt a royal-purple dragonfly with an Ushanka hat?',
    targetP1: 'gac',
    targetP2: 'cham',
    targetBaseId: 'dragonfly',
    targetAccId: 'ushanka',
    targetTier: 'respectful',
    culturalTipVi: 'Tiếng Nga dùng đại từ trang trọng “Вы / Ваш” (Vy / Vash) và gọi danh xưng nghề nghiệp “профессор” khi giao tiếp với thầy cô và người lớn tuổi.',
    culturalTipEn: 'Russian honors elders and scholars with polite “Vy / Vash” and respectful titles like “professor”.',
    viCraftWord: 'Chuồn Chuồn · Tím Cố Đô (Gấc + Chàm)',
    viCraftMeaningEn: 'Dragonfly · Royal Hue Purple',
    politenessOptions: [
      {
        tier: 'blunt',
        native: 'Вот, бери.',
        romanization: 'Vot, beri.',
        glossVi: 'Đây, cầm đi.',
        glossEn: 'Informal abrupt command to an elder.',
        feedbackVi: 'Dùng “бери” trống không với Giáo sư là thiếu lịch sự! Hãy chọn câu có “профессор” và “ваш визит” nhé.',
        feedbackEn: 'Too curt for a senior professor! Pick the polite “Vy / Vash” option.',
      },
      {
        tier: 'friendly',
        native: 'Привет, Иванова! Лови стрекозу!',
        romanization: 'Privet, Ivanova! Lovi strekozu!',
        glossVi: 'Chào bà Ivanova! Bắt lấy chuồn chuồn nè!',
        glossEn: 'Way too casual for an elder scholar.',
        feedbackVi: 'Chào “Привет” và gọi trống họ là dành cho bạn thân thôi! Chọn câu kính trọng với Giáo sư nhé.',
        feedbackEn: 'Using “Privet” without a title is too informal for a professor! Try the respectful line.',
      },
      {
        tier: 'respectful',
        native: 'Пожалуйста, профессор Иванова! Большое спасибо за ваш визит!',
        romanization: 'Pozhaluysta, professor Ivanova! Bol’shoye spasibo za vash vizit!',
        glossVi: 'Kính gửi Giáo sư Ivanova ạ! Cháu xin chân thành cảm ơn cô đã ghé thăm!',
        glossEn: 'Polite, gracious Russian honoring an elder guest.',
        feedbackVi: 'Tuyệt vời! Giáo sư Ivanova mỉm cười rạng rỡ trước chú chuồn chuồn Tò He tinh xảo!',
        feedbackEn: 'Splendid! Prof. Ivanova smiles warmly at your courteous Russian and handcrafted dragonfly!',
      },
    ],
  },
] as const;

export function evaluateOrderHandover(
  order: GuestOrder,
  dna: FigurineDNA,
  selectedTier: PolitenessTier,
): HandoverEvaluation {
  const colorMatched =
    getRecipeKey(dna.p1, dna.p2) === getRecipeKey(order.targetP1, order.targetP2);
  const baseMatched = dna.baseId === order.targetBaseId;
  const accMatched = dna.accId === order.targetAccId;
  const registerMatched = selectedTier === order.targetTier;
  const craftScore = Number(colorMatched) + Number(baseMatched) + Number(accMatched);

  const chosen =
    order.politenessOptions.find((opt) => opt.tier === selectedTier) ??
    order.politenessOptions[1];

  const stars: 1 | 2 | 3 = registerMatched
    ? craftScore === 3
      ? 3
      : craftScore >= 1
        ? 2
        : 1
    : 1;

  return {
    registerMatched,
    colorMatched,
    baseMatched,
    accMatched,
    craftScore,
    stars,
    hintVi: chosen.feedbackVi,
    hintEn: chosen.feedbackEn,
  };
}
