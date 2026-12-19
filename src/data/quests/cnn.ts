import type { CampusLandmark } from '@/types';

/**
 * Landmark 5 — Khu THPT Chuyên Ngoại Ngữ (CNN Arena)
 * Quest: high-speed slang & idiom reflexes.
 */
export const cnnQuest: CampusLandmark = {
  id: 'cnn-arena',
  name: 'Đấu Trường CNN',
  questTitle: 'Đấu Trường CNN: Phản Xạ Slang & Idioms Tốc Độ Cao',
  difficulty: 'Ác mộng Văn hóa',
  languageBadge: 'EN · Gen Z Slang',
  npcName: 'Phong “Cool”',
  npcRole: 'Trưởng CLB Debate CNN · Gen Z chính hiệu',
  npcAvatarEmoji: '🔥',
  accentColor: '#22c55e',
  labelAnchor: [-28, 15.5, 28],
  cameraOffset: [-6, 24, 30],
  parts: [
    { pos: [-28, 6, 28], scale: [22, 12, 14], color: '#f8fafc' },
    { pos: [-28, 7.5, 28], scale: [22.4, 2.2, 14.4], color: '#2563eb' },
    { pos: [-28, 12.4, 28], scale: [23, 1, 15], color: '#1e40af' },
    { pos: [0, 0.2, 28], scale: [26, 0.2, 18], color: '#16a34a' },
    { pos: [11.5, 1.7, 28], scale: [0.4, 3, 8], color: '#f8fafc' },
    { pos: [-11.5, 1.7, 28], scale: [0.4, 3, 8], color: '#f8fafc' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Phong “Cool”',
      speakerEmoji: '🔥',
      locationBadge: 'Sân CNN · Giải lao debate',
      situationContext:
        'Bạn vừa “cháy” phần debate. Phong — thủ khoa chuyên Anh, idol TikTok ngữ pháp — vỗ vai bạn, dùng nguyên “combo” Gen Z để khen.',
      npcLine: 'Bro, that presentation was absolutely fire! No cap, you ate.',
      npcTranslation:
        'Bro, bài thuyết trình đó đỉnh lắm! Không nói dối đâu, cậu ăn chắc luôn (cực kỳ xuất sắc).',
      culturalTrapRubric:
        'Hiểu đúng nghĩa “fire” (tốt/đỉnh) và “you ate” (bạn thể hiện xuất sắc), đáp lại tự nhiên bằng lời cảm ơn ấm + khiêm tốn nhẹ, KHÔNG hiểu literal (“tôi không ăn gì”), KHÔNG lạm dụng slang mà mình không chắc.',
      trapName: 'Giải mã slang: “fire” / “you ate” nghĩa là khen',
      expectedKeywords: ['appreciate', 'means a lot', 'right back'],
      cards: [
        {
          id: 'cnn-t1-c1',
          colorTheme: 'red',
          responseText:
            'Thank you. What does “ate” mean? I did not eat anything during the presentation.',
          vietnameseSubtext:
            'Cảm ơn. “Ate” nghĩa là gì vậy? Tôi không ăn gì cả trong lúc thuyết trình.',
          clarityDelta: 12,
          vibeDelta: -16,
          npcEmotion: 'awkward',
          npcReply: 'I… was complimenting you, bro. 😅 (Phong cười ngượng.)',
          culturalNoteTitle: 'Hiểu slang theo nghĩa đen = lạc nhịp Gen Z',
          culturalNoteBody:
            '“You ate” = bạn đã “nuốt chửng” phần trình diễn (thắng lớn, xuất sắc). Slang Anh Gen Z đảo nghĩa thường xuyên: “fire” = hay, “sick” = ngầu, “dead” = buồn cười. Khi không chắc, hãy đáp lời khen ấm áp trước — tra slang sau.',
        },
        {
          id: 'cnn-t1-c2',
          colorTheme: 'blue',
          responseText: 'Haha, thanks! That means a lot, no cap.',
          vietnameseSubtext:
            'Ha ha, cảm ơn! Điều đó nhiều ý nghĩa lắm, không nói dối đâu.',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Ayy, respect. 🤝',
          culturalNoteTitle: 'Nhịp đúng — nhưng dùng “no cap” chưa trúng chỗ',
          culturalNoteBody:
            'Bạn đã bắt sóng khen ngợi — tốt. “No cap” dùng để CHỨNG MINH sự thật của chính mình (“I studied all night, no cap”), không dùng để đáp lời khen. Nhịp slang đúng chỗ là kỹ năng nâng cao — khi nghi ngờ, chọn lời khen chân thành.',
        },
        {
          id: 'cnn-t1-c3',
          colorTheme: 'amber',
          responseText:
            'Ayy, appreciate it! Right back at you — your intro was lowkey carrying the whole thing.',
          vietnameseSubtext:
            'Ayy, cảm ơn nha! Cậu cũng vậy — phần mở đầu của cậu âm thầm cứu cả bài luôn.',
          clarityDelta: 19,
          vibeDelta: 24,
          npcEmotion: 'impressed',
          npcReply: 'LOWKEY? Okay okay, we’re matching energies today 🔥',
          culturalNoteTitle: 'Cách đáp slang “an toàn mà chất”',
          culturalNoteBody:
            'Bạn (1) đáp lời khen bằng “appreciate it” (tự nhiên), (2) “right back at you” — trả khen về đối phương (luật bất thành văn của Gen Z), (3) dùng đúng nghĩa “lowkey” (âm thầm, kín đáo). Mirror năng lượng của đối phương, không overdo.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnn-t1-o1', text: 'Ayy, appreciate it!', clarityDelta: 14, vibeDelta: 14 },
          { id: 'cnn-t1-o2', text: 'Haha, thanks!', clarityDelta: 12, vibeDelta: 6 },
          { id: 'cnn-t1-o3', text: 'Thank you. What does “ate” mean?', clarityDelta: 10, vibeDelta: -18 },
        ],
        core: [
          { id: 'cnn-t1-k1', text: 'Right back at you —', clarityDelta: 14, vibeDelta: 12 },
          { id: 'cnn-t1-k2', text: 'That means a lot, honestly.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'cnn-t1-k3', text: 'I did not eat anything, though.', clarityDelta: 6, vibeDelta: -22 },
        ],
        closer: [
          {
            id: 'cnn-t1-l1',
            text: 'your intro was lowkey carrying the whole thing.',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Trả khen đúng nghĩa “lowkey” — mirror năng lượng hoàn hảo!',
          },
          {
            id: 'cnn-t1-l2',
            text: 'thanks bro, you too.',
            clarityDelta: 4,
            vibeDelta: 8,
            feedbackHint: 'Đơn giản, an toàn — đúng nhịp, ít rủi ro.',
          },
          {
            id: 'cnn-t1-l3',
            text: 'please use standard English.',
            clarityDelta: -6,
            vibeDelta: -30,
            feedbackHint: 'Từ chối slang trước mặt Gen Z — “cringe” ngay lập tức.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Phong “Cool”',
      speakerEmoji: '🥊',
      locationBadge: 'Sân CNN · Trước trận chung kết',
      situationContext:
        'Trước trận chung kết debate toàn trường, Phong vỗ tay bạn, hô to một câu chúc may mắn bằng idiom kinh điển.',
      npcLine: 'We’ve got the finals next week — break a leg, Minh!',
      npcTranslation:
        'Tuần sau mình vào chung kết rồi — chúc may mắn nhé, Minh! ("break a leg" = chúc thành công)',
      culturalTrapRubric:
        'Hiểu “break a leg” là lời CHÚC may mắn (không phải lời nguyền), đáp lại cảm ơn + tinh thần tích cực. Tránh hiểu literal (“tại sao chúc tôi gãy chân?”) và tránh đáp lại bằng sự lo lắng y tế.',
      trapName: 'Idiom “break a leg” — chúc may mắn, không phải lời nguyền',
      expectedKeywords: ['thanks', 'you too', 'fingers crossed'],
      cards: [
        {
          id: 'cnn-t2-c1',
          colorTheme: 'red',
          responseText: 'Why would you say that? That’s morbid — I don’t want to break my leg!',
          vietnameseSubtext:
            'Tại sao cậu lại nói vậy? Thật đáng sợ — mình không muốn gãy chân đâu!',
          clarityDelta: 12,
          vibeDelta: -24,
          npcEmotion: 'shocked',
          npcReply: 'Bro… it’s an idiom. Like, “good luck”. 😭',
          culturalNoteTitle: 'Idiom không phải nghĩa đen',
          culturalNoteBody:
            '“Break a leg” = chúc may mắn (lịch sử từ nhà hát: diễn viên giỏi nhận tiếng vỗ tay đến mức “gãy chân” vì cúi chào). Idiom Anh dày đặc nghĩa ẩn dụ: “piece of cake” (dễ như ăn bánh), “hit the books” (học chăm). Dịch từng chữ sẽ khiến bạn hiểu ngược.',
        },
        {
          id: 'cnn-t2-c2',
          colorTheme: 'blue',
          responseText: 'Thanks! You too — I mean, good luck to us both!',
          vietnameseSubtext:
            'Cảm ơn! Cậu cũng vậy — ý mình là, chúc cả hai mình may mắn!',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Haha, all good — let’s get that trophy.',
          culturalNoteTitle: 'Hiểu đúng — thiếu “nhiệt” phản xạ',
          culturalNoteBody:
            'Bạn đã hiểu idiom và đáp lại đúng — đạt. Trong tình huống thân mật (thi đấu, bạn bè), đáp nhanh bằng cụm năng lượng cao (“let’s smash it!”) chứng tỏ bạn không chỉ hiểu nghĩa mà còn thuộc “tâm lý” của người nói.',
        },
        {
          id: 'cnn-t2-c3',
          colorTheme: 'amber',
          responseText: 'Thanks, Phong! Fingers crossed — let’s smash it!',
          vietnameseSubtext:
            'Cảm ơn Phong! Vắt chéo ngón tay cầu may — làm cho “bẹp” nó đi! (xông lên!)',
          clarityDelta: 19,
          vibeDelta: 24,
          npcEmotion: 'impressed',
          npcReply: 'FINGERS CROSSED — okay, that’s the energy right there 🏆',
          culturalNoteTitle: 'Ghép 2 idiom an toàn = phản xạ slang thật',
          culturalNoteBody:
            '“Fingers crossed” (cầu may) + “smash it” (phá đảo, làm bùng nổ) — cả hai đều là idiom phổ biến, ít rủi ro sai nghĩa. Ghép idiom với độ chắc chắn cao thay vì nhồi slang hiếm là chiến lược thông minh của người học ngoại ngữ.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnn-t2-o1', text: 'Thanks, Phong! Fingers crossed —', clarityDelta: 15, vibeDelta: 14 },
          { id: 'cnn-t2-o2', text: 'Haha, thanks!', clarityDelta: 12, vibeDelta: 6 },
          { id: 'cnn-t2-o3', text: 'Why would you wish that?', clarityDelta: 8, vibeDelta: -26 },
        ],
        core: [
          { id: 'cnn-t2-k1', text: 'let’s smash it!', clarityDelta: 14, vibeDelta: 14 },
          { id: 'cnn-t2-k2', text: 'good luck to us both!', clarityDelta: 14, vibeDelta: 8 },
          { id: 'cnn-t2-k3', text: 'I hope I don’t get injured.', clarityDelta: 6, vibeDelta: -20 },
        ],
        closer: [
          {
            id: 'cnn-t2-l1',
            text: 'See you on stage — let’s get that trophy.',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Chốt bằng mục tiêu chung — năng lượng đồng đội, tuyệt!',
          },
          {
            id: 'cnn-t2-l2',
            text: 'You too, bro!',
            clarityDelta: 4,
            vibeDelta: 8,
            feedbackHint: 'Ngắn gọn, đúng nhịp bạn bè — an toàn.',
          },
          {
            id: 'cnn-t2-l3',
            text: 'Please don’t jinx it.',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: '“Jinx” ám chỉ lời chúc là xui — phủ nhận thiện ý của đối phương.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Phong “Cool”',
      speakerEmoji: '😏',
      locationBadge: 'Thư viện CNN · 01:52 sáng',
      situationContext:
        'Đêm trước deadline, cả hai đều “cày” trong thư viện. Phong ngả người ra ghế, nói một câu giọng kéo dài đầy mỉa mai.',
      npcLine: 'Yeah, right… because doing homework at 2am is exactly my idea of fun.',
      npcTranslation:
        'Ừ, vui nhỉ… vì làm bài tập lúc2 giờ sáng chính là giải trí tuyệt vời của mình mà.',
      culturalTrapRubric:
        'Nhận ra SARCASM (nói ngược nghĩa) và đáp lại bằng sự đồng cảm hài hước (“tell me about it”, “the2am club”). Đừng hỏi “Why do you do it then?” (hiểu literal) và đừng lecturing.',
      trapName: 'Sarcasm Anh-Mỹ: “Yeah, right…” nói ngược nghĩa',
      expectedKeywords: ['tell me about it', 'solidarity', 'the2am club'],
      cards: [
        {
          id: 'cnn-t3-c1',
          colorTheme: 'red',
          responseText: 'Then why do you do it? If you hate it so much, just stop.',
          vietnameseSubtext:
            'Vậy tại sao cậu làm? Nếu ghét thế, đừng làm nữa đi.',
          clarityDelta: 12,
          vibeDelta: -22,
          npcEmotion: 'shocked',
          npcReply: '…I was being sarcastic, Minh. It’s called a joke. 💀',
          culturalNoteTitle: 'Hiểu literal lời mỉa mai = “killing the joke”',
          culturalNoteBody:
            '“Yeah, right…” với giọng kéo dài là sarcasm — nói ngược để chia sẻ sự bất lực hài hước. Trả lời nghiêm túc (“why do you do it?”) biến lời đùa thành thẩm vấn. Bí quyết: nếu nghe “quá đúng đến mức kỳ lạ”, khả năng cao là sarcasm.',
        },
        {
          id: 'cnn-t3-c2',
          colorTheme: 'blue',
          responseText: 'Haha, tell me about it.',
          vietnameseSubtext: 'Ha ha, khỏi phải nói với tôi (ai cũng vậy mà).',
          clarityDelta: 15,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Right? We’re all surviving on caffeine at this point. ☕',
          culturalNoteTitle: '“Tell me about it” — chìa khóa đồng cảm Mỹ',
          culturalNoteBody:
            '“Tell me about it” = “kể tôi nghe đi (mà ai cũng khổ vậy)” — cách đáp sarcasm chuẩn: đồng ý hài hước, không phân tích. Đây là “phép xã giao thứ hai” của tiếng Anh thân mật: cùng buồn thay vì phân giải.',
        },
        {
          id: 'cnn-t3-c3',
          colorTheme: 'amber',
          responseText:
            'Ha! The 2am club never sleeps — solidarity, brother. ☕',
          vietnameseSubtext:
            'Ha! Câu lạc bộ2 giờ sáng không bao giờ ngủ — đoàn kết nhé anh em.',
          clarityDelta: 19,
          vibeDelta: 24,
          npcEmotion: 'impressed',
          npcReply: 'THE2AM CLUB — I’m stealing that. We’re renaming the group chat. 😂',
          culturalNoteTitle: 'Biến sự bất hạnh thành “câu lạc bộ” — đỉnh cao slang',
          culturalNoteBody:
            'Bạn đã (1) nhận ra sarcasm, (2) đáp bằng sự đồng hài hước, (3) bịa tên “câu lạc bộ” chung — đúng chiến thuật “shared suffering” (cùng chịu khổ) mà người Mỹ dùng để gắn kết. Sarcasm dễ hỏng khi cả hai quá nghiêm túc; nó chỉ tự nhiên nhờ sự sáng tạo.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnn-t3-o1', text: 'Ha! Tell me about it —', clarityDelta: 15, vibeDelta: 14 },
          { id: 'cnn-t3-o2', text: 'Haha, yeah…', clarityDelta: 12, vibeDelta: 6 },
          { id: 'cnn-t3-o3', text: 'Then why do you do it?', clarityDelta: 10, vibeDelta: -24 },
        ],
        core: [
          { id: 'cnn-t3-k1', text: 'the 2am club never sleeps —', clarityDelta: 15, vibeDelta: 14 },
          { id: 'cnn-t3-k2', text: 'we’re all running on caffeine now.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'cnn-t3-k3', text: 'you should sleep more, seriously.', clarityDelta: 6, vibeDelta: -16 },
        ],
        closer: [
          {
            id: 'cnn-t3-l1',
            text: 'solidarity, brother. ☕',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: '“Cùng chịu khổ” = chất keo gắn kết slang. Đỉnh!',
          },
          {
            id: 'cnn-t3-l2',
            text: 'we’re in this together.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Tinh thần đồng đội ấm áp — rất ổn.',
          },
          {
            id: 'cnn-t3-l3',
            text: 'you really should fix your sleep schedule.',
            clarityDelta: -4,
            vibeDelta: -20,
            feedbackHint: 'Lecturing bạn bè lúc2h sáng — phá vỡ không khí hài hước.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'Phong “Cool”',
      speakerEmoji: '📱',
      locationBadge: 'Tin nhắn nhóm · 16:00',
      situationContext:
        'Phong nhắn tin cho nhóm với tốc độ “chóng mặt”: phòng debate bị đổi, cậu ấy tung ra3 cụm slang liên tiếp rồi chốt một câu hỏi.',
      npcLine: 'yo, the debate room’s booked. we vibing at the library instead?',
      npcTranslation:
        'ê, phòng debate kín lịch rồi. mình sang thư viện tụ tập thay nhé?',
      culturalTrapRubric:
        'Hiểu “we vibing at X instead?” = lời mời đổi địa điểm (không phải câu tu từ), đáp lại xác nhận + chi tiết cụ thể (giờ/góc ngồi). Trừ khi cần thiết, tránh bắt đối phương viết “standard English” trong tin nhắn bạn bè.',
      trapName: 'Text-slang: “we vibing at…?” là lời mời đổi chỗ',
      expectedKeywords: ['bet', 'library', 'usual corner', 'see you'],
      cards: [
        {
          id: 'cnn-t4-c1',
          colorTheme: 'red',
          responseText:
            'I do not understand. Please use standard English in the group chat.',
          vietnameseSubtext:
            'Mình không hiểu. Hãy dùng tiếng Anh chuẩn trong nhóm đi.',
          clarityDelta: 12,
          vibeDelta: -26,
          npcEmotion: 'shocked',
          npcReply: '…it’s a group chat, not IELTS speaking part2. 💀',
          culturalNoteTitle: 'Đòi “standard English” trong tin nhắn bạn bè',
          culturalNoteBody:
            'Mỗi môi trường có một “register” (phong cách ngôn ngữ): IELTS → formal, tin nhắn bạn bè → informal. Ép slang ra khỏi ngữ cảnh của nó bị coi là “social killjoy”. Hiếu khách ≠ mọi nơi đều trang trọng; đọc vị BỐI CẢNH mới là kỹ năng.',
        },
        {
          id: 'cnn-t4-c2',
          colorTheme: 'blue',
          responseText: 'The library works for me. See you there!',
          vietnameseSubtext:
            'Thư viện được với mình. Hẹn gặp cậu ở đó!',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'cool cool, cya in a bit 👋',
          culturalNoteTitle: 'Xác nhận đúng — nhưng chưa “bắt sóng”',
          culturalNoteBody:
            'Bạn đã hiểu và xác nhận — đạt. Trong văn hoá tin nhắn Gen Z, phản hồi ngắn +1 chi tiết riêng (“our usual corner?”) chứng tỏ bạn thuộc “cộng đồng” chứ không chỉ trả lời đúng.',
        },
        {
          id: 'cnn-t4-c3',
          colorTheme: 'amber',
          responseText: 'Bet — library at 4? I’ll grab our usual corner.',
          vietnameseSubtext:
            'Chốt luôn! Thư viện lúc4h nhé? Mình sẽ giữ chỗ góc quen.',
          clarityDelta: 19,
          vibeDelta: 24,
          npcEmotion: 'impressed',
          npcReply: 'BET. you’re the goat for saving the corner 🐐',
          culturalNoteTitle: 'Bộ ba phản xạ text-slang chuẩn',
          culturalNoteBody:
            '“Bet” (chốt/ok, từ cờ bạc) → xác nhận chi tiết (library at4) → đóng góp riêng (grab our corner). Cấu trúc này lặp lại trong99% tin nhắn Gen Z: ACK → CLARIFY → ADD.Bạn không cần viết dài — chỉ cần đúng nhịp.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'cnn-t4-o1', text: 'Bet — library at 4?', clarityDelta: 15, vibeDelta: 14 },
          { id: 'cnn-t4-o2', text: 'The library works for me.', clarityDelta: 13, vibeDelta: 6 },
          { id: 'cnn-t4-o3', text: 'I do not understand your message.', clarityDelta: 10, vibeDelta: -28 },
        ],
        core: [
          { id: 'cnn-t4-k1', text: 'I’ll grab our usual corner.', clarityDelta: 14, vibeDelta: 14 },
          { id: 'cnn-t4-k2', text: 'See you there!', clarityDelta: 12, vibeDelta: 8 },
          { id: 'cnn-t4-k3', text: 'Please write more clearly.', clarityDelta: 6, vibeDelta: -24 },
        ],
        closer: [
          {
            id: 'cnn-t4-l1',
            text: 'bringing the good pens too 🖊️',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Thêm chi tiết nhỏ vui nhộn — giữ nhịp tin nhắn tự nhiên.',
          },
          {
            id: 'cnn-t4-l2',
            text: '👋',
            clarityDelta: 2,
            vibeDelta: 6,
            feedbackHint: 'Emoji kết thúc an toàn — đúng văn hoá chat.',
          },
          {
            id: 'cnn-t4-l3',
            text: 'Kindly clarify your request.',
            clarityDelta: -6,
            vibeDelta: -28,
            feedbackHint: 'Giọng email công sở trong nhóm bạn bè — “cringe” maximum.',
          },
        ],
      },
    },
  ],
};
