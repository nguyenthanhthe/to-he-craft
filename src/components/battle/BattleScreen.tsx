'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  MessageSquare,
  PenLine,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { NPCEmotion, QuestTurn, Resolution, TacticalCard } from '@/types';
import { cn, formatScore } from '@/lib/utils';
import {
  getFigurineByCampaignId,
  TOHE_FIGURINES,
  type ToHeFigurineMeta,
} from '@/lib/artCatalog';
import { inferSpeechLang, speakInLanguage, type SpeechLangKey } from '@/lib/speech';
import { resolveQuestById, useGameStore } from '@/store/game-store';
import { anonCode, useProfileStore } from '@/store/profile-store';
import { Button, LangText, Tabs, type TabItem } from '@/components/ui';
import {
  playSoftWarning,
  playStreakChime,
  playSuccessChime,
  playTileTap,
  playToTeWhistle,
  playVictoryCelebration,
} from '@/lib/audioFeedback';
import { AiParryPanel } from './AiParryPanel';
import { PhrasePanel } from './PhrasePanel';

/* ------------------------------ constants ----------------------------- */

const EMOTION_LABEL: Record<NPCEmotion, string> = {
  neutral: 'Đang lắng nghe',
  happy: 'Cởi mở',
  impressed: 'Đánh giá cao',
  awkward: 'Ngập ngừng',
  shocked: 'Bất ngờ',
  angry: 'Dè dặt',
};

const PORTRAIT_MOTION: Record<
  NPCEmotion,
  { scale: number; rotate: number; y: number }
> = {
  neutral: { scale: 1, rotate: 0, y: 0 },
  happy: { scale: 1.05, rotate: -2, y: -3 },
  impressed: { scale: 1.08, rotate: 3, y: -5 },
  awkward: { scale: 0.96, rotate: -4, y: 1 },
  shocked: { scale: 1.03, rotate: 5, y: -2 },
  angry: { scale: 0.95, rotate: -5, y: 2 },
};

const LANG_SHORT_LABEL: Record<SpeechLangKey, string> = {
  en: 'EN · English',
  jp: 'JA · 日本語',
  kr: 'KR · 한국어',
  fr: 'FR · Français',
  cn: 'ZH · 中文',
  ru: 'RU · Русский',
  vi: 'VI · Tiếng Việt',
};

const FRENCH_TEXT_RE =
  /[àâæçéèêëîïôœùûüÿ]|\b(bonjour|merci|professeur|vous|selon|votre|puis-je|excusez|pourriez|c['’]est|travaill|d['’]accord)\b/i;

function resolveDialogueLang(
  campaignId: string,
  npcLine: string,
  languageBadge?: string,
): SpeechLangKey {
  if (/[\uac00-\ud7af]/.test(npcLine)) return 'kr';
  if (/[\u3040-\u30ff]/.test(npcLine)) return 'jp';
  if (/[\u4e00-\u9fff]/.test(npcLine)) return 'cn';
  if (/[\u0400-\u04ff]/.test(npcLine)) return 'ru';

  const idLower = campaignId.toLowerCase();
  if (idLower.includes('khoa-phap') || idLower.includes('fr-')) {
    return FRENCH_TEXT_RE.test(npcLine) ? 'fr' : 'en';
  }
  if (idLower.includes('jp') || idLower.includes('ho-dinh') || idLower.includes('japan')) return 'jp';
  if (idLower.includes('kr') && !idLower.includes('cn-kr')) return 'kr';
  if (idLower.includes('cn') || idLower.includes('gate')) return 'cn';
  if (idLower.includes('ru') || idLower.includes('moscow') || idLower.includes('nga')) return 'ru';

  if (languageBadge) {
    const badgeLower = languageBadge.toLowerCase();
    if (badgeLower.includes('kr') || badgeLower.includes('hàn') || badgeLower.includes('한국')) return 'kr';
    if (badgeLower.includes('jp') || badgeLower.includes('ja') || badgeLower.includes('nhật') || badgeLower.includes('日本')) return 'jp';
    if (badgeLower.includes('fr') || badgeLower.includes('pháp') || badgeLower.includes('fran')) return 'fr';
    if (badgeLower.includes('cn') || badgeLower.includes('zh') || badgeLower.includes('trung') || badgeLower.includes('中文')) return 'cn';
    if (badgeLower.includes('ru') || badgeLower.includes('nga') || badgeLower.includes('рус')) return 'ru';
    return inferSpeechLang(languageBadge);
  }

  return getFigurineByCampaignId(campaignId).trackId;
}

function resolveFigurineMeta(
  campaignId: string,
  languageBadge?: string,
): ToHeFigurineMeta {
  const byId = getFigurineByCampaignId(campaignId);
  if (byId.trackId !== 'en' || campaignId.toLowerCase().includes('en') || campaignId.toLowerCase().includes('homies')) {
    return byId;
  }
  if (languageBadge) {
    const lang = resolveDialogueLang(campaignId, '', languageBadge);
    return lang !== 'vi' ? TOHE_FIGURINES[lang] ?? byId : byId;
  }
  return byId;
}

function mapFacultyToCode(rawFaculty: string | null | undefined, fallbackCode: string): string {
  if (!rawFaculty) return fallbackCode;
  const f = rawFaculty.trim();
  if (['EN', 'KR', 'JP', 'FR', 'CN', 'RU', 'UET', 'CNN'].includes(f)) return f;
  if (f.includes('Nhật')) return 'JP';
  if (f.includes('Hàn')) return 'KR';
  if (f.includes('Pháp')) return 'FR';
  if (f.includes('Trung')) return 'CN';
  if (f.includes('Nga')) return 'RU';
  if (f.includes('CNN') || f.includes('Chuyên Ngoại ngữ')) return 'CNN';
  if (f.includes('UET') || f.includes('Công nghệ')) return 'UET';
  if (f.includes('Anh')) return 'EN';
  return fallbackCode;
}

const CEFR_BADGE_CLASS: Record<string, string> = {
  A2: 'cefr-badge-a2',
  B1: 'cefr-badge-b1',
  B2: 'cefr-badge-b2',
  C1: 'cefr-badge-c1',
  C2: 'cefr-badge-c2',
};

type CardWithMeta = TacticalCard & {
  cefr?: string;
  cefrLevel?: string;
  tone?: string;
  toneLabel?: string;
  register?: string;
};

type TurnWithMeta = QuestTurn & {
  cefr?: string;
  cefrLevel?: string;
  tone?: string;
  toneLabel?: string;
  register?: string;
};

function getCefrBadgeClass(level: string): string {
  const normalized = level.trim().toUpperCase();
  return (
    CEFR_BADGE_CLASS[normalized] ??
    'border border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A]'
  );
}

function stripLeadingSymbolEmoji(text: string): string {
  return text.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\s]+/u, '').trim();
}

function getMeterStatusText(value: number): string {
  if (value >= 75) return 'Tốt';
  if (value >= 45) return 'Ổn định';
  if (value > 0) return 'Cần lưu ý';
  return 'Cần điều chỉnh';
}

/* --------------------------- pragmatic meter -------------------------- */

function InteractionMeter({
  label,
  value,
  delta,
}: {
  label: string;
  value: number;
  delta?: number | null;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const statusText = getMeterStatusText(clamped);
  const isLow = clamped <= 25;

  return (
    <div className="bento-card min-w-0 p-3 sm:p-3.5">
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-xs font-bold text-[#0F172A]">
          {label}
        </span>
        <div className="flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums">
          {delta !== undefined && delta !== null && (
            <span
              className={cn(
                'rounded-md border px-1.5 py-0.5 text-[11px] font-bold',
                delta >= 0
                  ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
              )}
            >
              {delta >= 0 ? `+${delta}` : delta}
            </span>
          )}
          <span className="font-bold text-[#0F172A]">{clamped}</span>
          <span className="text-[11px] text-[#475569]">/100</span>
        </div>
      </div>

      <progress
        value={clamped}
        max={100}
        className={cn('editorial-progress mt-2 block w-full', isLow && 'is-warning')}
        aria-label={label}
      />

      <div className="mt-1.5 flex items-center justify-between text-[11px]">
        <span
          className={cn(
            'font-medium',
            isLow ? 'font-semibold text-[#D97706]' : 'text-[#475569]',
          )}
        >
          {statusText}
        </span>
      </div>
    </div>
  );
}

/* ----------------------- cultural coach drawer ----------------------- */

function CulturalCoachCard({
  resolution,
  turn,
  turnNumber,
  dialogueLang,
  nextLabel,
  onContinue,
}: {
  resolution: Resolution;
  turn: QuestTurn;
  turnNumber: number;
  dialogueLang: SpeechLangKey;
  nextLabel: string;
  onContinue: () => void;
}) {
  const [aiVote, setAiVote] = useState<'up' | 'down' | null>(null);
  const isAiParry = resolution.source === 'ai-parry';
  const cleanNoteTitle = stripLeadingSymbolEmoji(resolution.culturalNoteTitle);
  const verdictSoundRef = useRef(false);

  /* Phản hồi âm thanh thời gian thực cho từng lượt: combo → chuông mừng,
     tốt → chime leo bậc theo chuỗi, chưa đạt → cảnh báo nhẹ. */
  useEffect(() => {
    if (verdictSoundRef.current) return;
    verdictSoundRef.current = true;
    if (resolution.causedKnockout) {
      playSoftWarning();
      return;
    }
    if (resolution.isCombo) {
      playVictoryCelebration();
      return;
    }
    if (resolution.vibeDelta > 0) {
      const streakEstimate =
        resolution.streakMultiplier >= 2
          ? 4
          : resolution.streakMultiplier >= 1.5
            ? 3
            : resolution.streakMultiplier >= 1.2
              ? 2
              : 1;
      if (streakEstimate >= 2) playStreakChime(streakEstimate);
      else playSuccessChime();
      return;
    }
    playSoftWarning();
  }, [resolution]);

  return (
    <section
      aria-label="Phân tích ngữ dụng và gợi ý diễn đạt"
      className="bento-card border-[#1D4ED8]/40 p-4 sm:p-5"
    >
      {/* Drawer Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
        <div className="flex items-center gap-2">
          <BookOpen
            className="h-4 w-4 shrink-0 text-[#1D4ED8]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-bold text-[#0F172A]">
            Góc nhìn văn hóa
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isAiParry && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold',
                resolution.evaluationMode === 'llm'
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                  : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]',
              )}
            >
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {resolution.evaluationMode === 'llm'
                  ? 'AI LLM (Cloudflare Edge)'
                  : 'Offline Heuristic (<5ms)'}
              </span>
            </span>
          )}
          <span className="rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#475569]">
            Lượt 0{turnNumber}
          </span>
        </div>
      </div>

      {resolution.causedKnockout && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
            aria-hidden="true"
          />
          <div className="min-w-0 text-xs">
            <p className="font-bold text-[#92400E]">
              Nhịp hội thoại chạm ngưỡng 0 tại lượt 0{turnNumber}
            </p>
            <p className="mt-0.5 text-[#92400E]/90">
              Xem ghi chú ngữ dụng bên dưới để điều chỉnh cách mở lời.
            </p>
          </div>
        </div>
      )}

      {/* Sent line + Partner reaction */}
      <div className="mt-3 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
          Bạn đã nói
        </span>
        <p className="mt-1 break-words text-sm font-semibold text-[#0F172A]">
          “<LangText lang={dialogueLang}>{resolution.spokenText}</LangText>”
        </p>

        <div className="mt-3 border-t border-[#E2DFD5] pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0F172A]">
              {turn.speakerName}
            </span>
            <span className="rounded-md border border-[#E2DFD5] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569]">
              {EMOTION_LABEL[resolution.npcEmotion]}
            </span>
          </div>
          <LangText
            as="p"
            lang={dialogueLang}
            className="mt-1 break-words text-xs leading-relaxed text-[#475569] sm:text-sm"
          >
            {resolution.npcReply}
          </LangText>
        </div>
      </div>

      {/* 3-Tile Bento Metric Breakdown */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] px-2.5 py-2">
          <div className="text-[11px] font-medium text-[#475569]">Rõ ý</div>
          <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F172A]">
            {resolution.clarityDelta >= 0
              ? `+${resolution.clarityDelta}`
              : resolution.clarityDelta}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] px-2.5 py-2">
          <div className="text-[11px] font-medium text-[#475569]">
            Đồng điệu
          </div>
          <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F172A]">
            {resolution.vibeDelta >= 0
              ? `+${resolution.vibeDelta}`
              : resolution.vibeDelta}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] px-2.5 py-2">
          <div className="text-[11px] font-medium text-[#475569]">Điểm</div>
          <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#1D4ED8]">
            +{formatScore(resolution.turnPoints)}
          </div>
        </div>
      </div>

      {/* Cultural coaching explanation */}
      <div className="mt-3 rounded-xl border border-[#E2DFD5] bg-white p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 break-words text-xs font-bold text-[#1D4ED8] sm:text-sm">
            {cleanNoteTitle || resolution.culturalNoteTitle}
          </h3>
          {isAiParry && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Góp ý AI hữu ích"
                aria-pressed={aiVote === 'up'}
                onClick={() => setAiVote((v) => (v === 'up' ? null : 'up'))}
                className={cn(
                  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors',
                  aiVote === 'up'
                    ? 'border-[#059669] bg-[#ECFDF5] text-[#059669]'
                    : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]',
                )}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Góp ý AI chưa sát"
                aria-pressed={aiVote === 'down'}
                onClick={() =>
                  setAiVote((v) => (v === 'down' ? null : 'down'))
                }
                className={cn(
                  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors',
                  aiVote === 'down'
                    ? 'border-[#D97706] bg-[#FFFBEB] text-[#D97706]'
                    : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]',
                )}
              >
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
        <p className="mt-1 break-words text-xs leading-relaxed text-[#475569] sm:text-sm">
          {resolution.culturalNoteBody}
        </p>
      </div>

      {/* Useful expressions */}
      {turn.expectedKeywords.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-[#0F172A]">Từ khóa nên nhớ</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {turn.expectedKeywords.map((kw) => {
              const matched = resolution.matchedKeywords?.some(
                (m) => m.toLowerCase() === kw.toLowerCase(),
              );
              return (
                <span
                  key={kw}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-xs',
                    matched
                      ? 'border-[#A7F3D0] bg-[#ECFDF5] font-semibold text-[#065F46]'
                      : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]',
                  )}
                >
                  {matched && (
                    <CheckCircle2
                      className="h-3 w-3 shrink-0 text-[#059669]"
                      aria-hidden="true"
                    />
                  )}
                  <LangText lang={dialogueLang}>{kw}</LangText>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-4">
        <Button
          variant="primary"
          className="tactile-btn w-full"
          onClick={onContinue}
        >
          <span>{nextLabel}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}

/* --------------------- conversation mission screen -------------------- */

export function BattleScreen({ onExit }: { onExit?: () => void } = {}) {
  const activeLandmarkId = useGameStore((s) => s.activeLandmarkId);
  const turnIndex = useGameStore((s) => s.turnIndex);
  const clarity = useGameStore((s) => s.clarity);
  const vibe = useGameStore((s) => s.vibe);
  const score = useGameStore((s) => s.score);
  const phase = useGameStore((s) => s.phase);
  const resolution = useGameStore((s) => s.resolution);
  const history = useGameStore((s) => s.history);
  const inputMode = useGameStore((s) => s.inputMode);
  const hintUsed = useGameStore((s) => s.hintUsed);

  const setInputMode = useGameStore((s) => s.setInputMode);
  const activateHint = useGameStore((s) => s.useHint);
  const answerWithCard = useGameStore((s) => s.answerWithCard);
  const continueAfterResolution = useGameStore(
    (s) => s.continueAfterResolution,
  );
  const quitToMap = useGameStore((s) => s.quitToMap);

  const landmark = resolveQuestById(activeLandmarkId ?? '');
  const turn = landmark?.turns[turnIndex];

  const prefersReduced = useReducedMotion();
  const [translationTurn, setTranslationTurn] = useState<number | null>(null);
  const postedSessionRef = useRef<string | null>(null);

  if (!landmark || !turn) return null;

  const turnMeta = turn as TurnWithMeta;
  const turnCefr = turnMeta.cefrLevel ?? turnMeta.cefr;
  const turnTone = turnMeta.toneLabel ?? turnMeta.tone ?? turnMeta.register;
  const figurine = resolveFigurineMeta(landmark.id, landmark.languageBadge);
  const dialogueLang = resolveDialogueLang(
    landmark.id,
    turn.npcLine,
    landmark.languageBadge,
  );

  const canAnswer = phase === 'countdown';
  const isLast = turnIndex >= landmark.turns.length - 1;
  const activeTab: 'cards' | 'phrase' | 'ai-parry' =
    inputMode === 'ai-parry' ? 'ai-parry' : inputMode === 'phrase' ? 'phrase' : 'cards';
  const showTranslation = translationTurn === turn.turnNumber || hintUsed;

  const currentEmotion: NPCEmotion =
    resolution?.npcEmotion ??
    history[history.length - 1]?.emotion ??
    'neutral';

  const nextLabel =
    resolution && (resolution.causedKnockout || isLast)
      ? 'Xem tổng kết hội thoại'
      : 'Tiếp tục lượt sau';

  const modeTabItems: TabItem<'cards' | 'phrase' | 'ai-parry'>[] = [
    {
      id: 'cards',
      label: 'Thẻ phản xạ',
      icon: <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'phrase',
      label: 'Ghép câu',
      icon: <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'ai-parry',
      label: 'Phản biện AI',
      icon: <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
  ];

  const handleExit = () => {
    if (onExit) {
      onExit();
    } else {
      quitToMap();
    }
  };

  const handleContinue = () => {
    const willFinish = Boolean(resolution && (resolution.causedKnockout || isLast));
    setTranslationTurn(null);
    continueAfterResolution();

    if (!willFinish) return;
    if (!resolution?.causedKnockout) {
      playToTeWhistle();
    }

    const store = useGameStore.getState();
    const res = store.result;
    if (!res) return;
    const sessionKey = `${res.landmarkId}:${store.battleStartedAt ?? res.durationSeconds}`;
    if (postedSessionRef.current === sessionKey) return;
    postedSessionRef.current = sessionKey;

    const profile = useProfileStore.getState().profile;
    const positiveTurns = res.history.filter((h) => h.vibeDelta > 0).length;
    const firstTryAccuracy =
      res.history.length > 0
        ? Math.round((positiveTurns / res.history.length) * 100)
        : undefined;
    const lastSource = res.history[res.history.length - 1]?.source ?? 'card';
    const mode =
      lastSource === 'ai-parry'
        ? 'ai-parry'
        : lastSource === 'phrase'
          ? 'phrase'
          : 'cards';
    const failedTrap =
      res.knockout && res.knockoutTurn !== null
        ? (landmark.turns[res.knockoutTurn - 1]?.trapName ?? null)
        : null;

    void fetch('/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        kind: 'session',
        anonCode: profile ? anonCode(profile.id) : undefined,
        faculty: mapFacultyToCode(profile?.faculty ?? store.faculty, figurine.code),
        mode,
        campaignId: res.landmarkId,
        score: res.finalScore,
        firstTryAccuracy,
        durationSec: res.durationSeconds,
        completed: !res.knockout,
        confidence: null,
        failedTrap,
      }),
    }).catch(() => {});
  };

  return (
    <div className="touch-manipulation min-h-screen overflow-x-hidden bg-[#F7F5EE] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#0F172A]">
      {/* Standalone Navigation Header (used when rendered outside GameShell) */}
      {onExit && (
        <header className="border-b border-[#E2DFD5] bg-white">
          <div className="mx-auto flex w-full max-w-[800px] items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="tactile-btn min-h-9 shrink-0 gap-1.5 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Quay về</span>
              </button>
              <span className="truncate rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-1 font-mono text-[11px] font-bold text-[#1D4ED8]">
                {landmark.languageBadge}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2 font-mono text-xs font-bold tabular-nums">
              <span className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[#1D4ED8]">
                {formatScore(score)} điểm
              </span>
            </div>
          </div>
        </header>
      )}

      {/* ---------------- Centered 800px Single-Column Workspace ---------------- */}
      <div className="mx-auto w-full max-w-[800px] space-y-4 px-3.5 pt-4 sm:px-6 sm:pt-5">
        {/* Crisp 1-line NHIỆM VỤ Header Bar */}
        <div className="bento-card flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded-md bg-[#1D4ED8] px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
              NHIỆM VỤ
            </span>
            <h1 className="min-w-0 truncate text-xs font-bold text-[#0F172A] sm:text-sm">
              {landmark.questTitle}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-bold tabular-nums">
            <span className="rounded-md border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 text-[#0F172A]">
              Lượt {turn.turnNumber}/{landmark.turns.length}
            </span>
            {!onExit && (
              <span className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[#1D4ED8]">
                {formatScore(score)} đ
              </span>
            )}
          </div>
        </div>

        {/* Bento Interaction Meters */}
        <section
          aria-label="Chỉ số tương tác"
          className="grid grid-cols-2 gap-2.5"
        >
          <InteractionMeter
            label="Rõ ý"
            value={clarity}
            delta={resolution ? resolution.clarityDelta : null}
          />
          <InteractionMeter
            label="Đồng điệu"
            value={vibe}
            delta={resolution ? resolution.vibeDelta : null}
          />
        </section>

        {/* Interlocutor Context & Prompt Card */}
        <section className="bento-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
            <div className="flex min-w-0 items-center gap-2">
              <MessageSquare
                className="h-4 w-4 shrink-0 text-[#1D4ED8]"
                aria-hidden="true"
              />
              <span className="truncate text-sm font-bold text-[#0F172A]">
                {turn.speakerName}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {turnCefr && (
                <span
                  className={cn(
                    'rounded-md px-2 py-0.5 font-mono text-[11px] font-bold',
                    getCefrBadgeClass(turnCefr),
                  )}
                >
                  {turnCefr.toUpperCase()}
                </span>
              )}
              {turnTone && (
                <span className="rounded-md border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                  {turnTone}
                </span>
              )}
              <span className="rounded-md border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                {turn.locationBadge}
              </span>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#475569] sm:text-sm">
            {turn.situationContext}
          </p>

          {/* Dialogue Bubble + Handcrafted Tò He Clay Portrait */}
          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3.5 sm:flex-row sm:items-start sm:p-4">
            <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-center sm:gap-1.5">
              <div
                className="flex size-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#D6B88D] bg-[#FBF8F1] p-1.5 shadow-[0_2px_0_#D6B88D] sm:size-24"
                style={{ backgroundColor: figurine.tintBg }}
              >
                <motion.div
                  animate={prefersReduced ? undefined : PORTRAIT_MOTION[currentEmotion]}
                  transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                  className="flex h-full w-full items-center justify-center"
                >
                  <picture className="block h-full w-full">
                    <source srcSet={figurine.avif} type="image/avif" />
                    <source srcSet={figurine.webp} type="image/webp" />
                    <img
                      src={figurine.image}
                      width={160}
                      height={160}
                      alt={`${figurine.figurineName} — ${turn.speakerName}`}
                      className="h-full w-full object-contain drop-shadow-[0_6px_10px_rgba(15,23,42,0.16)]"
                      draggable={false}
                    />
                  </picture>
                </motion.div>
              </div>
              <div className="min-w-0 sm:max-w-[96px] sm:text-center">
                <p className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-[#92400E]">
                  {figurine.pigmentName}
                </p>
                <p className="truncate text-[11px] font-semibold text-[#475569] sm:hidden">
                  {figurine.figurineName}
                </p>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1D4ED8]">
                  {turn.speakerName}
                </span>
                <span className="rounded-md border border-[#E2DFD5] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                  {EMOTION_LABEL[currentEmotion]}
                </span>
              </div>

              <p className="mt-2 break-words text-base font-bold leading-relaxed text-[#0F172A] sm:text-lg">
                “<LangText lang={dialogueLang}>{turn.npcLine}</LangText>”
              </p>

              {showTranslation && (
                <p className="mt-2.5 border-t border-[#E2DFD5] pt-2.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
                  <span className="font-semibold text-[#0F172A]">Nghĩa: </span>
                  {turn.npcTranslation}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (speakInLanguage(turn.npcLine, dialogueLang)) {
                      playTileTap();
                    }
                  }}
                  className="inline-flex min-h-9 cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] transition-colors hover:border-[#1D4ED8] hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Nghe ({LANG_SHORT_LABEL[dialogueLang]})</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setTranslationTurn((prev) =>
                      prev === turn.turnNumber ? null : turn.turnNumber,
                    )
                  }
                  className="inline-flex min-h-9 cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  {showTranslation ? (
                    <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{showTranslation ? 'Ẩn bản dịch' : 'Dịch nghĩa'}</span>
                </button>

                {!hintUsed && canAnswer && (
                  <button
                    type="button"
                    onClick={() => {
                      activateHint();
                      setTranslationTurn(turn.turnNumber);
                    }}
                    className="inline-flex min-h-9 cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] transition-colors hover:border-[#1D4ED8] hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    <HelpCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Gợi ý sắc thái</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {hintUsed && (
            <div className="mt-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                Góc nhìn ngữ dụng
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#0F172A] sm:text-sm">
                {turn.culturalTrapRubric}
              </p>
            </div>
          )}
        </section>

        {/* Response Options OR Cultural Coach Drawer */}
        {canAnswer ? (
          <section aria-label="Chọn cách phản hồi" className="space-y-3">
            <Tabs
              items={modeTabItems}
              active={activeTab}
              onChange={(mode) => setInputMode(mode)}
            />

            {activeTab === 'cards' ? (
              <div className="grid gap-2.5">
                {turn.cards.map((card, i) => {
                  const letter =
                    ['A', 'B', 'C', 'D'][i] ?? String.fromCharCode(65 + i);
                  const cardMeta = card as CardWithMeta;
                  const cefr = cardMeta.cefrLevel ?? cardMeta.cefr;
                  const tone =
                    cardMeta.toneLabel ?? cardMeta.tone ?? cardMeta.register;

                  return (
                    <button
                      key={card.id}
                      type="button"
                      disabled={!canAnswer}
                      onClick={() => answerWithCard(card)}
                      className="tactile-tile group flex w-full cursor-pointer items-start gap-3 rounded-2xl p-3.5 text-left hover:border-[#1D4ED8] sm:p-4"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-b-2 border-[#CBD5E1] bg-[#F7F5EE] font-mono text-xs font-bold text-[#1D4ED8] transition-colors group-hover:border-[#1D4ED8] group-hover:bg-[#1D4ED8] group-hover:text-white">
                        {letter}
                      </span>

                      <div className="min-w-0 flex-1">
                        {(cefr || tone) && (
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            {cefr && (
                              <span
                                className={cn(
                                  'rounded-md px-2 py-0.5 font-mono text-[11px] font-bold',
                                  getCefrBadgeClass(cefr),
                                )}
                              >
                                {cefr.toUpperCase()}
                              </span>
                            )}
                            {tone && (
                              <span className="rounded-md border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                                {tone}
                              </span>
                            )}
                          </div>
                        )}

                        <LangText
                          as="p"
                          lang={dialogueLang}
                          className="break-words text-sm font-semibold leading-relaxed text-[#0F172A] sm:text-base"
                        >
                          {card.responseText}
                        </LangText>
                        <p className="mt-1 break-words text-xs leading-relaxed text-[#475569]">
                          {card.vietnameseSubtext}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : activeTab === 'phrase' ? (
              <PhrasePanel turn={turn} lang={dialogueLang} disabled={!canAnswer} />
            ) : (
              <AiParryPanel
                campaignId={landmark.id}
                turn={turn}
                languageBadge={landmark.languageBadge}
                disabled={!canAnswer}
              />
            )}
          </section>
        ) : (
          resolution && (
            <CulturalCoachCard
              key={`${turn.turnNumber}-${resolution.source}`}
              resolution={resolution}
              turn={turn}
              turnNumber={turn.turnNumber}
              dialogueLang={dialogueLang}
              nextLabel={nextLabel}
              onContinue={handleContinue}
            />
          )
        )}
      </div>
    </div>
  );
}
