import { ULIS_FACULTY_TRACKS, type FacultyTrackId } from '@/data/ulisMultilangData';
import type { GameLangId } from '@/game/data/lexicon';
import { buildGameShareUrl } from '@/lib/routes';
import { SITE_CONFIG } from '@/lib/siteConfig';

/**
 * Tò He — Thử thách Sắc thái Hằng ngày (Daily Nuance Challenge).
 * - Tính toán tất định theo ngày giờ Việt Nam (Asia/Ho_Chi_Minh), đếm từ 2026-11-15 (#1).
 * - Xoay vòng qua 6 khoa ngoại ngữ Festival (EN → KR → JP → FR → CN → RU).
 * - Lưu chuỗi ngày & kỷ lục vào localStorage (`tohe-daily-v1`).
 */

const DAILY_EPOCH_UTC = Date.UTC(2026, 10, 15); // 2026-11-15 -> #1
const DAY_MS = 86_400_000;
const DAILY_STORAGE_KEY = 'tohe-daily-v1';

export const FACULTY_SHORT_NAME: Record<FacultyTrackId, string> = {
  en: 'Khoa Anh',
  kr: 'Khoa Hàn',
  jp: 'Khoa Nhật',
  fr: 'Khoa Pháp',
  cn: 'Khoa Trung',
  ru: 'Khoa Nga',
};

export interface DailyChallengeSpec {
  dateKey: string;
  challengeNumber: number;
  trackId: FacultyTrackId;
  mode: 'ladder';
  puzzleIndex: number;
  puzzleId: string;
  puzzleTitle: string;
  facultyShortName: string;
}

export interface DailyCompletionRecord {
  dateKey: string;
  challengeNumber: number;
  trackId: FacultyTrackId;
  puzzleId: string;
  elapsedSec: number;
  attempts: number;
  perfectFirstTry: boolean;
  completedAt: number;
}

export interface DailyProgressState {
  streak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  history: Record<string, DailyCompletionRecord>;
}

const DEFAULT_DAILY_PROGRESS: DailyProgressState = Object.freeze({
  streak: 0,
  bestStreak: 0,
  lastCompletedDate: null,
  history: {},
});

function parseDateKeyUtcMs(dateKey: string): number {
  const parts = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return DAILY_EPOCH_UTC;
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

export function getVietnamDateKey(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to fixed UTC+7 offset below
  }
  const vn = new Date(date.getTime() + 7 * 3600_000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeForDate(dateKey: string): DailyChallengeSpec {
  const utcMs = parseDateKeyUtcMs(dateKey);
  const dayIndex = Math.max(0, Math.floor((utcMs - DAILY_EPOCH_UTC) / DAY_MS));
  const challengeNumber = dayIndex + 1;
  const track = ULIS_FACULTY_TRACKS[dayIndex % ULIS_FACULTY_TRACKS.length] ?? ULIS_FACULTY_TRACKS[0];
  const cycle = Math.floor(dayIndex / ULIS_FACULTY_TRACKS.length);
  const puzzleIndex = track.ladders.length > 0 ? cycle % track.ladders.length : 0;
  const puzzle = track.ladders[puzzleIndex] ?? track.ladders[0];

  return {
    dateKey,
    challengeNumber,
    trackId: track.id,
    mode: 'ladder',
    puzzleIndex,
    puzzleId: puzzle?.id ?? 'ladder-04',
    puzzleTitle: puzzle?.title ?? 'Thang sắc thái CEFR A2→C2',
    facultyShortName: FACULTY_SHORT_NAME[track.id] ?? track.shortLabel,
  };
}

let cachedTodayKey = '';
let cachedTodaySpec: DailyChallengeSpec | null = null;

export function getTodayDailyChallengeSnapshot(): DailyChallengeSpec {
  const key = getVietnamDateKey();
  if (!cachedTodaySpec || cachedTodayKey !== key) {
    cachedTodayKey = key;
    cachedTodaySpec = getDailyChallengeForDate(key);
  }
  return cachedTodaySpec;
}

export function getServerDailyChallengeSnapshot(): DailyChallengeSpec | null {
  return null;
}

export function subscribeDailyClock(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onFocus = () => {
    const nextKey = getVietnamDateKey();
    if (nextKey !== cachedTodayKey) listener();
  };
  window.addEventListener('focus', onFocus);
  return () => window.removeEventListener('focus', onFocus);
}

/* ==================== localStorage external store ==================== */

let cachedRawProgress: string | null | undefined;
let cachedParsedProgress: DailyProgressState = DEFAULT_DAILY_PROGRESS;
const dailyListeners = new Set<() => void>();

function parseDailyProgress(raw: string | null): DailyProgressState {
  if (!raw) return DEFAULT_DAILY_PROGRESS;
  try {
    const parsed = JSON.parse(raw) as Partial<DailyProgressState>;
    const history: Record<string, DailyCompletionRecord> = {};
    if (parsed.history && typeof parsed.history === 'object') {
      for (const [k, v] of Object.entries(parsed.history)) {
        if (v && typeof v === 'object' && typeof v.dateKey === 'string' && typeof v.puzzleId === 'string') {
          history[k] = {
            dateKey: v.dateKey,
            challengeNumber: typeof v.challengeNumber === 'number' ? v.challengeNumber : 1,
            trackId: v.trackId,
            puzzleId: v.puzzleId,
            elapsedSec: typeof v.elapsedSec === 'number' ? Math.max(1, Math.round(v.elapsedSec)) : 0,
            attempts: typeof v.attempts === 'number' ? Math.max(1, Math.round(v.attempts)) : 1,
            perfectFirstTry: v.perfectFirstTry === true,
            completedAt: typeof v.completedAt === 'number' ? v.completedAt : Date.now(),
          };
        }
      }
    }
    return {
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? Math.max(0, parsed.streak) : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
          ? Math.max(0, parsed.bestStreak)
          : 0,
      lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
      history,
    };
  } catch {
    return DEFAULT_DAILY_PROGRESS;
  }
}

export function getDailyProgressSnapshot(): DailyProgressState {
  if (typeof window === 'undefined') return DEFAULT_DAILY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (raw !== cachedRawProgress) {
      cachedRawProgress = raw;
      cachedParsedProgress = parseDailyProgress(raw);
    }
    return cachedParsedProgress;
  } catch {
    return DEFAULT_DAILY_PROGRESS;
  }
}

export function getServerDailyProgressSnapshot(): DailyProgressState {
  return DEFAULT_DAILY_PROGRESS;
}

export function subscribeDailyProgress(listener: () => void): () => void {
  dailyListeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      dailyListeners.delete(listener);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === DAILY_STORAGE_KEY) {
      cachedRawProgress = undefined;
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    dailyListeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getPreviousDateKey(dateKey: string): string {
  const prevMs = parseDateKeyUtcMs(dateKey) - DAY_MS;
  const d = new Date(prevMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function recordDailyCompletion(
  spec: DailyChallengeSpec,
  payload: { elapsedSec: number; attempts: number },
): DailyProgressState {
  const current = getDailyProgressSnapshot();
  const existingToday = current.history[spec.dateKey];
  if (existingToday) {
    return current;
  }

  const yesterdayKey = getPreviousDateKey(spec.dateKey);
  const nextStreak = current.lastCompletedDate === yesterdayKey ? current.streak + 1 : 1;
  const nextBest = Math.max(current.bestStreak, nextStreak);
  const elapsedSec = Math.max(1, Math.round(payload.elapsedSec));
  const attempts = Math.max(1, Math.round(payload.attempts));

  const record: DailyCompletionRecord = {
    dateKey: spec.dateKey,
    challengeNumber: spec.challengeNumber,
    trackId: spec.trackId,
    puzzleId: spec.puzzleId,
    elapsedSec,
    attempts,
    perfectFirstTry: attempts <= 1,
    completedAt: Date.now(),
  };

  const nextState: DailyProgressState = {
    streak: nextStreak,
    bestStreak: nextBest,
    lastCompletedDate: spec.dateKey,
    history: {
      ...current.history,
      [spec.dateKey]: record,
    },
  };

  try {
    const serialized = JSON.stringify(nextState);
    cachedRawProgress = serialized;
    cachedParsedProgress = nextState;
    window.localStorage.setItem(DAILY_STORAGE_KEY, serialized);
  } catch {
    cachedParsedProgress = nextState;
  }
  dailyListeners.forEach((listener) => listener());
  return nextState;
}

interface DailyShareCopy {
  challenge: (num: number) => string;
  perfect: string;
  streak: (days: number) => string;
  cta: string;
  tracks: Record<FacultyTrackId, string>;
}

const DAILY_SHARE_COPY: Record<GameLangId, DailyShareCopy> = {
  en: {
    challenge: (n) => `Daily Nuance #${n}`,
    perfect: '5/5 perfect',
    streak: (d) => `${d}d streak`,
    cta: 'Try today’s craft challenge:',
    tracks: { en: 'English', kr: 'Korean', jp: 'Japanese', fr: 'French', cn: 'Chinese', ru: 'Russian' },
  },
  kr: {
    challenge: (n) => `오늘의 뉘앙스 #${n}`,
    perfect: '5/5 완주',
    streak: (d) => `${d}일 연속`,
    cta: '오늘의 도전에 참여해 보세요:',
    tracks: { en: '영어', kr: '한국어', jp: '일본어', fr: '프랑스어', cn: '중국어', ru: '러시아어' },
  },
  jp: {
    challenge: (n) => `今日のニュアンス #${n}`,
    perfect: '5/5 正解',
    streak: (d) => `${d}日連続`,
    cta: '今日のクラフトに挑戦：',
    tracks: { en: '英語', kr: '韓国語', jp: '日本語', fr: 'フランス語', cn: '中国語', ru: 'ロシア語' },
  },
  fr: {
    challenge: (n) => `Nuance du jour #${n}`,
    perfect: '5/5 parfait',
    streak: (d) => `Série de ${d} j`,
    cta: 'Essaie le défi du jour :',
    tracks: { en: 'Anglais', kr: 'Coréen', jp: 'Japonais', fr: 'Français', cn: 'Chinois', ru: 'Russe' },
  },
  cn: {
    challenge: (n) => `每日语感 #${n}`,
    perfect: '5/5 全对',
    streak: (d) => `连续${d}天`,
    cta: '来挑战今日面人：',
    tracks: { en: '英语', kr: '韩语', jp: '日语', fr: '法语', cn: '中文', ru: '俄语' },
  },
  ru: {
    challenge: (n) => `Нюанс дня #${n}`,
    perfect: '5/5 точно',
    streak: (d) => `Серия ${d} дн.`,
    cta: 'Попробуй задание дня:',
    tracks: { en: 'Английский', kr: 'Корейский', jp: 'Японский', fr: 'Французский', cn: 'Китайский', ru: 'Русский' },
  },
  vi: {
    challenge: (n) => `Sắc thái #${n}`,
    perfect: '5/5 chuẩn',
    streak: (d) => `Chuỗi ${d} ngày`,
    cta: 'Thử nặn sắc thái tại:',
    tracks: FACULTY_SHORT_NAME,
  },
};

export function buildDailyShareText(
  spec: DailyChallengeSpec,
  record?: DailyCompletionRecord,
  streak?: number,
  lang: GameLangId = 'vi',
): string {
  const copy = DAILY_SHARE_COPY[lang] ?? DAILY_SHARE_COPY.en;
  const trackLabel = copy.tracks[spec.trackId] ?? spec.facultyShortName;
  const timingPart = record ? ` · ${record.elapsedSec}s` : '';
  const streakPart = streak && streak > 1 ? ` · ${copy.streak(streak)}` : '';
  const shareUrl = buildGameShareUrl(SITE_CONFIG.url, { mode: 'daily', lang });
  const line1 = `${SITE_CONFIG.name} · ${copy.challenge(spec.challengeNumber)} · ${trackLabel}`;
  const line2 = `[A2][B1][B2][C1][C2] · ${copy.perfect}${timingPart}${streakPart}`;
  const line3 = `${copy.cta} ${shareUrl}`;
  return `${line1}\n${line2}\n${line3}`;
}
