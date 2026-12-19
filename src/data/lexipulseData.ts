/**
 * LEXIPULSE (Festival x UET) — Lexical Nuance, Collocation Matrix & Polysemy Data
 * Multilingual lexical nuance & pragmatic communication datasets.
 */

export type NuanceCategory =
  | 'Cường độ cảm xúc'
  | 'Độ trang trọng (Register)'
  | 'Học thuật IELTS'
  | 'Giao tiếp Công sở';

export interface NuanceWord {
  word: string;
  ipa: string;
  pos: string;
  level: 1 | 2 | 3 | 4 | 5;
  cefr?: 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  quickHintVi?: string;
  meaningVi: string;
  nuanceNote: string;
  example: string;
}

export interface NuanceLadderPuzzle {
  id: string;
  indexCode: string;
  title: string;
  category: NuanceCategory;
  scaleMinLabel: string;
  scaleMaxLabel: string;
  orderedWords: [NuanceWord, NuanceWord, NuanceWord, NuanceWord, NuanceWord];
  takeaway: string;
}

export type GridDifficultyTier =
  | 'Cơ bản'
  | 'Trung cấp'
  | 'Nâng cao'
  | 'Bẫy từ vựng';

export interface CollocationGroup {
  id: string;
  categoryTitle: string;
  difficultyTier: GridDifficultyTier;
  words: [string, string, string, string];
  explanationVi: string;
}

export interface CollocationGridPuzzle {
  id: string;
  indexCode: string;
  title: string;
  subtitle: string;
  groups: [
    CollocationGroup,
    CollocationGroup,
    CollocationGroup,
    CollocationGroup,
  ];
}

export type TriContextDomain =
  | 'Đời sống'
  | 'Học thuật'
  | 'Công nghệ & Kinh doanh';

export interface TriContextSentence {
  domain: TriContextDomain;
  sentenceWithBlank: string;
  meaningInContextVi: string;
}

export interface TriContextPuzzle {
  id: string;
  indexCode: string;
  answer: string;
  ipa: string;
  hintVi: string;
  sentences: [TriContextSentence, TriContextSentence, TriContextSentence];
  lexicalNote: string;
  candidates: [string, string, string, string];
  practiceQuestId: string;
}

/* ========================================================================== */
/* MODE 1: NUANCE LADDERS (01..08)                                            */
/* ========================================================================== */

export const NUANCE_LADDERS: NuanceLadderPuzzle[] = [
  {
    id: 'ladder-04',
    indexCode: '01',
    title: 'Độ trang trọng khi thông báo / truyền đạt tin tức',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Nói chuyện thường ngày (A2)',
    scaleMaxLabel: 'Văn bản ngoại giao / Cấp cao (C2)',
    orderedWords: [
      {
        word: 'tell',
        ipa: '/tel/',
        pos: 'verb',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Nói cho biết',
        meaningVi: 'Nói cho biết',
        nuanceNote: 'Trực tiếp, khẩu ngữ phổ thông trong mọi cuộc trò chuyện.',
        example: 'Tell me when you arrive at the main gate.',
      },
      {
        word: 'inform',
        ipa: '/ɪnˈfɔːrm/',
        pos: 'verb',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Thông báo chính thức',
        meaningVi: 'Thông báo rõ ràng, lịch sự và chính thức',
        nuanceNote: 'Chuẩn mực chuyên nghiệp cho thư từ công việc và nhà trường.',
        example: 'We are writing to inform applicants of the interview schedule.',
      },
      {
        word: 'brief',
        ipa: '/briːf/',
        pos: 'verb',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Báo cáo tóm tắt nhanh',
        meaningVi: 'Báo cáo ngắn gọn, cập nhật đầu việc trọng tâm',
        nuanceNote: 'Chuyên dùng trong họp nhóm/công sở khi tóm tắt tình hình nhanh.',
        example: 'Please brief the team on the schedule change before noon.',
      },
      {
        word: 'notify',
        ipa: '/ˈnəʊtɪfaɪ/',
        pos: 'verb',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Báo theo thủ tục',
        meaningVi: 'Thông báo theo quy trình / thủ tục',
        nuanceNote: 'Gắn với nghĩa vụ hành chính, hệ thống hoặc thông báo pháp lý.',
        example: 'Participants must notify the coordinator 24 hours in advance.',
      },
      {
        word: 'apprise',
        ipa: '/əˈpraɪz/',
        pos: 'verb',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Trình báo cấp thẩm quyền',
        meaningVi: 'Cập nhật đầy đủ tình hình cho cấp có thẩm quyền',
        nuanceNote: 'Rất trang trọng (thường đi với "apprise someone of something").',
        example: 'The committee was kept apprised of all pilot outcomes.',
      },
    ],
    takeaway:
      'Từ "tell" (A2) đến "inform → brief → notify → apprise" (C2) đều mang nghĩa truyền tin, nhưng khác biệt ở khoảng cách xã hội và mức độ quy trình hóa của ngữ cảnh.',
  },
  {
    id: 'ladder-03',
    indexCode: '02',
    title: 'Độ trang trọng của hành động "xem xét / kiểm tra"',
    category: 'Độ trang trọng (Register)',
    scaleMinLabel: 'Khẩu ngữ thân mật (A2)',
    scaleMaxLabel: 'Hàn lâm / Thẩm định gắt gao (C2)',
    orderedWords: [
      {
        word: 'check out',
        ipa: '/tʃek aʊt/',
        pos: 'phrasal v',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Ngó qua, xem thử',
        meaningVi: 'Ngó qua, xem thử cho biết',
        nuanceNote: 'Rất thân mật, dùng với bạn bè hoặc giới thiệu nhanh.',
        example: 'Check out this new vocabulary app we built over the weekend.',
      },
      {
        word: 'examine',
        ipa: '/ɪɡˈzæmɪn/',
        pos: 'verb',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Xem xét, khảo sát kỹ',
        meaningVi: 'Xem xét kỹ lưỡng, khảo sát chi tiết',
        nuanceNote: 'Trang trọng vừa phải, thường dùng khi phân tích bài viết hay số liệu.',
        example: 'Let’s examine the survey results together after class.',
      },
      {
        word: 'inspect',
        ipa: '/ɪnˈspekt/',
        pos: 'verb',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Kiểm tra tận nơi',
        meaningVi: 'Kiểm tra thực tế, thanh tra hiện trường hoặc chất lượng',
        nuanceNote: 'Nhấn mạnh việc rà từng hạng mục để phát hiện lỗi hoặc đảm bảo an toàn.',
        example: 'Technicians inspected the audio equipment before the seminar.',
      },
      {
        word: 'audit',
        ipa: '/ˈɔːdɪt/',
        pos: 'verb',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Kiểm toán theo chuẩn',
        meaningVi: 'Kiểm toán, rà soát chính thức theo bộ tiêu chuẩn',
        nuanceNote: 'Dùng trong tài chính, bảo mật, chất lượng quy trình ở cấp tổ chức.',
        example: 'An external team will audit our language assessment logs.',
      },
      {
        word: 'scrutinize',
        ipa: '/ˈskruːtɪnaɪz/',
        pos: 'verb',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Soi xét cực kỳ gắt',
        meaningVi: 'Soi xét tỉ mỉ từng chi tiết, thẩm định gắt',
        nuanceNote: 'Mức trang trọng và kỹ lưỡng cao nhất, hay dùng trong phản biện/hội đồng.',
        example: 'Every assumption was scrutinized by the evaluation panel.',
      },
    ],
    takeaway:
      'Chọn sai Register khiến câu văn bị "lệch tông": tránh dùng "check out" (A2) trong báo cáo khoa học, và không cần dùng "audit" hay "scrutinize" (C1–C2) khi nhắn tin rủ bạn.',
  },
  {
    id: 'ladder-01',
    indexCode: '03',
    title: 'Thang cường độ không hài lòng & tức giận',
    category: 'Cường độ cảm xúc',
    scaleMinLabel: 'Hơi phiền lòng nhẹ (A2)',
    scaleMaxLabel: 'Phẫn nộ tột độ (C2)',
    orderedWords: [
      {
        word: 'annoyed',
        ipa: '/əˈnɔɪd/',
        pos: 'adj',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Hơi khó chịu nhẹ',
        meaningVi: 'Hơi khó chịu, bực nhẹ',
        nuanceNote: 'Cảm giác thoáng qua trước những phiền toái nhỏ hằng ngày.',
        example: 'She felt mildly annoyed by the constant background chatter.',
      },
      {
        word: 'irritated',
        ipa: '/ˈɪrɪteɪtɪd/',
        pos: 'adj',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Cáu kỉnh vì lặp lại',
        meaningVi: 'Bực dọc, cáu kỉnh vì lặp lại',
        nuanceNote: 'Mạnh hơn annoyed một bậc, thường do việc khó chịu kéo dài.',
        example: 'He grew irritated after receiving three identical reminder emails.',
      },
      {
        word: 'indignant',
        ipa: '/ɪnˈdɪɡnənt/',
        pos: 'adj',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Bất bình vì vô lý',
        meaningVi: 'Bất bình, phẫn nộ vì thấy thiếu công bằng hoặc vô lý',
        nuanceNote: 'Cơn giận có lý do đạo đức/quyền lợi rõ rệt, trang trọng hơn irritated.',
        example: 'Students were indignant at the sudden change in grading rules.',
      },
      {
        word: 'furious',
        ipa: '/ˈfjʊəriəs/',
        pos: 'adj',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Rất giận dữ, nổi nóng',
        meaningVi: 'Rất giận dữ, nổi nóng',
        nuanceNote: 'Cường độ cao rõ rệt, thường bộc lộ ra lời nói hoặc hành động.',
        example: 'The client was furious about the unannounced schedule change.',
      },
      {
        word: 'livid',
        ipa: '/ˈlɪvɪd/',
        pos: 'adj',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Tím mặt vì phẫn nộ',
        meaningVi: 'Tím mặt vì giận, phẫn nộ tột độ',
        nuanceNote: 'Mức cao nhất trong giao tiếp tự nhiên, gần như mất bình tĩnh.',
        example: 'She was livid when she discovered her data had been deleted.',
      },
    ],
    takeaway:
      'Đừng dùng "angry" cho mọi tình huống: phân biệt giữa bực dọc nhỏ (annoyed/irritated), bất bình trước sự vô lý (indignant) và giận dữ tột độ (furious/livid).',
  },
  {
    id: 'ladder-02',
    indexCode: '04',
    title: 'Thang mức độ đồng thuận & ủng hộ quan điểm',
    category: 'Cường độ cảm xúc',
    scaleMinLabel: 'Chấp nhận cơ bản (A2)',
    scaleMaxLabel: 'Bảo vệ & thúc đẩy hết mình (C2)',
    orderedWords: [
      {
        word: 'accept',
        ipa: '/əkˈsept/',
        pos: 'verb',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Chấp nhận đồng ý',
        meaningVi: 'Chấp nhận phương án hoặc đề xuất được đưa ra',
        nuanceNote: 'Mức cơ bản nhất: đồng ý tiếp nhận, có thể chưa hào hứng cổ vũ.',
        example: 'They accepted the revised deadline for the group presentation.',
      },
      {
        word: 'support',
        ipa: '/səˈpɔːrt/',
        pos: 'verb',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Ủng hộ phương án',
        meaningVi: 'Ủng hộ, đứng về phía quan điểm hoặc kế hoạch',
        nuanceNote: 'Thể hiện sự đồng tình tích cực và sẵn sàng hỗ trợ.',
        example: 'Most classmates support adding more speaking clubs on campus.',
      },
      {
        word: 'endorse',
        ipa: '/ɪnˈdɔːrs/',
        pos: 'verb',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Công khai tán thành',
        meaningVi: 'Công khai tán thành, chứng thực chính thức',
        nuanceNote: 'Thể hiện sự ủng hộ có trọng lượng trước tập thể hoặc công chúng.',
        example: 'The faculty board endorsed the bilingual exchange initiative.',
      },
      {
        word: 'advocate',
        ipa: '/ˈædvəkeɪt/',
        pos: 'verb',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Cổ vũ, đề xuất',
        meaningVi: 'Chủ động cổ vũ, đề xuất chính sách',
        nuanceNote: 'Không chỉ gật đầu mà còn lên tiếng thuyết phục người khác.',
        example: 'Educators advocate integrating pragmatic tasks into curricula.',
      },
      {
        word: 'champion',
        ipa: '/ˈtʃæmpiən/',
        pos: 'verb',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Bảo vệ đến cuối cùng',
        meaningVi: 'Đấu tranh bảo vệ & dẫn dắt đến cùng',
        nuanceNote: 'Cường độ cam kết mạnh nhất, gắn với vai trò người tiên phong.',
        example: 'She championed open-access language tools across the university.',
      },
    ],
    takeaway:
      'Trong viết luận và tranh biện, chuyển từ "agree" sang đúng bậc (accept → support → endorse → advocate → champion) giúp lập luận sắc nét hơn hẳn.',
  },
  {
    id: 'ladder-05',
    indexCode: '05',
    title: 'Mức độ giảm sút số liệu trong IELTS Writing Task 1',
    category: 'Học thuật IELTS',
    scaleMinLabel: 'Nhích giảm nhẹ (A2)',
    scaleMaxLabel: 'Lao dốc đột ngột (C2)',
    orderedWords: [
      {
        word: 'dip',
        ipa: '/dɪp/',
        pos: 'verb',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Chùng nhẹ rồi hồi',
        meaningVi: 'Chùng xuống nhẹ rồi thường hồi lại',
        nuanceNote: 'Biến động nhỏ và mang tính tạm thời trên đường biểu đồ.',
        example: 'Attendance dipped slightly in August before rebounding in September.',
      },
      {
        word: 'decline',
        ipa: '/dɪˈklaɪn/',
        pos: 'verb',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Giảm dần đều đặn',
        meaningVi: 'Giảm dần theo xu hướng ổn định',
        nuanceNote: 'Diễn đạt xu hướng đi xuống đều đặn, mang sắc thái học thuật chuẩn.',
        example: 'Print newspaper readership declined steadily over the decade.',
      },
      {
        word: 'drop',
        ipa: '/drɒp/',
        pos: 'verb',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Giảm xuống rõ rệt',
        meaningVi: 'Giảm rõ rệt một khoảng đáng kể',
        nuanceNote: 'Mạnh và rõ nét hơn decline, phù hợp với bước giảm dễ thấy.',
        example: 'Error rates dropped from 32% to 18% after the second trial.',
      },
      {
        word: 'plunge',
        ipa: '/plʌndʒ/',
        pos: 'verb',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Giảm mạnh và nhanh',
        meaningVi: 'Giảm mạnh và nhanh',
        nuanceNote: 'Dùng khi đồ thị đi xuống dốc đứng trong thời gian ngắn.',
        example: 'Bookings plunged following the sudden policy restriction.',
      },
      {
        word: 'plummet',
        ipa: '/ˈplʌmɪt/',
        pos: 'verb',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Rơi thẳng đứng thảm khốc',
        meaningVi: 'Rơi thẳng đứng, sụt giảm thảm khốc',
        nuanceNote: 'Cường độ cực đại; không thêm trạng từ thừa như "very rapidly".',
        example: 'Consumer confidence plummeted to a ten-year low within weeks.',
      },
    ],
    takeaway:
      'Nguyên tắc vàng IELTS: động từ mạnh như "plunge" hay "plummet" đã tự chứa nghĩa "nhanh và sâu", tránh ghép thừa trạng từ kiểu "plummeted slightly".',
  },
  {
    id: 'ladder-06',
    indexCode: '06',
    title: 'Thang độ chắc chắn trong lập luận học thuật (Hedging → Boosting)',
    category: 'Học thuật IELTS',
    scaleMinLabel: 'Phỏng đoán dè dặt (A2)',
    scaleMaxLabel: 'Khẳng định có bằng chứng vững chắc (C2)',
    orderedWords: [
      {
        word: 'guess',
        ipa: '/ɡes/',
        pos: 'verb',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Phỏng đoán khi chưa chắc',
        meaningVi: 'Đoán chừng khi chưa có số liệu hoặc căn cứ chắc chắn',
        nuanceNote: 'Độ chắc chắn thấp nhất và mang tính khẩu ngữ; ít dùng trong bài luận chuẩn.',
        example: 'Without survey data, we can only guess why attendance fell.',
      },
      {
        word: 'suggest',
        ipa: '/səˈdʒest/',
        pos: 'verb',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Gợi mở xu hướng',
        meaningVi: 'Gợi mở xu hướng có thể xảy ra',
        nuanceNote: 'Động từ hedging kinh điển giúp tránh quy chụp tuyệt đối.',
        example: 'Preliminary scores suggest a link between context clues and recall.',
      },
      {
        word: 'indicate',
        ipa: '/ˈɪndɪkeɪt/',
        pos: 'verb',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Chỉ ra dấu hiệu rõ',
        meaningVi: 'Chỉ ra dấu hiệu rõ ràng từ dữ liệu',
        nuanceNote: 'Vững hơn suggest, có số liệu quan sát làm điểm tựa.',
        example: 'Survey logs indicate higher retention among active participants.',
      },
      {
        word: 'demonstrate',
        ipa: '/ˈdemənstreɪt/',
        pos: 'verb',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Chứng minh qua kết quả',
        meaningVi: 'Chứng minh trực quan qua kết quả',
        nuanceNote: 'Mức khẳng định cao, đòi hỏi quy trình kiểm chứng rõ ràng.',
        example: 'The pilot study demonstrates a 28% gain in nuance accuracy.',
      },
      {
        word: 'establish',
        ipa: '/ɪˈstæblɪʃ/',
        pos: 'verb',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Xác lập chân lý vững',
        meaningVi: 'Xác lập chân lý / mối quan hệ nhân quả vững chắc',
        nuanceNote: 'Độ chắc chắn cao nhất, chỉ dùng khi bằng chứng đã được kiểm nghiệm lặp lại.',
        example: 'Longitudinal trials established a causal link between input and fluency.',
      },
    ],
    takeaway:
      'Viết học thuật không phải lúc nào cũng khẳng định 100%: biết nâng bậc từ "guess" → "suggest" → "indicate" tới "demonstrate/establish" thể hiện tư duy phản biện chuẩn mực.',
  },
  {
    id: 'ladder-07',
    indexCode: '07',
    title: 'Mức độ cấp bách của nhiệm vụ trong môi trường công sở',
    category: 'Giao tiếp Công sở',
    scaleMinLabel: 'Không bắt buộc / Linh hoạt (A2)',
    scaleMaxLabel: 'Sống còn / Không thể trì hoãn (C2)',
    orderedWords: [
      {
        word: 'optional',
        ipa: '/ˈɒpʃənl/',
        pos: 'adj',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Tùy chọn, không ép',
        meaningVi: 'Tùy chọn, có thể bỏ qua',
        nuanceNote: 'Không tạo áp lực tiến độ, người nhận tự quyết định.',
        example: 'Adding a voice reflection is completely optional for this round.',
      },
      {
        word: 'timely',
        ipa: '/ˈtaɪmli/',
        pos: 'adj',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Đúng lúc, kịp thời',
        meaningVi: 'Đúng lúc, kịp thời để phát huy tác dụng',
        nuanceNote: 'Nhấn mạnh giá trị của việc làm đúng thời điểm hơn là sự hối thúc.',
        example: 'We appreciate your timely feedback before Friday’s review.',
      },
      {
        word: 'pressing',
        ipa: '/ˈpresɪŋ/',
        pos: 'adj',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Đáng ưu tiên giải quyết',
        meaningVi: 'Đáng ưu tiên giải quyết sớm',
        nuanceNote: 'Vấn đề đang tích tụ và cần được đưa lên đầu danh sách.',
        example: 'Onboarding clarity remains our most pressing UX concern.',
      },
      {
        word: 'urgent',
        ipa: '/ˈɜːrdʒənt/',
        pos: 'adj',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Khẩn cấp, xử lý ngay',
        meaningVi: 'Khẩn cấp, cần xử lý ngay lập tức',
        nuanceNote: 'Đòi hỏi hành động tức thì nhưng chưa chắc mang tính sống còn.',
        example: 'Please treat this API key rotation as urgent.',
      },
      {
        word: 'critical',
        ipa: '/ˈkrɪtɪkl/',
        pos: 'adj',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Sống còn, nghiêm trọng nhất',
        meaningVi: 'Then chốt / Nghiêm trọng bậc nhất',
        nuanceNote: 'Nếu chậm trễ hoặc sai sót, toàn bộ hệ thống hoặc dự án sẽ sụp đổ.',
        example: 'Fixing the authentication bypass is critical before launch.',
      },
    ],
    takeaway:
      'Lạm dụng từ "urgent" trong mọi email sẽ làm mất trọng lượng thông điệp; hãy phân biệt việc "kịp thời" (timely), "đáng ưu tiên" (pressing) và "sống còn" (critical).',
  },
  {
    id: 'ladder-08',
    indexCode: '08',
    title: 'Mức độ phản biện trong thảo luận & ra quyết định nhóm',
    category: 'Giao tiếp Công sở',
    scaleMinLabel: 'Đặt câu hỏi gợi mở nhẹ (A2)',
    scaleMaxLabel: 'Phủ quyết chính thức (C2)',
    orderedWords: [
      {
        word: 'question',
        ipa: '/ˈkwestʃən/',
        pos: 'verb',
        level: 1,
        cefr: 'A2',
        quickHintVi: 'Đặt nghi vấn nhẹ',
        meaningVi: 'Đặt nghi vấn nhẹ để kiểm tra lại',
        nuanceNote: 'Thăm dò hợp tác, chưa mang ý bác bỏ trực diện.',
        example: 'I would question whether five minutes is enough for setup.',
      },
      {
        word: 'challenge',
        ipa: '/ˈtʃælɪndʒ/',
        pos: 'verb',
        level: 2,
        cefr: 'B1',
        quickHintVi: 'Chất vấn độ vững',
        meaningVi: 'Chất vấn lập luận để thử độ vững',
        nuanceNote: 'Tranh luận mang tính xây dựng, yêu cầu đối phương bảo vệ quan điểm.',
        example: 'She constructively challenged the assumption behind the pricing tier.',
      },
      {
        word: 'object to',
        ipa: '/əbˈdʒekt tuː/',
        pos: 'phrasal v',
        level: 3,
        cefr: 'B2',
        quickHintVi: 'Không đồng tình rõ',
        meaningVi: 'Bày tỏ sự không đồng tình rõ ràng',
        nuanceNote: 'Chính thức ghi nhận điểm bất đồng về một điều khoản cụ thể.',
        example: 'Two members objected to publishing raw survey comments.',
      },
      {
        word: 'oppose',
        ipa: '/əˈpəʊz/',
        pos: 'verb',
        level: 4,
        cefr: 'C1',
        quickHintVi: 'Phản đối mạnh toàn bộ',
        meaningVi: 'Phản đối mạnh mẽ toàn bộ phương án',
        nuanceNote: 'Lập trường đối lập rõ rệt, thường đi kèm đề xuất thay thế.',
        example: 'The student union opposed cutting funding for language clubs.',
      },
      {
        word: 'veto',
        ipa: '/ˈviːtəʊ/',
        pos: 'verb',
        level: 5,
        cefr: 'C2',
        quickHintVi: 'Phủ quyết đình chỉ ngay',
        meaningVi: 'Phủ quyết có hiệu lực đình chỉ',
        nuanceNote: 'Quyền bác bỏ tối hậu, chặn đứng đề xuất bất kể ý kiến số đông.',
        example: 'The security lead vetoed deploying without rate limiting.',
      },
    ],
    takeaway:
      'Khi muốn góp ý với giảng viên hoặc đồng nghiệp quốc tế, hãy bắt đầu từ "question" hoặc "challenge" thay vì nhảy ngay sang "oppose".',
  },
];

/* ========================================================================== */
/* MODE 2: 4x4 COLLOCATION GRIDS (01..06)                                     */
/* ========================================================================== */

export const COLLOCATION_GRIDS: CollocationGridPuzzle[] = [
  {
    id: 'grid-01',
    indexCode: '01',
    title: 'Động từ kết hợp danh từ (Make · Do · Take · Pay)',
    subtitle: 'Tìm 4 nhóm 4 cụm từ kết hợp đúng với từng động từ hạt nhân',
    groups: [
      {
        id: 'g1-make',
        categoryTitle: 'Cụm danh từ đi với MAKE',
        difficultyTier: 'Cơ bản',
        words: ['an effort', 'progress', 'a decision', 'a mistake'],
        explanationVi:
          'MAKE gắn với việc tạo ra kết quả, lựa chọn hoặc sự tiến bộ: make an effort, make progress, make a decision, make a mistake.',
      },
      {
        id: 'g1-do',
        categoryTitle: 'Cụm danh từ đi với DO',
        difficultyTier: 'Trung cấp',
        words: ['research', 'harm', 'justice', 'a favor'],
        explanationVi:
          'DO dùng cho hoạt động nghiên cứu hoặc tác động/nghĩa vụ: do research, do harm, do justice (to), do someone a favor.',
      },
      {
        id: 'g1-take',
        categoryTitle: 'Cụm danh từ đi với TAKE',
        difficultyTier: 'Nâng cao',
        words: ['precedence', 'account of', 'measures', 'effect'],
        explanationVi:
          'Các cụm học thuật chuẩn đi với TAKE: take precedence (ưu tiên hơn), take account of (tính đến), take measures, take effect.',
      },
      {
        id: 'g1-pay',
        categoryTitle: 'Cụm danh từ đi với PAY',
        difficultyTier: 'Bẫy từ vựng',
        words: ['heed', 'tribute', 'attention', 'the price'],
        explanationVi:
          'PAY không chỉ dùng cho tiền bạc: pay heed to (lưu tâm), pay tribute to (tri ân), pay attention, pay the price.',
      },
    ],
  },
  {
    id: 'grid-02',
    indexCode: '02',
    title: 'Mạng lưới Collocation Học thuật IELTS',
    subtitle: 'Nhóm 16 từ học thuật theo đúng chức năng kết hợp câu',
    groups: [
      {
        id: 'g2-solve',
        categoryTitle: 'Động từ xử lý / giảm nhẹ vấn đề',
        difficultyTier: 'Cơ bản',
        words: ['address', 'tackle', 'alleviate', 'mitigate'],
        explanationVi:
          'Thay cho "solve", bốn động từ này chuyên đi với problem/risk/impact: address & tackle (xử lý trực tiếp), alleviate & mitigate (giảm nhẹ hậu quả).',
      },
      {
        id: 'g2-adverbs',
        categoryTitle: 'Trạng từ nhấn mạnh sự đối lập',
        difficultyTier: 'Trung cấp',
        words: ['markedly', 'starkly', 'fundamentally', 'radically'],
        explanationVi:
          'Các trạng từ tạo sức nặng học thuật khi so sánh đối chiếu: markedly different, starkly contrast, fundamentally flawed, radically alter.',
      },
      {
        id: 'g2-gap',
        categoryTitle: 'Danh từ sau "bridge / narrow the ___"',
        difficultyTier: 'Nâng cao',
        words: ['gap', 'divide', 'chasm', 'disparity'],
        explanationVi:
          'Nhóm danh từ chỉ khoảng cách bất bình đẳng thường đi sau bridge/narrow: bridge the gap / divide / chasm, reduce disparity.',
      },
      {
        id: 'g2-debate',
        categoryTitle: 'Tính từ chỉ chủ đề gây tranh cãi',
        difficultyTier: 'Bẫy từ vựng',
        words: ['contentious', 'polarizing', 'divisive', 'controversial'],
        explanationVi:
          'Bốn tính từ mô tả chủ đề dễ gây chia rẽ luồng ý kiến trong bài luận xã hội (a contentious issue, a polarizing policy).',
      },
    ],
  },
  {
    id: 'grid-03',
    indexCode: '03',
    title: 'Từ vựng Điều hành & Thảo luận Công sở',
    subtitle: 'Phân loại 16 thuật ngữ họp hành, tiến độ và đồng thuận',
    groups: [
      {
        id: 'g3-meeting',
        categoryTitle: 'Động từ điều hành phiên họp',
        difficultyTier: 'Cơ bản',
        words: ['convene', 'chair', 'moderate', 'adjourn'],
        explanationVi:
          'Trình tự một buổi họp chuyên nghiệp: convene (triệu tập), chair/moderate (chủ trì/điều phối), adjourn (tạm nghỉ/bế mạc).',
      },
      {
        id: 'g3-project',
        categoryTitle: 'Thuật ngữ quản trị dự án',
        difficultyTier: 'Trung cấp',
        words: ['benchmark', 'milestone', 'bottleneck', 'deliverable'],
        explanationVi:
          'Thuật ngữ quản trị dự án: benchmark (chuẩn đối chiếu), milestone (cột mốc), bottleneck (điểm nghẽn), deliverable (sản phẩm bàn giao).',
      },
      {
        id: 'g3-align',
        categoryTitle: 'Từ vựng về đồng thuận nhóm',
        difficultyTier: 'Nâng cao',
        words: ['unanimous', 'consensus', 'compromise', 'alignment'],
        explanationVi:
          'Xoay quanh sự thống nhất trong nhóm: unanimous (nhất trí 100%), consensus (đồng thuận chung), compromise (thỏa hiệp), alignment (cùng hướng).',
      },
      {
        id: 'g3-defer',
        categoryTitle: 'Động từ hoãn hoặc tạm dừng',
        difficultyTier: 'Bẫy từ vựng',
        words: ['shelve', 'defer', 'postpone', 'suspend'],
        explanationVi:
          'Cẩn thận phân biệt sắc thái hoãn: shelve (xếp xó tạm thời), defer (chuyển sang sau vì tôn trọng/quy trình), postpone (dời lịch), suspend (tạm đình chỉ).',
      },
    ],
  },
  {
    id: 'grid-04',
    indexCode: '04',
    title: 'Bẫy Giới từ đi kèm Tính từ (Adjective + Preposition)',
    subtitle: 'Gom 16 tính từ học thuật theo đúng giới từ bắt buộc đi sau',
    groups: [
      {
        id: 'g4-to',
        categoryTitle: 'Tính từ + TO (chịu tác động)',
        difficultyTier: 'Cơ bản',
        words: ['susceptible', 'prone', 'vulnerable', 'impervious'],
        explanationVi:
          'Đều bắt buộc dùng TO: susceptible to, prone to, vulnerable to (dễ tổn thương), và từ trái nghĩa impervious to (miễn nhiễm trước).',
      },
      {
        id: 'g4-with',
        categoryTitle: 'Tính từ + WITH (tương thích / chứa đầy)',
        difficultyTier: 'Trung cấp',
        words: ['compatible', 'consistent', 'replete', 'fraught'],
        explanationVi:
          'Kết hợp với WITH: compatible with, consistent with, replete with (đầy ắp), fraught with (đầy rẫy rủi ro).',
      },
      {
        id: 'g4-of',
        categoryTitle: 'Tính từ + OF (thiếu vắng / gợi nhớ)',
        difficultyTier: 'Nâng cao',
        words: ['devoid', 'reminiscent', 'indicative', 'capable'],
        explanationVi:
          'Bắt buộc dùng OF: devoid of (hoàn toàn thiếu), reminiscent of (gợi nhớ), indicative of (cho thấy dấu hiệu), capable of.',
      },
      {
        id: 'g4-from',
        categoryTitle: 'Tính từ + FROM (tách biệt / miễn trừ)',
        difficultyTier: 'Bẫy từ vựng',
        words: ['exempt', 'immune', 'distinct', 'derived'],
        explanationVi:
          'Bẫy hay nhầm với "to" hoặc "of": exempt from (miễn khỏi), immune from (miễn trừ trách nhiệm), distinct from (khác biệt với), derived from.',
      },
    ],
  },
  {
    id: 'grid-05',
    indexCode: '05',
    title: 'Hệ sinh thái Công nghệ & Sản phẩm Số (Festival × UET)',
    subtitle: 'Kết nối ngôn ngữ kỹ thuật phần mềm và phát triển sản phẩm',
    groups: [
      {
        id: 'g5-release',
        categoryTitle: 'Giai đoạn phát hành sản phẩm',
        difficultyTier: 'Cơ bản',
        words: ['prototype', 'iteration', 'deployment', 'rollout'],
        explanationVi:
          'Từ bản thử nghiệm (prototype), vòng lặp cải tiến (iteration) đến triển khai (deployment) và ra mắt từng đợt (rollout).',
      },
      {
        id: 'g5-arch',
        categoryTitle: 'Tính từ kiến trúc hệ thống',
        difficultyTier: 'Trung cấp',
        words: ['scalable', 'resilient', 'modular', 'redundant'],
        explanationVi:
          'Tính chất kỹ thuật cốt lõi: scalable (mở rộng được), resilient (chịu lỗi tốt), modular (tách mô-đun), redundant (dự phòng an toàn).',
      },
      {
        id: 'g5-fix',
        categoryTitle: 'Động từ gỡ lỗi & tối ưu code',
        difficultyTier: 'Nâng cao',
        words: ['debug', 'refactor', 'patch', 'troubleshoot'],
        explanationVi:
          'Động từ thao tác kỹ thuật: debug (gỡ lỗi), refactor (tối ưu cấu trúc code), patch (vá lỗi nhanh), troubleshoot (khoanh vùng sự cố).',
      },
      {
        id: 'g5-issue',
        categoryTitle: 'Sự cố & chi phí hiệu năng',
        difficultyTier: 'Bẫy từ vựng',
        words: ['latency', 'overhead', 'glitch', 'regression'],
        explanationVi:
          'Bẫy nghĩa chuyên ngành: latency (độ trễ), overhead (chi phí tài nguyên phụ), glitch (trục trặc nhỏ), regression (lỗi tái phát ở bản mới).',
      },
    ],
  },
  {
    id: 'grid-06',
    indexCode: '06',
    title: 'Cặp Từ Gần Nghĩa & Bẫy Chính tả Kinh điển',
    subtitle: 'Phân biệt sắc thái tinh tế và những từ rất dễ viết nhầm',
    groups: [
      {
        id: 'g6-frugal',
        categoryTitle: 'Tính từ chỉ sự tiết kiệm khôn ngoan',
        difficultyTier: 'Cơ bản',
        words: ['economical', 'thrifty', 'frugal', 'prudent'],
        explanationVi:
          'Khác với "cheap" (tiêu cực), nhóm từ này mô tả sự khôn ngoan, tiết kiệm có tính toán (economical dùng cho giải pháp, thrifty/frugal cho thói quen).',
      },
      {
        id: 'g6-add',
        categoryTitle: 'Động từ bổ sung & gia cố',
        difficultyTier: 'Trung cấp',
        words: ['complement', 'supplement', 'augment', 'reinforce'],
        explanationVi:
          'Complement (bổ trợ cho đủ cặp hài hòa), supplement (thêm phần phụ), augment (tăng quy mô/giá trị), reinforce (củng cố thêm).',
      },
      {
        id: 'g6-tact',
        categoryTitle: 'Tính từ chỉ sự tinh tế, khéo léo',
        difficultyTier: 'Nâng cao',
        words: ['subtle', 'nuanced', 'tactful', 'diplomatic'],
        explanationVi:
          'Nhóm tính từ vàng khi đánh giá kỹ năng giao tiếp: subtle (tinh tế khó nhận ra), nuanced (đa chiều sắc thái), tactful/diplomatic (khéo xử lý).',
      },
      {
        id: 'g6-traps',
        categoryTitle: 'Cặp từ dễ nhầm mặt chữ & âm',
        difficultyTier: 'Bẫy từ vựng',
        words: ['elicit', 'illicit', 'discrete', 'discreet'],
        explanationVi:
          'Elicit (gợi mở thông tin) ≠ Illicit (bất hợp pháp); Discrete (rời rạc tách biệt) ≠ Discreet (kín đáo, giữ ý tứ).',
      },
    ],
  },
];

/* ========================================================================== */
/* MODE 3: TRI-CONTEXT POLYSEMY PUZZLES (01..08)                              */
/* ========================================================================== */

export const TRICONTEXT_PUZZLES: TriContextPuzzle[] = [
  {
    id: 'tri-01',
    indexCode: '01',
    answer: 'PITCH',
    ipa: '/pɪtʃ/',
    hintVi: 'Từ 5 chữ cái: vừa chỉ cao độ âm thanh, sân cỏ, vừa là bài thuyết trình gọi vốn.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'She lowered the _____ of her voice so the sleepy child could rest.',
        meaningInContextVi: 'Cao độ / âm vực của giọng nói',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'Our language club booked the university football _____ for Saturday’s cultural fair.',
        meaningInContextVi: 'Sân thi đấu thể thao ngoài trời (Anh–Anh)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'The Festival–UET team delivered a crisp three-minute _____ to the jury panel.',
        meaningInContextVi: 'Bài thuyết trình ngắn gọn thuyết phục ý tưởng / gọi vốn',
      },
    ],
    lexicalNote:
      'PITCH xuất phát từ động từ "ném / dựng lên" (như pitch a tent), rồi mở rộng sang độ cao âm sắc, mặt sân thể thao và cú "chào hàng" ý tưởng ngắn gọn.',
    candidates: ['PITCH', 'STAGE', 'SCALE', 'TRACK'],
    practiceQuestId: 'uet-bridge',
  },
  {
    id: 'tri-02',
    indexCode: '02',
    answer: 'CHARGE',
    ipa: '/tʃɑːrdʒ/',
    hintVi: 'Từ 6 chữ cái: nạp pin, thu phí, cáo buộc hoặc phụ trách một nhiệm vụ.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'Remember to _____ your laptop before heading to the morning seminar.',
        meaningInContextVi: 'Sạc điện / nạp năng lượng cho thiết bị',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'The student committee placed Minh Tâm in _____ of coordinating international buddies.',
        meaningInContextVi: 'Trách nhiệm phụ trách (in charge of)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'The platform will not _____ any fee for university language clubs.',
        meaningInContextVi: 'Thu phí / tính giá dịch vụ',
      },
    ],
    lexicalNote:
      'Gốc nghĩa của CHARGE là "chất tải lên" — vì vậy nó gắn với nạp điện (chất năng lượng), giao trọng trách (in charge of) và áp mức phí (tính tiền).',
    candidates: ['CHARGE', 'CREDIT', 'HANDLE', 'ASSIGN'],
    practiceQuestId: 'homies-a2',
  },
  {
    id: 'tri-03',
    indexCode: '03',
    answer: 'DRAFT',
    ipa: '/drɑːft/',
    hintVi: 'Từ 5 chữ cái: bản nháp bài viết, luồng gió lùa hoặc rót bia/nước giải khát.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'Please close the hallway door—there is a cold _____ coming into the classroom.',
        meaningInContextVi: 'Luồng gió lùa trong phòng kín',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'Always submit your first _____ early so your mentor can review the structure.',
        meaningInContextVi: 'Bản thảo / bản nháp ban đầu của bài luận',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'Legal counsel asked us to _____ a clear partnership agreement for the exchange program.',
        meaningInContextVi: 'Soạn thảo văn bản chính thức',
      },
    ],
    lexicalNote:
      'DRAFT liên hệ chặt với động từ cổ "draw" (kéo / phác nét): kéo luồng khí (gió lùa), phác nét chữ đầu tiên (bản nháp / soạn thảo).',
    candidates: ['DRAFT', 'SKETCH', 'FRAME', 'PRINT'],
    practiceQuestId: 'khoa-phap',
  },
  {
    id: 'tri-04',
    indexCode: '04',
    answer: 'ISSUE',
    ipa: '/ˈɪʃuː/',
    hintVi: 'Từ 5 chữ cái: vấn đề cần bàn, số tạp chí phát hành hoặc cấp chứng chỉ.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'We resolved the schedule _____ amicably over coffee after class.',
        meaningInContextVi: 'Vấn đề / khúc mắc cần tháo gỡ',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'Her linguistics article appeared in the spring _____ of the university journal.',
        meaningInContextVi: 'Số ấn phẩm / kỳ phát hành của tạp chí',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'The registrar will _____ digital certificates once all six modules are verified.',
        meaningInContextVi: 'Cấp phát chính thức (văn bằng, thẻ, bản vá)',
      },
    ],
    lexicalNote:
      'Từ gốc Pháp cổ có nghĩa "đi ra / phát ra" — do đó ISSUE vừa là thứ "nảy sinh" (vấn đề) vừa là thứ "được phát hành chính thức" (số báo, chứng chỉ).',
    candidates: ['ISSUE', 'GRANT', 'CLAIM', 'POINT'],
    practiceQuestId: 'ho-dinh',
  },
  {
    id: 'tri-05',
    indexCode: '05',
    answer: 'BOARD',
    ipa: '/bɔːrd/',
    hintVi: 'Từ 5 chữ cái: tấm bảng viết, lên máy bay/tàu hoặc hội đồng quản trị.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'Passengers are requested to _____ the shuttle bus at Gate 2.',
        meaningInContextVi: 'Lên phương tiện di chuyển (xe buýt, tàu, máy bay)',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'The lecturer sketched the pragmatic timeline across the white _____.',
        meaningInContextVi: 'Tấm bảng giảng dạy trong lớp học',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'The advisory _____ unanimously approved funding for the student-led project.',
        meaningInContextVi: 'Hội đồng cố vấn / ban điều hành',
      },
    ],
    lexicalNote:
      'BOARD ban đầu chỉ "tấm ván gỗ" (làm bảng, làm mặt bàn họp của hội đồng, làm cầu ván bước lên tàu — vì thế thành "board a flight" và "advisory board").',
    candidates: ['BOARD', 'PANEL', 'STAGE', 'FLOOR'],
    practiceQuestId: 'ulis-gate',
  },
  {
    id: 'tri-06',
    indexCode: '06',
    answer: 'SPRING',
    ipa: '/sprɪŋ/',
    hintVi: 'Từ 6 chữ cái: mùa xuân, suối nước tự nhiên, lò xo hoặc bật nảy lên.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'Cherry blossoms around the campus lake usually bloom in early _____.',
        meaningInContextVi: 'Mùa xuân',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'Many polite idioms _____ from centuries-old agricultural proverbs.',
        meaningInContextVi: 'Bắt nguồn / nảy sinh từ (spring from)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'The mechanical hinge relies on a calibrated steel _____ to snap back cleanly.',
        meaningInContextVi: 'Lò xo đàn hồi trong cơ cấu máy',
      },
    ],
    lexicalNote:
      'Ý niệm cốt lõi của SPRING là "bật trồi lên": nước phun lên (suối), cây nảy chồi (mùa xuân), lực nén bật lại (lò xo) và ý tưởng bắt nguồn (spring from).',
    candidates: ['SPRING', 'STREAM', 'SOURCE', 'SPARK'],
    practiceQuestId: 'uet-bridge',
  },
  {
    id: 'tri-07',
    indexCode: '07',
    answer: 'PRIME',
    ipa: '/praɪm/',
    hintVi: 'Từ 5 chữ cái: số nguyên tố, thời kỳ đỉnh cao, hàng đầu hoặc chuẩn bị sẵn sàng.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'Early morning is the _____ time to practice speaking quietly near the courtyard.',
        meaningInContextVi: 'Thời điểm vàng / lý tưởng nhất',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'In number theory, 17 and 23 are classic examples of _____ numbers.',
        meaningInContextVi: 'Số nguyên tố (toán học)',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'Short context cards _____ learners to interpret subtle nuances before speaking.',
        meaningInContextVi: 'Mớm ngữ cảnh / kích hoạt tâm thế sẵn sàng (cognitive priming)',
      },
    ],
    lexicalNote:
      'PRIME xuất phát từ tiếng Latin "primus" (đầu tiên, bậc nhất) — giải thích vì sao nó xuất hiện trong số nguyên tố, giờ vàng và khái niệm "priming" tâm lý ngôn ngữ.',
    candidates: ['PRIME', 'FIRST', 'CHIEF', 'VITAL'],
    practiceQuestId: 'cnn-arena',
  },
  {
    id: 'tri-08',
    indexCode: '08',
    answer: 'YIELD',
    ipa: '/jiːld/',
    hintVi: 'Từ 5 chữ cái: nhường đường khi lái xe, tạo ra thành quả hoặc lợi suất đầu tư.',
    sentences: [
      {
        domain: 'Đời sống',
        sentenceWithBlank:
          'Cyclists must _____ to pedestrians at the campus crosswalk.',
        meaningInContextVi: 'Nhường đường / nhượng bộ',
      },
      {
        domain: 'Học thuật',
        sentenceWithBlank:
          'Analyzing 160 student trials began to _____ clear patterns in collocation errors.',
        meaningInContextVi: 'Mang lại / cho ra kết quả dữ liệu',
      },
      {
        domain: 'Công nghệ & Kinh doanh',
        sentenceWithBlank:
          'Optimizing server caching helped _____ a 40% reduction in response time.',
        meaningInContextVi: 'Tạo ra hiệu suất / sinh lời / mang về giá trị',
      },
    ],
    lexicalNote:
      'YIELD mang hai nhánh tưởng như ngược nhau nhưng cùng gốc "đáp trả / trao lại": trao phần ưu tiên (nhường đường) và trao lại thành quả (năng suất, kết quả nghiên cứu).',
    candidates: ['YIELD', 'GRANT', 'OFFER', 'REACH'],
    practiceQuestId: 'homies-a2',
  },
];
