'use client';

import { encode } from 'uqr';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardCopy,
  Crown,
  Flame,
  LogOut,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  Radio,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Users,
  WifiOff,
} from 'lucide-react';
import { Button, Field, Input, Modal, Select } from '@/components/ui';
import {
  ULIS_FACULTY_TRACKS,
  type FacultyTrackId,
} from '@/data/ulisMultilangData';
import { TOHE_FIGURINES } from '@/lib/artCatalog';
import { ToHeArtifact, ToHeSealStamp } from '@/components/ToHeArtifact';
import {
  createRoom,
  getRoomSnapshot,
  getServerRoomSnapshot,
  hostConfigureRoom,
  hostEndRound,
  hostResetRound,
  hostStartRound,
  joinRoom,
  leaveRoom,
  subscribeRoom,
  type RoomGameMode,
  type RoomSnapshot,
} from '@/lib/roomChannel';
import type { RoomSelf } from '@/lib/roomChannel';
import {
  playButtonPress,
  playScorePing,
  playSuccessChime,
  playThemeSelect,
  playTileTap,
  playToTeWhistle,
  playVictoryCelebration,
} from '@/lib/audioFeedback';
import { useProfileHydrate, useProfileStore, shownName } from '@/store/profile-store';
import { getRoomCopy, type RoomCopy } from '@/i18n/room';
import { useGameLang } from '@/i18n/types';
import { inferSpeechLang } from '@/lib/speech';
import { cn } from '@/lib/utils';

const DURATION_OPTIONS = [45, 60, 90] as const;
const JOIN_FOUND_TIMEOUT_MS = 4500;

const emptySubscribe = () => () => {};

function readWindowOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

function inferTrackFromFaculty(label: string): FacultyTrackId {
  const detected = inferSpeechLang(label);
  return detected === 'vi' ? 'en' : detected;
}

function getPuzzleOptions(
  faculty: FacultyTrackId,
  mode: RoomGameMode,
  copy: RoomCopy,
): Array<{ id: string; label: string }> {
  const track = ULIS_FACULTY_TRACKS.find((t) => t.id === faculty) ?? ULIS_FACULTY_TRACKS[0];
  if (mode === 'ladder') {
    return track.ladders.map((p) => ({
      id: p.id,
      label: `${p.indexCode}. ${p.title}`,
    }));
  }
  if (mode === 'grid') {
    return track.grids.map((p) => ({
      id: p.id,
      label: `${p.indexCode}. ${p.title}`,
    }));
  }
  return track.tricontexts.map((p) => ({
    id: p.id,
    label: copy.triLabel(p.indexCode, p.sentences[0]?.domain ?? '3 contexts'),
  }));
}

function getModeLabel(mode: RoomGameMode, copy: RoomCopy): string {
  return copy.modeLabels[mode] ?? copy.modeLabels.ladder;
}

/* ------------------------------- QR Matrix ------------------------------- */

function QrMatrix({ value, size = 160, ariaLabel }: { value: string; size?: number; ariaLabel: string }) {
  const { path, modules } = useMemo(() => {
    const qr = encode(value, { border: 1, ecc: 'M' });
    let d = '';
    for (let y = 0; y < qr.size; y += 1) {
      for (let x = 0; x < qr.size; x += 1) {
        if (qr.data[y][x]) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { path: d, modules: qr.size };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox={`0 0 ${modules} ${modules}`}
      width={size}
      height={size}
      className="rounded-xl bg-white p-1.5 shadow-xs"
    >
      <path d={path} fill="#0F172A" />
    </svg>
  );
}

/* ---------------------------- Identity ---------------------------- */

function newClientId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `t-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildSelfFromProfile(copy: RoomCopy): RoomSelf {
  const profile = useProfileStore.getState().profile;
  if (profile) {
    return {
      id: newClientId(),
      name: shownName(profile),
      faculty: copy.faculties[profile.faculty as keyof RoomCopy['faculties']] ?? profile.faculty,
    };
  }
  return { id: newClientId(), name: copy.guestName, faculty: copy.defaultFaculty };
}

/* ----------------------------- Entry ----------------------------- */

function EntryScreen({ initialPin, copy }: { initialPin: string; copy: RoomCopy }) {
  useProfileHydrate();
  const [pin, setPin] = useState(initialPin);
  const [error, setError] = useState<string | null>(null);
  const pinErrorId = useId();

  const handleCreate = () => {
    playButtonPress();
    createRoom(buildSelfFromProfile(copy));
  };

  const handleJoin = () => {
    const normalized = pin.replace(/\D/g, '');
    if (normalized.length !== 6) {
      setError(copy.pinError);
      return;
    }
    playButtonPress();
    joinRoom(normalized, buildSelfFromProfile(copy));
  };

  return (
    <div className="space-y-4 p-1 sm:p-2">
      <div className="paper-craft-surface rounded-xl p-3.5 text-xs leading-relaxed text-[#475569]">
        <strong className="text-[#0F172A]">{copy.entry.introStrong}</strong>
        {copy.entry.introRest}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleCreate}
          className="tactile-tile flex flex-col items-start gap-1.5 rounded-xl p-4 text-left hover:border-[#E11D48]"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#E11D48]">
            <Radio className="size-3.5" aria-hidden="true" /> {copy.entry.hostBadge}
          </span>
          <span className="text-sm font-bold text-[#0F172A]">{copy.entry.hostTitle}</span>
          <span className="text-xs text-[#475569]">
            {copy.entry.hostDesc}
          </span>
        </button>

        <div className="tactile-tile flex flex-col gap-2 rounded-xl p-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Users className="size-3.5" aria-hidden="true" /> {copy.entry.studentBadge}
          </span>
          <Field label={copy.entry.pinFieldLabel} srOnlyLabel>
            <Input
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleJoin();
                }
              }}
              inputMode="numeric"
              placeholder={copy.entry.pinPlaceholder}
              invalid={Boolean(error)}
              errorId={pinErrorId}
              className="text-center font-mono text-lg font-bold tracking-widest"
            />
          </Field>
          <Button onClick={handleJoin} className="min-h-10 w-full text-xs">
            {copy.entry.joinBtn}
          </Button>
        </div>
      </div>

      {error && (
        <p
          id={pinErrorId}
          role="alert"
          className="rounded-xl bg-[#FFF1F2] px-3 py-2 text-xs font-semibold text-[#9F1239]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------ Side-by-Side Showdown Panels ------------------ */

function ShowdownPanels({ snapshot, copy }: { snapshot: RoomSnapshot; copy: RoomCopy }) {
  const maxMistakeCount = snapshot.mistakes[0]?.count ?? 1;
  const topTrap = snapshot.mistakes[0];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Left: Live Leaderboard */}
      <div className="clay-stage-card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2DFD5] pb-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Trophy className="size-4" aria-hidden="true" />
            <span>{copy.showdown.leaderboardTitle}</span>
          </p>
          <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums">
            {copy.showdown.submittedCount(snapshot.scores.length, snapshot.members.length)}
          </span>
        </div>

        <div className="space-y-2">
          {snapshot.scores.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EE] px-4 py-6 text-center text-xs text-[#475569]">
              {copy.showdown.waitingScores}
            </p>
          ) : (
            snapshot.scores.map((entry, idx) => {
              const isSelf = entry.id === snapshot.selfId;
              const entryTrack = inferTrackFromFaculty(entry.faculty);
              return (
                <div
                  key={entry.id}
                  className={cn(
                    'animate-score-in flex items-center justify-between gap-2 rounded-xl border p-2.5 shadow-xs',
                    isSelf ? 'border-[#1D4ED8] bg-[#EFF6FF]/60' : 'border-[#E2DFD5] bg-white',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-black',
                        idx === 0
                          ? 'bg-[#FFFBEB] text-[#D97706]'
                          : idx === 1
                            ? 'bg-[#F1F5F9] text-[#334155]'
                            : 'bg-[#F7F5EE] text-[#64748B]',
                      )}
                    >
                      #{idx + 1}
                    </span>
                    <ToHeArtifact trackId={entryTrack} variant="thumb" size={28} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-xs font-bold text-[#0F172A]">
                        <span className="truncate">{entry.name}</span>
                        {isSelf && (
                          <span className="rounded bg-[#1D4ED8] px-1 py-0.5 text-[9px] font-bold text-white">
                            {copy.showdown.youBadge}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[10px] text-[#64748B]">
                        {entry.faculty}
                        {entry.solved > 0 && copy.showdown.solvedCount(entry.solved)}
                        {typeof entry.elapsedMs === 'number' && entry.elapsedMs > 0
                          ? ` · ${(entry.elapsedMs / 1000).toFixed(1)}s`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-black tabular-nums text-[#059669]">
                    {entry.score}{copy.showdown.scoreUnit}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Class Misconception Heatmap */}
      <div className="clay-stage-card flex flex-col justify-between gap-3 p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2DFD5] pb-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E11D48]">
              <Flame className="size-4" aria-hidden="true" />
              <span>{copy.showdown.heatmapTitle}</span>
            </p>
            <span className="font-mono text-[11px] font-semibold text-[#64748B]">
              Misconception Heatmap
            </span>
          </div>

          {snapshot.mistakes.length === 0 ? (
            <div className="rounded-xl bg-[#F7F5EE] px-4 py-6 text-center text-xs text-[#475569]">
              <Sparkles className="mx-auto mb-1.5 size-5 text-[#059669]" aria-hidden="true" />
              {copy.showdown.noTraps}
            </div>
          ) : (
            <div className="space-y-2.5">
              {snapshot.mistakes.slice(0, 6).map((stat, idx) => {
                const widthPct = Math.max(12, Math.round((stat.count / Math.max(1, maxMistakeCount)) * 100));
                const barColor =
                  idx === 0
                    ? 'bg-[#E11D48]'
                    : idx <= 2
                      ? 'bg-[#D97706]'
                      : 'bg-[#1D4ED8]';
                return (
                  <div key={stat.itemKey} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 truncate font-semibold text-[#0F172A]">
                        {stat.label}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-[#9F1239]">
                        {copy.showdown.hitCount(stat.count)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                      <div
                        className={cn('h-full rounded-full transition-[width] duration-300', barColor)}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#78350F]">
          <p className="flex items-start gap-1.5 leading-relaxed">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
            <span>
              <strong>{copy.showdown.teacherHintLabel}</strong>
              {topTrap
                ? copy.showdown.topTrapHint(topTrap.label, topTrap.count)
                : copy.showdown.defaultTeacherHint}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Room ----------------------------- */

function RoomScreen({
  onClose,
  projectorMode,
  onToggleProjector,
  copy,
}: {
  onClose: () => void;
  projectorMode: boolean;
  onToggleProjector: () => void;
  copy: RoomCopy;
}) {
  const snapshot = useSyncExternalStore(subscribeRoom, getRoomSnapshot, getServerRoomSnapshot);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [mountedAt] = useState(() => Date.now());
  const origin = useSyncExternalStore(emptySubscribe, readWindowOrigin, () => '');
  const prevMembersRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);
  const prevScoreIdsRef = useRef<Set<string>>(new Set());
  const refsSeededRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!snapshot) return;
    if (!refsSeededRef.current) {
      prevMembersRef.current = snapshot.members.length;
      prevPhaseRef.current = snapshot.phase;
      prevScoreIdsRef.current = new Set(snapshot.scores.map((entry) => entry.id));
      refsSeededRef.current = true;
      return;
    }
    if (snapshot.members.length > prevMembersRef.current) playTileTap();
    prevMembersRef.current = snapshot.members.length;
    if (prevPhaseRef.current !== snapshot.phase) {
      if (snapshot.phase === 'countdown') playSuccessChime();
      if (snapshot.phase === 'ended') playVictoryCelebration();
      prevPhaseRef.current = snapshot.phase;
    }
  }, [snapshot]);

  useEffect(() => {
    if (!snapshot || !refsSeededRef.current) return;
    const ids = new Set(snapshot.scores.map((entry) => entry.id));
    for (const entry of snapshot.scores) {
      if (!prevScoreIdsRef.current.has(entry.id)) {
        const rank = snapshot.scores.findIndex((item) => item.id === entry.id) + 1;
        playScorePing(rank);
      }
    }
    prevScoreIdsRef.current = ids;
  }, [snapshot]);

  if (!snapshot) return null;

  const isHost = snapshot.isHost;
  const activeFaculty = snapshot.faculty;
  const activeMode = snapshot.mode;
  const activeDuration = snapshot.durationSec || 60;
  const puzzleOptions = getPuzzleOptions(activeFaculty, activeMode, copy);
  const modeOptions: Array<{ id: RoomGameMode; label: string }> = [
    { id: 'ladder', label: copy.modes.ladder },
    { id: 'grid', label: copy.modes.grid },
    { id: 'tricontext', label: copy.modes.tricontext },
  ];
  const activePuzzleId =
    puzzleOptions.some((opt) => opt.id === snapshot.puzzleId)
      ? snapshot.puzzleId
      : (puzzleOptions[0]?.id ?? snapshot.puzzleId);
  const activePuzzleLabel =
    puzzleOptions.find((opt) => opt.id === activePuzzleId)?.label ?? snapshot.topic;
  const activeFigurine = TOHE_FIGURINES[activeFaculty] ?? TOHE_FIGURINES.en;

  const joinUrl = origin ? `${origin}/?pin=${snapshot.pin}` : '';
  const countdownSeconds =
    snapshot.phase === 'countdown' && snapshot.countdownEndsAt > 0
      ? Math.max(0, Math.ceil((snapshot.countdownEndsAt - now) / 1000))
      : null;
  const liveRemainingSec =
    snapshot.phase === 'live' && snapshot.startedAt > 0
      ? Math.max(0, activeDuration - Math.floor((now - snapshot.startedAt) / 1000))
      : activeDuration;

  const roomNotFound =
    !isHost &&
    snapshot.members.length === 0 &&
    now - mountedAt > JOIN_FOUND_TIMEOUT_MS;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      playTileTap();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard bị chặn — người chơi vẫn đọc được PIN hiển thị.
    }
  };

  const handleLeaveOrClose = () => {
    playButtonPress();
    leaveRoom();
    onClose();
  };

  const applyStageDemoPreset = () => {
    playToTeWhistle();
    const jpOptions = getPuzzleOptions('jp', 'ladder', copy);
    const target = jpOptions[0];
    hostConfigureRoom({
      faculty: 'jp',
      mode: 'ladder',
      puzzleId: target?.id ?? 'jp-ladder-thanks',
      durationSec: 60,
      topic: target?.label ?? copy.defaultTopic,
    });
  };

  const handleSelectFaculty = (nextFaculty: FacultyTrackId) => {
    playThemeSelect();
    const opts = getPuzzleOptions(nextFaculty, activeMode, copy);
    const first = opts[0];
    hostConfigureRoom({
      faculty: nextFaculty,
      puzzleId: first?.id ?? '',
      topic: first?.label ?? snapshot.topic,
    });
  };

  const handleSelectMode = (nextMode: RoomGameMode) => {
    playThemeSelect();
    const opts = getPuzzleOptions(activeFaculty, nextMode, copy);
    const first = opts[0];
    hostConfigureRoom({
      mode: nextMode,
      puzzleId: first?.id ?? '',
      topic: first?.label ?? snapshot.topic,
    });
  };

  const handleSelectPuzzle = (nextPuzzleId: string) => {
    playTileTap();
    const matched = puzzleOptions.find((opt) => opt.id === nextPuzzleId);
    hostConfigureRoom({
      puzzleId: nextPuzzleId,
      topic: matched?.label ?? snapshot.topic,
    });
  };

  const selfEntry = snapshot.scores.find((entry) => entry.id === snapshot.selfId);
  const topEntry = snapshot.scores[0];

  if (roomNotFound) {
    return (
      <div className="space-y-4 p-1 text-center sm:p-2">
        <WifiOff className="mx-auto size-10 text-[#9F1239]" aria-hidden="true" />
        <p className="text-sm font-bold text-[#0F172A]">
          {copy.notFound.title(snapshot.pin)}
        </p>
        <p className="text-xs leading-relaxed text-[#475569]">
          {copy.notFound.desc}
        </p>
        <Button variant="outline" onClick={handleLeaveOrClose} className="min-h-10 w-full text-xs">
          {copy.notFound.retryBtn}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-1 sm:p-2">
      {/* Header: PIN + role + Projector mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
        <div className="flex items-center gap-3">
          <Radio
            className={cn(
              'shrink-0 text-[#E11D48]',
              projectorMode ? 'size-6' : 'size-5',
              snapshot.connected && 'animate-live-beacon',
            )}
            aria-hidden="true"
          />
          <div>
            <p
              className={cn(
                'font-mono font-black tracking-widest text-[#1D4ED8]',
                projectorMode ? 'text-3xl sm:text-5xl' : 'text-xl sm:text-2xl',
              )}
            >
              {snapshot.pin.slice(0, 3)}-{snapshot.pin.slice(3)}
            </p>
            <p className="text-[11px] text-[#475569]">
              {isHost ? copy.header.hostRole : copy.header.studentRole}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!snapshot.connected && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 text-[11px] font-bold text-[#9F1239]">
              <WifiOff className="size-3.5" aria-hidden="true" />
              {copy.header.hostLost}
              <button type="button" onClick={handleLeaveOrClose} className="ml-1 underline">
                {copy.header.leaveBtn}
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              playButtonPress();
              onToggleProjector();
            }}
            aria-pressed={projectorMode}
            className={cn(
              'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
              projectorMode
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A] hover:border-[#1D4ED8]',
            )}
          >
            <Monitor className="size-3.5" aria-hidden="true" />
            <span>{copy.header.projectorBtn}</span>
            {projectorMode ? (
              <Minimize2 className="size-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Synced countdown */}
      {snapshot.phase === 'countdown' && countdownSeconds !== null && (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <ToHeArtifact trackId={activeFaculty} variant="stage" size={96} state="molding" />
          <span className="mt-2 text-xs font-bold uppercase tracking-widest text-[#1D4ED8]">
            {copy.countdown.subtitle(activeFigurine.code, getModeLabel(activeMode, copy))}
          </span>
          <div className="mt-3 flex size-24 items-center justify-center rounded-full border-4 border-[#1D4ED8] bg-[#EFF6FF] font-mono text-5xl font-black text-[#1D4ED8]">
            {countdownSeconds}
          </div>
          <p className="mt-3 max-w-md text-xs font-semibold text-[#0F172A]">
            {activePuzzleLabel} ({activeDuration}s)
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {copy.countdown.desc}
          </p>
        </div>
      )}

      {/* Lobby */}
      {snapshot.phase === 'lobby' && (
        <div className="space-y-4">
          <div
            className={cn(
              'grid grid-cols-1 gap-4',
              projectorMode ? 'lg:grid-cols-12' : 'sm:grid-cols-12',
            )}
          >
            {/* QR + PIN block */}
            <div
              className={cn(
                'paper-craft-surface flex flex-col items-center justify-center rounded-2xl p-4 text-center',
                projectorMode ? 'lg:col-span-5' : 'sm:col-span-5',
              )}
            >
              <QrMatrix value={joinUrl} size={projectorMode ? 240 : 164} ariaLabel={copy.qrAria} />
              <div className="mt-3 flex items-center gap-2">
                <ToHeArtifact trackId={activeFaculty} variant="thumb" size={projectorMode ? 52 : 36} />
                <div className="text-left">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                    PIN: {snapshot.pin}
                  </p>
                  <p className="text-[11px] font-semibold text-[#0F172A]">
                    {activeFigurine.figurineName}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={handleCopy}
                className="mt-3 min-h-9 gap-1.5 px-3 py-1.5 text-xs font-semibold"
              >
                {copied ? <Check className="size-3.5 text-[#059669]" /> : <ClipboardCopy className="size-3.5" />}
                <span>{copied ? copy.lobby.copiedInvite : copy.lobby.copyInvite}</span>
              </Button>
            </div>

            {/* Host Controls / Guest Preview */}
            <div
              className={cn(
                'flex flex-col justify-between gap-3',
                projectorMode ? 'lg:col-span-7' : 'sm:col-span-7',
              )}
            >
              {isHost ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                      {copy.lobby.setupTitle}
                    </span>
                    <Button
                      variant="tohe"
                      onClick={applyStageDemoPreset}
                      className="min-h-8 gap-1.5 rounded-full px-3 py-1 text-[11px]"
                    >
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      <span>{copy.lobby.demoPresetBtn}</span>
                    </Button>
                  </div>

                  {/* Select Faculty */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-[#475569]">{copy.lobby.stepFaculty}</p>
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                      {ULIS_FACULTY_TRACKS.map((track) => {
                        const selected = activeFaculty === track.id;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => handleSelectFaculty(track.id)}
                            aria-pressed={selected}
                            className={cn(
                              'flex cursor-pointer flex-col items-center gap-0.5 rounded-xl border p-1.5 text-[11px] font-bold transition-colors',
                              selected
                                ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                                : 'border-[#E2DFD5] bg-white text-[#475569] hover:bg-[#F7F5EE]',
                            )}
                          >
                            <ToHeArtifact trackId={track.id} variant="thumb" size={26} />
                            <span className="font-mono">{track.code}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Select Mode + Duration */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 text-[11px] font-bold text-[#475569]">{copy.lobby.stepMode}</p>
                      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFECE3] p-1">
                        {modeOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleSelectMode(opt.id)}
                            aria-pressed={activeMode === opt.id}
                            className={cn(
                              'min-h-8 cursor-pointer rounded-lg px-2 text-[11px] font-bold transition-colors',
                              activeMode === opt.id
                                ? 'bg-white text-[#1D4ED8] shadow-xs'
                                : 'text-[#475569] hover:text-[#0F172A]',
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-1 text-[11px] font-bold text-[#475569]">{copy.lobby.stepDuration}</p>
                      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFECE3] p-1">
                        {DURATION_OPTIONS.map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              playTileTap();
                              hostConfigureRoom({ durationSec: sec });
                            }}
                            aria-pressed={activeDuration === sec}
                            className={cn(
                              'min-h-8 cursor-pointer rounded-lg font-mono text-[11px] font-bold transition-colors',
                              activeDuration === sec
                                ? 'bg-white text-[#E11D48] shadow-xs'
                                : 'text-[#475569] hover:text-[#0F172A]',
                            )}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Select specific puzzle */}
                  <div>
                    <p className="mb-1 text-[11px] font-bold text-[#475569]">{copy.lobby.stepPuzzle}</p>
                    <Select
                      aria-label={copy.lobby.puzzleSelectAria}
                      value={activePuzzleId}
                      onChange={(e) => handleSelectPuzzle(e.target.value)}
                      className="min-h-10 text-xs font-semibold"
                    >
                      {puzzleOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="clay-stage-card space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <ToHeArtifact trackId={activeFaculty} variant="stage" size={64} />
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        {copy.lobby.hostPickedTitle}
                      </p>
                      <p className="text-sm font-bold text-[#0F172A]">{activePuzzleLabel}</p>
                      <p className="text-xs text-[#475569]">
                        {copy.lobby.hostPickedMeta(activeFigurine.code, getModeLabel(activeMode, copy), activeDuration)}
                      </p>
                    </div>
                  </div>
                  <p className="rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-medium text-[#1D4ED8]">
                    {copy.lobby.waitHost}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5] p-3 text-xs text-[#065F46]">
                <p className="flex items-center gap-1.5 font-bold">
                  <Users className="size-4" aria-hidden="true" />
                  <span>{copy.lobby.connected(snapshot.members.length)}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#047857]">
                  {copy.lobby.syncDesc}
                </p>
              </div>
            </div>
          </div>

          {/* Live Roster */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#475569]">
              {copy.lobby.rosterHeading(snapshot.members.length)}
            </p>
            <div
              className={cn(
                'grid gap-2',
                projectorMode ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6' : 'grid-cols-2 sm:grid-cols-4',
              )}
            >
              {snapshot.members.map((member) => {
                const memberTrack = inferTrackFromFaculty(member.faculty);
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-2 rounded-xl border border-[#E2DFD5] bg-white p-2 shadow-xs"
                  >
                    <ToHeArtifact trackId={memberTrack} variant="thumb" size={30} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-xs font-bold text-[#0F172A]">
                        <span className="truncate">{member.name}</span>
                        {member.isHost && <Crown className="size-3 shrink-0 text-[#D97706]" aria-label="Host" />}
                      </p>
                      <p className="truncate text-[10px] text-[#64748B]">{member.faculty || 'Festival'}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2">
            {isHost ? (
              <Button
                onClick={() => {
                  playSuccessChime();
                  hostStartRound({
                    topic: activePuzzleLabel,
                    faculty: activeFaculty,
                    mode: activeMode,
                    puzzleId: activePuzzleId,
                    durationSec: activeDuration,
                  });
                }}
                className="min-h-11 flex-1 gap-2"
              >
                <Play className="size-4 fill-current" aria-hidden="true" />
                <span>{copy.lobby.startBtn(activeDuration)}</span>
              </Button>
            ) : (
              <Button variant="outline" onClick={handleLeaveOrClose} className="min-h-11 flex-1 gap-2">
                <LogOut className="size-4" aria-hidden="true" />
                <span>{copy.lobby.leaveBtn}</span>
              </Button>
            )}
            <Button variant="outline" onClick={onClose} className="min-h-11 px-4 text-xs">
              {copy.lobby.minimizeBtn}
            </Button>
          </div>
        </div>
      )}

      {/* Live scoreboard + Class Misconception Heatmap */}
      {snapshot.phase === 'live' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs text-[#1D4ED8]">
            <div className="flex items-center gap-2.5">
              <ToHeArtifact trackId={activeFaculty} variant="thumb" size={32} />
              <div>
                <p className="font-bold text-[#0F172A]">{activePuzzleLabel}</p>
                <p className="text-[11px] text-[#1D4ED8]">
                  {copy.live.statusMeta(activeFigurine.code, getModeLabel(activeMode, copy))}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-sm font-black tabular-nums text-[#E11D48]">
              <Timer className="size-4" aria-hidden="true" />
              {liveRemainingSec}s
            </span>
          </div>

          <ShowdownPanels snapshot={snapshot} copy={copy} />

          <div className="flex flex-wrap gap-2">
            {isHost ? (
              <Button
                onClick={() => {
                  playButtonPress();
                  hostEndRound();
                }}
                className="min-h-11 flex-1 gap-2"
              >
                <Trophy className="size-4" aria-hidden="true" />
                <span>{copy.live.finishBtn}</span>
              </Button>
            ) : (
              <Button onClick={onClose} className="min-h-11 flex-1 gap-2">
                <Play className="size-4 fill-current" aria-hidden="true" />
                <span>{copy.live.backToPuzzleBtn}</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Podium + Final Heatmap */}
      {snapshot.phase === 'ended' && (
        <div className="space-y-4">
          <div className="paper-craft-surface flex flex-col items-center rounded-2xl p-4 text-center">
            <div className="flex items-center gap-3">
              <ToHeArtifact trackId={activeFaculty} variant="stage" size={84} state="celebrate" />
              <div className="text-left">
                <ToHeSealStamp label={copy.ended.stamp} tone="crimson" />
                <h4 className="mt-1.5 font-serif text-xl font-bold text-[#0F172A]">
                  {copy.ended.title}
                </h4>
                <p className="text-xs text-[#475569]">
                  {copy.ended.summary(snapshot.scores.length, activePuzzleLabel)}
                </p>
              </div>
            </div>

            <div className="mt-3 w-full rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
                {copy.ended.championLabel}
              </span>
              <p className="mt-0.5 flex items-center justify-center gap-2 font-serif text-lg font-bold text-[#0F172A]">
                <Crown className="size-5 text-[#D97706]" aria-hidden="true" />
                <span>{topEntry?.name ?? copy.ended.noSubmissions}</span>
                {topEntry && (
                  <span className="font-mono text-sm font-black tabular-nums text-[#D97706]">
                    {topEntry.score}{copy.showdown.scoreUnit}
                  </span>
                )}
              </p>
              {selfEntry && topEntry && selfEntry.id === topEntry.id && (
                <p className="mt-0.5 text-xs font-semibold text-[#047857]">
                  {copy.ended.youLead}
                </p>
              )}
            </div>
          </div>

          <ShowdownPanels snapshot={snapshot} copy={copy} />

          {isHost ? (
            <div className="flex gap-2">
              <Button variant="outline" onClick={hostResetRound} className="min-h-11 flex-1 gap-1.5 text-xs">
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>{copy.ended.newRoundBtn}</span>
              </Button>
              <Button onClick={handleLeaveOrClose} className="min-h-11 flex-1 text-xs">
                {copy.ended.closeRoomBtn}
              </Button>
            </div>
          ) : (
            <Button variant="outline" onClick={handleLeaveOrClose} className="min-h-11 w-full gap-1.5 text-xs">
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>{copy.ended.leaveBtn}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Modal ------------------------------- */

export function MultiplayerRoomModal({
  open,
  onClose,
  autoPin = '',
}: {
  open: boolean;
  onClose: () => void;
  /** PIN parsed from URL (?pin=...) — auto-fills and joins room immediately. */
  autoPin?: string;
}) {
  const uiLang = useGameLang();
  const copy = getRoomCopy(uiLang);
  const snapshot = useSyncExternalStore(subscribeRoom, getRoomSnapshot, getServerRoomSnapshot);
  const autoJoinRef = useRef(false);
  const [projectorMode, setProjectorMode] = useState(false);

  /* Invite link (?pin=...) opens in new tab -> auto-join once. */
  useEffect(() => {
    if (open && autoPin && !snapshot && !autoJoinRef.current) {
      autoJoinRef.current = true;
      joinRoom(autoPin, buildSelfFromProfile(copy));
    }
  }, [open, autoPin, snapshot, copy]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size={projectorMode && snapshot ? 'max-w-5xl' : 'max-w-3xl'}
      title={copy.modalTitle}
    >
      {snapshot ? (
        <RoomScreen
          onClose={onClose}
          projectorMode={projectorMode}
          onToggleProjector={() => setProjectorMode((prev) => !prev)}
          copy={copy}
        />
      ) : (
        <EntryScreen initialPin={autoPin} copy={copy} />
      )}
    </Modal>
  );
}
