import type { CampusLandmark } from '@/types';

/**
 * Landmark 6 — Cổng Giao Thoa Festival–UET (Liên ngành)
 * Quest: international startup pitching & co-founder negotiation.
 */
export const uetQuest: CampusLandmark = {
  id: 'uet-bridge',
  name: 'Cầu Giao Thoa Festival × UET',
  questTitle: 'Cầu Nối Festival x UET: Pitching Dự Án Khởi Nghiệp Quốc Tế',
  difficulty: 'Khó nhằn',
  languageBadge: 'EN · Startup Pitch',
  npcName: 'Duy “Piot”',
  npcRole: 'CTO UET — đồng đội pitch tại Cầu Giao Thoa',
  npcAvatarEmoji: '🚀',
  accentColor: '#8b5cf6',
  labelAnchor: [15, 12.5, 42],
  cameraOffset: [16, 18, -24],
  parts: [
    { pos: [15, 4, 42], scale: [14, 8, 10], color: '#8b5cf6' },
    { pos: [15, 5, 42], scale: [14.4, 2, 10.4], color: '#c4b5fd' },
    { pos: [15, 8.4, 42], scale: [14.6, 0.9, 10.6], color: '#6d28d9' },
    { pos: [7, 5.5, 39], scale: [14, 1, 3], color: '#a78bfa' },
    { pos: [8, 3, 38], scale: [1.6, 6, 1.6], color: '#a78bfa' },
    { pos: [2, 3, 36], scale: [1.6, 6, 1.6], color: '#a78bfa' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Sarah Kim',
      speakerEmoji: '🇸🇬',
      locationBadge: 'Sân khấu pitch · Vòng sơ loại',
      situationContext:
        'Với tư cách đội Festival, bạn mở màn pitch trước ban giám khảo quốc tế. Sarah Kim (nhà đầu tư từ Singapore) nhìn đồng hồ, gõ tay vào bàn:',
      npcLine: 'Thanks for coming. Before you pitch — tell me in 30 seconds why this matters.',
      npcTranslation:
        'Cảm ơn các bạn đã đến. Trước khi pitch — hãy nói trong30 giây tại sao dự án này quan trọng.',
      culturalTrapRubric:
        'Mở pitch kiểu startup quốc tế: hook bằng vấn đề + số liệu (không phải lời chào trang trọng), tự tin nhưng không phô trương. Tránh mở đầu tự hạ (“we’re just students”), tránh vòng vo “thank you for giving us the opportunity”.',
      trapName: 'Mở pitch: hook + số liệu vs. tự hạ lịch sự Á Đông',
      expectedKeywords: ['every year', 'thousands', 'already tested', '36'],
      cards: [
        {
          id: 'ue-t1-c1',
          colorTheme: 'red',
          responseText:
            'We are just students, our idea is probably small, but we hope you will listen to us.',
          vietnameseSubtext:
            'Chúng em chỉ là sinh viên, ý tưởng có lẽ nhỏ bé, nhưng hy vọng cô sẽ lắng nghe.',
          clarityDelta: 10,
          vibeDelta: -24,
          npcEmotion: 'awkward',
          npcReply: '“Just students”… (Sarah gõ tay nhanh hơn —30 giây trôi qua.)',
          culturalNoteTitle: 'Tự hạ trước nhà đầu tư = tự rút vốn',
          culturalNoteBody:
            'Văn hóa pitch toàn cầu (từ Thung lũng Silicon tới Singapore): nhà đầu tư đặt cược vào SỨ MỆNH, không phải sự khiêm tốn. Mô hình “谦虚” (khiêm tốn) Á Đông chuyển thành “confident humility”: tự tin vào vấn đề, khiêm tốn về bằng chứng.',
        },
        {
          id: 'ue-t1-c2',
          colorTheme: 'blue',
          responseText:
            'We help Vietnamese students avoid culture shock when working abroad — through a game.',
          vietnameseSubtext:
            'Chúng em giúp sinh viên Việt Nam tránh sốc văn hóa khi làm việc ở nước ngoài — thông qua một trò chơi.',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Okay — a game. What’s the evidence it works?',
          culturalNoteTitle: 'Rõ ràng — nhưng thiếu “pain + số liệu”',
          culturalNoteBody:
            'Bạn đã nói GIẢI PHÁP trước VẤN ĐỀ — nhà đầu tư nghe ngược. Công thức killer: “Mỗi năm, X người gặp Y hậu quả → chúng em đã kiểm chứng Z với N người”. Hook + pain + proof trong30 giây đầu.',
        },
        {
          id: 'ue-t1-c3',
          colorTheme: 'amber',
          responseText:
            'Every year, thousands of Vietnamese graduates lose deals abroad over a “sorry, wrong tone” moment. TÒ HE turns cultural intuition into a 20-second reflex — and we’ve already tested it with 36 Festival players.',
          vietnameseSubtext:
            'Mỗi năm, hàng nghìn sinh viên Việt Nam đánh mất cơ hội chỉ vì một câu “xin lỗi, sai tông rồi”. TÒ HE biến trực giác văn hóa thành phản xạ20 giây — và chúng em đã kiểm thử với36 người chơi Festival.',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply: '36 players, you said? Show me the numbers after this round.',
          culturalNoteTitle: 'Công thức “Problem → Agitate → Proof” của pitch',
          culturalNoteBody:
            '(1) Pain cụ thể bằng hình ảnh (“sorry, wrong tone”), (2) giải pháp dưới dạng kết quả (“20-second reflex”), (3) proof bằng số (“36 Festival players”). Đây là “traction hint” — thứ khiến nhà đầu tư ngồi thẳng dậy.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ue-t1-o1', text: 'Every year, thousands of Vietnamese graduates —', clarityDelta: 18, vibeDelta: 16 },
          { id: 'ue-t1-o2', text: 'Thanks — our project solves a real problem —', clarityDelta: 12, vibeDelta: 4 },
          { id: 'ue-t1-o3', text: 'We are just students with a small idea —', clarityDelta: 6, vibeDelta: -26 },
        ],
        core: [
          { id: 'ue-t1-k1', text: 'lose deals abroad over a “wrong tone” moment.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ue-t1-k2', text: 'struggle with real-world pragmatics, not grammar.', clarityDelta: 16, vibeDelta: 10 },
          { id: 'ue-t1-k3', text: 'want to learn English better, basically.', clarityDelta: 6, vibeDelta: -10 },
        ],
        closer: [
          {
            id: 'ue-t1-l1',
            text: 'We’ve already tested it with 36 Festival players.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Proof bằng số liệu pilot — “traction hint” ghi điểm lớn với giám khảo!',
          },
          {
            id: 'ue-t1-l2',
            text: 'TÒ HE turns intuition into a 20-second reflex.',
            clarityDelta: 6,
            vibeDelta: 12,
            feedbackHint: 'Giải pháp dạng “kết quả đo được” — rất sắc.',
          },
          {
            id: 'ue-t1-l3',
            text: 'We hope to learn a lot from you today.',
            clarityDelta: -4,
            vibeDelta: -20,
            feedbackHint: 'Kết bằng lời khiêm tốn cầu thị — đừng lãng phí 30 giây vàng.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Sarah Kim',
      speakerEmoji: '🇸🇬',
      locationBadge: 'Phòng Q&A · Vòng sơ loại',
      situationContext:
        'Sarah khoanh tay, liếc qua slide “metrics” của bạn — phần các bạn đang giấu nhẹm vì chưa có dữ liệu. Cô ấy hỏi thẳng:',
      npcLine: 'Straight question: what’s your churn rate after week two?',
      npcTranslation:
        'Câu hỏi thẳng: tỷ lệ người chơi bỏ sau2 tuần của các bạn là bao nhiêu?',
      culturalTrapRubric:
        'Không bịa số liệu (mất uy tín vĩnh viễn): thừa nhận khoảng trống trung thực → nêu dữ liệu ĐÃ CÓ (confidence lift4.8/5 từ36 phiên) → cam kết lấp khoảng trống trong sprint tới. Tránh “uhm, khoảng90%…” (hallucination) và tránh “we don’t know” đơn độc.',
      trapName: 'Câu hỏi dữ liệu chưa có: trung thực + pivot bằng proof',
      expectedKeywords: ["haven't measured", 'confidence', 'next sprint', '36 sessions'],
      cards: [
        {
          id: 'ue-t2-c1',
          colorTheme: 'red',
          responseText: 'Uh — 90% retention, definitely. Our engagement is very sticky.',
          vietnameseSubtext:
            'À — giữ chân90% chứ, chắn chắn rồi. Mức gắn kết của bọn em rất “dính”.',
          clarityDelta: 8,
          vibeDelta: -34,
          npcEmotion: 'shocked',
          npcReply: '90%? From a36-person pilot with no analytics stack? (Sarah ghi chú gì đó vào sổ.)',
          culturalNoteTitle: 'Bịa số liệu trước nhà đầu tư = “kill shot”',
          culturalNoteBody:
            'Nhà đầu tư chuyên nghiệp (và UET CTO) kiểm chứng số liệu trong10 giây. Một lần bịa = mất uy tín toàn bộ pitch, kể cả phần hay. Văn hóa startup phương Tây: “I don’t have that number yet, here’s what I DO know” là câu trả lời được TÔN TRỌNG hơn 90% bịa đặt.',
        },
        {
          id: 'ue-t2-c2',
          colorTheme: 'blue',
          responseText:
            'We don’t have that number yet — our pilot measured confidence lift, not retention. Next sprint we will.',
          vietnameseSubtext:
            'Chúng em chưa có con số đó — pilot của em đo mức tự tin, chưa phải retention. Sprint tới sẽ có.',
          clarityDelta: 16,
          vibeDelta: 14,
          npcEmotion: 'happy',
          npcReply: 'Fair. What did the confidence lift show?',
          culturalNoteTitle: 'Thừa nhận trung thực + redirect đúng hướng',
          culturalNoteBody:
            'Bạn đã (1) thừa nhận khoảng trống, (2) giải thích vì sao (đo thứ khác), (3) cam kết lấp. Điều thiếu: dữ liệu ĐÃ có. Redirect ngay bằng proof (“confidence4.8/5, n=36”) biến câu hỏi yếu thành cơ hội khoe kết quả.',
        },
        {
          id: 'ue-t2-c3',
          colorTheme: 'amber',
          responseText:
            'Honestly, we haven’t measured week-two churn yet —36 sessions focused on confidence lift (4.8/5). It’s our number-one metric for the24-hour sprint.',
          vietnameseSubtext:
            'Thật thà mà nói, bọn em chưa đo churn sau2 tuần —36 phiên tập trung vào mức tự tin (4.8/5). Đó là metric số một cho sprint24 giờ tới.',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply: 'Okay — honest gap, real metric, sprint plan. That’s an answer I can work with.',
          culturalNoteTitle: 'Công thức “Honest Gap → Proof → Plan”',
          culturalNoteBody:
            '(1) “Honestly” mở đầu trung thực, (2) pivot sang dữ liệu thật với context (n=36,4.8/5), (3) biến khoảng trống thành KẾ HOẠCH (24-hour sprint metric). Bạn biến câu hỏi bóc mẽ thành bằng chứng kỷ luật đo lường.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ue-t2-o1', text: 'Honestly, we haven’t measured that yet —', clarityDelta: 16, vibeDelta: 16 },
          { id: 'ue-t2-o2', text: 'That’s a fair question —', clarityDelta: 12, vibeDelta: 8 },
          { id: 'ue-t2-o3', text: 'Uh —90%, definitely.', clarityDelta: 4, vibeDelta: -36 },
        ],
        core: [
          { id: 'ue-t2-k1', text: 'our36 sessions measured confidence lift (4.8/5).', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ue-t2-k2', text: 'the pilot focused on confidence, not retention.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'ue-t2-k3', text: 'we expect strong retention overall.', clarityDelta: 4, vibeDelta: -22 },
        ],
        closer: [
          {
            id: 'ue-t2-l1',
            text: 'It’s our number-one metric for the24-hour sprint.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Biến khoảng trống thành kế hoạch đo lường — cực kỳ chuyên nghiệp!',
          },
          {
            id: 'ue-t2-l2',
            text: 'We’ll have it after the finals.',
            clarityDelta: 4,
            vibeDelta: 8,
            feedbackHint: 'Cam kết mốc thời gian — trung thực, ổn.',
          },
          {
            id: 'ue-t2-l3',
            text: 'Don’t worry, it’s definitely high.',
            clarityDelta: -6,
            vibeDelta: -28,
            feedbackHint: 'Xua lo bằng tay — tín hiệu “còn gì để giấu?”.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Sarah Kim',
      speakerEmoji: '🇸🇬',
      locationBadge: 'Phòng Q&A · Áp lực tăng dần',
      situationContext:
        'Sarah dựa lưng vào ghế, giọng sắc hơn. Đây là “stress test” quan trọng nhất vòng sơ loại — cả ban giám khảo nhìn bạn.',
      npcLine: 'Honestly? A game won’t change how people actually speak at work.',
      npcTranslation:
        'Thật thà nhé? Một trò chơi không thay đổi cách người ta thực sự nói nơi công sở đâu.',
      culturalTrapRubric:
        'Không phản kháng gay gắt (“You don’t understand our market”) và không đầu hàng (“You’re right, maybe it won’t”). Thừa nhận phần đúng của phản bác → nêu ranh giới của claim → mở ra tương lai 24h. Đây là “respectful pushback”.',
      trapName: 'Pushback tôn trọng: Thừa nhận → ranh giới → tương lai',
      expectedKeywords: ["you're right", 'alone', 'live rooms', 'pressure-tested'],
      cards: [
        {
          id: 'ue-t3-c1',
          colorTheme: 'red',
          responseText: 'You clearly don’t understand our market. Games work — ask any Gen Z.',
          vietnameseSubtext:
            'Rõ là cô không hiểu thị trường bọn em rồi. Trò chơi hiệu quả mà — hỏi bất kỳ Gen Z nào.',
          clarityDelta: 12,
          vibeDelta: -30,
          npcEmotion: 'angry',
          npcReply: 'I’ve funded six edtechs. Try again — politely.',
          culturalNoteTitle: 'Tấn công chuyên môn giám khảo = tự hại',
          culturalNoteBody:
            '“Disrespect the judge” là lỗi chết người trong pitch quốc tế. Pushback tôn trọng bắt đầu bằng “You’re right that…” — thừa nhận phần bạn ĐỒNG Ý, rồi mới vẽ ranh giới cho claim của mình. Không ai thay đổi quan điểm vì bị nói là “không hiểu”.',
        },
        {
          id: 'ue-t3-c2',
          colorTheme: 'blue',
          responseText:
            'I understand the concern, but our data shows improvement.',
          vietnameseSubtext:
            'Em hiểu lo ngại đó, nhưng dữ liệu của bọn em cho thấy cải thiện.',
          clarityDelta: 14,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Improvement in a lab setting — the office is different.',
          culturalNoteTitle: 'Đã mềm mỏng — nhưng data không trả lời đúng câu',
          culturalNoteBody:
            'Phản bác của Sarah là về TÍNH CHẤN XÁC (game ≠ reality), còn bạn trả lời về HIỆU SUẤT (có cải thiện). Trả lời đúng câu hỏi: “đúng, game một mình không đủ — đó là lý do có live rooms”. Align với lo ngại trước khi phản biện.',
        },
        {
          id: 'ue-t3-c3',
          colorTheme: 'amber',
          responseText:
            'Fair challenge — you’re right that a game alone won’t. That’s why the24-hour sprint adds live rooms where the reflex is pressure-tested with real peers.',
          vietnameseSubtext:
            'Thách thức hợp lý — đúng là trò chơi một mình thì không. Đó là lý do sprint24 giờ thêm live room, nơi phản xạ được thử nghiệm dưới áp lực với bạn bè thật.',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply: 'Now you’re pitching me the roadmap, not the toy. Tell me about the live rooms.',
          culturalNoteTitle: 'Công thức “Yes, and the roadmap”',
          culturalNoteBody:
            '(1) “Fair challenge” + “you’re right that X alone won’t” — thừa nhận chính xác ranh giới, (2) biến phản bác thành CẦU NỐI tới module sắp tới, (3) mô tả bằng hành động cụ thể. Bạn không phòng thủ sản phẩm — bạn bán TẦM NHÌN.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ue-t3-o1', text: 'Fair challenge — you’re right that a game alone won’t.', clarityDelta: 18, vibeDelta: 18 },
          { id: 'ue-t3-o2', text: 'I understand the concern —', clarityDelta: 12, vibeDelta: 6 },
          { id: 'ue-t3-o3', text: 'You don’t understand our market.', clarityDelta: 8, vibeDelta: -32 },
        ],
        core: [
          { id: 'ue-t3-k1', text: 'that’s exactly why the sprint adds live rooms.', clarityDelta: 16, vibeDelta: 14 },
          { id: 'ue-t3-k2', text: 'the game builds the reflex, peers pressure-test it.', clarityDelta: 16, vibeDelta: 10 },
          { id: 'ue-t3-k3', text: 'our data already proves you wrong.', clarityDelta: 6, vibeDelta: -26 },
        ],
        closer: [
          {
            id: 'ue-t3-l1',
            text: 'the reflex gets pressure-tested with real peers.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Mô tả bằng hành động “pressure-tested” — roadmap sống động!',
          },
          {
            id: 'ue-t3-l2',
            text: 'want to see the live-room flow?',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Chuyển phản bác thành lời mời demo — kiểm soát nhịp pitch!',
          },
          {
            id: 'ue-t3-l3',
            text: 'well, we agree to disagree.',
            clarityDelta: -4,
            vibeDelta: -22,
            feedbackHint: '“Agree to disagree” đóng cửa — nhà đầu tư đóng hồ sơ trong đầu.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'Duy “Piot”',
      speakerEmoji: '🇻🇳',
      locationBadge: 'Cầu Giao Thoa · Sau trận pitch',
      situationContext:
        'Pitch xong, Duy (UET) kéo bạn ra cầu nối. Cậu ấy hào hứng nhưng thẳng thắn về chuyện phân chia công sức trên đường tới vòng trong.',
      npcLine: 'I built the whole backend — so I should be first author on the tech writeup, yeah?',
      npcTranslation:
        'Mình build toàn bộ backend — nên mình sẽ là tác giả đầu tiên cho bài viết kỹ thuật, đúng không?',
      culturalTrapRubric:
        'Negotiate công bằng mà không mất quan hệ: (1) thừa nhận đóng góp của đối phương rõ ràng, (2) đề xuất phân chia cụ thể (tác giả tech = Duy, gameplay & culture = bạn, deck = đồng tác giả), (3) giữ tinh thần “team trước”. Tránh thái độ khoe công kiểu “No way, I did most” và tránh nhường toàn bộ (mất vị thế).',
      trapName: 'Phân chia credit đồng đội: công bằng vs. thể diện',
      expectedKeywords: ['tech writeup', 'co-authors', 'gameplay', 'deck'],
      cards: [
        {
          id: 'ue-t4-c1',
          colorTheme: 'red',
          responseText:
            'No way — I wrote the entire game design and content. I did most of the work.',
          vietnameseSubtext:
            'Không đời nào — mình viết toàn bộ thiết kế game và nội dung. Mình làm phần nhiều hơn.',
          clarityDelta: 14,
          vibeDelta: -30,
          npcEmotion: 'angry',
          npcReply: 'Most of the work? Try deploying without my backend, rồi nói chuyện.',
          culturalNoteTitle: '“Tôi làm nhiều hơn” = mởWAR credit',
          culturalNoteBody:
            'Tranh credit bằng so sánh khối lượng công việc không bao giờ kết thúc — cả hai đều có bằng chứng. Đàm phán đồng đội hiệu quả: thừa nhận đóng góp đối phương CỤ THỂ trước, rồi đề xuất phân theo KHÔNG GIAN (bài nào, deck nào), không theo công trạng.',
        },
        {
          id: 'ue-t4-c2',
          colorTheme: 'blue',
          responseText:
            'Let’s split it — co-authors on everything, fifty-fifty.',
          vietnameseSubtext:
            'Chia đôi đi — đồng tác giả mọi thứ, năm mươi-lăm mươi.',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Fifty-fifty on the tech writeup too? Hmm… okay?',
          culturalNoteTitle: 'Công bằng — nhưng “chia đều” không phải “chia đúng”',
          culturalNoteBody:
            'Chia đều nghe công bằng nhưng lại bất công với chuyên môn: bài tech do Duy viết nên CÔNG TRẠNG phải theo bài. Đúng chuẩn academic: credit theo ĐÓNG GÓP NGỮ VỤ, “co-first” cho phần chung. Cả hai đều được thấy đúng chỗ.',
        },
        {
          id: 'ue-t4-c3',
          colorTheme: 'amber',
          responseText:
            'The tech writeup is yours — no question. What if I take the gameplay & culture design doc, and we co-first the deck? Both halves show equally.',
          vietnameseSubtext:
            'Bài viết kỹ thuật là của cậu — không cần bàn. Hay để mình lo phần thiết kế gameplay & văn hóa, còn deck thì đồng tác giả đầu? Hai nửa đều thể hiện rõ ràng.',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            'Tech writeup mine, culture doc yours, deck co-first… yeah, that’s actually fair. Deal. 🤝',
          culturalNoteTitle: 'Công thức “Credit Mapping” của nhóm sáng lập',
          culturalNoteBody:
            '(1) Thừa nhận đóng góp đối phương không thương lượng (“yours — no question”), (2) claim phần của bạn với lý do quyền sở hữu, (3) đề xuất chia sẻ vùng chung (deck). Đây là mô hình “founder equity talk” — minh bạch, cụ thể, không đụng tới lòng tự trọng.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ue-t4-o1', text: 'The tech writeup is yours — no question.', clarityDelta: 18, vibeDelta: 18 },
          { id: 'ue-t4-o2', text: 'You’re right, the backend was huge.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'ue-t4-o3', text: 'No way — I did most of the work.', clarityDelta: 10, vibeDelta: -32 },
        ],
        core: [
          { id: 'ue-t4-k1', text: 'I’ll take the gameplay & culture design doc.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ue-t4-k2', text: 'let’s split credit by contribution.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'ue-t4-k3', text: 'we should just put both names on everything.', clarityDelta: 8, vibeDelta: 2 },
        ],
        closer: [
          {
            id: 'ue-t4-l1',
            text: 'and we co-first the deck — both halves show equally.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Vùng chung = đồng tác giả — credit mapping minh bạch!',
          },
          {
            id: 'ue-t4-l2',
            text: 'team before title, always.',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Câu chốt giữ lòng tự trọng cả hai — rất trưởng thành.',
          },
          {
            id: 'ue-t4-l3',
            text: 'whatever, just put my name first.',
            clarityDelta: -6,
            vibeDelta: -30,
            feedbackHint: 'Đòi danh vị trắng trợn — partnership nứt ngay sau pitch.',
          },
        ],
      },
    },
  ],
};
