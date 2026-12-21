'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Hourglass, Timer, Zap } from 'lucide-react';
import type { GameLangId } from '@/game/data/lexicon';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { computeRushTickState } from '@/game/engine/interactionHelpers';
import { cn } from '@/lib/utils';

export interface RushStatusBarProps {
  lang: GameLangId;
  rushDeadline: number;
  guestStartAt: number;
  patienceDurationSec: number;
  rushFinished: boolean;
  rushScore: number;
  rushCombo: number;
  rushFever: boolean;
  onLowPatienceChange: (low: boolean) => void;
  onPatienceExpire: () => void;
  onTimeUp: () => void;
}

/**
 * Isolated 250ms Festival Rush countdown & guest patience bar.
 * Keeps timer ticks local so `GameStallScreen`, `GameBenchCanvas`, and modals
 * do not re-render 4 times per second.
 */
export const RushStatusBar = memo(function RushStatusBar({
  lang,
  rushDeadline,
  guestStartAt,
  patienceDurationSec,
  rushFinished,
  rushScore,
  rushCombo,
  rushFever,
  onLowPatienceChange,
  onPatienceExpire,
  onTimeUp,
}: RushStatusBarProps) {
  const ui6 = useMemo(() => getUiStringsV6(lang), [lang]);
  const [rushNow, setRushNow] = useState<number>(() => Date.now());

  const onLowPatienceRef = useRef(onLowPatienceChange);
  const onPatienceExpireRef = useRef(onPatienceExpire);
  const onTimeUpRef = useRef(onTimeUp);
  const lastLowPatienceRef = useRef(false);
  const expiredGuestStartRef = useRef<number>(-1);
  const expiredDeadlineRef = useRef<number>(-1);

  useEffect(() => {
    onLowPatienceRef.current = onLowPatienceChange;
    onPatienceExpireRef.current = onPatienceExpire;
    onTimeUpRef.current = onTimeUp;
  }, [onLowPatienceChange, onPatienceExpire, onTimeUp]);

  // Reset per-guest transition tracking when a new guest arrives
  useEffect(() => {
    if (lastLowPatienceRef.current) {
      lastLowPatienceRef.current = false;
      onLowPatienceRef.current(false);
    }
  }, [guestStartAt]);

  // 250ms Rush clock & per-guest patience ticker (real Date.now() deadline so timer never drifts)
  useEffect(() => {
    if (rushFinished || rushDeadline === 0) return;

    const id = window.setInterval(() => {
      const now = Date.now();
      setRushNow(now);

      const snap = computeRushTickState(now, rushDeadline, guestStartAt, patienceDurationSec);

      if (snap.timeUp) {
        window.clearInterval(id);
        if (expiredDeadlineRef.current !== rushDeadline) {
          expiredDeadlineRef.current = rushDeadline;
          onTimeUpRef.current();
        }
        return;
      }

      if (snap.lowPatience !== lastLowPatienceRef.current) {
        lastLowPatienceRef.current = snap.lowPatience;
        onLowPatienceRef.current(snap.lowPatience);
      }

      if (snap.patienceExpired && expiredGuestStartRef.current !== guestStartAt) {
        expiredGuestStartRef.current = guestStartAt;
        onPatienceExpireRef.current();
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [guestStartAt, patienceDurationSec, rushDeadline, rushFinished]);

  const { rushSecs, patiencePct } = computeRushTickState(
    rushNow,
    rushDeadline,
    guestStartAt,
    patienceDurationSec,
  );
  const patienceRounded = Math.round(patiencePct * 100);

  return (
    <div className="flex flex-col gap-1">
      <div className="paper-inset flex items-center justify-between gap-2 rounded-xl px-2.5 py-1 font-mono text-[11px] font-extrabold">
        <span
          className={cn(
            'inline-flex items-center gap-1',
            rushSecs <= 10 ? 'animate-pulse text-[#C93B2B]' : 'text-[#1C140D]',
          )}
        >
          <Timer className="size-3.5" aria-hidden="true" />
          <span>
            {Math.floor(rushSecs / 60)}:{String(rushSecs % 60).padStart(2, '0')}
          </span>
        </span>
        <span>
          {ui6.rushScoreLabel} <span className="tabular-nums">{rushScore}</span>
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]',
            rushFever ? 'bg-[#C93B2B] text-white' : 'bg-[#F3E7D0] text-[var(--bamboo-deep)]',
          )}
        >
          {rushFever ? <Zap className="size-3" aria-hidden="true" /> : <Flame className="size-3" aria-hidden="true" />}
          <span>
            {ui6.rushComboLabel} ×{Math.max(1, Math.min(4, rushCombo))}
            {rushFever ? ` ${ui6.rushFeverLabel}` : ''}
          </span>
        </span>
      </div>
      <div className="flex items-center gap-2 text-[10px] font-bold text-[#5C4A38]">
        <Hourglass className="size-3 shrink-0" aria-hidden="true" />
        <span className="shrink-0">{ui6.rushPatienceLabel}</span>
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-[#EADFC8]"
          role="progressbar"
          aria-label={ui6.rushPatienceLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={patienceRounded}
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300',
              patiencePct > 0.5 ? 'bg-[#2E7D4F]' : patiencePct > 0.25 ? 'bg-[#D7A764]' : 'bg-[#C93B2B]',
            )}
            style={{ width: `${patienceRounded}%` }}
          />
        </div>
      </div>
    </div>
  );
});
