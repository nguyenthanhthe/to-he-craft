import {
  COLLOCATION_GRIDS,
  NUANCE_LADDERS,
  TRICONTEXT_PUZZLES,
  type CollocationGridPuzzle,
  type NuanceLadderPuzzle,
  type TriContextPuzzle,
} from './lexipulseData';

export type FacultyTrackId = 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru';

export interface FacultyLanguageTrack {
  id: FacultyTrackId;
  code: string;
  label: string;
  shortLabel: string;
  facultyTag: string;
  mode1Badge: string;
  mode1Hint: string;
  mode2Hint: string;
  mode3Hint: string;
  ladders: NuanceLadderPuzzle[];
  grids: CollocationGridPuzzle[];
  tricontexts: TriContextPuzzle[];
}

/* ========================================================================== */
/* TRACK 2: KOREAN (Khoa NN&VH Hàn Quốc · Festival)                               */
/* ========================================================================== */

const KR_LADDERS: NuanceLadderPuzzle[] = [
  {
    id: 'kr-ladder-apology',
    indexCode: '01',
    title: 'Thang kính ngữ khi xin lỗi trong văn hóa Hàn Quốc',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Thân mật Banmal (A2)',
    scaleMaxLabel: 'Nghi lễ tạ lỗi (C2)',
    orderedWords: [
      {
        word: '미안해',
        ipa: '[mi-an-hae] /mi.an.ɦɛ/',
        pos: 'Banmal',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Xin lỗi bạn bè thân',
        meaningVi: 'Xin lỗi (nói trống thân mật với bạn cùng tuổi hoặc em nhỏ)',
        nuanceNote:
          'Dùng thể Banmal; tuyệt đối tránh dùng với người mới quen, tiền bối hay thầy cô.',
        example: '늦어서 정말 미안해, 빨리 갈게!',
      },
      {
        word: '미안해요',
        ipa: '[mi-an-hae-yo] /mi.an.ɦɛ.jo/',
        pos: 'Haeyoche',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Xin lỗi lịch sự',
        meaningVi: 'Xin lỗi lịch sự nhẹ nhàng (bạn mới quen, người ngang hàng)',
        nuanceNote:
          'Đuôi -요 tạo sự mềm mại, thân thiện nhưng chưa đủ trang trọng cho môi trường học thuật/cấp trên.',
        example: '오래 기다리게 해서 미안해요.',
      },
      {
        word: '죄송합니다',
        ipa: '[joe-song-ham-ni-da] /tɕwe.soŋ.ɦam.ni.da/',
        pos: 'Hasipsioche',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Xin lỗi thầy cô',
        meaningVi: 'Xin lỗi trang trọng (với giáo sư, tiền bối, người lớn tuổi)',
        nuanceNote:
          'Dùng gốc Hán-Hàn 罪悚 + đuôi -습니다; chuẩn mực an toàn nhất khi giao tiếp tại trường và công sở.',
        example: '교수님, 과제 제출이 늦어져서 죄송합니다.',
      },
      {
        word: '대단히 죄송합니다',
        ipa: '[dae-dan-hi joe-song-ham-ni-da]',
        pos: 'Kính ngữ cao',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Vô cùng xin lỗi',
        meaningVi: 'Vô cùng xin lỗi (khi gây bất tiện rõ rệt hoặc trễ hẹn quan trọng)',
        nuanceNote:
          'Phó từ 대단히 tăng trọng lượng lời xin lỗi trong email công việc và thông báo CLB.',
        example: '일정 변경으로 불편을 드려 대단히 죄송합니다.',
      },
      {
        word: '진심으로 사죄드립니다',
        ipa: '[jin-si-meu-ro sa-joe-deu-rim-ni-da]',
        pos: 'Nghi lễ',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Chân thành tạ lỗi',
        meaningVi: 'Chân thành tạ lỗi chính thức (sai sót nghiêm trọng cấp tổ chức)',
        nuanceNote:
          'Kết hợp 사죄 (tạ tội) và khiêm nhường ngữ 드리다; dành cho thông cáo chính thức hoặc phát biểu đại diện.',
        example: '이번 사안에 대해 진심으로 사죄드립니다.',
      },
    ],
    takeaway:
      'Tiếng Hàn phân tầng rất rõ theo vai vế và bối cảnh: nói "미안해" với tiền bối dễ bị đánh giá thiếu 눈치, trong khi "진심으로 사죄드립니다" lại quá nặng cho lỗi nhỏ thường ngày.',
  },
  {
    id: 'kr-ladder-request',
    indexCode: '02',
    title: 'Thang kính ngữ khi nhờ vả & đề nghị hỗ trợ',
    category: 'Giao tiếp Công sở',
    scaleMinLabel: 'Nhờ bạn thân (A2)',
    scaleMaxLabel: 'Thỉnh cầu chính thức (C2)',
    orderedWords: [
      {
        word: '해 줘',
        ipa: '[hae jwo] /hɛ tɕwʌ/',
        pos: 'Banmal',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Làm giúp tớ nhé',
        meaningVi: 'Làm giúp với nhé (dùng với bạn thân, em nhỏ)',
        nuanceNote: 'Thể mệnh lệnh thân mật; chỉ hợp khi hai người đã thống nhất xưng hô thoải mái.',
        example: '이 발표 자료 좀 확인해 줘.',
      },
      {
        word: '해 주세요',
        ipa: '[hae ju-se-yo] /hɛ tɕu.sɛ.jo/',
        pos: 'Haeyoche',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Xin vui lòng giúp',
        meaningVi: 'Làm giúp tôi nhé (lịch sự thông dụng hằng ngày)',
        nuanceNote: 'Phù hợp khi nhờ bạn cùng lớp, nhân viên cửa hàng hoặc trao đổi trực tiếp nhẹ nhàng.',
        example: '잠시만 기다려 주세요.',
      },
      {
        word: '부탁드립니다',
        ipa: '[bu-tak-deu-rim-ni-da]',
        pos: 'Khiêm nhường',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Trân trọng nhờ cậy',
        meaningVi: 'Kính nhờ / xin nhờ giúp đỡ (email công việc, nhắn tin giảng viên)',
        nuanceNote:
          'Dùng 드리다 (khiêm nhường của 주다) giúp câu nhờ vả vừa lịch sự vừa chuyên nghiệp.',
        example: '내일 회의 전까지 검토 부탁드립니다.',
      },
      {
        word: '협조 부탁드립니다',
        ipa: '[hyeop-jo bu-tak-deu-rim-ni-da]',
        pos: 'Công văn',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Kính mong phối hợp',
        meaningVi: 'Rất mong nhận được sự phối hợp hỗ trợ (thông báo chính thức)',
        nuanceNote:
          'Thường xuất hiện trong thông báo ban tổ chức, hành chính khoa hoặc làm việc liên nhóm.',
        example: '원활한 행사 진행을 위해 적극적인 협조 부탁드립니다.',
      },
      {
        word: '간곡히 청원드립니다',
        ipa: '[gan-go-ki cheong-won-deu-rim-ni-da]',
        pos: 'Nghi lễ',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Khẩn thiết kính thỉnh cầu',
        meaningVi: 'Khẩn thiết kiến nghị / kính mong xem xét thỉnh cầu',
        nuanceNote:
          'Văn phong hành chính – ngoại giao cao cấp, dùng khi trình văn bản đề xuất quan trọng.',
        example: '장학 지원 확대를 간곡히 청원드립니다.',
      },
    ],
    takeaway:
      'Trong môi trường đại học và doanh nghiệp Hàn Quốc, chuyển từ "해 주세요" sang "부탁드립니다" hoặc "협조 부탁드립니다" thể hiện rõ sự trưởng thành giao tiếp.',
  },
  {
    id: 'kr-ladder-speak',
    indexCode: '03',
    title: 'Thang sắc thái động từ "nói, trình bày & thưa gửi"',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Nói chuyện đời thường (A2)',
    scaleMaxLabel: 'Kính ngữ thưa trình (C2)',
    orderedWords: [
      {
        word: '말하다',
        ipa: '[mal-ha-da] /mal.ɦa.da/',
        pos: '동사',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Nói chuyện bình thường',
        meaningVi: 'Nói, phát ngôn (động từ cơ bản, trung tính)',
        nuanceNote: 'Dùng cho mọi hành động nói chung chung, chưa nhấn mạnh tính tương tác hay kính ngữ.',
        example: '친구에게 솔직하게 말했어요.',
      },
      {
        word: '이야기하다',
        ipa: '[i-ya-gi-ha-da]',
        pos: '동사',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Trò chuyện trao đổi',
        meaningVi: 'Trò chuyện, kể chuyện, trao đổi hai chiều',
        nuanceNote: 'Mềm mại và giàu tính đối thoại hơn 말하다.',
        example: '수업 후에 팀원들과 잠깐 이야기했어요.',
      },
      {
        word: '설명하다',
        ipa: '[seol-myeong-ha-da]',
        pos: '동사',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Giải thích cặn kẽ',
        meaningVi: 'Giải thích rõ ràng lý do, quy trình hoặc ý nghĩa',
        nuanceNote: 'Mang tính thông tin và mạch lạc trong lớp học hoặc họp nhóm.',
        example: '발표자가 데이터 분석 방법을 자세히 설명했습니다.',
      },
      {
        word: '발표하다',
        ipa: '[bal-pyo-ha-da]',
        pos: '동사',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Thuyết trình, công bố',
        meaningVi: 'Thuyết trình trước hội đồng hoặc công bố kết quả chính thức',
        nuanceNote: 'Gắn với diễn đàn học thuật, hội thảo và báo cáo đề tài.',
        example: '학술대회에서 연구 결과를 발표했습니다.',
      },
      {
        word: '말씀 올리다',
        ipa: '[mal-sseum ol-li-da]',
        pos: 'Khiêm nhường',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Kính cẩn thưa trình',
        meaningVi: 'Kính thưa / kính cẩn trình bày lời nói lên bậc trưởng thượng',
        nuanceNote:
          'Kết hợp danh từ kính ngữ 말씀 và động từ khiêm nhường 올리다 (dâng lên), dùng trong nghi thức trang trọng.',
        example: '먼저 학과장님께 감사의 말씀 올립니다.',
      },
    ],
    takeaway:
      'Người học tiếng Hàn hay dùng mãi "말하다", nhưng chỉ khi biết phân biệt "이야기하다", "설명하다", "발표하다" và kính ngữ "말씀 올리다" thì câu mới chuẩn sắc thái.',
  },
];

const KR_GRIDS: CollocationGridPuzzle[] = [
  {
    id: 'kr-grid-pragmatics',
    indexCode: '01',
    title: 'Mạng lưới Giao tiếp & Kính ngữ Hàn Quốc (Festival)',
    subtitle: 'Phân loại 16 biểu đạt theo động từ hạt nhân, 높임말, học đường và văn hóa ứng xử',
    groups: [
      {
        id: 'kr-g1-boda',
        categoryTitle: 'Cụm đi với 보다',
        difficultyTier: 'Cơ bản',
        words: ['시험을 보다', '영화를 보다', '장을 보다', '면접을 보다'],
        explanationVi:
          'Động từ 보다 không chỉ là "nhìn": đi thi (시험을 보다), xem phim (영화를 보다), đi chợ (장을 보다) và đi phỏng vấn (면접을 보다).',
      },
      {
        id: 'kr-g1-nopim',
        categoryTitle: 'Kính ngữ danh từ 높임말',
        difficultyTier: 'Trung cấp',
        words: ['성함 (Tên)', '연세 (Tuổi)', '진지 (Cơm)', '댁 (Nhà)'],
        explanationVi:
          'Khi hỏi thăm người lớn tuổi hoặc giáo sư, không dùng 이름/나이/밥/집 mà đổi sang 높임말 tương ứng: 성함, 연세, 진지, 댁.',
      },
      {
        id: 'kr-g1-ulis',
        categoryTitle: 'Học đường Festival Hàn',
        difficultyTier: 'Nâng cao',
        words: ['과제 제출', '팀플 회의', '학점 관리', '장학금 신청'],
        explanationVi:
          'Bốn cụm từ quen thuộc nhất trong đời sống sinh viên đại học Hàn Quốc và Khoa Hàn Festival: nộp bài, họp team project, giữ điểm GPA và xin học bổng.',
      },
      {
        id: 'kr-g1-nunchi',
        categoryTitle: 'Giao tiếp & 눈치/정',
        difficultyTier: 'Bẫy từ vựng',
        words: ['눈치가 빠르다', '정을 나누다', '인사를 드리다', '약속을 지키다'],
        explanationVi:
          'Bốn biểu đạt cốt lõi về phép ứng xử tinh tế của người Hàn: nhanh nhạy đọc tình huống (눈치), sẻ chia tình cảm (정), chào hỏi lễ phép và giữ chữ tín.',
      },
    ],
  },
];

const KR_TRICONTEXTS: TriContextPuzzle[] = [
  {
    id: 'kr-tri-maeum',
    indexCode: '01',
    answer: '마음',
    ipa: '[ma-eum] /ma.ɯm/',
    hintVi: 'Danh từ 2 âm tiết chỉ tấm lòng, sự ưng ý (마음에 들다) hoặc tâm thế bên trong.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank: '이 카페 분위기가 정말 _____에 들어요.',
        meaningInContextVi: 'Vừa lòng, ưng ý (마음에 들다)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank: '발표 전에는 조급한 _____을 가라앉히고 천천히 말하세요.',
        meaningInContextVi: 'Tâm lý, nỗi lòng hồi hộp (마음을 가라앉히다)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank: '사용자의 _____을 읽는 UX 설계가 서비스의 핵심입니다.',
        meaningInContextVi: 'Tâm lý và mong muốn thật của người dùng',
      },
    ],
    lexicalNote:
      '마음 là từ thuần Hàn xuất hiện dày đặc trong giao tiếp: 마음에 들다 (hợp ý), 마음을 먹다 (quyết tâm), 마음이 맞다 (tâm đầu ý hợp).',
    candidates: ['마음', '기분', '생각', '정신'],
    practiceQuestId: 'ulis-gate',
  },
  {
    id: 'kr-tri-gil',
    indexCode: '02',
    answer: '길',
    ipa: '[gil] /kil/',
    hintVi: 'Danh từ 1 âm tiết: con đường đang đi (가는 길), hoặc hướng đi mới (새로운 길).',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank: '학교 정문으로 가는 _____에 친구를 우연히 만났어요.',
        meaningInContextVi: 'Trên đường đi tới cổng trường (가는 길에)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank: '이 연구는 다문화 소통 교육의 새로운 _____을 열었습니다.',
        meaningInContextVi: 'Mở ra hướng đi / con đường học thuật mới (길을 열다)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank: '복잡한 절차를 줄여 사용자가 쉽게 찾을 수 있는 _____을 마련했어요.',
        meaningInContextVi: 'Lối đi, phương án tiếp cận thuận tiện (길을 마련하다)',
      },
    ],
    lexicalNote:
      'Ngoài nghĩa đen "con đường", 길 thường gắn với cấu trúc -는 길에 (tiện đường đang đi) và nghĩa ẩn dụ "giải pháp, triển vọng".',
    candidates: ['길', '자리', '시간', '손'],
    practiceQuestId: 'ulis-gate',
  },
];

/* ========================================================================== */
/* TRACK 3: JAPANESE (Khoa NN&VH Nhật Bản · Festival)                             */
/* ========================================================================== */

const JP_LADDERS: NuanceLadderPuzzle[] = [
  {
    id: 'jp-ladder-thanks',
    indexCode: '01',
    title: 'Thang kính ngữ khi cảm ơn (Keigo Cảm tạ)',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Bạn bè thân thiết (A2)',
    scaleMaxLabel: 'Kính ngữ tối cao (C2)',
    orderedWords: [
      {
        word: 'ありがとう',
        ipa: '[a-ri-ga-tou]',
        pos: 'Thân mật',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Cảm ơn bạn bè',
        meaningVi: 'Cảm ơn (nói với bạn thân, người trong gia đình, đàn em)',
        nuanceNote: 'Thể ngắn Futsuukei, mang cảm giác gần gũi nhưng không dùng với thầy cô.',
        example: 'ノートを貸してくれて、ありがとう！',
      },
      {
        word: 'ありがとうございます',
        ipa: '[a-ri-ga-tou go-za-i-ma-su]',
        pos: 'Teineigo',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Cảm ơn lịch sự',
        meaningVi: 'Cảm ơn lịch sự chuẩn mực hằng ngày',
        nuanceNote: 'Thêm ございます tạo phép lịch sự Teineigo dùng được trong hầu hết tình huống giao tiếp.',
        example: '丁寧に教えてくださってありがとうございます。',
      },
      {
        word: '本当にありがとうございます',
        ipa: '[hon-tou ni a-ri-ga-tou go-za-i-ma-su]',
        pos: 'Lịch sự nhấn mạnh',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Thật sự cảm ơn nhiều',
        meaningVi: 'Thật sự vô cùng cảm ơn (khi đối phương dành nhiều công sức giúp đỡ)',
        nuanceNote: 'Nhấn mạnh tình cảm chân thành hơn mức chào hỏi xã giao.',
        example: 'お忙しいところ、本当にありがとうございます。',
      },
      {
        word: '心より感謝いたします',
        ipa: '[ko-ko-ro yo-ri kan-sha i-ta-shi-ma-su]',
        pos: 'Khiêm nhường',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Cảm tạ tận đáy lòng',
        meaningVi: 'Xin chân thành cảm tạ từ tận đáy lòng',
        nuanceNote: 'Dùng いたします (khiêm nhường của する); chuẩn mực cho email giáo sư, đối tác.',
        example: '温かいご支援に心より感謝いたします。',
      },
      {
        word: '深く感謝申し上げます',
        ipa: '[fu-ka-ku kan-sha mou-shi-a-ge-ma-su]',
        pos: 'Kính ngữ tối cao',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Kính cẩn tri ân',
        meaningVi: 'Xin bày tỏ lòng tri ân sâu sắc nhất',
        nuanceNote: 'Dùng 申し上げます (khiêm nhường bậc cao nhất), chuyên xuất hiện trong thư ngoại giao và diễn văn.',
        example: '日頃のご指導に対し、深く感謝申し上げます。',
      },
    ],
    takeaway:
      'Trong tiếng Nhật, cảm ơn cũng phản ánh khoảng cách xã hội: từ "ありがとう" → "ありがとうございます" đến văn bản học thuật "心より感謝いたします / 深く感謝申し上げます".',
  },
  {
    id: 'jp-ladder-look',
    indexCode: '02',
    title: 'Thang kính ngữ khi mời đối phương "xem / duyệt"',
    category: 'Giao tiếp Công sở',
    scaleMinLabel: 'Rủ bạn xem nhanh (A2)',
    scaleMaxLabel: 'Kính trình cấp trên duyệt (C2)',
    orderedWords: [
      {
        word: '見て',
        ipa: '[mi-te]',
        pos: 'Thân mật',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Xem thử cái này',
        meaningVi: 'Xem đi này (nói với bạn bè thân)',
        nuanceNote: 'Thể -て rút gọn không có ください, tự nhiên nhưng rất thân mật.',
        example: 'この新しいアプリ、ちょっと見て！',
      },
      {
        word: '見てください',
        ipa: '[mi-te ku-da-sai]',
        pos: 'Teineigo',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Vui lòng xem qua',
        meaningVi: 'Xin vui lòng xem qua (lịch sự cơ bản)',
        nuanceNote: 'Dùng trong lớp học hoặc giao tiếp phổ thông, nhưng nên nâng cấp khi mời khách/giảng viên.',
        example: 'こちらのスライドを見てください。',
      },
      {
        word: 'ご覧ください',
        ipa: '[go-ran ku-da-sai]',
        pos: 'Sonkeigo',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Kính mời quý vị xem',
        meaningVi: 'Xin mời quý vị xem (tôn kính ngữ của 見る)',
        nuanceNote: 'Thay 見て bằng ご覧になる; cực kỳ chuẩn khi thuyết trình trước hội đồng hoặc khách Nhật.',
        example: '画面のグラフをご覧ください。',
      },
      {
        word: 'ご確認いただけますか',
        ipa: '[go-ka-ku-nin i-ta-da-ke-ma-su ka]',
        pos: 'Khiêm nhường + Nhờ vả',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Phiền ngài kiểm tra giúp',
        meaningVi: 'Thầy/anh chị có thể vui lòng kiểm tra xác nhận giúp được không ạ',
        nuanceNote: 'Dùng いただけますか để tạo khoảng trống từ chối lịch sự (High-Context) trong email.',
        example: '添付の企画書をご確認いただけますか。',
      },
      {
        word: 'ご高覧賜りますと幸いです',
        ipa: '[go-kou-ran ta-ma-wa-ri-ma-su to sai-wai de-su]',
        pos: 'Kính ngữ văn bản',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Trân trọng kính trình duyệt',
        meaningVi: 'Sẽ là niềm vinh hạnh lớn nếu ngài dành thời gian đọc duyệt giúp',
        nuanceNote: '高覧 (cao lãm) và 賜る (nhận ơn) thuộc hệ kính ngữ văn phong trang trọng bậc nhất.',
        example: 'お目通しの上、ご高覧賜りますと幸いです。',
      },
    ],
    takeaway:
      'Người Nhật đặc biệt chú ý cách bạn mời họ xem tài liệu: đổi "見てください" sang "ご覧ください" khi thuyết trình, và dùng "ご確認いただけますか" khi gửi email cho Giáo sư.',
  },
];

const JP_GRIDS: CollocationGridPuzzle[] = [
  {
    id: 'jp-grid-keigo',
    indexCode: '01',
    title: 'Mạng lưới Kính ngữ & Collocation Nhật Bản',
    subtitle: 'Phân biệt Khiêm nhường ngữ, Tôn kính ngữ, cụm cố định và đời sống Festival',
    groups: [
      {
        id: 'jp-g1-kenjou',
        categoryTitle: 'Khiêm nhường ngữ (Kenjougo)',
        difficultyTier: 'Cơ bản',
        words: ['いただく', '参る', '申す', '拝見する'],
        explanationVi:
          'Hạ mình để tôn đối phương: いただく (nhận/ăn), 参る (đi/đến), 申す (nói/tên là), 拝見する (kính xin xem).',
      },
      {
        id: 'jp-g1-sonkei',
        categoryTitle: 'Tôn kính ngữ (Sonkeigo)',
        difficultyTier: 'Trung cấp',
        words: ['召し上がる', 'ご覧になる', 'いらっしゃる', 'おっしゃる'],
        explanationVi:
          'Nâng hành động của bề trên/khách quý: 召し上がる (dùng bữa), ご覧になる (xem), いらっしゃる (có mặt/đi), おっしゃる (nói).',
      },
      {
        id: 'jp-g1-colloc',
        categoryTitle: 'Cụm cố định với 取る & かける',
        difficultyTier: 'Nâng cao',
        words: ['メモを取る', '連絡を取る', '声をかける', '迷惑をかける'],
        explanationVi:
          'Bốn collocation giao tiếp xương sống ở mức N3–N2: ghi chú (メモを取る), giữ liên lạc (連絡を取る), bắt chuyện (声をかける) và làm phiền (迷惑をかける).',
      },
      {
        id: 'jp-g1-ulis',
        categoryTitle: 'Đời sống học đường Khoa Nhật',
        difficultyTier: 'Bẫy từ vựng',
        words: ['ゼミ発表', '履修登録', '留学準備', '就活面接'],
        explanationVi:
          'Từ vựng sinh hoạt đại học Nhật Bản quen thuộc với sinh viên Khoa Nhật Festival: thuyết trình seminar, đăng ký tín chỉ, chuẩn bị du học và phỏng vấn xin việc.',
      },
    ],
  },
];

const JP_TRICONTEXTS: TriContextPuzzle[] = [
  {
    id: 'jp-tri-ki',
    indexCode: '01',
    answer: '気',
    ipa: '[ki] /ki/',
    hintVi: 'Một Hán tự cực kỳ đa năng: ghép thành cẩn thận (気をつける), bận tâm (気になる), hợp tính (気が合う).',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank: '夜道は危ないから、_____をつけて帰ってください。',
        meaningInContextVi: 'Chú ý, cẩn thận (気をつける)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank: '日本の敬語文化について、ずっと_____になっていたことがあります。',
        meaningInContextVi: 'Quan tâm, tò mò muốn tìm hiểu sâu (気になる)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank: '新しいチームメンバーとは初日から_____が合って、企画がすぐ進みました。',
        meaningInContextVi: 'Hợp tính, ăn ý trong công việc (気が合う)',
      },
    ],
    lexicalNote:
      '気 biểu thị tinh thần, khí chất và sự chú ý trong văn hóa Nhật; đây cũng là gốc của từ 空気を読む (đọc không khí / ngữ cảnh ẩn).',
    candidates: ['気', '心', '手', '目'],
    practiceQuestId: 'ho-dinh',
  },
];

/* ========================================================================== */
/* TRACK 4: FRENCH (Khoa NN&VH Pháp · Festival)                                   */
/* ========================================================================== */

const FR_LADDERS: NuanceLadderPuzzle[] = [
  {
    id: 'fr-ladder-speak',
    indexCode: '01',
    title: 'Thang sắc thái khi trình bày & bảo vệ luận điểm',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Nói thông thường (A2)',
    scaleMaxLabel: 'Bảo vệ luận án học thuật (C2)',
    orderedWords: [
      {
        word: 'dire',
        ipa: '/diʁ/',
        pos: 'verbe',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Nói ra điều gì',
        meaningVi: 'Nói, bảo (từ vựng phổ thông hằng ngày)',
        nuanceNote: 'Trung tính, chưa mang cấu trúc lập luận hay sắc thái học thuật.',
        example: 'Tu peux me dire à quelle heure commence le cours ?',
      },
      {
        word: 'expliquer',
        ipa: '/ɛk.spli.ke/',
        pos: 'verbe',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Giải thích rõ ràng',
        meaningVi: 'Giải thích nguyên nhân, cơ chế cho người nghe hiểu',
        nuanceNote: 'Bước chuyển sang diễn đạt có logic nhân quả rõ ràng.',
        example: 'Le professeur explique la règle de politesse en France.',
      },
      {
        word: 'préciser',
        ipa: '/pʁe.si.ze/',
        pos: 'verbe',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Nêu chi tiết cụ thể',
        meaningVi: 'Nêu rõ thêm chi tiết để tránh hiểu lầm',
        nuanceNote: 'Rất đắc lực trong thảo luận phản biện kiểu Pháp để khoanh vùng ý.',
        example: 'Je voudrais préciser un point sur notre calendrier.',
      },
      {
        word: 'affirmer',
        ipa: '/a.fiʁ.me/',
        pos: 'verbe',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Khẳng định dứt khoát',
        meaningVi: 'Khẳng định chắc chắn quan điểm trước tập thể',
        nuanceNote: 'Thể hiện lập trường rõ nét và tự tin ở cấp độ C1.',
        example: 'L’étude affirme que le contexte culturel guide le sens.',
      },
      {
        word: 'soutenir',
        ipa: '/su.tə.niʁ/',
        pos: 'verbe',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Bảo vệ luận điểm vững',
        meaningVi: 'Bảo vệ luận điểm / luận án bằng hệ thống chứng cứ vững chắc',
        nuanceNote: 'Gắn với truyền thống tranh biện và bảo vệ khóa luận (soutenance) tại đại học Pháp.',
        example: 'Elle a brillamment soutenu sa thèse devant le jury.',
      },
    ],
    takeaway:
      'Trong phong cách học thuật Pháp (Khoa Pháp C1–C5), đi từ "dire" đến "préciser", "affirmer" và "soutenir" giúp bài viết luận DELF/DALF thuyết phục hơn hẳn.',
  },
  {
    id: 'fr-ladder-joy',
    indexCode: '02',
    title: 'Thang cường độ niềm vui & sự hào hứng',
    category: 'Cường độ cảm xúc',
    scaleMinLabel: 'Vui vẻ nhẹ nhàng (A2)',
    scaleMaxLabel: 'Choáng ngợp thán phục (C2)',
    orderedWords: [
      {
        word: 'content',
        ipa: '/kɔ̃.tɑ̃/',
        pos: 'adj',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Vui, hài lòng nhẹ',
        meaningVi: 'Vui vẻ, hài lòng trong giao tiếp thường nhật',
        nuanceNote: 'Tính từ A2 phổ biến nhất nhưng khá bình dị khi viết thư trang trọng.',
        example: 'Je suis très content de travailler avec votre équipe.',
      },
      {
        word: 'ravi',
        ipa: '/ʁa.vi/',
        pos: 'adj',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Rất vui mừng, phấn khởi',
        meaningVi: 'Rất vui mừng, hào hứng đón nhận',
        nuanceNote: 'Lịch sự và ấm áp hơn content; rất tự nhiên khi chào đón đối tác.',
        example: 'Nous sommes ravis de vous accueillir à l’Festival.',
      },
      {
        word: 'enthousiaste',
        ipa: '/ɑ̃.tu.zjast/',
        pos: 'adj',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Hào hứng, tràn năng lượng',
        meaningVi: 'Hào hứng, nhiệt huyết rõ rệt trước một ý tưởng hoặc dự án',
        nuanceNote: 'Nhấn mạnh năng lượng tích cực hướng tới hành động.',
        example: 'Les étudiants sont enthousiastes à l’idée de cet échange.',
      },
      {
        word: 'enchanté',
        ipa: '/ɑ̃.ʃɑ̃.te/',
        pos: 'adj',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Hân hạnh, say sưa',
        meaningVi: 'Hân hạnh sâu sắc / say mê thích thú trong giao tiếp trang nhã',
        nuanceNote: 'Ngoài câu chào "Enchanté(e)", tính từ này còn diễn tả sự hài lòng tinh tế bậc C1.',
        example: 'Je suis absolument enchanté par la qualité de votre exposé.',
      },
      {
        word: 'ébloui',
        ipa: '/e.blwi/',
        pos: 'adj',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Choáng ngợp, thán phục',
        meaningVi: 'Choáng ngợp, thán phục tột độ trước tài năng hoặc vẻ đẹp',
        nuanceNote: 'Nghĩa gốc là "chói lòa ánh sáng", dùng ở mức C2 để khen ngợi ấn tượng sâu sắc.',
        example: 'Le jury est resté ébloui par la finesse de son analyse.',
      },
    ],
    takeaway:
      'Thay vì lặp mãi "très content", biết chọn "ravi", "enthousiaste", "enchanté" hay "ébloui" giúp biểu đạt cảm xúc tiếng Pháp giàu sắc thái và tinh tế hơn.',
  },
];

const FR_GRIDS: CollocationGridPuzzle[] = [
  {
    id: 'fr-grid-ulis',
    indexCode: '01',
    title: 'Mạng lưới Collocation & Bẫy nghĩa Tiếng Pháp',
    subtitle: 'Nhóm 16 cụm tiếng Pháp theo động từ hạt nhân, liên từ lập luận và faux-amis',
    groups: [
      {
        id: 'fr-g1-avoir',
        categoryTitle: 'Thành ngữ đi với AVOIR',
        difficultyTier: 'Cơ bản',
        words: ['avoir raison', 'avoir besoin', 'avoir hâte', 'avoir envie'],
        explanationVi:
          'Tiếng Pháp dùng AVOIR (có) thay cho ÊTRE trong các trạng thái cảm giác: avoir raison (có lý), avoir besoin (cần), avoir hâte (mong ngóng), avoir envie (muốn).',
      },
      {
        id: 'fr-g1-faire',
        categoryTitle: 'Cụm cố định đi với FAIRE',
        difficultyTier: 'Trung cấp',
        words: ['faire attention', 'faire preuve de', 'faire le point', 'faire partie de'],
        explanationVi:
          'Các cụm học thuật và công sở với FAIRE: chú ý (faire attention), chứng tỏ phẩm chất (faire preuve de), rà soát tổng kết (faire le point), là một phần của (faire partie de).',
      },
      {
        id: 'fr-g1-connecteurs',
        categoryTitle: 'Liên từ lập luận DELF / DALF',
        difficultyTier: 'Nâng cao',
        words: ['cependant', 'néanmoins', 'en revanche', 'par ailleurs'],
        explanationVi:
          'Bốn liên từ vàng để chuyển ý và phản biện có cấu trúc trong bài viết C1: tuy nhiên (cependant/néanmoins), trái lại (en revanche), mặt khác (par ailleurs).',
      },
      {
        id: 'fr-g1-fauxamis',
        categoryTitle: 'Bẫy nghĩa dễ nhầm (Faux-amis)',
        difficultyTier: 'Bẫy từ vựng',
        words: ['actuellement', 'éventuellement', 'assister à', 'attendre'],
        explanationVi:
          'Đừng dịch theo mặt chữ tiếng Anh: actuellement = hiện tại (không phải actually), éventuellement = có thể xảy ra, assister à = tham dự, attendre = chờ đợi.',
      },
    ],
  },
];

const FR_TRICONTEXTS: TriContextPuzzle[] = [
  {
    id: 'fr-tri-prendre',
    indexCode: '01',
    answer: 'prendre',
    ipa: '/pʁɑ̃dʁ/',
    hintVi: 'Động từ 7 chữ cái: nghĩa gốc là "cầm/lấy", nhưng ghép vào sẽ thành bắt xe buýt, ghi chép và ra quyết định.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank: 'Je dois _____ le bus à sept heures pour arriver à l’université.',
        meaningInContextVi: 'Đi / bắt xe buýt (prendre le bus)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank: 'N’oubliez pas de _____ des notes pendant la conférence.',
        meaningInContextVi: 'Ghi chép bài giảng (prendre des notes)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank: 'L’équipe doit _____ une décision rapide avant la mise en ligne.',
        meaningInContextVi: 'Đưa ra quyết định (prendre une décision)',
      },
    ],
    lexicalNote:
      'PRENDRE là động từ đa nghĩa trụ cột của tiếng Pháp, kết hợp tự nhiên với phương tiện (prendre le train), ghi chú (prendre des notes) và hành động (prendre une décision).',
    candidates: ['prendre', 'faire', 'mettre', 'donner'],
    practiceQuestId: 'khoa-phap',
  },
];

/* ========================================================================== */
/* TRACK 5: CHINESE (Khoa NN&VH Trung Quốc · Festival)                            */
/* ========================================================================== */

const CN_LADDERS: NuanceLadderPuzzle[] = [
  {
    id: 'cn-ladder-explain',
    indexCode: '01',
    title: 'Thang diễn đạt từ "nói" đến "luận giải học thuật"',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Khẩu ngữ HSK2 (A2)',
    scaleMaxLabel: 'Văn viết học thuật HSK6 (C2)',
    orderedWords: [
      {
        word: '说',
        ipa: '[shuō]',
        pos: '动词',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Nói chuyện thông thường',
        meaningVi: 'Nói, bảo (động từ khẩu ngữ cơ bản nhất)',
        nuanceNote: 'Dùng trong mọi hội thoại hằng ngày nhưng quá đơn giản trong văn nghị luận.',
        example: '请再说一遍，我没听清楚。',
      },
      {
        word: '解释',
        ipa: '[jiěshì]',
        pos: '动词',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Giải thích cho hiểu',
        meaningVi: 'Giải thích lý do hoặc nghĩa của sự việc',
        nuanceNote: 'Giúp đối phương tháo gỡ thắc mắc một cách dễ hiểu.',
        example: '他耐心地解释了这个文化习俗。',
      },
      {
        word: '阐述',
        ipa: '[chǎnshù]',
        pos: '动词',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Trình bày có hệ thống',
        meaningVi: 'Trình bày luận điểm hoặc nội dung chuyên đề một cách mạch lạc',
        nuanceNote: 'Chuyển hẳn sang văn phong báo cáo, thuyết trình và HSK5.',
        example: '报告详细阐述了跨文化交际的原则。',
      },
      {
        word: '论证',
        ipa: '[lùnzhèng]',
        pos: '动词',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Lập luận kèm dẫn chứng',
        meaningVi: 'Dùng lý lẽ và dữ liệu chứng minh tính đúng đắn của luận điểm',
        nuanceNote: 'Đòi hỏi cứ liệu thực chứng, rất hay gặp trong bài nghiên cứu khoa học.',
        example: '作者用数据论证了这一教学模式的有效性。',
      },
      {
        word: '阐明',
        ipa: '[chǎnmíng]',
        pos: '动词',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Làm sáng tỏ bản chất',
        meaningVi: 'Làm sáng tỏ triệt để nguyên lý, quan điểm hoặc lập trường chính thức',
        nuanceNote: 'Mức trang trọng học thuật và ngoại giao cao nhất (HSK6+).',
        example: '这篇论文深刻阐明了语境在语义理解中的作用。',
      },
    ],
    takeaway:
      'Trong viết luận tiếng Trung, nâng cấp động từ từ "说" sang "解释", "阐述", "论证" và "阐明" giúp bài viết đạt chuẩn HSK5–6 rõ rệt.',
  },
  {
    id: 'cn-ladder-happy',
    indexCode: '02',
    title: 'Thang sắc thái niềm vui & sự phấn chấn',
    category: 'Cường độ cảm xúc',
    scaleMinLabel: 'Vui cơ bản HSK1–2 (A2)',
    scaleMaxLabel: 'Ấm lòng & mãn nguyện sâu (C2)',
    orderedWords: [
      {
        word: '高兴',
        ipa: '[gāoxìng]',
        pos: '形容词',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Vui vẻ, bằng lòng',
        meaningVi: 'Vui mừng, hài lòng (từ cơ bản thông dụng nhất)',
        nuanceNote: 'Phù hợp mọi ngữ cảnh sơ cấp như chào hỏi, gặp mặt.',
        example: '今天认识你，我很高兴。',
      },
      {
        word: '开心',
        ipa: '[kāixīn]',
        pos: '形容词',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Vui tươi, thoải mái',
        meaningVi: 'Vui tươi, sảng khoái trong lòng (gần gũi đời thường)',
        nuanceNote: 'Thân mật, giàu cảm xúc hơn 高兴 khi kể chuyện cùng bạn bè.',
        example: '大家在语言角聊得非常开心。',
      },
      {
        word: '欣喜',
        ipa: '[xīnxǐ]',
        pos: '形容词',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Vui mừng (văn viết)',
        meaningVi: 'Vui mừng rạng rỡ (sắc thái trang nhã, thiên về văn viết)',
        nuanceNote: 'Thường đi cùng 感到十分欣喜 hoặc cụm 令人欣喜.',
        example: '看到项目顺利上线，团队成员都感到十分欣喜。',
      },
      {
        word: '振奋',
        ipa: '[zhènfèn]',
        pos: '形容词/动词',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Phấn chấn mạnh mẽ',
        meaningVi: 'Phấn chấn tinh thần, hào hứng mạnh mẽ trước tin vui tập thể',
        nuanceNote: 'Mang năng lượng cổ vũ và thúc đẩy tinh thần chung rất mạnh.',
        example: '比赛获奖的消息让全系同学倍感振奋。',
      },
      {
        word: '欣慰',
        ipa: '[xīnwèi]',
        pos: '形容词',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Vui mừng và mãn nguyện',
        meaningVi: 'Vui mừng pha lẫn an tâm, mãn nguyện sâu sắc trước thành quả bền lâu',
        nuanceNote: 'Cảm xúc sâu lắng bậc cao (thường dùng cho thầy cô, người đi trước nhìn thấy sự trưởng thành).',
        example: '看到学生跨文化能力不断提升，老师感到由衷欣慰。',
      },
    ],
    takeaway:
      'Tiếng Trung phân biệt rất tinh tế giữa cái vui thoáng qua (高兴 / 开心), niềm vui văn viết (欣喜), tinh thần phấn chấn (振奋) và niềm tự hào an lòng (欣慰).',
  },
];

const CN_GRIDS: CollocationGridPuzzle[] = [
  {
    id: 'cn-grid-ulis',
    indexCode: '01',
    title: 'Mạng lưới Ngữ dụng & Thành ngữ Trung Quốc (Festival)',
    subtitle: 'Nhóm 16 biểu đạt theo động từ ly hợp, lượng từ, thành ngữ và lễ nghi Á Đông',
    groups: [
      {
        id: 'cn-g1-lyhop',
        categoryTitle: 'Động từ ly hợp thông dụng',
        difficultyTier: 'Cơ bản',
        words: ['见面', '帮忙', '聊天', '睡觉'],
        explanationVi:
          'Bốn động từ ly hợp (离合词) kinh điển không được đặt tân ngữ trực tiếp phía sau mà phải tách đôi: 见一次面, 帮个忙, 聊一会儿天, 睡个好觉.',
      },
      {
        id: 'cn-g1-liangci',
        categoryTitle: 'Lượng từ chuẩn hay nhầm',
        difficultyTier: 'Trung cấp',
        words: ['一张票', '一门课', '一场活动', '一项研究'],
        explanationVi:
          'Tránh dùng mãi 个: vé dùng 张, môn học dùng 门, sự kiện dùng 场 và đề tài nghiên cứu dùng 项.',
      },
      {
        id: 'cn-g1-chengyu',
        categoryTitle: 'Thành ngữ cổ điển (Chéngyǔ)',
        difficultyTier: 'Nâng cao',
        words: ['入乡随俗', '循序渐进', '融会贯通', '事半功倍'],
        explanationVi:
          'Bốn thành ngữ Hán Việt hữu ích trong học ngoại ngữ: nhập gia tùy tục, tuần tự tiệm tiến, dung hội quán thông và sự bán công bội (làm ít hiệu quả cao).',
      },
      {
        id: 'cn-g1-social',
        categoryTitle: 'Phép lịch sự bàn tiệc & giao lưu',
        difficultyTier: 'Bẫy từ vựng',
        words: ['哪里哪里', '请多指教', '客气了', '抢买单'],
        explanationVi:
          'Mật mã giữ thể diện (Mianzi): đáp lời khen khiêm nhường (哪里哪里), xin chỉ giáo (请多指教), đáp lại lời cảm ơn (客气了) và văn hóa tranh trả tiền (抢买单).',
      },
    ],
  },
];

const CN_TRICONTEXTS: TriContextPuzzle[] = [
  {
    id: 'cn-tri-da',
    indexCode: '01',
    answer: '打',
    ipa: '[dǎ]',
    hintVi: 'Động từ đơn 1 chữ cực phổ biến: ghép với gọi điện (打电话), chào hỏi (打招呼) và gõ chữ (打字).',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank: '到了河内机场，请第一时间给我_____电话。',
        meaningInContextVi: 'Gọi điện thoại (打电话)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank: '初到语言角时，要主动和外国朋友_____招呼。',
        meaningInContextVi: 'Chào hỏi làm quen (打招呼)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank: '用双语键盘_____字时，别忘了切换输入法。',
        meaningInContextVi: 'Gõ chữ trên bàn phím (打字)',
      },
    ],
    lexicalNote:
      '打 là "vua đa nghĩa" trong tiếng Trung hiện đại: từ đánh/gõ đến gọi điện (打电话), bắt xe (打车), chào hỏi (打招呼) và đóng gói đồ ăn (打包).',
    candidates: ['打', '做', '看', '拿'],
    practiceQuestId: 'cnn-arena',
  },
];

/* ========================================================================== */
/* TRACK 6: RUSSIAN (Khoa NN&VH Nga · Festival)                                   */
/* ========================================================================== */

const RU_LADDERS: NuanceLadderPuzzle[] = [
  {
    id: 'ru-ladder-speak',
    indexCode: '01',
    title: 'Thang diễn đạt từ "nói" đến "lập luận học thuật"',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Nói một câu (A2)',
    scaleMaxLabel: 'Lập luận có căn cứ (C2)',
    orderedWords: [
      {
        word: 'сказать',
        ipa: '[skəˈzatʲ]',
        pos: 'глагол',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Nói ra một câu',
        meaningVi: 'Nói, bảo (động từ hoàn thành thể cơ bản nhất)',
        nuanceNote: 'Phổ thông trong mọi câu giao tiếp hằng ngày và hỏi đường.',
        example: 'Скажите, пожалуйста, где находится аудитория?',
      },
      {
        word: 'объяснить',
        ipa: '[ɐbjɪsʲˈnʲitʲ]',
        pos: 'глагол',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Giải thích dễ hiểu',
        meaningVi: 'Giải thích rõ nguyên nhân hoặc quy tắc cho người nghe',
        nuanceNote: 'Động từ quen thuộc trong lớp học và hướng dẫn bài tập.',
        example: 'Преподаватель подробно объяснил новую грамматику.',
      },
      {
        word: 'уточнить',
        ipa: '[ʊtɐtɕˈnʲitʲ]',
        pos: 'глагол',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Làm rõ chi tiết',
        meaningVi: 'Hỏi lại hoặc bổ sung cho thông tin chính xác tuyệt đối',
        nuanceNote: 'Rất hữu ích khi chốt lịch hẹn, số liệu hoặc trao đổi chuyên môn.',
        example: 'Разрешите уточнить время начала семинара.',
      },
      {
        word: 'изложить',
        ipa: '[ɪzlɐˈʐɨtʲ]',
        pos: 'глагол',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Trình bày bài bản',
        meaningVi: 'Trình bày nội dung, tư tưởng có hệ thống và mạch lạc',
        nuanceNote: 'Văn phong báo cáo khoa học, văn bản hành chính và tóm tắt luận điểm.',
        example: 'В докладе студент чётко изложил суть проекта.',
      },
      {
        word: 'аргументировать',
        ipa: '[ərɡʊmʲɪnˈtʲirəvətʲ]',
        pos: 'глагол',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Lập luận có căn cứ',
        meaningVi: 'Chứng minh, bảo vệ quan điểm bằng hệ thống luận cứ chặt chẽ',
        nuanceNote: 'Đỉnh cao diễn đạt học thuật khi tranh biện hoặc viết luận văn TRKI-3/4.',
        example: 'Необходимо убедительно аргументировать свою позицию.',
      },
    ],
    takeaway:
      'Trong bài thi TRKI và bảo vệ đề tài Khoa Nga, chuyển dần từ "сказать" sang "уточнить", "изложить" và "аргументировать" nâng hẳn chất lượng diễn đạt.',
  },
  {
    id: 'ru-ladder-happy',
    indexCode: '02',
    title: 'Thang cường độ niềm vui & sự thán phục',
    category: 'Cường độ cảm xúc',
    scaleMinLabel: 'Vui mừng nhẹ (A2)',
    scaleMaxLabel: 'Thán phục sâu sắc (C2)',
    orderedWords: [
      {
        word: 'рад',
        ipa: '[rat]',
        pos: 'кратк. прил.',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Vui mừng khi gặp',
        meaningVi: 'Vui, mừng (rất hay dùng khi chào hỏi, gặp mặt)',
        nuanceNote: 'Tính từ ngắn quen thuộc ngay từ trình độ sơ cấp.',
        example: 'Я очень рад познакомиться с вами в университете!',
      },
      {
        word: 'доволен',
        ipa: '[dɐˈvolʲɪn]',
        pos: 'кратк. прил.',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Hài lòng với kết quả',
        meaningVi: 'Hài lòng vì công việc hoặc kết quả đạt đúng mong đợi',
        nuanceNote: 'Thường đi với cách 5 (довольны результатами).',
        example: 'Команда довольна результатами первого тестирования.',
      },
      {
        word: 'счастлив',
        ipa: '[ˈɕːasʲlʲɪf]',
        pos: 'кратк. прил.',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Hạnh phúc rạng rỡ',
        meaningVi: 'Hạnh phúc tràn đầy, vui sướng rõ rệt',
        nuanceNote: 'Cường độ cảm xúc mạnh hơn рад và доволен rất nhiều.',
        example: 'Студенты были счастливы получить приглашение на обмен.',
      },
      {
        word: 'восторжен',
        ipa: '[vɐsˈtorʐɨn]',
        pos: 'кратк. прил.',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Hân hoan, hào hứng',
        meaningVi: 'Phấn khích hân hoan cao độ, tràn ngập nhiệt tình',
        nuanceNote: 'Sắc thái biểu cảm giàu tính văn học và khen ngợi nồng nhiệt.',
        example: 'Гость был искренне восторжен тёплым приёмом студентов.',
      },
      {
        word: 'восхищён',
        ipa: '[vəsxʲɪˈɕːɵn]',
        pos: 'кратк. прил.',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Ngưỡng mộ, thán phục',
        meaningVi: 'Vô cùng thán phục, khâm phục trước tài năng hoặc chiều sâu trí tuệ',
        nuanceNote: 'Gắn với sự tôn kính và đánh giá cao về phẩm chất hoặc nghệ thuật (đi với cách 5).',
        example: 'Профессор был восхищён глубоким анализом текста.',
      },
    ],
    takeaway:
      'Người Nga phân biệt rạch ròi giữa "рад" (vui gặp gỡ), "доволен" (hài lòng công việc) và "восхищён" (thán phục giá trị trí tuệ hay nghệ thuật).',
  },
];

const RU_GRIDS: CollocationGridPuzzle[] = [
  {
    id: 'ru-grid-ulis',
    indexCode: '01',
    title: 'Mạng lưới Động từ chuyển động & Học thuật Nga',
    subtitle: 'Phân loại 16 cụm tiếng Nga theo chuyển động, phép lịch sự, học đường và thành ngữ',
    groups: [
      {
        id: 'ru-g1-motion',
        categoryTitle: 'Động từ chuyển động cơ bản',
        difficultyTier: 'Cơ bản',
        words: ['идти пешком', 'ходить на пары', 'ехать на автобусе', 'ездить в кампус'],
        explanationVi:
          'Phân biệt cặp đi bộ (идти/ходить) với đi phương tiện (ехать/ездить), và cặp một hướng với đi lại thường xuyên.',
      },
      {
        id: 'ru-g1-etiquette',
        categoryTitle: 'Phép lịch sự chào hỏi & mời',
        difficultyTier: 'Trung cấp',
        words: ['будьте добры', 'всего доброго', 'приятного аппетита', 'добро пожаловать'],
        explanationVi:
          'Bốn công thức giao tiếp thân thiện của người Nga: làm ơn/nhờ chút (будьте добры), chúc mọi điều tốt đẹp khi chia tay, chúc ngon miệng và chào mừng.',
      },
      {
        id: 'ru-g1-academic',
        categoryTitle: 'Hoạt động học thuật Khoa Nga',
        difficultyTier: 'Nâng cao',
        words: ['сдать зачёт', 'защитить диплом', 'написать курсовую', 'выступить с докладом'],
        explanationVi:
          'Bộ cụm học đường đặc trưng đại học Nga: qua môn tín chỉ (зачёт), bảo vệ khóa luận, viết tiểu luận niên khóa và trình bày tham luận.',
      },
      {
        id: 'ru-g1-idioms',
        categoryTitle: 'Thành ngữ giao tiếp tiếng Nga',
        difficultyTier: 'Bẫy từ vựng',
        words: ['ни пуха ни пера', 'дело в шляпе', 'найти общий язык', 'быть на высоте'],
        explanationVi:
          'Chúc thi tốt (ни пуха ни пера — đáp lại "к чёрту!"), việc coi như xong xuôi (дело в шляпе), tìm được tiếng nói chung và giữ phong độ xuất sắc.',
      },
    ],
  },
];

const RU_TRICONTEXTS: TriContextPuzzle[] = [
  {
    id: 'ru-tri-idti',
    indexCode: '01',
    answer: 'идти',
    ipa: '[ɪˈtʲːi]',
    hintVi: 'Động từ 4 chữ cái: đi bộ một hướng, thời gian trôi qua (время идёт) hoặc dự án tiến triển.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank: 'После занятий мне пора _____ в общежитие.',
        meaningInContextVi: 'Đi bộ về ký túc xá (идти в общежитие)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank: 'На экзамене по устному переводу время может _____ удивительно быстро.',
        meaningInContextVi: 'Thời gian trôi qua (время идёт)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank: 'Без чёткого плана разработка проекта будет _____ очень медленно.',
        meaningInContextVi: 'Diễn ra, tiến triển (работа идёт медленно)',
      },
    ],
    lexicalNote:
      'ИДТИ không chỉ là "đi bộ": trong tiếng Nga nó còn diễn tả thời gian trôi, mưa tuyết rơi (идёт дождь), phim chiếu và công việc vận hành.',
    candidates: ['идти', 'ехать', 'нести', 'вести'],
    practiceQuestId: 'uet-bridge',
  },
];

/* ========================================================================== */
/* EXPORTED Festival MULTILANG TRACK REGISTRY                                     */
/* ========================================================================== */

export const ULIS_FACULTY_TRACKS: FacultyLanguageTrack[] = [
  {
    id: 'en',
    code: 'EN',
    label: 'EN · Anh',
    shortLabel: 'Tiếng Anh',
    facultyTag: 'Khoa Tiếng Anh · Festival',
    mode1Badge: 'A2 → C2',
    mode1Hint: 'Xếp 5 từ theo thang sắc thái A2 → C2.',
    mode2Hint: 'Chọn 1 chủ đề, rồi ghép 4 từ cùng nhóm.',
    mode3Hint: 'Tìm 1 từ điền vừa cả 3 ngữ cảnh.',
    ladders: NUANCE_LADDERS,
    grids: COLLOCATION_GRIDS,
    tricontexts: TRICONTEXT_PUZZLES,
  },
  {
    id: 'kr',
    code: 'KR',
    label: 'KR · Hàn',
    shortLabel: 'Tiếng Hàn',
    facultyTag: 'Khoa NN&VH Hàn Quốc · Festival',
    mode1Badge: 'Thang Kính ngữ A2 → C2',
    mode1Hint: 'Xếp 5 biểu đạt từ thân mật (Banmal) đến kính ngữ.',
    mode2Hint: 'Chọn 1 chủ đề, rồi gom 4 cụm tiếng Hàn tương ứng.',
    mode3Hint: 'Tìm 1 từ tiếng Hàn điền vừa cả 3 ngữ cảnh.',
    ladders: KR_LADDERS,
    grids: KR_GRIDS,
    tricontexts: KR_TRICONTEXTS,
  },
  {
    id: 'jp',
    code: 'JP',
    label: 'JP · Nhật',
    shortLabel: 'Tiếng Nhật',
    facultyTag: 'Khoa NN&VH Nhật Bản · Festival',
    mode1Badge: 'Thang Kính ngữ A2 → C2',
    mode1Hint: 'Xếp 5 cách nói từ thân mật đến kính ngữ (Keigo).',
    mode2Hint: 'Chọn 1 chủ đề, rồi ghép 4 biểu đạt tiếng Nhật.',
    mode3Hint: 'Tìm 1 từ tiếng Nhật điền vừa cả 3 ngữ cảnh.',
    ladders: JP_LADDERS,
    grids: JP_GRIDS,
    tricontexts: JP_TRICONTEXTS,
  },
  {
    id: 'fr',
    code: 'FR',
    label: 'FR · Pháp',
    shortLabel: 'Tiếng Pháp',
    facultyTag: 'Khoa NN&VH Pháp · Festival',
    mode1Badge: 'A2 → C2',
    mode1Hint: 'Xếp 5 từ tiếng Pháp từ thân mật (A2) đến học thuật (C2).',
    mode2Hint: 'Chọn 1 chủ đề, rồi ghép 4 cụm tiếng Pháp tương ứng.',
    mode3Hint: 'Tìm 1 động từ tiếng Pháp điền vừa 3 ngữ cảnh.',
    ladders: FR_LADDERS,
    grids: FR_GRIDS,
    tricontexts: FR_TRICONTEXTS,
  },
  {
    id: 'cn',
    code: 'CN',
    label: 'CN · Trung',
    shortLabel: 'Tiếng Trung',
    facultyTag: 'Khoa NN&VH Trung Quốc · Festival',
    mode1Badge: 'A2 → C2',
    mode1Hint: 'Xếp 5 từ từ khẩu ngữ HSK2 (A2) đến học thuật HSK6 (C2).',
    mode2Hint: 'Chọn 1 chủ đề, rồi gom 4 cụm tiếng Trung cùng nhóm.',
    mode3Hint: 'Tìm 1 chữ Hán điền vừa cả 3 ngữ cảnh.',
    ladders: CN_LADDERS,
    grids: CN_GRIDS,
    tricontexts: CN_TRICONTEXTS,
  },
  {
    id: 'ru',
    code: 'RU',
    label: 'RU · Nga',
    shortLabel: 'Tiếng Nga',
    facultyTag: 'Khoa NN&VH Nga · Festival',
    mode1Badge: 'A2 → C2',
    mode1Hint: 'Xếp 5 từ từ đời thường (A2) đến học thuật (C2).',
    mode2Hint: 'Chọn 1 chủ đề, rồi gom 4 cụm tiếng Nga tương ứng.',
    mode3Hint: 'Tìm 1 động từ tiếng Nga điền vừa 3 ngữ cảnh.',
    ladders: RU_LADDERS,
    grids: RU_GRIDS,
    tricontexts: RU_TRICONTEXTS,
  },
];
