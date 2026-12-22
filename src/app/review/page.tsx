'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  FileText,
  KeyRound,
  MessageSquarePlus,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  ULIS_FACULTY_TRACKS,
  type FacultyTrackId,
} from '@/data/ulisMultilangData';
import { ToHeSealStamp } from '@/components/ToHeArtifact';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Badge, Button, Field, Input } from '@/components/ui';
import { getReviewCopy, type ReviewCopy } from '@/i18n/review';
import { useGameLang } from '@/i18n/types';
import { cn } from '@/lib/utils';

type ReviewStatus = 'approved' | 'needs_edit';

interface MentorReviewRecord {
  itemId: string;
  trackId: string;
  status: ReviewStatus;
  reviewerName: string;
  reviewerUnit: string;
  note: string;
  updatedAt: number;
}

interface ReviewsApiGetResponse {
  reviews?: Record<string, MentorReviewRecord>;
  approvedCount?: number;
  totalReviewed?: number;
}

interface ReviewsApiPostResponse {
  ok?: boolean;
  review?: MentorReviewRecord;
  error?: string;
}

const LOCAL_REVIEWS_KEY = 'tohe-mentor-reviews-v1';
const LOCAL_MENTOR_KEY = 'tohe-mentor-meta-v1';

function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  return Promise.resolve(false);
}

function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function buildMarkdown(
  track: (typeof ULIS_FACULTY_TRACKS)[number],
  copy: ReviewCopy,
): string {
  const lines: string[] = [];
  lines.push(copy.mdHeader(track.label, track.facultyTag));
  lines.push('');

  lines.push(copy.mdLadders);
  for (const ladder of track.ladders) {
    lines.push(`### ${ladder.title} — id: ${ladder.id}`);
    for (const word of ladder.orderedWords) {
      lines.push(
        `- [${word.level}] ${word.word} (${word.pos ?? ''} ${word.ipa ?? ''}) — ${copy.mdMeaning}: ${word.meaningVi} — ${copy.mdExample}: ${word.example}`,
      );
    }
    lines.push(`- ${copy.mdTakeaway}: ${ladder.takeaway}`);
    lines.push('');
  }

  lines.push(copy.mdGrids);
  for (const grid of track.grids) {
    lines.push(`### ${grid.title} — id: ${grid.id}`);
    for (const group of grid.groups) {
      lines.push(`- ${group.categoryTitle} (${group.difficultyTier}): ${group.words.join(' · ')}`);
      lines.push(`  - ${copy.mdExplanation}: ${group.explanationVi}`);
    }
    lines.push('');
  }

  lines.push(copy.mdTris);
  for (const tri of track.tricontexts) {
    lines.push(`### ${tri.answer} (${tri.ipa}) — id: ${tri.id}`);
    for (const sentence of tri.sentences) {
      lines.push(`- [${sentence.domain}] ${sentence.sentenceWithBlank}`);
      lines.push(`  - ${copy.mdMeaningInContext}: ${sentence.meaningInContextVi}`);
    }
    lines.push(`- ${copy.mdCandidates}: ${tri.candidates.join(' · ')}`);
    lines.push(`- ${copy.mdNote}: ${tri.lexicalNote}`);
    lines.push(`- ${copy.mdPracticeQuest}: ${tri.practiceQuestId}`);
    lines.push('');
  }

  return lines.join('\n');
}

function createLocalReviewRecord(
  itemId: string,
  trackId: string,
  status: ReviewStatus,
  reviewerName: string,
  reviewerUnit: string,
  note: string,
): MentorReviewRecord {
  return {
    itemId,
    trackId,
    status,
    reviewerName,
    reviewerUnit,
    note,
    updatedAt: Date.now(),
  };
}

interface AuditToolbarProps {
  itemId: string;
  copy: ReviewCopy;
  existing?: MentorReviewRecord;
  isBusy: boolean;
  isEditing: boolean;
  draftNote: string;
  onDraftNoteChange: (val: string) => void;
  onApprove: () => void;
  onToggleEdit: () => void;
  onCancelEdit: () => void;
  onSubmitEdit: () => void;
}

function AuditToolbar({
  copy,
  existing,
  isBusy,
  isEditing,
  draftNote,
  onDraftNoteChange,
  onApprove,
  onToggleEdit,
  onCancelEdit,
  onSubmitEdit,
}: AuditToolbarProps) {
  return (
    <div className="mt-3 space-y-2 border-t border-[#E2DFD5] pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {existing?.status === 'approved' ? (
            <ToHeSealStamp label={copy.sealApproved} tone="emerald" />
          ) : existing?.status === 'needs_edit' ? (
            <Badge className="border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]">
              <AlertCircle className="size-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
              <span>{copy.badgeNeedsEdit}</span>
            </Badge>
          ) : (
            <Badge className="border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]">
              {copy.badgePending}
            </Badge>
          )}
          {existing && (
            <span className="text-[11px] font-medium text-[#475569]">
              {existing.reviewerName}
              {existing.reviewerUnit ? ` · ${existing.reviewerUnit}` : ''}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant={existing?.status === 'approved' ? 'secondary' : 'primary'}
            disabled={isBusy}
            onClick={onApprove}
            className="min-h-9 rounded-lg px-2.5 py-1 text-xs"
          >
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.btnApprove}</span>
          </Button>
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={onToggleEdit}
            className="min-h-9 rounded-lg px-2.5 py-1 text-xs"
          >
            <MessageSquarePlus className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.btnSuggestEdit}</span>
          </Button>
        </div>
      </div>

      {existing?.status === 'needs_edit' && existing.note && !isEditing && (
        <p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
          <strong>{copy.mentorNotePrefix}</strong> {existing.note}
        </p>
      )}

      {isEditing && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F5EE] p-3 sm:flex-row sm:items-center">
          <Field
            label={copy.editNoteFieldLabel}
            srOnlyLabel
            className="flex-1"
          >
            <Input
              value={draftNote}
              onChange={(e) => onDraftNoteChange(e.target.value)}
              placeholder={copy.editNotePlaceholder}
              className="min-h-10 bg-white text-xs"
            />
          </Field>
          <div className="flex shrink-0 gap-1.5">
            <Button
              variant="amber"
              disabled={isBusy}
              onClick={onSubmitEdit}
              className="min-h-10 rounded-lg px-3 py-1.5 text-xs"
            >
              {copy.btnSubmitEdit}
            </Button>
            <Button
              variant="ghost"
              onClick={onCancelEdit}
              className="min-h-10 rounded-lg px-2.5 py-1.5 text-xs"
            >
              {copy.btnCancel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReviewPage() {
  const lang = useGameLang();
  const copy = getReviewCopy(lang);
  const [trackId, setTrackId] = useState<FacultyTrackId>('en');
  const [viewMode, setViewMode] = useState<'audit' | 'markdown'>('audit');
  const [copied, setCopied] = useState(false);

  const [reviewerName, setReviewerName] = useState(copy.defaultReviewerName);
  const [reviewerUnit, setReviewerUnit] = useState(copy.defaultReviewerUnit);
  const [passcode, setPasscode] = useState('Tò He Craft');

  const [reviews, setReviews] = useState<Record<string, MentorReviewRecord>>({});
  const [syncState, setSyncState] = useState<'loading' | 'd1' | 'local'>('loading');
  const [savingItemId, setSavingItemId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'error' | 'warning' | 'success';
    message: string;
  } | null>(null);

  const track = useMemo(
    () =>
      ULIS_FACULTY_TRACKS.find((t) => t.id === trackId) ??
      ULIS_FACULTY_TRACKS[0],
    [trackId],
  );

  const totalCurriculumItems = useMemo(
    () =>
      ULIS_FACULTY_TRACKS.reduce(
        (acc, t) =>
          acc + t.ladders.length + t.grids.length + t.tricontexts.length,
        0,
      ),
    [],
  );

  // Hydrate mentor metadata + cached reviews asynchronously on mount (SSR-safe)
  // and load live reviews from Cloudflare D1 GET /api/reviews.
  const fetchRemoteReviews = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch('/api/reviews', { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ReviewsApiGetResponse;
      if (signal?.aborted) return;
      if (data.reviews && typeof data.reviews === 'object') {
        setReviews(data.reviews);
        try {
          window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(data.reviews));
        } catch {}
        setSyncState('d1');
      } else {
        setSyncState('local');
      }
    } catch {
      if (signal?.aborted) return;
      setSyncState('local');
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const rawMeta = window.localStorage.getItem(LOCAL_MENTOR_KEY);
        if (rawMeta) {
          const parsed = JSON.parse(rawMeta) as {
            reviewerName?: string;
            reviewerUnit?: string;
            passcode?: string;
          };
          if (parsed.reviewerName) setReviewerName(parsed.reviewerName);
          if (parsed.reviewerUnit) setReviewerUnit(parsed.reviewerUnit);
          if (parsed.passcode) setPasscode(parsed.passcode);
        }
        const rawCache = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
        if (rawCache) {
          const cached = JSON.parse(rawCache) as Record<string, MentorReviewRecord>;
          if (cached && typeof cached === 'object') {
            setReviews(cached);
          }
        }
      } catch {}
    });

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchRemoteReviews(controller.signal);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [fetchRemoteReviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LOCAL_MENTOR_KEY,
        JSON.stringify({ reviewerName, reviewerUnit, passcode }),
      );
    } catch {}
  }, [reviewerName, reviewerUnit, passcode]);

  const handleRefreshReviews = () => {
    setSyncState('loading');
    void fetchRemoteReviews();
  };

  const submitReview = async (
    itemId: string,
    status: ReviewStatus,
    noteText = '',
  ) => {
    const cleanName = reviewerName.trim();
    if (cleanName.length < 2) {
      setFeedbackBanner({
        tone: 'error',
        message: copy.errReviewerName,
      });
      return;
    }
    if (!passcode.trim()) {
      setFeedbackBanner({
        tone: 'error',
        message: copy.errPasscodeEmpty,
      });
      return;
    }
    if (status === 'needs_edit' && !noteText.trim()) {
      setFeedbackBanner({
        tone: 'warning',
        message: copy.warnEmptyNote,
      });
      return;
    }

    setSavingItemId(itemId);
    setFeedbackBanner(null);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId,
          trackId: track.id,
          status,
          reviewerName: cleanName,
          reviewerUnit: reviewerUnit.trim() || 'Festival',
          note: noteText.trim(),
          passcode: passcode.trim(),
        }),
      });

      if (res.status === 401) {
        setFeedbackBanner({
          tone: 'error',
          message: copy.errPasscodeInvalid,
        });
        setSavingItemId(null);
        return;
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = (await res.json()) as ReviewsApiPostResponse;
      const savedRecord: MentorReviewRecord =
        data.review ??
        createLocalReviewRecord(
          itemId,
          track.id,
          status,
          cleanName,
          reviewerUnit.trim() || 'Festival',
          noteText.trim(),
        );

      setReviews((prev) => {
        const next = { ...prev, [itemId]: savedRecord };
        try {
          window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      setSyncState('d1');
      setEditingNoteId(null);
      setDraftNote('');
      setFeedbackBanner({
        tone: 'success',
        message:
          status === 'approved'
            ? copy.successApproved(itemId)
            : copy.successNeedsEdit(itemId),
      });
    } catch {
      const offlineRecord = createLocalReviewRecord(
        itemId,
        track.id,
        status,
        cleanName,
        reviewerUnit.trim() || 'Festival',
        noteText.trim(),
      );
      setReviews((prev) => {
        const next = { ...prev, [itemId]: offlineRecord };
        try {
          window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      setSyncState('local');
      setEditingNoteId(null);
      setDraftNote('');
      setFeedbackBanner({
        tone: 'warning',
        message: copy.warnOfflineSaved,
      });
    } finally {
      setSavingItemId(null);
    }
  };

  const approvedCount = useMemo(
    () =>
      Object.values(reviews).filter((r) => r.status === 'approved').length,
    [reviews],
  );
  const needsEditCount = useMemo(
    () =>
      Object.values(reviews).filter((r) => r.status === 'needs_edit').length,
    [reviews],
  );

  const trackApprovedCount = useMemo(() => {
    const ids = [
      ...track.ladders.map((l) => l.id),
      ...track.grids.map((g) => g.id),
      ...track.tricontexts.map((t) => t.id),
    ];
    return ids.filter((id) => reviews[id]?.status === 'approved').length;
  }, [track, reviews]);

  const markdown = useMemo(
    () => buildMarkdown(track, getReviewCopy(lang)),
    [track, lang],
  );

  const stats = useMemo(
    () => ({
      ladders: track.ladders.length,
      grids: track.grids.length,
      tris: track.tricontexts.length,
    }),
    [track],
  );

  const renderAuditToolbar = (itemId: string) => {
    const existing = reviews[itemId];
    return (
      <AuditToolbar
        itemId={itemId}
        copy={copy}
        existing={existing}
        isBusy={savingItemId === itemId}
        isEditing={editingNoteId === itemId}
        draftNote={draftNote}
        onDraftNoteChange={setDraftNote}
        onApprove={() => void submitReview(itemId, 'approved')}
        onToggleEdit={() => {
          if (editingNoteId === itemId) {
            setEditingNoteId(null);
            setDraftNote('');
          } else {
            setEditingNoteId(itemId);
            setDraftNote(existing?.note ?? '');
          }
        }}
        onCancelEdit={() => {
          setEditingNoteId(null);
          setDraftNote('');
        }}
        onSubmitEdit={() => void submitReview(itemId, 'needs_edit', draftNote)}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F5EE] px-4 py-5 text-[#0F172A] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="bento-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                  <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.portalBadge}</span>
                </span>
                <Badge
                  className={
                    syncState === 'd1'
                      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                      : syncState === 'loading'
                        ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                  }
                >
                  {syncState === 'd1' ? (
                    <Cloud className="size-3.5 shrink-0 text-[#059669]" aria-hidden="true" />
                  ) : syncState === 'loading' ? (
                    <RefreshCw className="size-3.5 shrink-0 animate-spin text-[#1D4ED8] motion-reduce:animate-none" aria-hidden="true" />
                  ) : (
                    <WifiOff className="size-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                  )}
                  <span>
                    {syncState === 'd1'
                      ? copy.syncD1
                      : syncState === 'loading'
                        ? copy.syncLoading
                        : copy.syncLocal}
                  </span>
                </Badge>
              </div>
              <h1 className="mt-2 font-serif text-xl font-bold tracking-tight sm:text-2xl">
                {copy.pageTitle}
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                {copy.pageDescLead}
                <strong className="text-[var(--accent-emerald)]">{copy.pageDescApproved}</strong>
                {copy.pageDescOr}
                <strong className="text-[#92400E]">{copy.pageDescNeedsEdit}</strong>
                {copy.pageDescTail}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <LanguageSwitcher />
              <Button
                variant="outline"
                className="min-h-10 px-3 py-2 text-xs"
                onClick={handleRefreshReviews}
              >
                <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.refreshBtn}</span>
              </Button>
              <Link
                href="/study"
                className="tactile-btn min-h-10 rounded-xl border border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                {copy.studyLabBtn}
              </Link>
              <Link
                href="/"
                className="tactile-btn min-h-10 rounded-xl border border-[#E11D48]/40 border-b-[#9F1239] bg-[#FFF1F2] px-3 py-2 text-xs font-semibold text-[var(--accent-tohe)] hover:bg-[#FFE4E6]"
              >
                {copy.homeBtn}
              </Link>
            </div>
          </div>
        </header>

        {/* Mentor Bar */}
        <section aria-label={copy.mentorSectionAria} className="bento-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              {copy.mentorSectionHeading}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-[#A7F3D0] bg-[#ECFDF5] font-mono tabular-nums text-[#065F46]">
                {copy.approvedSummary(approvedCount, totalCurriculumItems)}
              </Badge>
              {needsEditCount > 0 && (
                <Badge className="border-[#FDE68A] bg-[#FFFBEB] font-mono tabular-nums text-[#92400E]">
                  {copy.needsEditSummary(needsEditCount)}
                </Badge>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block space-y-1 text-xs font-semibold text-[#0F172A]">
              <span>{copy.reviewerNameLabel}</span>
              <Input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder={copy.reviewerNamePlaceholder}
                maxLength={50}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-[#0F172A]">
              <span>{copy.reviewerUnitLabel}</span>
              <Input
                value={reviewerUnit}
                onChange={(e) => setReviewerUnit(e.target.value)}
                placeholder={copy.reviewerUnitPlaceholder}
                maxLength={50}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-[#0F172A]">
              <span className="inline-flex items-center gap-1">
                <KeyRound className="size-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>{copy.passcodeLabel}</span>
              </span>
              <Input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={copy.passcodePlaceholder}
                maxLength={32}
              />
            </label>
          </div>

          {feedbackBanner && (
            <div
              role="status"
              className={cn(
                'mt-3 rounded-xl border px-3 py-2 text-xs font-medium',
                feedbackBanner.tone === 'error'
                  ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]'
                  : feedbackBanner.tone === 'warning'
                    ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                    : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
              )}
            >
              {feedbackBanner.message}
            </div>
          )}
        </section>

        {/* Track selector */}
        <nav aria-label={copy.trackNavAria} className="flex flex-wrap gap-1.5">
          {ULIS_FACULTY_TRACKS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                setTrackId(entry.id);
                setEditingNoteId(null);
              }}
              aria-pressed={entry.id === trackId}
              className={cn(
                'min-h-9 cursor-pointer rounded-full px-3.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
                entry.id === trackId
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-white text-[#475569] hover:bg-[#EFECE3] hover:text-[#0F172A]',
              )}
            >
              {entry.label}
            </button>
          ))}
        </nav>

        {/* Action & summary bar */}
        <div className="bento-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#475569]">
            <span>
              {copy.statsSummary(stats.ladders, stats.grids, stats.tris)}
            </span>
            <Badge className="border-[#BFDBFE] bg-[#EFF6FF] font-mono tabular-nums text-[#1D4ED8]">
              {copy.trackApprovedBadge(trackApprovedCount, stats.ladders + stats.grids + stats.tris)}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setViewMode(viewMode === 'audit' ? 'markdown' : 'audit')}
              className="min-h-9 gap-1.5 px-3 text-xs"
            >
              <FileText className="size-3.5" aria-hidden="true" />
              <span>{viewMode === 'audit' ? copy.viewMarkdownBtn : copy.viewAuditBtn}</span>
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                copyToClipboard(markdown).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                })
              }
              className="min-h-9 gap-1.5 px-3 text-xs"
            >
              {copied ? (
                <Check className="size-3.5 text-[#059669]" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              <span>{copied ? copy.copiedMarkdownBtn : copy.copyMarkdownBtn}</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => downloadJson(`tohe-review-${trackId}.json`, { track, reviews })}
              className="min-h-9 gap-1.5 px-3 text-xs"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>{copy.downloadJsonBtn}</span>
            </Button>
          </div>
        </div>

        {viewMode === 'markdown' ? (
          <article className="bento-card max-h-[65dvh] overflow-y-auto p-5">
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#0F172A]">
              {markdown}
            </pre>
          </article>
        ) : (
          <div className="space-y-6">
            {/* Section 1: Ladders */}
            <section className="space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                {copy.secLaddersHeading(track.ladders.length)}
              </h2>
              {track.ladders.map((ladder) => (
                <article key={ladder.id} className="bento-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#1D4ED8]">
                        {ladder.id} · {ladder.category}
                      </span>
                      <h3 className="mt-0.5 text-sm font-bold text-[#0F172A] sm:text-base">
                        {ladder.title}
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-[#475569]">
                      {ladder.scaleMinLabel} → {ladder.scaleMaxLabel}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-5">
                    {ladder.orderedWords.map((w) => (
                      <div
                        key={w.word}
                        className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[11px] font-bold text-[#1D4ED8]">
                          <span>{w.cefr ?? `L${w.level}`}</span>
                          <span className="truncate text-[#475569]">{w.pos}</span>
                        </div>
                        <p className="mt-1 font-bold text-[#0F172A]">{w.word}</p>
                        {w.ipa && (
                          <p className="font-mono text-[10px] text-[#475569]">{w.ipa}</p>
                        )}
                        <p className="mt-1 text-[11px] text-[#0F172A]">{w.meaningVi}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2.5 text-xs text-[#475569]">
                    <strong className="text-[#0F172A]">{copy.takeawayLabel}</strong> {ladder.takeaway}
                  </p>
                  {renderAuditToolbar(ladder.id)}
                </article>
              ))}
            </section>

            {/* Section 2: 4x4 Grids */}
            <section className="space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                {copy.secGridsHeading(track.grids.length)}
              </h2>
              {track.grids.map((grid) => (
                <article key={grid.id} className="bento-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#1D4ED8]">
                        {grid.id}
                      </span>
                      <h3 className="mt-0.5 text-sm font-bold text-[#0F172A] sm:text-base">
                        {grid.title}
                      </h3>
                    </div>
                    <span className="text-xs text-[#475569]">{grid.subtitle}</span>
                  </div>

                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {grid.groups.map((group) => (
                      <div
                        key={group.id}
                        className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-[#0F172A]">{group.categoryTitle}</p>
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1D4ED8]">
                            {group.difficultyTier}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-[#1D4ED8]">
                          {group.words.join(' · ')}
                        </p>
                        <p className="mt-1 text-[11px] text-[#475569]">
                          {group.explanationVi}
                        </p>
                      </div>
                    ))}
                  </div>
                  {renderAuditToolbar(grid.id)}
                </article>
              ))}
            </section>

            {/* Section 3: Tri-Context */}
            <section className="space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                {copy.secTriHeading(track.tricontexts.length)}
              </h2>
              {track.tricontexts.map((tri) => (
                <article key={tri.id} className="bento-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#1D4ED8]">
                        {tri.id} · {copy.answerLabel} {tri.answer}
                      </span>
                      <h3 className="mt-0.5 text-sm font-bold text-[#0F172A] sm:text-base">
                        {tri.answer} <span className="font-mono text-xs text-[#475569]">{tri.ipa}</span>
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-[#475569]">
                      {copy.candidatesLabel} {tri.candidates.join(' · ')}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {tri.sentences.map((s) => (
                      <div
                        key={s.domain}
                        className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 text-xs"
                      >
                        <span className="font-mono text-[10px] font-bold uppercase text-[#1D4ED8]">
                          {s.domain}
                        </span>
                        <p className="mt-1 font-semibold text-[#0F172A]">
                          {s.sentenceWithBlank}
                        </p>
                        <p className="mt-1 text-[11px] text-[#475569]">
                          {copy.meaningLabel} {s.meaningInContextVi}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2.5 text-xs text-[#475569]">
                    <strong className="text-[#0F172A]">{copy.lexicalNoteLabel}</strong> {tri.lexicalNote}
                  </p>
                  {renderAuditToolbar(tri.id)}
                </article>
              ))}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
