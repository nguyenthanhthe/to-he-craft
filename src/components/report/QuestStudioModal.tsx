'use client';

import { encode } from 'uqr';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardCopy,
  Download,
  ExternalLink,
  Loader2,
  Play,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type { CardColor, Difficulty, NPCEmotion } from '@/types';
import {
  CUSTOM_QUEST_STORAGE_PREFIX,
  normalizeCustomQuestToCampaign,
  registerCustomCampaign,
} from '@/data/scenarios';
import { cn } from '@/lib/utils';
import { Button, Input, LangText, Modal, Select } from '@/components/ui';

export type StudioLanguageKey = 'fr' | 'kr' | 'jp' | 'en' | 'cn' | 'ru';

function StudioQrMatrix({ value, size = 140 }: { value: string; size?: number }) {
  const { path, modules } = useMemo(() => {
    const qr = encode(value, { border: 1, ecc: 'M' });
    let d = '';
    for (let y = 0; y < qr.size; y += 1) {
      for (let x = 0; x < qr.size; x += 1) {
        if (qr.data[y][x]) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { path: d, modules: qr.size };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label="Mã QR mở kịch bản cho lớp học"
      viewBox={`0 0 ${modules} ${modules}`}
      width={size}
      height={size}
      className="rounded-lg border border-[#E2DFD5] bg-white p-1"
    >
      <path d={path} fill="#0F172A" />
    </svg>
  );
}

export interface GeneratedCardPreview {
  id: string;
  choiceCode: 'A' | 'B' | 'C';
  colorTheme: CardColor;
  label: string;
  responseText: string;
  vietnameseSubtext: string;
  clarityDelta: number;
  vibeDelta: number;
  npcEmotion: NPCEmotion;
  culturalNoteTitle: string;
  culturalNoteBody: string;
}

export interface GeneratedTurnPreview {
  turnNumber: number;
  phaseTitle: string;
  speakerName: string;
  locationBadge: string;
  situationContext: string;
  npcLine: string;
  npcTranslation: string;
  trapName: string;
  culturalTrapRubric: string;
  expectedKeywords: string[];
  cards: [GeneratedCardPreview, GeneratedCardPreview, GeneratedCardPreview];
}

export interface GeneratedCampaignDraft {
  id: string;
  topic: string;
  languageKey: StudioLanguageKey;
  languageCode: string;
  languageLabel: string;
  facultyLabel: string;
  difficulty: Difficulty;
  npcName: string;
  npcRole: string;
  pedagogicalGoal: string;
  generatedInMs: number;
  turns: [
    GeneratedTurnPreview,
    GeneratedTurnPreview,
    GeneratedTurnPreview,
    GeneratedTurnPreview,
  ];
}

interface PresetTopic {
  topic: string;
  lang: StudioLanguageKey;
  difficulty: Difficulty;
  tag: string;
}

const PRESET_TOPICS: PresetTopic[] = [
  {
    topic: 'Xin gia hạn deadline với Giáo sư Pháp',
    lang: 'fr',
    difficulty: 'Khó nhằn',
    tag: 'FR · Gia hạn',
  },
  {
    topic: 'Từ chối uống rượu trong tiệc doanh nghiệp Hàn Quốc',
    lang: 'kr',
    difficulty: 'Ác mộng Văn hóa',
    tag: 'KR · Từ chối',
  },
  {
    topic: 'Xin phép cấp trên Nhật điều chỉnh tiến độ dự án (Honne & Tatemae)',
    lang: 'jp',
    difficulty: 'Ác mộng Văn hóa',
    tag: 'JP · Tiến độ',
  },
  {
    topic: 'Thương lượng phân chia lại việc nhóm với sinh viên trao đổi quốc tế',
    lang: 'en',
    difficulty: 'Dễ thở',
    tag: 'EN · Việc nhóm',
  },
  {
    topic: 'Từ chối khéo quà tặng đắt tiền của đối tác Đài Loan / Trung Quốc',
    lang: 'cn',
    difficulty: 'Khó nhằn',
    tag: 'CN · Từ chối quà',
  },
  {
    topic: 'Phản biện học thuật & giữ xưng hô Вы với Giáo sư Moscow tại Khoa Nga',
    lang: 'ru',
    difficulty: 'Khó nhằn',
    tag: 'RU · Hội thảo',
  },
];

const LANGUAGE_META: Record<
  StudioLanguageKey,
  {
    code: string;
    label: string;
    faculty: string;
    defaultNpc: string;
    defaultRole: string;
    location: string;
  }
> = {
  fr: {
    code: 'FR',
    label: 'Tiếng Pháp (Français)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Pháp',
    defaultNpc: 'GS. Laurent Moreau',
    defaultRole: 'Giáo sư thỉnh giảng tại Khoa Pháp Festival',
    location: 'Giảng đường Khoa Pháp C1-C5 · Festival',
  },
  kr: {
    code: 'KR',
    label: 'Tiếng Hàn (Korean)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Hàn Quốc',
    defaultNpc: 'Trưởng phòng Park Jin-woo',
    defaultRole: 'Quản lý doanh nghiệp đối tác Hàn Quốc',
    location: 'Không gian giao lưu doanh nghiệp Việt - Hàn',
  },
  jp: {
    code: 'JP',
    label: 'Tiếng Nhật (Japanese)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Nhật Bản',
    defaultNpc: 'GS. Kenji Sato',
    defaultRole: 'Trưởng đoàn trao đổi học thuật ĐH Waseda',
    location: 'Không gian văn hóa Hồ Đình · Festival',
  },
  en: {
    code: 'EN',
    label: 'Tiếng Anh Học thuật (Academic English)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Anh',
    defaultNpc: 'Alex Mercer',
    defaultRole: 'Sinh viên trao đổi quốc tế · Nhóm đồ án liên văn hóa',
    location: 'Không gian tự học Homies A2 · Festival',
  },
  cn: {
    code: 'CN',
    label: 'Tiếng Trung (Mandarin Chinese)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Trung Quốc',
    defaultNpc: 'Lâm Tiểu Vũ (Lin Xiaoyu)',
    defaultRole: 'Đại diện CLB Giao lưu Văn hóa Bắc Kinh - Hà Nội',
    location: 'Không gian giao lưu quốc tế · Festival',
  },
  ru: {
    code: 'RU',
    label: 'Tiếng Nga (Русский)',
    faculty: 'Khoa Ngôn ngữ và Văn hóa Nga',
    defaultNpc: 'GS. Elena Sergeyevna',
    defaultRole: 'Giáo sư thỉnh giảng ĐH Tổng hợp Moscow × Khoa Nga Festival',
    location: 'Phòng Hội thảo Khoa Nga · B2 Festival',
  },
};

function detectLanguageFromTopic(
  topic: string,
  fallback: StudioLanguageKey,
): StudioLanguageKey {
  const lower = topic.toLowerCase();
  if (lower.includes('pháp') || lower.includes('sorbonne') || lower.includes('bonjour')) {
    return 'fr';
  }
  if (
    lower.includes('hàn') ||
    lower.includes('rượu') ||
    lower.includes('soju') ||
    lower.includes('hoesik')
  ) {
    return 'kr';
  }
  if (
    lower.includes('nhật') ||
    lower.includes('honne') ||
    lower.includes('tatemae') ||
    lower.includes('sếp nhật')
  ) {
    return 'jp';
  }
  if (lower.includes('trung') || lower.includes('đài loan') || lower.includes('mianzi')) {
    return 'cn';
  }
  if (
    lower.includes('nga') ||
    lower.includes('moscow') ||
    lower.includes('mgu') ||
    lower.includes('отчество') ||
    /[\u0400-\u04ff]/.test(topic)
  ) {
    return 'ru';
  }
  if (lower.includes('anh') || lower.includes('mỹ') || lower.includes('homies')) {
    return 'en';
  }
  return fallback;
}

export function generateDeterministicQuest(
  rawTopic: string,
  langKey: StudioLanguageKey,
  difficulty: Difficulty,
): GeneratedCampaignDraft {
  const topic = rawTopic.trim() || PRESET_TOPICS[0].topic;
  const meta = LANGUAGE_META[langKey];
  const slug = `draft-${langKey}-${topic.length}-${difficulty.length}`;

  if (langKey === 'fr') {
    return {
      id: slug,
      topic,
      languageKey: 'fr',
      languageCode: meta.code,
      languageLabel: meta.label,
      facultyLabel: meta.faculty,
      difficulty,
      npcName: meta.defaultNpc,
      npcRole: meta.defaultRole,
      pedagogicalGoal:
        'Rèn luyện cấu trúc xin phép trang trọng (Conditionnel de politesse), lập luận học thuật chặt chẽ và tránh viện cớ cá nhân cảm tính khi làm việc với giảng viên Pháp.',
      generatedInMs: 85,
      turns: [
        {
          turnNumber: 1,
          phaseTitle: 'Lượt 01 · Mở lời trang trọng và đặt vấn đề',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext: `Bối cảnh: "${topic}". Bạn gặp ${meta.defaultNpc} sau giờ seminar để trình bày đề xuất của nhóm.`,
          npcLine:
            'Bonjour. Vous souhaitiez me voir au sujet de votre dossier académique ? Je vous écoute, mais soyez précis.',
          npcTranslation:
            'Xin chào. Em muốn gặp tôi về hồ sơ bài tập học thuật phải không? Tôi đang nghe đây, nhưng hãy trình bày thật ngắn gọn và chính xác.',
          trapName: 'Mở lời thiếu thể thức trang trọng (Tu / Không dùng Conditionnel)',
          culturalTrapRubric:
            'Trong môi trường đại học Pháp, cần dùng đại từ "Vous", danh xưng "Monsieur le Professeur" và thức điều kiện lịch sự (Je voudrais / Pourrais-je) trước khi nêu yêu cầu.',
          expectedKeywords: [
            'Monsieur le Professeur',
            'je voudrais',
            'solliciter',
            'votre bienveillance',
          ],
          cards: [
            {
              id: 'fr-t1-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Trực diện, thiếu trang trọng',
              responseText:
                'Salut Professeur, donnez-moi trois jours de plus pour finir le devoir, s’il vous plaît.',
              vietnameseSubtext:
                'Chào thầy, cho em thêm 3 ngày để làm xong bài nhé (Suồng sã và dùng mệnh lệnh thức).',
              clarityDelta: 5,
              vibeDelta: -30,
              npcEmotion: 'angry',
              culturalNoteTitle: 'Lỗi nghi thức học thuật Pháp (Manque de formalisme)',
              culturalNoteBody:
                'Dùng "Salut" và mệnh lệnh thức "donnez-moi" với Giáo sư Pháp bị coi là thiếu tôn trọng. Hãy dùng thức điều kiện (Conditionnel) để giảm áp lực.',
            },
            {
              id: 'fr-t1-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Lịch sự cơ bản',
              responseText:
                'Bonjour Monsieur. J’ai un problème avec la date limite et j’aimerais vous demander un délai.',
              vietnameseSubtext:
                'Chào thầy ạ. Em đang gặp chút vấn đề với hạn nộp và muốn xin thầy gia hạn.',
              clarityDelta: 12,
              vibeDelta: 8,
              npcEmotion: 'neutral',
              culturalNoteTitle: 'Đúng lễ nghi cơ bản nhưng chưa nêu lý do học thuật',
              culturalNoteBody:
                'Bạn đã dùng "Bonjour Monsieur" và "j’aimerais" lịch sự, nhưng Giáo sư Pháp cần nghe lý do liên quan đến chất lượng nghiên cứu thay vì chỉ nói "có vấn đề".',
            },
            {
              id: 'fr-t1-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Chuẩn mực ngữ dụng học thuật',
              responseText:
                'Bonjour Monsieur le Professeur. Je me permets de vous solliciter concernant l’échéance afin d’approfondir l’analyse bibliographique.',
              vietnameseSubtext:
                'Chào Giáo sư ạ. Em xin phép thỉnh thị thầy về thời hạn nộp bài nhằm đào sâu hơn phần phân tích tài liệu tham khảo.',
              clarityDelta: 22,
              vibeDelta: 25,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Chuẩn mực học thuật đại học Pháp',
              culturalNoteBody:
                'Cấu trúc "Je me permets de vous solliciter" kết hợp mục tiêu nâng cao chất lượng học thuật ("approfondir l’analyse") thể hiện tư duy nghiêm túc.',
            },
          ],
        },
        {
          turnNumber: 2,
          phaseTitle: 'Lượt 02 · Lập luận tiến độ và phương pháp',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Giáo sư đặt câu hỏi vì sao nhóm của bạn cần thêm thời gian so với quy định chung từ đầu kỳ.',
          npcLine:
            'Les délais sont annoncés depuis le début du semestre. Pourquoi votre groupe ferait-il exception à la règle ?',
          npcTranslation:
            'Thời hạn đã được thông báo từ đầu học kỳ. Tại sao nhóm của em lại cần một ngoại lệ so với quy tắc chung?',
          trapName: 'Viện cớ đời tư cảm tính thay vì lập luận phương pháp luận',
          culturalTrapRubric:
            'Văn hóa học thuật Pháp tách biệt rõ đời tư và công việc. Hãy chứng minh phần công việc đã hoàn thành (70-80%) và giá trị tăng thêm nếu có thêm 48 giờ.',
          expectedKeywords: [
            'avancement',
            'données',
            'rigueur',
            'quarante-huit heures',
          ],
          cards: [
            {
              id: 'fr-t2-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Nêu lý do cá nhân cảm tính',
              responseText:
                'C’est parce que j’étais très fatigué cette semaine et j’avais beaucoup d’autres cours.',
              vietnameseSubtext:
                'Tại tuần này em mệt quá và có nhiều môn học khác nữa thầy ạ.',
              clarityDelta: -10,
              vibeDelta: -35,
              npcEmotion: 'shocked',
              culturalNoteTitle: 'Bẫy bào chữa cảm tính',
              culturalNoteBody:
                'Với giảng viên Pháp, việc có nhiều môn học là điều hiển nhiên của sinh viên. Đưa lý do cá nhân làm giảm uy tín học thuật.',
            },
            {
              id: 'fr-t2-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Trình bày tiến độ khái quát',
              responseText:
                'Nous avons déjà terminé la première partie, mais il nous manque du temps pour la conclusion.',
              vietnameseSubtext:
                'Nhóm em đã làm xong phần một nhưng chưa kịp thời gian viết phần kết luận.',
              clarityDelta: 10,
              vibeDelta: 5,
              npcEmotion: 'neutral',
              culturalNoteTitle: 'Rõ ràng nhưng chưa đủ sức thuyết phục',
              culturalNoteBody:
                'Nêu tiến độ là hướng đi đúng, nhưng cần nhấn mạnh vào tính chặt chẽ khoa học (rigueur scientifique).',
            },
            {
              id: 'fr-t2-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Lập luận định lượng rõ ràng',
              responseText:
                'Le plan et 80% du corpus sont rédigés; 48 heures nous permettraient de vérifier les sources primaires avec toute la rigueur attendue.',
              vietnameseSubtext:
                'Dàn ý và 80% dữ liệu đã hoàn tất; thêm 48 giờ sẽ giúp nhóm đối chiếu nguồn gốc với độ chính xác cao nhất.',
              clarityDelta: 24,
              vibeDelta: 26,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Lập luận định lượng và tôn trọng chuẩn mực',
              culturalNoteBody:
                'Đưa con số tiến độ cụ thể (80%) + thời gian xin thêm rõ ràng (48h) + mục tiêu chất lượng ("rigueur attendue") giúp thuyết phục giảng viên.',
            },
          ],
        },
        {
          turnNumber: 3,
          phaseTitle: 'Lượt 03 · Đàm phán giải pháp đảm bảo công bằng',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Giáo sư cân nhắc đề xuất nhưng yêu cầu phương án đảm bảo tính công bằng với các nhóm nộp đúng hạn.',
          npcLine:
            'Soit. Mais comment garantir l’équité vis-à-vis de vos camarades qui rendront leur travail ce soir ?',
          npcTranslation:
            'Được thôi. Nhưng làm sao đảm bảo sự công bằng với các bạn cùng lớp nộp bài đúng tối nay?',
          trapName: 'Đòi quyền lợi một chiều không có cam kết minh bạch',
          culturalTrapRubric:
            'Khi thương lượng học thuật, hãy chủ động nộp bản thảo hiện tại ngay tối nay để minh bạch tiến độ và cam kết bổ sung phụ lục đối chiếu.',
          expectedKeywords: [
            'version préliminaire',
            'transparence',
            'dès ce soir',
            'équité',
          ],
          cards: [
            {
              id: 'fr-t3-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Đề nghị giữ kín ngoại lệ',
              responseText:
                'Les autres groupes ne sauront rien si vous ne leur dites pas, Monsieur.',
              vietnameseSubtext:
                'Các nhóm khác sẽ không biết đâu nếu thầy không nói ra ạ.',
              clarityDelta: -15,
              vibeDelta: -40,
              npcEmotion: 'angry',
              culturalNoteTitle: 'Vi phạm nguyên tắc minh bạch học thuật (Égalité)',
              culturalNoteBody:
                'Đề nghị giảng viên giấu cả lớp đi ngược lại nguyên tắc minh bạch và công bằng trong giáo dục Pháp.',
            },
            {
              id: 'fr-t3-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Chấp nhận điểm phạt nhẹ',
              responseText:
                'Nous acceptons une petite pénalité sur la note si nécessaire pour respecter le règlement.',
              vietnameseSubtext:
                'Nhóm em chấp nhận bị trừ một chút điểm nếu cần để đúng quy chế ạ.',
              clarityDelta: 14,
              vibeDelta: 10,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Tinh thần trách nhiệm tốt',
              culturalNoteBody:
                'Sẵn sàng chịu chế tài thể hiện sự trưởng thành, nhưng bạn có thể đề xuất nộp bản thảo hiện tại đúng hạn.',
            },
            {
              id: 'fr-t3-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Nộp bản nháp đúng hạn kèm phụ lục',
              responseText:
                'Par souci d’équité, nous pouvons déposer notre version actuelle dès ce soir et joindre l’annexe approfondie vendredi.',
              vietnameseSubtext:
                'Để đảm bảo công bằng, nhóm em xin nộp ngay bản thảo hiện tại tối nay và gửi kèm phụ lục chuyên sâu vào thứ Sáu.',
              clarityDelta: 25,
              vibeDelta: 28,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Giải pháp minh bạch bảo toàn công bằng',
              culturalNoteBody:
                'Nộp bản chính đúng hạn để tôn trọng quy định chung kèm phụ lục bổ sung sau giúp bảo toàn cả tính công bằng lẫn chất lượng.',
            },
          ],
        },
        {
          turnNumber: 4,
          phaseTitle: 'Lượt 04 · Xác nhận cam kết và khép lại cuộc trao đổi',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Giáo sư đồng ý cho nhóm nộp bản hoàn chỉnh trước 9 giờ sáng thứ Sáu.',
          npcLine:
            'C’est une proposition raisonnable. Je vous accorde jusqu’à vendredi, 9 heures précises.',
          npcTranslation:
            'Đề xuất rất hợp lý. Tôi chấp thuận cho các em đến đúng 9 giờ sáng thứ Sáu.',
          trapName: 'Kết thúc xuề xòa làm mất tính trang trọng',
          culturalTrapRubric:
            'Khép lại cuộc trò chuyện bằng lời cảm ơn trang trọng, xác nhận lại mốc thời gian chính xác và gửi email tóm tắt ngay sau buổi gặp.',
          expectedKeywords: [
            'remercie',
            'vendredi 9h',
            'courriel',
            'confirmer',
          ],
          cards: [
            {
              id: 'fr-t4-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Phản hồi quá thân mật',
              responseText: 'Super, merci beaucoup Prof ! À vendredi alors !',
              vietnameseSubtext: 'Tuyệt quá, cảm ơn thầy nhiều nha! Hẹn thứ Sáu ạ!',
              clarityDelta: 5,
              vibeDelta: -20,
              npcEmotion: 'awkward',
              culturalNoteTitle: 'Phá vỡ tông giọng trang trọng phút chót',
              culturalNoteBody:
                'Từ "Super" và viết tắt "Prof" quá thân mật so với chuẩn giao tiếp sinh viên - giáo sư tại Pháp.',
            },
            {
              id: 'fr-t4-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Cảm ơn lịch sự',
              responseText:
                'Je vous remercie beaucoup, Monsieur le Professeur. Nous respecterons cet horaire.',
              vietnameseSubtext:
                'Em cảm ơn Giáo sư rất nhiều ạ. Nhóm em sẽ tuân thủ đúng giờ hẹn.',
              clarityDelta: 15,
              vibeDelta: 15,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Chuẩn mực và lịch sự',
              culturalNoteBody:
                'Lời cảm ơn trang trọng giữ vững thiện cảm của Giáo sư.',
            },
            {
              id: 'fr-t4-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Cảm ơn kèm xác nhận qua email',
              responseText:
                'Je vous remercie vivement de votre compréhension, Monsieur le Professeur. Je vous envoie un courriel récapitulatif dès maintenant.',
              vietnameseSubtext:
                'Em chân thành cảm ơn sự thấu hiểu của Giáo sư. Em xin phép gửi ngay email xác nhận lại nội dung vừa trao đổi ạ.',
              clarityDelta: 25,
              vibeDelta: 30,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Tác phong học thuật chuyên nghiệp',
              culturalNoteBody:
                'Chủ động gửi email xác nhận (courriel récapitulatif) là chuẩn mực giao tiếp được đánh giá cao tại các trường đại học châu Âu.',
            },
          ],
        },
      ],
    };
  }

  if (langKey === 'kr') {
    return {
      id: slug,
      topic,
      languageKey: 'kr',
      languageCode: meta.code,
      languageLabel: meta.label,
      facultyLabel: meta.faculty,
      difficulty,
      npcName: meta.defaultNpc,
      npcRole: meta.defaultRole,
      pedagogicalGoal:
        'Vận dụng nghi thức bàn tiệc doanh nghiệp Hàn Quốc (Hoesik): sử dụng kính ngữ chuẩn mực, nhận ly bằng hai tay và từ chối rượu khéo léo mà vẫn giữ thể diện (Chemyon) cho cấp trên.',
      generatedInMs: 92,
      turns: [
        {
          turnNumber: 1,
          phaseTitle: 'Lượt 01 · Nghi thức nhận lời mời đầu tiệc',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext: `Bối cảnh: "${topic}". Trong buổi liên hoan chào mừng thực tập sinh, Trưởng phòng Park muốn rót ly đầu tiên chúc mừng bạn.`,
          npcLine:
            '오늘 프로젝트 발표 정말 수고 많았어요! 자, 환영의 의미로 내가 첫 잔 따라 줄게요. 잔 받으세요!',
          npcTranslation:
            'Hôm nay thuyết trình dự án vất vả rồi! Nào, để chúc mừng chào đón em, anh rót cho em ly đầu tiên nhé. Đưa ly đây nào!',
          trapName: 'Từ chối thẳng thừng ngay khi cấp trên đang cầm chai rót ly đầu',
          culturalTrapRubric:
            'Trong văn hóa Hoesik Hàn Quốc, ly đầu tiên từ cấp trên mang ý nghĩa gắn kết tập thể. Dù không uống được cồn, hãy lịch sự bày tỏ lòng biết ơn và xin phép đổi sang đồ uống không cồn.',
          expectedKeywords: ['감사합니다', '두 손', '건강상', '마음만'],
          cards: [
            {
              id: 'kr-t1-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Từ chối trực diện',
              responseText: '아뇨, 저 술 안 마셔요. 따르지 마세요.',
              vietnameseSubtext: 'Không ạ, em không uống rượu đâu. Anh đừng rót.',
              clarityDelta: 10,
              vibeDelta: -38,
              npcEmotion: 'shocked',
              culturalNoteTitle: 'Làm mất thể diện cấp trên (Chemyon)',
              culturalNoteBody:
                'Từ chối thẳng khi tiền bối đang cầm chai rót ly đầu tiên khiến bầu không khí bàn tiệc trùng xuống.',
            },
            {
              id: 'kr-t1-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Xin lỗi vì không uống được rượu',
              responseText: '죄송합니다 팀장님, 제가 술을 전혀 못 마셔서요…',
              vietnameseSubtext:
                'Xin lỗi Trưởng phòng, tại em hoàn toàn không uống được rượu ạ…',
              clarityDelta: 14,
              vibeDelta: 6,
              npcEmotion: 'neutral',
              culturalNoteTitle: 'Lịch sự nhưng còn bị động',
              culturalNoteBody:
                'Bạn đã dùng kính ngữ xin lỗi, nhưng nên chủ động bày tỏ sự trân trọng lời khen của Trưởng phòng trước.',
            },
            {
              id: 'kr-t1-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Cảm ơn trọng thị và nêu lý do sức khỏe',
              responseText:
                '따뜻하게 환영해 주셔서 정말 감사합니다, 팀장님! 제가 건강상 알코올은 못 마시지만, 첫 잔의 감사한 마음은 두 손으로 꼭 받겠습니다!',
              vietnameseSubtext:
                'Em cảm ơn Trưởng phòng đã nồng nhiệt chào đón ạ! Vì lý do sức khỏe em không dùng được đồ có cồn, nhưng em xin phép nhận trọn tấm lòng của anh bằng hai tay ạ!',
              clarityDelta: 24,
              vibeDelta: 28,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Ứng xử tinh tế trong văn hóa Hoesik',
              culturalNoteBody:
                'Tách biệt giữa việc trân trọng nghi thức bằng hai tay và việc kiêng đồ uống có cồn giúp giữ trọn thể diện cho cấp trên.',
            },
          ],
        },
        {
          turnNumber: 2,
          phaseTitle: 'Lượt 02 · Đề xuất đồ uống thay thế phù hợp',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Trưởng phòng Park hỏi thêm liệu bạn có thể nhấp môi một ngụm nhỏ để lấy không khí hay không.',
          npcLine: '아, 그래요? 그래도 오늘 같은 날에 딱 한 모금만 마시는 건 어때요?',
          npcTranslation:
            'Ồ vậy à? Nhưng ngày vui thế này, nhấp đúng một ngụm nhỏ thôi thì sao nhỉ?',
          trapName: 'Nêu lý do sở thích cá nhân khiến đối phương hiểu lầm',
          culturalTrapRubric:
            'Đưa ra lý do sức khỏe hoặc chỉ định y tế cụ thể để đối phương không cảm thấy bị từ chối cá nhân, đồng thời chủ động rót trà/nước ngọt để cụng ly.',
          expectedKeywords: ['알레르기', '의사', '사이다', '건배'],
          cards: [
            {
              id: 'kr-t2-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Nói không thích hương vị rượu',
              responseText: '그냥 술 맛이 싫어서 안 마시고 싶어요.',
              vietnameseSubtext: 'Chỉ là em không thích vị rượu nên không muốn uống thôi ạ.',
              clarityDelta: 5,
              vibeDelta: -30,
              npcEmotion: 'angry',
              culturalNoteTitle: 'Lý do sở thích cá nhân dễ gây hiểu lầm',
              culturalNoteBody:
                'Nói vì sở thích cá nhân trong tiệc tập thể dễ bị hiểu là thiếu thiện chí hòa đồng.',
            },
            {
              id: 'kr-t2-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Nêu lý do dị ứng cồn',
              responseText: '제가 알코올 알레르기가 심해서 한 모금도 위험합니다.',
              vietnameseSubtext:
                'Em bị dị ứng cồn nặng nên dù một ngụm cũng nguy hiểm ạ.',
              clarityDelta: 18,
              vibeDelta: 12,
              npcEmotion: 'neutral',
              culturalNoteTitle: 'Lý do y tế rõ ràng',
              culturalNoteBody:
                'Dị ứng cồn là lý do khách quan hợp lý, nên kết hợp đề xuất cụng ly bằng nước ngọt để duy trì không khí.',
            },
            {
              id: 'kr-t2-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Nêu chỉ định y tế và chủ động nâng ly nước ngọt',
              responseText:
                '알코올 분해 효소가 없어서 의사 선생님께 금주 권고를 받았습니다. 대신 사이다로 가득 채워서 팀장님과 힘차게 건배하고 싶습니다!',
              vietnameseSubtext:
                'Do cơ địa nên bác sĩ dặn em tuyệt đối kiêng rượu ạ. Thay vào đó, em xin rót đầy ly nước ngọt để cụng ly thật khí thế cùng Trưởng phòng!',
              clarityDelta: 25,
              vibeDelta: 26,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Bảo vệ sức khỏe và giữ trọn hòa khí',
              culturalNoteBody:
                'Đưa ra ranh giới y tế rõ ràng kết hợp sự hào hứng nâng ly bằng nước ngọt giúp duy trì năng lượng tích cực của buổi tiệc.',
            },
          ],
        },
        {
          turnNumber: 3,
          phaseTitle: 'Lượt 03 · Nghi thức cụng ly kính trọng cấp trên',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Trưởng phòng Park vui vẻ đồng ý với ly nước ngọt của bạn và nâng ly chúc mừng cả phòng.',
          npcLine: '하하, 건강이 제일 중요하죠! 자, 그럼 우리 팀의 성공을 위하여 — 건배!',
          npcTranslation:
            'Sức khỏe là quan trọng nhất mà! Nào, vì sự thành công của đội chúng ta — Cạn ly!',
          trapName: 'Cụng miệng ly cao hơn ly của cấp trên',
          culturalTrapRubric:
            'Khi cụng ly với người lớn tuổi hoặc cấp trên tại Hàn Quốc, cần hạ thấp miệng ly của mình xuống dưới miệng ly của tiền bối và dùng hai tay.',
          expectedKeywords: ['위하여', '낮추어', '감사합니다', '함께'],
          cards: [
            {
              id: 'kr-t3-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Cụng ly cao ngang tầm mắt một tay',
              responseText:
                '(Giơ ly cao hơn ly Trưởng phòng, nhìn thẳng và uống bằng một tay)',
              vietnameseSubtext:
                'Cử chỉ thiếu tinh tế trong nghi thức bàn ăn truyền thống Hàn Quốc.',
              clarityDelta: -5,
              vibeDelta: -25,
              npcEmotion: 'awkward',
              culturalNoteTitle: 'Thiếu nghi thức hạ thấp miệng ly',
              culturalNoteBody:
                'Cụng ly cao hơn ly của tiền bối và dùng một tay bị xem là thiếu lễ nghi với người lớn tuổi.',
            },
            {
              id: 'kr-t3-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Hưởng ứng lời chúc lịch sự',
              responseText: '우리 팀의 성공을 위하여, 건배! 감사합니다!',
              vietnameseSubtext: 'Vì thành công của đội chúng ta, cạn ly! Em cảm ơn ạ!',
              clarityDelta: 15,
              vibeDelta: 15,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Hòa nhịp tốt với tập thể',
              culturalNoteBody:
                'Hưởng ứng khẩu hiệu Geonbae nhiệt tình giúp bạn thể hiện tinh thần đồng đội.',
            },
            {
              id: 'kr-t3-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Hạ thấp miệng ly bằng hai tay kèm lời tri ân',
              responseText:
                '위하여! (Hạ nhẹ miệng ly thấp hơn ly của Trưởng phòng Park bằng hai tay) 팀장님 덕분에 많이 배웠습니다!',
              vietnameseSubtext:
                'Vì thành công chung ạ! (Chạm nhẹ thấp hơn miệng ly Trưởng phòng bằng hai tay) Nhờ Trưởng phòng chỉ dẫn mà em đã học hỏi được rất nhiều!',
              clarityDelta: 25,
              vibeDelta: 30,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Chuẩn mực nghi thức doanh nghiệp Hàn Quốc',
              culturalNoteBody:
                'Cử chỉ hạ thấp miệng ly kết hợp lời cảm ơn sự dìu dắt của tiền bối tạo ấn tượng rất tốt.',
            },
          ],
        },
        {
          turnNumber: 4,
          phaseTitle: 'Lượt 04 · Kết nối đồng nghiệp và khép lại buổi tiệc',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Không khí buổi tiệc diễn ra ấm cúng. Trưởng phòng khen khả năng giao tiếp và hòa nhập của bạn.',
          npcLine:
            '술을 안 마셔도 분위기를 정말 잘 맞춰 주네요! 한국 기업 문화에 벌써 완벽히 적응한 것 같은데요?',
          npcTranslation:
            'Dù không uống rượu nhưng em bắt nhịp không khí rất tốt! Có vẻ em đã thích nghi nhanh với văn hóa doanh nghiệp Hàn Quốc rồi đấy nhỉ?',
          trapName: 'Xin về sớm đột ngột ngay khi được khen',
          culturalTrapRubric:
            'Người không uống rượu trong tiệc Hoesik thường ghi điểm bằng cách chủ động hỗ trợ bàn ăn, tiếp nước cho đồng nghiệp và trò chuyện gắn kết.',
          expectedKeywords: ['배려', '이야기', '챙겨', '영광입니다'],
          cards: [
            {
              id: 'kr-t4-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Xin phép về sớm vì không uống rượu',
              responseText: '네, 그럼 저는 술도 안 마시니까 먼저 집에 가 볼게요.',
              vietnameseSubtext:
                'Vâng, vậy vì em cũng không uống rượu nên em xin phép về trước đây ạ.',
              clarityDelta: 0,
              vibeDelta: -28,
              npcEmotion: 'shocked',
              culturalNoteTitle: 'Rời tiệc đột ngột khi đang trò chuyện',
              culturalNoteBody:
                'Lấy lý do không uống rượu để rời đi ngay lúc đang trò chuyện làm giảm sự gắn kết với nhóm.',
            },
            {
              id: 'kr-t4-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Khiêm tốn cảm ơn tập thể',
              responseText: '과찬이십니다 팀장님. 다들 편하게 해 주셔서 감사합니다.',
              vietnameseSubtext:
                'Trưởng phòng quá khen rồi ạ. Cảm ơn mọi người đã tạo sự thoải mái cho em.',
              clarityDelta: 16,
              vibeDelta: 16,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Khiêm tốn đúng mực',
              culturalNoteBody:
                'Dùng cụm từ khiêm nhường "과찬이십니다" (Quá khen rồi ạ) rất tự nhiên và lịch sự.',
            },
            {
              id: 'kr-t4-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Cảm ơn và chủ động hỗ trợ bàn tiệc',
              responseText:
                '좋게 봐 주셔서 영광입니다! 술 대신 팀원분들 물과 안주를 든든히 챙기며 끝까지 즐겁게 이야기 나누겠습니다!',
              vietnameseSubtext:
                'Được anh đánh giá tốt là vinh dự của em ạ! Thay vì uống rượu, em xin chu đáo tiếp nước và trò chuyện cùng mọi người đến cuối buổi ạ!',
              clarityDelta: 25,
              vibeDelta: 30,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Cầu nối giao thoa văn hóa doanh nghiệp',
              culturalNoteBody:
                'Giữ vững nguyên tắc không uống cồn nhưng vẫn chủ động chăm sóc tập thể giúp bạn nhận được sự tôn trọng cao nhất.',
            },
          ],
        },
      ],
    };
  }

  if (langKey === 'ru') {
    return {
      id: slug,
      topic,
      languageKey: 'ru',
      languageCode: meta.code,
      languageLabel: meta.label,
      facultyLabel: meta.faculty,
      difficulty,
      npcName: meta.defaultNpc,
      npcRole: meta.defaultRole,
      pedagogicalGoal:
        'Thực hành xưng hô kính trọng Вы + Tên-Отчество (Елена Сергеевна), lớp đệm xin phép phản biện và văn phong học thuật chuẩn C1 trong hội thảo Nga.',
      generatedInMs: 82,
      turns: [
        {
          turnNumber: 1,
          phaseTitle: 'Lượt 01 · Xưng hô Вы và Tên-Отчество',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext: `Bối cảnh: "${topic}". Bạn mở đầu cuộc trao đổi cùng ${meta.defaultNpc}.`,
          npcLine:
            'Здравствуйте! Вы готовы представить основные тезисы вашего исследования? Как мне к вам обращаться?',
          npcTranslation:
            'Xin chào! Em đã sẵn sàng trình bày các luận điểm chính của nghiên cứu chưa? Tôi có thể xưng hô với em thế nào?',
          trapName: 'Gọi trống tên riêng hoặc dùng nhầm đại từ «ты»',
          culturalTrapRubric:
            'Luôn chào «Здравствуйте» kèm Tên + Отчество («Елена Сергеевна») và giữ đại từ «Вы» trong suốt buổi trao đổi học thuật.',
          expectedKeywords: ['Здравствуйте', 'Елена Сергеевна', 'Вы', 'очень приятно'],
          cards: [
            {
              id: 'ru-s1-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Suồng sã («Привет / ты»)',
              responseText: 'Привет, Елена! Да, ты можешь просто слушать, я уже начал.',
              vietnameseSubtext: 'Chào Elena nhé! Cậu cứ nghe đi, mình bắt đầu luôn đây.',
              clarityDelta: 8,
              vibeDelta: -32,
              npcEmotion: 'shocked',
              culturalNoteTitle: 'Phá vỡ khoảng cách kính trọng Вы và Отчество',
              culturalNoteBody:
                'Trong môi trường học thuật Nga, dùng «ты» và bỏ Отчество ngay lần đầu gặp khiến giảng viên đánh giá thiếu chuẩn mực.',
            },
            {
              id: 'ru-s1-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Đúng «Вы» nhưng thiếu Отчество',
              responseText: 'Здравствуйте, профессор! Очень приятно с вами работать.',
              vietnameseSubtext: 'Chào Giáo sư ạ! Em rất vui được làm việc cùng cô.',
              clarityDelta: 14,
              vibeDelta: 12,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Lịch sự nhưng còn hơi xa cách',
              culturalNoteBody:
                'Dùng đúng «Вы» nhưng gọi «Елена Сергеевна» thay cho «профессор» mang lại sắc thái thân tình chuẩn Nga hơn.',
            },
            {
              id: 'ru-s1-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Chuẩn «Здравствуйте + Имя-Отчество»',
              responseText:
                'Здравствуйте, Елена Сергеевна! Очень приятно с вами познакомиться — прошу обращаться ко мне на «вы».',
              vietnameseSubtext:
                'Kính chào cô Elena Sergeyevna ạ! Em rất hân hạnh làm quen với cô.',
              clarityDelta: 24,
              vibeDelta: 28,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Chuẩn mực giao tiếp học thuật Nga',
              culturalNoteBody:
                'Kết hợp chào trang trọng, gọi đúng Tên + Tên đệm và giữ đại từ «Вы» tạo thiện cảm ngay phút đầu.',
            },
          ],
        },
        {
          turnNumber: 2,
          phaseTitle: 'Lượt 02 · Phản biện lịch sự có lớp đệm',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Giáo sư đưa ra một luận điểm hơi khắt khe và mời bạn đặt câu hỏi trao đổi.',
          npcLine:
            'На ваш взгляд, какие аргументы в этой части требуют уточнения или пересмотра?',
          npcTranslation:
            'Theo góc nhìn của em, những lập luận nào ở phần này cần làm rõ hoặc xem xét lại?',
          trapName: 'Phản bác trực diện kiểu «Это неверно!» thiếu đệm xin phép',
          culturalTrapRubric:
            'Dùng «Извините, пожалуйста» và «Не могли бы вы уточнить…» trước khi nêu góc nhìn đối chiếu.',
          expectedKeywords: ['Извините, пожалуйста', 'Не могли бы вы', 'позвольте', 'уточнить'],
          cards: [
            {
              id: 'ru-s2-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Phủ nhận thẳng thừng',
              responseText: 'Ваш вывод совершенно ошибочный, данные говорят о другом!',
              vietnameseSubtext: 'Kết luận của cô sai hoàn toàn rồi, số liệu nói khác hẳn!',
              clarityDelta: 10,
              vibeDelta: -30,
              npcEmotion: 'angry',
              culturalNoteTitle: 'Gây căng thẳng học thuật không cần thiết',
              culturalNoteBody:
                'Học giả Nga chuộng tranh luận sắc bén nhưng luôn cần lớp đệm xin phép để giữ sự tôn trọng lẫn nhau.',
            },
            {
              id: 'ru-s2-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Hỏi thẳng nhưng ôn hòa',
              responseText: 'Елена Сергеевна, можно уточнить, почему выбран именно этот пример?',
              vietnameseSubtext: 'Cô ơi, cho em hỏi vì sao lại chọn ví dụ này ạ?',
              clarityDelta: 16,
              vibeDelta: 12,
              npcEmotion: 'neutral',
              culturalNoteTitle: 'Rõ ý, đúng hướng',
              culturalNoteBody:
                'Câu hỏi ôn hòa, nhưng thêm lớp đệm «Не могли бы вы…» sẽ tinh tế hơn.',
            },
            {
              id: 'ru-s2-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Xin phép mềm & đối chiếu dữ liệu',
              responseText:
                'Извините, пожалуйста, Елена Сергеевна. Позвольте уточнить: не могли бы вы прокомментировать этот нюанс в нашей выборке?',
              vietnameseSubtext:
                'Xin lỗi cô ạ. Xin phép cô cho em hỏi rõ: cô có thể bình luận thêm sắc thái này trong mẫu khảo sát không ạ?',
              clarityDelta: 24,
              vibeDelta: 28,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Đặt câu hỏi phản biện chuẩn C1 Nga',
              culturalNoteBody:
                'Vừa giữ thể diện diễn giả vừa đưa ra điểm đối chiếu học thuật sắc nét.',
            },
          ],
        },
        {
          turnNumber: 3,
          phaseTitle: 'Lượt 03 · Từ chối khéo lời mời trà ấm áp',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Sau giờ trao đổi, Giáo sư mời bạn ở lại uống trà cùng đoàn nhưng bạn có lịch kiểm tra ngay sau đó.',
          npcLine:
            'Мы сейчас собираемся попить чай и обсудить детали. Пойдёте с нами?',
          npcTranslation:
            'Bây giờ chúng tôi chuẩn bị đi uống trà và bàn thêm chi tiết. Em đi cùng nhé?',
          trapName: 'Từ chối cộc lốc «Нет, занят» làm hụt lòng hiếu khách Nga',
          culturalTrapRubric:
            'Cảm ơn tấm lòng mời («Спасибо за приглашение»), nêu lý do khách quan («К сожалению…») và hẹn ấm áp dịp tới («с удовольствием в следующий раз»).',
          expectedKeywords: ['Спасибо за приглашение', 'К сожалению', 'с удовольствием', 'в следующий раз'],
          cards: [
            {
              id: 'ru-s3-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Từ chối lạnh lùng',
              responseText: 'Нет, я не могу. У меня свои дела.',
              vietnameseSubtext: 'Không, em không đi được. Em có việc riêng.',
              clarityDelta: 10,
              vibeDelta: -28,
              npcEmotion: 'awkward',
              culturalNoteTitle: 'Từ chối thiếu hơi ấm hiếu khách',
              culturalNoteBody:
                'Lời mời trà mang ý nghĩa kết nối thân tình trong văn hóa Nga, nên tránh đáp ngắn gọn lạnh lùng.',
            },
            {
              id: 'ru-s3-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Xin lỗi kèm lý do',
              responseText: 'Извините, к сожалению, я сейчас спешу на зачёт.',
              vietnameseSubtext: 'Xin lỗi cô, tiếc là giờ em phải chạy sang phòng thi ạ.',
              clarityDelta: 16,
              vibeDelta: 12,
              npcEmotion: 'happy',
              culturalNoteTitle: 'Đủ lịch sự — thiếu lời hẹn ấm áp',
              culturalNoteBody:
                'Thêm lời cảm ơn và hẹn chắc chắn tham gia lần sau giúp câu từ chối trọn vẹn hơn.',
            },
            {
              id: 'ru-s3-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Cảm ơn nồng hậu + Tiếc nuối + Hẹn lại',
              responseText:
                'Большое спасибо за тёплое приглашение! К сожалению, у меня сейчас зачёт, но в следующий раз я с удовольствием присоединюсь!',
              vietnameseSubtext:
                'Em cảm ơn cô vì lời mời ấm áp ạ! Tiếc quá giờ em có bài kiểm tra, nhưng dịp tới em rất vinh dự được tham gia cùng cô!',
              clarityDelta: 24,
              vibeDelta: 28,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Giữ trọn sự nồng hậu kiểu Nga',
              culturalNoteBody:
                'Thể hiện rõ sự trân trọng lời mời dù lịch trình không cho phép.',
            },
          ],
        },
        {
          turnNumber: 4,
          phaseTitle: 'Lượt 04 · Chốt biên bản học thuật chuẩn C1',
          speakerName: meta.defaultNpc,
          locationBadge: meta.location,
          situationContext:
            'Hai bên thống nhất chốt văn bản tóm tắt kết quả hợp tác giữa hai khoa.',
          npcLine:
            'Отлично! Давайте зафиксируем итоговый протокол нашей совместной работы.',
          npcTranslation:
            'Tuyệt lắm! Chúng ta hãy chốt biên bản tổng kết công việc chung nhé.',
          trapName: 'Dùng văn phong chat mạng («Окей, скину в чат») thay cho văn phong C1',
          culturalTrapRubric:
            'Dùng mẫu câu chuẩn C1: «Благодарю вас», «подводя итог», «в соответствии с договорённостью», «направлю на согласование».',
          expectedKeywords: ['Благодарю вас', 'подводя итог', 'договорённостью', 'направлю'],
          cards: [
            {
              id: 'ru-s4-a',
              choiceCode: 'A',
              colorTheme: 'red',
              label: 'Phương án A · Văn phong chat suồng sã',
              responseText: 'Окей, всё круто, потом просто скину фотку в мессенджер!',
              vietnameseSubtext: 'Ok ổn áp rồi cô, lát em quăng ảnh vào nhóm chat nha!',
              clarityDelta: 8,
              vibeDelta: -26,
              npcEmotion: 'awkward',
              culturalNoteTitle: 'Sai văn phong hành chính – học thuật',
              culturalNoteBody:
                'Văn bản hợp tác liên trường đòi hỏi ngôn từ trang trọng, chuẩn mực C1.',
            },
            {
              id: 'ru-s4-b',
              choiceCode: 'B',
              colorTheme: 'blue',
              label: 'Phương án B · Rõ ý mức B1',
              responseText: 'Спасибо за встречу! Я напишу итоги и отправлю вам завтра.',
              vietnameseSubtext: 'Cảm ơn cô vì buổi gặp! Em sẽ viết tóm tắt và gửi cô ngày mai.',
              clarityDelta: 16,
              vibeDelta: 14,
              npcEmotion: 'happy',
              culturalNoteTitle: 'An toàn và rõ thời hạn',
              culturalNoteBody:
                'Đạt yêu cầu giao tiếp, có thể nâng cấp từ vựng hành chính để đạt tầm C1.',
            },
            {
              id: 'ru-s4-c',
              choiceCode: 'C',
              colorTheme: 'amber',
              label: 'Phương án C · Chốt biên bản học thuật chuẩn C1',
              responseText:
                'Благодарю вас за плодотворную работу, Елена Сергеевна. Подводя итог, я оформлю протокол в соответствии с нашей договорённостью и направлю его на согласование.',
              vietnameseSubtext:
                'Em trân trọng cảm ơn cô vì buổi làm việc hiệu quả. Tổng kết lại, em sẽ hoàn thiện biên bản theo thỏa thuận và chuyển cô duyệt ạ.',
              clarityDelta: 25,
              vibeDelta: 30,
              npcEmotion: 'impressed',
              culturalNoteTitle: 'Văn phong học thuật C1 hoàn hảo',
              culturalNoteBody:
                'Sử dụng chuẩn xác các cấu trúc ngoại giao – học thuật tiếng Nga.',
            },
          ],
        },
      ],
    };
  }

  const isJp = langKey === 'jp';
  const isCn = langKey === 'cn';

  return {
    id: slug,
    topic,
    languageKey: langKey,
    languageCode: meta.code,
    languageLabel: meta.label,
    facultyLabel: meta.faculty,
    difficulty,
    npcName: meta.defaultNpc,
    npcRole: meta.defaultRole,
    pedagogicalGoal: `Vận dụng chiến lược đệm lịch sự (Politeness Cushion), đọc ẩn ý ngữ cảnh cao (High-Context Pragmatics) và thương lượng giữ thể diện đôi bên trong tình huống: "${topic}".`,
    generatedInMs: 78,
    turns: [
      {
        turnNumber: 1,
        phaseTitle: 'Lượt 01 · Mở lời đệm lịch sự (Cushion Opening)',
        speakerName: meta.defaultNpc,
        locationBadge: meta.location,
        situationContext: `Tình huống: "${topic}". Bạn bắt đầu cuộc trao đổi trực tiếp với ${meta.defaultNpc}.`,
        npcLine: isJp
          ? 'お忙しいところすみません。今回の件について、率直なご意見を聞かせていただけますか？'
          : isCn
            ? '你好！关于这件事，我想听听你的真实想法，我们怎么安排比较好？'
            : 'Thanks for meeting up today. How should we handle this situation so everyone stays on track?',
        npcTranslation: `Về chủ đề "${topic}", bạn dự định xử lý thế nào để vừa rõ ràng vừa hài hòa với mọi người?`,
        trapName: 'Đi thẳng vào yêu cầu mà thiếu lớp đệm tôn trọng (Zero Cushioning)',
        culturalTrapRubric:
          'Luôn mở đầu bằng lời ghi nhận thời gian hoặc nỗ lực của đối phương trước khi đưa ra đề xuất điều chỉnh.',
        expectedKeywords: isJp
          ? ['恐れ入りますが', 'ご相談', '検討', 'ありがとうございます']
          : isCn
            ? ['不好意思', '商量', '感谢', '理解']
            : ['appreciate', 'would it be possible', 'perspective', 'align'],
        cards: [
          {
            id: `${langKey}-t1-a`,
            choiceCode: 'A',
            colorTheme: 'red',
            label: 'Phương án A · Áp đặt trực diện',
            responseText: isJp
              ? '無理です。スケジュールを変えてください。'
              : isCn
                ? '不行，这件事必须按我的要求改一下。'
                : 'No, that does not work for me at all. Change the plan.',
            vietnameseSubtext:
              'Phản hồi cộc lốc, áp đặt một chiều không có từ đệm lịch sự.',
            clarityDelta: 8,
            vibeDelta: -32,
            npcEmotion: 'angry',
            culturalNoteTitle: 'Thiếu lớp đệm lịch sự (Bluntness Trap)',
            culturalNoteBody:
              'Trả lời trực diện bằng mệnh lệnh khiến đối phương cảm thấy bị áp đặt.',
          },
          {
            id: `${langKey}-t1-b`,
            choiceCode: 'B',
            colorTheme: 'blue',
            label: 'Phương án B · Xin phép điều chỉnh ngắn gọn',
            responseText: isJp
              ? 'すみません、少し調整をお願いしたいのですが。'
              : isCn
                ? '不好意思，我想跟您商量一下调整方案。'
                : 'Excuse me, I would like to discuss adjusting our plan a little bit.',
            vietnameseSubtext: 'Xin phép trao đổi lại phương án một cách nhẹ nhàng.',
            clarityDelta: 14,
            vibeDelta: 10,
            npcEmotion: 'neutral',
            culturalNoteTitle: 'Mở lời an toàn',
            culturalNoteBody:
              'Đủ lịch sự để bắt đầu cuộc hội thoại, nhưng nên bổ sung lời ghi nhận công sức của đối phương.',
          },
          {
            id: `${langKey}-t1-c`,
            choiceCode: 'C',
            colorTheme: 'amber',
            label: 'Phương án C · Ghi nhận thiện chí và đề xuất hợp tác',
            responseText: isJp
              ? 'お時間をいただきありがとうございます。より良い結果のために、一点ご相談させていただけますでしょうか。'
              : isCn
                ? '非常感谢您的理解与支持！为了让合作更顺利，我想请教并商量一个折中的方案。'
                : 'Thank you for making time for this. To ensure the best outcome for our team, could we explore a quick adjustment together?',
            vietnameseSubtext:
              'Cảm ơn thời gian của đối phương, đặt mục tiêu chung và xin phép đề xuất.',
            clarityDelta: 22,
            vibeDelta: 26,
            npcEmotion: 'impressed',
            culturalNoteTitle: 'Mở lời ba lớp chuẩn ngữ dụng',
            culturalNoteBody:
              'Ghi nhận thiện chí của đối phương trước khi nêu vấn đề giúp tạo tâm thế hợp tác ngay từ lượt đầu.',
          },
        ],
      },
      {
        turnNumber: 2,
        phaseTitle: 'Lượt 02 · Giải mã ẩn ý ngữ cảnh cao (High-Context Reading)',
        speakerName: meta.defaultNpc,
        locationBadge: meta.location,
        situationContext:
          'Đối phương ngập ngừng một nhịp và đưa ra một câu trả lời gián tiếp mang tính thăm dò.',
        npcLine: isJp
          ? 'うーん、それはちょっと難しいかもしれませんね…前向きに検討します。'
          : isCn
            ? '这件事情嘛，我们再研究研究，看看情况吧。'
            : 'Hmm, that might be a bit tricky given the current constraints, though I see where you are coming from.',
        npcTranslation:
          'Việc đó e là hơi khó một chút... Để chúng tôi cân nhắc/nghiên cứu thêm xem sao nhé.',
        trapName: 'Hiểu theo nghĩa đen câu từ chối khéo',
        culturalTrapRubric:
          'Đọc đúng tín hiệu từ chối gián tiếp để chủ động giảm tải yêu cầu hoặc đưa ra phương án B thay vì ép đối phương trả lời dứt khoát ngay.',
        expectedKeywords: isJp
          ? ['承知いたしました', '代替案', 'ご負担', '無理のない']
          : isCn
            ? ['理解', '备选方案', '不让您为难', '灵活']
            : ['alternative', 'compromise', 'understand', 'flexible'],
        cards: [
          {
            id: `${langKey}-t2-a`,
            choiceCode: 'A',
            colorTheme: 'red',
            label: 'Phương án A · Thúc ép chốt ngay',
            responseText: isJp
              ? 'よかった！では明日までに返事をくださいね！'
              : isCn
                ? '太好了，那您明天就给我肯定答复吧！'
                : 'Great, since you are considering it, I will assume it is approved.',
            vietnameseSubtext:
              'Tưởng đối phương đồng ý thật nên giục chốt ngay lập tức.',
            clarityDelta: -12,
            vibeDelta: -35,
            npcEmotion: 'shocked',
            culturalNoteTitle: 'Bẫy ngữ cảnh cao (High-Context Trap)',
            culturalNoteBody:
              'Các cụm "Chotto..." (Nhật), "Nghiên cứu thêm" (Trung) hay "A bit tricky" (Anh) thường là tín hiệu từ chối lịch sự.',
          },
          {
            id: `${langKey}-t2-b`,
            choiceCode: 'B',
            colorTheme: 'blue',
            label: 'Phương án B · Xin lỗi và rút lại đề xuất',
            responseText: isJp
              ? 'ご無理を言ってすみません。別の方法を考えます。'
              : isCn
                ? '抱歉让您为难了，那我再想想别的办法。'
                : 'Sorry to put you on the spot. Let me rethink another way.',
            vietnameseSubtext:
              'Xin lỗi vì làm khó đối phương và xin tự tìm cách khác.',
            clarityDelta: 12,
            vibeDelta: 12,
            npcEmotion: 'neutral',
            culturalNoteTitle: 'Nhận diện đúng ẩn ý nhưng rút lui hơi sớm',
            culturalNoteBody:
              'Bạn đã nhận ra tín hiệu từ chối khéo, nhưng nên đề xuất một phương án B nhẹ nhàng hơn để giải quyết công việc.',
          },
          {
            id: `${langKey}-t2-c`,
            choiceCode: 'C',
            colorTheme: 'amber',
            label: 'Phương án C · Thấu hiểu và đề xuất phương án B từng phần',
            responseText: isJp
              ? 'ご負担をおかけして恐縮です。では、まず前半部分だけ本日共有する形はいかがでしょうか？'
              : isCn
                ? '完全理解您的顾虑！为了不给团队添麻烦，我们先提交核心部分可以吗？'
                : 'I completely understand the constraint. What if we deliver the core milestone today and refine the rest tomorrow?',
            vietnameseSubtext:
              'Thấu hiểu khó khăn của đối phương và đưa ngay phương án B khả thi.',
            clarityDelta: 25,
            vibeDelta: 28,
            npcEmotion: 'impressed',
            culturalNoteTitle: 'Hóa giải bẫy ngữ dụng hiệu quả',
            culturalNoteBody:
              'Vừa giữ thể diện cho đối phương, vừa chủ động chia nhỏ yêu cầu thành phương án B khả thi.',
          },
        ],
      },
      {
        turnNumber: 3,
        phaseTitle: 'Lượt 03 · Thống nhất lộ trình phối hợp (Win-Win Alignment)',
        speakerName: meta.defaultNpc,
        locationBadge: meta.location,
        situationContext:
          'Đối phương đồng tình với phương án B và hỏi thêm về cách phối hợp cụ thể.',
        npcLine: isJp
          ? 'なるほど、その形なら助かります。具体的な進め方はどうしましょうか？'
          : isCn
            ? '这样安排就合理多了！那具体细节我们怎么配合呢？'
            : 'That sounds much more manageable. How should we coordinate the next steps?',
        npcTranslation:
          'Phương án đó hợp lý hơn nhiều. Vậy các bước cụ thể tiếp theo chúng ta phối hợp thế nào?',
        trapName: 'Thiếu cam kết mốc thời gian và trách nhiệm cụ thể',
        culturalTrapRubric:
          'Nêu rõ trách nhiệm của bản thân, mốc thời gian kiểm tra tiến độ (check-in) và giữ thái độ cầu thị.',
        expectedKeywords: isJp
          ? ['進捗', '共有', '責任', 'よろしくお願いいたします']
          : isCn
            ? ['进度', '同步', '负责', '请多指教']
            : ['milestone', 'update', 'accountable', 'collaborate'],
        cards: [
          {
            id: `${langKey}-t3-a`,
            choiceCode: 'A',
            colorTheme: 'red',
            label: 'Phương án A · Đẩy trách nhiệm cho đối phương',
            responseText: isJp
              ? 'あとはそちらで適当に決めてください。'
              : isCn
                ? '剩下的事情您看着办就行。'
                : 'You can just figure out the rest and let me know.',
            vietnameseSubtext: 'Đẩy phần việc còn lại cho đối phương tự quyết.',
            clarityDelta: -10,
            vibeDelta: -30,
            npcEmotion: 'angry',
            culturalNoteTitle: 'Thiếu cam kết trách nhiệm cá nhân',
            culturalNoteBody:
              'Sau khi được nhượng bộ mà lại đẩy trách nhiệm cho đối phương sẽ làm giảm sự tin cậy.',
          },
          {
            id: `${langKey}-t3-b`,
            choiceCode: 'B',
            colorTheme: 'blue',
            label: 'Phương án B · Hứa cố gắng chung chung',
            responseText: isJp
              ? '一生懸命頑張りますので、よろしくお願いします。'
              : isCn
                ? '我会努力做好的，请放心。'
                : 'I will try my best to finish it soon.',
            vietnameseSubtext: 'Cam kết cố gắng hết sức nhưng không có mốc giờ.',
            clarityDelta: 8,
            vibeDelta: 12,
            npcEmotion: 'neutral',
            culturalNoteTitle: 'Có thiện chí nhưng thiếu độ rõ thông tin',
            culturalNoteBody:
              'Thái độ tốt nhưng cần bổ sung mốc thời gian cụ thể để đối phương yên tâm.',
          },
          {
            id: `${langKey}-t3-c`,
            choiceCode: 'C',
            colorTheme: 'amber',
            label: 'Phương án C · Cam kết mốc giờ cụ thể và tiếp thu phản hồi',
            responseText: isJp
              ? '本日18時までに中間報告をお送りし、フィードバックを反映して明日午前中に完成させます。'
              : isCn
                ? '我今天下午六点前先发初稿给您过目，根据您的意见修改后明天一早定稿！'
                : 'I will send you the draft checkpoint by 6 PM today, incorporate your feedback, and finalize everything by tomorrow morning.',
            vietnameseSubtext:
              'Gửi bản nháp lúc 18h hôm nay, tiếp thu góp ý và hoàn tất sáng mai.',
            clarityDelta: 25,
            vibeDelta: 26,
            npcEmotion: 'impressed',
            culturalNoteTitle: 'Cân bằng giữa độ rõ thông tin và sự tôn trọng',
            culturalNoteBody:
              'Mốc giờ rõ ràng đi kèm sự tôn trọng ý kiến phản hồi của đối phương.',
          },
        ],
      },
      {
        turnNumber: 4,
        phaseTitle: 'Lượt 04 · Khép lại lịch thiệp và duy trì quan hệ hợp tác',
        speakerName: meta.defaultNpc,
        locationBadge: meta.location,
        situationContext:
          'Cuộc trao đổi kết thúc thuận lợi, đối phương đánh giá cao sự chuyên nghiệp của bạn.',
        npcLine: isJp
          ? 'とても丁寧な対応ですね。引き続きよろしくお願いします！'
          : isCn
            ? '沟通得非常愉快，期待我们接下来的合作！'
            : 'I really appreciate how thoughtfully you handled this. Looking forward to the next step.',
        npcTranslation:
          'Cách xử lý của bạn rất tinh tế và chu đáo. Rất mong chờ sự hợp tác tiếp theo của chúng ta.',
        trapName: 'Kết thúc vội vàng thiếu lời tri ân',
        culturalTrapRubric:
          'Khép lại bằng lời cảm ơn chân thành và khẳng định giá trị mối quan hệ hợp tác lâu dài.',
        expectedKeywords: isJp
          ? ['こちらこそ', '感謝', '引き続き', 'よろしくお願いいたします']
          : isCn
            ? ['谢谢', '合作愉快', '收获很大', '请多关照']
            : ['thank you', 'pleasure', 'looking forward', 'collaboration'],
        cards: [
          {
            id: `${langKey}-t4-a`,
            choiceCode: 'A',
            colorTheme: 'red',
            label: 'Phương án A · Ngắt lời vội vã',
            responseText: isJp
              ? 'はい、では失礼します。'
              : isCn
                ? '行，那没事我先走了。'
                : 'Okay, bye then.',
            vietnameseSubtext: 'Kết thúc ngắn gọn ngay khi đạt mục đích.',
            clarityDelta: 5,
            vibeDelta: -18,
            npcEmotion: 'awkward',
            culturalNoteTitle: 'Kết thúc thiếu dư âm hợp tác',
            culturalNoteBody:
              'Rời đi quá lạnh lùng ngay sau khi đối phương vừa khen ngợi làm giảm thiện cảm.',
          },
          {
            id: `${langKey}-t4-b`,
            choiceCode: 'B',
            colorTheme: 'blue',
            label: 'Phương án B · Chào tạm biệt lịch sự',
            responseText: isJp
              ? 'ありがとうございます。引き続きよろしくお願いいたします。'
              : isCn
                ? '谢谢您的支持，合作愉快！'
                : 'Thank you very much. Looking forward to working together.',
            vietnameseSubtext: 'Cảm ơn và mong tiếp tục hợp tác.',
            clarityDelta: 15,
            vibeDelta: 18,
            npcEmotion: 'happy',
            culturalNoteTitle: 'Khép lại lịch sự',
            culturalNoteBody: 'Đảm bảo thiện cảm tốt đẹp khi kết thúc.',
          },
          {
            id: `${langKey}-t4-c`,
            choiceCode: 'C',
            colorTheme: 'amber',
            label: 'Phương án C · Tri ân sự thấu hiểu và khẳng định cam kết',
            responseText: isJp
              ? 'こちらこそ、温かいご配慮に心より感謝申し上げます。今後ともどうぞよろしくお願いいたします。'
              : isCn
                ? '衷心感谢您的包容与指点！跟您交流收获满满，期待我们后续合作圆满成功！'
                : 'Thank you so much for your flexibility and guidance. It is a privilege collaborating with you.',
            vietnameseSubtext:
              'Chân thành tri ân sự thấu hiểu của đối phương và khẳng định niềm vui hợp tác.',
            clarityDelta: 24,
            vibeDelta: 30,
            npcEmotion: 'impressed',
            culturalNoteTitle: 'Phong thái giao tiếp liên văn hóa chuẩn mực',
            culturalNoteBody:
              'Một lời kết ấm áp, khiêm nhường và trân trọng mối quan hệ lâu dài.',
          },
        ],
      },
    ],
  };
}

export function QuestStudioModal({
  open,
  onClose,
  onSaveDraft,
}: {
  open: boolean;
  onClose: () => void;
  onSaveDraft?: (draft: GeneratedCampaignDraft) => void;
}) {
  const router = useRouter();
  const [topic, setTopic] = useState(PRESET_TOPICS[0].topic);
  const [lang, setLang] = useState<StudioLanguageKey>('fr');
  const [difficulty, setDifficulty] = useState<Difficulty>('Khó nhằn');
  const [activeTurn, setActiveTurn] = useState<number>(1);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [genMode, setGenMode] = useState<'llm' | 'offline'>('offline');
  const [publishing, setPublishing] = useState(false);
  const [publishedShare, setPublishedShare] = useState<{
    id: string;
    url: string;
  } | null>(null);
  const [studioNotice, setStudioNotice] = useState<{
    tone: 'info' | 'warning';
    message: string;
  } | null>(null);

  const [draft, setDraft] = useState<GeneratedCampaignDraft>(() =>
    generateDeterministicQuest(PRESET_TOPICS[0].topic, 'fr', 'Khó nhằn'),
  );

  const runAiGenerator = async (
    nextTopic = topic,
    nextLang = lang,
    nextDiff = difficulty,
  ) => {
    const cleanTopic = nextTopic.trim() || PRESET_TOPICS[0].topic;
    const autoLang = detectLanguageFromTopic(cleanTopic, nextLang);
    setLang(autoLang);
    setGeneratingAi(true);
    setStudioNotice(null);
    setPublishedShare(null);
    setSavedNotice(false);

    const fallbackDraft = generateDeterministicQuest(cleanTopic, autoLang, nextDiff);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch('/api/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          action: 'generate',
          topic: cleanTopic,
          languageKey: autoLang,
          difficulty: nextDiff,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          draft?: Partial<GeneratedCampaignDraft>;
          mode?: string;
        };
        const d = data.draft;
        if (d && Array.isArray(d.turns) && d.turns.length > 0) {
          const meta = LANGUAGE_META[autoLang];
          const hydrated: GeneratedCampaignDraft = {
            ...fallbackDraft,
            ...d,
            id: d.id || `ai-${autoLang}-${Date.now()}`,
            topic: d.topic || cleanTopic,
            languageKey: autoLang,
            languageCode: d.languageCode || meta.code,
            languageLabel: d.languageLabel || meta.label,
            facultyLabel: d.facultyLabel || meta.faculty,
            difficulty: nextDiff,
            npcName: d.npcName || meta.defaultNpc,
            npcRole: d.npcRole || meta.defaultRole,
            turns: d.turns.slice(0, 4).map((t, idx) => ({
              ...fallbackDraft.turns[idx],
              ...t,
              turnNumber: idx + 1,
            })) as GeneratedCampaignDraft['turns'],
          };
          setDraft(hydrated);
          setActiveTurn(1);
          setSelectedCardId(hydrated.turns[0].cards[2].id);
          setGenMode(data.mode === 'llm' ? 'llm' : 'offline');
          setStudioNotice({
            tone: 'info',
            message: 'Đã tạo kịch bản 4 lượt trực tiếp bằng AI LLM (Cloudflare Edge).',
          });
          return;
        }
      }

      setDraft(fallbackDraft);
      setActiveTurn(1);
      setSelectedCardId(fallbackDraft.turns[0].cards[2].id);
      setGenMode('offline');
      setStudioNotice({
        tone: 'warning',
        message: 'AI LLM đang tạm bận hoặc offline — đã tự động sinh kịch bản từ bộ mẫu chuẩn Festival.',
      });
    } catch {
      setDraft(fallbackDraft);
      setActiveTurn(1);
      setSelectedCardId(fallbackDraft.turns[0].cards[2].id);
      setGenMode('offline');
      setStudioNotice({
        tone: 'warning',
        message: 'Chưa kết nối máy chủ AI — đã sinh kịch bản chuẩn Festival ở chế độ Offline.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      setGeneratingAi(false);
    }
  };

  const applyOfflineDraft = (
    nextTopic = topic,
    nextLang = lang,
    nextDiff = difficulty,
  ) => {
    const generated = generateDeterministicQuest(nextTopic, nextLang, nextDiff);
    setDraft(generated);
    setActiveTurn(1);
    setSelectedCardId(generated.turns[0].cards[2].id);
    setGenMode('offline');
    setPublishedShare(null);
    setSavedNotice(false);
    setStudioNotice(null);
  };

  const applyPreset = (p: PresetTopic) => {
    setTopic(p.topic);
    setLang(p.lang);
    setDifficulty(p.difficulty);
    applyOfflineDraft(p.topic, p.lang, p.difficulty);
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setCopiedJson(false);
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tohe-studio-${draft.languageKey}-4turns.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToBank = () => {
    onSaveDraft?.(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handlePlayNow = () => {
    const playId = publishedShare?.id ?? (draft.id || `studio-${draft.languageKey}-${Date.now()}`);
    const normalized = normalizeCustomQuestToCampaign(draft, playId, {
      title: draft.topic,
      languageKey: draft.languageKey,
    });
    const payloadToStore = normalized ?? draft;
    try {
      window.sessionStorage.setItem(
        `${CUSTOM_QUEST_STORAGE_PREFIX}${playId}`,
        JSON.stringify(payloadToStore),
      );
    } catch {}
    if (normalized) {
      registerCustomCampaign(normalized);
    }
    onClose();
    router.push(`/play/custom?id=${encodeURIComponent(playId)}`);
  };

  const handlePublishQr = async () => {
    setPublishing(true);
    setStudioNotice(null);
    const normalized = normalizeCustomQuestToCampaign(draft, draft.id || `quest-${Date.now()}`, {
      title: draft.topic,
      languageKey: draft.languageKey,
    });
    const payload = normalized ?? draft;

    try {
      const res = await fetch('/api/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          title: draft.topic,
          languageKey: draft.languageKey,
          payload,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { id?: string; shareUrl?: string };
      if (!data.id) throw new Error('Missing quest id');

      const shareId = data.id;
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const absoluteUrl = `${origin}/play/custom?id=${encodeURIComponent(shareId)}`;

      try {
        window.sessionStorage.setItem(
          `${CUSTOM_QUEST_STORAGE_PREFIX}${shareId}`,
          JSON.stringify(normalized ? { ...normalized, id: shareId, landmarkId: shareId } : payload),
        );
      } catch {}

      setPublishedShare({ id: shareId, url: absoluteUrl });
      setStudioNotice({
        tone: 'info',
        message: `Đã xuất bản kịch bản mã ${shareId} lên Cloudflare D1! Cả lớp có thể quét mã QR để chơi ngay.`,
      });
    } catch {
      setStudioNotice({
        tone: 'warning',
        message:
          'Xuất bản QR lên D1 cần kết nối máy chủ Cloudflare. Bạn vẫn có thể bấm “Chơi thử ngay” hoặc “Tải .json” ở chế độ Offline.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const copyShareUrl = async () => {
    if (!publishedShare) return;
    try {
      await navigator.clipboard.writeText(publishedShare.url);
      setCopiedShareUrl(true);
      window.setTimeout(() => setCopiedShareUrl(false), 2000);
    } catch {
      setCopiedShareUrl(false);
    }
  };

  const currentTurn =
    draft.turns.find((t) => t.turnNumber === activeTurn) ?? draft.turns[0];

  const inspectedCard =
    currentTurn.cards.find((c) => c.id === selectedCardId) ??
    currentTurn.cards[2];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="max-w-3xl"
      title="Soạn kịch bản hội thoại — Tò He"
    >
      <div className="space-y-4 text-[#0F172A]">
        {/* Compact preset chips */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_TOPICS.map((p) => {
            const active = topic === p.topic;
            return (
              <button
                key={p.topic}
                type="button"
                onClick={() => applyPreset(p)}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition',
                  active
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                    : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A] hover:border-[#94A3B8]',
                )}
              >
                {p.tag}
              </button>
            );
          })}
        </div>

        {/* Compact inline form */}
        <div className="grid gap-2.5 rounded-xl border border-[#E2DFD5] bg-white p-3.5 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Chủ đề tình huống
            </label>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="border-[#E2DFD5] bg-white text-sm text-[#0F172A]"
              placeholder="Nhập chủ đề..."
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Ngôn ngữ
            </label>
            <Select
              value={lang}
              className="border-[#E2DFD5] bg-white text-sm text-[#0F172A]"
              onChange={(e) => {
                const nextLang = e.target.value as StudioLanguageKey;
                setLang(nextLang);
                applyOfflineDraft(topic, nextLang, difficulty);
              }}
            >
              <option value="fr">FR · Pháp</option>
              <option value="kr">KR · Hàn</option>
              <option value="jp">JP · Nhật</option>
              <option value="en">EN · Anh</option>
              <option value="cn">CN · Trung</option>
              <option value="ru">RU · Nga</option>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Mức độ
            </label>
            <Select
              value={difficulty}
              className="border-[#E2DFD5] bg-white text-sm text-[#0F172A]"
              onChange={(e) => {
                const nextDiff = e.target.value as Difficulty;
                setDifficulty(nextDiff);
                applyOfflineDraft(topic, lang, nextDiff);
              }}
            >
              <option value="Dễ thở">Cơ bản</option>
              <option value="Khó nhằn">Trung cấp</option>
              <option value="Ác mộng Văn hóa">Nâng cao</option>
            </Select>
          </div>
          <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="font-mono text-[11px] font-semibold text-[#475569]">
              Nguồn kịch bản:{' '}
              <strong className={genMode === 'llm' ? 'text-[#059669]' : 'text-[#1D4ED8]'}>
                {genMode === 'llm' ? 'AI LLM (Cloudflare Edge)' : 'Mẫu chuẩn Offline (<5ms)'}
              </strong>
            </span>
            <Button
              variant="primary"
              disabled={generatingAi}
              className="min-h-10 gap-1.5 px-4 py-2 text-xs"
              onClick={() => void runAiGenerator(topic, lang, difficulty)}
            >
              {generatingAi ? (
                <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Sparkles className="size-3.5" aria-hidden="true" />
              )}
              <span>{generatingAi ? 'Đang tạo kịch bản AI...' : 'Tạo kịch bản bằng AI'}</span>
            </Button>
          </div>
        </div>

        {studioNotice && (
          <div
            role="status"
            className={cn(
              'rounded-xl border px-3.5 py-2 text-xs font-medium',
              studioNotice.tone === 'info'
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
            )}
          >
            {studioNotice.message}
          </div>
        )}

        {/* Compact Preview */}
        <div className="space-y-3 rounded-xl border border-[#E2DFD5] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 font-mono text-xs font-bold text-[#1D4ED8]">
                  {draft.languageCode}
                </span>
                <h3 className="truncate text-sm font-bold text-[#0F172A] sm:text-base">
                  {draft.topic}
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-[#475569]">
                NPC: <strong className="text-[#0F172A]">{draft.npcName}</strong> · {draft.facultyLabel}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant="tohe"
                className="min-h-9 gap-1.5 px-3 py-1 text-xs"
                onClick={handlePlayNow}
              >
                <Play className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Chơi thử ngay</span>
              </Button>
              <Button
                variant="primary"
                disabled={publishing}
                className="min-h-9 gap-1.5 px-3 py-1 text-xs"
                onClick={() => void handlePublishQr()}
              >
                {publishing ? (
                  <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <QrCode className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{publishing ? 'Đang xuất bản...' : 'Xuất bản & Lấy mã QR cho lớp'}</span>
              </Button>
              <Button variant="outline" className="min-h-9 px-2.5 py-1 text-xs" onClick={copyJson}>
                {copiedJson ? <Check className="size-3.5 text-[#059669]" /> : <ClipboardCopy className="size-3.5" />}
                <span>{copiedJson ? 'Đã chép' : 'Copy JSON'}</span>
              </Button>
              <Button variant="outline" className="min-h-9 px-2.5 py-1 text-xs" onClick={downloadJson}>
                <Download className="size-3.5" />
                <span>Tải .json</span>
              </Button>
              {onSaveDraft && (
                <Button variant="secondary" className="min-h-9 px-2.5 py-1 text-xs" onClick={handleSaveToBank}>
                  {savedNotice ? <Check className="size-3.5" /> : <BookOpen className="size-3.5" />}
                  <span>{savedNotice ? 'Đã lưu' : 'Lưu mẫu'}</span>
                </Button>
              )}
            </div>
          </div>

          {publishedShare && (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5 sm:flex-row">
              <StudioQrMatrix value={publishedShare.url} size={128} />
              <div className="min-w-0 flex-1 space-y-2 text-xs">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#065F46]">
                  Mã QR Lớp học · ID: {publishedShare.id}
                </p>
                <p className="break-all rounded-lg border border-[#A7F3D0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#0F172A]">
                  {publishedShare.url}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="min-h-8 rounded-lg px-2.5 py-1 text-xs"
                    onClick={() => void copyShareUrl()}
                  >
                    {copiedShareUrl ? (
                      <Check className="size-3.5 text-[#059669]" aria-hidden="true" />
                    ) : (
                      <ClipboardCopy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedShareUrl ? 'Đã sao chép link' : 'Chép link lớp'}</span>
                  </Button>
                  <a
                    href={publishedShare.url}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-btn min-h-8 gap-1.5 rounded-lg border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                  >
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Mở trang chơi</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 4-Turn Switcher */}
          <div className="grid grid-cols-4 gap-1.5">
            {draft.turns.map((t) => {
              const isSelected = t.turnNumber === activeTurn;
              return (
                <button
                  key={t.turnNumber}
                  type="button"
                  onClick={() => {
                    setActiveTurn(t.turnNumber);
                    setSelectedCardId(t.cards[2].id);
                  }}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2.5 py-1.5 text-left transition',
                    isSelected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A] hover:border-[#94A3B8]',
                  )}
                >
                  <p className={cn('font-mono text-[11px] font-bold', isSelected ? 'text-white/80' : 'text-[#1D4ED8]')}>
                    Lượt {t.turnNumber}/4
                  </p>
                  <p className="truncate text-xs font-semibold">
                    {t.phaseTitle.replace(/^Lượt 0\d · /, '')}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Turn Dialogue & Choices */}
          <div className="space-y-3 rounded-xl bg-[#F7F5EE] p-3.5">
            <div className="rounded-lg border border-[#E2DFD5] bg-white p-3">
              <p className="text-xs font-bold text-[#1D4ED8]">{currentTurn.speakerName}:</p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                &ldquo;<LangText lang={draft.languageKey}>{currentTurn.npcLine}</LangText>&rdquo;
              </p>
              <p className="mt-0.5 text-xs text-[#475569]">{currentTurn.npcTranslation}</p>
              <p className="mt-2 border-t border-[#E2DFD5] pt-2 text-xs text-[#9F1239]">
                <strong>Bẫy:</strong> {currentTurn.trapName} — {currentTurn.culturalTrapRubric}
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {currentTurn.cards.map((card) => {
                const isCardActive = inspectedCard.id === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedCardId(card.id)}
                    className={cn(
                      'flex cursor-pointer flex-col justify-between rounded-lg border bg-white p-2.5 text-left transition',
                      isCardActive ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20' : 'border-[#E2DFD5] hover:border-[#94A3B8]',
                    )}
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                        [{card.choiceCode}] {card.label}
                      </span>
                      <p className="mt-1 text-xs font-semibold leading-snug text-[#0F172A]">
                        &ldquo;<LangText lang={draft.languageKey}>{card.responseText}</LangText>&rdquo;
                      </p>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-[#E2DFD5] pt-1.5 font-mono text-[11px] font-semibold tabular-nums">
                      <span className={card.clarityDelta >= 0 ? 'text-[#1D4ED8]' : 'text-[#E11D48]'}>
                        Rõ: {card.clarityDelta >= 0 ? '+' : ''}{card.clarityDelta}
                      </span>
                      <span className={card.vibeDelta >= 0 ? 'text-[#059669]' : 'text-[#E11D48]'}>
                        Tinh tế: {card.vibeDelta >= 0 ? '+' : ''}{card.vibeDelta}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="rounded-lg border border-[#1D4ED8]/25 bg-white px-3 py-2 text-xs text-[#334155]">
              <strong className="text-[#1D4ED8]">Giải thích ({inspectedCard.choiceCode}):</strong>{' '}
              {inspectedCard.culturalNoteBody}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
