'use client';

/**
 * 7-Language 5-Star Community Review & Feedback Modal -> GitHub Issues (`FeedbackModal.tsx`).
 *
 * Light Dó paper dialog with vermilion lacquer CTA + zero-PII
 * GitHub Issues pipeline (`POST /api/feedback` -> Cloudflare D1 + GitHub Issues REST API
 * with instant pre-filled GitHub Issue fallback).
 */
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Loader2,
  MessageSquareHeart,
  Send,
  Star,
  X,
} from 'lucide-react';
import type { GameLangId } from '@/game/data/lexicon';
import type { GlossLang } from '@/game/store/game-ui-store';
import {
  getUiStringsV6,
  type FeedbackCategoryId,
} from '@/game/data/uiStringsV6';
import { playGameSfx } from '@/game/audio/soundEngine';
import { useAnnouncer } from '@/components/a11y/LiveAnnouncerProvider';
import { cn } from '@/lib/utils';

const CATEGORY_ORDER: readonly FeedbackCategoryId[] = [
  'praise',
  'ux',
  'audio',
  'i18n',
  'feature',
  'bug',
];

export interface FeedbackModalProps {
  open: boolean;
  lang: GameLangId;
  /** Accepted for API symmetry with the other modals; feedback copy is fully localized. */
  glossLang?: GlossLang;
  initialRating?: number;
  onClose: () => void;
}

function makeLocalReferenceId(): string {
  return `local-${Date.now().toString(36)}`;
}

export function FeedbackModal(props: FeedbackModalProps) {
  if (!props.open) return null;
  return <FeedbackModalDialog {...props} />;
}

function FeedbackModalDialog({
  lang,
  initialRating = 0,
  onClose,
}: FeedbackModalProps) {
  const ui = getUiStringsV6(lang);
  const { announce } = useAnnouncer();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [rating, setRating] = useState<number>(initialRating);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<FeedbackCategoryId>(() =>
    initialRating >= 4 ? 'praise' : initialRating > 0 && initialRating <= 2 ? 'ux' : 'praise',
  );
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot trap
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<{
    referenceId: string;
    delivered: boolean;
    issueNumber: number | null;
    issueUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!result) return;
    const detail =
      result.delivered && result.issueNumber
        ? ui.feedbackSuccessIssue(result.issueNumber)
        : ui.feedbackSuccessSaved(result.referenceId);
    announce(`${ui.feedbackSuccessTitle}. ${detail}`, 'polite');
  }, [announce, result, ui]);

  useEffect(() => {
    if (!errorMsg) return;
    announce(errorMsg, 'assertive');
  }, [announce, errorMsg]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dlg.open) {
      try {
        dlg.showModal();
      } catch {}
    }
    return () => {
      abortRef.current?.abort();
      if (dlg.open) dlg.close();
      opener?.focus?.();
    };
  }, []);

  const activeStars = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    const trimmed = message.trim();
    if (rating === 0 && trimmed.length < 3) {
      setErrorMsg(ui.feedbackValidationErr);
      return;
    }

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = window.setTimeout(() => ctrl.abort(), 14000);
    setSubmitting(true);

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          rating: rating > 0 ? rating : null,
          category,
          lang,
          message: trimmed,
          website,
          pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
          viewport:
            typeof window !== 'undefined'
              ? `${window.innerWidth}x${window.innerHeight}`
              : '',
        }),
      });
      window.clearTimeout(timer);
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        delivered?: boolean;
        referenceId?: string;
        issueNumber?: number | null;
        issueUrl?: string;
        prefillIssueUrl?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error('feedback-failed');
      }
      playGameSfx('sfx-celebrate', 0.65);
      setResult({
        referenceId: data.referenceId ?? 'th-ok',
        delivered: Boolean(data.delivered),
        issueNumber: typeof data.issueNumber === 'number' ? data.issueNumber : null,
        issueUrl:
          data.issueUrl ??
          data.prefillIssueUrl ??
          'https://github.com/nguyenthanhthe/to-he-craft/issues',
      });
      setMessage('');
    } catch {
      window.clearTimeout(timer);
      // Graceful offline/local static preview fallback: still offer direct pre-filled GitHub Issue link!
      const title = `[PlayerFeedback]${rating > 0 ? `[${rating}★]` : ''}[${category}] ${(trimmed || ui.feedbackCats[category]).slice(0, 64)}`;
      const body = `Rating: ${rating > 0 ? `${rating}/5` : 'N/A'}\nCategory: ${category}\nLanguage: ${lang}\n\n${trimmed}`;
      const prefill = `https://github.com/nguyenthanhthe/to-he-craft/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=${encodeURIComponent(`user-feedback,cat:${category}`)}`;
      setResult({
        referenceId: makeLocalReferenceId(),
        delivered: false,
        issueNumber: null,
        issueUrl: prefill,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="feedback-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md overflow-visible bg-transparent p-0 text-[#1C140D]"
    >
      <div className="paper-dialog flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-[22px]">
        <header className="paper-dialog-header flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FBE0DB] text-[#C93B2B] ring-1 ring-[#EFA79C]">
              <MessageSquareHeart className="size-4" aria-hidden="true" />
            </span>
            <h2 id="feedback-title" className="truncate font-serif text-lg font-bold text-[#1C140D]">
              {ui.feedbackTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.feedbackCloseAria}
            className="paper-icon-btn size-10"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {result ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-center gap-3 py-3 text-center"
            >
              <div className="inline-flex size-12 items-center justify-center rounded-full bg-[#DCF2E3] text-[#15803D] ring-1 ring-[#9BD3AE]">
                <Check className="size-6" aria-hidden="true" />
              </div>
              <p className="font-serif text-lg font-bold text-[#1C140D]">
                {ui.feedbackSuccessTitle}
              </p>
              <p className="font-mono text-xs font-semibold text-[#916033]">
                {result.delivered && result.issueNumber
                  ? ui.feedbackSuccessIssue(result.issueNumber)
                  : ui.feedbackSuccessSaved(result.referenceId)}
              </p>
              <div className="mt-1 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                <a
                  href={result.issueUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#1C140D]"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span>{ui.feedbackOpenGithubBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="lacquer-btn inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-extrabold"
                >
                  {ui.feedbackDoneBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              <p className="text-[13px] leading-snug text-[#3F3024]">{ui.feedbackSubtitle}</p>

              {/* 5 Glowing Golden Stars */}
              <div className="paper-inset flex flex-col items-center gap-1.5 rounded-2xl py-3">
                <div className="flex items-center gap-1.5" role="radiogroup" aria-label={ui.feedbackTitle}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const lit = star <= activeStars;
                    return (
                      <button
                        key={star}
                        type="button"
                        data-feedback-star={star}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.55);
                          setRating(star);
                          if (star >= 4) setCategory('praise');
                        }}
                        aria-label={`${star}/5`}
                        aria-checked={rating === star}
                        role="radio"
                        className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] active:scale-95 motion-reduce:transition-none"
                      >
                        <Star
                          className={cn(
                            'size-8 transition-colors',
                            lit
                              ? 'fill-[#E9A23B] text-[#B97A1E] drop-shadow-[0_2px_0_rgba(145,96,51,0.35)]'
                              : 'text-[#C9B89A]',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="min-h-4 text-xs font-bold text-[#916033]">
                  {activeStars > 0 ? ui.feedbackStarLabels[activeStars - 1] : ''}
                </span>
              </div>

              {/* Category Pills */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B4A3A]">
                  {ui.feedbackCatHeading}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_ORDER.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.4);
                          setCategory(cat);
                        }}
                        aria-pressed={active}
                        className="bamboo-chip min-h-9 px-3 text-[11.5px]"
                      >
                        {ui.feedbackCats[cat]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional short feedback text */}
              <textarea
                rows={3}
                maxLength={1200}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={ui.feedbackPlaceholder}
                aria-label={ui.feedbackPlaceholder}
                className="paper-inset w-full resize-none rounded-2xl px-3 py-2.5 text-[13px] text-[#1C140D] placeholder:text-[#8A7660] focus:border-[#916033] focus:outline-2 focus:outline-offset-1 focus:outline-[#1D4ED8]"
              />

              {/* Hidden anti-spam honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="pointer-events-none absolute -left-[9999px] size-px opacity-0"
                aria-hidden="true"
              />

              {errorMsg && (
                <p role="alert" className="rounded-xl border border-[#EFA79C] bg-[#FDECE9] px-3 py-2 text-xs font-bold text-[#8F2217]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                data-testid="feedback-submit-btn"
                className="lacquer-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                <span>{submitting ? ui.feedbackSendingBtn : ui.feedbackSubmitBtn}</span>
              </button>

              <p className="text-center text-[11px] text-[#5B4A3A]">
                {ui.feedbackZeroPiiNote}
              </p>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** Compact inline 5-star quick-rate strip placed on Victory / Rush Finale cards (opens FeedbackModal pre-filled!). */
export function InlineStarRatingBar({
  lang,
  onPickStar,
}: {
  lang: GameLangId;
  onPickStar: (star: number) => void;
}) {
  const ui = getUiStringsV6(lang);
  return (
    <div className="paper-inset flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5">
      <span className="truncate text-[11px] font-semibold text-[#3F3024]">
        {ui.feedbackQuickPrompt}
      </span>
      <div className="flex shrink-0 items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onPickStar(s);
            }}
            aria-label={`${s}/5`}
            className="cursor-pointer rounded p-0.5 text-[#B97A1E] transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] active:scale-95 motion-reduce:transition-none"
          >
            <Star className="size-4.5 fill-[#E9A23B]/25 hover:fill-[#E9A23B]" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
