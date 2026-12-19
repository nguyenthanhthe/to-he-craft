import type { CampusLandmark } from '@/types';

/**
 * Khoa Ngôn ngữ & Văn hóa Nga Festival — ĐH Tổng hợp Moscow (MGU) × Festival
 * Quest: Xưng hô Ты/Вы + Имя-Отчество, phản biện lịch sự, từ chối lời mời trà ấm áp & chốt biên bản C1.
 */
export const russiaQuest: CampusLandmark = {
  id: 'ru-academic-moscow',
  name: 'Khoa Ngôn ngữ & Văn hóa Nga · Festival',
  questTitle: 'Hội thảo Moscow – Festival: Sắc thái Xưng hô & Phản biện Học thuật Nga',
  difficulty: 'Khó nhằn',
  languageBadge: 'RU · Русский',
  npcName: 'GS. Elena Sergeyevna',
  npcRole: 'Giáo sư Ngôn ngữ học — ĐH Tổng hợp Moscow (MGU) × Festival',
  npcAvatarEmoji: 'RU',
  accentColor: '#4338CA',
  labelAnchor: [12, 11, -14],
  cameraOffset: [14, 18, 22],
  parts: [
    { pos: [12, 4, -14], scale: [18, 8, 12], color: '#F8FAFC' },
    { pos: [12, 8.6, -14], scale: [19, 1.2, 13], color: '#4338CA' },
    { pos: [12, 10.6, -14], scale: [7, 2.8, 7], color: '#E11D48' },
    { pos: [12, 0.2, -7], scale: [6, 0.4, 4], color: '#64748B' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'GS. Elena Sergeyevna',
      speakerEmoji: 'RU',
      locationBadge: 'Phòng Hội thảo Khoa Nga · B2 Festival',
      situationContext:
        'Giáo sư Elena Sergeyevna Morozova (khách mời từ ĐH Tổng hợp Moscow) vừa bước vào phòng seminar trước giờ khai mạc. Bà mỉm cười chào và hỏi tên gọi để trao đổi bài tham luận ngữ dụng học của bạn.',
      npcLine:
        'Здравствуйте! Вы студент из УЛИС, который готовит доклад по прагматике? Как я могу к вам обращаться?',
      npcTranslation:
        'Xin chào! Em là sinh viên Festival chuẩn bị bài tham luận về ngữ dụng học phải không? Tôi có thể xưng hô với em thế nào cho tiện?',
      culturalTrapRubric:
        'Trong môi trường học thuật Nga, bắt buộc dùng đại từ kính trọng «Вы» (không dùng «ты») và gọi đúng cấu trúc Tên + Tên đệm theo cha (Имя + Отчество: «Елена Сергеевна»). Tránh gọi trống tên riêng «Елена» hay nói kiểu bạn bè «Привет / ты».',
      trapName: 'Xưng hô Ты vs. Вы & Quy tắc Tên + Отчество',
      expectedKeywords: ['Елена Сергеевна', 'Вы', 'Здравствуйте', 'очень приятно'],
      parryExamples: [
        'Здравствуйте, Елена Сергеевна! Очень приятно с вами познакомиться. Пожалуйста, обращайтесь ко мне на «вы» и по имени — Минь.',
        'Здравствуйте, уважаемая Елена Сергеевна! Да, это я готовлю доклад. Можете называть меня просто Минь, мне очень приятно работать с вами.',
        'Добрый день, Елена Сергеевна! Рад знакомству с вами — меня зовут Минь, и я с радостью поделюсь нашими материалами.',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'ru-t1-c1',
          colorTheme: 'red',
          responseText: 'Привет, Елена! Да, это я! Ты можешь звать меня просто Минь.',
          vietnameseSubtext:
            'Chào Elena nhé! Đúng là mình đây! Cậu cứ gọi mình là Minh cho gọn.',
          clarityDelta: 12,
          vibeDelta: -32,
          npcEmotion: 'shocked',
          npcReply:
            'Ох… простите, в академической беседе я всё же предпочту обращаться на «вы». (Giáo sư thoáng sững lại trước cách xưng hô quá suồng sã.)',
          culturalNoteTitle: 'Phá vỡ quy tắc «Вы» và bỏ qua Отчество',
          culturalNoteBody:
            'Trong văn hóa Nga, «Привет» + gọi tên trống «Елена» + dùng «ты» với giáo sư lần đầu gặp bị xem là mất chuẩn mực nghiêm trọng. Khi giao tiếp với giảng viên hay người lớn tuổi hơn, cặp «Вы» và Tên + Отчество («Елена Сергеевна») là nền tảng của sự tôn trọng.',
        },
        {
          id: 'ru-t1-c2',
          colorTheme: 'blue',
          responseText:
            'Здравствуйте, профессор! Я студент УЛИС Минь. Рад познакомиться с вами.',
          vietnameseSubtext:
            'Chào Giáo sư ạ! Em là sinh viên Festival Minh. Rất vui được làm quen với cô.',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply:
            'Здравствуйте, Минь. Приятно познакомиться — можно просто Елена Сергеевна.',
          culturalNoteTitle: 'Đúng «Вы» lịch sự — nâng tầm khi gọi đúng Отчество',
          culturalNoteBody:
            'Bạn đã dùng đúng «Здравствуйте» và «с вами» (dạng cách của Вы). Tuy nhiên, trong tiếng Nga, gọi kèm chức danh «профессор» nghe hơi xa cách; gọi trực tiếp bằng Tên + Tên đệm («Елена Сергеевна») vừa chuẩn mực vừa ấm áp.',
        },
        {
          id: 'ru-t1-c3',
          colorTheme: 'amber',
          responseText:
            'Здравствуйте, Елена Сергеевна! Очень приятно с вами познакомиться. Меня зовут Минь — к вашим услугам по нашему докладу.',
          vietnameseSubtext:
            'Kính chào cô Elena Sergeyevna ạ! Em rất hân hạnh được làm quen với cô. Tên em là Minh — em rất sẵn sàng trao đổi về bài tham luận.',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            'Здравствуйте, Минь! Очень приятно — сразу видно прекрасную школу русского языка в УЛИС.',
          culturalNoteTitle: 'Chuẩn mực Nga: «Здравствуйте + Имя-Отчество + Вы»',
          culturalNoteBody:
            'Gọi trọn vẹn «Елена Сергеевна» ngay từ câu mở đầu kết hợp đại từ kính trọng «с вами» cho thấy sự am hiểu sâu sắc văn hóa giao tiếp học thuật Nga. Đây là tín hiệu khiến giảng viên Moscow cảm thấy được trân trọng ngay lập tức.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ru-t1-o1', text: 'Здравствуйте, Елена Сергеевна!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'ru-t1-o2', text: 'Добрый день, профессор!', clarityDelta: 12, vibeDelta: 6 },
          { id: 'ru-t1-o3', text: 'Привет, Елена!', clarityDelta: 6, vibeDelta: -30 },
        ],
        core: [
          { id: 'ru-t1-k1', text: 'Очень приятно с вами познакомиться — я Минь из УЛИС.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ru-t1-k2', text: 'Да, я готовлю этот доклад по прагматике.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'ru-t1-k3', text: 'Давай перейдём сразу на «ты», так проще.', clarityDelta: 4, vibeDelta: -26 },
        ],
        closer: [
          {
            id: 'ru-t1-l1',
            text: 'Буду рад услышать ваши рекомендации.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Giữ trọn kính ngữ Вы và thái độ cầu thị học thuật — xuất sắc!',
          },
          {
            id: 'ru-t1-l2',
            text: 'Можно называть меня просто Минь.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Gọn gàng, lịch sự và dễ nhớ cho đối phương.',
          },
          {
            id: 'ru-t1-l3',
            text: 'Ну ладно, начнём без формальностей.',
            clarityDelta: -4,
            vibeDelta: -22,
            feedbackHint: 'Tự ý bỏ nghi thức xưng hô khiến không khí mất trang trọng.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'GS. Elena Sergeyevna',
      speakerEmoji: 'RU',
      locationBadge: 'Phòng Hội thảo Khoa Nga · Phiên Phản biện',
      situationContext:
        'Trong phần trình bày về ngữ dụng học liên văn hóa, Giáo sư Elena Sergeyevna đưa ra một nhận định khá mạnh về thói quen dịch cụm từ xã giao tiếng Việt sang tiếng Nga và quay sang mời cả hội trường đặt câu hỏi phản biện.',
      npcLine:
        'В русской академической традиции мы ценим чёткую аргументацию. У вас есть вопросы или возражения по моему тезису?',
      npcTranslation:
        'Trong truyền thống học thuật Nga, chúng tôi trân trọng lập luận sắc bén. Các bạn có câu hỏi hay ý kiến phản biện nào về luận điểm của tôi không?',
      culturalTrapRubric:
        'Phản biện học thuật Nga vừa thẳng thắn về nội dung vừa giữ kính trọng qua các lớp đệm xin phép: «Извините, пожалуйста», «Не могли бы вы уточнить…», «Позвольте задать вопрос…». Tránh công kích cá nhân («Ваш тезис ошибочный!») hoặc im lặng thiếu lập trường.',
      trapName: 'Xin phép đặt câu hỏi phản biện (Извините, пожалуйста / Не могли бы вы…)',
      expectedKeywords: ['Извините, пожалуйста', 'Не могли бы вы', 'позвольте', 'уточнить'],
      parryExamples: [
        'Извините, пожалуйста, Елена Сергеевна. Не могли бы вы уточнить этот момент с учётом вьетнамского контекста? Позвольте привести один пример.',
        'Позвольте поблагодарить вас за яркий доклад! Не могли бы вы пояснить, как эта модель работает в разговорной речи студентов?',
        'Извините, пожалуйста, можно задать уточняющий вопрос? Мне кажется, здесь важен оттенок вежливости во вьетнамском языке.',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'ru-t2-c1',
          colorTheme: 'red',
          responseText:
            'Ваш тезис полностью ошибочный! Вы совсем не учли вьетнамские данные.',
          vietnameseSubtext:
            'Luận điểm của cô hoàn toàn sai rồi! Cô chẳng tính đến dữ liệu tiếng Việt gì cả.',
          clarityDelta: 14,
          vibeDelta: -30,
          npcEmotion: 'angry',
          npcReply:
            '«Полностью ошибочный» — слишком категоричное заявление, коллега. Давайте говорить аргументированно и сдержанно.',
          culturalNoteTitle: 'Phản biện trực diện quá gắt = Mất điểm khoa học',
          culturalNoteBody:
            'Dù học giả Nga đánh giá cao tranh luận thẳng thắn, việc phủ nhận tuyệt đối («полностью ошибочный») mà không có lớp đệm xin phép bị xem là thiếu văn hóa đối thoại (культура дискуссии). Hãy chuyển sang động từ mềm như «уточнить» (làm rõ) hoặc «рассмотреть» (xem xét thêm).',
        },
        {
          id: 'ru-t2-c2',
          colorTheme: 'blue',
          responseText:
            'Елена Сергеевна, у меня есть вопрос: почему вы не включили этот контекст?',
          vietnameseSubtext:
            'Cô Elena Sergeyevna, em có câu hỏi: tại sao cô không đưa ngữ cảnh này vào ạ?',
          clarityDelta: 16,
          vibeDelta: 10,
          npcEmotion: 'neutral',
          npcReply:
            'Хороший вопрос по сути, хотя сформулирован он немного прямолинейно.',
          culturalNoteTitle: 'Đúng trọng tâm — cần thêm lớp đệm «Не могли бы вы…»',
          culturalNoteBody:
            'Câu hỏi đúng hướng nhưng «почему вы не…» nghe giống chất vấn. Thêm «Извините, пожалуйста» và «Не могли бы вы пояснить…» giúp đối phương mở lòng đón nhận góc nhìn mới từ bạn.',
        },
        {
          id: 'ru-t2-c3',
          colorTheme: 'amber',
          responseText:
            'Извините, пожалуйста, Елена Сергеевна. Позвольте уточнить один аспект: не могли бы вы прокомментировать, как меняется оттенок при обращении к старшим во вьетнамской среде?',
          vietnameseSubtext:
            'Xin lỗi cô Elena Sergeyevna ạ. Xin phép cô cho em hỏi rõ một khía cạnh: cô có thể bình luận thêm sắc thái này thay đổi ra sao khi xưng hô với người lớn tuổi ở Việt Nam không ạ?',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            'Прекрасное уточнение! Именно этот сопоставительный нюанс украсит нашу общую статью.',
          culturalNoteTitle: 'Nghệ thuật phản biện Nga: Mềm nghi thức, sắc lập luận',
          culturalNoteBody:
            'Chuỗi «Извините, пожалуйста» → «Позвольте уточнить» → «Не могли бы вы…» giữ thể diện tối đa cho diễn giả đồng thời đưa dữ liệu phản biện sắc sảo vào bàn thảo luận.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ru-t2-o1', text: 'Извините, пожалуйста, Елена Сергеевна,', clarityDelta: 16, vibeDelta: 16 },
          { id: 'ru-t2-o2', text: 'Позвольте задать небольшой вопрос:', clarityDelta: 14, vibeDelta: 10 },
          { id: 'ru-t2-o3', text: 'Ваш тезис абсолютно неверный!', clarityDelta: 8, vibeDelta: -30 },
        ],
        core: [
          { id: 'ru-t2-k1', text: 'не могли бы вы уточнить этот нюанс в контексте диалога?', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ru-t2-k2', text: 'как эта модель учитывает культурную дистанцию?', clarityDelta: 14, vibeDelta: 8 },
          { id: 'ru-t2-k3', text: 'почему вы проигнорировали все наши примеры?', clarityDelta: 6, vibeDelta: -22 },
        ],
        closer: [
          {
            id: 'ru-t2-l1',
            text: 'Буду признателен за ваше мнение.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Kết câu trang trọng kiểu Nga — nâng tầm cuộc trao đổi học thuật.',
          },
          {
            id: 'ru-t2-l2',
            text: 'Это очень важно для нашей совместной работы.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Nhấn mạnh mục tiêu hợp tác chung — khéo léo và tích cực.',
          },
          {
            id: 'ru-t2-l3',
            text: 'Надеюсь, вы сами видите ошибку.',
            clarityDelta: -6,
            vibeDelta: -26,
            feedbackHint: 'Quy kết lỗi cho giáo sư — đóng sập tinh thần hợp tác.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'GS. Elena Sergeyevna',
      speakerEmoji: 'RU',
      locationBadge: 'Sảnh Tầng 1 Khoa Nga · Sau giờ Seminar',
      situationContext:
        'Buổi hội thảo kết thúc thành công tốt đẹp. Theo truyền thống hiếu khách nồng hậu của người Nga, Giáo sư Elena Sergeyevna nhiệt tình mời bạn đi uống trà và ăn bánh pirogi cùng đoàn giảng viên thêm một tiếng nữa, nhưng bạn có lịch thi kiểm tra của lớp ngay sau đó 15 phút.',
      npcLine:
        'После семинара мы с коллегами идём пить чай с пирогами и обсуждать проект ещё час. Пойдёте с нами?',
      npcTranslation:
        'Sau hội thảo, tôi và các đồng nghiệp đi uống trà ăn bánh pirogi và bàn thêm về dự án khoảng một tiếng. Em đi cùng chúng tôi nhé?',
      culturalTrapRubric:
        'Văn hóa hiếu khách Nga (гостеприимство) coi lời mời uống trà là cử chỉ thân tình đặc biệt. Khi từ chối: (1) cảm ơn nồng hậu tấm lòng mời («Спасибо за такое тёплое приглашение»), (2) nêu lý do khách quan không thể tránh («К сожалению, у меня сейчас экзамен»), (3) hẹn chắc chắn một dịp khác («с удовольствием в следующий раз»). Tránh từ chối cộc lốc «Нет, я занят».',
      trapName: 'Từ chối lời mời uống trà mà giữ trọn sự nồng hậu Nga',
      expectedKeywords: ['Спасибо за приглашение', 'К сожалению', 'с удовольствием', 'в следующий раз'],
      parryExamples: [
        'Большое спасибо за такое тёплое приглашение, Елена Сергеевна! К сожалению, через пятнадцать минут у меня зачёт, но в следующий раз я с удовольствием присоединюсь к чаепитию!',
        'От всей души благодарю за приглашение! Очень жаль, что сейчас мне нужно бежать на контрольную работу, но я с радостью выпью с вами чаю на следующей встрече.',
        'Спасибо огромное за приглашение, мне правда очень приятно! К сожалению, сегодня у меня обязательная пара, давайте обязательно соберёмся в следующий раз.',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'ru-t3-c1',
          colorTheme: 'red',
          responseText: 'Нет, я не пойду. У меня нет времени на чай, у меня свои дела.',
          vietnameseSubtext:
            'Không, em không đi đâu. Em không có thời gian uống trà, em có việc riêng rồi.',
          clarityDelta: 12,
          vibeDelta: -30,
          npcEmotion: 'awkward',
          npcReply:
            'А… понятно. Ну что ж, тогда до свидания. (Nụ cười hiếu khách trên gương mặt cô chợt khựng lại vì câu từ chối lạnh băng.)',
          culturalNoteTitle: 'Từ chối cụt lủn làm tổn thương lòng hiếu khách Nga',
          culturalNoteBody:
            'Trong văn hóa Nga, «пить чай» không chỉ là uống trà mà là lời mở lòng kết nối. Trả lời «Нет, у меня свои дела» bị cảm nhận là từ chối tình cảm. Người Nga luôn đệm lòng biết ơn và bày tỏ sự tiếc nuối chân thành khi lỡ hẹn.',
        },
        {
          id: 'ru-t3-c2',
          colorTheme: 'blue',
          responseText:
            'Извините, Елена Сергеевна, к сожалению, я сейчас не смогу — у меня зачёт.',
          vietnameseSubtext:
            'Xin lỗi cô Elena Sergeyevna, rất tiếc bây giờ em không đi được — em có bài kiểm tra ạ.',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply:
            'Ничего страшного, учёба прежде всего! Удачи вам на зачёте.',
          culturalNoteTitle: 'Lịch sự rõ lý do — thêm nhiệt tình hẹn lại sẽ trọn vẹn',
          culturalNoteBody:
            'Bạn đã biết dùng «к сожалению» và nêu lý do chính đáng (зачёт). Bổ sung lời cảm ơn vì lời mời («Спасибо за приглашение») và nhấn mạnh mong muốn tham gia lần sau («в следующий раз с удовольствием») giúp giữ trọn hơi ấm hiếu khách kiểu Nga.',
        },
        {
          id: 'ru-t3-c3',
          colorTheme: 'amber',
          responseText:
            'Большое спасибо за такое тёплое приглашение, Елена Сергеевна! К сожалению, через 15 минут у меня зачёт, но в следующий раз я с огромным удовольствием присоединюсь к вам!',
          vietnameseSubtext:
            'Em cảm ơn cô rất nhiều vì lời mời ấm áp ạ! Tiếc quá chỉ 15 phút nữa em có bài thi kiểm tra, nhưng dịp tới em nhất định rất vinh dự được ngồi uống trà cùng cô và các thầy cô!',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            'Какой вы внимательный студент! Ни пуха ни пера на зачёте — в пятницу обязательно попьём чай вместе!',
          culturalNoteTitle: 'Công thức «Благодарность + Сожаление + Тёплая перспектива»',
          culturalNoteBody:
            'Cảm ơn tấm lòng («тёплое приглашение») → tiếc nuối khách quan («к сожалению») → hẹn ấm áp («с огромным удовольствием в следующий раз»). Đây là cách giữ tròn tình cảm mà không cần phải gượng ép lịch trình.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ru-t3-o1', text: 'Большое спасибо за тёплое приглашение!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'ru-t3-o2', text: 'Мне очень приятно, но к сожалению…', clarityDelta: 14, vibeDelta: 10 },
          { id: 'ru-t3-o3', text: 'Нет, я не могу пойти.', clarityDelta: 8, vibeDelta: -26 },
        ],
        core: [
          { id: 'ru-t3-k1', text: 'сейчас у меня обязательный зачёт на факультете,', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ru-t3-k2', text: 'мне необходимо срочно вернуться на занятие,', clarityDelta: 14, vibeDelta: 8 },
          { id: 'ru-t3-k3', text: 'у меня просто нет настроения на чай.', clarityDelta: 4, vibeDelta: -30 },
        ],
        closer: [
          {
            id: 'ru-t3-l1',
            text: 'но в следующий раз с удовольствием присоединюсь к вам!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Giữ trọn sự nồng hậu và mở lời hẹn rõ ràng — rất chuẩn Nga!',
          },
          {
            id: 'ru-t3-l2',
            text: 'желаю вам приятного чаепития и беседы!',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Chúc buổi trà ấm cúng dù mình không tham dự — cực kỳ tinh tế.',
          },
          {
            id: 'ru-t3-l3',
            text: 'пока, увидимся как-нибудь.',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: 'Chào kết quá qua loa với giáo sư khách mời.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'GS. Elena Sergeyevna',
      speakerEmoji: 'RU',
      locationBadge: 'Văn phòng Khoa Nga Festival · Chốt Biên bản Nghiên cứu',
      situationContext:
        'Trước khi đoàn giáo sư Moscow rời trường, Giáo sư Elena Sergeyevna đề nghị hai bên chốt lại biên bản tóm tắt phương hướng nghiên cứu chung giữa MGU và Festival bằng văn phong học thuật chuẩn C1.',
      npcLine:
        'Хорошо, тогда давайте зафиксируем итоговый протокол нашей совместной работы для отчёта между МГУ и УЛИС.',
      npcTranslation:
        'Được rồi, vậy chúng ta hãy chốt biên bản tổng kết công việc chung để đưa vào báo cáo hợp tác giữa ĐH Tổng hợp Moscow và Festival nhé.',
      culturalTrapRubric:
        'Văn phong hành chính – học thuật tiếng Nga (официально-деловой и научный стиль C1) dùng các mẫu chuẩn: «Благодарю вас за плодотворную работу», «Подводя итог…», «В соответствии с достигнутой договорённостью…», «Направлю на согласование…». Tránh dùng tiếng lóng chat mạng như «Окей, всё супер, скину в телегу!».',
      trapName: 'Chốt biên bản bằng văn phong học thuật C1 (Официально-деловой стиль)',
      expectedKeywords: ['Благодарю вас', 'подводя итог', 'договорённостью', 'направлю'],
      parryExamples: [
        'Благодарю вас за плодотворную встречу, Елена Сергеевна. Подводя итог, я оформлю протокол в соответствии с нашей договорённостью и направлю его вам на согласование до пятницы.',
        'Большое спасибо за сотрудничество! В соответствии с достигнутой договорённостью мы подготовим итоговый текст и направим его на проверку коллегам из МГУ.',
        'Благодарю вас за ценные замечания! Подводя итог, я зафиксирую все пункты протокола и направлю финальный вариант для совместного отчёта.',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'ru-t4-c1',
          colorTheme: 'red',
          responseText: 'Окей, всё супер! Скину потом фотку черновика вам в чат!',
          vietnameseSubtext:
            'Ok đỉnh quá cô ơi! Lát em quăng ảnh bản nháp vào nhóm chat cho cô nhé!',
          clarityDelta: 10,
          vibeDelta: -28,
          npcEmotion: 'awkward',
          npcReply:
            '«Скину фотку» — это, пожалуй, не совсем формат официального протокола между университетами.',
          culturalNoteTitle: 'Lẫn phong cách khẩu ngữ chat vào văn bản ngoại giao',
          culturalNoteBody:
            'Tiếng Nga phân biệt rất rạch ròi giữa khẩu ngữ (разговорный стиль: «окей», «супер», «скину») và văn phong học thuật – ngoại giao (официально-деловой стиль). Với biên bản liên trường MGU – Festival, ngôn từ cần độ trang trọng chuẩn C1.',
        },
        {
          id: 'ru-t4-c2',
          colorTheme: 'blue',
          responseText:
            'Спасибо за встречу, Елена Сергеевна. Я напишу итоги и отправлю вам завтра.',
          vietnameseSubtext:
            'Cảm ơn cô vì buổi gặp ạ. Em sẽ viết lại kết quả và gửi cô vào ngày mai.',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply:
            'Хорошо, буду ждать ваш документ завтра. Спасибо за работу!',
          culturalNoteTitle: 'Rõ ràng nhưng còn ở mức B1 thông dụng',
          culturalNoteBody:
            'Câu trả lời đúng ý và lịch sự. Để đạt tầm C1 học thuật Nga, hãy thay «напишу итоги» bằng «оформлю протокол в соответствии с договорённостью» và «отправлю» bằng «направлю на согласование».',
        },
        {
          id: 'ru-t4-c3',
          colorTheme: 'amber',
          responseText:
            'Благодарю вас за плодотворную дискуссию, Елена Сергеевна. Подводя итог, я оформлю протокол в соответствии с нашей договорённостью и направлю его на согласование до пятницы.',
          vietnameseSubtext:
            'Em trân trọng cảm ơn cô vì buổi thảo luận hiệu quả ạ. Tổng kết lại, em sẽ hoàn thiện biên bản theo đúng thỏa thuận của hai bên và chuyển cô duyệt trước thứ Sáu.',
          clarityDelta: 24,
          vibeDelta: 30,
          npcEmotion: 'impressed',
          npcReply:
            'Безупречная академическая речь! Буду рада представить наш совместный результат в Москве. До скорой связи!',
          culturalNoteTitle: 'Chốt biên bản chuẩn C1: Sắc nét và trang trọng',
          culturalNoteBody:
            'Ba dấu ấn C1 xuất sắc: «плодотворная дискуссия» (thảo luận hiệu quả), «в соответствии с договорённостью» (theo đúng thỏa thuận) và «направить на согласование» (chuyển duyệt chính thức). Phong thái sẵn sàng làm việc tại hội nghị quốc tế!',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'ru-t4-o1', text: 'Благодарю вас за плодотворную встречу,', clarityDelta: 16, vibeDelta: 16 },
          { id: 'ru-t4-o2', text: 'Спасибо за ваши ценные замечания,', clarityDelta: 14, vibeDelta: 10 },
          { id: 'ru-t4-o3', text: 'Окей, всё супер-круто прошло,', clarityDelta: 6, vibeDelta: -26 },
        ],
        core: [
          { id: 'ru-t4-k1', text: 'подводя итог, я оформлю протокол в соответствии с договорённостью', clarityDelta: 16, vibeDelta: 12 },
          { id: 'ru-t4-k2', text: 'я зафиксирую все ключевые пункты нашего проекта', clarityDelta: 14, vibeDelta: 8 },
          { id: 'ru-t4-k3', text: 'потом просто скину вам пару заметок в мессенджер', clarityDelta: 6, vibeDelta: -22 },
        ],
        closer: [
          {
            id: 'ru-t4-l1',
            text: 'и направлю документ на согласование до пятницы.',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Thuật ngữ hành chính C1 chuẩn xác kèm hạn mốc rõ ràng!',
          },
          {
            id: 'ru-t4-l2',
            text: 'для дальнейшего плодотворного сотрудничества МГУ и УЛИС.',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Nâng tầm tầm nhìn hợp tác song phương giữa hai trường.',
          },
          {
            id: 'ru-t4-l3',
            text: 'так что давайте скорее заканчивать.',
            clarityDelta: -6,
            vibeDelta: -24,
            feedbackHint: 'Hối thúc kết thúc làm mất ấn tượng chuyên nghiệp cuối buổi.',
          },
        ],
      },
    },
  ],
};
