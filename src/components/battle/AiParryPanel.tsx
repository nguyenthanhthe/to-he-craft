'use client';

import { AlertCircle, CheckCircle2, Mic, MicOff, Send, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { EvaluateRequest, EvaluateResponse, NPCEmotion, QuestTurn } from '@/types';
import { evaluateHeuristic } from '@/lib/aiJudge';
import { getFigurineByCampaignId } from '@/lib/artCatalog';
import { playSuccessChime, playTileTap } from '@/lib/audioFeedback';
import {
  createSpeechRecognizer,
  inferSpeechLang,
  speakInLanguage,
  type BrowserSpeechRecognitionInstance,
  type SpeechLangKey,
} from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useGameStore } from '@/store/game-store';
import { Button, LangText, Textarea } from '@/components/ui';

interface AiParryPanelProps {
  campaignId: string;
  turn: QuestTurn;
  languageBadge?: string;
  disabled?: boolean;
}

const EAST_ASIAN_SCRIPT_RE =
  /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;
const CYRILLIC_SCRIPT_RE = /[\u0400-\u04ff]/;
const FRENCH_TEXT_RE =
  /[àâæçéèêëîïôœùûüÿ]|\b(bonjour|merci|professeur|vous|selon|votre|puis-je|excusez|pourriez|c['’]est|travaill|d['’]accord)\b/i;

const LANG_DISPLAY_BADGE: Record<SpeechLangKey, string> = {
  en: 'EN · English',
  jp: 'JA · 日本語',
  kr: 'KR · 한국어',
  fr: 'FR · Français',
  cn: 'ZH · 中文',
  ru: 'RU · Русский',
  vi: 'VI · Tiếng Việt',
};

const VALID_EMOTIONS: readonly NPCEmotion[] = [
  'neutral',
  'happy',
  'impressed',
  'awkward',
  'shocked',
  'angry',
];

function resolveSpeechLang(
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

function parseEdgeEvaluation(raw: unknown): EvaluateResponse | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.fallback === true || obj.error) return null;

  const emotion = obj.npcEmotion;
  if (typeof emotion !== 'string' || !(VALID_EMOTIONS as readonly string[]).includes(emotion)) {
    return null;
  }
  if (
    typeof obj.npcReply !== 'string' ||
    !obj.npcReply.trim() ||
    typeof obj.culturalNoteTitle !== 'string' ||
    !obj.culturalNoteTitle.trim() ||
    typeof obj.culturalNoteBody !== 'string' ||
    !obj.culturalNoteBody.trim()
  ) {
    return null;
  }

  const clarityNum = Number(obj.clarityDelta);
  const vibeNum = Number(obj.vibeDelta);
  if (!Number.isFinite(clarityNum) || !Number.isFinite(vibeNum)) return null;

  return {
    clarityDelta: Math.max(-30, Math.min(25, Math.round(clarityNum))),
    vibeDelta: Math.max(-40, Math.min(30, Math.round(vibeNum))),
    npcEmotion: emotion as NPCEmotion,
    npcReply: obj.npcReply.trim(),
    culturalNoteTitle: obj.culturalNoteTitle.trim(),
    culturalNoteBody: obj.culturalNoteBody.trim(),
    evaluationMode: 'llm',
    matchedKeywords: Array.isArray(obj.matchedKeywords)
      ? obj.matchedKeywords.filter((k): k is string => typeof k === 'string')
      : [],
  };
}

export function AiParryPanel({
  campaignId,
  turn,
  languageBadge,
  disabled = false,
}: AiParryPanelProps) {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognitionInstance | null>(null);
  const responseErrorId = useId();

  const speechLang = useMemo(
    () => resolveSpeechLang(campaignId, turn.npcLine, languageBadge),
    [campaignId, turn.npcLine, languageBadge],
  );
  const activeLangBadge = LANG_DISPLAY_BADGE[speechLang];

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
        recognitionRef.current = null;
      }
      setIsListening(false);
    };
  }, [turn.turnNumber, campaignId]);

  const handleToggleListen = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsListening(false);
      return;
    }

    const rec = createSpeechRecognizer(speechLang);
    if (!rec) {
      setError('Trình duyệt của bạn chưa bật hoặc chưa hỗ trợ Web Speech API.');
      return;
    }

    try {
      recognitionRef.current = rec;
      setError(null);

      rec.onstart = () => {
        setIsListening(true);
        playTileTap();
      };

      rec.onresult = (e) => {
        const transcript = e?.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          playSuccessChime();
        }
      };

      rec.onerror = () => {
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSpeakNpc = () => {
    if (speakInLanguage(turn.npcLine, speechLang)) {
      playTileTap();
    }
  };

  const answerWithAiParry = useGameStore((s) => s.answerWithAiParry);
  const setEvaluatingParry = useGameStore((s) => s.setEvaluatingParry);

  const exampleChips = useMemo(() => {
    if (turn.parryExamples && turn.parryExamples.length > 0) {
      return turn.parryExamples.slice(0, 3);
    }
    const bestCard =
      turn.cards.find((c) => c.colorTheme === 'amber') ?? turn.cards[2];
    const midCard =
      turn.cards.find((c) => c.colorTheme === 'blue') ?? turn.cards[1];
    const composedPhrase = [
      turn.phraseColumns.opening[0]?.text,
      turn.phraseColumns.core[0]?.text,
      turn.phraseColumns.closer[0]?.text,
    ]
      .filter(Boolean)
      .join(' ');

    return Array.from(
      new Set(
        [bestCard?.responseText, composedPhrase, midCard?.responseText].filter(
          (item): item is string => Boolean(item && item.trim().length > 0),
        ),
      ),
    ).slice(0, 3);
  }, [turn]);

  const matchedKeywordsLive = useMemo(() => {
    const normalized = input.toLowerCase();
    return turn.expectedKeywords.filter((kw) =>
      normalized.includes(kw.toLowerCase()),
    );
  }, [input, turn.expectedKeywords]);

  const trimmedInput = input.trim();
  const hasEastAsianChars = EAST_ASIAN_SCRIPT_RE.test(trimmedInput);
  const hasCyrillicChars = CYRILLIC_SCRIPT_RE.test(trimmedInput);
  const isTooShort =
    trimmedInput.length > 0 &&
    !hasEastAsianChars &&
    (hasCyrillicChars
      ? trimmedInput.length < 5
      : trimmedInput.length < 6 || trimmedInput.split(/\s+/).length < 2);

  const handleInsertKeyword = (kw: string) => {
    if (disabled || submitting) return;
    setInput((prev) => {
      if (prev.toLowerCase().includes(kw.toLowerCase())) return prev;
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${kw}` : kw;
    });
    setError(null);
  };

  const handleSubmit = async () => {
    const trimmed = input.trim();
    if (!trimmed) {
      setError('Nhập phản hồi hoặc chọn một mẫu gợi ý bên dưới.');
      return;
    }
    if (trimmed.length < 3) {
      setError('Phản hồi quá ngắn — viết ít nhất một cụm từ hoàn chỉnh.');
      return;
    }
    if (disabled || submitting) return;

    setError(null);
    setSubmitting(true);
    setEvaluatingParry(true);

    const payload: EvaluateRequest = {
      campaignId,
      turnNumber: turn.turnNumber,
      npcLine: turn.npcLine,
      culturalTrapRubric: turn.culturalTrapRubric,
      expectedKeywords: turn.expectedKeywords,
      playerInput: trimmed,
    };

    let evaluation: EvaluateResponse = evaluateHeuristic(payload);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          targetLanguage: speechLang,
        }),
        signal: controller.signal,
      });

      if (response.ok) {
        const raw = (await response.json()) as unknown;
        const parsed = parseEdgeEvaluation(raw);
        if (parsed) {
          evaluation = parsed;
        }
      }
    } catch {
      // Seamless fallback to <5ms offline heuristic already prepared above
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
      setEvaluatingParry(false);
    }

    answerWithAiParry(trimmed, evaluation);
    setInput('');
  };

  return (
    <div className="bento-card touch-manipulation p-4 sm:p-5">
      {/* Header + AI transparency badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles
            className="h-4 w-4 shrink-0 text-[#1D4ED8]"
            aria-hidden="true"
          />
          <h3 className="text-sm font-bold text-[#0F172A]">Phản biện AI</h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569]">
          Hybrid Edge AI · Offline &lt;5ms
        </span>
      </div>

      {/* Concise rubric pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-1 text-[11px] font-semibold text-[#0F172A]">
          Rõ ý
        </span>
        <span className="rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-1 text-[11px] font-semibold text-[#0F172A]">
          Sắc thái &amp; Thể diện
        </span>
        {turn.expectedKeywords.length > 0 && (
          <span
            className={cn(
              'rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold tabular-nums',
              matchedKeywordsLive.length > 0
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]',
            )}
          >
            Từ khóa {matchedKeywordsLive.length}/{turn.expectedKeywords.length}
          </span>
        )}
      </div>

      {turn.trapName && (
        <p className="mt-2 truncate text-xs font-medium text-[#475569]">
          Trọng tâm: <span className="text-[#0F172A]">{turn.trapName}</span>
        </p>
      )}

      {/* Prompt textarea + 6-language voice controls */}
      <div className="mt-3">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-[#0F172A]">
          <label htmlFor="pragmatic-response-input">Câu trả lời của bạn</label>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1D4ED8]">
              {activeLangBadge}
            </span>
            <button
              type="button"
              onClick={handleSpeakNpc}
              title={`Nghe câu thoại tình huống (${activeLangBadge})`}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] transition-colors hover:border-[#1D4ED8] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <Volume2 className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Nghe</span>
            </button>
            <button
              type="button"
              onClick={handleToggleListen}
              aria-pressed={isListening}
              title={`Luyện nói phản hồi qua micro (${activeLangBadge})`}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
                isListening
                  ? 'border border-[#FECDD3] bg-[#FFE4E6] text-[#E11D48] animate-live-beacon'
                  : 'border border-[#E2DFD5] bg-[#F7F5EE] text-[#475569] hover:border-[#1D4ED8] hover:bg-white hover:text-[#1D4ED8]',
              )}
            >
              {isListening ? (
                <MicOff className="size-3.5 text-[#E11D48]" aria-hidden="true" />
              ) : (
                <Mic className="size-3.5 text-[#1D4ED8]" aria-hidden="true" />
              )}
              <span>{isListening ? 'Đang nghe...' : 'Nói (Mic)'}</span>
            </button>
            <span className="font-mono text-[11px] font-medium tabular-nums text-[#475569]">
              {input.length}/320
            </span>
          </div>
        </div>
        <Textarea
          id="pragmatic-response-input"
          rows={3}
          value={input}
          disabled={disabled || submitting}
          maxLength={320}
          invalid={Boolean(error)}
          errorId={responseErrorId}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSubmit();
            }
          }}
          placeholder="Nhập câu phản hồi tự nhiên (Enter để gửi)..."
          className="border-[#CBD5E1] bg-[#F7F5EE] focus:border-[#1D4ED8] focus:bg-white"
        />
      </div>

      {/* Concise live AI feedback / evaluation indicator */}
      {(submitting || trimmedInput.length > 0) && (
        <div
          aria-live="polite"
          className={cn(
            'mt-2.5 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs',
            submitting
              ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
              : isTooShort
                ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
          )}
        >
          {submitting ? (
            <>
              <span
                className="inline-flex shrink-0 items-center gap-1"
                aria-hidden="true"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1D4ED8] motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1D4ED8] [animation-delay:150ms] motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#1D4ED8] [animation-delay:300ms] motion-reduce:animate-none" />
              </span>
              <span className="font-semibold">
                AI đang phân tích sắc thái &amp; độ rõ ý...
              </span>
            </>
          ) : isTooShort ? (
            <>
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[#D97706]"
                aria-hidden="true"
              />
              <span className="font-medium">
                Câu còn ngắn — thêm lớp đệm lịch sự để tránh cộc lốc.
              </span>
            </>
          ) : (
            <>
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#059669]"
                aria-hidden="true"
              />
              <span className="font-medium">
                {matchedKeywordsLive.length > 0
                  ? `Khớp ${matchedKeywordsLive.length} từ khóa · Sẵn sàng gửi AI chấm`
                  : 'Đủ độ dài · Chèn thêm từ khóa nếu phù hợp'}
              </span>
            </>
          )}
        </div>
      )}

      {/* Interactive keyword chips */}
      {turn.expectedKeywords.length > 0 && (
        <div className="mt-3.5">
          <p className="text-xs font-semibold text-[#0F172A]">Từ khóa gợi ý</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {turn.expectedKeywords.map((kw) => {
              const matched = matchedKeywordsLive.includes(kw);
              return (
                <button
                  key={kw}
                  type="button"
                  disabled={disabled || submitting}
                  onClick={() => handleInsertKeyword(kw)}
                  aria-label={
                    matched ? `Đã dùng từ khóa ${kw}` : `Chèn từ khóa ${kw}`
                  }
                  className={cn(
                    'tactile-btn min-h-8 gap-1 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold',
                    matched
                      ? 'border-[#059669] border-b-[#047857] bg-[#ECFDF5] text-[#065F46]'
                      : 'border-[#CBD5E1] border-b-[#94A3B8] bg-[#F7F5EE] text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]',
                  )}
                >
                  {matched && (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[#059669]"
                      aria-hidden="true"
                    />
                  )}
                  <LangText lang={speechLang}>{kw}</LangText>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sample chips */}
      {exampleChips.length > 0 && (
        <div className="mt-3.5">
          <p className="text-xs font-semibold text-[#0F172A]">Mẫu nhanh</p>
          <div className="mt-1.5 grid gap-2">
            {exampleChips.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                disabled={disabled || submitting}
                onClick={() => {
                  setInput(chip);
                  setError(null);
                }}
                className="tactile-tile flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs leading-relaxed text-[#0F172A]"
              >
                <span className="mt-0.5 shrink-0 font-mono font-bold text-[#1D4ED8]">
                  0{idx + 1}
                </span>
                <span className="min-w-0 flex-1 break-words">
                  “<LangText lang={speechLang}>{chip}</LangText>”
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div
          id={responseErrorId}
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-4">
        <Button
          variant="primary"
          className="tactile-btn w-full"
          disabled={disabled || submitting || trimmedInput.length === 0}
          onClick={() => void handleSubmit()}
        >
          {submitting ? (
            <>
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>AI đang chấm ngữ dụng...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Gửi phản biện AI</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
