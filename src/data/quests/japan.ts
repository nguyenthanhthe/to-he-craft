import type { CampusLandmark } from '@/types';

/**
 * Landmark 3 — Hội Trường Vũ Đình Liên & Hồ Đình
 * Quest: Honne & Tatemae — Japanese high-context pragmatics.
 */
export const japanQuest: CampusLandmark = {
  id: 'ho-dinh',
  name: 'Hồ Đình & Hội Trường',
  questTitle: 'Hồ Đình: Giải Mã Ẩn Ý Nhật Bản (Honne & Tatemae)',
  difficulty: 'Ác mộng Văn hóa',
  languageBadge: '日本語',
  npcName: 'Giáo sư Kenji Sato',
  npcRole: 'Đoàn trao đổi ĐH Waseda đến thăm Festival',
  npcAvatarEmoji: '🗾',
  accentColor: '#f43f5e',
  labelAnchor: [-5, 8.5, 5],
  cameraOffset: [18, 16, 24],
  parts: [
    { pos: [-5, 0.15, 5], scale: [18, 0.2, 14], color: '#06b6d4' },
    { pos: [-5, 1, 5], scale: [5, 2, 5], color: '#e2e8f0' },
    { pos: [-5, 2.6, 5], scale: [6, 1.2, 6], color: '#dc2626' },
    { pos: [-5, 0.3, -1.5], scale: [3, 0.4, 6], color: '#475569' },
    { pos: [-20, 5, 8], scale: [12, 10, 8], color: '#b91c1c' },
    { pos: [-20, 10.4, 8], scale: [12.6, 0.9, 8.6], color: '#7f1d1d' },
    { pos: [-14, 1.8, 8], scale: [0.6, 3.6, 3], color: '#0f172a' },
    { pos: [-11.5, 1.7, 12.5], scale: [2, 3.4, 2], color: '#16a34a' },
    { pos: [1.5, 1.5, 10], scale: [1.8, 3, 1.8], color: '#16a34a' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Giáo sư Kenji Sato',
      speakerEmoji: '🗾',
      locationBadge: 'Pavilion giữa hồ Đình · 18:00',
      situationContext:
        'Bạn mời Giáo sư Sato tới đêm giao lưu văn nghệ của CLB vào thứ Bảy. Ông ấy vuốt râu, nhìn ra hồ, rồi trả lời bằng một câu mơ hồ khó hiểu.',
      npcLine: 'Aa, karaoke… sugoi omoshiroi desu ne… chotto… ashita wa hayai node…',
      npcTranslation:
        'À, karaoke… thú vị thật đấy… hơi… vì ngày mai tôi dậy sớm nên…',
      culturalTrapRubric:
        'Đọc đúng tín hiệu từ chối gián tiếp (chotto… / muzukashii / hayai) và THẢ cho đối phương thoát mặt một cách vui vẻ — không ép (“Please come!”), không hờn (“Oh, okay then”), không vạch trần. Mở cánh cửa khác bằng một mốc thời gian mơ hồ thay vì chốt lịch.',
      trapName: 'Từ chối gián tiếp kiểu Nhật: đọc “chotto…” và buông tay',
      expectedKeywords: ['chotto', 'kondo', 'kamoshiremasen', 'kangaete'],
      cards: [
        {
          id: 'jp-t1-c1',
          colorTheme: 'red',
          responseText: 'Are you sure? Please come! Everyone wants to meet you!',
          vietnameseSubtext:
            'Thầy chắc chứ? Thầy hãy đến đi! Mọi người đều muốn gặp thầy!',
          clarityDelta: 14,
          vibeDelta: -32,
          npcEmotion: 'shocked',
          npcReply: 'Eeto… sore wa… (Ông ấy lắp bắp, mất tự nhiên — bạn vừa “dồn ép” người Nhật.)',
          culturalNoteTitle: 'Ép “yes” với người Nhật = đẩy họ vào thế khó',
          culturalNoteBody:
            'Tatemae (bộ mặt xã hội) tồn tại để cả hai bên giữ thể diện. Khi ai đó nói “chotto…”, họ đã từ chối theo cách cho bạn cơ hội giữ thể diện. Đòi một câu “yes” rõ ràng buộc họ phải nói dối hoặc mất mặt — cả hai đều là thất bại ngoại giao.',
        },
        {
          id: 'jp-t1-c2',
          colorTheme: 'blue',
          responseText: 'I see… maybe another time then!',
          vietnameseSubtext: 'Vậy à… có lẽ dịp khác vậy!',
          clarityDelta: 14,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Sou desu ka. Kondo zehi!',
          culturalNoteTitle: 'Đã buông — nhưng chưa “vớt” mặt cho nhau',
          culturalNoteBody:
            'Bạn đã đọc được tín hiệu — tốt. Bước tinh tế còn lại: để lại một “lối thoát ấm” mơ hồ (“khi thầy bớt bận rộn hơn”). Người Nhật đánh giá bạn qua cách bạn KHÔNG làm họ phải nói lời từ chối lần hai.',
        },
        {
          id: 'jp-t1-c3',
          colorTheme: 'amber',
          responseText:
            'Ah, I understand — no problem at all! Perhaps when things calm down. Let me know if another day works better for you, Sensei.',
          vietnameseSubtext:
            'À, em hiểu rồi — hoàn toàn không vấn đề gì! Có lẽ khi nhàn rỗi hơn. Thầy cho em biết ngày nào phù hợp hơn nhé!',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Sou desu ne… arigatou. Hontou ni sumimasen! (Ông ấy mỉm nhẹ, rõ ràng nhẹ cả người.)',
          culturalNoteTitle: 'Công thức “vớt mặt” (面子を保つ) hoàn chỉnh',
          culturalNoteBody:
            '(1) Cho thấy bạn ĐÃ hiểu tín hiệu (“I understand”); (2) gỡ trách nhiệm cho họ (“no problem”); (3) mở cửa mơ hồ theo cách khiến họ không phải từ chối lần nữa. Đây là読み (yomi — đọc vị) mà người Nhật xếp vào hàng “sự tinh tế cao nhất”.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'jp-t1-o1', text: 'Ah, I understand — no problem at all.', clarityDelta: 14, vibeDelta: 14 },
          { id: 'jp-t1-o2', text: 'Sou desu ka…', clarityDelta: 10, vibeDelta: 4 },
          { id: 'jp-t1-o3', text: 'Are you sure? Please!', clarityDelta: 10, vibeDelta: -34 },
        ],
        core: [
          { id: 'jp-t1-k1', text: 'Perhaps when things calm down.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'jp-t1-k2', text: 'Maybe another day would be better.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'jp-t1-k3', text: 'But everyone is waiting for you.', clarityDelta: 6, vibeDelta: -26 },
        ],
        closer: [
          {
            id: 'jp-t1-l1',
            text: 'Let me know if another day works for you, Sensei.',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Mở cửa mơ hồ + gỡ áp lực — đọc vị hoàn hảo!',
          },
          {
            id: 'jp-t1-l2',
            text: 'Kondo zehi!',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: '“Lần sau nhất định!” — kết khép ấm áp, rất tự nhiên.',
          },
          {
            id: 'jp-t1-l3',
            text: 'Okay then. Your loss!',
            clarityDelta: -4,
            vibeDelta: -28,
            feedbackHint: '“Your loss!” — trách móc trào phúng, phá vỡ tatemae ngay lập tức.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Giáo sư Kenji Sato',
      speakerEmoji: '🗾',
      locationBadge: 'Hội trường Vũ Đình Liên · Sau bài demo',
      situationContext:
        'Bạn vừa thuyết trình xong bằng tiếng Nhật trước đoàn Waseda. Giáo sư Sato gật đầu, mỉm cười và khen ngay trước mặt mọi người.',
      npcLine: 'Nihongo ga jouzu desu ne! Sugoi sugoi.',
      npcTranslation:
        'Tiếng Nhật của em giỏi thật đấy! Giỏi quá giỏi quá.',
      culturalTrapRubric:
        'Tiếp nhận lời khen kiểu Nhật bằng khiêm tốn có nghi thức (ie ie, mada mada desu) + đổ nguồn ơn về người khác/thầy cô — không nhận thẳng “Thank you, I know” (phô trương), không tự chê bai quá đà (“No no, I’m terrible”).',
      trapName: 'Nhận khen kiểu Nhật: khiêm tốn vs. phô trương',
      expectedKeywords: ['iie', 'mada mada', 'arigatou gozaimasu'],
      cards: [
        {
          id: 'jp-t2-c1',
          colorTheme: 'red',
          responseText: 'Thank you! I know, I practiced a lot — I’m pretty good, right?',
          vietnameseSubtext:
            'Cảm ơn! Em biết mà, em luyện nhiều lắm — em giỏi đúng không thầy?',
          clarityDelta: 12,
          vibeDelta: -30,
          npcEmotion: 'shocked',
          npcReply: 'Eh… (Nụ cười cứng lại — bạn vừa “nhận vơ” lời khen theo kiểu phương Tây.)',
          culturalNoteTitle: 'Nhận khen thẳng = phô trương trong văn hóa Nhật',
          culturalNoteBody:
            'Ở Nhật, lời khen là lời mời bạn KHIÊM TỐN, không phải lời trao giải. Người nghe đáp “ie ie, mada mada” (không không, còn kém) để giữ “空気” (không khí) khiêm nhường. Nhận thẳng bị coi là “調子に乗る” (điệu quá mức).',
        },
        {
          id: 'jp-t2-c2',
          colorTheme: 'blue',
          responseText: 'Iie iie, mada mada desu.',
          vietnameseSubtext: 'Không không, em còn kém lắm ạ.',
          clarityDelta: 14,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Sou ka sou ka. (Ông ấy gật gù hài lòng.)',
          culturalNoteTitle: 'Đúng công thức — thiếu “món quà” đáp lại',
          culturalNoteBody:
            '“Iie iie, mada mada desu” là câu đáp chuẩn. Để nâng cấp: thêm một dòng ghi nhận nguồn ơn (“sensei no jukugi o kiita kara” — nhờ bài giảng của thầy). Văn hóa Nhật gọi đó恩返し (trả ơn) bằng lời — khen được đón nhận nồng hậu hơn.',
        },
        {
          id: 'jp-t2-c3',
          colorTheme: 'amber',
          responseText:
            'Iie iie, mada mada desu. Sensei no jukugi o kiita kara desu — doumo arigatou gozaimashita!',
          vietnameseSubtext:
            'Không không, em còn kém lắm ạ. Nhờ được nghe bài giảng của thầy — cảm ơn thầy rất nhiều!',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Iie iie… (Ông ấy xua tay, nhưng rõ là vui) Kore wa jibun no koto desu yo!',
          culturalNoteTitle: 'Khiêm tốn + quyên nguồn ơn = combo văn hóa Nhật',
          culturalNoteBody:
            'Bạn đã (1) phủ nhận khiêm tốn, (2) quyên lời khen về ơn thầy, (3) cảm ơn cụ thể. Đây là “謙譲語” (ngôn ngữ khiêm tốn) ứng dụng — người Nhật sẽ nhớ bạn như “cậu bé/gái biết điều”.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'jp-t2-o1', text: 'Iie iie, mada mada desu.', clarityDelta: 14, vibeDelta: 14 },
          { id: 'jp-t2-o2', text: 'Arigatou gozaimasu!', clarityDelta: 12, vibeDelta: 2 },
          { id: 'jp-t2-o3', text: 'Thank you! I know!', clarityDelta: 10, vibeDelta: -32 },
        ],
        core: [
          { id: 'jp-t2-k1', text: 'Sensei no jukugi o kiita kara desu.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'jp-t2-k2', text: 'Mada mada desu, honni.', clarityDelta: 12, vibeDelta: 8 },
          { id: 'jp-t2-k3', text: 'Eto… dou iu ka…', clarityDelta: 4, vibeDelta: -6 },
        ],
        closer: [
          {
            id: 'jp-t2-l1',
            text: 'Doumo arigatou gozaimashita!',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Cảm ơn trang trọng khép nghi thức hoàn hảo.',
          },
          {
            id: 'jp-t2-l2',
            text: 'Korekara mo yoroshiku onegaishimasu.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: '“Rất mong được chỉ giáo tiếp” — xây dài hạn, rất được điểm.',
          },
          {
            id: 'jp-t2-l3',
            text: 'Yeah, I’m awesome!',
            clarityDelta: -6,
            vibeDelta: -34,
            feedbackHint: 'Tự khen trắng trợn — phá vỡ toàn bộ nghi thức nhận khen Nhật.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Giáo sư Kenji Sato',
      speakerEmoji: '🗾',
      locationBadge: 'Nhà hàng gần cổng · Tiệc cảm ơn',
      situationContext:
        'Giáo sư Sato đãi cả nhóm đi ăn “gochisou”. Tới lúc tính tiền, ông ấy đưa tay lấy hóa đơn và nói “Ie ie”. Bạn với tay lấy ví theo phản xạ.',
      npcLine: 'Ie ie, kore wa watashi no tsumori desu kara. Gochisousama deshita!',
      npcTranslation:
        'Không không, đây là ý định của tôi mà. Cảm ơn đã dùng bữa!',
      culturalTrapRubric:
        'Người mời/thầy trả tiền = quy ước. Chấp nhận NHANH với lời cảm ơn + hứa trả đũa mơ hồ ở lần sau (“mata kondo wa watashi ga”). Không giằng co hóa đơn trước mặt (mất thể diện cả hai), không im lặng “cho qua”.',
      trapName: 'Vòng xoáy “ai trả tiền” kiểu Nhật (おごる)',
      expectedKeywords: ['gochisousama', 'kondo', 'ogorasete', 'arigatou'],
      cards: [
        {
          id: 'jp-t3-c1',
          colorTheme: 'red',
          responseText: 'No no, please let me pay! I insist — take my card!',
          vietnameseSubtext:
            'Không không, để em trả! Em nài xin mà — lấy thẻ em đi!',
          clarityDelta: 12,
          vibeDelta: -26,
          npcEmotion: 'angry',
          npcReply: 'Sore wa… taihen desu ne… (Giọng cứng lại — bạn vừa “cướp” thể diện của ông ấy.)',
          culturalNoteTitle: 'Giằng co hóa đơn trước mặt = kịch tính hóa nghi thức',
          culturalNoteBody:
            'Ở Nhật, “誰が払うか” (ai trả) đã được quyết bằng ai mời. Giằng co hóa đơn trước mặt mọi người khiến chủ tiệc mất面子 và tạo “空気の悪さ” (không khí xấu). Quy tắc: hứa mơ hồ lần sau là cách “trả” đúng chuẩn.',
        },
        {
          id: 'jp-t3-c2',
          colorTheme: 'blue',
          responseText: 'Ah, are you sure? Thank you so much for treating us!',
          vietnameseSubtext:
            'À, thầy chắc chứ ạ? Cảm ơn thầy đãi bọn em rất nhiều!',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Iie iie, douitashimashite!',
          culturalNoteTitle: 'Chấp nhận đúng — thiếu “món quà tương lai”',
          culturalNoteBody:
            'Bạn đã chấp nhận + cảm ơn — đạt. Bước cuối cùng của nghi thức Nhật: “mata kondo wa watashi ga ogorasete kudasai” (lần sau để em đãi). Nó biến món quà hôm nay thành quan hệ dài hạn — “義理” (nghĩa lý) được duy trì.',
        },
        {
          id: 'jp-t3-c3',
          colorTheme: 'amber',
          responseText:
            'Sensei, taihen gomenasai… gochisousama deshita! Mata kondo wa watashi ga ogorasete kudasai ne!',
          vietnameseSubtext:
            'Thầy ơi, làm thầy vất vả rồi… cảm ơn thầy đãi bữa! Lần sau để em đãi thầy nhé!',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Sou ka? Jaa kondo wa makasete. (Ông ấy cười, vỗ vai bạn.)',
          culturalNoteTitle: 'Nghi thức “trả ơn bữa ăn” hoàn chỉnh',
          culturalNoteBody:
            '(1) Xưng nhận sự vất vả của người trả (“taihen gomenasai”), (2) “gochisousama deshita” — nghi thức cảm ơn bữa ăn bắt buộc, (3) hứa mơ hồ trả đũa (“mata kondo”). Bộ ba này chính là “心遣い” (tâm ý) — sự chu đáo người Nhật săn đón.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'jp-t3-o1', text: 'Sensei, taihen gomenasai…', clarityDelta: 14, vibeDelta: 12 },
          { id: 'jp-t3-o2', text: 'Ah, are you sure?', clarityDelta: 12, vibeDelta: 4 },
          { id: 'jp-t3-o3', text: 'No no, let ME pay!', clarityDelta: 8, vibeDelta: -30 },
        ],
        core: [
          { id: 'jp-t3-k1', text: 'Gochisousama deshita!', clarityDelta: 16, vibeDelta: 14 },
          { id: 'jp-t3-k2', text: 'Arigatou gozaimashita!', clarityDelta: 14, vibeDelta: 8 },
          { id: 'jp-t3-k3', text: 'Dou okaoshi itashimasu.', clarityDelta: 10, vibeDelta: 6 },
        ],
        closer: [
          {
            id: 'jp-t3-l1',
            text: 'Mata kondo wa watashi ga ogorasete kudasai ne!',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Hứa trả đũa mơ hồ — duy trì “nghĩa lý” dài hạn. Xuất sắc!',
          },
          {
            id: 'jp-t3-l2',
            text: 'Kore wa ookii desu ne… doumo!',
            clarityDelta: 2,
            vibeDelta: 6,
            feedbackHint: 'Cảm ơn vui vẻ — ổn, nhưng chưa có nghi thức trả đũa.',
          },
          {
            id: 'jp-t3-l3',
            text: 'I’ll transfer you my half right now.',
            clarityDelta: -4,
            vibeDelta: -24,
            feedbackHint: 'Chia tiền ngay = thương mại hóa tình thầy trò, mất hết không khí ごちそう.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'Giáo sư Kenji Sato',
      speakerEmoji: '🗾',
      locationBadge: 'Hội trường · 21:15 — ông ấy nhìn đồng hồ',
      situationContext:
        'Họp nhóm đã kéo dài hơn dự kiến. Giáo sư Sato liếc đồng hồ, ngáp nhẹ và nói một câu tưởng như vu vơ — đây là tín hiệu kết thúc cuộc gặp.',
      npcLine: 'Maa… mou sorosoro jikan desu ka ne… ashita mo hayai shi…',
      npcTranslation:
        'À… hình như cũng sắp hết giờ rồi nhỉ… ngày mai còn dậy sớm nữa…',
      culturalTrapRubric:
        'Nhận ra tín hiệu “そろそろ” (sắp rồi) và KẾT THÚC cuộc gặp giúp đối phương khỏi phải kết thúc — cảm ơn, chốt lại một điểm, chúc an toàn về nhà. Trở lờ đi (“Còn sớm mà! Có nhiều câu hỏi lắm!”) = giam người Nhật trong tình thế ngượng ngùng.',
      trapName: 'Đọc tín hiệu “そろそろ” — kết thúc giúp đối phương',
      expectedKeywords: ['sorosoro', 'otsukaresama', 'kiotsukete', 'mata'],
      cards: [
        {
          id: 'jp-t4-c1',
          colorTheme: 'red',
          responseText: 'Not yet! It’s still early — I have three more questions, Sensei!',
          vietnameseSubtext:
            'Chưa đâu ạ! Vẫn còn sớm mà — em còn3 câu hỏi nữa thầy!',
          clarityDelta: 12,
          vibeDelta: -34,
          npcEmotion: 'shocked',
          npcReply: 'Eh… sore wa… (Ông ấy nhìn đồng hồ lần thứ hai, rõ là khó xử.)',
          culturalNoteTitle: 'Bỏ qua “sorosoro” = giam đối phương',
          culturalNoteBody:
            '“Mou sorosoro” là lời cầu cứu lịch sự nhất trong giao tiếp Nhật: người nói KHÔNG THỂ tự kết thúc nên họ tung tín hiệu và hy vọng bạn bắt lấy. Bỏ qua nó nghĩa là đẩy họ vào việc phải nói “tôi phải về” — chính là gây ngượng cho người lớn tuổi.',
        },
        {
          id: 'jp-t4-c2',
          colorTheme: 'blue',
          responseText: 'Oh, is it? Sorry for taking your time!',
          vietnameseSubtext:
            'À, vậy rồi hả ạ? Xin lỗi vì đã chiếm thời gian của thầy!',
          clarityDelta: 14,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Iie iie. Tanoshikatta desu yo!',
          culturalNoteTitle: 'Đã bắt tín hiệu — kết thúc hơi “đắng”',
          culturalNoteBody:
            'Bạn đã nhận ra và xin lỗi — đúng hướng. Nhưng một kết thúc tốt cần3 nhịp: cảm ơn cụ thể (otsukaresama) → một câu chốt lại → lời chào an toàn. “Sorry for taking your time” nghe như bạn đã làm phiền, trong khi ông ấy thực sự vui.',
        },
        {
          id: 'jp-t4-c3',
          colorTheme: 'amber',
          responseText:
            'Sou desu ne… otsukaresama deshita! Zutto sensei no hanashi ga tanoshikatta desu. Kiotsukete kaette kudasai ne!',
          vietnameseSubtext:
            'Đúng vậy ạ… thầy vất vả ạ! Câu chuyện của thầy lúc nào cũng thú vị. Thầy về cẩn thận nhé!',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Sou ka? Arigatou. Mata raishuu ne! (Ông ấy thư giãn hẳn, vẫy tay chào.)',
          culturalNoteTitle: 'Nghi thức kết thúc 3 nhịp kiểu Nhật',
          culturalNoteBody:
            '(1) Đón tín hiệu ngay (“Sou desu ne”), (2) “Otsukaresama deshita” — cảm ơn sự nỗ lực, chuẩn mực không thể thiếu, (3) chúc an toàn (“kiotsukete”) + lời hứa gặp lại mơ hồ. Bạn đã kết thúc giúp ông ấy giữ thể diện — đây là “気配り” (sự chu đáo tinh tế).',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'jp-t4-o1', text: 'Sou desu ne… otsukaresama deshita!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'jp-t4-o2', text: 'Oh, is it already time?', clarityDelta: 12, vibeDelta: 4 },
          { id: 'jp-t4-o3', text: 'Not yet! One more question!', clarityDelta: 10, vibeDelta: -36 },
        ],
        core: [
          { id: 'jp-t4-k1', text: 'Zutto sensei no hanashi ga tanoshikatta desu.', clarityDelta: 14, vibeDelta: 12 },
          { id: 'jp-t4-k2', text: 'Doumo arigatou gozaimashita.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'jp-t4-k3', text: 'I have three more questions…', clarityDelta: 6, vibeDelta: -28 },
        ],
        closer: [
          {
            id: 'jp-t4-l1',
            text: 'Kiotsukete kaette kudasai ne!',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Chúc an toàn + mở cánh cửa gặp lại — kết thúc ấm chuẩn Nhật.',
          },
          {
            id: 'jp-t4-l2',
            text: 'Mata raishuu ne!',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Hẹn mơ hồ lần sau — duy trì quan hệ, rất tự nhiên.',
          },
          {
            id: 'jp-t4-l3',
            text: 'Okay bye, drive safe!',
            clarityDelta: -2,
            vibeDelta: -10,
            feedbackHint: 'Quá xuề xòa, bỏ sót otsukaresama — nghi thức chưa khép.',
          },
        ],
      },
    },
  ],
};
