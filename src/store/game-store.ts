'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BattlePhase,
  CampusLandmark,
  EvaluateResponse,
  InputMode,
  NPCEmotion,
  PlayerProfile,
  Resolution,
  Screen,
  TacticalCard,
  TurnRecord,
  ULISFaculty,
} from '@/types';
import { getCampaignOrLandmarkById } from '@/data/scenarios';
import { getLandmark } from '@/data/ulisCampusData';
import {
  EMPTY_SELECTION,
  evaluatePhraseCombo,
  type PhraseSelection,
} from '@/lib/phraseEval';
import { resolveTurn, TURN_SECONDS } from '@/lib/scoring';
import { clamp } from '@/lib/utils';

/**
 * Look up any playable campaign ID (`jp-honne-tatemae`, `en-academic-homies`, `cn-kr-etiquette`)
 * or campus space ID (`ulis-gate`, `khoa-phap`, `ho-dinh`, `homies-a2`, `cnn-arena`, `uet-bridge`).
 */
export function resolveQuestById(id: string): CampusLandmark | undefined {
  if (!id) return undefined;
  return getCampaignOrLandmarkById(id) ?? getLandmark(id);
}

/** Result screen summary. */
export interface MatchResult {
  landmarkId: string;
  finalScore: number;
  knockout: boolean;
  knockoutTurn: number | null;
  history: TurnRecord[];
  durationSeconds: number;
  surveySubmitted: boolean;
}

interface GameState extends PlayerProfile {
  screen: Screen;
  /** Which space is currently focused in the directory. */
  focusLandmarkId: string | null;
  /** Which conversation mission / space ID is currently active. */
  activeLandmarkId: string | null;

  // ---- conversation session state (transient) ----
  turnIndex: number;
  clarity: number;
  vibe: number;
  score: number;
  streak: number;
  hintUsed: boolean;
  inputMode: InputMode;
  selection: PhraseSelection;
  phase: BattlePhase;
  timeLeft: number;
  /** Epoch ms khi lượt hiện tại bắt đầu — dùng cho speed bonus thật. */
  turnStartedAt: number | null;
  isEvaluatingParry: boolean;
  resolution: Resolution | null;
  history: TurnRecord[];
  battleStartedAt: number | null;
  knockout: boolean;
  result: MatchResult | null;

  // ---- actions ----
  setProfile: (nickname: string, faculty: ULISFaculty) => void;
  goMap: () => void;
  goLobby: () => void;
  focusLandmark: (id: string) => void;
  startQuest: (id: string) => void;
  setInputMode: (mode: InputMode) => void;
  selectBlock: (column: keyof PhraseSelection, blockId: string) => void;
  useHint: () => void;
  setEvaluatingParry: (evaluating: boolean) => void;
  tick: (deltaSeconds: number) => void;
  answerWithCard: (card: TacticalCard) => void;
  answerWithPhrase: () => void;
  answerWithAiParry: (spokenText: string, evaluation: EvaluateResponse) => void;
  answerTimeout: () => void;
  continueAfterResolution: () => void;
  quitToMap: () => void;
  markSurveySubmitted: () => void;
}

function applyResolution(
  state: GameState,
  partial: {
    clarityDelta: number;
    vibeDelta: number;
    elapsedSeconds: number;
    mode: InputMode;
    source: Resolution['source'];
    npcEmotion: NPCEmotion;
    npcReply: string;
    culturalNoteTitle: string;
    culturalNoteBody: string;
    isCombo: boolean;
    spokenText: string;
    feedbackHint?: string;
    cardColor?: TacticalCard['colorTheme'];
    evaluationMode?: 'llm' | 'heuristic-offline';
    matchedKeywords?: string[];
  },
): Partial<GameState> {
  const outcome = resolveTurn({
    clarityDelta: partial.clarityDelta,
    vibeDelta: partial.vibeDelta,
    elapsedSeconds: partial.elapsedSeconds,
    previousStreak: state.streak,
    mode: partial.mode,
    hintPenalty: state.hintUsed,
  });

  const clarity = clamp(state.clarity + partial.clarityDelta, 0, 100);
  const vibe = clamp(state.vibe + partial.vibeDelta, 0, 100);
  const causedKnockout = clarity <= 0 || vibe <= 0;

  const resolution: Resolution = {
    clarityDelta: partial.clarityDelta,
    vibeDelta: partial.vibeDelta,
    speedBonus: outcome.speedBonus,
    impactScore: outcome.impactScore,
    streakMultiplier: outcome.streakMultiplier,
    modeMultiplier: outcome.modeMultiplier,
    turnPoints: outcome.turnPoints,
    source: partial.source,
    npcEmotion: partial.npcEmotion,
    npcReply: partial.npcReply,
    culturalNoteTitle: partial.culturalNoteTitle,
    culturalNoteBody: partial.culturalNoteBody,
    isCombo: partial.isCombo,
    feedbackHint: partial.feedbackHint,
    elapsedSeconds: partial.elapsedSeconds,
    spokenText: partial.spokenText,
    cardColor: partial.cardColor,
    causedKnockout,
    hintPenaltyApplied: state.hintUsed,
    evaluationMode: partial.evaluationMode,
    matchedKeywords: partial.matchedKeywords,
  };

  const record: TurnRecord = {
    turnNumber: state.turnIndex + 1,
    source: partial.source,
    clarityDelta: partial.clarityDelta,
    vibeDelta: partial.vibeDelta,
    turnPoints: outcome.turnPoints,
    emotion: partial.npcEmotion,
  };

  return {
    clarity,
    vibe,
    score: state.score + outcome.turnPoints,
    streak: outcome.nextStreak,
    resolution,
    phase: 'resolving',
    timeLeft: 0,
    isEvaluatingParry: false,
    history: [...state.history, record],
    knockout: causedKnockout,
    hintUsed: false,
    selection: EMPTY_SELECTION,
  };
}

function timeoutPartial(turnNumber: number, rubric: string) {
  return {
    clarityDelta: -8,
    vibeDelta: -15,
    elapsedSeconds: TURN_SECONDS,
    mode: 'cards' as const,
    source: 'timeout' as const,
    npcEmotion: 'awkward' as NPCEmotion,
    npcReply: '(Đối phương chờ bạn phản hồi khá lâu và nhẹ nhàng chuyển sang ý khác.)',
    culturalNoteTitle: 'Ghi chú ngữ dụng khi tạm ngưng hội thoại',
    culturalNoteBody: `Bước hội thoại ${turnNumber}: ${rubric}`,
    isCombo: false,
    spokenText: '(Chưa gửi phản hồi)',
  };
}

/** Giây trôi thật kể từ khi lượt bắt đầu (clamp 2–20s cho speed bonus). */
function turnElapsedSeconds(state: GameState): number {
  if (!state.turnStartedAt) return 5;
  return clamp(
    Math.round((Date.now() - state.turnStartedAt) / 1000),
    2,
    TURN_SECONDS,
  );
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      nickname: '',
      faculty: null,
      screen: 'lobby',
      focusLandmarkId: null,
      activeLandmarkId: null,
      turnIndex: 0,
      clarity: 50,
      vibe: 50,
      score: 0,
      streak: 0,
      hintUsed: false,
      inputMode: 'cards',
      selection: EMPTY_SELECTION,
      phase: 'countdown',
      timeLeft: TURN_SECONDS,
      turnStartedAt: null,
      isEvaluatingParry: false,
      resolution: null,
      history: [],
      battleStartedAt: null,
      knockout: false,
      result: null,

      setProfile: (nickname, faculty) => set({ nickname, faculty }),
      goMap: () =>
        set({ screen: 'lobby', activeLandmarkId: null, resolution: null }),
      goLobby: () =>
        set({
          screen: 'lobby',
          focusLandmarkId: null,
          activeLandmarkId: null,
          resolution: null,
          result: null,
        }),
      focusLandmark: (id) => set({ focusLandmarkId: id }),

      startQuest: (id) => {
        const quest = resolveQuestById(id);
        if (!quest) return;
        const firstTurnLimit = quest.turns[0]?.timeLimitSeconds ?? TURN_SECONDS;
        set({
          screen: 'battle',
          activeLandmarkId: quest.id,
          focusLandmarkId: quest.id,
          turnIndex: 0,
          clarity: 50,
          vibe: 50,
          score: 0,
          streak: 0,
          hintUsed: false,
          inputMode: 'cards',
          selection: EMPTY_SELECTION,
          phase: 'countdown',
          timeLeft: firstTurnLimit,
          turnStartedAt: Date.now(),
          isEvaluatingParry: false,
          resolution: null,
          history: [],
          battleStartedAt: Date.now(),
          knockout: false,
          result: null,
        });
      },

      setInputMode: (mode) =>
        set({ inputMode: mode, selection: EMPTY_SELECTION }),
      selectBlock: (column, blockId) =>
        set((s) => ({ selection: { ...s.selection, [column]: blockId } })),
      useHint: () => set({ hintUsed: true }),
      setEvaluatingParry: (evaluating) =>
        set({ isEvaluatingParry: evaluating }),

      tick: () => {
        // Calm conversation simulator: no forced countdown timer
      },

      answerWithCard: (card) => {
        const s = get();
        if (s.phase !== 'countdown') return;
        set(
          applyResolution(s, {
            clarityDelta: card.clarityDelta,
            vibeDelta: card.vibeDelta,
            elapsedSeconds: turnElapsedSeconds(s),
            mode: 'cards',
            source: 'card',
            npcEmotion: card.npcEmotion,
            npcReply: card.npcReply,
            culturalNoteTitle: card.culturalNoteTitle,
            culturalNoteBody: card.culturalNoteBody,
            isCombo: false,
            spokenText: card.responseText,
            cardColor: card.colorTheme,
          }),
        );
      },

      answerWithPhrase: () => {
        const s = get();
        if (s.phase !== 'countdown') return;
        const quest = resolveQuestById(s.activeLandmarkId ?? '');
        const turn = quest?.turns[s.turnIndex];
        if (!quest || !turn) return;
        const { opening, core, closer } = s.selection;
        if (!opening || !core || !closer) return;
        const find = (id: string) =>
          [
            ...turn.phraseColumns.opening,
            ...turn.phraseColumns.core,
            ...turn.phraseColumns.closer,
          ].find((b) => b.id === id);
        const b1 = find(opening);
        const b2 = find(core);
        const b3 = find(closer);
        if (!b1 || !b2 || !b3) return;

        const evaluation = evaluatePhraseCombo([b1, b2, b3]);
        const composed = `${b1.text} ${b2.text} ${b3.text}`.trim();

        set(
          applyResolution(s, {
            clarityDelta: evaluation.totalClarityDelta,
            vibeDelta: evaluation.totalVibeDelta,
            elapsedSeconds: turnElapsedSeconds(s),
            mode: 'phrase',
            source: 'phrase',
            npcEmotion: evaluation.npcEmotion,
            npcReply: npcReplyForEmotion(
              evaluation.npcEmotion,
              evaluation.isCombo,
            ),
            culturalNoteTitle: evaluation.isCombo
              ? 'Góp ý diễn đạt: Phối hợp tự nhiên'
              : 'Góp ý diễn đạt theo ngữ cảnh',
            culturalNoteBody: evaluation.isCombo
              ? 'Ba phần mở lời, nội dung chính và lời kết liên kết mạch lạc, giúp người nghe cảm thấy thoải mái và được tôn trọng.'
              : `Cách diễn đạt tạo mức đồng điệu ${evaluation.totalVibeDelta >= 0 ? 'tích cực' : 'cần điều chỉnh'}. Hãy tham khảo gợi ý bên dưới để câu tự nhiên hơn.`,
            isCombo: evaluation.isCombo,
            feedbackHint: b3.feedbackHint,
            spokenText: composed,
          }),
        );
      },

      answerWithAiParry: (spokenText, evaluation) => {
        const s = get();
        if (s.phase !== 'countdown') return;
        const isHighTact = evaluation.vibeDelta >= 15;

        set(
          applyResolution(s, {
            clarityDelta: evaluation.clarityDelta,
            vibeDelta: evaluation.vibeDelta,
            elapsedSeconds: turnElapsedSeconds(s),
            mode: 'ai-parry',
            source: 'ai-parry',
            npcEmotion: evaluation.npcEmotion,
            npcReply: evaluation.npcReply,
            culturalNoteTitle: evaluation.culturalNoteTitle,
            culturalNoteBody: evaluation.culturalNoteBody,
            isCombo: isHighTact,
            spokenText,
            evaluationMode: evaluation.evaluationMode,
            matchedKeywords: evaluation.matchedKeywords,
          }),
        );
      },

      answerTimeout: () => {
        const s = get();
        if (s.phase !== 'countdown') return;
        const quest = resolveQuestById(s.activeLandmarkId ?? '');
        const turn = quest?.turns[s.turnIndex];
        if (!turn) return;
        set(
          applyResolution(
            s,
            timeoutPartial(turn.turnNumber, turn.culturalTrapRubric),
          ),
        );
      },

      continueAfterResolution: () => {
        const s = get();
        const quest = resolveQuestById(s.activeLandmarkId ?? '');
        if (!quest) return;
        const isLast = s.turnIndex >= quest.turns.length - 1;

        if (s.knockout || isLast) {
          const durationSeconds = s.battleStartedAt
            ? Math.max(5, Math.round((Date.now() - s.battleStartedAt) / 1000))
            : 180;
          set({
            screen: 'result',
            resolution: null,
            result: {
              landmarkId: quest.id,
              finalScore: s.score,
              knockout: s.knockout,
              knockoutTurn: s.knockout ? s.turnIndex + 1 : null,
              history: s.history,
              durationSeconds,
              surveySubmitted: false,
            },
          });
          return;
        }

        const nextTurnIndex = s.turnIndex + 1;
        const nextLimit =
          quest.turns[nextTurnIndex]?.timeLimitSeconds ?? TURN_SECONDS;

        set({
          turnIndex: nextTurnIndex,
          phase: 'countdown',
          timeLeft: nextLimit,
          turnStartedAt: Date.now(),
          isEvaluatingParry: false,
          resolution: null,
          hintUsed: false,
          selection: EMPTY_SELECTION,
        });
      },

      quitToMap: () =>
        set({
          screen: 'lobby',
          activeLandmarkId: null,
          resolution: null,
          focusLandmarkId: null,
          isEvaluatingParry: false,
        }),

      markSurveySubmitted: () => {
        const s = get();
        if (!s.result) return;
        set({ result: { ...s.result, surveySubmitted: true } });
      },
    }),
    {
      name: 'tohe-game-v1',
      partialize: (s) => ({
        nickname: s.nickname,
        faculty: s.faculty,
      }),
      skipHydration: true,
    },
  ),
);

function npcReplyForEmotion(emotion: NPCEmotion, isCombo: boolean): string {
  if (isCombo)
    return '(Đối phương mỉm cười, gật đầu đồng tình với cách diễn đạt tinh tế của bạn.)';
  switch (emotion) {
    case 'impressed':
      return '(Đối phương đánh giá cao sự thấu hiểu ngữ cảnh văn hóa của bạn.)';
    case 'happy':
      return '(Đối phương phản hồi cởi mở, cuộc trò chuyện diễn ra tự nhiên.)';
    case 'shocked':
      return '(Đối phương thoáng bất ngờ trước cách diễn đạt khá trực diện này.)';
    case 'angry':
      return '(Đối phương trở nên dè dặt hơn vì câu nói chạm vào điểm nhạy cảm.)';
    case 'awkward':
      return '(Nhịp hội thoại hơi chùng xuống do khác biệt cách diễn đạt.)';
    default:
      return '(Đối phương lắng nghe tin nhắn của bạn.)';
  }
}
