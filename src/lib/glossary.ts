/**
 * Tò He — Bộ thuật ngữ ngôn ngữ học (glossary) + RichText chip giải thích.
 *
 * Mục tiêu "game tự giải thích": mọi khái niệm học thuật (register, thể diện,
 * lớp đệm…) xuất hiện trong UI đều bấm được để xem giải thích 1 câu + ví dụ
 * lấy ngay từ dữ liệu trong app. Giám khảo/người mới không cần đọc tài liệu.
 */

export interface GlossaryEntry {
  /** Từ khóa ngắn hiển thị trên chip. */
  term: string;
  /** Các biến thể chữ thường để nhận dạng trong câu. */
  patterns: string[];
  /** Giải thích 1–2 câu, ngữ điệu thân thiện. */
  meaning: string;
  /** Ví dụ lấy từ chính gameplay/data của app. */
  example: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'Ngữ dụng',
    patterns: ['ngữ dụng', 'pragmatic'],
    meaning:
      'Nói ĐÚNG từ chưa đủ — phải đúng hoàn cảnh, quan hệ và mục đích. Đây là "kỹ năng vô hình" mà ai học ngoại ngữ đều vấp.',
    example:
      'Muốn thầy cô cho xin ý kiến: "Could I have a quick word with you?" vẫn hơn "I need to talk to you".',
  },
  {
    term: 'Độ trang trọng',
    patterns: ['độ trang trọng', 'register', 'sắc thái'],
    meaning:
      'Thang thân mật → trang trọng của cùng một ý. Chọn sai bậc không sai ngữ pháp, nhưng khiến người nghe thấy "lộn xộn văn hóa".',
    example:
      'tell (A2 — nói với bạn) → notify (B2 — công việc) → apprise (C2 — thư tín trang trọng).',
  },
  {
    term: 'Thể diện',
    patterns: ['thể diện', 'face', 'giữ mặt'],
    meaning:
      'Vẻ mặt và vị thế của người nghe. Trực diện phê bình/từ chối mà không có lớp đệm = làm người nghe "mất mặt" dù bạn đúng.',
    example:
      '"Your idea is wrong" → "I see your point — what if we also tested a smaller survey first?".',
  },
  {
    term: 'Lớp đệm lịch sự',
    patterns: ['lớp đệm', 'cushion', 'đệm giao tiếp'],
    meaning:
      'Cụm mở lời làm mềm câu nói trước khi vào ý chính — "phanh" giúp người nghe không bị bất ngờ.',
    example: '"Sumimasen…" (JP) · "Chotto…" (JP) · "Could we perhaps…" (EN) · "Xin phép…" (VN).',
  },
  {
    term: 'Kính ngữ',
    patterns: ['kính ngữ', 'keigo', 'banmal'],
    meaning:
      'Hệ thống tôn trọng riêng của tiếng Hàn/Nhật: cùng một câu, chọn dạng động từ theo tuổi & vai trò người nghe.',
      example: 'Hàn: 반말 (Banmal — bạn bè) vs 합니다체 (trang trọng) — sai cặp là mất điểm ngữ dụng ngay.',
  },
  {
    term: 'Collocation',
    patterns: ['collocation', 'kết hợp từ'],
    meaning:
      'Từ đi cùng nhau theo thói quen của người bản xứ — học vẹt từng từ một sẽ ghép sai cặp.',
    example: '"make a decision" (đúng) chứ không phải "do a decision".',
  },
  {
    term: 'Bẫy văn hóa',
    patterns: ['bẫy văn hóa', 'trap', 'bẫy ngữ dụng'],
    meaning:
      'Tình huống nói đúng ngữ pháp nhưng lệch văn hóa — bị "sập bẫy" mà không hề hay biết. Mỗi lượt hội thoại trong Tò He là 1 bẫy.',
    example:
      'Mỉm cười im lặng khi được tặng quà (VN) là lịch sự — với đồng nghiệp Mỹ lại thành cold shoulder.',
  },
  {
    term: 'CEFR',
    patterns: ['cefr', 'a2', 'c2'],
    meaning:
      'Khung tham chiếu trình độ châu Âu: A2 (cơ bản) → B1/B2 (trung cấp) → C1/C2 (thuần thục). Tò He xếp từ theo đúng bậc này.',
    example: 'Bậc C2 là từ học thuật/chuyên ngành — dùng trong chat bạn bè thì nghe gượng và xa cách.',
  },
  {
    term: 'Từ đa nghĩa',
    patterns: ['đa nghĩa', 'polysemy', 'tri-context'],
    meaning:
      'Một từ, nhiều nghĩa theo lĩnh vực đời sống — biết 3 ngữ cảnh của 1 từ thay vì học 3 từ riêng lẻ.',
    example: '「気」(ki — JP): cảm giác · ý định · không khí — đúng cả 3 câu mới là thật sự hiểu.',
  },
];

/** Regex nhận dạng mọi pattern của glossary trong một chuỗi (không phân biệt hoa/thường). */
export function buildGlossaryRegex(): RegExp | null {
  if (GLOSSARY.length === 0) return null;
  const escaped = GLOSSARY.flatMap((entry) =>
    entry.patterns.map((pattern) => pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
  ).sort((a, b) => b.length - a.length);
  return new RegExp(`(${escaped.join('|')})`, 'gi');
}

export const GLOSSARY_REGEX = buildGlossaryRegex();

export function findEntryByMatch(match: string): GlossaryEntry | undefined {
  const lower = match.toLowerCase();
  return GLOSSARY.find((entry) => entry.patterns.some((pattern) => pattern === lower));
}
