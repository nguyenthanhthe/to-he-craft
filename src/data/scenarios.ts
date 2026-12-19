/**
 * TÒ HE (CultureBridge / Festival) — Master Spec §4.2
 * 3 Complete Playable Campaigns (4 turns each) + Landmark Adapter for `/play/[campaignId]`.
 */

import type {
  CampusLandmark,
  CardColor,
  Difficulty,
  NPCEmotion,
  PhraseBlock,
  TacticalCard,
} from '@/types';
import type { ScenarioCampaign, ScenarioTurn } from '@/types/game';
import { getLandmark, LANDMARKS } from '@/data/ulisCampusData';
import { japanQuest } from '@/data/quests/japan';
import { homiesQuest } from '@/data/quests/homies';
import { gateQuest } from '@/data/quests/gate';
import { russiaQuest } from '@/data/quests/russia';
import { koreaQuest } from '@/data/quests/korea';

export const CUSTOM_QUEST_STORAGE_PREFIX = 'tohe-custom-quest-';

/**
 * Helper to enrich existing QuestTurns with `parryExamples` for Tab 3 (AI Parry).
 */
function enrichTurnsWithParryExamples(
  turns: CampusLandmark['turns'],
  examplesByTurn: Record<number, string[]> = {},
): ScenarioTurn[] {
  return turns.map((turn) => ({
    ...turn,
    parryExamples:
      examplesByTurn[turn.turnNumber] ??
      (turn.parryExamples && turn.parryExamples.length > 0
        ? turn.parryExamples
        : [
            turn.cards[2]?.responseText ?? '',
            turn.cards[1]?.responseText ?? '',
          ].filter(Boolean)),
    timeLimitSeconds: turn.timeLimitSeconds ?? 20,
  }));
}

/* ========================================================================== */
/* Campaign 1: Japanese Pragmatics (Honne & Tatemae) — GS. Kenji Sato         */
/* ========================================================================== */

export const JP_HONNE_TATEMAE_CAMPAIGN: ScenarioCampaign = {
  ...japanQuest,
  id: 'jp-honne-tatemae',
  landmarkId: 'ho-dinh',
  name: 'Hồ Đình & Hội Trường Vũ Đình Liên',
  title: 'Giải Mã Ẩn Ý Nhật Bản (Honne & Tatemae)',
  questTitle: 'Hồ Đình: Giải Mã Ẩn Ý Nhật Bản (Honne & Tatemae)',
  subtitle: 'Japanese High-Context Pragmatics · ĐH Waseda × Festival',
  description:
    'Đón Giáo sư Kenji Sato (Đoàn trao đổi ĐH Waseda) tại Hồ Đình Festival. Đọc vị lời từ chối gián tiếp "chotto…", nghệ thuật khiêm nhường khi nhận lời khen, nghi thức hóa đơn Gochisousama và tín hiệu kết thúc "sorosoro".',
  difficulty: 'Ác mộng Văn hóa',
  language: 'Tiếng Nhật & Tiếng Anh Giao Tiếp',
  languageBadge: '日本語 · EN',
  targetCulture: 'Nhật Bản (High-Context Honne & Tatemae)',
  npcName: 'Giáo sư Kenji Sato',
  npcRole: 'Đoàn trao đổi ĐH Waseda đến thăm Festival',
  npcAvatarEmoji: '🗾',
  accentColor: '#f43f5e',
  turns: enrichTurnsWithParryExamples(japanQuest.turns, {
    1: [
      'Ah, I understand Sensei! Please rest well — maybe kondo when your schedule is lighter!',
      'Kashikomarimashita! Ashita wa hayai node, mata kondo zehi onegaishimasu!',
      'Dạ em hiểu ạ, thầy cứ nghỉ ngơi cho lịch trình sáng mai nhé, dịp khác tụi em mời thầy sau ạ!',
    ],
    2: [
      'Iie iie, mada mada desu! Sensei no okage desu, doumo arigatou gozaimasu!',
      'Thank you Sensei, I still have so much to learn from our Festival teachers and your lecture!',
      'Dạ không dám ạ, mada mada desu! Nhờ bài giảng của thầy và các thầy cô Khoa Nhật Festival chỉ dạy ạ!',
    ],
    3: [
      'Sumimasen Sensei, gochisousama deshita! Mata kondo wa watashi ga ogorasete kudasai!',
      'Thank you so much for the wonderful meal, Sensei! Gochisousama deshita — next time please let us treat you to Vietnamese coffee!',
      'Dạ gochisousama deshita! Cảm ơn thầy rất nhiều ạ, lần tới nhất định để chúng em mời thầy cà phê Hà Nội nhé!',
    ],
    4: [
      'Sou desu ne, otsukaresama deshita Sensei! Kiotsukete kaette kudasai, mata raishuu!',
      'Thank you so much for your time tonight, Sensei! Otsukaresama deshita — please have a safe trip back to the hotel!',
      'Dạ vâng, otsukaresama deshita thầy! Hôm nay thầy vất vả rồi ạ, chúc thầy về khách sạn nghỉ ngơi ngon giấc nhé!',
    ],
  }),
};

/* ========================================================================== */
/* Campaign 2: Global Academic English at Festival Homies — Alex Mercer           */
/* ========================================================================== */

export const EN_ACADEMIC_HOMIES_CAMPAIGN: ScenarioCampaign = {
  ...homiesQuest,
  id: 'en-academic-homies',
  landmarkId: 'homies-a2',
  name: 'Không Gian Tự Học Homies A2',
  title: 'Giải Cứu Deadline Nhóm Đa Quốc Gia tại Homies',
  questTitle: 'Homies Hub: Giải Cứu Deadline Nhóm Đa Quốc Gia',
  subtitle: 'Global Academic English & Constructive Feedback · Homies Festival',
  description:
    'Làm chung nhóm đồ án liên văn hóa cùng Alex Mercer tại không gian Homies A2 Festival. Thực hành phản biện học thuật "Yes, and…", đàm phán lại deadline minh bạch, góp ý bản nháp theo mô hình S–B–S và giữ vững uy tín nhóm.',
  difficulty: 'Khó nhằn',
  language: 'Tiếng Anh Học Thuật (Academic English)',
  languageBadge: 'EN · Academic',
  targetCulture: 'Quốc tế / Anh – Mỹ (Constructive Low-Context)',
  npcName: 'Alex Mercer',
  npcRole: 'Sinh viên trao đổi quốc tế làm chung nhóm đồ án tại không gian Homies Festival',
  npcAvatarEmoji: '💻',
  accentColor: '#0ea5e9',
  turns: enrichTurnsWithParryExamples(homiesQuest.turns, {
    1: [
      'I see your point that interviews give deeper insights, but surveys give us breadth. What if we combine a short survey with 5 interviews?',
      'Could we do both? A quick 5-question survey for quantitative data plus interviews for rich stories would be awesome.',
      'I appreciate the idea! Interviews are super rich, so how about we keep a mini survey and run 5 focus interviews together?',
    ],
    2: [
      'I can commit to sending the core analysis by Thursday 9am, and finish the charts by noon — or would you like to swap the chart section?',
      'Thursday 9am is tight with my midterms, but I can definitely deliver the data draft at 9am and polish the visuals by 12pm!',
      'Let me lock in the written analysis for Thursday 9am! Could we co-work on the charts right after so we stay ahead of Friday?',
    ],
    3: [
      'The framing in section 1 is super strong! Section 2 could land even harder with two more academic sources — want me to help pull them tonight?',
      'I really like your intro hook! If we add two empirical citations to back up section 2, it will be bulletproof. I can grab those for us!',
      'Great structure overall! Could we strengthen section 2 with a couple of Festival survey citations? Happy to draft that part with you.',
    ],
    4: [
      'You are totally right, I dropped the ball on the timing. Give me 30 minutes — I will send the completed slides plus speaker notes so we can divide and conquer.',
      'My apologies for the delay, no excuses. The draft is 80% ready — I will upload the slides and Q&A notes in 25 minutes so we are fully prepped.',
      'I own that mistake! Give me 30 minutes to finalize the deck and speaker script, and I will cover the methodology Q&A for us.',
    ],
  }),
};

/* ========================================================================== */
/* Campaign 3: Chinese/Korean Cultural Etiquette & Slang — Lâm Tiểu Vũ        */
/* ========================================================================== */

export const CN_KR_ETIQUETTE_CAMPAIGN: ScenarioCampaign = {
  id: 'cn-kr-etiquette',
  landmarkId: 'ulis-gate',
  name: 'Phố Ẩm Thực & CLB Ngôn Ngữ Festival',
  title: 'Bàn Tiệc Ngoại Giao Trung – Hàn & Slang Gen Z',
  questTitle: 'CLB Ngôn Ngữ: Lễ Nghi Bàn Tiệc & Slang Trung – Hàn',
  subtitle: 'East Asian Dining Etiquette, Mianzi & Slang · CLB Ngôn Ngữ',
  description:
    'Đi ăn tối liên hoan cùng Lâm Tiểu Vũ (Lin Xiaoyu) và hội du học sinh trao đổi tại Hà Nội. Chinh phục quy tắc chỗ ngồi "Thượng tọa", đáp lễ lời khen "Nǎlǐ nǎlǐ + YYDS", nghi thức kính ly Trung – Hàn và màn giành trả hóa đơn "Qiǎng Mǎidān".',
  difficulty: 'Dễ thở',
  language: 'Tiếng Trung · Tiếng Hàn · Tiếng Anh Giao Tiếp',
  languageBadge: '中文 · 한국어 · EN',
  targetCulture: 'Trung Quốc & Hàn Quốc (Mianzi, Nunchi & Gen Z Slang)',
  npcName: 'Lâm Tiểu Vũ (Lin Xiaoyu)',
  npcRole: 'Du học sinh trao đổi tại Hà Nội, đi ăn tối cùng CLB Ngôn ngữ',
  npcAvatarEmoji: '🏮',
  accentColor: '#f59e0b',
  labelAnchor: gateQuest.labelAnchor,
  cameraOffset: gateQuest.cameraOffset,
  parts: gateQuest.parts,
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Lâm Tiểu Vũ (Lin Xiaoyu)',
      speakerEmoji: '🇨🇳',
      locationBadge: 'Quán Lẩu Tứ Xuyên gần cổng Festival · 19:00',
      situationContext:
        'Buổi ăn tối chào mừng du học sinh trao đổi của CLB Ngôn ngữ Festival. Vừa bước vào phòng riêng, Lâm Tiểu Vũ chỉ vào chiếc ghế chính diện cửa ra vào (vị trí Thượng tọa - 上座) và nhiệt tình đẩy bạn ngồi vào đó.',
      npcLine:
        '哎呀，今天你是我们ULIS社团的东道主，这个正对门的主座（上座）必须你来坐！别客气啦！ (Aiyo, hôm nay cậu là chủ nhà CLB Festival, ghế chính diện cửa này cậu phải ngồi đi!)',
      npcTranslation:
        'Ây da, hôm nay cậu là chủ nhà CLB Festival của tụi mình, chiếc ghế chính diện cửa (Thượng tọa) này nhất định cậu phải ngồi! Đừng khách sáo mà!',
      culturalTrapRubric:
        'Hiểu quy tắc "Thượng tọa" (上座 / 상석) trong văn hóa bàn tiệc Trung – Hàn: vị trí đối diện cửa ra vào dành cho khách quý hoặc tiền bối/trưởng đoàn. Khéo léo nhường Tiểu Vũ (khách quý trao đổi) và tiền bối ngồi Thượng tọa để giữ "Mianzi" (thể diện), còn mình ngồi gần cửa để tiện gọi món và chăm sóc bàn ăn.',
      trapName: 'Quy tắc Thượng tọa (上座): Nhường ghế khách quý vs. Ngồi phịch xuống',
      expectedKeywords: ['khách quý', 'thượng tọa', 'mời', 'qǐng', 'shangzuo', 'guest of honor', 'please sit'],
      parryExamples: [
        'Nǎlǐ nǎlǐ! Xiaoyu, you are our honored guest from afar — please take the main seat (Shàngzuò), I will sit near the door to order dishes for everyone!',
        'Khách quý từ xa tới phải ngồi Thượng tọa chứ! Xin phép mời Tiểu Vũ và anh Min-jun ngồi ghế chính, mình ngồi cạnh cửa để tiện gọi món phục vụ cả nhà nhé!',
        'Qǐng zuò, qǐng zuò! Ở Việt Nam cũng như Trung Quốc, khách quý là trên hết — bạn ngồi ghế chính đi để mình tiện chăm sóc bàn tiệc nhé!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'cnkr-t1-c1',
          colorTheme: 'red',
          responseText:
            'Okay, thanks! Since I booked the restaurant, I’ll sit in the boss seat right here.',
          vietnameseSubtext:
            'Ok cảm ơn nha! Vì mình đặt bàn nên mình ngồi luôn ghế chủ tọa chính giữa này vậy.',
          clarityDelta: 10,
          vibeDelta: -26,
          npcEmotion: 'awkward',
          npcReply:
            '啊……好吧。(Tiểu Vũ và đàn anh người Hàn liếc nhìn nhau hơi sượng — bạn vừa chiếm vị trí của khách quý/tiền bối ngay giây đầu.)',
          culturalNoteTitle: 'Ngồi nhầm "Thượng tọa" = Tự đặt mình lên trên khách quý',
          culturalNoteBody:
            'Trong văn hóa bàn tiệc Trung Quốc (座次礼仪) và Hàn Quốc (상석), ghế đối diện cửa ra vào là vị trí tôn quý nhất. Khi khách mời bạn ngồi đó chỉ là lời khách sáo đầu môi (Kèqi). Chủ nhà tinh tế sẽ luôn nhường khách quý ngồi trong và chọn ghế gần cửa để tiện tiếp đón.',
        },
        {
          id: 'cnkr-t1-c2',
          colorTheme: 'blue',
          responseText:
            'No no, you are our guest tonight! Please take this seat, Xiaoyu.',
          vietnameseSubtext:
            'Không đâu, tối nay cậu là khách mà! Tiểu Vũ ngồi ghế này đi.',
          clarityDelta: 15,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply:
            '哇，你太客气了！那我们一起挨着坐吧！(Oa, cậu khách sáo quá! Vậy tụi mình ngồi cạnh nhau nhé!)',
          culturalNoteTitle: 'Nhường ghế đúng chuẩn — thêm lý do "chăm sóc bàn tiệc" sẽ hoàn hảo',
          culturalNoteBody:
            'Bạn đã nhận ra quy tắc nhường ghế cho khách quý. Để đối phương không ngại khi ngồi ghế chính, người Á Đông thường kèm lý do thực tế: "Mình ngồi gần cửa để tiện gọi thêm đồ nhúng lẩu và trà cho mọi người".',
        },
        {
          id: 'cnkr-t1-c3',
          colorTheme: 'amber',
          responseText:
            '远道而来是贵客 (Khách quý từ xa tới)! Please take the seat of honor, Xiaoyu — I’ll sit by the aisle so I can easily order hotpot & tea for the team!',
          vietnameseSubtext:
            'Khách từ phương xa tới là khách quý! Mời Tiểu Vũ ngồi ghế danh dự — mình ngồi phía ngoài để tiện gọi đồ nhúng lẩu và châm trà cho cả nhóm nhé!',
          clarityDelta: 22,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply:
            '天哪，你也太懂礼数了吧！不愧是ULIS外交官！(Trời ơi, cậu hiểu lễ nghi quá đi mất! Đúng chuẩn nhà ngoại giao Festival!)',
          culturalNoteTitle: 'Đỉnh cao lễ nghi bàn tiệc: Trao "Mianzi" + Lý do chu đáo',
          culturalNoteBody:
            '(1) Tôn vinh vị thế khách quý ("远道而来是贵客"), (2) giải thích lý do ngồi ghế phụ rất hợp lý (tiện gọi món/châm trà) giúp khách ngồi ghế chính mà tâm lý hoàn toàn thoải mái. Đây là kỹ thuật giữ thể diện song phương cực kỳ cao tay.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnkr-t1-o1', text: '远道而来是贵客 — you are our honored guest!', clarityDelta: 16, vibeDelta: 14 },
          { id: 'cnkr-t1-o2', text: 'No no, please don’t be polite!', clarityDelta: 12, vibeDelta: 6 },
          { id: 'cnkr-t1-o3', text: 'Okay cool, I’ll take the center seat!', clarityDelta: 8, vibeDelta: -26 },
        ],
        core: [
          { id: 'cnkr-t1-k1', text: 'Please take the main seat of honor, Xiaoyu.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'cnkr-t1-k2', text: 'You should sit in the middle tonight.', clarityDelta: 12, vibeDelta: 8 },
          { id: 'cnkr-t1-k3', text: 'I booked the table so I sit here.', clarityDelta: 6, vibeDelta: -20 },
        ],
        closer: [
          {
            id: 'cnkr-t1-l1',
            text: 'I’ll sit near the door to order dishes & pour tea for everyone!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Đưa lý do chu đáo để khách yên tâm ngồi Thượng tọa — 10 điểm tinh tế!',
          },
          {
            id: 'cnkr-t1-l2',
            text: ' Qǐng zuò, qǐng zuò!',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Lời mời tiếng Trung ấm áp, tự nhiên.',
          },
          {
            id: 'cnkr-t1-l3',
            text: 'Sitting anywhere is the same anyway.',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: 'Xem nhẹ quy tắc chỗ ngồi truyền thống — làm giảm không khí trang trọng.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Lâm Tiểu Vũ (Lin Xiaoyu)',
      speakerEmoji: '🧋',
      locationBadge: 'Bàn lẩu CLB Ngôn ngữ · Gọi món & Slang',
      situationContext:
        'Thấy bạn vừa giải thích thực đơn song ngữ vừa pha nước chấm chuẩn vị, Lâm Tiểu Vũ giơ ngón cái lên khen ngợi bằng loạt slang Gen Z Trung Quốc đang cực thịnh hành.',
      npcLine:
        '哇塞，你的中文和跨文化反应简直 YYDS（永远的神），太 666 了吧！你肯定是 Festival 的顶级学霸对不对？',
      npcTranslation:
        'Oa, tiếng Trung và phản xạ giao thoa văn hóa của cậu đúng chuẩn YYDS (Đỉnh của chóp), quá 666 (siêu phàm) luôn! Chắc chắn cậu là học bá đỉnh nhất Festival đúng không?',
      culturalTrapRubric:
        'Hiểu đúng slang Gen Z Trung Quốc: "YYDS" (永远的神 - Đỉnh của chóp / GOAT) và "666" (溜溜溜 - cực kỳ điêu luyện), đồng thời đáp lại lời khen bằng sự khiêm tốn duyên dáng ("Nǎlǐ nǎlǐ / Guòjiǎng le") và khen lại sự thân thiện của đối phương. Tránh hiểu nhầm "YYDS/666" hoặc tự kiêu nhận vơ.',
      trapName: 'Giải mã slang "YYDS / 666" & Đáp lời khen "Nǎlǐ nǎlǐ"',
      expectedKeywords: ['nǎlǐ', 'nali', 'guòjiǎng', 'yyds', '666', 'xièxie', 'quá khen', 'học hỏi'],
      parryExamples: [
        'Nǎlǐ nǎlǐ, guòjiǎng le! Cảm ơn Tiểu Vũ nhé, các bạn trong CLB và chính cậu mới là YYDS thực thụ — mình còn phải học hỏi cậu nhiều lắm!',
        'Haha xièxie Xiaoyu! Nǎlǐ nǎlǐ — I still have a lot to learn! Having a fun language partner like you is the real 666!',
        'Đâu có đâu (Nǎlǐ nǎlǐ), Tiểu Vũ quá khen rồi! Nhờ hay giao lưu ở CLB Ngôn ngữ Festival đó, tiếng Việt của cậu cũng đỉnh (YYDS) không kém đâu nha!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'cnkr-t2-c1',
          colorTheme: 'red',
          responseText:
            'What is YYDS and 666? Did I dial the wrong phone number or order dish #666?',
          vietnameseSubtext:
            'YYDS với 666 là mã số gì thế? Mình bấm nhầm số điện thoại hay gọi món số 666 hả?',
          clarityDelta: 8,
          vibeDelta: -22,
          npcEmotion: 'awkward',
          npcReply:
            '哈哈不是啦……YYDS是“永远的神”，我是夸你厉害呢！(Haha không phải mà… YYDS là "Mãi đỉnh", mình đang khen cậu giỏi đó!)',
          culturalNoteTitle: 'Đứng hình trước slang mạng Gen Z = Mất nhịp kết nối',
          culturalNoteBody:
            'Với sinh viên quốc tế Gen Z, "YYDS" (永远的神 = Eternal God / GOAT) và "666" (đồng âm với 溜 = mượt mà, siêu đỉnh) là ngôn ngữ cửa miệng hàng ngày. Nắm bắt được slang giúp bạn xóa nhòa khoảng cách sách vở ngay lập tức.',
        },
        {
          id: 'cnkr-t2-c2',
          colorTheme: 'blue',
          responseText:
            'Haha 哪里哪里 (Nǎlǐ nǎlǐ)! Thank you Xiaoyu, I still have so much to learn!',
          vietnameseSubtext:
            'Haha đâu có đâu (Nǎlǐ nǎlǐ)! Cảm ơn Tiểu Vũ, mình vẫn còn phải học hỏi nhiều lắm!',
          clarityDelta: 16,
          vibeDelta: 14,
          npcEmotion: 'happy',
          npcReply:
            '太谦虚啦！来，多吃点毛肚！(Khiêm tốn quá đi! Nào, ăn thêm sách bò nhúng lẩu nhé!)',
          culturalNoteTitle: 'Chuẩn mực khiêm tốn "Nǎlǐ nǎlǐ" — thêm nhịp trả lời khen sẽ bùng nổ',
          culturalNoteBody:
            'Bạn đã dùng đúng "哪里哪里" (Nǎlǐ nǎlǐ - Đâu có đâu) để nhận lời khen lịch sự. Nếu tung hứng lại chính từ "YYDS" để khen khả năng nhập gia tùy tục của Tiểu Vũ, cuộc trò chuyện sẽ lên đỉnh cao tương tác!',
        },
        {
          id: 'cnkr-t2-c3',
          colorTheme: 'amber',
          responseText:
            '哪里哪里，过奖啦 (Nǎlǐ nǎlǐ, quá khen rồi)! Your Vietnamese slang is the real YYDS here — I’m just happy to learn from everyone in our Festival club!',
          vietnameseSubtext:
            'Đâu có đâu, cậu quá khen rồi! Tiếng Việt của cậu mới thực sự là YYDS ở đây — mình chỉ vui vì được học hỏi từ mọi người trong CLB Festival thôi!',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            '哈哈哈哈！双向奔赴的 YYDS！跟你们 Festival 同学吃饭太开心了！(Hahaha! YYDS hai chiều luôn! Đi ăn với sinh viên Festival các cậu vui hết nấc!)',
          culturalNoteTitle: 'Combo "Khiêm nhường truyền thống + Bắt sóng Slang Gen Z"',
          culturalNoteBody:
            'Kết hợp nhuần nhuyễn nghi thức khiêm nhường cổ điển ("哪里哪里，过奖啦") với việc tung hứng lại từ lóng "YYDS" để khen ngược đối phương ("nhường hào quang"). Bạn vừa lễ phép chuẩn mực vừa cực kỳ trẻ trung, sành điệu!',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnkr-t2-o1', text: '哪里哪里，过奖啦 (Nǎlǐ nǎlǐ, quá khen rồi)!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'cnkr-t2-o2', text: 'Haha, xièxie Xiaoyu!', clarityDelta: 12, vibeDelta: 8 },
          { id: 'cnkr-t2-o3', text: 'Yeah I know, I am the top student here.', clarityDelta: 8, vibeDelta: -28 },
        ],
        core: [
          { id: 'cnkr-t2-k1', text: 'Your Vietnamese is the real YYDS tonight —', clarityDelta: 16, vibeDelta: 12 },
          { id: 'cnkr-t2-k2', text: 'I still have a lot to learn from everyone —', clarityDelta: 14, vibeDelta: 10 },
          { id: 'cnkr-t2-k3', text: 'what does 666 even mean in Chinese?', clarityDelta: 6, vibeDelta: -16 },
        ],
        closer: [
          {
            id: 'cnkr-t2-l1',
            text: 'let’s keep practicing together in our Festival club! 666!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Bắt nhịp slang "666" + gắn kết tập thể CLB — Quá đỉnh!',
          },
          {
            id: 'cnkr-t2-l2',
            text: 'happy to have you in Hanoi!',
            clarityDelta: 4,
            vibeDelta: 8,
            feedbackHint: 'Thân thiện, lịch sự và an toàn.',
          },
          {
            id: 'cnkr-t2-l3',
            text: 'it was super easy for me anyway.',
            clarityDelta: -4,
            vibeDelta: -22,
            feedbackHint: 'Khoe khoang lộ liễu — đánh mất điểm tinh tế Á Đông.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Lâm Tiểu Vũ & Kim Min-jun',
      speakerEmoji: '🥂',
      locationBadge: 'Bàn tiệc giao lưu Trung – Hàn – Việt · 20:00',
      situationContext:
        'Bàn bên cạnh có đàn anh Kim Min-jun (du học sinh Hàn Quốc khoa Hàn) sang cụng ly giao lưu cùng Lâm Tiểu Vũ. Cả hai nâng ly trà Ô Long / nước mơ nhìn bạn chờ màn chúc mừng kết nối 3 nước.',
      npcLine:
        '来！为了我们中韩越同学在河内的奇妙缘分干杯！민준 오빠도 같이 건배해요! (Nào! Cạn ly vì duyên phận kỳ diệu Trung – Hàn – Việt tại Hà Nội! Anh Min-jun cùng cụng ly nhé!)',
      npcTranslation:
        'Nào! Cạn ly vì mối duyên kỳ diệu Trung – Hàn – Việt tại Hà Nội! Anh Min-jun cũng cùng cụng ly nhé!',
      culturalTrapRubric:
        'Nghi thức cụng ly Đông Á (Trung – Hàn – Việt): Khi cụng ly với tiền bối / khách quý, cầm ly bằng hai tay (hoặc một tay đỡ đáy ly) và để miệng ly của mình THẤP HƠN miệng ly của tiền bối/khách quý một chút để tỏ lòng kính trọng, đồng thời hô lời chúc gắn kết ("Gānbēi / Geonbae / Một hai ba dô!") ấm áp.',
      trapName: 'Nghi thức cụng ly Trung – Hàn: Để miệng ly thấp hơn & Hai tay kính lễ',
      expectedKeywords: ['thấp hơn', 'hai tay', 'gānbēi', 'ganbei', 'geonbae', '건배', '干杯', 'cheers', 'kính'],
      parryExamples: [
        '[Cầm ly bằng hai tay, hạ miệng ly thấp hơn một chút] Gānbēi! Geonbae (건배)! Chúc tình hữu nghị Việt – Trung – Hàn tại Festival mãi đỉnh (Daebak)!',
        'Xin phép cụng ly thấp hơn tiền bối và khách quý một chút nhé! Gānbēi, Geonbae, 1-2-3 Dô vì đại gia đình Festival của chúng ta!',
        'Holding my glass with two hands and slightly lower out of respect — Gānbēi Xiaoyu, Geonbae Min-jun sunbae-nim! Welcome to Festival Hanoi!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'cnkr-t3-c1',
          colorTheme: 'red',
          responseText:
            '[Cầm ly một tay giơ cao vọt lên trên đầu mọi người] Cheers bro! Bottoms up everyone!',
          vietnameseSubtext:
            '[Cầm ly một tay giơ cao hơn ly của khách và tiền bối] Cạn ly bro! Uống hết 100% không được chừa nhé!',
          clarityDelta: 10,
          vibeDelta: -28,
          npcEmotion: 'shocked',
          npcReply:
            '어… (Min-jun hơi khựng lại nhìn chiếc ly của bạn cao hơn hẳn ly anh ấy, còn Tiểu Vũ vội vàng nâng cao ly lên để chữa ngượng.)',
          culturalNoteTitle: 'Giơ ly cao hơn tiền bối/khách quý = Bất kính trên bàn tiệc Á Đông',
          culturalNoteBody:
            'Cả Trung Quốc ("敬酒杯口略低" - miệng ly người kính thấp hơn) và Hàn Quốc (cầm 2 tay, xoay nhẹ hoặc hạ thấp ly trước 선배 - tiền bối) đều rất coi trọng độ cao của chiếc ly khi chạm nhau. Giơ ly cao vọt lên bằng 1 tay là lỗi lễ nghi cơ bản nhất.',
        },
        {
          id: 'cnkr-t3-c2',
          colorTheme: 'blue',
          responseText:
            '[Cầm ly hai tay lịch sự] 干杯 (Gānbēi)! 건배 (Geonbae)! Chúc mừng buổi gặp gỡ của chúng ta!',
          vietnameseSubtext:
            '[Cầm ly hai tay lịch sự] Cạn ly (Gānbēi / Geonbae)! Chúc mừng buổi gặp gỡ của chúng ta!',
          clarityDelta: 16,
          vibeDelta: 14,
          npcEmotion: 'happy',
          npcReply:
            '건배! 干杯！太棒了！(Geonbae! Gānbēi! Tuyệt vời quá!)',
          culturalNoteTitle: 'Đúng ngôn ngữ & thái độ — nhớ thêm cử chỉ "hạ nhẹ miệng ly"',
          culturalNoteBody:
            'Bạn đã kết hợp cả tiếng Trung ("干杯") và tiếng Hàn ("건배") cùng hai tay lịch sự — rất tốt! Chi tiết ăn điểm tuyệt đối trong mắt người Trung và người Hàn là chủ động chạm vành ly của mình thấp hơn vành ly khách quý 1–2 cm.',
        },
        {
          id: 'cnkr-t3-c3',
          colorTheme: 'amber',
          responseText:
            '[Đỡ ly bằng hai tay, hạ vành ly thấp hơn một chút] 干杯 (Gānbēi), Tiểu Vũ! 건배입니다 (Geonbae-imnida), anh Min-jun! Chúc tình bạn Việt – Trung – Hàn tại Festival thật Daebak!',
          vietnameseSubtext:
            '[Đỡ ly hai tay, hạ vành ly thấp hơn khách & tiền bối] Gānbēi Tiểu Vũ! Geonbae anh Min-jun! Chúc tình bạn Việt – Trung – Hàn tại Festival thật bùng nổ!',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            '대박! 오, 잔을 낮추는 매너까지 완벽하네요! 好家伙，连碰杯压低杯口都懂！(Tuyệt đỉnh! Đến cả cử chỉ hạ thấp miệng ly khi cụng cũng chuẩn hoàn hảo luôn!)',
          culturalNoteTitle: 'Tuyệt kỹ "Hạ thấp vành ly + Đa ngôn ngữ" chinh phục cả bàn tiệc',
          culturalNoteBody:
            'Cử chỉ hạ thấp vành ly 1cm kèm hai tay nâng đỡ là "mật mã ngoại giao" không lời mạnh nhất tại Đông Á: nó thể hiện sự tôn trọng sâu sắc (Nunchi Hàn Quốc & Lễ nghi kính rượu Trung Hoa) mà không cần nói một lời khách sáo nào.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnkr-t3-o1', text: '[Đỡ ly hai tay, hạ vành ly thấp hơn một chút]', clarityDelta: 16, vibeDelta: 16 },
          { id: 'cnkr-t3-o2', text: '[Đứng dậy mỉm cười nâng ly]', clarityDelta: 12, vibeDelta: 8 },
          { id: 'cnkr-t3-o3', text: '[Cầm 1 tay giơ ly cao hơn mọi người]', clarityDelta: 6, vibeDelta: -28 },
        ],
        core: [
          { id: 'cnkr-t3-k1', text: '干杯 (Gānbēi) Xiaoyu! 건배입니다 (Geonbae) anh Min-jun!', clarityDelta: 16, vibeDelta: 12 },
          { id: 'cnkr-t3-k2', text: 'Cheers to our international friendship!', clarityDelta: 14, vibeDelta: 8 },
          { id: 'cnkr-t3-k3', text: 'Drink 100% or you don’t respect me!', clarityDelta: 4, vibeDelta: -24 },
        ],
        closer: [
          {
            id: 'cnkr-t3-l1',
            text: 'Chúc tình bạn Việt – Trung – Hàn tại Festival mãi Daebak & YYDS!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Kết nối 3 nền văn hóa bằng năng lượng tích cực — Xuất sắc!',
          },
          {
            id: 'cnkr-t3-l2',
            text: 'Ai uống được bao nhiêu cứ tùy ý (随意 - suíyì) cho vui nhé!',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Chu đáo giải tỏa áp lực ép uống — rất tinh tế!',
          },
          {
            id: 'cnkr-t3-l3',
            text: 'Hết ly này gọi thêm 10 chai nữa!',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: 'Ép uống quá đà làm khách ngại ngùng.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'Lâm Tiểu Vũ (Lin Xiaoyu)',
      speakerEmoji: '💳',
      locationBadge: 'Quầy thu ngân · Cuối bữa ăn · 21:10',
      situationContext:
        'Bữa ăn sắp kết thúc, Lâm Tiểu Vũ giả vờ đi rửa tay rồi lén chạy ra quầy thu ngân rút điện thoại quét QR định thanh toán hết cho cả bàn ("Qiǎng Mǎidān" - 抢买单). Bạn phát hiện kịp thời!',
      npcLine:
        '别拦我！今天你们ULIS同学陪我逛了一整天，这顿饭必须我来买单！谁跟我抢我跟谁急哦！',
      npcTranslation:
        'Đừng cản mình! Hôm nay các bạn Festival đã dẫn mình đi tham quan cả ngày rồi, bữa này nhất định phải để mình trả! Ai giành với mình là mình giận đấy nhé!',
      culturalTrapRubric:
        'Xử lý "Qiǎng Mǎidān" (抢买单 - giành trả tiền vì thể diện) một cách khéo léo: Không đòi chia tiền AA lạnh lùng ngay lập tức, cũng không để khách mới đến Hà Nội buổi đầu phải trả bữa chính. Dùng nguyên tắc "Chủ nhà đãi bữa chính đón khách — nhường Tiểu Vũ khao chầu trà sữa/cà phê trứng tăng 2 ngay sau đây" để cả hai bên đều giữ trọn Mianzi!',
      trapName: 'Nghệ thuật "Qiǎng Mǎidān" (抢买单): Giữ thể diện đôi bên',
      expectedKeywords: ['chủ nhà', 'tăng 2', 'cà phê', 'trà sữa', 'next round', 'dessert', 'host', 'xièxie'],
      parryExamples: [
        'Xiaoyu, bữa đầu tới Hà Nội là CLB Festival làm chủ nhà (Dōngdàozhǔ) đón khách quý! Còn chầu cà phê trứng & trà sữa tăng 2 ngay bây giờ tụi mình nhất định nhường cậu khao nhé!',
        'Thank you so much Xiaoyu! As Festival hosts, this welcome hotpot is on our club, but please treat us to egg coffee for round 2 right after this — deal?',
        'Đừng giành mà Tiểu Vũ ơi, nhập gia tùy tục — bữa chính đón bạn mới là của CLB Festival, còn chè bơ & trà chanh Nhà Thờ tăng 2 tối nay xin phép để Tiểu Vũ làm chủ xị nha!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'cnkr-t4-c1',
          colorTheme: 'red',
          responseText:
            'Stop! Give me your QR code right now, I will calculate exact VND down to the last 1,000đ for each person.',
          vietnameseSubtext:
            'Dừng lại! Đưa mã QR đây ngay, mình sẽ bấm máy tính chia từng nghìn lẻ cho từng người.',
          clarityDelta: 10,
          vibeDelta: -26,
          npcEmotion: 'awkward',
          npcReply:
            '啊……算到每一千盾吗？我只是想表达一下心意…… (À… tính chi li từng nghìn đồng sao? Mình chỉ muốn bày tỏ chút tấm lòng thôi mà…)',
          culturalNoteTitle: 'Bấm máy tính chia từng đồng lẻ ngay lúc khách đang "kính lễ" = Phá vỡ nhân tình',
          culturalNoteBody:
            'Trong văn hóa Trung Hoa, hành động giành trả hóa đơn (抢买单) là cách bày tỏ sự trân trọng mối quan hệ (Renqing - 人情). Đem máy tính ra chia từng đồng lẻ ngay lúc họ đang nhiệt tình muốn trả ơn sẽ khiến đối phương cảm thấy bị đẩy ra xa như người dưng.',
        },
        {
          id: 'cnkr-t4-c2',
          colorTheme: 'blue',
          responseText:
            'Oh really? Thank you so much Xiaoyu, you are so generous! Next time we will pay!',
          vietnameseSubtext:
            'Ôi thật hả? Cảm ơn Tiểu Vũ nhiều nhé, cậu hào phóng quá! Lần sau tụi mình trả nha!',
          clarityDelta: 14,
          vibeDelta: 8,
          npcEmotion: 'happy',
          npcReply:
            '哈哈没问题，下次你们请！(Haha không vấn đề, lần sau các cậu đãi nhé! — Nhưng cả nhóm chủ nhà Festival hơi ngại vì để khách mới sang phải trả toàn bộ bữa chào mừng.)',
          culturalNoteTitle: 'Lịch sự nhưng chưa giữ trọn vai trò "Chủ nhà đón khách" (Đông đạo chủ)',
          culturalNoteBody:
            'Để vị khách trao đổi vừa đặt chân tới Hà Nội trả toàn bộ bữa tiệc chào mừng của CLB khiến đội chủ nhà hơi "mất điểm" hiếu khách. Giải pháp thượng thừa là giữ bữa chính cho CLB và trao cho khách quyền đãi chầu tráng miệng/cà phê ngay sau đó!',
        },
        {
          id: 'cnkr-t4-c3',
          colorTheme: 'amber',
          responseText:
            'Ấy đừng, bữa đầu tới Hà Nội là CLB Festival làm chủ nhà (尽地主之谊) đón Tiểu Vũ! Còn chầu cà phê trứng & trà chanh tăng 2 ngay bây giờ tụi mình nhất định nhường cậu khao nhé!',
          vietnameseSubtext:
            'Bữa đầu tới Hà Nội là CLB Festival làm trọn tình chủ nhà đón Tiểu Vũ! Còn chầu cà phê trứng & trà chanh tăng 2 ngay bây giờ nhất định nhường cậu khao nhé!',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            '哇，“尽地主之谊”+第二场鸡蛋咖啡归我！这个安排太完美了，成交！(Oa, "trọn tình chủ nhà" + tăng 2 cà phê trứng thuộc về mình! Cách sắp xếp này hoàn hảo quá, chốt luôn!)',
          culturalNoteTitle: 'Tuyệt chiêu hóa giải "Qiǎng Mǎidān": Chia theo Hiệp (Bữa chính vs. Tăng 2)',
          culturalNoteBody:
            'Thay vì giằng co hóa đơn tại quầy hay tính toán chi li, bạn (1) giữ trọn danh dự chủ nhà Festival bằng thành ngữ "尽地主之谊" (tận địa chủ chi nghị), (2) mở ngay cánh cửa cho Tiểu Vũ được thể hiện tấm lòng ở chầu Cà phê trứng tăng 2. Cả hai bên đều rạng rỡ 100 điểm Mianzi!',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnkr-t4-o1', text: 'Bữa đầu tới Hà Nội để CLB Festival làm chủ nhà (尽地主之谊)!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'cnkr-t4-o2', text: 'Xiaoyu, thank you for your kindness, but —', clarityDelta: 12, vibeDelta: 8 },
          { id: 'cnkr-t4-o3', text: 'No! Pull out your calculator right now!', clarityDelta: 6, vibeDelta: -26 },
        ],
        core: [
          { id: 'cnkr-t4-k1', text: 'this welcome hotpot is on our Festival team,', clarityDelta: 16, vibeDelta: 12 },
          { id: 'cnkr-t4-k2', text: 'you are our guest of honor tonight,', clarityDelta: 14, vibeDelta: 10 },
          { id: 'cnkr-t4-k3', text: 'we must split every single coin evenly,', clarityDelta: 6, vibeDelta: -20 },
        ],
        closer: [
          {
            id: 'cnkr-t4-l1',
            text: 'còn chầu Cà phê trứng tăng 2 ngay sau đây nhất định nhường Tiểu Vũ khao nhé!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Chia hiệp "Bữa chính chủ nhà – Tăng 2 khách quý" giữ trọn thể diện đôi bên!',
          },
          {
            id: 'cnkr-t4-l2',
            text: 'lần tới đi Bắc Kinh nhất định để cậu làm chủ xị nha!',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Hẹn trả lễ ở quê hương đối phương — rất ấm áp và khéo léo.',
          },
          {
            id: 'cnkr-t4-l3',
            text: 'ai ăn bao nhiêu miếng thịt thì tự trả bấy nhiêu.',
            clarityDelta: -6,
            vibeDelta: -28,
            feedbackHint: 'Tính toán từng miếng thịt trong bữa tiệc chào mừng — đóng băng tình cảm.',
          },
        ],
      },
    },
  ],
};

/* ========================================================================== */
/* Campaign 4: Korean Sunbae & Nunchi — Tiền bối Min-jun (Yonsei × Festival)      */
/* ========================================================================== */

export const KR_SUNBAE_ETIQUETTE_CAMPAIGN: ScenarioCampaign = {
  ...koreaQuest,
  id: 'kr-sunbae-etiquette',
  landmarkId: 'kr-sunbae-etiquette',
  name: koreaQuest.name,
  title: 'Kính ngữ & Nunchi với Tiền bối Yonsei',
  questTitle: koreaQuest.questTitle,
  subtitle: 'Korean Honorifics, Nunchi & Hoesik · ĐH Yonsei × Festival',
  description:
    'Phối hợp chuẩn bị thuyết trình song ngữ cùng Tiền bối Min-jun (ĐH Yonsei) tại Khoa Hàn Festival. Xử lý bẫy "편하게 해", giữ kính ngữ 합쇼체, góp ý giữ thể diện (체면) và từ chối khéo tiệc tăng 2 (회식).',
  difficulty: koreaQuest.difficulty,
  language: 'Tiếng Hàn Quốc (Honorifics & Nunchi)',
  languageBadge: 'KR · 한국어',
  targetCulture: 'Hàn Quốc (Kính ngữ 반말/해요체/합쇼체 & Nunchi)',
  npcName: koreaQuest.npcName,
  npcRole: koreaQuest.npcRole,
  npcAvatarEmoji: 'KR',
  accentColor: koreaQuest.accentColor,
  turns: enrichTurnsWithParryExamples(koreaQuest.turns),
};

/* ========================================================================== */
/* Campaign 5: Russian Academic Register — GS. Elena Sergeyevna (MGU × Festival)  */
/* ========================================================================== */

export const RU_ACADEMIC_MOSCOW_CAMPAIGN: ScenarioCampaign = {
  ...russiaQuest,
  id: 'ru-academic-moscow',
  landmarkId: 'ru-academic-moscow',
  name: russiaQuest.name,
  title: 'Xưng hô Ты/Вы & Phản biện Học thuật Nga',
  questTitle: russiaQuest.questTitle,
  subtitle: 'Russian Academic Pragmatics · ĐH Tổng hợp Moscow × Festival',
  description:
    'Đón Giáo sư Elena Sergeyevna (ĐH Tổng hợp Moscow) tại Khoa Nga Festival. Thực hành quy tắc xưng hô Ты/Вы kèm Имя + Отчество, phản biện lịch sự, từ chối lời mời trà nồng hậu kiểu Nga và chốt biên bản chuẩn C1.',
  difficulty: russiaQuest.difficulty,
  language: 'Tiếng Nga Học Thuật (C1 Academic Russian)',
  languageBadge: 'RU · Русский',
  targetCulture: 'Nga (Xưng hô Ты/Вы, Отчество & Học thuật C1)',
  npcName: russiaQuest.npcName,
  npcRole: russiaQuest.npcRole,
  npcAvatarEmoji: 'RU',
  accentColor: russiaQuest.accentColor,
  turns: enrichTurnsWithParryExamples(russiaQuest.turns),
};

/**
 * Featured Playable Campaigns across all 6 Festival Language Faculties.
 */
export const SCENARIO_CAMPAIGNS: ScenarioCampaign[] = [
  JP_HONNE_TATEMAE_CAMPAIGN,
  EN_ACADEMIC_HOMIES_CAMPAIGN,
  CN_KR_ETIQUETTE_CAMPAIGN,
  KR_SUNBAE_ETIQUETTE_CAMPAIGN,
  RU_ACADEMIC_MOSCOW_CAMPAIGN,
];

/**
 * Adapts any `CampusLandmark` from `src/data/ulisCampusData.ts` into a full `ScenarioCampaign`.
 */
export function adaptLandmarkToCampaign(landmark: CampusLandmark): ScenarioCampaign {
  return {
    ...landmark,
    title: landmark.questTitle,
    subtitle: `${landmark.name} · ${landmark.languageBadge}`,
    description: `${landmark.questTitle} cùng ${landmark.npcName} (${landmark.npcRole}) tại ${landmark.name}.`,
    language: landmark.languageBadge,
    targetCulture: landmark.npcRole,
    landmarkId: landmark.id,
    turns: landmark.turns.map((t) => ({
      ...t,
      parryExamples: [
        t.cards[2]?.responseText ?? '',
        t.cards[1]?.responseText ?? '',
      ].filter(Boolean),
      timeLimitSeconds: 20,
    })),
  };
}

export const ALL_CAMPAIGNS: ScenarioCampaign[] = (() => {
  const seen = new Set<string>();
  const combined: ScenarioCampaign[] = [];
  for (const c of SCENARIO_CAMPAIGNS) {
    const key = c.id.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(c);
    }
  }
  for (const l of LANDMARKS) {
    const key = l.id.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(adaptLandmarkToCampaign(l));
    }
  }
  return combined;
})();

const customCampaignRegistry = new Map<string, ScenarioCampaign>();

export function registerCustomCampaign(campaign: ScenarioCampaign): void {
  if (!campaign.id) return;
  customCampaignRegistry.set(campaign.id.trim().toLowerCase(), campaign);
}

const VALID_EMOTIONS: readonly NPCEmotion[] = [
  'neutral',
  'happy',
  'impressed',
  'awkward',
  'shocked',
  'angry',
];

const VALID_COLORS: readonly CardColor[] = ['red', 'blue', 'amber'];

function toDifficulty(raw: unknown): Difficulty {
  if (raw === 'Dễ thở' || raw === 'Khó nhằn' || raw === 'Ác mộng Văn hóa') {
    return raw;
  }
  return 'Khó nhằn';
}

function toEmotion(raw: unknown, fallback: NPCEmotion): NPCEmotion {
  return typeof raw === 'string' && (VALID_EMOTIONS as readonly string[]).includes(raw)
    ? (raw as NPCEmotion)
    : fallback;
}

function toCardColor(raw: unknown, idx: number): CardColor {
  if (typeof raw === 'string' && (VALID_COLORS as readonly string[]).includes(raw)) {
    return raw as CardColor;
  }
  return idx === 0 ? 'red' : idx === 1 ? 'blue' : 'amber';
}

function defaultNpcReplyForEmotion(emotion: NPCEmotion): string {
  switch (emotion) {
    case 'impressed':
      return '(Đối phương mỉm cười hài lòng và đánh giá cao sự tinh tế của bạn.)';
    case 'happy':
      return '(Đối phương phản hồi cởi mở và thân thiện.)';
    case 'shocked':
      return '(Đối phương thoáng bất ngờ trước cách diễn đạt quá trực diện này.)';
    case 'angry':
      return '(Đối phương trở nên dè dặt hơn vì câu nói chạm vào điểm nhạy cảm.)';
    case 'awkward':
      return '(Nhịp hội thoại hơi chùng xuống vì thiếu lớp đệm phù hợp.)';
    default:
      return '(Đối phương lắng nghe và cân nhắc phản hồi của bạn.)';
  }
}

function splitSentenceTriple(text: string): [string, string, string] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return [text.trim(), '…', ''];
  }
  const c1 = Math.max(1, Math.floor(words.length / 3));
  const c2 = Math.max(c1 + 1, Math.floor((words.length * 2) / 3));
  return [
    words.slice(0, c1).join(' '),
    words.slice(c1, c2).join(' '),
    words.slice(c2).join(' ') || '…',
  ];
}

function ensurePhraseColumns(
  rawCols: unknown,
  turnIdPrefix: string,
  cards: [TacticalCard, TacticalCard, TacticalCard],
): ScenarioTurn['phraseColumns'] {
  const obj = rawCols && typeof rawCols === 'object' ? (rawCols as Record<string, unknown>) : null;
  const parseCol = (key: 'opening' | 'core' | 'closer'): PhraseBlock[] => {
    const arr = obj && Array.isArray(obj[key]) ? (obj[key] as unknown[]) : [];
    const parsed: PhraseBlock[] = [];
    for (let i = 0; i < arr.length; i += 1) {
      const item = arr[i];
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const text = typeof rec.text === 'string' ? rec.text.trim() : '';
      if (!text) continue;
      parsed.push({
        id: typeof rec.id === 'string' && rec.id ? rec.id : `${turnIdPrefix}-${key}-${i + 1}`,
        text,
        clarityDelta: Number.isFinite(Number(rec.clarityDelta)) ? Number(rec.clarityDelta) : 8,
        vibeDelta: Number.isFinite(Number(rec.vibeDelta)) ? Number(rec.vibeDelta) : 8,
        feedbackHint: typeof rec.feedbackHint === 'string' ? rec.feedbackHint : undefined,
      });
    }
    return parsed;
  };

  const existingOpening = parseCol('opening');
  const existingCore = parseCol('core');
  const existingCloser = parseCol('closer');
  if (existingOpening.length >= 3 && existingCore.length >= 3 && existingCloser.length >= 3) {
    return {
      opening: existingOpening.slice(0, 3),
      core: existingCore.slice(0, 3),
      closer: existingCloser.slice(0, 3),
    };
  }

  // Synthesize 3x3 phrase blocks deterministically from the 3 cards (best/mid/trap order)
  const ordered = [cards[2], cards[1], cards[0]];
  const splits = ordered.map((c) => splitSentenceTriple(c.responseText));

  const opening: PhraseBlock[] = ordered.map((card, i) => ({
    id: `${turnIdPrefix}-o-${i + 1}`,
    text: splits[i][0],
    clarityDelta: i === 0 ? 14 : i === 1 ? 10 : 6,
    vibeDelta: i === 0 ? 14 : i === 1 ? 6 : -22,
  }));

  const core: PhraseBlock[] = ordered.map((card, i) => ({
    id: `${turnIdPrefix}-k-${i + 1}`,
    text: splits[i][1],
    clarityDelta: i === 0 ? 14 : i === 1 ? 10 : 4,
    vibeDelta: i === 0 ? 10 : i === 1 ? 6 : -18,
  }));

  const closer: PhraseBlock[] = ordered.map((card, i) => ({
    id: `${turnIdPrefix}-l-${i + 1}`,
    text: splits[i][2],
    clarityDelta: i === 0 ? 6 : i === 1 ? 4 : -4,
    vibeDelta: i === 0 ? 12 : i === 1 ? 6 : -18,
    feedbackHint: card.culturalNoteTitle,
  }));

  return { opening, core, closer };
}

/**
 * Normalizes any custom quest JSON (`ScenarioCampaign`, `CampusLandmark`, or `GeneratedCampaignDraft`)
 * into a fully playable `ScenarioCampaign` compatible with `useGameStore` and `BattleScreen`.
 */
export function normalizeCustomQuestToCampaign(
  raw: unknown,
  fallbackId: string,
  meta?: { title?: string; languageKey?: string },
): ScenarioCampaign | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawTurns = Array.isArray(obj.turns) ? obj.turns : [];
  if (rawTurns.length === 0) return null;

  const langCodeRaw =
    (typeof obj.languageCode === 'string' && obj.languageCode) ||
    (typeof meta?.languageKey === 'string' && meta.languageKey) ||
    (typeof obj.languageKey === 'string' && obj.languageKey) ||
    (typeof obj.languageBadge === 'string' && obj.languageBadge) ||
    'EN';
  const langUpper = langCodeRaw.trim().toUpperCase().slice(0, 8) || 'EN';
  const npcName =
    typeof obj.npcName === 'string' && obj.npcName.trim()
      ? obj.npcName.trim()
      : 'Đối tác Festival';
  const npcRole =
    typeof obj.npcRole === 'string' && obj.npcRole.trim()
      ? obj.npcRole.trim()
      : (typeof obj.facultyLabel === 'string' ? obj.facultyLabel : 'Đối tác giao lưu liên văn hóa');
  const title =
    (typeof obj.questTitle === 'string' && obj.questTitle.trim()) ||
    (typeof obj.topic === 'string' && obj.topic.trim()) ||
    (typeof obj.title === 'string' && obj.title.trim()) ||
    meta?.title?.trim() ||
    'Nhiệm vụ hội thoại tùy chỉnh';
  const languageBadge =
    (typeof obj.languageBadge === 'string' && obj.languageBadge.trim()) ||
    (typeof obj.languageLabel === 'string' && `${langUpper} · ${obj.languageLabel}`) ||
    langUpper;

  const turns: ScenarioTurn[] = [];
  for (let idx = 0; idx < rawTurns.length; idx += 1) {
    const t = rawTurns[idx];
    if (!t || typeof t !== 'object') continue;
    const tr = t as Record<string, unknown>;
    const turnNum = Number.isFinite(Number(tr.turnNumber)) ? Number(tr.turnNumber) : idx + 1;
    const rawCards = Array.isArray(tr.cards) ? tr.cards : [];
    const parsedCards: TacticalCard[] = rawCards.slice(0, 3).map((c, cIdx) => {
      const cr = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
      const fallbackEmotion: NPCEmotion = cIdx === 0 ? 'awkward' : cIdx === 1 ? 'happy' : 'impressed';
      const emotion = toEmotion(cr.npcEmotion, fallbackEmotion);
      return {
        id:
          typeof cr.id === 'string' && cr.id
            ? cr.id
            : `${fallbackId}-t${turnNum}-c${cIdx + 1}`,
        colorTheme: toCardColor(cr.colorTheme, cIdx),
        responseText:
          typeof cr.responseText === 'string' && cr.responseText.trim()
            ? cr.responseText.trim()
            : '...',
        vietnameseSubtext:
          typeof cr.vietnameseSubtext === 'string' ? cr.vietnameseSubtext : '',
        clarityDelta: Number.isFinite(Number(cr.clarityDelta)) ? Number(cr.clarityDelta) : 10,
        vibeDelta: Number.isFinite(Number(cr.vibeDelta)) ? Number(cr.vibeDelta) : 10,
        npcEmotion: emotion,
        npcReply:
          typeof cr.npcReply === 'string' && cr.npcReply.trim()
            ? cr.npcReply.trim()
            : defaultNpcReplyForEmotion(emotion),
        culturalNoteTitle:
          typeof cr.culturalNoteTitle === 'string' && cr.culturalNoteTitle.trim()
            ? cr.culturalNoteTitle.trim()
            : 'Ghi chú ngữ dụng',
        culturalNoteBody:
          typeof cr.culturalNoteBody === 'string' && cr.culturalNoteBody.trim()
            ? cr.culturalNoteBody.trim()
            : 'Điều chỉnh cách mở lời và giữ thể diện phù hợp ngữ cảnh.',
      };
    });

    while (parsedCards.length < 3) {
      const padIdx = parsedCards.length;
      const emotion: NPCEmotion = padIdx === 0 ? 'awkward' : padIdx === 1 ? 'happy' : 'impressed';
      parsedCards.push({
        id: `${fallbackId}-t${turnNum}-c${padIdx + 1}`,
        colorTheme: toCardColor(undefined, padIdx),
        responseText: 'Thank you for sharing your perspective.',
        vietnameseSubtext: 'Cảm ơn bạn đã chia sẻ quan điểm.',
        clarityDelta: 10,
        vibeDelta: 8,
        npcEmotion: emotion,
        npcReply: defaultNpcReplyForEmotion(emotion),
        culturalNoteTitle: 'Ghi chú ngữ dụng',
        culturalNoteBody: 'Giữ nhịp đối thoại lịch sự và rõ ý.',
      });
    }

    const cardsTuple: [TacticalCard, TacticalCard, TacticalCard] = [
      parsedCards[0],
      parsedCards[1],
      parsedCards[2],
    ];
    const expectedKeywords = Array.isArray(tr.expectedKeywords)
      ? tr.expectedKeywords.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      : [];
    const parryExamples = Array.isArray(tr.parryExamples)
      ? tr.parryExamples.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
      : [cardsTuple[2].responseText, cardsTuple[1].responseText];

    turns.push({
      turnNumber: turnNum,
      speakerName:
        typeof tr.speakerName === 'string' && tr.speakerName.trim()
          ? tr.speakerName.trim()
          : npcName,
      speakerEmoji:
        typeof tr.speakerEmoji === 'string' && tr.speakerEmoji.trim()
          ? tr.speakerEmoji.trim()
          : langUpper,
      locationBadge:
        typeof tr.locationBadge === 'string' && tr.locationBadge.trim()
          ? tr.locationBadge.trim()
          : 'Phòng thực hành Festival',
      situationContext:
        typeof tr.situationContext === 'string' ? tr.situationContext : '',
      npcLine: typeof tr.npcLine === 'string' ? tr.npcLine : '',
      npcTranslation:
        typeof tr.npcTranslation === 'string' ? tr.npcTranslation : '',
      culturalTrapRubric:
        typeof tr.culturalTrapRubric === 'string' ? tr.culturalTrapRubric : '',
      trapName:
        typeof tr.trapName === 'string' ? tr.trapName : 'Sắc thái giao tiếp',
      expectedKeywords,
      cards: cardsTuple,
      phraseColumns: ensurePhraseColumns(
        tr.phraseColumns,
        `${fallbackId}-t${turnNum}`,
        cardsTuple,
      ),
      parryExamples,
      timeLimitSeconds: Number.isFinite(Number(tr.timeLimitSeconds))
        ? Number(tr.timeLimitSeconds)
        : 20,
    });
  }

  if (turns.length === 0) return null;

  return {
    id: fallbackId,
    landmarkId: fallbackId,
    name:
      (typeof obj.name === 'string' && obj.name.trim()) ||
      (typeof obj.facultyLabel === 'string' && obj.facultyLabel.trim()) ||
      'Kịch bản tùy chỉnh Festival',
    title,
    questTitle: title,
    subtitle:
      (typeof obj.subtitle === 'string' && obj.subtitle.trim()) ||
      `${languageBadge} · Kịch bản tùy chỉnh`,
    description:
      (typeof obj.description === 'string' && obj.description.trim()) ||
      (typeof obj.pedagogicalGoal === 'string' && obj.pedagogicalGoal.trim()) ||
      title,
    difficulty: toDifficulty(obj.difficulty),
    language:
      (typeof obj.language === 'string' && obj.language.trim()) ||
      (typeof obj.languageLabel === 'string' && obj.languageLabel.trim()) ||
      languageBadge,
    languageBadge,
    targetCulture:
      (typeof obj.targetCulture === 'string' && obj.targetCulture.trim()) ||
      npcRole,
    npcName,
    npcRole,
    npcAvatarEmoji: langUpper,
    accentColor:
      typeof obj.accentColor === 'string' && obj.accentColor.trim()
        ? obj.accentColor.trim()
        : '#1D4ED8',
    labelAnchor: [0, 8, 0],
    cameraOffset: [12, 16, 20],
    parts: [{ pos: [0, 3, 0], scale: [12, 6, 8], color: '#1D4ED8' }],
    turns,
  };
}

/**
 * Looks up a campaign by ID in `customCampaignRegistry`, `SCENARIO_CAMPAIGNS`,
 * `LANDMARKS`, or browser `sessionStorage` so `/play/[campaignId]` and `/play/custom?id=...`
 * work seamlessly across built-in and studio-generated quests.
 */
export function getCampaignOrLandmarkById(id: string): ScenarioCampaign | undefined {
  const trimmed = id.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.toLowerCase();

  // 0. Runtime custom quest registry (used by /play/custom?id=...)
  const customHit = customCampaignRegistry.get(normalized);
  if (customHit) return customHit;

  // 1. Direct match in SCENARIO_CAMPAIGNS
  const directCampaign = SCENARIO_CAMPAIGNS.find(
    (c) => c.id.toLowerCase() === normalized,
  );
  if (directCampaign) return directCampaign;

  // 2. Direct match in 6 Festival Campus Landmarks
  const landmark = getLandmark(normalized) ?? LANDMARKS.find((l) => l.id.toLowerCase() === normalized);
  if (landmark) return adaptLandmarkToCampaign(landmark);

  // 3. Secondary match by linked landmarkId
  const byLinkedLandmark = SCENARIO_CAMPAIGNS.find(
    (c) => c.landmarkId.toLowerCase() === normalized,
  );
  if (byLinkedLandmark) return byLinkedLandmark;

  // 4. Lazy hydrate from sessionStorage for offline/studio custom quests
  if (typeof window !== 'undefined') {
    try {
      const raw =
        window.sessionStorage.getItem(`${CUSTOM_QUEST_STORAGE_PREFIX}${trimmed}`) ??
        window.sessionStorage.getItem(`${CUSTOM_QUEST_STORAGE_PREFIX}${normalized}`);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        const campaign = normalizeCustomQuestToCampaign(parsed, trimmed);
        if (campaign) {
          registerCustomCampaign(campaign);
          return campaign;
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }

  return undefined;
}

export function getCampaignById(id: string): ScenarioCampaign | undefined {
  return getCampaignOrLandmarkById(id);
}
