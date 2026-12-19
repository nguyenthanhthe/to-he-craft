import type { CampusLandmark } from '@/types';

/**
 * Landmark 2 — Khu Công Trình Khoa Pháp (C1–C5 French Quarter)
 * Quest: Low-Context Directness vs. Politeness — FR seminar + US visiting prof.
 */
export const franceQuest: CampusLandmark = {
  id: 'khoa-phap',
  name: 'Khu Khoa Pháp (C1–C5)',
  questTitle: 'Phố Pháp Cổ: Tranh Luận Học Thuật Âu – Mỹ',
  difficulty: 'Khó nhằn',
  languageBadge: 'FR · EN',
  npcName: 'GS. Laurent Dubois',
  npcRole: 'Professeur de pragmatique — ĐH Sorbonne (visiting)',
  npcAvatarEmoji: '🇫🇷',
  accentColor: '#facc15',
  labelAnchor: [-15, 13.5, -20],
  cameraOffset: [-4, 20, 26],
  parts: [
    { pos: [-15, 4, -27], scale: [24, 8, 4], color: '#facc15' },
    { pos: [-25, 4, -20], scale: [4, 8, 14], color: '#facc15' },
    { pos: [-5, 4, -20], scale: [4, 8, 14], color: '#facc15' },
    { pos: [-15, 8.4, -27], scale: [25, 1, 5], color: '#dc2626' },
    { pos: [-25, 8.4, -20], scale: [5, 1, 15], color: '#dc2626' },
    { pos: [-5, 8.4, -20], scale: [5, 1, 15], color: '#dc2626' },
    { pos: [-15, 0.15, -20], scale: [16, 0.3, 10], color: '#334155' },
    { pos: [-14, 1.6, -16], scale: [2, 3.2, 2], color: '#16a34a' },
    { pos: [-18.5, 1.3, -15.5], scale: [1.7, 2.6, 1.7], color: '#16a34a' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'GS. Laurent Dubois',
      speakerEmoji: '🇫🇷',
      locationBadge: 'Phòng seminar C3 · Chống ồn',
      situationContext:
        'Seminar tại khu Pháp. Giáo sư Dubois đang phản biện, Jake (sinh viên Mỹ) vừa gật gù. Bây giờ ông ấy quay sang bạn, thách thức trực tiếp.',
      npcLine: 'Selon moi, la politesse japonaise est simplement une hypocrisie sociale. Vous êtes d’accord, non?',
      npcTranslation:
        'Theo tôi, sự lịch sự Nhật Bản chỉ là sự đạo đức giả xã hội. Bạn đồng ý, phải không?',
      culturalTrapRubric:
        'Tranh luận Pháp = trực diện có nghi thức: hedge (“Je ne suis pas tout à fait d’accord”) → lý do luận điểm → (tốt hơn) reframe → câu hỏi mở. Tránh “Vous avez tort” (khiếm nhã) và tránh đồng tình giả để giữ hòa khí (thiếu chính kiến).',
      trapName: 'Tranh luận Pháp: trực diện có nghi thức',
      expectedKeywords: ['je ne suis pas tout à fait', 'peut-être que', 'qu’en pensez-vous'],
      cards: [
        {
          id: 'fr-t1-c1',
          colorTheme: 'red',
          responseText: 'Vous avez tort, professeur. C’est ridicule.',
          vietnameseSubtext: 'Thầy sai rồi. Thật nực cười.',
          clarityDelta: 16,
          vibeDelta: -30,
          npcEmotion: 'angry',
          npcReply: 'Ridicule ? Monsieur, on ne parle pas comme ça dans un séminaire.',
          culturalNoteTitle: '“Vous avez tort” — câu nói đóng cửa thảo luận',
          culturalNoteBody:
            'Trong văn hóa học thuật Pháp, “Vous avez tort” thiếu vòng đệm mềm. Công thức chuẩn: Position → Disagreement hedge → Reason → Question. Người Pháp đánh giá “esprit” (trí tuệ) qua cách bạn THÁCH THỨC, không qua cách bạn thắng.',
        },
        {
          id: 'fr-t1-c2',
          colorTheme: 'blue',
          responseText: 'Je ne suis pas tout à fait d’accord avec votre analyse, professeur.',
          vietnameseSubtext: 'Em không hoàn toàn đồng ý với phân tích của thầy.',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Ah ? Expliquez-vous — je vous écoute.',
          culturalNoteTitle: 'Mở đầu đúng chuẩn — còn thiếu lý do',
          culturalNoteBody:
            '“Je ne suis pas tout à fait d’accord” chính là cửa ngõ của tranh luận Pháp: đủ trực diện để có chính kiến, đủ lịch sự để giữ quan hệ. Bổ sung một lý do (“parce que…”) và một câu hỏi mở, bạn chuyển từ “người phản đối” thành “người đối thoại”.',
        },
        {
          id: 'fr-t1-c3',
          colorTheme: 'amber',
          responseText:
            'Je ne suis pas tout à fait d’accord — je me demande si l’hypocrisie n’est pas plutôt une pudeur culturelle. Et vous, Jake, qu’en pensez-vous ?',
          vietnameseSubtext:
            'Em không hoàn toàn đồng ý — em tự hỏi đó có phải là sự e dè văn hóa thay vì đạo đức giả không. Jake, ý cậu sao?',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Une pudeur… intéressant ! Jake, votre avis ?',
          culturalNoteTitle: 'Công thức tranh luận 4 bước kiểu Pháp',
          culturalNoteBody:
            'Hedge (không hoàn toàn đồng ý) → Reason (lý do có luận điểm) → Reframe (đổi góc nhìn: “pudeur” thay vì “hypocrisie”) → Redirect (mời người khác). Đây là “élégance intellectuelle” — người Pháp nhớ bạn vì cách bạn nghĩ.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'fr-t1-o1', text: 'Je ne suis pas tout à fait d’accord…', clarityDelta: 14, vibeDelta: 14 },
          { id: 'fr-t1-o2', text: 'Pardon, mais…', clarityDelta: 8, vibeDelta: -2 },
          { id: 'fr-t1-o3', text: 'Vous avez tort.', clarityDelta: 10, vibeDelta: -32 },
        ],
        core: [
          { id: 'fr-t1-k1', text: '…car la politesse peut venir de la pudeur.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'fr-t1-k2', text: '…votre analyse est intéressante, mais incomplète.', clarityDelta: 10, vibeDelta: 4 },
          { id: 'fr-t1-k3', text: '…je ne suis pas d’accord, point.', clarityDelta: 6, vibeDelta: -20 },
        ],
        closer: [
          {
            id: 'fr-t1-l1',
            text: 'Qu’en pensez-vous, Jake ?',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Mời người thứ ba vào cuộc — rất “séminaire”!',
          },
          {
            id: 'fr-t1-l2',
            text: 'N’est-ce pas une question de pudeur ?',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Câu hỏi mở giữ nhịp thảo luận. Tuyệt vời!',
          },
          {
            id: 'fr-t1-l3',
            text: 'Voilà. C’est comme ça.',
            clarityDelta: -4,
            vibeDelta: -22,
            feedbackHint: 'Kết thúc kiểu “thắng rồi” — làm đứt gãy mạch thảo luận.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'GS. Laurent Dubois',
      speakerEmoji: '🇫🇷',
      locationBadge: 'Hội trường Vũ Đình Liên · Sau bài thuyết trình',
      situationContext:
        'Giáo sư Dubois trả bài thuyết trình của bạn, giọng không giấu nổi thất vọng. Cả lớp im bặt, Jake nhìn bạn thương cảm.',
      npcLine: 'Votre travail… honnêtement, il manque de rigueur. C’est décevant pour un étudiant d’Festival.',
      npcTranslation:
        'Bài của bạn… thành thật mà nói, nó thiếu sự chặt chẽ. Thất vọng cho một sinh viên Festival.',
      culturalTrapRubric:
        'Tiếp thu chỉ trích mà không tự hạ thấp hay phòng ngự: (1) cảm ơn/công nhận điểm hợp lý, (2) hỏi cụ thể điểm nào cần sửa, (3) cam kết hành động có thời hạn. Tránh biện minh dài dòng, tránh xin lỗi triền miên, tránh im lặng.',
      trapName: 'Tiếp thu phản biện Pháp: không bào chữa, không quỵ lụy',
      expectedKeywords: ['merci', 'pourriez-vous', 'je vais reprendre'],
      cards: [
        {
          id: 'fr-t2-c1',
          colorTheme: 'red',
          responseText: 'Mais j’ai passé deux semaines dessus ! C’est injuste !',
          vietnameseSubtext: 'Nhưng em đã mất hai tuần cho nó! Bất công thật!',
          clarityDelta: 10,
          vibeDelta: -28,
          npcEmotion: 'angry',
          npcReply: 'Deux semaines… et alors ? La qualité n’est pas une question de temps.',
          culturalNoteTitle: 'Biện minh = đóng lại kênh phản hồi',
          culturalNoteBody:
            'Khi nhận phản biện, “nhưng tôi đã làm X” biến cuộc trò chuyện sang phòng thủ. Nhà học thuật Pháp coi việc biện minh trước khi hiểu là thiếu “maturité”. Hãy nuốt phản hồi, hỏi lại cho rõ, rồi chứng minh bằng bài sửa.',
        },
        {
          id: 'fr-t2-c2',
          colorTheme: 'blue',
          responseText: 'Merci, professeur. Pourriez-vous me dire quelle partie manque de rigueur ?',
          vietnameseSubtext:
            'Cảm ơn thầy. Thầy có thể cho em biết phần nào thiếu chặt chẽ không ạ?',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'La méthodologie, surtout. Reprenez-la.',
          culturalNoteTitle: 'Đúng quy trình — thiếu cam kết',
          culturalNoteBody:
            'Bạn đã cảm ơn + hỏi cụ thể — đạt 80%. Bước cuối: cam kết có thời hạn (“Je reprends la méthodologie ce week-end”) cho thấy bạn biến phản biện thành hành động — phẩm chất nhà tuyển dụng Pháp tìm ở “les profils sérieux”.',
        },
        {
          id: 'fr-t2-c3',
          colorTheme: 'amber',
          responseText:
            'Merci pour votre franchise. Je vais reprendre la méthodologie ce week-end — pourriez-vous relire l’introduction lundi prochain ?',
          vietnameseSubtext:
            'Cảm ơn thầy vì sự thẳng thắn. Em sẽ làm lại phần methodology cuối tuần — thầy có thể đọc lại phần mở đầu tuần sau không ạ?',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Volontiers. Votre franchise me plaît — à lundi.',
          culturalNoteTitle: '“Recevoir → Reformuler → Relancer”',
          culturalNoteBody:
            'Cảm ơn sự thẳng thắn → xác định đúng việc cần làm (methodology) → mời phản hồi vòng hai với mốc thời gian. Bạn biến một phán quyết tiêu cực thành “plan d’action” — chính là savoir-faire trong mắt người Pháp.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'fr-t2-o1', text: 'Merci pour votre franchise.', clarityDelta: 14, vibeDelta: 14 },
          { id: 'fr-t2-o2', text: 'Je suis désolé, professeur.', clarityDelta: 8, vibeDelta: -4 },
          { id: 'fr-t2-o3', text: 'Mais j’ai travaillé dessus !', clarityDelta: 6, vibeDelta: -28 },
        ],
        core: [
          { id: 'fr-t2-k1', text: 'Je vais reprendre la méthodologie.', clarityDelta: 16, vibeDelta: 10 },
          { id: 'fr-t2-k2', text: 'Pourriez-vous m’indiquer les points faibles ?', clarityDelta: 14, vibeDelta: 8 },
          { id: 'fr-t2-k3', text: 'C’est très dur à entendre.', clarityDelta: 4, vibeDelta: -14 },
        ],
        closer: [
          {
            id: 'fr-t2-l1',
            text: 'Pourriez-vous relire lundi prochain ?',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Cam kết + mời vòng phản hồi = rất chuyên nghiệp!',
          },
          {
            id: 'fr-t2-l2',
            text: 'Je comprends. Merci.',
            clarityDelta: 4,
            vibeDelta: 8,
            feedbackHint: 'Tiếp thu điềm tĩnh — ổn, nhưng chưa có kế hoạch.',
          },
          {
            id: 'fr-t2-l3',
            text: 'Bon, soit. C’est comme ça.',
            clarityDelta: -4,
            vibeDelta: -20,
            feedbackHint: 'Bỏ cuộc ngầm — “c’est comme ça” tỏ thái độ hằn học.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Jake (ĐH Berkeley)',
      speakerEmoji: '🇺🇸',
      locationBadge: 'Phòng seminar C3 · Tranh luận nảy lửa',
      situationContext:
        'Jake và Giáo sư Dubois nói chồng lên nhau, không ai nhường ai. Bạn có phản biện quan trọng nhưng cuộc tranh luận đang áp đảo.',
      npcLine: '[Jake] — non non, écoutez, ce que je veux dire, c’est que…',
      npcTranslation:
        '[Jake] — không không, nghe này, điều tôi muốn nói là… (nói chồng lên, không ai nhường ai)',
      culturalTrapRubric:
        'Xin vào cuộc tranh luận bằng nghi thức xin phép (Puis-je me permettre / Excusez-moi d’interrompre) + tóm tắt lập trường nhanh. Tránh nói to hơn (cuộc đua âm lượng) và tránh im lặng chờ tới lượt (mất lượt vĩnh viễn).',
      trapName: 'Xin phép chen vào tranh luận Pháp',
      expectedKeywords: ['puis-je me permettre', 'en un mot', 'pour faire court'],
      cards: [
        {
          id: 'fr-t3-c1',
          colorTheme: 'red',
          responseText: '[Nói to hơn cả hai] ATTENDEZ ! Moi aussi j’ai un avis !',
          vietnameseSubtext: '[Nói to hơn] CHỜ ĐÃ! Tôi cũng có ý kiến!',
          clarityDelta: 8,
          vibeDelta: -30,
          npcEmotion: 'angry',
          npcReply: 'On vous entend — mais on n’interrompt pas comme ça.',
          culturalNoteTitle: 'Cuộc đua âm lượng = mất tư cách tham gia',
          culturalNoteBody:
            'Trong seminar Pháp, “prendre la parole” (lấy quyền phát ngôn) phải qua nghi thức: giơ tay + xin phép (“Puis-je…”). Nói to hơn bị coi là “manquer de classe” — mất điểm ngay cả khi lập luận của bạn đúng.',
        },
        {
          id: 'fr-t3-c2',
          colorTheme: 'blue',
          responseText:
            '[Nhẹ nhàng] Excusez-moi d’interrompre… je crois qu’on parle du même problème.',
          vietnameseSubtext:
            '[Nhẹ nhàng] Xin lỗi đã ngắt lời… em nghĩ mình đang nói cùng một vấn đề.',
          clarityDelta: 15,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Ah, excusez-vous — continuez.',
          culturalNoteTitle: 'Xin phép đúng — thiếu “hook”',
          culturalNoteBody:
            '“Excusez-moi d’interrompre” mở cánh cửa. Để giữ quyền nói, bạn cần một “hook” — câu tóm tắt lập trường trong 5 giây (“en un mot, je pense que…”). Người Pháp nhanh chóng mất kiên nhẫn nếu bạn xin phép rồi dài dòng.',
        },
        {
          id: 'fr-t3-c3',
          colorTheme: 'amber',
          responseText:
            '[Giơ tay, rõ ràng] Puis-je me permettre ? En un mot : les deux approches se complètent.',
          vietnameseSubtext:
            '[Giơ tay] Em xin phép được nói nhé? Tóm lại: hai cách tiếp cận bổ sung cho nhau.',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Volontiers — en un mot, très bien. Allez-y.',
          culturalNoteTitle: 'Nghi thức “take the floor” hoàn chỉnh',
          culturalNoteBody:
            'Giơ tay (tín hiệu thị giác) + “Puis-je me permetter?” (xin phép) + “En un mot” (cam kết ngắn) + lập trường rõ. Bạn không chỉ nói — bạn CHỦ ĐỘNG điều phối cuộc tranh luận.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'fr-t3-o1', text: 'Puis-je me permettre ?', clarityDelta: 14, vibeDelta: 14 },
          { id: 'fr-t3-o2', text: 'Excusez-moi d’interrompre…', clarityDelta: 12, vibeDelta: 8 },
          { id: 'fr-t3-o3', text: '[Nói to hơn cả hai]', clarityDelta: 4, vibeDelta: -34 },
        ],
        core: [
          { id: 'fr-t3-k1', text: 'En un mot : les deux se complètent.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'fr-t3-k2', text: 'Je crois qu’on parle du même problème.', clarityDelta: 12, vibeDelta: 8 },
          { id: 'fr-t3-k3', text: 'Attendez, j’ai un avis !', clarityDelta: 6, vibeDelta: -18 },
        ],
        closer: [
          {
            id: 'fr-t3-l1',
            text: 'Qu’en pensez-vous, professeur ?',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Trả lại quyền điều phối cho giáo sư — rất khéo!',
          },
          {
            id: 'fr-t3-l2',
            text: 'Voilà mon point.',
            clarityDelta: 2,
            vibeDelta: 4,
            feedbackHint: 'Khép lại gọn gàng, nhưng chưa mời phản hồi.',
          },
          {
            id: 'fr-t3-l3',
            text: 'C’est moi qui décide, non ?',
            clarityDelta: -4,
            vibeDelta: -26,
            feedbackHint: 'Tự phong quyền điều khiển — thái độ ngạo mạn.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'GS. Karen Miller',
      speakerEmoji: '🇺🇸',
      locationBadge: 'Phòng đọc C1 · Giờ văn bản',
      situationContext:
        'Giáo sư Karen Miller (ĐH Berkeley, visiting) đọc phần mở đầu bài báo của bạn. Giọng Mỹ trực diện, không vòng vo — cô ấy đang chờ phản ứng professional của bạn.',
      npcLine: 'Straight talk, Minh: your intro is weak. I wouldn’t fund this as it stands.',
      npcTranslation:
        'Nói thẳng nhé Minh: phần mở đầu của em yếu. Với tình trạng này, tôi sẽ không cấp kinh phí.',
      culturalTrapRubric:
        'Phong cách Mỹ low-context: đáp thẳng vào nội dung (không xin lỗi dài dòng), làm rõ yêu cầu tiếp theo, thể hiện thái độ hợp tác + cam kết. Tránh over-apologize (“I’m terrible”) và tránh giận giữ.',
      trapName: 'Phản hồi kiểu Mỹ: thẳng nhưng không xa cách',
      expectedKeywords: ['fair enough', 'what would you', 'I’ll have'],
      cards: [
        {
          id: 'fr-t4-c1',
          colorTheme: 'red',
          responseText: 'I’m so sorry… I know I’m terrible at this. I’ll redo everything.',
          vietnameseSubtext:
            'Em xin lỗi… em biết mình dở cái này. Em sẽ làm lại tất cả.',
          clarityDelta: 10,
          vibeDelta: -24,
          npcEmotion: 'awkward',
          npcReply: 'Whoa, no — I didn’t say you’re terrible. I said the intro.',
          culturalNoteTitle: 'Xin lỗi triền miên = tự hạ thấp năng lực',
          culturalNoteBody:
            'Văn hóa phản hồi Mỹ coi việc biến critique (chỉ trích công việc) thành self-attack (tự tấn công bản thân) là over-apologizing. Người Mỹ hiểu: nhận xét về BÀI VIẾT, không phải về BẠN. Tách “work” khỏi “self” và phản hồi vào đúng vấn đề được nêu.',
        },
        {
          id: 'fr-t4-c2',
          colorTheme: 'blue',
          responseText: 'Fair enough. What would you change first?',
          vietnameseSubtext: 'Hợp lý thôi. Cô sẽ thay đổi điều gì trước?',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'The hook. Your first paragraph needs a reason to care.',
          culturalNoteTitle: 'Nhận + hỏi đúng câu — thiếu cam kết',
          culturalNoteBody:
            '“Fair enough” chấp nhận phản hồi mà không quỳ gối; “What would you change first?” dịch chỉ trích thành hành động. Thêm cam kết thời gian (“I’ll have a new draft by Friday”) là bạn đạt chuẩn professional American feedback culture.',
        },
        {
          id: 'fr-t4-c3',
          colorTheme: 'amber',
          responseText:
            'Fair enough — the intro doesn’t earn attention yet. What would you change first? I’ll have a tighter draft by Friday.',
          vietnameseSubtext:
            'Hợp lý — phần mở đầu chưa đáng để người ta chú ý. Cô sẽ đổi gì trước? Em sẽ có bản nháp chặt hơn vào thứ Sáu.',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Now you’re thinking like a PI. Friday, then — send me two versions.',
          culturalNoteTitle: 'Công thức American Straight-Talk',
          culturalNoteBody:
            '(1) “Fair enough” — không phòng thủ; (2) tự chẩn đoán vấn đề (cho thấy bạn đã hiểu); (3) hỏi chuyên gia; (4) cam kết có hạn. Đây là “feedback loop” chuẩn startup Mỹ: critique → insight → action → deadline.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'fr-t4-o1', text: 'Fair enough.', clarityDelta: 14, vibeDelta: 12 },
          { id: 'fr-t4-o2', text: 'I’m sorry, I’ll try harder.', clarityDelta: 8, vibeDelta: -16 },
          { id: 'fr-t4-o3', text: 'But I worked on it for two weeks!', clarityDelta: 6, vibeDelta: -26 },
        ],
        core: [
          { id: 'fr-t4-k1', text: 'What would you change first?', clarityDelta: 14, vibeDelta: 10 },
          { id: 'fr-t4-k2', text: 'The intro doesn’t earn attention yet.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'fr-t4-k3', text: 'I’ll redo everything from scratch.', clarityDelta: 8, vibeDelta: -8 },
        ],
        closer: [
          {
            id: 'fr-t4-l1',
            text: 'I’ll have a tighter draft by Friday.',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Cam kết + deadline = chuẩn chuyên nghiệp Mỹ!',
          },
          {
            id: 'fr-t4-l2',
            text: 'Thanks for the straight talk.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Cảm ơn sự thẳng thắn — xây dựng văn hóa phản hồi.',
          },
          {
            id: 'fr-t4-l3',
            text: 'Sorry again… I’m really bad at this.',
            clarityDelta: -4,
            vibeDelta: -22,
            feedbackHint: 'Xin lỗi lần thứ hai — tự hạ thấp, làm chùng cuộc hội thoại.',
          },
        ],
      },
    },
  ],
};
