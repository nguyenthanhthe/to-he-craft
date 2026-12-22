'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  RotateCcw,
  Send,
  Trophy,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ULIS_FACULTIES, type FavoriteMode, type TelemetryLog } from '@/types';
import { getLandmark } from '@/data/ulisCampusData';
import { SITE_CONFIG } from '@/lib/siteConfig';
import { computeFacultyBoard } from '@/lib/telemetry';
import { cn, formatDuration, formatScore } from '@/lib/utils';
import { resolveQuestById, useGameStore } from '@/store/game-store';
import { useProfileStore, shownName } from '@/store/profile-store';
import { useTelemetryStore } from '@/store/telemetry-store';
import { isRoomActive, publishScore } from '@/lib/roomChannel';
import { Badge, Button, Textarea } from '@/components/ui';
import { getPlayCopy, type PlayCopy } from '@/i18n/play';
import { useGameLang } from '@/i18n/types';

const MODE_OPTION_CODES: { id: 'cards' | 'ai-parry' | 'both'; code: string }[] = [
  { id: 'cards', code: '01' },
  { id: 'ai-parry', code: '02' },
  { id: 'both', code: '03' },
];

function getMissionVerdict(
  finalScore: number,
  knockout: boolean,
  verdicts: PlayCopy['result']['verdicts'],
): {
  title: string;
  badgeLabel: string;
  subtitle: string;
} {
  if (knockout) {
    return {
      title: verdicts.knockout.title,
      badgeLabel: verdicts.knockout.badge,
      subtitle: verdicts.knockout.subtitle,
    };
  }
  if (finalScore >= 4000) {
    return {
      title: verdicts.excellent.title,
      badgeLabel: verdicts.excellent.badge,
      subtitle: verdicts.excellent.subtitle,
    };
  }
  return {
    title: verdicts.passed.title,
    badgeLabel: verdicts.passed.badge,
    subtitle: verdicts.passed.subtitle,
  };
}

function getMeterStatus(
  value: number,
  labels: PlayCopy['result']['meterStatus'],
): {
  label: string;
  toneClass: string;
} {
  if (value >= 70) {
    return {
      label: labels.good,
      toneClass: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
    };
  }
  if (value >= 45) {
    return {
      label: labels.steady,
      toneClass: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
    };
  }
  if (value >= 20) {
    return {
      label: labels.caution,
      toneClass: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
    };
  }
  return {
    label: labels.adjust,
    toneClass: 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]',
  };
}

/* ------------------------ 2-Step Feedback Form ------------------------ */

function SurveyWidget({
  onSubmitted,
  copy,
}: {
  onSubmitted: () => void;
  copy: PlayCopy['result'];
}) {
  const result = useGameStore((s) => s.result);
  const nickname = useGameStore((s) => s.nickname);
  const faculty = useGameStore((s) => s.faculty);
  const addLog = useTelemetryStore((s) => s.addLog);
  const markSurveySubmitted = useGameStore((s) => s.markSurveySubmitted);

  const [rating, setRating] = useState<number>(5);
  const [mode, setMode] = useState<FavoriteMode>('ai-parry');
  const [comment, setComment] = useState('');

  if (!result) return null;
  const quest =
    resolveQuestById(result.landmarkId) ?? getLandmark(result.landmarkId);

  const submit = () => {
    const failedTurn =
      result.knockout && quest && result.knockoutTurn !== null
        ? quest.turns[result.knockoutTurn - 1]
        : undefined;

    const log: TelemetryLog = {
      id: `live-${Date.now()}`,
      nickname: nickname.trim() || copy.defaultStudentName,
      faculty: faculty ?? ULIS_FACULTIES[0],
      landmarkId: result.landmarkId,
      completed: !result.knockout,
      finalScore: result.finalScore,
      durationSeconds: result.durationSeconds,
      confidenceRating: rating,
      favoriteMode: mode,
      comment: comment.trim(),
      failedTrap: failedTurn?.trapName ?? null,
      knockoutTurn: result.knockoutTurn,
      playedAt: new Date().toISOString(),
    };
    addLog(log);
    markSurveySubmitted();
    onSubmitted();
  };

  return (
    <section
      aria-label={copy.survey.aria}
      className="bento-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck
            className="h-4 w-4 shrink-0 text-[#1D4ED8]"
            aria-hidden="true"
          />
          <h3 className="text-sm font-bold text-[#0F172A]">
            {copy.survey.heading}
          </h3>
        </div>
        <Badge className="text-[11px] font-semibold text-[#475569]">
          {copy.survey.savedBadge}
        </Badge>
      </div>

      {/* Step 1 — Confidence rating */}
      <div className="mt-3.5">
        <p className="text-xs font-semibold text-[#0F172A]">
          {copy.survey.step1}
        </p>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((n) => {
            const selected = rating === n;
            return (
              <button
                key={n}
                type="button"
                aria-label={copy.survey.ratingAria(n)}
                aria-pressed={selected}
                onClick={() => setRating(n)}
                className={cn(
                  'tactile-tile flex min-h-11 items-center justify-center rounded-xl font-mono text-sm font-bold tabular-nums',
                  selected
                    ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] text-white hover:bg-[#1D4ED8]'
                    : 'bg-[#F7F5EE] text-[#0F172A]',
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-[#475569]">
          <span>{copy.survey.lowConfidence}</span>
          <span>{copy.survey.highConfidence}</span>
        </div>
      </div>

      {/* Step 2 — Preferred mode + optional note */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-[#0F172A]">
          {copy.survey.step2}
        </p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {MODE_OPTION_CODES.map((opt) => {
            const active = mode === opt.id;
            const modeText = copy.survey.modes[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(opt.id)}
                className={cn(
                  'tactile-tile rounded-xl px-3.5 py-2.5 text-left',
                  active
                    ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] text-white hover:bg-[#1D4ED8]'
                    : 'bg-[#F7F5EE] text-[#0F172A]',
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[11px] font-bold',
                    active ? 'text-white/80' : 'text-[#1D4ED8]',
                  )}
                >
                  {opt.code}
                </span>
                <span className="mt-0.5 block text-xs font-bold">
                  {modeText.label}
                </span>
                <span
                  className={cn(
                    'mt-0.5 block text-[11px]',
                    active ? 'text-white/85' : 'text-[#475569]',
                  )}
                >
                  {modeText.sub}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3.5">
        <label
          htmlFor="result-survey-comment"
          className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
        >
          {copy.survey.commentLabel}
        </label>
        <Textarea
          id="result-survey-comment"
          rows={2}
          value={comment}
          maxLength={220}
          onChange={(e) => setComment(e.target.value)}
          className="border-[#CBD5E1] bg-[#F7F5EE] focus:bg-white"
          placeholder={copy.survey.commentPlaceholder}
        />
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <Button
          variant="primary"
          className="tactile-btn flex-1"
          onClick={submit}
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copy.survey.submit}</span>
        </Button>
      </div>
    </section>
  );
}

/* ----------------------------- ResultScreen --------------------------- */

export function ResultScreen() {
  const lang = useGameLang();
  const copy = getPlayCopy(lang).result;
  const battleCopy = getPlayCopy(lang).battle;
  const result = useGameStore((s) => s.result);
  const nickname = useGameStore((s) => s.nickname);
  const faculty = useGameStore((s) => s.faculty);
  const clarity = useGameStore((s) => s.clarity);
  const vibe = useGameStore((s) => s.vibe);
  const startQuest = useGameStore((s) => s.startQuest);
  const goLobby = useGameStore((s) => s.goLobby);
  const logs = useTelemetryStore((s) => s.logs);

  const [thanks, setThanks] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);

  /* PIN/QR classroom room: broadcast score to the room channel (multi-tab). */
  useEffect(() => {
    if (!result || !isRoomActive()) return;
    const profile = useProfileStore.getState().profile;
    const name = profile
      ? shownName(profile)
      : nickname.trim() || copy.guestName;
    publishScore(
      result.finalScore,
      Math.max(1, result.history.length),
      name,
      profile ? profile.faculty : (faculty ?? copy.guestName),
    );
  }, [result, nickname, faculty, copy.guestName]);

  const activeFaculty = faculty ?? ULIS_FACULTIES[0];
  const facultyBoard = useMemo(() => computeFacultyBoard(logs), [logs]);
  const facultyRankIndex = useMemo(
    () => facultyBoard.findIndex((f) => f.faculty === activeFaculty),
    [facultyBoard, activeFaculty],
  );
  const facultyStats =
    facultyRankIndex >= 0 ? facultyBoard[facultyRankIndex] : null;

  if (!result) return null;

  const quest =
    resolveQuestById(result.landmarkId) ?? getLandmark(result.landmarkId);
  const verdict = getMissionVerdict(result.finalScore, result.knockout, copy.verdicts);
  const clarityStatus = getMeterStatus(clarity, copy.meterStatus);
  const vibeStatus = getMeterStatus(vibe, copy.meterStatus);

  const positiveTurns = result.history.filter((h) => h.vibeDelta > 0).length;
  const paceStatus = result.knockout
    ? copy.paceAdjust
    : positiveTurns >= result.history.length
      ? copy.paceSmooth
      : copy.paceSteady;

  const failedTurn =
    result.knockout && quest && result.knockoutTurn !== null
      ? quest.turns[result.knockoutTurn - 1]
      : undefined;

  const takeawayTurn =
    failedTurn ?? quest?.turns[quest.turns.length - 1] ?? quest?.turns[0];

  const shareUrl = `${SITE_CONFIG.url}/play/${result.landmarkId}`;

  const handleCopyShare = async () => {
    const shareText = [
      copy.shareLines.header(SITE_CONFIG.name),
      copy.shareLines.mission(quest?.questTitle ?? quest?.name ?? result.landmarkId),
      copy.shareLines.stats(formatScore(result.finalScore), clarity, vibe),
      copy.shareLines.pace(positiveTurns, result.history.length, formatDuration(result.durationSeconds)),
      copy.shareLines.tryAt(shareUrl),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedResult(true);
      window.setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      setCopiedResult(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7F5EE] px-3.5 py-6 text-[#0F172A] sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-[800px] flex-col gap-4">
        {/* Bento Celebration Summary */}
        <section className="bento-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
            <div className="flex items-center gap-2">
              <Trophy
                className="h-4 w-4 shrink-0 text-[#D97706]"
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                {copy.summaryHeading(SITE_CONFIG.name)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'rounded-lg border px-2 py-0.5 font-mono text-[11px] font-bold uppercase',
                  result.knockout
                    ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]'
                    : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
                )}
              >
                {verdict.badgeLabel}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyShare()}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2.5 py-1 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                {copiedResult ? (
                  <>
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[#059669]"
                      aria-hidden="true"
                    />
                    <span>{copy.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{copy.share}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4">
            <p className="truncate text-xs font-medium text-[#475569]">
              {quest?.questTitle ?? quest?.name ?? copy.defaultMissionTitle} ·{' '}
              <span className="font-semibold text-[#0F172A]">
                {nickname.trim() || copy.defaultStudentName}
              </span>
            </p>
            <h1 className="mt-1 text-xl font-bold text-[#0F172A] sm:text-2xl">
              {verdict.title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-sm">
              {verdict.subtitle}
            </p>
          </div>

          {/* 3-Tile Bento Summary */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {copy.scoreLabel}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#1D4ED8]">
                {formatScore(result.finalScore)}
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-[#475569]">
                {copy.clarityShort} {clarity} · {copy.vibeShort} {vibe}
              </p>
            </div>

            <div className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {copy.paceLabel}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F172A]">
                {positiveTurns}/{result.history.length}
                <span className="ml-1 font-sans text-xs font-medium text-[#475569]">
                  {copy.goodTurnsUnit}
                </span>
              </p>
              <p className="mt-1 font-mono text-[11px] tabular-nums text-[#475569]">
                {formatDuration(result.durationSeconds)} · {paceStatus}
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3.5 sm:col-span-1">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                {copy.takeawayHeading}
              </p>
              <p className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-[#0F172A] sm:text-sm">
                {takeawayTurn?.trapName ?? copy.takeawayFallback}
              </p>
              {takeawayTurn && takeawayTurn.expectedKeywords.length > 0 && (
                <p className="mt-1 truncate font-mono text-[11px] font-semibold text-[#1D4ED8]">
                  {takeawayTurn.expectedKeywords.slice(0, 2).join(' · ')}
                </p>
              )}
            </div>
          </div>

          {/* Clarity & Vibe Final Bars */}
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2DFD5] bg-white p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#0F172A]">{copy.clarityFull}</span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'rounded-md border px-1.5 py-0.5 text-[11px] font-semibold',
                      clarityStatus.toneClass,
                    )}
                  >
                    {clarityStatus.label}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#0F172A]">
                    {clarity}/100
                  </span>
                </div>
              </div>
              <progress
                value={clarity}
                max={100}
                className={cn(
                  'editorial-progress mt-2 block w-full',
                  clarity <= 25 && 'is-warning',
                )}
                aria-label={copy.clarityFull}
              />
            </div>

            <div className="rounded-xl border border-[#E2DFD5] bg-white p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#0F172A]">
                  {copy.vibeFull}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'rounded-md border px-1.5 py-0.5 text-[11px] font-semibold',
                      vibeStatus.toneClass,
                    )}
                  >
                    {vibeStatus.label}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#0F172A]">
                    {vibe}/100
                  </span>
                </div>
              </div>
              <progress
                value={vibe}
                max={100}
                className={cn(
                  'editorial-progress mt-2 block w-full',
                  vibe <= 25 && 'is-warning',
                )}
                aria-label={copy.vibeFull}
              />
            </div>
          </div>

          {/* Concise Takeaway Rubric */}
          {takeawayTurn && (
            <div className="mt-3 rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3.5">
              <p className="text-xs leading-relaxed text-[#475569] sm:text-sm">
                <strong className="text-[#0F172A]">{copy.rubricPrefix}</strong>
                {takeawayTurn.culturalTrapRubric}
              </p>
              {takeawayTurn.expectedKeywords.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {takeawayTurn.expectedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg border border-[#E2DFD5] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F172A]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Turn-by-Turn Log (Mobile-clean + Desktop Table, Zero Horizontal Overflow) */}
        <section className="bento-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
              {copy.logHeading(result.history.length)}
            </h2>
            {facultyStats && (
              <span className="truncate font-mono text-[11px] font-medium tabular-nums text-[#475569]">
                {activeFaculty} · #{facultyRankIndex + 1} ({copy.avgShort}{' '}
                {formatScore(facultyStats.avgScore)})
              </span>
            )}
          </div>

          {/* Compact mobile cards (< sm) */}
          <div className="mt-3 space-y-2 sm:hidden">
            {result.history.map((h, i) => {
              const turnMeta = quest?.turns[h.turnNumber - 1];
              return (
                <div
                  key={`${h.turnNumber}-${i}`}
                  className="rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold tabular-nums text-[#1D4ED8]">
                      {copy.turnPrefix} 0{h.turnNumber} ·{' '}
                      {copy.sources[h.source] ?? copy.sources.card}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-[#0F172A]">
                      +{formatScore(h.turnPoints)} {battleCopy.pointsShort}
                    </span>
                  </div>
                  {turnMeta && (
                    <p className="mt-1 truncate text-[11px] text-[#475569]">
                      {turnMeta.trapName}
                    </p>
                  )}
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#475569]">
                      {copy.emotions[h.emotion]}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      <span
                        className={
                          h.clarityDelta >= 0
                            ? 'text-[#1D4ED8]'
                            : 'text-[#DC2626]'
                        }
                      >
                        {copy.clarityShort} {h.clarityDelta >= 0 ? '+' : ''}
                        {h.clarityDelta}
                      </span>
                      {' · '}
                      <span
                        className={
                          h.vibeDelta >= 0
                            ? 'text-[#059669]'
                            : 'text-[#DC2626]'
                        }
                      >
                        {copy.vibeShort} {h.vibeDelta >= 0 ? '+' : ''}
                        {h.vibeDelta}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table (>= sm) */}
          <div className="mt-3 hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2DFD5] bg-[#F7F5EE] font-mono text-[11px] uppercase text-[#475569]">
                <tr>
                  <th className="px-3 py-2">{copy.tableHeaders.turn}</th>
                  <th className="px-3 py-2">{copy.tableHeaders.method}</th>
                  <th className="px-3 py-2">{copy.tableHeaders.reaction}</th>
                  <th className="px-3 py-2 text-right">{copy.tableHeaders.clarity}</th>
                  <th className="px-3 py-2 text-right">{copy.tableHeaders.vibe}</th>
                  <th className="px-3 py-2 text-right">{copy.tableHeaders.points}</th>
                </tr>
              </thead>
              <tbody>
                {result.history.map((h, i) => {
                  const turnMeta = quest?.turns[h.turnNumber - 1];
                  return (
                    <tr
                      key={`${h.turnNumber}-${i}`}
                      className="border-b border-[#E2DFD5] last:border-b-0"
                    >
                      <td className="px-3 py-2.5 font-mono font-bold tabular-nums text-[#1D4ED8]">
                        0{h.turnNumber}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-[#0F172A]">
                          {copy.sources[h.source] ?? copy.sources.card}
                        </p>
                        {turnMeta && (
                          <p className="mt-0.5 text-[11px] text-[#475569]">
                            {turnMeta.trapName}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[#475569]">
                        {copy.emotions[h.emotion]}
                      </td>
                      <td
                        className={cn(
                          'px-3 py-2.5 text-right font-mono font-semibold tabular-nums',
                          h.clarityDelta >= 0
                            ? 'text-[#1D4ED8]'
                            : 'text-[#DC2626]',
                        )}
                      >
                        {h.clarityDelta >= 0 ? '+' : ''}
                        {h.clarityDelta}
                      </td>
                      <td
                        className={cn(
                          'px-3 py-2.5 text-right font-mono font-semibold tabular-nums',
                          h.vibeDelta >= 0
                            ? 'text-[#059669]'
                            : 'text-[#DC2626]',
                        )}
                      >
                        {h.vibeDelta >= 0 ? '+' : ''}
                        {h.vibeDelta}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-[#0F172A]">
                        +{formatScore(h.turnPoints)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2-Step Feedback Survey OR Saved Confirmation */}
        {!result.surveySubmitted ? (
          <SurveyWidget
            onSubmitted={() => setThanks(true)}
            copy={copy}
          />
        ) : (
          <section className="bento-card border-[#A7F3D0] bg-[#ECFDF5] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#065F46]">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#059669]"
                aria-hidden="true"
              />
              <span>
                {thanks
                  ? copy.survey.thanksSaved
                  : copy.survey.alreadyRecorded}
              </span>
            </div>
          </section>
        )}

        {/* Navigation Actions */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <Button
            variant="primary"
            className="tactile-btn w-full"
            onClick={goLobby}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.backToHub(SITE_CONFIG.name)}</span>
          </Button>
          <Button
            variant="outline"
            className="tactile-btn w-full"
            onClick={() => startQuest(result.landmarkId)}
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.replay}</span>
          </Button>
          <Link
            href="/"
            className="tactile-btn min-h-11 w-full gap-2 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1D4ED8] hover:border-[#1D4ED8]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.homeShop}</span>
          </Link>
        </div>

        {/* Canonical site link */}
        <p className="text-center font-mono text-[11px] text-[#475569]">
          <a
            href={SITE_CONFIG.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#1D4ED8]"
          >
            {SITE_CONFIG.url}
          </a>
        </p>
      </div>
    </div>
  );
}
