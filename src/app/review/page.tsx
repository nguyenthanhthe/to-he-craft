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
import { Badge, Button, Field, Input } from '@/components/ui';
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

function buildMarkdown(track: (typeof ULIS_FACULTY_TRACKS)[number]): string {
  const lines: string[] = [];
  lines.push(`# Soát nội dung — ${track.label} (${track.facultyTag})`);
  lines.push('');

  lines.push('## Thang từ (ladders)');
  for (const ladder of track.ladders) {
    lines.push(`### ${ladder.title} — id: ${ladder.id}`);
    for (const word of ladder.orderedWords) {
      lines.push(
        `- [${word.level}] ${word.word} (${word.pos ?? ''} ${word.ipa ?? ''}) — nghĩa: ${word.meaningVi} — ví dụ: ${word.example}`,
      );
    }
    lines.push(`- Điểm rút ra: ${ladder.takeaway}`);
    lines.push('');
  }

  lines.push('## Nối chủ đề 4×4 (grids)');
  for (const grid of track.grids) {
    lines.push(`### ${grid.title} — id: ${grid.id}`);
    for (const group of grid.groups) {
      lines.push(`- ${group.categoryTitle} (${group.difficultyTier}): ${group.words.join(' · ')}`);
      lines.push(`  - Giải thích: ${group.explanationVi}`);
    }
    lines.push('');
  }

  lines.push('## Đa nghĩa 3 ngữ cảnh (tricontexts)');
  for (const tri of track.tricontexts) {
    lines.push(`### ${tri.answer} (${tri.ipa}) — id: ${tri.id}`);
    for (const sentence of tri.sentences) {
      lines.push(`- [${sentence.domain}] ${sentence.sentenceWithBlank}`);
      lines.push(`  - Nghĩa trong câu: ${sentence.meaningInContextVi}`);
    }
    lines.push(`- Ứng viên: ${tri.candidates.join(' · ')}`);
    lines.push(`- Ghi chú: ${tri.lexicalNote}`);
    lines.push(`- Quest luyện tập: ${tri.practiceQuestId}`);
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
            <ToHeSealStamp label="Đã thẩm định Festival" tone="emerald" />
          ) : existing?.status === 'needs_edit' ? (
            <Badge className="border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]">
              <AlertCircle className="size-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
              <span>Cần chỉnh sửa</span>
            </Badge>
          ) : (
            <Badge className="border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]">
              Chờ thẩm định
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
            <span>Đã thẩm định chuẩn</span>
          </Button>
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={onToggleEdit}
            className="min-h-9 rounded-lg px-2.5 py-1 text-xs"
          >
            <MessageSquarePlus className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Góp ý chỉnh sửa</span>
          </Button>
        </div>
      </div>

      {existing?.status === 'needs_edit' && existing.note && !isEditing && (
        <p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
          <strong>Góp ý Mentor:</strong> {existing.note}
        </p>
      )}

      {isEditing && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F5EE] p-3 sm:flex-row sm:items-center">
          <Field
            label="Ghi chú điểm cần chỉnh sửa"
            srOnlyLabel
            className="flex-1"
          >
            <Input
              value={draftNote}
              onChange={(e) => onDraftNoteChange(e.target.value)}
              placeholder="Ghi chú điểm cần chỉnh sửa (ngữ nghĩa, IPA, ví dụ câu)..."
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
              Gửi góp ý
            </Button>
            <Button
              variant="ghost"
              onClick={onCancelEdit}
              className="min-h-10 rounded-lg px-2.5 py-1.5 text-xs"
            >
              Hủy
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReviewPage() {
  const [trackId, setTrackId] = useState<FacultyTrackId>('en');
  const [viewMode, setViewMode] = useState<'audit' | 'markdown'>('audit');
  const [copied, setCopied] = useState(false);

  const [reviewerName, setReviewerName] = useState('Giảng viên Festival');
  const [reviewerUnit, setReviewerUnit] = useState('Khoa Ngôn ngữ Festival');
  const [passcode, setPasscode] = useState('');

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
          };
          if (parsed.reviewerName) setReviewerName(parsed.reviewerName);
          if (parsed.reviewerUnit) setReviewerUnit(parsed.reviewerUnit);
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
        JSON.stringify({ reviewerName, reviewerUnit }),
      );
    } catch {}
  }, [reviewerName, reviewerUnit]);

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
        message: 'Vui lòng nhập Tên Giảng viên / Mentor (ít nhất 2 ký tự) trước khi thẩm định.',
      });
      return;
    }
    if (!passcode.trim()) {
      setFeedbackBanner({
        tone: 'error',
        message: 'Vui lòng nhập Mã duyệt Mentor trước khi thẩm định.',
      });
      return;
    }
    if (status === 'needs_edit' && !noteText.trim()) {
      setFeedbackBanner({
        tone: 'warning',
        message: 'Nhập ngắn gọn nội dung cần chỉnh sửa trước khi gửi góp ý.',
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
          message: 'Mã duyệt Mentor không chính xác (401). Vui lòng kiểm tra lại Mã duyệt với Ban tổ chức.',
        });
        return;
      }

      if (res.status === 429) {
        setFeedbackBanner({
          tone: 'error',
          message: 'Quá nhiều lượt gửi thẩm định (429). Vui lòng đợi ít phút rồi thử lại.',
        });
        return;
      }

      if (res.status === 503) {
        const errData = (await res.json().catch(() => null)) as ReviewsApiPostResponse | null;
        setFeedbackBanner({
          tone: 'error',
          message:
            errData?.error === 'mentor_auth_not_configured'
              ? 'Cổng thẩm định Mentor chưa được cấu hình mã duyệt trên máy chủ (503). Vui lòng liên hệ quản trị viên.'
              : 'Cơ sở dữ liệu thẩm định hiện chưa sẵn sàng (503). Vui lòng thử lại sau.',
        });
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
            ? `Đã đóng dấu thẩm định chuẩn D1 cho mục ${itemId}.`
            : `Đã ghi nhận góp ý chỉnh sửa lên D1 cho mục ${itemId}.`,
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
        message: 'Chưa kết nối được Cloudflare D1 — bản thẩm định đã lưu tạm trên trình duyệt.',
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

  const markdown = useMemo(() => buildMarkdown(track), [track]);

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
                  <span>Cổng Thẩm Định Mentor Festival</span>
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
                      ? 'Đồng bộ Cloudflare D1'
                      : syncState === 'loading'
                        ? 'Đang tải thẩm định...'
                        : 'Chế độ cục bộ'}
                  </span>
                </Badge>
              </div>
              <h1 className="mt-2 font-serif text-xl font-bold tracking-tight sm:text-2xl">
                Kiểm duyệt học liệu 6 Khoa Ngôn ngữ (Thang từ · 4×4 · Đa nghĩa)
              </h1>
              <p className="mt-1 text-sm text-[#475569]">
                Giảng viên và Mentor Festival rà soát trực tiếp từng mục nội dung, đóng dấu{' '}
                <strong className="text-[var(--accent-emerald)]">Đã thẩm định chuẩn</strong> hoặc gửi{' '}
                <strong className="text-[#92400E]">Góp ý chỉnh sửa</strong> lưu trực tiếp lên Cloudflare D1.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-10 px-3 py-2 text-xs"
                onClick={handleRefreshReviews}
              >
                <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Làm mới</span>
              </Button>
              <Link
                href="/study"
                className="tactile-btn min-h-10 rounded-xl border border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                Phòng học thuật
              </Link>
              <Link
                href="/"
                className="tactile-btn min-h-10 rounded-xl border border-[#E11D48]/40 border-b-[#9F1239] bg-[#FFF1F2] px-3 py-2 text-xs font-semibold text-[var(--accent-tohe)] hover:bg-[#FFE4E6]"
              >
                Tiệm Tò He
              </Link>
            </div>
          </div>
        </header>

        {/* Mentor Bar */}
        <section aria-label="Thông tin Giảng viên thẩm định" className="bento-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Hồ sơ Mentor &amp; Mã duyệt chuyên môn
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-[#A7F3D0] bg-[#ECFDF5] font-mono tabular-nums text-[#065F46]">
                Đã thẩm định chuẩn: {approvedCount}/{totalCurriculumItems} mục
              </Badge>
              {needsEditCount > 0 && (
                <Badge className="border-[#FDE68A] bg-[#FFFBEB] font-mono tabular-nums text-[#92400E]">
                  Cần chỉnh sửa: {needsEditCount}
                </Badge>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block space-y-1 text-xs font-semibold text-[#0F172A]">
              <span>Tên Giảng viên / Mentor</span>
              <Input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="VD: TS. Nguyễn Lan Anh"
                maxLength={50}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-[#0F172A]">
              <span>Khoa / Đơn vị</span>
              <Input
                value={reviewerUnit}
                onChange={(e) => setReviewerUnit(e.target.value)}
                placeholder="VD: Khoa Tiếng Anh Festival"
                maxLength={50}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-[#0F172A]">
              <span className="inline-flex items-center gap-1">
                <KeyRound className="size-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>Mã duyệt Giảng viên / Mentor</span>
              </span>
              <Input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Nhập mã thẩm định nội bộ…"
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
        <nav aria-label="Chọn khoa" className="flex flex-wrap gap-1.5">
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
              {stats.ladders} thang từ · {stats.grids} bàn 4×4 · {stats.tris} câu đa nghĩa
            </span>
            <Badge className="border-[#BFDBFE] bg-[#EFF6FF] font-mono tabular-nums text-[#1D4ED8]">
              Khoa này: {trackApprovedCount}/{stats.ladders + stats.grids + stats.tris} đã chuẩn
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setViewMode(viewMode === 'audit' ? 'markdown' : 'audit')}
              className="min-h-9 gap-1.5 px-3 text-xs"
            >
              <FileText className="size-3.5" aria-hidden="true" />
              <span>{viewMode === 'audit' ? 'Xem Markdown phẳng' : 'Chế độ Thẩm định'}</span>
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
              <span>{copied ? 'Đã sao chép Markdown' : 'Sao chép Markdown'}</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => downloadJson(`tohe-review-${trackId}.json`, { track, reviews })}
              className="min-h-9 gap-1.5 px-3 text-xs"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Tải JSON</span>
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
                1. Thang từ sắc thái A2→C2 ({track.ladders.length} bài)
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
                    <strong className="text-[#0F172A]">Điểm rút ra:</strong> {ladder.takeaway}
                  </p>
                  {renderAuditToolbar(ladder.id)}
                </article>
              ))}
            </section>

            {/* Section 2: 4x4 Grids */}
            <section className="space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                2. Bàn Nối chủ đề 4×4 ({track.grids.length} bàn)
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
                3. Đa nghĩa 3 ngữ cảnh ({track.tricontexts.length} câu)
              </h2>
              {track.tricontexts.map((tri) => (
                <article key={tri.id} className="bento-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#1D4ED8]">
                        {tri.id} · Đáp án: {tri.answer}
                      </span>
                      <h3 className="mt-0.5 text-sm font-bold text-[#0F172A] sm:text-base">
                        {tri.answer} <span className="font-mono text-xs text-[#475569]">{tri.ipa}</span>
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-[#475569]">
                      Ứng viên: {tri.candidates.join(' · ')}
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
                          Nghĩa: {s.meaningInContextVi}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2.5 text-xs text-[#475569]">
                    <strong className="text-[#0F172A]">Ghi chú từ vựng:</strong> {tri.lexicalNote}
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
