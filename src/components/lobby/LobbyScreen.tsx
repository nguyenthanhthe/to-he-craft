'use client';

import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Bot,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  HelpCircle,
  Layers,
  MessageSquareHeart,
  PlusCircle,
  Radio,
  RotateCcw,
  Send,
  Share2,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { RichText } from '@/components/RichText';
import {
  ULIS_FACULTY_TRACKS,
  type FacultyTrackId,
} from '@/data/ulisMultilangData';
import {
  TOHE_FIGURINES,
  TOHE_HERO_ART,
  TOHE_PIGMENT_STEPS,
} from '@/lib/artCatalog';
import {
  ToHeArtifact,
  ToHeSealStamp,
  type ArtifactState,
} from '@/components/ToHeArtifact';
import {
  buildDailyShareText,
  getDailyProgressSnapshot,
  getServerDailyChallengeSnapshot,
  getServerDailyProgressSnapshot,
  getTodayDailyChallengeSnapshot,
  recordDailyCompletion,
  subscribeDailyClock,
  subscribeDailyProgress,
  type DailyChallengeSpec,
} from '@/lib/dailyChallenge';
import {
  getRoomSnapshot,
  getServerRoomSnapshot,
  reportRoomAttempt,
  subscribeRoom,
} from '@/lib/roomChannel';
import { SITE_CONFIG } from '@/lib/siteConfig';
import { speakInLanguage } from '@/lib/speech';
import { resolveQuestById, useGameStore } from '@/store/game-store';
import { anonCode, useProfileStore } from '@/store/profile-store';
import { QuestStudioModal } from '@/components/report/QuestStudioModal';
import { NuanceSculptorPanel } from '@/components/lobby/NuanceSculptorPanel';
import { Button, Input, Modal } from '@/components/ui';
import {
  playBambooSlide,
  playButtonPress,
  playSoftWarning,
  playSuccessChime,
  playTabSwitch,
  playThemeSelect,
  playTileTap,
  playToTeWhistle,
  playVictoryCelebration,
} from '@/lib/audioFeedback';
import {
  ToHeCarpIcon,
  ToHeDoughOrbitIcon,
  ToHeStickIcon,
} from '@/components/icons/ToHeAnimatedIcons';
import { cn } from '@/lib/utils';

type NuanceModeId = 'sculpt' | 'ladder' | 'grid' | 'tricontext';
type CefrLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

type FacultyTrack = (typeof ULIS_FACULTY_TRACKS)[number];
type TrackLadderPuzzle = FacultyTrack['ladders'][number];
type TrackNuanceWord = TrackLadderPuzzle['orderedWords'][number];
type TrackCollocationGroup =
  FacultyTrack['grids'][number]['groups'][number];

interface NuanceProgress {
  score: number;
  streak: number;
  solvedLadderIds: string[];
  solvedGridIds: string[];
  solvedTriIds: string[];
}

interface LiveFacultyStat {
  trackId: FacultyTrackId;
  code: string;
  sessions: number;
  avgScore: number;
  figurinesSculpted: number;
}

interface LiveTelemetrySummary {
  loaded: boolean;
  online: boolean;
  totalSessions: number;
  totalFeedback: number;
  faculties: Record<FacultyTrackId, LiveFacultyStat>;
}

const PROGRESS_STORAGE_KEY = 'nuance-game-progress-v1';
const TUTORIAL_DONE_KEY = 'tohe_tutorial_done';

const DEFAULT_PROGRESS: NuanceProgress = {
  score: 0,
  streak: 0,
  solvedLadderIds: [],
  solvedGridIds: [],
  solvedTriIds: [],
};

function createEmptyLiveTelemetry(): LiveTelemetrySummary {
  return {
    loaded: false,
    online: false,
    totalSessions: 0,
    totalFeedback: 0,
    faculties: {
      en: { trackId: 'en', code: 'EN', sessions: 0, avgScore: 0, figurinesSculpted: 0 },
      kr: { trackId: 'kr', code: 'KR', sessions: 0, avgScore: 0, figurinesSculpted: 0 },
      jp: { trackId: 'jp', code: 'JP', sessions: 0, avgScore: 0, figurinesSculpted: 0 },
      fr: { trackId: 'fr', code: 'FR', sessions: 0, avgScore: 0, figurinesSculpted: 0 },
      cn: { trackId: 'cn', code: 'CN', sessions: 0, avgScore: 0, figurinesSculpted: 0 },
      ru: { trackId: 'ru', code: 'RU', sessions: 0, avgScore: 0, figurinesSculpted: 0 },
    },
  };
}

function markTimerStart(ref: { current: number }): void {
  ref.current = Date.now();
}

function readElapsedMs(ref: { current: number }): number {
  const started = ref.current;
  if (!started) return 1000;
  return Math.max(1000, Date.now() - started);
}

function getClientAnonCode(): string {
  const profile = useProfileStore.getState().profile;
  return profile ? anonCode(profile.id) : 'SV-GUEST';
}

function mapFacultyToTrackId(raw: string): FacultyTrackId | null {
  const s = raw.trim().toLowerCase();
  if (s === 'en' || s.includes('anh')) return 'en';
  if (s === 'kr' || s.includes('hàn') || s.includes('han')) return 'kr';
  if (s === 'jp' || s.includes('nhật') || s.includes('nhat')) return 'jp';
  if (s === 'fr' || s.includes('pháp') || s.includes('phap')) return 'fr';
  if (s === 'cn' || s.includes('trung')) return 'cn';
  if (s === 'ru' || s.includes('nga')) return 'ru';
  return null;
}

function parseApprovedReviewIds(raw: unknown): Set<string> {
  const approved = new Set<string>();
  if (!raw || typeof raw !== 'object') return approved;
  const obj = raw as Record<string, unknown>;
  if (Array.isArray(obj.approvedIds)) {
    for (const id of obj.approvedIds) {
      if (typeof id === 'string' && id.trim()) approved.add(id.trim());
    }
  }
  if (obj.reviews && typeof obj.reviews === 'object' && !Array.isArray(obj.reviews)) {
    for (const [key, value] of Object.entries(obj.reviews as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const rec = value as Record<string, unknown>;
      const status = String(rec.status ?? rec.verdict ?? '').toLowerCase();
      const id = rec.itemId ?? rec.puzzleId ?? key;
      if (typeof id === 'string' && id.trim() && status === 'approved') {
        approved.add(id.trim());
      }
    }
  }
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(obj.reviews)
      ? obj.reviews
      : Array.isArray(obj.items)
        ? obj.items
        : [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const status = String(rec.status ?? rec.verdict ?? rec.decision ?? '').toLowerCase();
    const id = rec.itemId ?? rec.puzzleId ?? rec.targetId ?? rec.id;
    if (typeof id === 'string' && id.trim() && (status === 'approved' || status === 'verified' || rec.approved === true)) {
      approved.add(id.trim());
    }
  }
  return approved;
}

function parseLiveTelemetry(raw: unknown): LiveTelemetrySummary {
  const summary = createEmptyLiveTelemetry();
  summary.loaded = true;
  if (!raw || typeof raw !== 'object') return summary;
  summary.online = true;
  const obj = raw as Record<string, unknown>;

  const stats =
    obj.stats && typeof obj.stats === 'object'
      ? (obj.stats as Record<string, unknown>)
      : null;

  const logs = Array.isArray(obj.logs)
    ? obj.logs
    : Array.isArray(obj.recentSessions)
      ? obj.recentSessions
      : [];
  const feedbackRows = Array.isArray(obj.recentFeedback)
    ? obj.recentFeedback
    : Array.isArray(obj.feedback)
      ? obj.feedback
      : [];

  const totalMatchesCandidate =
    typeof obj.totalLiveSessions === 'number'
      ? obj.totalLiveSessions
      : typeof obj.completedCount === 'number'
        ? obj.completedCount
        : typeof obj.totalSessions === 'number'
          ? obj.totalSessions
          : typeof obj.totalMatches === 'number'
            ? obj.totalMatches
            : stats && typeof stats.totalMatches === 'number'
              ? stats.totalMatches
              : logs.length;

  const totalFeedbackCandidate =
    Array.isArray(obj.recentFeedback)
      ? obj.recentFeedback.length
      : typeof obj.totalFeedback === 'number'
        ? obj.totalFeedback
        : typeof obj.totalResponses === 'number'
          ? obj.totalResponses
          : stats && typeof stats.totalSurveyResponses === 'number'
            ? stats.totalSurveyResponses
            : feedbackRows.length;

  summary.totalSessions = Math.max(0, Math.round(totalMatchesCandidate || 0));
  summary.totalFeedback = Math.max(0, Math.round(totalFeedbackCandidate || 0));

  const boardList = Array.isArray(obj.facultyCup)
    ? obj.facultyCup
    : Array.isArray(obj.facultyBoard)
      ? obj.facultyBoard
      : Array.isArray(obj.faculties)
        ? obj.faculties
        : [];

  for (const row of boardList) {
    if (!row || typeof row !== 'object') continue;
    const rec = row as Record<string, unknown>;
    const trackId = mapFacultyToTrackId(String(rec.trackId ?? rec.faculty ?? rec.code ?? ''));
    if (!trackId) continue;
    const plays = Number(rec.sessions ?? rec.plays ?? rec.count ?? 0);
    const avgScore = Number(rec.avgScore ?? rec.score ?? 0);
    const sculpted = Number(rec.figurinesSculpted ?? 0);
    summary.faculties[trackId] = {
      trackId,
      code: summary.faculties[trackId].code,
      sessions: Number.isFinite(plays) ? Math.max(0, Math.round(plays)) : 0,
      avgScore: Number.isFinite(avgScore) ? Math.max(0, Math.round(avgScore)) : 0,
      figurinesSculpted: Number.isFinite(sculpted) ? Math.max(0, Math.round(sculpted)) : 0,
    };
  }

  if (boardList.length === 0 && logs.length > 0) {
    const agg: Record<FacultyTrackId, { plays: number; scoreSum: number }> = {
      en: { plays: 0, scoreSum: 0 },
      kr: { plays: 0, scoreSum: 0 },
      jp: { plays: 0, scoreSum: 0 },
      fr: { plays: 0, scoreSum: 0 },
      cn: { plays: 0, scoreSum: 0 },
      ru: { plays: 0, scoreSum: 0 },
    };
    for (const log of logs) {
      if (!log || typeof log !== 'object') continue;
      const rec = log as Record<string, unknown>;
      const trackId = mapFacultyToTrackId(String(rec.trackId ?? rec.faculty ?? ''));
      if (!trackId) continue;
      agg[trackId].plays += 1;
      agg[trackId].scoreSum += Number(rec.finalScore ?? rec.score ?? 0) || 0;
    }
    (Object.keys(agg) as FacultyTrackId[]).forEach((tId) => {
      const entry = agg[tId];
      summary.faculties[tId] = {
        trackId: tId,
        code: summary.faculties[tId].code,
        sessions: entry.plays,
        avgScore: entry.plays > 0 ? Math.round(entry.scoreSum / entry.plays) : 0,
        figurinesSculpted: entry.plays > 0 ? 1 : 0,
      };
    });
  }

  return summary;
}

let cachedRawProgress: string | null | undefined;
let cachedParsedProgress: NuanceProgress = DEFAULT_PROGRESS;
const progressListeners = new Set<() => void>();

function parseStoredProgress(raw: string | null): NuanceProgress {
  if (!raw) return DEFAULT_PROGRESS;
  try {
    const parsed = JSON.parse(raw) as Partial<NuanceProgress>;
    return {
      score: typeof parsed.score === 'number' ? parsed.score : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      solvedLadderIds: Array.isArray(parsed.solvedLadderIds)
        ? parsed.solvedLadderIds
        : [],
      solvedGridIds: Array.isArray(parsed.solvedGridIds)
        ? parsed.solvedGridIds
        : [],
      solvedTriIds: Array.isArray(parsed.solvedTriIds)
        ? parsed.solvedTriIds
        : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function getProgressSnapshot(): NuanceProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw !== cachedRawProgress) {
      cachedRawProgress = raw;
      cachedParsedProgress = parseStoredProgress(raw);
    }
    return cachedParsedProgress;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function getServerProgressSnapshot(): NuanceProgress {
  return DEFAULT_PROGRESS;
}

function subscribeProgress(listener: () => void): () => void {
  progressListeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      progressListeners.delete(listener);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === PROGRESS_STORAGE_KEY) {
      cachedRawProgress = undefined;
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    progressListeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function updateStoredProgress(
  updater: (prev: NuanceProgress) => NuanceProgress,
): NuanceProgress {
  const prev = getProgressSnapshot();
  const next = updater(prev);
  try {
    const serialized = JSON.stringify(next);
    cachedRawProgress = serialized;
    cachedParsedProgress = next;
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, serialized);
  } catch {
    cachedParsedProgress = next;
  }
  progressListeners.forEach((listener) => listener());
  return next;
}

function countTrackSolved(track: FacultyTrack, prog: NuanceProgress): number {
  const ladderSolved = track.ladders.filter((p) =>
    prog.solvedLadderIds.includes(p.id),
  ).length;
  const gridSolved = track.grids.filter((p) =>
    prog.solvedGridIds.includes(p.id),
  ).length;
  const triSolved = track.tricontexts.filter((p) =>
    prog.solvedTriIds.includes(p.id),
  ).length;
  return ladderSolved + gridSolved + triSolved;
}

const LEVEL_TO_CEFR: Record<1 | 2 | 3 | 4 | 5, CefrLevel> = {
  1: 'A2',
  2: 'B1',
  3: 'B2',
  4: 'C1',
  5: 'C2',
};

const CEFR_BADGE_CLASS: Record<CefrLevel, string> = {
  A2: 'cefr-badge-a2',
  B1: 'cefr-badge-b1',
  B2: 'cefr-badge-b2',
  C1: 'cefr-badge-c1',
  C2: 'cefr-badge-c2',
};

const CEFR_ANCHOR_LABEL: Record<CefrLevel, string> = {
  A2: 'Thân mật',
  B1: 'Trung tính',
  B2: 'Rõ nét',
  C1: 'Chuyên sâu',
  C2: 'Trang trọng',
};

/* Deterministic non-sorted permutation per puzzle index so SSR === Client */
const LADDER_SHUFFLE_PATTERNS: number[][] = [
  [2, 0, 4, 1, 3],
  [3, 1, 4, 0, 2],
  [1, 4, 0, 3, 2],
  [4, 2, 0, 3, 1],
  [2, 4, 1, 0, 3],
  [3, 0, 2, 4, 1],
  [1, 3, 4, 2, 0],
  [4, 1, 3, 0, 2],
];

function getWordCefr(word: TrackNuanceWord): CefrLevel {
  const raw = (word as { cefr?: CefrLevel }).cefr;
  return raw ?? LEVEL_TO_CEFR[word.level] ?? 'B2';
}

function getWordQuickHint(word: TrackNuanceWord): string {
  const raw = (word as { quickHintVi?: string }).quickHintVi;
  return raw && raw.trim().length > 0 ? raw : word.meaningVi;
}

function getDeterministicShuffledLadder(
  puzzleIdx: number,
  orderedWords: readonly TrackNuanceWord[],
): TrackNuanceWord[] {
  if (orderedWords.length !== 5) {
    return [...orderedWords];
  }
  const pattern =
    LADDER_SHUFFLE_PATTERNS[puzzleIdx % LADDER_SHUFFLE_PATTERNS.length];
  return pattern.map((pos) => orderedWords[pos]);
}

/* Deterministic 16-word interleave across 4 groups for SSR safety */
function getDeterministicShuffledGridWords(
  puzzleIdx: number,
  groups: readonly TrackCollocationGroup[],
): string[] {
  const all = groups.flatMap((g) => g.words);
  if (all.length !== 16) {
    return all;
  }
  const stride = (puzzleIdx * 2 + 5) % 16;
  const indices = [0, 5, 10, 15, 1, 6, 11, 12, 2, 7, 8, 13, 3, 4, 9, 14];
  return indices.map((idx) => all[(idx + stride) % 16]);
}

function getGroupThemeStyle(groupIdx: number): {
  solvedCardClass: string;
  chipClass: string;
  letter: string;
} {
  const letter = String.fromCharCode(65 + groupIdx);
  switch (groupIdx) {
    case 0:
      return {
        solvedCardClass: 'border-[#FDE68A] bg-[#FEF3C7] text-[#0F172A]',
        chipClass: 'border-[#F59E0B]/30 bg-white/90 text-[#78350F]',
        letter,
      };
    case 1:
      return {
        solvedCardClass: 'border-[#A7F3D0] bg-[#DCFCE7] text-[#0F172A]',
        chipClass: 'border-[#059669]/30 bg-white/90 text-[#065F46]',
        letter,
      };
    case 2:
      return {
        solvedCardClass: 'border-[#BFDBFE] bg-[#DBEAFE] text-[#0F172A]',
        chipClass: 'border-[#1D4ED8]/30 bg-white/90 text-[#1E3A8A]',
        letter,
      };
    default:
      return {
        solvedCardClass: 'border-[#FECDD3] bg-[#FFF1F2] text-[#0F172A]',
        chipClass: 'border-[#E11D48]/30 bg-white/90 text-[#9F1239]',
        letter,
      };
  }
}

function playTactileChime(kind: 'group' | 'win') {
  if (kind === 'win') {
    playVictoryCelebration();
  } else {
    playSuccessChime();
  }
}

const ICON_BTN =
  'inline-flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-[#475569] transition-colors duration-150 hover:bg-white hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-35';
const STEP_BTN =
  'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors duration-150 hover:bg-[#EFECE3] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40';
const ACT = 'min-h-10 px-3.5 py-2 text-xs';
const ACT_MAIN = 'min-h-10 px-5 py-2 text-xs';
const NOTE = 'rounded-xl px-3 py-2 text-center text-xs font-semibold';
const TONE = {
  success: 'bg-[#ECFDF5] text-[#065F46]',
  close: 'bg-[#FFFBEB] text-[#92400E]',
  error: 'bg-[#FFF1F2] text-[#9F1239]',
  neutral: 'bg-[#F7F5EE] text-[#0F172A]',
};

interface LadderSlotActionsProps {
  placedWord: TrackNuanceWord;
  idx: number;
  ladderChecked: boolean;
  isExact: boolean;
  ladderRevealed: boolean;
  trackId: FacultyTrackId;
  onSwap: (fromIdx: number, toIdx: number) => void;
  onReturn: (idx: number) => void;
}

function LadderSlotActions({
  placedWord,
  idx,
  ladderChecked,
  isExact,
  ladderRevealed,
  trackId,
  onSwap,
  onReturn,
}: LadderSlotActionsProps) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {ladderChecked &&
        (isExact ? (
          <Check className="mr-0.5 size-4 text-[#059669]" aria-label="Đúng" />
        ) : (
          <X className="mr-0.5 size-4 text-[#D97706]" aria-label="Lệch" />
        ))}
      <button
        type="button"
        onClick={() => {
          playTileTap();
          speakInLanguage(placedWord.word, trackId);
        }}
        aria-label={`Phát âm ${placedWord.word}`}
        title="Nghe phát âm bản ngữ"
        className={cn(ICON_BTN, 'text-[#1D4ED8]')}
      >
        <Volume2 className="size-4" aria-hidden="true" />
      </button>
      {!ladderRevealed && (
        <>
          <button
            type="button"
            onClick={() => onSwap(idx, idx - 1)}
            disabled={idx === 0}
            aria-label={`Đưa ${placedWord.word} lên bậc trên`}
            className={ICON_BTN}
          >
            <ArrowUp className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSwap(idx, idx + 1)}
            disabled={idx === 4}
            aria-label={`Đưa ${placedWord.word} xuống bậc dưới`}
            className={ICON_BTN}
          >
            <ArrowDown className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onReturn(idx)}
            aria-label={`Trả ${placedWord.word} về khay từ`}
            className={cn(ICON_BTN, 'hover:text-[#E11D48]')}
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

/* --------------------- 3-Second Feedback Pulse Card --------------------- */

function FeedbackPulseCard({
  puzzleId,
  submittedChoice,
  onSubmit,
}: {
  puzzleId: string;
  submittedChoice: 'new' | 'known' | undefined;
  onSubmit: (puzzleId: string, learnedNew: boolean, comment: string) => void;
}) {
  const [comment, setComment] = useState('');
  const [pendingChoice, setPendingChoice] = useState<boolean | null>(null);

  if (submittedChoice) {
    return (
      <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs text-[#065F46]">
        <p className="flex items-center gap-1.5 font-bold">
          <Check className="size-4 shrink-0" aria-hidden="true" />
          <span>Cảm ơn bạn đã góp dữ liệu thật cho đội Festival!</span>
        </p>
      </div>
    );
  }

  return (
    <div className="paper-craft-surface space-y-2 rounded-xl p-3 text-xs">
      <p className="flex items-center gap-1.5 font-bold text-[#0F172A]">
        <MessageSquareHeart className="size-4 shrink-0 text-[#E11D48]" aria-hidden="true" />
        <span>Bạn vừa học được sắc thái mới không?</span>
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            playTileTap();
            if (comment.trim()) {
              onSubmit(puzzleId, true, comment.trim());
            } else {
              setPendingChoice(true);
              onSubmit(puzzleId, true, '');
            }
          }}
          className={cn(
            'min-h-9 flex-1 cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors',
            pendingChoice === true
              ? 'border-[#059669] bg-[#059669] text-white'
              : 'border-[#A7F3D0] bg-white text-[#065F46] hover:bg-[#ECFDF5]',
          )}
        >
          Có, rất hay!
        </button>
        <button
          type="button"
          onClick={() => {
            playTileTap();
            if (comment.trim()) {
              onSubmit(puzzleId, false, comment.trim());
            } else {
              setPendingChoice(false);
              onSubmit(puzzleId, false, '');
            }
          }}
          className={cn(
            'min-h-9 flex-1 cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors',
            pendingChoice === false
              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
              : 'border-[#E2DFD5] bg-white text-[#475569] hover:bg-[#F7F5EE]',
          )}
        >
          Đã biết rồi
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={comment}
          maxLength={140}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Góp ý 1 dòng (không bắt buộc)..."
          aria-label="Góp ý 1 dòng"
          className="min-h-8 flex-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#0F172A] placeholder:text-[#64748B] outline-none focus:border-[#1D4ED8]"
        />
        {comment.trim().length > 0 && (
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              onSubmit(puzzleId, pendingChoice ?? true, comment.trim());
              setComment('');
            }}
            aria-label="Gửi góp ý"
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#1D4ED8] text-white transition-colors hover:bg-[#1E40AF]"
          >
            <Send className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

/* --------------------- Collectible Mẹt Tò He Grid --------------------- */

function MetToHeGrid({
  progress,
  onSculptFaculty,
  compact = false,
}: {
  progress: NuanceProgress;
  onSculptFaculty: (trackId: FacultyTrackId) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'grid gap-3',
        compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
      )}
    >
      {ULIS_FACULTY_TRACKS.map((track) => {
        const meta = TOHE_FIGURINES[track.id];
        const solvedCount = countTrackSolved(track, progress);
        const totalCount =
          track.ladders.length + track.grids.length + track.tricontexts.length;
        const unlocked = solvedCount > 0;

        return (
          <div
            key={track.id}
            className={cn(
              'flex flex-col justify-between rounded-2xl border p-3 transition-colors',
              unlocked
                ? 'border-[#E2DFD5] bg-white shadow-xs'
                : 'border-dashed border-[#CBD5E1] bg-[#F7F5EE]/75',
            )}
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex w-full items-center justify-between gap-1">
                <span
                  className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: unlocked ? meta.tintBg : '#EFECE3',
                    color: unlocked ? meta.accentHex : 'var(--text-secondary)',
                  }}
                >
                  {meta.code}
                </span>
                <span className="font-mono text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                  {solvedCount}/{totalCount}
                </span>
              </div>

              <div className="clay-pedestal my-1.5 flex items-center justify-center rounded-full p-1">
                <ToHeArtifact
                  trackId={track.id}
                  variant="stage"
                  size={84}
                  moldingProgress={unlocked ? 1 : 0.08}
                  state={unlocked ? 'idle' : 'idle'}
                  interactiveTilt={unlocked}
                />
              </div>

              {unlocked ? (
                <ToHeSealStamp label="Đã nặn xong" tone="crimson" className="mb-1.5" />
              ) : (
                <span className="mb-1.5 rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                  Bột gạo mộc
                </span>
              )}

              <p className="text-xs font-bold leading-snug text-[#0F172A]">
                {meta.figurineName}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-[#475569]">
                {meta.culturalMotif}
              </p>
            </div>

            <div className="mt-3 pt-1">
              {unlocked ? (
                <Link
                  href={`/play/${meta.defaultCampaignId}`}
                  className="inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-xl border border-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-bold text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8] hover:text-white"
                >
                  <Bot className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Vào hội thoại AI Parry</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onSculptFaculty(track.id)}
                  className="tactile-btn min-h-9 w-full rounded-xl border-[#E11D48] border-b-[#BE123C] bg-[#FFF1F2] px-2.5 py-1.5 text-[11px] font-bold text-[#BE123C] hover:bg-[#FFE4E6]"
                >
                  <span>Nặn ngay (1 câu)</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* =========================== Main Component =========================== */

export function LobbyScreen({ onOpenRoom }: { onOpenRoom?: () => void } = {}) {
  const startQuest = useGameStore((s) => s.startQuest);

  const [activeTrackId, setActiveTrackId] = useState<FacultyTrackId>(
    () => ULIS_FACULTY_TRACKS[0].id,
  );
  const activeTrack = useMemo(
    () =>
      ULIS_FACULTY_TRACKS.find((t) => t.id === activeTrackId) ??
      ULIS_FACULTY_TRACKS[0],
    [activeTrackId],
  );

  const [activeMode, setActiveMode] = useState<NuanceModeId>('sculpt');
  const progress = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getServerProgressSnapshot,
  );
  const todayDaily = useSyncExternalStore(
    subscribeDailyClock,
    getTodayDailyChallengeSnapshot,
    getServerDailyChallengeSnapshot,
  );
  const dailyProgress = useSyncExternalStore(
    subscribeDailyProgress,
    getDailyProgressSnapshot,
    getServerDailyProgressSnapshot,
  );
  const roomSnapshot = useSyncExternalStore(
    subscribeRoom,
    getRoomSnapshot,
    getServerRoomSnapshot,
  );

  const [howToOpen, setHowToOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [metModalOpen, setMetModalOpen] = useState(false);
  const [dailyShareOpen, setDailyShareOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedDailyShare, setCopiedDailyShare] = useState(false);

  /* Live D1 Telemetry & Festival Mentor Reviews */
  const [approvedReviewIds, setApprovedReviewIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [liveTelemetry, setLiveTelemetry] = useState<LiveTelemetrySummary>(
    createEmptyLiveTelemetry,
  );
  const [feedbackByPuzzle, setFeedbackByPuzzle] = useState<
    Record<string, 'new' | 'known'>
  >({});

  /* ---------------- Mode 1: Nuance Ladder (Word Bank + 5 CEFR Slots) ---------------- */
  const [ladderIndex, setLadderIndex] = useState(0);
  const ladders = activeTrack.ladders;
  const safeLadderIdx = ladders.length ? ladderIndex % ladders.length : 0;
  const activeLadder = ladders[safeLadderIdx];

  const [placedWords, setPlacedWords] = useState<Array<TrackNuanceWord | null>>(
    [null, null, null, null, null],
  );
  const [bankOrder, setBankOrder] = useState<TrackNuanceWord[]>(() =>
    ULIS_FACULTY_TRACKS[0].ladders[0]
      ? getDeterministicShuffledLadder(
          0,
          ULIS_FACULTY_TRACKS[0].ladders[0].orderedWords,
        )
      : [],
  );
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [showQuickHints, setShowQuickHints] = useState(false);
  const [ladderChecked, setLadderChecked] = useState(false);
  const [ladderRevealed, setLadderRevealed] = useState(false);
  const [expandedWord, setExpandedWord] = useState<string | null>(null);
  const [ladderStatusMsg, setLadderStatusMsg] = useState<string | null>(null);

  /* ---------------- Mode 2: 4x4 Collocation Grid + 4 Upfront Themes ---------------- */
  const [gridIndex, setGridIndex] = useState(0);
  const grids = activeTrack.grids;
  const safeGridIdx = grids.length ? gridIndex % grids.length : 0;
  const activeGrid = grids[safeGridIdx];

  const [gridWordsOrder, setGridWordsOrder] = useState<string[]>(() =>
    ULIS_FACULTY_TRACKS[0].grids[0]
      ? getDeterministicShuffledGridWords(
          0,
          ULIS_FACULTY_TRACKS[0].grids[0].groups,
        )
      : [],
  );
  const [solvedGroupIds, setSolvedGroupIds] = useState<string[]>([]);
  const [selectedThemeIdx, setSelectedThemeIdx] = useState<number | null>(null);
  const [selectedGridWords, setSelectedGridWords] = useState<string[]>([]);
  const [mistakesLeft, setMistakesLeft] = useState(4);
  const [gridFeedback, setGridFeedback] = useState<{
    tone: 'neutral' | 'success' | 'close' | 'error';
    text: string;
  } | null>(null);

  /* ---------------- Mode 3: Tri-Context Polysemy ---------------- */
  const [triIndex, setTriIndex] = useState(0);
  const tricontexts = activeTrack.tricontexts;
  const safeTriIdx = tricontexts.length ? triIndex % tricontexts.length : 0;
  const activeTri = tricontexts[safeTriIdx];

  const [triInput, setTriInput] = useState('');
  const [triShowHint, setTriShowHint] = useState(false);
  const [triStatus, setTriStatus] = useState<'idle' | 'solved' | 'revealed'>(
    'idle',
  );
  const [wrongTriCandidates, setWrongTriCandidates] = useState<string[]>([]);
  const [triFeedback, setTriFeedback] = useState<string | null>(null);
  const [isGridShaking, setIsGridShaking] = useState(false);
  const [isTriShaking, setIsTriShaking] = useState(false);

  /* ---------------- Timing & Room Showdown Tracking ---------------- */
  const puzzleStartedAtRef = useRef<number>(0);
  const ladderAttemptsRef = useRef<number>(0);
  const ladderFirstTryAccRef = useRef<number | null>(null);
  const lastRoomRoundKeyRef = useRef<string>('');
  const [roomNow, setRoomNow] = useState<number>(0);

  /* ---------------- Học nhanh 60 giây (game tự giải thích) ---------------- */
  const emptySubscribe = () => () => {};
  const tutorialEligible = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return window.localStorage.getItem(TUTORIAL_DONE_KEY) !== '1';
      } catch {
        return false;
      }
    },
    () => false,
  );
  const [tutorialStepOverride, setTutorialStep] = useState<number | null>(null);
  // Không tự bật đè lên nút Kiểm tra thứ tự lúc mới mở trang; người chơi bấm ? để mở Coach 60s.
  const tutorialStep = tutorialStepOverride;
  void tutorialEligible;
  const finishTutorial = () => {
    setTutorialStep(null);
    try {
      window.localStorage.setItem(TUTORIAL_DONE_KEY, '1');
    } catch {
      // ignore
    }
  };
  const tutorialActive = tutorialStep !== null && activeMode === 'ladder';

  const persistProgress = (
    updater: (prev: NuanceProgress) => NuanceProgress,
  ): NuanceProgress => updateStoredProgress(updater);

  const refreshLiveTelemetry = () => {
    fetch('/api/telemetry')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setLiveTelemetry(parseLiveTelemetry(data));
      })
      .catch(() => {
        setLiveTelemetry((prev) => ({ ...prev, loaded: true, online: false }));
      });
  };

  const postTelemetryEvent = (payload: Record<string, unknown>) => {
    try {
      void fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      })
        .then((res) => {
          if (res.ok) refreshLiveTelemetry();
        })
        .catch(() => {});
    } catch {
      // ignore offline telemetry post
    }
  };

  /* Initial fetch for Festival reviews + live telemetry + ?daily=1 deep link */
  useEffect(() => {
    puzzleStartedAtRef.current = Date.now();
    fetch('/api/reviews')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setApprovedReviewIds(parseApprovedReviewIds(data));
      })
      .catch(() => {});

    fetch('/api/telemetry')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setLiveTelemetry(parseLiveTelemetry(data));
        else setLiveTelemetry((prev) => ({ ...prev, loaded: true, online: false }));
      })
      .catch(() => {
        setLiveTelemetry((prev) => ({ ...prev, loaded: true, online: false }));
      });

    let rafId = 0;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('daily') === '1') {
        const spec = getTodayDailyChallengeSnapshot();
        const targetTrack =
          ULIS_FACULTY_TRACKS.find((t) => t.id === spec.trackId) ??
          ULIS_FACULTY_TRACKS[0];
        const targetPuzzle = targetTrack.ladders[spec.puzzleIndex] ?? targetTrack.ladders[0];
        rafId = window.requestAnimationFrame(() => {
          setActiveTrackId(targetTrack.id);
          setActiveMode('ladder');
          setLadderIndex(spec.puzzleIndex);
          setPlacedWords([null, null, null, null, null]);
          setBankOrder(
            targetPuzzle
              ? getDeterministicShuffledLadder(spec.puzzleIndex, targetPuzzle.orderedWords)
              : [],
          );
          setSelectedSlotIdx(null);
          setLadderChecked(false);
          setLadderRevealed(false);
          setExpandedWord(null);
          setLadderStatusMsg(
            `Thử thách Tò He Hôm Nay #${spec.challengeNumber} · ${spec.facultyShortName}`,
          );
          puzzleStartedAtRef.current = Date.now();
          ladderAttemptsRef.current = 0;
          ladderFirstTryAccRef.current = null;
        });
      }
    } catch {
      // ignore URL parsing error
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  /* Room live round auto-sync + countdown ticker */
  useEffect(() => {
    const syncFromRoom = () => {
      const snap = getRoomSnapshot();
      if (!snap || snap.phase !== 'live') return;
      const roundKey = `${snap.pin}:${snap.startedAt || snap.countdownEndsAt}:${snap.faculty}:${snap.mode}:${snap.puzzleId}`;
      if (lastRoomRoundKeyRef.current === roundKey) return;
      lastRoomRoundKeyRef.current = roundKey;

      const track =
        ULIS_FACULTY_TRACKS.find((t) => t.id === snap.faculty) ??
        ULIS_FACULTY_TRACKS[0];
      setActiveTrackId(track.id);
      setActiveMode(snap.mode);
      puzzleStartedAtRef.current = Date.now();
      ladderAttemptsRef.current = 0;
      ladderFirstTryAccRef.current = null;

      if (snap.mode === 'ladder') {
        const idx = Math.max(
          0,
          track.ladders.findIndex((p) => p.id === snap.puzzleId),
        );
        const puzzle = track.ladders[idx];
        setLadderIndex(idx);
        setPlacedWords([null, null, null, null, null]);
        setBankOrder(
          puzzle ? getDeterministicShuffledLadder(idx, puzzle.orderedWords) : [],
        );
        setSelectedSlotIdx(null);
        setLadderChecked(false);
        setLadderRevealed(false);
        setExpandedWord(null);
        setLadderStatusMsg(`Phòng #${snap.pin}: Hoàn thành thang từ nhanh và chuẩn nhất!`);
      } else if (snap.mode === 'grid') {
        const idx = Math.max(
          0,
          track.grids.findIndex((p) => p.id === snap.puzzleId),
        );
        const puzzle = track.grids[idx];
        setGridIndex(idx);
        setGridWordsOrder(
          puzzle ? getDeterministicShuffledGridWords(idx, puzzle.groups) : [],
        );
        setSolvedGroupIds([]);
        setSelectedThemeIdx(null);
        setSelectedGridWords([]);
        setMistakesLeft(4);
        setGridFeedback({
          tone: 'neutral',
          text: `Phòng #${snap.pin}: Ghép đủ 4 nhóm từ càng nhanh điểm càng cao!`,
        });
      } else {
        const idx = Math.max(
          0,
          track.tricontexts.findIndex((p) => p.id === snap.puzzleId),
        );
        setTriIndex(idx);
        setTriInput('');
        setTriShowHint(false);
        setTriStatus('idle');
        setWrongTriCandidates([]);
        setTriFeedback(`Phòng #${snap.pin}: Chọn từ khớp cả 3 ngữ cảnh!`);
      }
    };

    const timer = window.setTimeout(syncFromRoom, 0);
    const unsub = subscribeRoom(syncFromRoom);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (roomSnapshot?.phase !== 'live') return;
    const raf = window.requestAnimationFrame(() => setRoomNow(Date.now()));
    const interval = window.setInterval(() => setRoomNow(Date.now()), 500);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
    };
  }, [roomSnapshot?.phase]);

  /* ---------------- Track & Puzzle Navigation Helpers ---------------- */
  const handleSelectTrack = (trackId: FacultyTrackId, resetToMode?: NuanceModeId) => {
    if (trackId === activeTrackId && (!resetToMode || resetToMode === activeMode)) return;
    playTabSwitch();
    const nextTrack =
      ULIS_FACULTY_TRACKS.find((t) => t.id === trackId) ??
      ULIS_FACULTY_TRACKS[0];

    setActiveTrackId(nextTrack.id);
    if (resetToMode) setActiveMode(resetToMode);
    markTimerStart(puzzleStartedAtRef);
    ladderAttemptsRef.current = 0;
    ladderFirstTryAccRef.current = null;

    setLadderIndex(0);
    setPlacedWords([null, null, null, null, null]);
    setBankOrder(
      nextTrack.ladders[0]
        ? getDeterministicShuffledLadder(0, nextTrack.ladders[0].orderedWords)
        : [],
    );
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderRevealed(false);
    setExpandedWord(null);
    setLadderStatusMsg(null);

    setGridIndex(0);
    setGridWordsOrder(
      nextTrack.grids[0]
        ? getDeterministicShuffledGridWords(0, nextTrack.grids[0].groups)
        : [],
    );
    setSolvedGroupIds([]);
    setSelectedThemeIdx(null);
    setSelectedGridWords([]);
    setMistakesLeft(4);
    setGridFeedback(null);

    setTriIndex(0);
    setTriInput('');
    setTriShowHint(false);
    setTriStatus('idle');
    setWrongTriCandidates([]);
    setTriFeedback(null);
  };

  const openDailyChallenge = (spec: DailyChallengeSpec) => {
    playTabSwitch();
    const targetTrack =
      ULIS_FACULTY_TRACKS.find((t) => t.id === spec.trackId) ??
      ULIS_FACULTY_TRACKS[0];
    const puzzle = targetTrack.ladders[spec.puzzleIndex] ?? targetTrack.ladders[0];
    setActiveTrackId(targetTrack.id);
    setActiveMode('ladder');
    setLadderIndex(spec.puzzleIndex);
    setPlacedWords([null, null, null, null, null]);
    setBankOrder(
      puzzle ? getDeterministicShuffledLadder(spec.puzzleIndex, puzzle.orderedWords) : [],
    );
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderRevealed(false);
    setExpandedWord(null);
    setLadderStatusMsg(
      `Thử thách Tò He Hôm Nay #${spec.challengeNumber} · ${spec.facultyShortName}`,
    );
    markTimerStart(puzzleStartedAtRef);
    ladderAttemptsRef.current = 0;
    ladderFirstTryAccRef.current = null;
  };

  const handleSculptFacultyFromMet = (trackId: FacultyTrackId) => {
    setMetModalOpen(false);
    handleSelectTrack(trackId, 'ladder');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  /* ---------------- Progress & Stepper Metadata ---------------- */
  const trackTotalCount = ladders.length + grids.length + tricontexts.length;
  const trackSolvedCount = useMemo(
    () => countTrackSolved(activeTrack, progress),
    [activeTrack, progress],
  );

  const unlockedFacultyCount = useMemo(
    () => ULIS_FACULTY_TRACKS.filter((t) => countTrackSolved(t, progress) > 0).length,
    [progress],
  );

  const currentStepMeta = useMemo(() => {
    if (activeMode === 'ladder') {
      return {
        index: safeLadderIdx,
        total: ladders.length,
        category: activeLadder?.category ?? 'Thang từ',
        isSolved: activeLadder
          ? progress.solvedLadderIds.includes(activeLadder.id)
          : false,
        solvedIds: progress.solvedLadderIds,
        ids: ladders.map((p) => p.id),
      };
    }
    if (activeMode === 'grid') {
      return {
        index: safeGridIdx,
        total: grids.length,
        category: 'Nối Chủ đề 4×4',
        isSolved: activeGrid
          ? progress.solvedGridIds.includes(activeGrid.id)
          : false,
        solvedIds: progress.solvedGridIds,
        ids: grids.map((p) => p.id),
      };
    }
    return {
      index: safeTriIdx,
      total: tricontexts.length,
      category: 'Đa nghĩa',
      isSolved: activeTri
        ? progress.solvedTriIds.includes(activeTri.id)
        : false,
      solvedIds: progress.solvedTriIds,
      ids: tricontexts.map((p) => p.id),
    };
  }, [
    activeMode,
    safeLadderIdx,
    ladders,
    activeLadder,
    safeGridIdx,
    grids,
    activeGrid,
    safeTriIdx,
    tricontexts,
    activeTri,
    progress.solvedLadderIds,
    progress.solvedGridIds,
    progress.solvedTriIds,
  ]);

  const activeModeHint =
    activeMode === 'ladder'
      ? activeTrack.mode1Hint
      : activeMode === 'grid'
        ? activeTrack.mode2Hint
        : activeTrack.mode3Hint;

  const activePuzzleId =
    activeMode === 'ladder'
      ? (activeLadder?.id ?? '')
      : activeMode === 'grid'
        ? (activeGrid?.id ?? '')
        : (activeTri?.id ?? '');

  const isActivePuzzleVerified =
    activePuzzleId !== '' && approvedReviewIds.has(activePuzzleId);

  /* ---------------- Mode 1 Derived & Handlers ---------------- */
  const placedWordSet = useMemo(
    () =>
      new Set(
        placedWords
          .filter((w): w is TrackNuanceWord => w !== null)
          .map((w) => w.word),
      ),
    [placedWords],
  );

  const bankWords = useMemo(
    () => bankOrder.filter((w) => !placedWordSet.has(w.word)),
    [bankOrder, placedWordSet],
  );

  const allSlotsFilled = placedWords.every((w) => w !== null);
  const placedCount = placedWords.filter((w) => w !== null).length;

  const exactMatchedCount = activeLadder
    ? placedWords.filter((item, idx) => {
        if (!item) return false;
        const expected = activeLadder.orderedWords[idx];
        return item.word === expected?.word || item.level === idx + 1;
      }).length
    : 0;

  const isCurrentLadderSolved =
    Boolean(activeLadder) &&
    ladderRevealed &&
    exactMatchedCount === 5 &&
    progress.solvedLadderIds.includes(activeLadder!.id);

  const moldingProgress = ladderRevealed
    ? exactMatchedCount === 5
      ? 1
      : Math.max(0.25, exactMatchedCount / 5)
    : ladderChecked
      ? Math.max(0.15, exactMatchedCount / 5)
      : placedCount > 0
        ? Math.max(0.15, placedCount / 5)
        : 0.08;

  const artifactState: ArtifactState = ladderRevealed
    ? exactMatchedCount === 5
      ? 'celebrate'
      : 'idle'
    : ladderChecked
      ? exactMatchedCount === 5
        ? 'happy'
        : 'awkward'
      : placedCount > 0
        ? 'molding'
        : 'idle';

  const selectLadderPuzzle = (idx: number) => {
    if (!ladders.length) return;
    const safeIdx = ((idx % ladders.length) + ladders.length) % ladders.length;
    const puzzle = ladders[safeIdx];
    setLadderIndex(safeIdx);
    setPlacedWords([null, null, null, null, null]);
    setBankOrder(getDeterministicShuffledLadder(safeIdx, puzzle.orderedWords));
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderRevealed(false);
    setExpandedWord(null);
    setLadderStatusMsg(null);
    markTimerStart(puzzleStartedAtRef);
    ladderAttemptsRef.current = 0;
    ladderFirstTryAccRef.current = null;
  };

  const handleTapBankWord = (word: TrackNuanceWord) => {
    if (ladderRevealed) return;
    const targetIdx =
      selectedSlotIdx !== null
        ? selectedSlotIdx
        : placedWords.findIndex((p) => p === null);
    if (targetIdx < 0 || targetIdx >= 5) return;

    playTileTap();
    setPlacedWords((prev) => {
      const next = [...prev];
      next[targetIdx] = word;
      return next;
    });
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderStatusMsg(null);
    const nextPlacedCount = placedWords.filter(Boolean).length + 1;
    if (tutorialStep === 3 && nextPlacedCount >= 2) setTutorialStep(4);
  };

  /** Bước 2 của tutorial: đặt demo từ 'tell' vào bậc A2 nếu khay còn nguyên. */
  const autoPlaceDemo = () => {
    if (placedWords.some(Boolean)) return;
    const demoWord = bankWords.find((w) => w.word.toLowerCase() === 'tell') ?? bankWords[0];
    if (demoWord) handleTapBankWord(demoWord);
  };

  const handleTapSlot = (idx: number) => {
    if (ladderRevealed) {
      const w = placedWords[idx];
      if (w) {
        setExpandedWord((prev) => (prev === w.word ? null : w.word));
      }
      return;
    }

    if (selectedSlotIdx === null) {
      playTileTap();
      setSelectedSlotIdx(idx);
      return;
    }
    if (selectedSlotIdx === idx) {
      playTileTap();
      setSelectedSlotIdx(null);
      return;
    }

    playBambooSlide();
    setPlacedWords((prev) => {
      const next = [...prev];
      const temp = next[selectedSlotIdx];
      next[selectedSlotIdx] = next[idx];
      next[idx] = temp;
      return next;
    });
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderStatusMsg(null);
  };

  const handleReturnWordToBank = (idx: number) => {
    if (ladderRevealed) return;
    playTileTap();
    setPlacedWords((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
    if (selectedSlotIdx === idx) {
      setSelectedSlotIdx(null);
    }
    setLadderChecked(false);
    setLadderStatusMsg(null);
  };

  const swapPlacedPositions = (idxA: number, idxB: number) => {
    if (ladderRevealed || idxA === idxB || idxB < 0 || idxB >= 5) return;
    playBambooSlide();
    setPlacedWords((prev) => {
      const next = [...prev];
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return next;
    });
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderStatusMsg(null);
  };

  const handleLadderHint = () => {
    if (ladderRevealed || !activeLadder) return;
    const wrongIdx = activeLadder.orderedWords.findIndex(
      (expected, idx) => placedWords[idx]?.word !== expected.word,
    );
    if (wrongIdx === -1) return;

    const targetWord = activeLadder.orderedWords[wrongIdx];
    const targetCefr = getWordCefr(targetWord);

    setPlacedWords((prev) => {
      const next = [...prev];
      const existingIdx = next.findIndex((w) => w?.word === targetWord.word);
      const displaced = next[wrongIdx];
      next[wrongIdx] = targetWord;
      if (existingIdx !== -1 && existingIdx !== wrongIdx) {
        next[existingIdx] = displaced;
      }
      return next;
    });
    setSelectedSlotIdx(null);
    setLadderChecked(false);
    setLadderStatusMsg(
      `Gợi ý: Đã đặt "${targetWord.word}" (${targetCefr}) vào Bậc 0${wrongIdx + 1}.`,
    );
  };

  const handleCheckLadder = () => {
    if (!activeLadder || !allSlotsFilled) return;
    setSelectedSlotIdx(null);
    setLadderChecked(true);
    ladderAttemptsRef.current += 1;

    const elapsedMs = readElapsedMs(puzzleStartedAtRef);
    const elapsedSec = Math.max(1, Math.round(elapsedMs / 1000));

    const mismatched: Array<{ itemKey: string; label: string }> = [];
    placedWords.forEach((item, idx) => {
      if (!item) return;
      const expected = activeLadder.orderedWords[idx];
      const exact = item.word === expected?.word || item.level === idx + 1;
      if (!exact && expected) {
        const expectedCefr = getWordCefr(expected);
        mismatched.push({
          itemKey: `ladder:${activeLadder.id}:${expected.word}:${item.word}`,
          label: `${item.word} ↔ ${expected.word} (${expectedCefr})`,
        });
      }
    });

    const exactCount = 5 - mismatched.length;
    if (ladderFirstTryAccRef.current === null) {
      ladderFirstTryAccRef.current = Math.round((exactCount / 5) * 100);
    }

    if (exactCount === activeLadder.orderedWords.length) {
      const prevFacultySolved = countTrackSolved(activeTrack, progress);
      const alreadySolved = progress.solvedLadderIds.includes(activeLadder.id);
      setLadderRevealed(true);
      setExpandedWord(activeLadder.orderedWords[0]?.word ?? null);

      const isTodayDaily = Boolean(todayDaily && activeLadder.id === todayDaily.puzzleId);
      if (prevFacultySolved === 0 || isTodayDaily) {
        playToTeWhistle();
      } else {
        playTactileChime('win');
      }

      setLadderStatusMsg(
        alreadySolved
          ? 'Chính xác 5/5 bậc sắc thái. Bạn đã hoàn thành câu này trước đó.'
          : 'Chính xác 5/5 bậc sắc thái! +100 điểm và +1 Chuỗi.',
      );

      if (!alreadySolved) {
        persistProgress((prev) => ({
          ...prev,
          score: prev.score + 100,
          streak: prev.streak + 1,
          solvedLadderIds: [...prev.solvedLadderIds, activeLadder.id],
        }));
      }

      if (isTodayDaily && todayDaily) {
        recordDailyCompletion(todayDaily, {
          elapsedSec,
          attempts: ladderAttemptsRef.current,
        });
        setDailyShareOpen(true);
      }

      postTelemetryEvent({
        kind: 'session',
        anonCode: getClientAnonCode(),
        faculty: activeTrack.code,
        mode: 'ladder',
        campaignId: activeLadder.id,
        score: 100,
        firstTryAccuracy: ladderFirstTryAccRef.current ?? 100,
        retryAccuracy: 100,
        durationSec: elapsedSec,
        completed: true,
        confidence: null,
        failedTrap: null,
      });

      if (roomSnapshot?.phase === 'live') {
        const speedBonus = Math.max(0, Math.round((60 - Math.min(60, elapsedSec)) * 2));
        reportRoomAttempt({
          score: 100 + speedBonus,
          solved: 1,
          accuracy: Math.max(40, 100 - (ladderAttemptsRef.current - 1) * 15),
          elapsedMs,
          mistakes: [],
        });
      }
    } else {
      playSoftWarning();
      setLadderStatusMsg(
        `Đã đúng ${exactCount}/5 vị trí. Chạm ô chưa đúng để đổi chỗ hoặc bấm × để trả về khay từ.`,
      );
      if (roomSnapshot?.phase === 'live') {
        reportRoomAttempt({
          score: exactCount * 15,
          solved: 0,
          accuracy: exactCount * 20,
          elapsedMs,
          mistakes: mismatched.slice(0, 3),
        });
      }
    }
  };

  const handleRevealLadder = () => {
    if (!activeLadder) return;
    setSelectedSlotIdx(null);
    setPlacedWords([...activeLadder.orderedWords]);
    setLadderChecked(true);
    setLadderRevealed(true);
    setExpandedWord(activeLadder.orderedWords[0]?.word ?? null);
    setLadderStatusMsg(
      'Đã hiển thị đáp án chuẩn từ A2 đến C2. Chạm vào từng từ để mở giải thích và câu ví dụ.',
    );
  };

  /* ---------------- Mode 2 Derived & Handlers ---------------- */
  const selectGridPuzzle = (idx: number) => {
    if (!grids.length) return;
    const safeIdx = ((idx % grids.length) + grids.length) % grids.length;
    const puzzle = grids[safeIdx];
    setGridIndex(safeIdx);
    setGridWordsOrder(getDeterministicShuffledGridWords(safeIdx, puzzle.groups));
    setSolvedGroupIds([]);
    setSelectedThemeIdx(null);
    setSelectedGridWords([]);
    setMistakesLeft(4);
    setGridFeedback(null);
    markTimerStart(puzzleStartedAtRef);
  };

  const solvedWordSet = useMemo(() => {
    if (!activeGrid) return new Set<string>();
    return new Set(
      activeGrid.groups
        .filter((g) => solvedGroupIds.includes(g.id))
        .flatMap((g) => g.words),
    );
  }, [activeGrid, solvedGroupIds]);

  const remainingGridWords = useMemo(
    () => gridWordsOrder.filter((w) => !solvedWordSet.has(w)),
    [gridWordsOrder, solvedWordSet],
  );

  const handleToggleGridWord = (word: string) => {
    if (mistakesLeft <= 0 && remainingGridWords.length > 0) return;
    playTileTap();
    setGridFeedback(null);
    setSelectedGridWords((prev) => {
      if (prev.includes(word)) {
        return prev.filter((item) => item !== word);
      }
      if (prev.length >= 4) return prev;
      return [...prev, word];
    });
  };

  const handleShuffleRemainingGrid = () => {
    setGridWordsOrder((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = next[i];
        next[i] = next[j];
        next[j] = tmp;
      }
      return next;
    });
  };

  const markGridGroupSolved = (
    matchedGroup: TrackCollocationGroup,
    groupIdx: number,
    autoDetected: boolean,
  ) => {
    if (!activeGrid) return;
    const nextSolvedIds = [...solvedGroupIds, matchedGroup.id];
    const letter = String.fromCharCode(65 + groupIdx);
    setSolvedGroupIds(nextSolvedIds);
    setSelectedGridWords([]);
    setSelectedThemeIdx(null);

    const boardCompleted = nextSolvedIds.length === activeGrid.groups.length;
    const alreadySolvedBoard = progress.solvedGridIds.includes(activeGrid.id);
    const prevFacultySolved = countTrackSolved(activeTrack, progress);
    const elapsedMs = readElapsedMs(puzzleStartedAtRef);
    const elapsedSec = Math.max(1, Math.round(elapsedMs / 1000));

    if (boardCompleted && prevFacultySolved === 0) {
      playToTeWhistle();
    } else {
      playTactileChime(boardCompleted ? 'win' : 'group');
    }

    if (boardCompleted) {
      setGridFeedback({
        tone: 'success',
        text: alreadySolvedBoard
          ? `Hoàn thành bàn ${activeGrid.indexCode} (4/4 chủ đề).`
          : `Xuất sắc! Hoàn thành bàn ${activeGrid.indexCode} (+140 điểm, +1 Chuỗi).`,
      });
      if (!alreadySolvedBoard) {
        persistProgress((prev) => ({
          ...prev,
          score: prev.score + 140,
          streak: prev.streak + 1,
          solvedGridIds: [...prev.solvedGridIds, activeGrid.id],
        }));
      }
      postTelemetryEvent({
        kind: 'session',
        anonCode: getClientAnonCode(),
        faculty: activeTrack.code,
        mode: 'grid',
        campaignId: activeGrid.id,
        score: 140,
        firstTryAccuracy:
          mistakesLeft === 4 ? 100 : Math.max(0, Math.round((mistakesLeft / 4) * 100)),
        retryAccuracy: 100,
        durationSec: elapsedSec,
        completed: true,
        confidence: null,
        failedTrap: null,
      });
      if (roomSnapshot?.phase === 'live') {
        const speedBonus = Math.max(0, Math.round((60 - Math.min(60, elapsedSec)) * 2));
        reportRoomAttempt({
          score: 140 + speedBonus,
          solved: 1,
          accuracy: Math.max(40, mistakesLeft * 25),
          elapsedMs,
          mistakes: [],
        });
      }
    } else {
      setGridFeedback({
        tone: 'success',
        text: autoDetected
          ? `Chính xác! Đã khớp vào Chủ đề ${letter}: "${matchedGroup.categoryTitle}".`
          : `Chính xác! Đã nối xong Chủ đề ${letter}: "${matchedGroup.categoryTitle}".`,
      });
      if (roomSnapshot?.phase === 'live') {
        reportRoomAttempt({
          score: nextSolvedIds.length * 30,
          solved: 0,
          elapsedMs,
        });
      }
    }
  };

  const handleCheckGridSelection = () => {
    if (!activeGrid || selectedGridWords.length !== 4 || mistakesLeft <= 0)
      return;

    const elapsedMs = readElapsedMs(puzzleStartedAtRef);

    const unsolvedEntries = activeGrid.groups
      .map((group, groupIdx) => ({ group, groupIdx }))
      .filter(({ group }) => !solvedGroupIds.includes(group.id));

    if (
      selectedThemeIdx !== null &&
      activeGrid.groups[selectedThemeIdx] &&
      !solvedGroupIds.includes(activeGrid.groups[selectedThemeIdx].id)
    ) {
      const targetGroup = activeGrid.groups[selectedThemeIdx];
      const targetLetter = String.fromCharCode(65 + selectedThemeIdx);
      const targetOverlap = targetGroup.words.filter((w) =>
        selectedGridWords.includes(w),
      ).length;

      if (targetOverlap === 4) {
        markGridGroupSolved(targetGroup, selectedThemeIdx, false);
        return;
      }

      const nextMistakes = Math.max(0, mistakesLeft - 1);
      setMistakesLeft(nextMistakes);
      playSoftWarning();
      setIsGridShaking(true);
      window.setTimeout(() => setIsGridShaking(false), 320);

      if (roomSnapshot?.phase === 'live') {
        reportRoomAttempt({
          score: solvedGroupIds.length * 30,
          solved: 0,
          elapsedMs,
          mistakes: [
            {
              itemKey: `grid:${activeGrid.id}:${targetGroup.id}`,
              label: `Bẫy ${targetGroup.categoryTitle} (${selectedGridWords.slice(0, 2).join(', ')})`,
            },
          ],
        });
      }

      const belongsToOther = unsolvedEntries.find(
        ({ group, groupIdx }) =>
          groupIdx !== selectedThemeIdx &&
          group.words.every((w) => selectedGridWords.includes(w)),
      );

      if (nextMistakes === 0) {
        setGridFeedback({
          tone: 'error',
          text: 'Đã hết 4 lượt thử. Bạn có thể bấm "Xem đáp án" để mở cả 4 chủ đề hoặc "Chơi lại bàn này".',
        });
      } else if (belongsToOther) {
        const otherLetter = String.fromCharCode(65 + belongsToOther.groupIdx);
        setGridFeedback({
          tone: 'close',
          text: `Chủ đề ${targetLetter} mới khớp ${targetOverlap}/4 từ — nhưng 4 từ này đang trùng khớp với Chủ đề ${otherLetter}!`,
        });
      } else if (targetOverlap === 3) {
        setGridFeedback({
          tone: 'close',
          text: `Sát nút! Chủ đề ${targetLetter} (${targetGroup.categoryTitle}) đã khớp 3/4 từ — chỉ lệch 1 từ thôi.`,
        });
      } else {
        setGridFeedback({
          tone: 'error',
          text: `Chưa khớp Chủ đề ${targetLetter} (${targetGroup.categoryTitle}): chỉ có ${targetOverlap}/4 từ thuộc chủ đề này.`,
        });
      }
      return;
    }

    const exactMatch = unsolvedEntries.find(({ group }) =>
      group.words.every((w) => selectedGridWords.includes(w)),
    );

    if (exactMatch) {
      markGridGroupSolved(exactMatch.group, exactMatch.groupIdx, true);
      return;
    }

    const nextMistakes = Math.max(0, mistakesLeft - 1);
    setMistakesLeft(nextMistakes);
    playSoftWarning();
    setIsGridShaking(true);
    window.setTimeout(() => setIsGridShaking(false), 320);

    let bestOverlap = 0;
    let bestGroupTitle = activeGrid.title;
    for (const { group } of unsolvedEntries) {
      const overlap = group.words.filter((w) =>
        selectedGridWords.includes(w),
      ).length;
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestGroupTitle = group.categoryTitle;
      }
    }

    if (roomSnapshot?.phase === 'live') {
      reportRoomAttempt({
        score: solvedGroupIds.length * 30,
        solved: 0,
        elapsedMs,
        mistakes: [
          {
            itemKey: `grid:${activeGrid.id}:mix`,
            label: `Lệch nhóm "${bestGroupTitle}"`,
          },
        ],
      });
    }

    if (nextMistakes === 0) {
      setGridFeedback({
        tone: 'error',
        text: 'Đã hết 4 lượt thử. Bạn có thể bấm "Xem đáp án" để đọc giải thích hoặc "Chơi lại bàn này".',
      });
    } else if (bestOverlap === 3) {
      setGridFeedback({
        tone: 'close',
        text: 'Chỉ thiếu 1 từ nữa thôi! (3/4 từ đang cùng một chủ đề)',
      });
    } else {
      setGridFeedback({
        tone: 'error',
        text: `Chưa khớp cùng chủ đề nào (nhiều nhất mới trùng ${bestOverlap}/4 từ). Hãy chọn 1 Chủ đề A–D làm đích để dễ đối chiếu.`,
      });
    }
  };

  const handleHintTwoGridWords = () => {
    if (!activeGrid) return;
    const targetIdx =
      selectedThemeIdx !== null &&
      activeGrid.groups[selectedThemeIdx] &&
      !solvedGroupIds.includes(activeGrid.groups[selectedThemeIdx].id)
        ? selectedThemeIdx
        : activeGrid.groups.findIndex((g) => !solvedGroupIds.includes(g.id));

    if (targetIdx === -1) return;
    const targetGroup = activeGrid.groups[targetIdx];
    const letter = String.fromCharCode(65 + targetIdx);

    setSelectedThemeIdx(targetIdx);
    setSelectedGridWords([targetGroup.words[0], targetGroup.words[1]]);
    setGridFeedback({
      tone: 'neutral',
      text: `Gợi ý 2 từ thuộc Chủ đề ${letter} (${targetGroup.categoryTitle}). Hãy tìm 2 từ còn lại.`,
    });
  };

  const handleRevealAllGrid = () => {
    if (!activeGrid) return;
    setSolvedGroupIds(activeGrid.groups.map((g) => g.id));
    setSelectedGridWords([]);
    setSelectedThemeIdx(null);
    setGridFeedback({
      tone: 'neutral',
      text: 'Đã mở toàn bộ 4 chủ đề kèm giải thích chi tiết.',
    });
  };

  /* ---------------- Mode 3 Handlers ---------------- */
  const selectTriPuzzle = (idx: number) => {
    if (!tricontexts.length) return;
    const safeIdx =
      ((idx % tricontexts.length) + tricontexts.length) % tricontexts.length;
    setTriIndex(safeIdx);
    setTriInput('');
    setTriShowHint(false);
    setTriStatus('idle');
    setWrongTriCandidates([]);
    setTriFeedback(null);
    markTimerStart(puzzleStartedAtRef);
  };

  const submitTriGuess = (rawWord: string) => {
    if (!activeTri || triStatus !== 'idle') return;
    const trimmed = rawWord.trim();
    const normalized = trimmed.toUpperCase();
    const canonical = activeTri.answer.trim().toUpperCase();

    if (!normalized) {
      setTriFeedback('Hãy chọn một thẻ ứng viên hoặc nhập từ khóa vào ô trống.');
      return;
    }

    setTriInput(trimmed);
    const elapsedMs = readElapsedMs(puzzleStartedAtRef);
    const elapsedSec = Math.max(1, Math.round(elapsedMs / 1000));

    if (normalized === canonical) {
      const prevFacultySolved = countTrackSolved(activeTrack, progress);
      const alreadySolved = progress.solvedTriIds.includes(activeTri.id);
      setTriInput(activeTri.answer);
      setTriStatus('solved');
      if (prevFacultySolved === 0) {
        playToTeWhistle();
      } else {
        playTactileChime('win');
      }
      setTriFeedback(
        alreadySolved
          ? `Chính xác: ${activeTri.answer} (${activeTri.ipa}).`
          : `Chính xác: ${activeTri.answer} (${activeTri.ipa})! +80 điểm và +1 Chuỗi.`,
      );
      if (!alreadySolved) {
        persistProgress((prev) => ({
          ...prev,
          score: prev.score + 80,
          streak: prev.streak + 1,
          solvedTriIds: [...prev.solvedTriIds, activeTri.id],
        }));
      }
      postTelemetryEvent({
        kind: 'session',
        anonCode: getClientAnonCode(),
        faculty: activeTrack.code,
        mode: 'tricontext',
        campaignId: activeTri.id,
        score: 80,
        firstTryAccuracy: wrongTriCandidates.length === 0 ? 100 : 0,
        retryAccuracy: 100,
        durationSec: elapsedSec,
        completed: true,
        confidence: null,
        failedTrap: null,
      });
      if (roomSnapshot?.phase === 'live') {
        const speedBonus = Math.max(0, Math.round((45 - Math.min(45, elapsedSec)) * 2));
        reportRoomAttempt({
          score: 80 + speedBonus,
          solved: 1,
          accuracy: Math.max(40, 100 - wrongTriCandidates.length * 20),
          elapsedMs,
          mistakes: [],
        });
      }
    } else {
      playSoftWarning();
      setIsTriShaking(true);
      window.setTimeout(() => setIsTriShaking(false), 320);
      setWrongTriCandidates((prev) =>
        prev.includes(trimmed) ? prev : [...prev, trimmed],
      );
      setTriFeedback(
        `"${trimmed}" chưa khớp cả 3 ngữ cảnh. Thử đối chiếu nghĩa ở cả 3 câu nhé.`,
      );
      if (roomSnapshot?.phase === 'live') {
        reportRoomAttempt({
          score: 10,
          solved: 0,
          elapsedMs,
          mistakes: [
            {
              itemKey: `tri:${activeTri.id}:${trimmed.toLowerCase()}`,
              label: `Nhầm "${trimmed}" thay vì "${activeTri.answer}"`,
            },
          ],
        });
      }
    }
  };

  const handleJumpStep = (idx: number) => {
    playTabSwitch();
    if (activeMode === 'ladder') selectLadderPuzzle(idx);
    else if (activeMode === 'grid') selectGridPuzzle(idx);
    else selectTriPuzzle(idx);
  };

  const handleSubmitFeedbackPulse = (
    puzzleId: string,
    learnedNew: boolean,
    comment: string,
  ) => {
    setFeedbackByPuzzle((prev) => ({
      ...prev,
      [puzzleId]: learnedNew ? 'new' : 'known',
    }));
    postTelemetryEvent({
      kind: 'feedback',
      anonCode: getClientAnonCode(),
      faculty: activeTrack.code,
      learnedNew,
      comment,
    });
  };

  /* ---------------- Share Scorecard Text ---------------- */
  const ladderGridRow = ladders
    .map((p, idx) =>
      progress.solvedLadderIds.includes(p.id) ? `[${idx + 1}]` : `[.]`,
    )
    .join('');
  const connGridRow = grids
    .map((p, idx) =>
      progress.solvedGridIds.includes(p.id)
        ? `[${String.fromCharCode(65 + idx)}]`
        : `[.]`,
    )
    .join('');
  const triGridRow = tricontexts
    .map((p, idx) =>
      progress.solvedTriIds.includes(p.id) ? `[${idx + 1}]` : `[.]`,
    )
    .join('');

  const shareText = [
    `${SITE_CONFIG.name} (${activeTrack.label}) — ${SITE_CONFIG.url}`,
    `Khoa: ${activeTrack.facultyTag}`,
    `Đã giải: ${trackSolvedCount}/${trackTotalCount} | Chuỗi: ${progress.streak} | ${progress.score} điểm`,
    `01 Thang từ: ${ladderGridRow}`,
    `02 Chủ đề 4x4: ${connGridRow}`,
    `03 Đa nghĩa: ${triGridRow}`,
  ].join('\n');

  const todayRecord = todayDaily ? dailyProgress.history[todayDaily.dateKey] : undefined;
  const dailyShareText = todayDaily
    ? buildDailyShareText(todayDaily, todayRecord, dailyProgress.streak)
    : '';

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(false);
    }
  };

  const handleCopyDailyShare = async () => {
    if (!dailyShareText) return;
    try {
      await navigator.clipboard.writeText(dailyShareText);
      setCopiedDailyShare(true);
      playTileTap();
      window.setTimeout(() => setCopiedDailyShare(false), 2000);
    } catch {
      setCopiedDailyShare(false);
    }
  };

  const modeTabs = [
    { id: 'sculpt' as const, label: 'Nặn câu sống', Icon: ToHeStickIcon, featured: true },
    { id: 'ladder' as const, label: 'Thang từ', Icon: ToHeStickIcon, featured: false },
    { id: 'grid' as const, label: 'Nối chủ đề', Icon: ToHeDoughOrbitIcon, featured: false },
    { id: 'tricontext' as const, label: 'Đa nghĩa', Icon: ToHeCarpIcon, featured: false },
  ];

  const previewTriWord =
    triStatus !== 'idle'
      ? activeTri?.answer
      : triInput.trim()
        ? triInput.trim()
        : null;

  const safePracticeQuestId =
    activeTri && resolveQuestById(activeTri.practiceQuestId)
      ? activeTri.practiceQuestId
      : (TOHE_FIGURINES[activeTrackId]?.defaultCampaignId ?? 'en-academic-homies');

  const activeFigurine = TOHE_FIGURINES[activeTrackId] ?? TOHE_FIGURINES.en;

  const facultyCupRows = useMemo(() => {
    return ULIS_FACULTY_TRACKS.map((track) => {
      const live = liveTelemetry.faculties[track.id];
      const localSolved = countTrackSolved(track, progress);
      return {
        track,
        meta: TOHE_FIGURINES[track.id],
        sessions: live?.sessions ?? 0,
        avgScore: live?.avgScore ?? 0,
        figurinesSculpted: live?.figurinesSculpted ?? 0,
        localSolved,
      };
    }).sort(
      (a, b) =>
        b.sessions - a.sessions ||
        b.avgScore - a.avgScore ||
        b.localSolved - a.localSolved,
    );
  }, [liveTelemetry, progress]);

  const maxCupSessions = Math.max(1, ...facultyCupRows.map((r) => r.sessions));

  const liveRoomRemainingSec =
    roomSnapshot &&
    roomSnapshot.phase === 'live' &&
    roomSnapshot.startedAt > 0 &&
    roomNow > 0
      ? Math.max(
          0,
          (roomSnapshot.durationSec || 60) -
            Math.floor((roomNow - roomSnapshot.startedAt) / 1000),
        )
      : (roomSnapshot?.durationSec ?? 60);

  return (
    <div
      id="tohe-workbench"
      className="mx-auto w-full max-w-7xl 2xl:max-w-[1440px] space-y-3.5 px-4 py-3 sm:px-6 sm:py-4"
    >
      {/* Slim Live Classroom Countdown Bar */}
      {roomSnapshot && roomSnapshot.phase === 'live' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2 text-xs"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Radio className="size-4 shrink-0 text-[#E11D48] animate-live-beacon" aria-hidden="true" />
            <span className="font-mono font-black text-[#9F1239]">
              Phòng #{roomSnapshot.pin}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 font-mono font-bold tabular-nums text-[#E11D48]">
              <Timer className="size-3.5" aria-hidden="true" />
              Còn {liveRoomRemainingSec}s
            </span>
            <span className="hidden truncate font-semibold text-[#0F172A] sm:inline">
              {roomSnapshot.topic}
            </span>
          </div>
          {onOpenRoom && (
            <button
              type="button"
              onClick={() => {
                playButtonPress();
                onOpenRoom();
              }}
              className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#E11D48] bg-white px-3 py-1 text-[11px] font-bold text-[#E11D48] transition-colors hover:bg-[#E11D48] hover:text-white"
            >
              <Trophy className="size-3.5" aria-hidden="true" />
              <span>Bảng điểm &amp; Bẫy</span>
            </button>
          )}
        </div>
      )}

      {/* Top Craft Header Band + Faculty Selector Strip + Mode Tabs (Compact Above the Fold) */}
      <header className="space-y-2.5">
        <div className="clay-stage-card flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          {/* Selected Faculty Clay Figurine + Identity */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="clay-pedestal flex shrink-0 items-center justify-center rounded-2xl p-1">
              <ToHeArtifact
                trackId={activeTrackId}
                variant="stage"
                size={58}
                interactiveTilt
                priority
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate font-serif text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
                  {activeFigurine.figurineName}
                </h2>
                <span
                  className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: activeFigurine.tintBg,
                    color: activeFigurine.accentHex,
                  }}
                >
                  {activeFigurine.pigmentName}
                </span>
              </div>
              <p className="truncate text-[11px] text-[#475569]">
                {activeTrack.facultyTag} · {activeFigurine.culturalMotif}
              </p>
              <p className="mt-0.5 text-[11px] text-[#475569] tabular-nums">
                Đã giải <strong className="text-[#0F172A]">{trackSolvedCount}/{trackTotalCount}</strong>
                {' · '}Chuỗi <strong className="text-[#0F172A]">{progress.streak}</strong>
                {' · '}
                <strong className="text-[#1D4ED8]">{progress.score}đ</strong>
              </p>
            </div>
          </div>

          {/* Right Action Pills (NO duplicate PIN/QR button here!) */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
            {todayDaily && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openDailyChallenge(todayDaily)}
                  className={cn(
                    'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#E11D48]',
                    todayRecord
                      ? 'border-[#059669]/40 bg-[#ECFDF5] text-[#065F46] hover:bg-[#DCFCE7]'
                      : 'border-[#E11D48]/35 bg-[#FFF1F2] text-[#BE123C] hover:border-[#E11D48] hover:bg-[#FFE4E6]',
                  )}
                >
                  {todayRecord ? (
                    <Check className="size-3.5 text-[#059669]" aria-hidden="true" />
                  ) : (
                    <Calendar className="size-3.5 text-[#E11D48]" aria-hidden="true" />
                  )}
                  <span>Tò He Hôm Nay #{todayDaily.challengeNumber}</span>
                  {dailyProgress.streak > 0 && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 font-mono text-[10px] font-black text-[#D97706]">
                      <Flame className="size-3" aria-hidden="true" />
                      {dailyProgress.streak}
                    </span>
                  )}
                </button>
                {todayRecord && (
                  <button
                    type="button"
                    onClick={() => {
                      playButtonPress();
                      setDailyShareOpen(true);
                    }}
                    title="Mở thẻ khoe Tò He Hôm Nay"
                    aria-label="Mở thẻ khoe Tò He Hôm Nay"
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] transition-colors hover:bg-[#DCFCE7]"
                  >
                    <Sparkles className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                playButtonPress();
                setMetModalOpen(true);
              }}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#E2DFD5] bg-[#F7F5EE] px-3 py-1 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
            >
              <Layers className="size-3.5 text-[#D97706]" aria-hidden="true" />
              <span>Mẹt Tò He ({unlockedFacultyCount}/6)</span>
            </button>

            {[
              {
                label: 'Cách chơi',
                icon: HelpCircle,
                open: () => {
                  playButtonPress();
                  setHowToOpen(true);
                },
              },
              {
                label: 'Chia sẻ kết quả',
                icon: Share2,
                open: () => {
                  playButtonPress();
                  setShareOpen(true);
                },
              },
            ].map(({ label, icon: Icon, open }) => (
              <button
                key={label}
                type="button"
                onClick={open}
                aria-label={label}
                title={label}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors duration-150 hover:bg-[#EFECE3] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        {/* Compact 6-Faculty Figurine Selector Strip */}
        <nav
          aria-label="Chọn ngôn ngữ chuyên ngành Festival"
          className="grid grid-cols-3 gap-1.5 sm:grid-cols-6"
        >
          {ULIS_FACULTY_TRACKS.map((track) => {
            const meta = TOHE_FIGURINES[track.id];
            const solved = countTrackSolved(track, progress);
            const total =
              track.ladders.length + track.grids.length + track.tricontexts.length;
            const isSelected = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => handleSelectTrack(track.id)}
                aria-pressed={isSelected}
                style={isSelected ? { borderColor: meta.accentHex } : undefined}
                className={cn(
                  'pigment-step-pill flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-2 py-1 text-left focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
                  isSelected
                    ? 'bg-[#EFF6FF] shadow-xs'
                    : 'border-[#E2DFD5] bg-white/90 hover:border-[#94A3B8] hover:bg-white',
                )}
              >
                <ToHeArtifact
                  trackId={track.id}
                  variant="thumb"
                  size={28}
                  moldingProgress={solved > 0 ? 1 : 0.28}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        'font-mono text-[11px] font-black',
                        isSelected ? 'text-[#1D4ED8]' : 'text-[#0F172A]',
                      )}
                    >
                      {track.code}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                      {solved}/{total}
                    </span>
                  </div>
                  <p className="truncate text-[10px] font-medium text-[#475569]">
                    {track.shortLabel}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Mode Tabs & Puzzle Stepper */}
        <div
          aria-label="Điều khiển chế độ chơi"
          className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <div
            role="tablist"
            aria-label="Chế độ chơi Tò He"
            className="grid w-full grid-cols-2 gap-1 rounded-xl bg-[#EFECE3] p-1 sm:w-auto sm:grid-cols-4 sm:min-w-[460px]"
          >
            {modeTabs.map((tab) => {
              const TabIcon = tab.Icon;
              const isSelected = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => {
                    playTabSwitch();
                    setActiveMode(tab.id);
                    markTimerStart(puzzleStartedAtRef);
                  }}
                  className={cn(
                    'inline-flex min-h-9 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
                    isSelected
                      ? tab.featured
                        ? 'bg-[#E11D48] text-white shadow-sm'
                        : 'bg-white text-[#1D4ED8] shadow-sm'
                      : tab.featured
                        ? 'text-[#BE123C] hover:bg-white/70'
                        : 'text-[#475569] hover:text-[#0F172A]',
                  )}
                >
                  <TabIcon size={16} animate={isSelected} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeMode === 'sculpt' ? (
            <div className="flex items-center justify-between gap-2 text-xs text-[#475569] sm:justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1 font-semibold text-[#BE123C]">
                <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Đột phá mới · Kéo 5 màu nặn câu đời thực</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => handleJumpStep(currentStepMeta.index - 1)}
              disabled={currentStepMeta.total <= 1}
              aria-label="Câu trước"
              className={STEP_BTN}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 flex-col items-center gap-1">
              <p className="max-w-full truncate text-xs text-[#475569]">
                <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                  {currentStepMeta.index + 1}/{currentStepMeta.total}
                </span>
                {' · '}{currentStepMeta.category}
                {currentStepMeta.isSolved && (
                  <span className="font-semibold text-[#065F46]"> · Xong</span>
                )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-0" aria-label="Chọn nhanh câu đố">
                {currentStepMeta.ids.map((id, idx) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleJumpStep(idx)}
                    aria-label={`Chuyển đến câu ${idx + 1}`}
                    aria-current={idx === currentStepMeta.index ? 'step' : undefined}
                    className="target-min-24 group cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'block h-1.5 rounded-full transition-[width,background-color] duration-150',
                        idx === currentStepMeta.index
                          ? 'w-5 bg-[#1D4ED8]'
                          : currentStepMeta.solvedIds.includes(id)
                            ? 'w-2 bg-[#059669]'
                            : 'w-2 bg-[#CBD5E1] group-hover:bg-[#94A3B8]',
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleJumpStep(currentStepMeta.index + 1)}
              disabled={currentStepMeta.total <= 1}
              aria-label="Câu tiếp"
              className={STEP_BTN}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          )}
        </div>
      </header>

      {/* MODE 0 (PRIMARY BREAKTHROUGH): Thanh Trượt Nặn Sắc Thái Sống */}
      {activeMode === 'sculpt' && (
        <NuanceSculptorPanel
          key={activeTrackId}
          trackId={activeTrackId}
          onOpenRoom={onOpenRoom}
          onSwitchToPractice={() => {
            setActiveMode('ladder');
            markTimerStart(puzzleStartedAtRef);
          }}
          onSculptComplete={(sculpted) => {
            const p = useProfileStore.getState().profile;
            const code = p ? anonCode(p.id) : 'SV-GUEST';
            void fetch('/api/telemetry', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                kind: 'session',
                anonCode: code,
                faculty: activeTrack.code,
                mode: 'sculpt',
                campaignId: sculpted.id,
                score: 100,
                firstTryAccuracy: 1,
                retryAccuracy: 1,
                durationSec: 15,
                completed: true,
              }),
            }).catch(() => {});
          }}
        />
      )}

      {/* MODE 1: Thang từ */}
      {activeMode === 'ladder' && activeLadder && (
        <section aria-label="Thang từ sắc thái A2 đến C2" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          <div
            className={cn(
              'bento-card space-y-3 p-4 sm:p-5 lg:col-span-7',
              (tutorialStep === 2 || tutorialStep === 3) && 'ring-2 ring-[#1D4ED8]/50',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
                    {activeLadder.title}
                  </h1>
                  {isActivePuzzleVerified && (
                    <ToHeSealStamp label="Đã thẩm định Festival" tone="emerald" />
                  )}
                </div>
                <p className="text-xs text-[#475569]">{activeModeHint}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickHints((prev) => !prev)}
                aria-pressed={showQuickHints}
                className={cn(
                  'inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
                  showQuickHints ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'bg-[#F7F5EE] text-[#475569] hover:text-[#1D4ED8]',
                )}
              >
                {showQuickHints ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
                <span>Gợi ý nghĩa Việt</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {placedWords.map((placedWord, idx) => {
                const slotLevel = (idx + 1) as 1 | 2 | 3 | 4 | 5;
                const expectedWord = activeLadder.orderedWords[idx];
                const slotCefr = expectedWord ? getWordCefr(expectedWord) : LEVEL_TO_CEFR[slotLevel];
                const isSelected = selectedSlotIdx === idx;
                const isExact = Boolean(
                  placedWord && expectedWord && (placedWord.word === expectedWord.word || placedWord.level === slotLevel),
                );
                const isExpanded = ladderRevealed && placedWord !== null && expandedWord === placedWord.word;

                return (
                  <div
                    key={`slot-${slotLevel}`}
                    className={cn(
                      'rounded-xl p-2 transition-colors duration-150',
                      ladderChecked && placedWord
                        ? isExact ? 'bg-[#ECFDF5]' : 'bg-[#FFFBEB]'
                        : isSelected
                          ? 'bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/25'
                          : placedWord ? 'bg-[#FCFBF7]' : 'bg-[#F7F5EE]',
                    )}
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-14 shrink-0 sm:w-20">
                        <span className={cn('inline-flex rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none', CEFR_BADGE_CLASS[slotCefr])}>
                          {slotCefr}
                        </span>
                        <span className="mt-1 hidden text-[11px] font-semibold text-[#475569] sm:block">{CEFR_ANCHOR_LABEL[slotCefr]}</span>
                      </div>

                      {!placedWord ? (
                        <button
                          type="button"
                          onClick={() => handleTapSlot(idx)}
                          className="min-h-11 flex-1 cursor-pointer touch-manipulation rounded-xl px-2 text-left text-xs font-medium text-[#64748B] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                        >
                          {isSelected ? 'Chạm thẻ ở khay từ để đặt' : `Chọn ô ${slotCefr}`}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTapSlot(idx)}
                            aria-expanded={ladderRevealed ? isExpanded : undefined}
                            className="tactile-tile flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-xl px-3 py-1.5 text-left"
                          >
                            <span className="flex flex-wrap items-baseline gap-x-2">
                              <span className="font-mono text-sm font-bold text-[#0F172A] break-words">{placedWord.word}</span>
                              <span className="font-mono text-xs text-[#64748B]">{[placedWord.pos, placedWord.ipa].filter(Boolean).join(' ')}</span>
                            </span>
                            {ladderRevealed ? (
                              <span className="text-xs font-semibold text-[#0F172A]">{placedWord.meaningVi}</span>
                            ) : (
                              showQuickHints && <span className="text-xs font-semibold text-[#1D4ED8]">{getWordQuickHint(placedWord)}</span>
                            )}
                          </button>
                          <LadderSlotActions
                            placedWord={placedWord}
                            idx={idx}
                            ladderChecked={ladderChecked}
                            isExact={isExact}
                            ladderRevealed={ladderRevealed}
                            trackId={activeTrackId}
                            onSwap={swapPlacedPositions}
                            onReturn={handleReturnWordToBank}
                          />
                        </>
                      )}
                    </div>
                    {isExpanded && placedWord && (
                      <div className="mt-2 rounded-lg bg-white p-3 text-xs text-[#334155]">
                        <p className="font-medium text-[#0F172A]">{placedWord.nuanceNote}</p>
                        <p className="mt-1 italic text-[#475569]">&ldquo;{placedWord.example}&rdquo;</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className={cn('bento-card space-y-3 p-4 sm:p-5 lg:col-span-5', tutorialStep === 1 && 'ring-2 ring-[#1D4ED8]/50')}>
            {/* Signature Mechanic: Live "Nặn Tò He = Nặn Sắc Thái" 5-Pigment Clay Stage */}
            <div className="paper-craft-surface flex items-center gap-3 rounded-xl p-3">
              <div className="clay-pedestal flex shrink-0 flex-col items-center justify-center rounded-2xl p-1">
                <ToHeArtifact
                  trackId={activeTrackId}
                  variant="stage"
                  size={74}
                  moldingProgress={moldingProgress}
                  state={artifactState}
                  interactiveTilt
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="text-xs font-bold text-[#0F172A]">
                    Nặn Tò He sắc thái ({placedCount}/5 bậc)
                  </p>
                  {ladderRevealed && exactMatchedCount === 5 && (
                    <ToHeSealStamp label="Đã Nặn" tone="crimson" />
                  )}
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {TOHE_PIGMENT_STEPS.map((step, stepIdx) => {
                    const placed = placedWords[stepIdx];
                    const expected = activeLadder.orderedWords[stepIdx];
                    const stepExact = Boolean(
                      placed && expected && (placed.word === expected.word || placed.level === stepIdx + 1),
                    );
                    const filled = placed !== null;
                    return (
                      <div
                        key={step.level}
                        title={`${step.level} · ${step.label}: ${step.meaning}`}
                        style={{
                          backgroundColor: filled ? step.bg : '#FFFFFF',
                          borderColor:
                            ladderChecked && filled
                              ? stepExact
                                ? '#059669'
                                : '#D97706'
                              : filled
                                ? step.hex
                                : '#E2DFD5',
                        }}
                        className="pigment-step-pill flex flex-col items-center rounded-lg border px-1 py-1 text-center"
                      >
                        <span
                          className="font-mono text-[10px] font-black leading-none"
                          style={{ color: filled ? step.hex : 'var(--text-secondary)' }}
                        >
                          {step.level}
                        </span>
                        <span className="mt-0.5 truncate text-[9px] font-semibold text-[#475569]">
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] leading-tight text-[#475569]">
                  Nặn trên que tre bằng 5 sắc màu thảo mộc (bột gạo, lá chàm, hoa hòe, quả gấc, lam cổ).
                </p>
              </div>
            </div>

            {!ladderRevealed && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                  Khay từ cần xếp ({bankWords.length})
                </p>
                {bankWords.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1" aria-label="Khay từ">
                    {bankWords.map((word) => (
                      <div
                        key={word.word}
                        className="tactile-tile flex min-h-11 w-full items-center gap-1 rounded-xl pr-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleTapBankWord(word)}
                          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start px-3.5 py-2 text-left focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                        >
                          <span className="flex flex-wrap items-baseline gap-x-2">
                            <span className="font-mono text-sm font-bold text-[#0F172A]">{word.word}</span>
                            <span className="font-mono text-xs text-[#64748B]">{[word.pos, word.ipa].filter(Boolean).join(' ')}</span>
                          </span>
                          {showQuickHints && (
                            <span className="mt-0.5 text-xs font-semibold text-[#1D4ED8]">
                              {getWordQuickHint(word)}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playTileTap();
                            speakInLanguage(word.word, activeTrackId);
                          }}
                          aria-label={`Phát âm ${word.word}`}
                          title="Nghe phát âm bản ngữ"
                          className={cn(ICON_BTN, 'shrink-0 text-[#1D4ED8]')}
                        >
                          <Volume2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-[#F7F5EE] px-3 py-2.5 text-xs font-medium text-[#475569]">
                    Đã xếp đủ 5 từ. Bấm &ldquo;Kiểm tra thứ tự&rdquo; bên dưới.
                  </p>
                )}
              </div>
            )}

            {ladderStatusMsg && (
              <p className={cn(NOTE, TONE.neutral)} role="status">{ladderStatusMsg}</p>
            )}

            {ladderRevealed && (
              <p className="rounded-xl bg-[#EFF6FF] p-3 text-xs leading-relaxed text-[#334155]">
                <strong className="text-[#1D4ED8]">Điểm rút ra: </strong>
                {activeLadder.takeaway}
              </p>
            )}

            {isCurrentLadderSolved && (
              <FeedbackPulseCard
                puzzleId={activeLadder.id}
                submittedChoice={feedbackByPuzzle[activeLadder.id]}
                onSubmit={handleSubmitFeedbackPulse}
              />
            )}

            <div className="space-y-2 pt-1">
              {!ladderRevealed ? (
                <>
                  <Button
                    onClick={() => {
                      playButtonPress();
                      handleCheckLadder();
                    }}
                    disabled={!allSlotsFilled}
                    className={cn(ACT_MAIN, 'w-full')}
                  >
                    Kiểm tra thứ tự
                  </Button>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        playButtonPress();
                        selectLadderPuzzle(safeLadderIdx);
                      }}
                      className={cn(ACT, 'px-2')}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      <span>Đặt lại</span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        playButtonPress();
                        handleLadderHint();
                      }}
                      className={cn(ACT, 'px-2')}
                    >
                      Gợi ý 1 bậc
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        playButtonPress();
                        handleRevealLadder();
                      }}
                      className={cn(ACT, 'px-2')}
                    >
                      Đáp án
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      playButtonPress();
                      selectLadderPuzzle(safeLadderIdx);
                    }}
                    className={ACT}
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Chơi lại</span>
                  </Button>
                  <Button
                    onClick={() => {
                      playButtonPress();
                      selectLadderPuzzle(safeLadderIdx + 1);
                    }}
                    className={ACT_MAIN}
                  >
                    <span>Câu tiếp</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* MODE 2: Nối chủ đề 4x4 */}
      {activeMode === 'grid' && activeGrid && (
        <section aria-label="Ghép nhóm 4 chủ đề và ma trận 16 từ" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          <div className="bento-card space-y-3 p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">{activeGrid.title}</h1>
                  {isActivePuzzleVerified && (
                    <ToHeSealStamp label="Đã thẩm định Festival" tone="emerald" />
                  )}
                </div>
                <p className="text-xs text-[#475569]">{activeModeHint}</p>
              </div>
              <p className="shrink-0 text-xs font-semibold text-[#475569] tabular-nums">
                Thử <span className="font-mono font-bold text-[#E11D48]">{mistakesLeft}/4</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {activeGrid.groups.map((group, groupIdx) => {
                const isTargetSelected = selectedThemeIdx === groupIdx;
                const { solvedCardClass, chipClass, letter } = getGroupThemeStyle(groupIdx);

                if (solvedGroupIds.includes(group.id)) {
                  return (
                    <div key={group.id} className={cn('col-span-2 rounded-xl border p-3 lg:col-span-1', solvedCardClass)}>
                      <p className="font-mono text-[11px] font-bold uppercase">
                        {letter} · {group.difficultyTier} · {group.categoryTitle}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {group.words.map((w) => (
                          <span key={w} className={cn('rounded-lg border px-2 py-0.5 font-mono text-xs font-bold', chipClass)}>{w}</span>
                        ))}
                      </div>
                      <p className="mt-2 text-xs leading-snug text-[#334155]">{group.explanationVi}</p>
                    </div>
                  );
                }

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      playThemeSelect();
                      setSelectedThemeIdx((prev) => (prev === groupIdx ? null : groupIdx));
                      setGridFeedback(null);
                    }}
                    aria-pressed={isTargetSelected}
                    className={cn(
                      'cursor-pointer touch-manipulation rounded-xl p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:p-3.5',
                      isTargetSelected ? 'bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/40' : 'bg-[#F7F5EE] hover:bg-[#EFECE3]',
                    )}
                  >
                    <span className="flex items-center justify-between gap-1 font-mono text-[11px] font-bold text-[#475569] uppercase sm:text-xs">
                      <span>{letter} · {group.difficultyTier}</span>
                      {isTargetSelected && <span className="text-[#1D4ED8] tabular-nums">{selectedGridWords.length}/4</span>}
                    </span>
                    <span className="mt-1 block text-xs font-bold leading-snug text-[#0F172A] sm:text-sm">{group.categoryTitle}</span>
                  </button>
                );
              })}
            </div>

            {gridFeedback && (
              <p className={cn(NOTE, TONE[gridFeedback.tone])} role="status">{gridFeedback.text}</p>
            )}

            {remainingGridWords.length === 0 && progress.solvedGridIds.includes(activeGrid.id) && (
              <FeedbackPulseCard
                puzzleId={activeGrid.id}
                submittedChoice={feedbackByPuzzle[activeGrid.id]}
                onSubmit={handleSubmitFeedbackPulse}
              />
            )}

            <div className="space-y-2 pt-1">
              {remainingGridWords.length > 0 ? (
                <>
                  {mistakesLeft > 0 ? (
                    <Button
                      onClick={() => {
                        playButtonPress();
                        handleCheckGridSelection();
                      }}
                      disabled={selectedGridWords.length !== 4}
                      className={cn(ACT_MAIN, 'w-full tabular-nums')}
                    >
                      Kiểm tra ({selectedGridWords.length}/4)
                    </Button>
                  ) : (
                    <Button
                      variant="tohe"
                      onClick={() => {
                        playButtonPress();
                        handleRevealAllGrid();
                      }}
                      className={cn(ACT_MAIN, 'w-full')}
                    >
                      Xem đáp án
                    </Button>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        playBambooSlide();
                        handleShuffleRemainingGrid();
                      }}
                      className={cn(ACT, 'px-2')}
                    >
                      <Shuffle className="size-3.5" aria-hidden="true" />
                      <span>Xáo trộn</span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        playButtonPress();
                        setSelectedGridWords([]);
                        setGridFeedback(null);
                      }}
                      disabled={selectedGridWords.length === 0}
                      className={cn(ACT, 'px-2')}
                    >
                      Bỏ chọn
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        playButtonPress();
                        handleHintTwoGridWords();
                      }}
                      disabled={mistakesLeft <= 0}
                      className={cn(ACT, 'px-2')}
                    >
                      Gợi ý 2 từ
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      playButtonPress();
                      selectGridPuzzle(safeGridIdx);
                    }}
                    className={ACT}
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Chơi lại</span>
                  </Button>
                  <Button
                    onClick={() => {
                      playButtonPress();
                      selectGridPuzzle(safeGridIdx + 1);
                    }}
                    className={ACT_MAIN}
                  >
                    <span>Bàn tiếp</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="bento-card p-4 sm:p-5 lg:col-span-7">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#475569]">
              Chọn 4 từ cùng chủ đề ({remainingGridWords.length} thẻ)
            </p>
            {remainingGridWords.length > 0 ? (
              <div className={cn('grid grid-cols-4 gap-2 sm:gap-2.5 lg:gap-3', isGridShaking && 'animate-shake')}>
                {remainingGridWords.map((word) => {
                  const selected = selectedGridWords.includes(word);
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => handleToggleGridWord(word)}
                      aria-pressed={selected}
                      className={cn(
                        'tactile-tile flex min-h-16 w-full min-w-0 items-center justify-center rounded-xl sm:rounded-2xl px-2 py-2.5 text-center text-xs sm:text-sm lg:text-base font-bold leading-snug break-words [overflow-wrap:anywhere] sm:min-h-[5.25rem] lg:min-h-[5.75rem] xl:min-h-[6.25rem] transition-colors duration-150',
                        selected && '!border-[#1D4ED8] !border-b-[#1E40AF] !bg-[#1D4ED8] !text-white shadow-sm scale-[1.02]',
                      )}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl bg-[#ECFDF5] px-4 py-6 text-center text-sm font-semibold text-[#065F46]">
                Đã giải xong cả 4 nhóm từ của bàn này!
              </p>
            )}
          </div>
        </section>
      )}

      {/* MODE 3: Đa nghĩa */}
      {activeMode === 'tricontext' && activeTri && (
        <section aria-label="1 từ 3 ngữ cảnh" className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          <div className="bento-card space-y-3 p-4 sm:p-5 lg:col-span-7">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">Điền 1 từ phù hợp cho cả 3 ngữ cảnh</h1>
                {isActivePuzzleVerified && (
                  <ToHeSealStamp label="Đã thẩm định Festival" tone="emerald" />
                )}
              </div>
              <p className="text-xs text-[#475569]">{activeModeHint}</p>
            </div>

            <div className="space-y-2.5">
              {activeTri.sentences.map((item, sIdx) => {
                const parts = item.sentenceWithBlank.split(/_{3,}/);
                return (
                  <div key={`${item.domain}-${sIdx}`} className="rounded-xl bg-[#FCFBF7] p-3.5">
                    <p className="text-[11px] font-bold text-[#1D4ED8]">Câu {sIdx + 1} · {item.domain}</p>
                    <p className="mt-1 text-sm font-medium leading-relaxed text-[#0F172A]">
                      {parts[0]}
                      <span
                        className={cn(
                          'mx-1 inline-block rounded-lg border px-2 py-0.5 font-mono text-xs font-bold tracking-wide',
                          triStatus === 'solved'
                            ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                            : triStatus === 'revealed'
                              ? 'border-[#CBD5E1] bg-white text-[#0F172A]'
                              : previewTriWord
                                ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                                : 'border-dashed border-[#94A3B8] bg-white text-[#64748B]',
                        )}
                      >
                        {previewTriWord ?? '___'}
                      </span>
                      {parts.length > 1 ? parts.slice(1).join('___') : ''}
                    </p>
                    {triStatus !== 'idle' && (
                      <p className="mt-1.5 text-xs text-[#475569]">
                        <strong className="text-[#0F172A]">Nghĩa trong câu: </strong>
                        {item.meaningInContextVi}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bento-card space-y-3 p-4 sm:p-5 lg:col-span-5">
            {triShowHint && (
              <p className="rounded-xl bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                <strong>Gợi ý ({activeTri.answer[0]}{'_'.repeat(Math.max(1, activeTri.answer.length - 1))}):</strong>{' '}
                {activeTri.hintVi}
              </p>
            )}

            {triStatus === 'idle' && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#475569]">Chọn từ ứng viên</p>
                <div className={cn('grid grid-cols-2 gap-2', isTriShaking && 'animate-shake')}>
                  {activeTri.candidates.map((cand) => {
                    const isPicked = triInput.trim().toUpperCase() === cand.trim().toUpperCase();
                    const isTriedWrong = wrongTriCandidates.some((w) => w.toUpperCase() === cand.trim().toUpperCase());
                    return (
                      <button
                        key={cand}
                        type="button"
                        onClick={() => {
                          playTileTap();
                          submitTriGuess(cand);
                        }}
                        aria-pressed={isPicked}
                        className={cn(
                          'tactile-tile min-h-12 rounded-xl px-3 py-2 font-mono text-sm font-bold',
                          isTriedWrong
                            ? '!border-[#FECDD3] !bg-[#FFF1F2] !text-[#9F1239]'
                            : isPicked && '!border-[#1D4ED8] !border-b-[#1E40AF] !bg-[#1D4ED8] !text-white',
                        )}
                      >
                        {cand}
                      </button>
                    );
                  })}
                </div>
                <Input
                  value={triInput}
                  onChange={(e) => {
                    setTriInput(e.target.value);
                    setTriFeedback(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      submitTriGuess(triInput);
                    }
                  }}
                  placeholder={`Hoặc gõ từ (${activeTri.answer.length} ký tự)...`}
                  aria-label="Nhập từ khóa đáp án"
                  className="font-mono"
                />
              </div>
            )}

            {triFeedback && (
              <p className={cn(NOTE, triStatus === 'solved' ? TONE.success : TONE.close)} role="status">{triFeedback}</p>
            )}

            {triStatus !== 'idle' && (
              <div className="rounded-xl bg-[#EFF6FF] p-3 text-xs text-[#0F172A]">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-sm font-bold text-[#1D4ED8]">{activeTri.answer}</span>
                    {activeTri.ipa && <span className="font-mono text-[#475569]">{activeTri.ipa}</span>}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakInLanguage(activeTri.answer, activeTrackId)}
                    aria-label={`Phát âm ${activeTri.answer}`}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#1D4ED8] hover:bg-[#DBEAFE] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                  >
                    <Volume2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1.5 leading-relaxed text-[#334155]">{activeTri.lexicalNote}</p>
              </div>
            )}

            {triStatus === 'solved' && (
              <FeedbackPulseCard
                puzzleId={activeTri.id}
                submittedChoice={feedbackByPuzzle[activeTri.id]}
                onSubmit={handleSubmitFeedbackPulse}
              />
            )}

            <div className="space-y-2 pt-1">
              {triStatus === 'idle' ? (
                <>
                  <Button
                    onClick={() => {
                      playButtonPress();
                      submitTriGuess(triInput);
                    }}
                    className={cn(ACT_MAIN, 'w-full')}
                  >
                    Kiểm tra đáp án
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        playButtonPress();
                        setTriShowHint((prev) => !prev);
                      }}
                      className={ACT}
                    >
                      {triShowHint ? 'Ẩn gợi ý' : 'Gợi ý'}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        playButtonPress();
                        setTriInput(activeTri.answer);
                        setTriStatus('revealed');
                        setTriFeedback(`Đáp án: ${activeTri.answer} (${activeTri.ipa}).`);
                      }}
                      className={ACT}
                    >
                      Xem đáp án
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  <Button
                    onClick={() => {
                      playButtonPress();
                      startQuest(safePracticeQuestId);
                    }}
                    className={cn(ACT_MAIN, 'w-full')}
                  >
                    <Bot className="size-4" aria-hidden="true" />
                    <span>Luyện hội thoại AI</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      playButtonPress();
                      selectTriPuzzle(safeTriIdx + 1);
                    }}
                    className={cn(ACT, 'w-full')}
                  >
                    <span>Câu tiếp theo</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Craft Section Part 1: Mẹt Tò He 6 Khoa (Interactive Collectible Cabinet + Artisanal Hero Banner) */}
      <section aria-label="Mẹt Tò He 6 Khoa Festival" className="clay-stage-card overflow-hidden">
        <div className="grid grid-cols-1 items-center gap-4 border-b border-[#E2DFD5] bg-[#F7F5EE] md:grid-cols-12">
          <div className="space-y-2 p-4 sm:p-5 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E11D48]/30 bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#BE123C]">
                <Award className="size-3.5" aria-hidden="true" />
                MẸT TÒ HE DÂN GIAN · {unlockedFacultyCount}/6 ĐÃ NẶN
              </span>
            </div>
            <h2 className="font-serif text-lg font-bold tracking-tight text-[#0F172A] sm:text-xl">
              Mẹt Tò He 6 Khoa Festival — Giải 1 bài để nặn tượng từng khoa
            </h2>
            <p className="text-xs leading-relaxed text-[#475569]">
              Mỗi tượng Tò He gắn trên <strong>que tre</strong> và pha từ <strong>4 màu thực vật gốc</strong>{' '}
              thảo mộc tự nhiên (bột gạo, lá chàm, hoa hòe, quả gấc, nhọ nồi). Mở khóa tượng nào là vào thẳng
              hội thoại <strong>AI Parry</strong> của khoa đó.
            </p>
          </div>
          <div className="relative h-44 w-full overflow-hidden md:col-span-5 md:h-48">
            <picture className="block h-full w-full">
              <source srcSet={TOHE_HERO_ART.avif} type="image/avif" />
              <source srcSet={TOHE_HERO_ART.webp} type="image/webp" />
              <img
                src={TOHE_HERO_ART.webp}
                width={TOHE_HERO_ART.width}
                height={TOHE_HERO_ART.height}
                alt="Xưởng nặn Tò He thủ công dân gian với que tre và 4 màu thực vật gốc"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </picture>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F7F5EE] via-[#F7F5EE]/20 to-transparent md:via-transparent"
            />
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <MetToHeGrid
            progress={progress}
            onSculptFaculty={handleSculptFacultyFromMet}
          />
        </div>
      </section>

      {/* Craft Section Part 2: Cúp Mẹt Tò He 6 Khoa Festival (Honest Live Telemetry) + Editorial Strip */}
      <section aria-label="Cúp Mẹt Tò He và Điểm khác biệt" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Live Faculty Cup */}
        <div className="bento-card flex flex-col justify-between space-y-3 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
                <Trophy className="size-4 text-[#D97706]" aria-hidden="true" />
                <span>Cúp Mẹt Tò He 6 Khoa Festival</span>
              </h2>
              <span className="rounded-full bg-[#F7F5EE] px-2 py-0.5 font-mono text-[10px] font-bold text-[#475569]">
                {liveTelemetry.online ? 'D1 Live' : 'Offline ready'}
              </span>
            </div>

            <div className="space-y-2">
              {facultyCupRows.map((row, idx) => {
                const barPct =
                  row.sessions > 0
                    ? Math.max(10, Math.round((row.sessions / maxCupSessions) * 100))
                    : 0;
                return (
                  <div key={row.track.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-4 font-mono text-[11px] font-bold text-[#64748B]">
                          #{idx + 1}
                        </span>
                        <ToHeArtifact
                          trackId={row.track.id}
                          variant="thumb"
                          size={24}
                          moldingProgress={row.sessions > 0 || row.localSolved > 0 ? 1 : 0.3}
                        />
                        <span className="truncate font-bold text-[#0F172A]">
                          {row.meta.code} · {row.track.shortLabel}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                        {row.sessions > 0
                          ? `${row.sessions} lượt · ${row.avgScore}đ TB${row.figurinesSculpted > 0 ? ` · ${row.figurinesSculpted} tượng` : ''}`
                          : row.localSolved > 0
                            ? `${row.localSolved} câu (máy bạn)`
                            : 'Chưa có lượt'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: row.meta.accentHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bamboo-divider" />

          <div className="space-y-1 text-xs text-[#475569]">
            <p className="font-medium text-[#0F172A]">
              {liveTelemetry.totalSessions > 0
                ? `Dữ liệu thực tế trực tiếp: ${liveTelemetry.totalSessions} phiên luyện tập${
                    liveTelemetry.totalFeedback > 0
                      ? ` và ${liveTelemetry.totalFeedback} góp ý người chơi`
                      : ''
                  }.`
                : 'Chơi thử & góp ý nhanh trong 3 giây để cải thiện trải nghiệm.'}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] underline decoration-[#BFDBFE] underline-offset-2 hover:decoration-[#1D4ED8]"
            >
              <span>Quay lại Tiệm Tò He Craft →</span>
            </Link>
          </div>
        </div>

        {/* Right: Editorial Strip */}
        <div className="bento-card flex flex-col justify-between space-y-3 p-4 sm:p-5 lg:col-span-7">
          <div className="space-y-3">
            <h2 className="text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
              Vì sao Tò He khác app học từ thông thường?
            </h2>
            <div className="grid gap-2.5 md:grid-cols-3">
              {[
                {
                  title: 'Học số lượng từ → Rèn sắc thái',
                  body: 'App phổ thông dạy bạn nói ĐƯỢC. Tò He rèn cùng một ý nói theo 5 bậc độ trang trọng — để bạn nói ĐÚNG hoàn cảnh và không bị hiểu nhầm văn hóa.',
                },
                {
                  title: 'AI chat tự do → Chấm theo rubric',
                  body: 'Mỗi lượt được chấm bằng bộ ngữ dụng học chạy dưới 5ms, không cần mạng — dùng được ngay trong lớp wifi yếu. AI lớn chỉ hỗ trợ thêm khi có key.',
                },
                {
                  title: 'Học một mình → Live Showdown',
                  body: 'Giáo viên mở phòng trên máy chiếu, học sinh quét QR bằng điện thoại — bảng điểm và bản đồ bẫy sắc thái cập nhật qua Cloudflare D1.',
                },
              ].map((row) => (
                <div key={row.title} className="rounded-xl border border-[#E2DFD5]/70 bg-[#FCFBF7] p-3.5">
                  <p className="text-xs font-bold text-[#1D4ED8]">{row.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    <RichText text={row.body} />
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="rounded-xl bg-[#F7F5EE] px-3.5 py-2.5 text-xs text-[#475569]">
            <strong className="text-[#0F172A]">Mẹo:</strong> Các từ khóa màu xanh dương đều chạm
            được để mở định nghĩa nhanh. Bật loa ở từng thẻ từ để nghe phát âm bản ngữ 6 ngôn ngữ Festival.
          </p>
        </div>
      </section>

      <footer className="space-y-2 pt-1 text-xs text-[var(--text-secondary)]">
        {/* Liên kết phụ chỉ hiện trên mobile — header thu gọn không chứa chúng */}
        <nav aria-label="Liên kết phụ (mobile)" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:hidden">
          {[
            { href: '/account', label: 'Tài khoản' },
            { href: '/profiles', label: 'Hồ sơ' },
            { href: '/stage', label: 'Mẹt Hội Trường' },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="target-min-24 rounded-md font-semibold text-[#334155] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{SITE_CONFIG.name} · Nguyễn Thanh Thế</span>
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              setStudioOpen(true);
            }}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 font-semibold text-[#334155] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <PlusCircle className="size-3.5" aria-hidden="true" />
            <span>Soạn kịch bản</span>
          </button>
        </div>
      </footer>

      {/* Coach bar "Học nhanh 60 giây" — không chặn, người chơi vẫn bấm được trang */}
      {tutorialActive && tutorialStep !== null && (
        <div
          role="status"
          aria-label="Hướng dẫn học nhanh"
          className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 z-40 max-w-md sm:left-6 sm:right-auto"
        >
          <div className="bento-card border-[#1D4ED8]/40 p-4 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                <GraduationCap className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Học nhanh 60 giây · bước {tutorialStep + 1}/5</span>
              </p>
              <button
                type="button"
                onClick={finishTutorial}
                className="inline-flex min-h-8 cursor-pointer items-center rounded-lg px-2 text-xs font-semibold text-[#475569] hover:text-[#1D4ED8]"
              >
                Bỏ qua
              </button>
            </div>

            <div className="mt-2 text-xs leading-relaxed text-[#0F172A]">
              {tutorialStep === 0 && (
                <RichText text="Độ trang trọng (Register) = cùng một ý nhưng đổi cách nói tùy người nghe. Báo tin cho sếp ≠ báo tin cho bạn. Tò He rèn đúng kỹ năng khiến người có IELTS vẫn bị nhận xét 'hơi cộc lốc'." />
              )}
              {tutorialStep === 1 && (
                <span>
                  Đây là <strong>khay từ</strong> — 5 cách nói cùng ý &ldquo;thông báo tin&rdquo;:{' '}
                  <strong className="text-[#0F172A]">tell</strong> thân mật (A2) →{' '}
                  <strong className="text-[#0F172A]">apprise</strong> trang trọng (C2). Nhiệm vụ của
                  bạn: xếp mỗi từ vào đúng bậc của nó để tô màu tượng Tò He.
                </span>
              )}
              {tutorialStep === 2 && (
                <span>
                  Tôi đặt giúp <strong className="text-[#0F172A]">tell</strong> vào bậc A2 — thân mật
                  nhất, dùng khi nói với bạn bè. Bấm &ldquo;Đến lượt bạn&rdquo; để tự tay xếp một từ.
                </span>
              )}
              {tutorialStep === 3 && (
                <RichText text="Giờ bạn thử: chạm 1 từ ở khay → chạm ô trống để đặt. Ô chỉ ghi BẬC (A2…C2) chứ không ghi nghĩa — hãy suy theo ngữ cảnh. Mẹo: bật nút 'Gợi ý nghĩa Việt' ở góc trên." />
              )}
              {tutorialStep === 4 && (
                <span>
                  Chuẩn! Xếp đủ 5 ô rồi bấm &ldquo;Kiểm tra thứ tự&rdquo; — đúng 5/5 ={' '}
                  <strong className="text-[#059669]">+100 điểm + Chuỗi</strong> và mở khóa tượng Tò He
                  trên Mẹt.
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={cn(
                      'h-1.5 rounded-full transition-[width,background-color]',
                      step === tutorialStep ? 'w-5 bg-[#1D4ED8]' : 'w-1.5 bg-[#CBD5E1]',
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {tutorialStep > 0 && tutorialStep < 4 && (
                  <Button variant="outline" onClick={() => setTutorialStep((prev) => (prev ?? 1) - 1)} className="min-h-9 px-3 text-xs">
                    Quay lại
                  </Button>
                )}
                {tutorialStep === 0 && (
                  <Button onClick={() => setTutorialStep(1)} className="min-h-9 px-4 text-xs">
                    Bắt đầu 60 giây
                  </Button>
                )}
                {tutorialStep === 1 && (
                  <Button
                    onClick={() => {
                      autoPlaceDemo();
                      setTutorialStep(2);
                    }}
                    className="min-h-9 px-4 text-xs"
                  >
                    Tiếp
                  </Button>
                )}
                {tutorialStep === 2 && (
                  <Button
                    onClick={() => {
                      setTutorialStep(3);
                    }}
                    className="min-h-9 px-4 text-xs"
                  >
                    Đến lượt bạn
                  </Button>
                )}
                {tutorialStep === 4 && (
                  <Button onClick={finishTutorial} className="min-h-9 px-4 text-xs">
                    Vào chơi!
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mẹt Tò He Modal */}
      <Modal
        open={metModalOpen}
        onClose={() => setMetModalOpen(false)}
        title={`Mẹt Tò He 6 Khoa Festival (${unlockedFacultyCount}/6 tượng đã nặn)`}
        size="max-w-4xl"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#475569]">
            Hoàn thành tối thiểu 1 câu ở bất kỳ chế độ nào của một khoa để nặn xong tượng Tò He gắn
            que tre với 4 màu thực vật thảo mộc (bột gạo, lá chàm, hoa hòe, quả gấc, nhọ nồi).
          </p>
          <MetToHeGrid
            progress={progress}
            onSculptFaculty={handleSculptFacultyFromMet}
            compact
          />
        </div>
      </Modal>

      {/* Daily Challenge Share Card Modal */}
      <Modal
        open={dailyShareOpen}
        onClose={() => setDailyShareOpen(false)}
        title={
          todayDaily
            ? `Tò He Hôm Nay · Sắc thái #${todayDaily.challengeNumber}`
            : 'Thẻ Tò He Hôm Nay'
        }
        size="max-w-md"
      >
        {todayDaily && (
          <div className="space-y-4">
            <div className="paper-craft-surface flex flex-col items-center rounded-2xl p-4 text-center">
              <div className="clay-pedestal flex items-center justify-center rounded-full p-2">
                <ToHeArtifact
                  trackId={todayDaily.trackId}
                  variant="stage"
                  size={104}
                  moldingProgress={1}
                  state="celebrate"
                  interactiveTilt
                />
              </div>
              <ToHeSealStamp
                label={`Sắc thái #${todayDaily.challengeNumber} · ${todayDaily.facultyShortName}`}
                tone="crimson"
                className="mt-1"
              />
              <p className="mt-2 text-sm font-bold text-[#0F172A]">
                {todayDaily.puzzleTitle}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-1">
                {TOHE_PIGMENT_STEPS.map((step) => (
                  <span
                    key={step.level}
                    style={{ backgroundColor: step.bg, color: step.hex, borderColor: step.hex }}
                    className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-black"
                  >
                    {step.level}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs font-semibold text-[#059669]">
                5/5 chuẩn
                {todayRecord ? ` · ${todayRecord.elapsedSec}s` : ''}
                {dailyProgress.streak > 0 ? ` · Chuỗi ${dailyProgress.streak} ngày` : ''}
              </p>
            </div>

            <pre className="whitespace-pre-wrap rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 font-mono text-xs leading-relaxed text-[#0F172A]">
              {dailyShareText}
            </pre>

            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setDailyShareOpen(false)} className="min-h-10 text-xs">
                Đóng
              </Button>
              <Button onClick={handleCopyDailyShare} className="min-h-10 text-xs">
                {copiedDailyShare ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                <span>{copiedDailyShare ? 'Đã sao chép thẻ' : 'Sao chép khoe bạn'}</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={howToOpen} onClose={() => setHowToOpen(false)} title="Cách chơi Tò He" size="max-w-md">
        <ol className="space-y-2 text-xs leading-relaxed text-[#334155]">
          <li><strong className="text-[#0F172A]">Thang từ:</strong> chạm thẻ ở khay để xếp vào 5 bậc từ thân mật (A2) đến trang trọng (C2), đồng thời nặn tượng Tò He từ bột gạo lên sắc thái chuẩn.</li>
          <li><strong className="text-[#0F172A]">Nối chủ đề:</strong> chọn chủ đề A·B·C·D làm đích hoặc chọn thẳng 4 từ cùng nhóm. Tối đa 4 lượt thử sai.</li>
          <li><strong className="text-[#0F172A]">Đa nghĩa:</strong> chọn từ khớp cả 3 ngữ cảnh, sau đó luyện hội thoại AI Parry.</li>
        </ol>
        <p className="mt-3 rounded-xl bg-[#F7F5EE] p-3 text-xs leading-relaxed text-[#334155]">
          <RichText text="Tò He rèn ngữ dụng: nói đúng hoàn cảnh, giữ thể diện và chọn đúng register. Các từ khóa màu xanh trong app đều bấm được để xem giải thích." />
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Button
            onClick={() => {
              setHowToOpen(false);
              setTutorialStep(0);
            }}
            className="min-h-10 text-xs"
          >
            Học nhanh 60 giây
          </Button>
          <Button variant="outline" onClick={() => setHowToOpen(false)} className="min-h-10 text-xs">Đã hiểu</Button>
        </div>
      </Modal>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Chia sẻ kết quả Tò He" size="max-w-md">
        <pre className="whitespace-pre-wrap rounded-xl bg-[#F7F5EE] p-3 font-mono text-xs leading-relaxed text-[#0F172A]">{shareText}</pre>
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="outline" onClick={() => setShareOpen(false)} className="min-h-10 text-xs">Đóng</Button>
          <Button onClick={handleCopyShare} className="min-h-10 text-xs">
            {copiedShare ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            <span>{copiedShare ? 'Đã sao chép' : 'Sao chép kết quả'}</span>
          </Button>
        </div>
      </Modal>

      <QuestStudioModal open={studioOpen} onClose={() => setStudioOpen(false)} />
    </div>
  );
}
