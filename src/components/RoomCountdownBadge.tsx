'use client';

import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

export function computeCountdownSeconds(countdownEndsAt: number, now: number): number {
  if (countdownEndsAt <= 0) return 0;
  return Math.max(0, Math.ceil((countdownEndsAt - now) / 1000));
}

export function computeLiveRemainingSeconds(
  startedAt: number,
  durationSec: number,
  now: number,
): number {
  const safeDuration = durationSec > 0 ? durationSec : 60;
  if (startedAt <= 0) return safeDuration;
  return Math.max(0, safeDuration - Math.floor((now - startedAt) / 1000));
}

export type RoomCountdownBadgeProps =
  | {
      mode: 'countdown';
      countdownEndsAt: number;
      tickMs?: number;
      className?: string;
    }
  | {
      mode: 'live';
      startedAt: number;
      durationSec: number;
      prefix?: string;
      suffix?: string;
      iconClassName?: string;
      tickMs?: number;
      className?: string;
    };

export function RoomCountdownBadge(props: RoomCountdownBadgeProps) {
  const [now, setNow] = useState(() => Date.now());
  const isCountdown = props.mode === 'countdown';
  const active = isCountdown ? props.countdownEndsAt > 0 : props.startedAt > 0;
  const intervalMs = props.tickMs ?? (isCountdown ? 250 : 500);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [active, intervalMs]);

  if (props.mode === 'countdown') {
    const seconds = computeCountdownSeconds(props.countdownEndsAt, now);
    return <div className={props.className}>{seconds}</div>;
  }

  const seconds = computeLiveRemainingSeconds(props.startedAt, props.durationSec, now);
  return (
    <span className={props.className}>
      <Timer className={props.iconClassName ?? 'size-3.5'} aria-hidden="true" />
      {props.prefix ?? ''}
      {seconds}
      {props.suffix ?? 's'}
    </span>
  );
}
