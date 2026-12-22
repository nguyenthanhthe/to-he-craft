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
import { RoomCountdownBadge } from '@/components/RoomCountdownBadge';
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
import { cn } from '@/lib/utils';

const FACULTY_LABEL: Record<string, string> = {
  EN: 'Khoa Anh',
  KR: 'Khoa Hàn',
  JP: 'Khoa Nhật',
  FR: 'Khoa Pháp',
  CN: 'Khoa Trung',
  RU: 'Khoa Nga',
  UET: 'UET Liên ngành',
  CNN: 'THPT CNN Ngoại ngữ',
};

const MODE_OPTIONS: Array<{ id: RoomGameMode; label: string }> = [
  { id: 'ladder', label: 'Thang từ' },
  { id: 'grid', label: '4×4' },
  { id: 'tricontext', label: 'Đa nghĩa' },
];

const DURATION_OPTIONS = [45, 60, 90] as const;
const JOIN_FOUND_TIMEOUT_MS = 4500;

const emptySubscribe = () => () => {};

function readWindowOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

function inferTrackFromFaculty(label: string): FacultyTrackId {
  const raw = label.trim().toLowerCase();
  if (raw.includes('kr') || raw.includes('hàn') || raw.includes('han')) return 'kr';
  if (raw.includes('jp') || raw.includes('nhật') || raw.includes('nhat')) return 'jp';
  if (raw.includes('fr') || raw.includes('pháp') || raw.includes('phap')) return 'fr';
  if (raw.includes('cn') || raw.includes('trung')) return 'cn';
  if (raw.includes('ru') || raw.includes('nga')) return 'ru';
  return 'en';
}

function getPuzzleOptions(
  faculty: FacultyTrackId,
  mode: RoomGameMode,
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
    label: `${p.indexCode}. Đa nghĩa · ${p.sentences[0]?.domain ?? '3 ngữ cảnh'}`,
  }));
}

function getModeLabel(mode: RoomGameMode): string {
  if (mode === 'grid') return 'Nối chủ đề 4×4';
  if (mode === 'tricontext') return 'Đa nghĩa 3 ngữ cảnh';
  return 'Thang từ A2→C2';
}

/* ------------------------------- QR thật ------------------------------- */

function QrMatrix({ value, size = 160 }: { value: string; size?: number }) {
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
      aria-label="Mã QR tham gia phòng học"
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

function buildSelfFromProfile(): RoomSelf {
  const profile = useProfileStore.getState().profile;
  if (profile) {
    return {
      id: newClientId(),
      name: shownName(profile),
      faculty: FACULTY_LABEL[profile.faculty] ?? profile.faculty,
    };
  }
  return { id: newClientId(), name: 'Khách', faculty: 'Khoa Anh' };
}

/* ----------------------------- Entry ----------------------------- */

function EntryScreen({ initialPin }: { initialPin: string }) {
  useProfileHydrate();
  const [pin, setPin] = useState(initialPin);
  const [error, setError] = useState<string | null>(null);
  const pinErrorId = useId();

  const handleCreate = () => {
    playButtonPress();
    createRoom(buildSelfFromProfile());
  };

  const handleJoin = () => {
    const normalized = pin.replace(/\D/g, '');
    if (normalized.length !== 6) {
      setError('Mã PIN gồm 6 chữ số.');
      return;
    }
    playButtonPress();
    joinRoom(normalized, buildSelfFromProfile());
  };

  return (
    <div className="space-y-4 p-1 sm:p-2">
      <div className="paper-craft-surface rounded-xl p-3.5 text-xs leading-relaxed text-[#475569]">
        <strong className="text-[#0F172A]">Phòng lớp Live Showdown (PIN &amp; QR):</strong> Giảng viên
        bật máy chiếu tạo phòng, cả lớp quét QR trên điện thoại qua relay Cloudflare D1 (tự động
        chuyển BroadcastChannel khi demo offline).
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleCreate}
          className="tactile-tile flex flex-col items-start gap-1.5 rounded-xl p-4 text-left hover:border-[#E11D48]"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#E11D48]">
            <Radio className="size-3.5" aria-hidden="true" /> Host · Máy chiếu
          </span>
          <span className="text-sm font-bold text-[#0F172A]">Tạo phòng lớp học mới</span>
          <span className="text-xs text-[#475569]">
            Chọn khoa, bài đố, chiếu QR 240px và theo dõi Bản đồ bẫy sắc thái trực tiếp.
          </span>
        </button>

        <div className="tactile-tile flex flex-col gap-2 rounded-xl p-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Users className="size-3.5" aria-hidden="true" /> Học viên · Tham gia
          </span>
          <Field label="Mã PIN phòng học" srOnlyLabel>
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
              placeholder="Nhập mã PIN (6 số)"
              invalid={Boolean(error)}
              errorId={pinErrorId}
              className="text-center font-mono text-lg font-bold tracking-widest"
            />
          </Field>
          <Button onClick={handleJoin} className="min-h-10 w-full text-xs">
            Vào phòng ngay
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

function ShowdownPanels({ snapshot }: { snapshot: RoomSnapshot }) {
  const maxMistakeCount = snapshot.mistakes[0]?.count ?? 1;
  const topTrap = snapshot.mistakes[0];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Left: Live Leaderboard */}
      <div className="clay-stage-card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2DFD5] pb-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
            <Trophy className="size-4" aria-hidden="true" />
            <span>Bảng Xếp Hạng Trực Tiếp</span>
          </p>
          <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums">
            {snapshot.scores.length}/{snapshot.members.length} đã nộp
          </span>
        </div>

        <div className="space-y-2">
          {snapshot.scores.length === 0 ? (
            <p className="rounded-xl bg-[#F7F5EE] px-4 py-6 text-center text-xs text-[#475569]">
              Chưa có người nộp điểm — các thành viên đang nặn sắc thái trên thiết bị của mình.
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
                            Bạn
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[10px] text-[#64748B]">
                        {entry.faculty}
                        {entry.solved > 0 && ` · ${entry.solved} câu xong`}
                        {typeof entry.elapsedMs === 'number' && entry.elapsedMs > 0
                          ? ` · ${(entry.elapsedMs / 1000).toFixed(1)}s`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-black tabular-nums text-[#059669]">
                    {entry.score}đ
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
              <span>Bản Đồ Bẫy Sắc Thái Của Lớp</span>
            </p>
            <span className="font-mono text-[11px] font-semibold text-[#64748B]">
              Misconception Heatmap
            </span>
          </div>

          {snapshot.mistakes.length === 0 ? (
            <div className="rounded-xl bg-[#F7F5EE] px-4 py-6 text-center text-xs text-[#475569]">
              <Sparkles className="mx-auto mb-1.5 size-5 text-[#059669]" aria-hidden="true" />
              Chưa ghi nhận bẫy nhầm lẫn nào — cả lớp đang giữ vững độ chuẩn xác hoặc chưa kiểm tra đáp án.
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
                        {stat.count} lượt vấp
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
              <strong>Gợi ý giảng viên: </strong>
              {topTrap
                ? `Điểm nghẽn lớn nhất là "${topTrap.label}" (${topTrap.count} lượt lệch) — hãy dừng 30 giây phân tích cặp sắc thái này cho cả lớp.`
                : 'Khi học viên nộp lượt kiểm tra, các cặp từ dễ nhầm nhất sẽ tự động nổi lên tại đây để thầy cô chốt bài ngay tại chỗ.'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Room ----------------------------- */

export function RoomScreen({
  onClose,
  projectorMode,
  onToggleProjector,
}: {
  onClose: () => void;
  projectorMode: boolean;
  onToggleProjector: () => void;
}) {
  const snapshot = useSyncExternalStore(subscribeRoom, getRoomSnapshot, getServerRoomSnapshot);
  const [copied, setCopied] = useState(false);
  const [timedOutPin, setTimedOutPin] = useState<string | null>(null);
  const origin = useSyncExternalStore(emptySubscribe, readWindowOrigin, () => '');
  const prevMembersRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);
  const prevScoreIdsRef = useRef<Set<string>>(new Set());
  const refsSeededRef = useRef(false);

  const pin = snapshot?.pin ?? null;
  const waitingForRoom = Boolean(snapshot && !snapshot.isHost && snapshot.members.length === 0);
  const activeFaculty = snapshot?.faculty ?? 'en';
  const activeMode = snapshot?.mode ?? 'ladder';
  const puzzleOptions = useMemo(
    () => getPuzzleOptions(activeFaculty, activeMode),
    [activeFaculty, activeMode],
  );

  useEffect(() => {
    if (!waitingForRoom || !pin) return;
    const timer = window.setTimeout(() => setTimedOutPin(pin), JOIN_FOUND_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [waitingForRoom, pin]);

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
  const activeDuration = snapshot.durationSec || 60;
  const activePuzzleId =
    puzzleOptions.some((opt) => opt.id === snapshot.puzzleId)
      ? snapshot.puzzleId
      : (puzzleOptions[0]?.id ?? snapshot.puzzleId);
  const activePuzzleLabel =
    puzzleOptions.find((opt) => opt.id === activePuzzleId)?.label ?? snapshot.topic;
  const activeFigurine = TOHE_FIGURINES[activeFaculty] ?? TOHE_FIGURINES.en;

  const joinUrl = origin ? `${origin}/?pin=${snapshot.pin}` : '';
  const roomNotFound = waitingForRoom && timedOutPin === snapshot.pin;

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
    const jpOptions = getPuzzleOptions('jp', 'ladder');
    const target = jpOptions[0];
    hostConfigureRoom({
      faculty: 'jp',
      mode: 'ladder',
      puzzleId: target?.id ?? 'jp-ladder-thanks',
      durationSec: 60,
      topic: target?.label ?? 'Thang kính ngữ khi cảm ơn (Keigo Cảm tạ)',
    });
  };

  const handleSelectFaculty = (nextFaculty: FacultyTrackId) => {
    playThemeSelect();
    const opts = getPuzzleOptions(nextFaculty, activeMode);
    const first = opts[0];
    hostConfigureRoom({
      faculty: nextFaculty,
      puzzleId: first?.id ?? '',
      topic: first?.label ?? snapshot.topic,
    });
  };

  const handleSelectMode = (nextMode: RoomGameMode) => {
    playThemeSelect();
    const opts = getPuzzleOptions(activeFaculty, nextMode);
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
          Không tìm thấy phòng PIN {snapshot.pin}.
        </p>
        <p className="text-xs leading-relaxed text-[#475569]">
          Hãy kiểm tra lại mã PIN 6 số trên máy chiếu hoặc yêu cầu giảng viên giữ tab Host đang mở.
        </p>
        <Button variant="outline" onClick={handleLeaveOrClose} className="min-h-10 w-full text-xs">
          Thử lại từ đầu
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-1 sm:p-2">
      {/* Header: PIN + vai trò + nút Chế độ Máy chiếu */}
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
              {isHost
                ? 'Host · Điều phối vòng thi Live Showdown'
                : 'Học viên · Đồng bộ tự động khi bắt đầu'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!snapshot.connected && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 text-[11px] font-bold text-[#9F1239]">
              <WifiOff className="size-3.5" aria-hidden="true" />
              Mất kết nối Host
              <button type="button" onClick={handleLeaveOrClose} className="ml-1 underline">
                Rời phòng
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
            <span>Chế độ Máy chiếu</span>
            {projectorMode ? (
              <Minimize2 className="size-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Countdown đồng bộ */}
      {snapshot.phase === 'countdown' && snapshot.countdownEndsAt > 0 && (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <ToHeArtifact trackId={activeFaculty} variant="stage" size={96} state="molding" />
          <span className="mt-2 text-xs font-bold uppercase tracking-widest text-[#1D4ED8]">
            Chuẩn bị vào vòng thi · {activeFigurine.code} · {getModeLabel(activeMode)}
          </span>
          <RoomCountdownBadge
            mode="countdown"
            countdownEndsAt={snapshot.countdownEndsAt}
            className="mt-3 flex size-24 items-center justify-center rounded-full border-4 border-[#1D4ED8] bg-[#EFF6FF] font-mono text-5xl font-black text-[#1D4ED8]"
          />
          <p className="mt-3 max-w-md text-xs font-semibold text-[#0F172A]">
            {activePuzzleLabel} ({activeDuration}s)
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Thiết bị học viên sẽ tự nhảy thẳng vào bài đố khi đồng hồ về 0.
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
              <QrMatrix value={joinUrl} size={projectorMode ? 240 : 164} />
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
                <span>{copied ? 'Đã sao chép link mời' : 'Sao chép link mời'}</span>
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
                      Thiết lập vòng đấu
                    </span>
                    <Button
                      variant="tohe"
                      onClick={applyStageDemoPreset}
                      className="min-h-8 gap-1.5 rounded-full px-3 py-1 text-[11px]"
                    >
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      <span>Preset Demo Sân Khấu 60s (Khoa Nhật)</span>
                    </Button>
                  </div>

                  {/* Chọn Khoa */}
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold text-[#475569]">1. Chọn Khoa Festival:</p>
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

                  {/* Chọn Chế độ + Thời lượng */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 text-[11px] font-bold text-[#475569]">2. Chế độ:</p>
                      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFECE3] p-1">
                        {MODE_OPTIONS.map((opt) => (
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
                      <p className="mb-1 text-[11px] font-bold text-[#475569]">3. Thời lượng:</p>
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

                  {/* Chọn Bài đố cụ thể */}
                  <div>
                    <p className="mb-1 text-[11px] font-bold text-[#475569]">4. Bài đố cụ thể:</p>
                    <Select
                      aria-label="Chọn bài đố cho cả lớp"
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
                        Thử thách Host đã chọn
                      </p>
                      <p className="text-sm font-bold text-[#0F172A]">{activePuzzleLabel}</p>
                      <p className="text-xs text-[#475569]">
                        {activeFigurine.code} · {getModeLabel(activeMode)} · {activeDuration} giây
                      </p>
                    </div>
                  </div>
                  <p className="rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs font-medium text-[#1D4ED8]">
                    Chờ Host bấm bắt đầu — màn hình sẽ tự động nhảy thẳng vào bài đố này.
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-[#059669]/30 bg-[#ECFDF5] p-3 text-xs text-[#065F46]">
                <p className="flex items-center gap-1.5 font-bold">
                  <Users className="size-4" aria-hidden="true" />
                  <span>Đã kết nối: {snapshot.members.length}/50 người thật</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#047857]">
                  Mỗi người chọn sai/đúng sẽ đồng bộ ngay lên Bảng xếp hạng &amp; Bản đồ bẫy sắc thái.
                </p>
              </div>
            </div>
          </div>

          {/* Roster thật */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#475569]">
              Học viên trong phòng ({snapshot.members.length}/50)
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
                <span>Bắt đầu vòng thi ({activeDuration}s)</span>
              </Button>
            ) : (
              <Button variant="outline" onClick={handleLeaveOrClose} className="min-h-11 flex-1 gap-2">
                <LogOut className="size-4" aria-hidden="true" />
                <span>Rời phòng</span>
              </Button>
            )}
            <Button variant="outline" onClick={onClose} className="min-h-11 px-4 text-xs">
              Thu nhỏ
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
                  {activeFigurine.code} · {getModeLabel(activeMode)} · Đang thi trực tiếp
                </p>
              </div>
            </div>
            <RoomCountdownBadge
              mode="live"
              startedAt={snapshot.startedAt}
              durationSec={activeDuration}
              suffix="s"
              iconClassName="size-4"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-sm font-black tabular-nums text-[#E11D48]"
            />
          </div>

          <ShowdownPanels snapshot={snapshot} />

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
                <span>Chốt sổ &amp; công bố kết quả</span>
              </Button>
            ) : (
              <Button onClick={onClose} className="min-h-11 flex-1 gap-2">
                <Play className="size-4 fill-current" aria-hidden="true" />
                <span>Quay lại bài thi</span>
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
                <ToHeSealStamp label="Hoàn tất" tone="crimson" />
                <h4 className="mt-1.5 font-serif text-xl font-bold text-[#0F172A]">
                  Tổng kết Live Showdown!
                </h4>
                <p className="text-xs text-[#475569]">
                  {snapshot.scores.length} người đã nộp kết quả · {activePuzzleLabel}
                </p>
              </div>
            </div>

            <div className="mt-3 w-full rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
                Quán quân vòng thi
              </span>
              <p className="mt-0.5 flex items-center justify-center gap-2 font-serif text-lg font-bold text-[#0F172A]">
                <Crown className="size-5 text-[#D97706]" aria-hidden="true" />
                <span>{topEntry?.name ?? 'Chưa có bài nộp'}</span>
                {topEntry && (
                  <span className="font-mono text-sm font-black tabular-nums text-[#D97706]">
                    {topEntry.score}đ
                  </span>
                )}
              </p>
              {selfEntry && topEntry && selfEntry.id === topEntry.id && (
                <p className="mt-0.5 text-xs font-semibold text-[#047857]">
                  Chính bạn dẫn đầu lớp ở vòng này!
                </p>
              )}
            </div>
          </div>

          <ShowdownPanels snapshot={snapshot} />

          {isHost ? (
            <div className="flex gap-2">
              <Button variant="outline" onClick={hostResetRound} className="min-h-11 flex-1 gap-1.5 text-xs">
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Mở vòng mới</span>
              </Button>
              <Button onClick={handleLeaveOrClose} className="min-h-11 flex-1 text-xs">
                Đóng phòng
              </Button>
            </div>
          ) : (
            <Button variant="outline" onClick={handleLeaveOrClose} className="min-h-11 w-full gap-1.5 text-xs">
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Rời phòng</span>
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
  /** PIN đọc từ URL (?pin=...) — tự điền và vào phòng luôn. */
  autoPin?: string;
}) {
  const snapshot = useSyncExternalStore(subscribeRoom, getRoomSnapshot, getServerRoomSnapshot);
  const autoJoinRef = useRef(false);
  const [projectorMode, setProjectorMode] = useState(false);

  /* Link mời (?pin=...) mở tab mới → tự vào phòng một lần duy nhất. */
  useEffect(() => {
    if (open && autoPin && !snapshot && !autoJoinRef.current) {
      autoJoinRef.current = true;
      joinRoom(autoPin, buildSelfFromProfile());
    }
  }, [open, autoPin, snapshot]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size={projectorMode && snapshot ? 'max-w-5xl' : 'max-w-3xl'}
      title="Phòng học Tò He · Live Showdown (PIN & QR)"
    >
      {snapshot ? (
        <RoomScreen
          onClose={onClose}
          projectorMode={projectorMode}
          onToggleProjector={() => setProjectorMode((prev) => !prev)}
        />
      ) : (
        <EntryScreen initialPin={autoPin} />
      )}
    </Modal>
  );
}
