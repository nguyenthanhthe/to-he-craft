import type { UiLang } from './studioI18n';

export type FeedbackRole = 'international' | 'ulis' | 'visitor';

export interface FeedbackEntry {
  id: string;
  createdAt: string;
  lang: UiLang;
  role: FeedbackRole;
  recalledTwoDetails: boolean;
  surpriseAnswer: string;
  giftAnswer: string;
}

export const FEEDBACK_STORAGE_KEY = 'tohe_studio_feedback_v1';
export const MAX_FEEDBACK_ENTRIES = 60;

export const FEEDBACK_QUESTIONS = {
  q1: {
    vi: 'Sau lượt nặn vừa rồi, chi tiết nào về cách làm tò he khiến bạn bất ngờ hoặc muốn kể lại với bạn bè nhất?',
    en: 'After sculpting your figurine, which detail about how tò he is made surprised you most or would you share with a friend?',
  },
  q2: {
    vi: 'Nếu được cầm trên tay một chú tò he thật làm từ bột gạo, bạn muốn nặn hình gì để tặng ai và vì sao?',
    en: 'If you held real rice-dough tò he in your hands, what figure would you sculpt, who would you gift it to, and why?',
  },
} as const;

export function loadFeedbackEntries(storage?: Pick<Storage, 'getItem'>): FeedbackEntry[] {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = target?.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FeedbackEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.createdAt === 'string' &&
        (item.lang === 'vi' || item.lang === 'en' || item.lang === 'ja' || item.lang === 'ko' || item.lang === 'zh' || item.lang === 'fr') &&
        (item.role === 'international' || item.role === 'ulis' || item.role === 'visitor') &&
        typeof item.recalledTwoDetails === 'boolean' &&
        typeof item.surpriseAnswer === 'string' &&
        typeof item.giftAnswer === 'string',
    );
  } catch {
    return [];
  }
}

export function saveFeedbackEntry(
  input: Omit<FeedbackEntry, 'id' | 'createdAt'>,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): { ok: boolean; entries: FeedbackEntry[] } {
  const cleaned: FeedbackEntry = {
    id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    lang: input.lang,
    role: input.role,
    recalledTwoDetails: input.recalledTwoDetails,
    surpriseAnswer: input.surpriseAnswer.trim().slice(0, 400),
    giftAnswer: input.giftAnswer.trim().slice(0, 400),
  };

  if (!cleaned.surpriseAnswer && !cleaned.giftAnswer) {
    return { ok: false, entries: loadFeedbackEntries(storage) };
  }

  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!target) return { ok: false, entries: [] };
    const next = [cleaned, ...loadFeedbackEntries(target)].slice(0, MAX_FEEDBACK_ENTRIES);
    target.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    return { ok: true, entries: next };
  } catch {
    return { ok: false, entries: loadFeedbackEntries(storage) };
  }
}

export function serializeFeedbackReport(entries: readonly FeedbackEntry[]): string {
  const total = entries.length;
  const international = entries.filter((e) => e.role === 'international').length;
  const recalledTwo = entries.filter((e) => e.recalledTwoDetails).length;
  return JSON.stringify(
    {
      schema: 1,
      project: 'Tò He Studio — ULIS Innovation 2026',
      exportedAt: new Date().toISOString(),
      summary: {
        totalResponses: total,
        internationalRespondents: international,
        recalledTwoDetailsCount: recalledTwo,
        recalledTwoDetailsRate: total > 0 ? Number((recalledTwo / total).toFixed(2)) : 0,
      },
      responses: entries,
    },
    null,
    2,
  );
}
