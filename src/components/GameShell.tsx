'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { ArrowLeft, Radio } from 'lucide-react';
import { useGameStore } from '@/store/game-store';
import { StoreHydrator } from '@/store/StoreHydrator';
import { useProfileHydrate } from '@/store/profile-store';
import { LobbyScreen } from '@/components/lobby/LobbyScreen';
import { BattleScreen } from '@/components/battle/BattleScreen';
import { ResultScreen } from '@/components/result/ResultScreen';
import { MultiplayerRoomModal } from '@/components/report/MultiplayerRoomModal';
import { SoundControl } from '@/components/SoundControl';
import { LegacyRouteLangNotice } from '@/components/LegacyRouteLangNotice';
import { useToHeGameStore } from '@/game/store/game-ui-store';
import { getLegacyRouteCopy } from '@/lib/legacyRouteI18n';
import { SITE_CONFIG } from '@/lib/siteConfig';
import { ROUTES } from '@/lib/routes';
import { playButtonPress } from '@/lib/audioFeedback';
import {
  getRoomSnapshot,
  getServerRoomSnapshot,
  subscribeRoom,
} from '@/lib/roomChannel';
import { ToHeStickIcon } from '@/components/icons/ToHeAnimatedIcons';
import { cn } from '@/lib/utils';

const HEADER_NAV_ITEMS = [
  { href: ROUTES.HOME, key: 'navHome' },
  { href: ROUTES.STAGE, key: 'navStage' },
  { href: ROUTES.ACCOUNT, key: 'navAccount' },
  { href: ROUTES.PROFILES, key: 'navProfiles' },
] as const;

/** Đọc mã PIN từ URL (?pin=...) — do link mời QR tạo ra. */
function readPinFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const value = new URLSearchParams(window.location.search).get('pin') ?? '';
  const digits = value.replace(/\D/g, '');
  return digits.length === 6 ? digits : '';
}

const emptySubscribe = () => () => {};

export function GameShell({
  containerClassName,
  showBackToLobby = false,
}: {
  containerClassName?: string;
  showBackToLobby?: boolean;
}) {
  const screen = useGameStore((s) => s.screen);
  const goLobby = useGameStore((s) => s.goLobby);
  const lang = useToHeGameStore((s) => s.lang);
  const navCopy = getLegacyRouteCopy(lang);

  useProfileHydrate();

  const isHome = screen === 'lobby' || screen === 'map';
  const shouldShowBack = showBackToLobby || !isHome;
  const resolvedContainerClass =
    containerClassName ?? (isHome ? 'max-w-7xl 2xl:max-w-[1440px]' : 'max-w-4xl');

  const [roomManuallyOpened, setRoomManuallyOpened] = useState(false);
  const [dismissedPin, setDismissedPin] = useState<string | null>(null);
  const [dismissedStateKey, setDismissedStateKey] = useState<string | null>(null);
  const [reopenedLiveKey, setReopenedLiveKey] = useState<string | null>(null);

  /* PIN từ URL (?pin=...) — đọc trực tiếp từ location, không qua effect setState. */
  const autoPin = useSyncExternalStore(
    emptySubscribe,
    readPinFromUrl,
    () => '',
  );

  /* Snapshot phòng đang hoạt động (dùng để tự mở lại hoặc auto-jump khi vào live). */
  const roomSnapshot = useSyncExternalStore(
    subscribeRoom,
    getRoomSnapshot,
    getServerRoomSnapshot,
  );

  const liveKey = roomSnapshot
    ? `${roomSnapshot.pin}:${roomSnapshot.startedAt || roomSnapshot.countdownEndsAt}`
    : '';
  const stateKey = roomSnapshot
    ? `${roomSnapshot.pin}:${roomSnapshot.phase}:${roomSnapshot.phase === 'ended' ? roomSnapshot.scores.length : ''}`
    : '';
  const guestAutoJumped =
    Boolean(roomSnapshot) &&
    !roomSnapshot!.isHost &&
    roomSnapshot!.phase === 'live' &&
    reopenedLiveKey !== liveKey;

  const roomModalOpen =
    roomManuallyOpened ||
    (Boolean(roomSnapshot) && !guestAutoJumped && dismissedStateKey !== stateKey) ||
    (autoPin !== '' && autoPin !== dismissedPin && !roomSnapshot);

  const handleOpenRoom = () => {
    setRoomManuallyOpened(true);
    setDismissedStateKey(null);
    if (roomSnapshot && !roomSnapshot.isHost && roomSnapshot.phase === 'live') {
      setReopenedLiveKey(liveKey);
    }
  };

  const handleRoomClose = () => {
    setRoomManuallyOpened(false);
    if (stateKey) setDismissedStateKey(stateKey);
    if (reopenedLiveKey === liveKey) setReopenedLiveKey(null);
    if (autoPin !== '') setDismissedPin(autoPin);
  };

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#F7F5EE] pb-[max(1rem,env(safe-area-inset-bottom))] text-[#0F172A]">
      <StoreHydrator />
      <header className="sticky top-0 z-30 border-b border-[#E2DFD5] bg-white/95 backdrop-blur-sm">
        <div
          className={cn(
            'mx-auto flex w-full items-center justify-between gap-2 px-4 py-2 sm:px-6',
            resolvedContainerClass,
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={goLobby}
              className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-1 text-left transition-opacity duration-150 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <ToHeStickIcon size={26} className="shrink-0" />
              <span className="whitespace-nowrap font-serif text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                {SITE_CONFIG.name}
              </span>
            </button>

            <span className="hidden rounded-md bg-[#F7F5EE] px-2 py-0.5 text-[11px] font-bold tracking-tight text-[#1D4ED8] sm:inline-flex">
              Festival × UET
            </span>
          </div>

          <nav aria-label={navCopy.navAria} className="flex shrink-0 items-center gap-1.5">
            {shouldShowBack ? (
              <button
                type="button"
                onClick={goLobby}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#E2DFD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{navCopy.navBackToLobby}</span>
              </button>
            ) : (
              HEADER_NAV_ITEMS.map(({ href, key }) => (
                <Link
                  key={href}
                  href={href}
                  className="hidden min-h-10 items-center rounded-full px-2.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F7F5EE] hover:text-[#1D4ED8] sm:inline-flex sm:px-3"
                >
                  {navCopy[key]}
                </Link>
              ))
            )}

            <button
              type="button"
              onClick={() => {
                playButtonPress();
                handleOpenRoom();
              }}
              title="Mở phòng lớp học trực tiếp bằng mã PIN & QR"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#E11D48]/35 bg-[#FFF1F2] px-3 py-1 text-xs font-bold text-[var(--accent-tohe)] transition-colors hover:border-[var(--accent-tohe)] hover:bg-[#FFE4E6] focus-visible:outline-2 focus-visible:outline-[var(--accent-tohe)]"
            >
              <Radio className="size-3.5 text-[var(--accent-tohe)] animate-live-beacon" aria-hidden="true" />
              {roomSnapshot ? (
                <>
                  <span className="hidden sm:inline font-mono">Phòng #{roomSnapshot.pin}</span>
                  <span className="sm:hidden font-mono">#{roomSnapshot.pin}</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">Phòng lớp QR</span>
                  <span className="sm:hidden">Phòng QR</span>
                </>
              )}
            </button>

            <SoundControl />
          </nav>
        </div>
      </header>

      <LegacyRouteLangNotice containerClassName={resolvedContainerClass} />

      <main>
        {isHome && <LobbyScreen onOpenRoom={handleOpenRoom} />}
        {screen === 'battle' && <BattleScreen />}
        {screen === 'result' && <ResultScreen />}
      </main>

      <MultiplayerRoomModal
        open={roomModalOpen}
        onClose={handleRoomClose}
        autoPin={autoPin}
      />
    </div>
  );
}
