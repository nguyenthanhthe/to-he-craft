import type { CampusLandmark, Difficulty } from '@/types';
import { gateQuest } from './quests/gate';
import { franceQuest } from './quests/france';
import { japanQuest } from './quests/japan';
import { homiesQuest } from './quests/homies';
import { cnnQuest } from './quests/cnn';
import { uetQuest } from './quests/uet';

/**
 * CultureBridge (Festival x UET) — Data for Language Exchange Buddies,
 * 6 Communication Missions across Festival campus spaces, and 6 Cultural Guide Notes.
 */

export type LanguageFilterKey = 'all' | 'EN' | 'JP' | 'FR' | 'CN-KR';

export type CalmLevel = 'Cơ bản' | 'Trung cấp' | 'Nâng cao';

export function toCalmLevel(difficulty: Difficulty): CalmLevel {
  switch (difficulty) {
    case 'Dễ thở':
      return 'Cơ bản';
    case 'Khó nhằn':
      return 'Trung cấp';
    case 'Ác mộng Văn hóa':
      return 'Nâng cao';
  }
}

export interface CampusSpaceDirectoryEntry {
  id: string;
  indexCode: string;
  spaceName: string;
  missionTitle: string;
  locationNote: string;
  languageFilter: Exclude<LanguageFilterKey, 'all'>;
  languageLabel: string;
  levelLabel: CalmLevel;
  interlocutor: string;
  communicativeObjective: string;
  pragmaticContext: string;
  turnCount: number;
}

export interface LanguageBuddy {
  id: string;
  indexCode: string;
  name: string;
  university: string;
  campusSpot: string;
  nativeLanguage: string;
  targetLanguage: string;
  goal: string;
  questId: string;
  languageFilter: Exclude<LanguageFilterKey, 'all'>;
  levelLabel: CalmLevel;
  // Backward-compatible aliases
  landmarkId: string;
  landmarkName: string;
  buddyName: string;
  homeUniversity: string;
  languageBadge: string;
  culturalTopic: string;
}

export interface CultureGuideNote {
  id: string;
  indexCode: string;
  cultureTag: string;
  languageFilter: Exclude<LanguageFilterKey, 'all'>;
  title: string;
  campusSpot: string;
  commonMistake: string;
  culturalInsight: string;
  goodPhraseForeign: string;
  goodPhraseVi: string;
  practiceQuestId: string;
}

export const LANDMARKS: CampusLandmark[] = [
  {
    ...japanQuest,
    id: 'ho-dinh',
    name: 'Hồ Đình & Hội trường Vũ Đình Liên',
    questTitle: 'Giao tiếp gián tiếp Nhật Bản (Honne & Tatemae)',
    languageBadge: 'Tiếng Nhật',
    npcAvatarEmoji: 'JP',
    accentColor: '#1E3A8A',
  },
  {
    ...franceQuest,
    id: 'khoa-phap',
    name: 'Khu Khoa Pháp (C1–C5)',
    questTitle: 'Thảo luận học thuật & phản biện lịch sự',
    languageBadge: 'Tiếng Pháp · Tiếng Anh',
    npcAvatarEmoji: 'FR',
    accentColor: '#1E3A8A',
  },
  {
    ...homiesQuest,
    id: 'homies-a2',
    name: 'Không gian Homies A2',
    questTitle: 'Làm việc nhóm đa quốc gia & phản biện học thuật',
    languageBadge: 'Tiếng Anh',
    npcAvatarEmoji: 'EN',
    accentColor: '#1E3A8A',
  },
  {
    ...gateQuest,
    id: 'ulis-gate',
    name: 'Cổng chính Festival (Phạm Văn Đồng)',
    questTitle: 'Nghi thức đón tiếp & giao lưu câu lạc bộ',
    languageBadge: 'Tiếng Trung · Đa ngữ',
    npcAvatarEmoji: 'CN',
    accentColor: '#1E3A8A',
  },
  {
    ...cnnQuest,
    id: 'cnn-arena',
    name: 'Sân CNN & Homies A2',
    questTitle: 'Kính ngữ, thành ngữ & giao tiếp CLB sinh viên',
    languageBadge: 'Tiếng Hàn · Tiếng Anh',
    npcAvatarEmoji: 'KR',
    accentColor: '#1E3A8A',
  },
  {
    ...uetQuest,
    id: 'uet-bridge',
    name: 'Không gian liên ngành Festival–UET',
    questTitle: 'Phối hợp dự án công nghệ đa văn hóa',
    languageBadge: 'Tiếng Anh · Tiếng Nhật',
    npcAvatarEmoji: 'UET',
    accentColor: '#1E3A8A',
  },
];

export const CAMPUS_SPACE_DIRECTORY: CampusSpaceDirectoryEntry[] = [
  {
    id: 'ho-dinh',
    indexCode: '01',
    spaceName: 'Hồ Đình & Hội trường Vũ Đình Liên',
    missionTitle: 'Đọc vị hàm ý từ chối & giữ thể diện (Honne / Tatemae)',
    locationNote: 'Hồ Đình · Festival',
    languageFilter: 'JP',
    languageLabel: 'Tiếng Nhật',
    levelLabel: 'Nâng cao',
    interlocutor: 'Yuki Tanaka · GS. Kenji Sato (ĐH Waseda)',
    communicativeObjective:
      'Nhận diện tín hiệu từ chối gián tiếp, điều chỉnh lời mời hợp lý để đối phương thoải mái.',
    pragmaticContext:
      'Thực hành giao tiếp ngữ cảnh cao (High-Context) trong trao đổi học thuật và giao lưu văn hóa Nhật Bản.',
    turnCount: japanQuest.turns.length,
  },
  {
    id: 'khoa-phap',
    indexCode: '02',
    spaceName: 'Khu Khoa Pháp (C1–C5)',
    missionTitle: 'Thảo luận học thuật & gửi email lịch sự',
    locationNote: 'Giảng đường C1–C5 · Festival',
    languageFilter: 'FR',
    languageLabel: 'Tiếng Pháp',
    levelLabel: 'Trung cấp',
    interlocutor: 'Claire Dubois · GS. Laurent Dubois (Pháp)',
    communicativeObjective:
      'Trình bày quan điểm phản biện có cấu trúc rõ ràng nhưng vẫn giữ thái độ tôn trọng học thuật.',
    pragmaticContext:
      'Phân biệt tranh luận thẳng thắn kiểu Pháp và lối diễn đạt tránh va chạm của sinh viên Việt Nam.',
    turnCount: franceQuest.turns.length,
  },
  {
    id: 'homies-a2',
    indexCode: '03',
    spaceName: 'Tòa A1–A2 & Không gian Homies',
    missionTitle: 'Phản biện học thuật & điều phối nhóm đồ án',
    locationNote: 'Homies A2 · Festival',
    languageFilter: 'EN',
    languageLabel: 'Tiếng Anh',
    levelLabel: 'Trung cấp',
    interlocutor: 'Alex Mercer (ĐH Melbourne, Úc)',
    communicativeObjective:
      'Góp ý phương pháp nghiên cứu mang tính xây dựng và thống nhất tiến độ trong nhóm đa quốc gia.',
    pragmaticContext:
      'Làm việc nhóm theo phong cách Low-Context: đi thẳng vào giải pháp mà không làm căng thẳng quan hệ.',
    turnCount: homiesQuest.turns.length,
  },
  {
    id: 'ulis-gate',
    indexCode: '04',
    spaceName: 'Cổng chính Phạm Văn Đồng',
    missionTitle: 'Nghi thức đón tiếp & giao lưu CLB sinh viên',
    locationNote: 'Cổng chính Số 2 Phạm Văn Đồng',
    languageFilter: 'CN-KR',
    languageLabel: 'Tiếng Trung · Đa ngữ',
    levelLabel: 'Cơ bản',
    interlocutor: 'Lâm Tiểu Vũ (ĐH Bắc Kinh, Trung Quốc)',
    communicativeObjective:
      'Chào hỏi tự nhiên, đón tiếp bạn quốc tế chu đáo và đáp lời khen tinh tế theo văn hóa Á Đông.',
    pragmaticContext:
      'Xử lý lời khen khiêm nhường (Mianzi), cách xưng hô ban đầu và gợi mở câu chuyện khi mới gặp.',
    turnCount: gateQuest.turns.length,
  },
  {
    id: 'cnn-arena',
    indexCode: '05',
    spaceName: 'Sân THPT Chuyên Ngoại ngữ (CNN)',
    missionTitle: 'Kính ngữ, sắc thái tự nhiên & giao tiếp CLB',
    locationNote: 'Sân CNN & Homies A2',
    languageFilter: 'CN-KR',
    languageLabel: 'Tiếng Hàn · Tiếng Anh',
    levelLabel: 'Nâng cao',
    interlocutor: 'Park Min-jun (ĐHQG Seoul) & CLB Debate',
    communicativeObjective:
      'Hiểu đúng thành ngữ, ngôn ngữ sinh viên và điều chỉnh kính ngữ phù hợp theo độ tuổi, vai vế.',
    pragmaticContext:
      'Tránh dịch từng chữ gây hiểu nhầm và lựa chọn mức độ thân mật phù hợp trong sinh hoạt CLB.',
    turnCount: cnnQuest.turns.length,
  },
  {
    id: 'uet-bridge',
    indexCode: '06',
    spaceName: 'Không gian liên ngành Festival–UET',
    missionTitle: 'Hợp tác & thuyết trình dự án công nghệ đa văn hóa',
    locationNote: 'Không gian liên ngành Festival × UET',
    languageFilter: 'EN',
    languageLabel: 'Tiếng Anh · Tiếng Nhật',
    levelLabel: 'Trung cấp',
    interlocutor: 'Trần Minh Quân (UET – ĐHQGHN) & Đối tác',
    communicativeObjective:
      'Trình bày giá trị giải pháp rõ ràng trong 30 giây và trao đổi yêu cầu kỹ thuật xuyên văn hóa.',
    pragmaticContext:
      'Kết nối tư duy ngôn ngữ Festival với góc nhìn kỹ thuật UET khi làm việc cùng đối tác quốc tế.',
    turnCount: uetQuest.turns.length,
  },
];

export const LANGUAGE_BUDDIES: LanguageBuddy[] = [
  {
    id: 'buddy-yuki-tanaka',
    indexCode: '01',
    name: 'Yuki Tanaka',
    university: 'ĐH Waseda, Nhật Bản',
    campusSpot: 'Hồ Đình',
    nativeLanguage: 'Tiếng Nhật',
    targetLanguage: 'Tiếng Việt',
    goal: 'Giao tiếp & Honne/Tatemae',
    questId: 'ho-dinh',
    languageFilter: 'JP',
    levelLabel: 'Nâng cao',
    landmarkId: 'ho-dinh',
    landmarkName: 'Hồ Đình',
    buddyName: 'Yuki Tanaka',
    homeUniversity: 'ĐH Waseda, Nhật Bản',
    languageBadge: 'Tiếng Nhật <-> Tiếng Việt',
    culturalTopic: 'Giao tiếp & Honne/Tatemae',
  },
  {
    id: 'buddy-claire-dubois',
    indexCode: '02',
    name: 'Claire Dubois',
    university: 'Sciences Po, Pháp',
    campusSpot: 'Khoa Pháp C1–C5',
    nativeLanguage: 'Tiếng Pháp',
    targetLanguage: 'Tiếng Việt',
    goal: 'Thảo luận học thuật & email lịch sự',
    questId: 'khoa-phap',
    languageFilter: 'FR',
    levelLabel: 'Trung cấp',
    landmarkId: 'khoa-phap',
    landmarkName: 'Khoa Pháp C1–C5',
    buddyName: 'Claire Dubois',
    homeUniversity: 'Sciences Po, Pháp',
    languageBadge: 'Tiếng Pháp <-> Tiếng Việt',
    culturalTopic: 'Thảo luận học thuật & email lịch sự',
  },
  {
    id: 'buddy-alex-mercer',
    indexCode: '03',
    name: 'Alex Mercer',
    university: 'ĐH Melbourne, Úc',
    campusSpot: 'Homies A2',
    nativeLanguage: 'Tiếng Anh',
    targetLanguage: 'Tiếng Việt',
    goal: 'Phản biện học thuật & làm việc nhóm',
    questId: 'homies-a2',
    languageFilter: 'EN',
    levelLabel: 'Trung cấp',
    landmarkId: 'homies-a2',
    landmarkName: 'Homies A2',
    buddyName: 'Alex Mercer',
    homeUniversity: 'ĐH Melbourne, Úc',
    languageBadge: 'Tiếng Anh <-> Tiếng Việt',
    culturalTopic: 'Phản biện học thuật & làm việc nhóm',
  },
  {
    id: 'buddy-lam-tieu-vu',
    indexCode: '04',
    name: 'Lâm Tiểu Vũ',
    university: 'ĐH Bắc Kinh, Trung Quốc',
    campusSpot: 'Cổng chính Festival',
    nativeLanguage: 'Tiếng Trung',
    targetLanguage: 'Tiếng Việt',
    goal: 'Nghi thức đón tiếp & giao lưu CLB',
    questId: 'ulis-gate',
    languageFilter: 'CN-KR',
    levelLabel: 'Cơ bản',
    landmarkId: 'ulis-gate',
    landmarkName: 'Cổng chính Festival',
    buddyName: 'Lâm Tiểu Vũ',
    homeUniversity: 'ĐH Bắc Kinh, Trung Quốc',
    languageBadge: 'Tiếng Trung <-> Tiếng Việt',
    culturalTopic: 'Nghi thức đón tiếp & giao lưu CLB',
  },
  {
    id: 'buddy-park-min-jun',
    indexCode: '05',
    name: 'Park Min-jun',
    university: 'ĐHQG Seoul, Hàn Quốc',
    campusSpot: 'Sân CNN & Homies A2',
    nativeLanguage: 'Tiếng Hàn',
    targetLanguage: 'Tiếng Việt / Anh',
    goal: 'Kính ngữ & giao tiếp CLB sinh viên',
    questId: 'cnn-arena',
    languageFilter: 'CN-KR',
    levelLabel: 'Nâng cao',
    landmarkId: 'cnn-arena',
    landmarkName: 'Sân CNN & Homies A2',
    buddyName: 'Park Min-jun',
    homeUniversity: 'ĐHQG Seoul, Hàn Quốc',
    languageBadge: 'Tiếng Hàn <-> Tiếng Việt/Anh',
    culturalTopic: 'Kính ngữ & giao tiếp CLB sinh viên',
  },
  {
    id: 'buddy-tran-minh-quan',
    indexCode: '06',
    name: 'Trần Minh Quân',
    university: 'ĐH Công nghệ UET – ĐHQGHN',
    campusSpot: 'Không gian Festival–UET',
    nativeLanguage: 'Tiếng Việt',
    targetLanguage: 'Tiếng Anh / Nhật kỹ thuật',
    goal: 'Dự án công nghệ đa văn hóa',
    questId: 'uet-bridge',
    languageFilter: 'EN',
    levelLabel: 'Trung cấp',
    landmarkId: 'uet-bridge',
    landmarkName: 'Không gian Festival–UET',
    buddyName: 'Trần Minh Quân',
    homeUniversity: 'ĐH Công nghệ UET – ĐHQGHN',
    languageBadge: 'Tiếng Việt <-> Tiếng Anh/Nhật kỹ thuật',
    culturalTopic: 'Dự án công nghệ đa văn hóa',
  },
];

export const CULTURE_GUIDE_NOTES: CultureGuideNote[] = [
  {
    id: 'guide-japan',
    indexCode: '01',
    cultureTag: 'Nhật Bản',
    languageFilter: 'JP',
    title: 'Đọc vị lời từ chối gián tiếp (Honne & Tatemae)',
    campusSpot: 'Hồ Đình · Festival',
    commonMistake:
      'Nghe người Nhật nói “chotto…” hoặc “để tôi cân nhắc thêm” và tin rằng họ vẫn đang do dự, nên tiếp tục gặng hỏi xác nhận.',
    culturalInsight:
      'Trong giao tiếp ngữ cảnh cao, từ chối thẳng gây mất hòa khí. Ngập ngừng hoặc viện lý do bận nhẹ nhàng thường là cách từ chối lịch sự.',
    goodPhraseForeign: 'Osoreirimasu ga, mata betsu no kikai ni onegaishimasu.',
    goodPhraseVi: 'Xin phép không làm phiền anh/chị lúc này, hẹn dịp khác thuận tiện hơn ạ.',
    practiceQuestId: 'ho-dinh',
  },
  {
    id: 'guide-france',
    indexCode: '02',
    cultureTag: 'Pháp',
    languageFilter: 'FR',
    title: 'Phản biện học thuật trực diện & nghi thức kính ngữ Vous',
    campusSpot: 'Khoa Pháp C1–C5 · Festival',
    commonMistake:
      'Im lặng đồng tình vì ngại tranh luận với giảng viên, hoặc dùng đại từ “tu” quá sớm khi chưa được đề nghị.',
    culturalInsight:
      'Văn hóa học thuật Pháp coi trọng việc nêu lập luận trái chiều có dẫn chứng rõ ràng; tranh luận ý tưởng không đồng nghĩa với bất kính.',
    goodPhraseForeign: 'Je comprends votre point de vue, cependant permettez-moi de nuancer…',
    goodPhraseVi: 'Tôi hiểu góc nhìn của thầy/cô, tuy nhiên xin phép được bổ sung một sắc thái khác…',
    practiceQuestId: 'khoa-phap',
  },
  {
    id: 'guide-english',
    indexCode: '03',
    cultureTag: 'Anh – Quốc tế',
    languageFilter: 'EN',
    title: 'Góp ý thẳng thắn nhưng mang tính xây dựng khi làm nhóm',
    campusSpot: 'Homies A2 · Festival',
    commonMistake:
      'Chỉ nói “it is fine” rồi tự sửa lại bài của bạn cùng nhóm, hoặc phản bác gay gắt mà không đề xuất hướng thay thế.',
    culturalInsight:
      'Trong môi trường học thuật quốc tế, công việc và cá nhân được tách bạch. Hãy ghi nhận điểm hợp lý trước khi nêu phương án cải thiện cụ thể.',
    goodPhraseForeign: 'I see why interviews help; how about combining a short survey for broader data?',
    goodPhraseVi: 'Mình hiểu lợi thế của phỏng vấn; hay là mình kết hợp thêm khảo sát ngắn để đủ dữ liệu hơn nhé?',
    practiceQuestId: 'homies-a2',
  },
  {
    id: 'guide-korea',
    indexCode: '04',
    cultureTag: 'Hàn Quốc',
    languageFilter: 'CN-KR',
    title: 'Kính ngữ theo vai vế & tinh tế quan sát ngữ cảnh (Nunchi)',
    campusSpot: 'Sân CNN & Homies A2',
    commonMistake:
      'Gọi thẳng tên riêng người lớn tuổi hơn hoặc chuyển sang lối nói trống không quá nhanh khi sinh hoạt CLB.',
    culturalInsight:
      'Thứ bậc tuổi tác và vai trò (sunbae / hubae) quyết định cách xưng hô trong tiếng Hàn. Quan sát bầu không khí chung (Nunchi) giúp giữ sự tôn trọng.',
    goodPhraseForeign: 'Seonbae-nim, oneul mobim-e chamyeohae jusyeoseo gamsahamnida.',
    goodPhraseVi: 'Cảm ơn tiền bối hôm nay đã dành thời gian tham gia buổi giao lưu cùng CLB ạ.',
    practiceQuestId: 'cnn-arena',
  },
  {
    id: 'guide-china',
    indexCode: '05',
    cultureTag: 'Trung Quốc',
    languageFilter: 'CN-KR',
    title: 'Văn hóa giữ thể diện (Mianzi) & cách đáp lời khen',
    campusSpot: 'Cổng chính Festival',
    commonMistake:
      'Nhận lời khen quá trực tiếp hoặc nhắc khuyết điểm của bạn mới quen trước đám đông.',
    culturalInsight:
      'Khi được khen về ngoại ngữ hay sự chu đáo, đáp lại bằng sự khiêm nhường và chuyển lời khen sang tập thể giúp cuộc trò chuyện cởi mở hơn.',
    goodPhraseForeign: 'Nǎlǐ, nǎlǐ, wǒ hái yào gēn nǐ duō xuéxí ne.',
    goodPhraseVi: 'Đâu có đâu, mình vẫn cần học hỏi từ bạn nhiều lắm.',
    practiceQuestId: 'ulis-gate',
  },
  {
    id: 'guide-vietnam',
    indexCode: '06',
    cultureTag: 'Việt Nam – Hòa nhập Festival',
    languageFilter: 'EN',
    title: 'Giới thiệu bản sắc Việt & làm việc liên ngành Festival × UET',
    campusSpot: 'Không gian Festival–UET',
    commonMistake:
      'Mở đầu thuyết trình quá vòng vo tự hạ thấp nhóm (“we are just students”) khiến đối tác quốc tế khó nắm trọng tâm.',
    culturalInsight:
      'Khi hợp tác liên ngành, kết hợp sự ấm áp trong đón tiếp của sinh viên Việt Nam với lối trình bày súc tích, có số liệu rõ ràng tạo ấn tượng tin cậy.',
    goodPhraseForeign: 'In 30 seconds: here is the communication gap we solve and our pilot evidence.',
    goodPhraseVi: 'Trong 30 giây: đây là khoảng trống giao tiếp chúng tôi giải quyết và kết quả thử nghiệm thực tế.',
    practiceQuestId: 'uet-bridge',
  },
];

const CAMPAIGN_LANDMARK_ALIASES: Record<string, CampusLandmark> = {
  'jp-honne-tatemae': {
    ...LANDMARKS[0],
    id: 'jp-honne-tatemae',
    name: 'Hồ Đình & Hội trường Vũ Đình Liên',
    questTitle: 'Giao tiếp gián tiếp Nhật Bản (Honne & Tatemae)',
    difficulty: 'Ác mộng Văn hóa',
    languageBadge: 'Tiếng Nhật',
    npcName: 'Yuki Tanaka · GS. Kenji Sato',
    npcRole: 'ĐH Waseda, Nhật Bản',
    npcAvatarEmoji: 'JP',
  },
  'en-academic-homies': {
    ...LANDMARKS[2],
    id: 'en-academic-homies',
    name: 'Không gian Homies A2',
    questTitle: 'Phản biện học thuật & làm việc nhóm đa quốc gia',
    difficulty: 'Khó nhằn',
    languageBadge: 'Tiếng Anh',
    npcName: 'Alex Mercer',
    npcRole: 'ĐH Melbourne, Úc',
    npcAvatarEmoji: 'EN',
  },
  'cn-kr-etiquette': {
    ...LANDMARKS[3],
    id: 'cn-kr-etiquette',
    name: 'Cổng chính Festival (Phạm Văn Đồng)',
    questTitle: 'Nghi thức đón tiếp & giao lưu văn hóa Trung – Hàn',
    difficulty: 'Dễ thở',
    languageBadge: 'Tiếng Trung · Tiếng Hàn',
    npcName: 'Lâm Tiểu Vũ',
    npcRole: 'ĐH Bắc Kinh, Trung Quốc',
    npcAvatarEmoji: 'CN',
  },
};

export function getLandmark(id: string): CampusLandmark | undefined {
  return LANDMARKS.find((l) => l.id === id) ?? CAMPAIGN_LANDMARK_ALIASES[id];
}

export const TOTAL_TURNS = LANDMARKS.reduce((s, l) => s + l.turns.length, 0);
