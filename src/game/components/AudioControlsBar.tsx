'use client';

import { Music, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AudioControlsBarProps {
  muted: boolean;
  bgmOn: boolean;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  muteAria: string;
  unmuteAria: string;
  bgmOnAria: string;
  bgmOffAria: string;
  variant?: 'landing' | 'stall';
  testIdPrefix?: string;
}

/**
 * Shared accessible audio bar with always-visible Mute and BGM toggle buttons
 * across all viewport widths (320px - 1440px).
 */
export function AudioControlsBar({
  muted,
  bgmOn,
  onToggleMute,
  onToggleBgm,
  muteAria,
  unmuteAria,
  bgmOnAria,
  bgmOffAria,
  variant = 'stall',
  testIdPrefix = variant,
}: AudioControlsBarProps) {
  const bgmActive = bgmOn && !muted;
  const isLanding = variant === 'landing';

  const baseClass = isLanding
    ? 'bamboo-chip inline-flex size-9 items-center justify-center sm:size-11'
    : 'teak-btn inline-flex size-9 items-center justify-center rounded-xl sm:size-10';

  return (
    <div
      className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5"
      data-testid={`${testIdPrefix}-audio-controls`}
    >
      <button
        type="button"
        data-testid={`${testIdPrefix}-bgm-btn`}
        onClick={onToggleBgm}
        aria-label={bgmActive ? bgmOnAria : bgmOffAria}
        aria-pressed={bgmActive}
        className={cn(baseClass, !bgmActive && 'opacity-65')}
      >
        <Music
          className={cn(
            'size-4',
            isLanding
              ? bgmActive
                ? 'text-[#916033]'
                : 'text-[#5B4A3A]'
              : undefined,
          )}
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        data-testid={`${testIdPrefix}-mute-btn`}
        onClick={onToggleMute}
        aria-label={muted ? unmuteAria : muteAria}
        aria-pressed={muted}
        className={baseClass}
      >
        {muted ? (
          <VolumeX
            className={cn('size-4.5', isLanding ? 'text-[#8F2217]' : 'text-[#C93B2B]')}
            aria-hidden="true"
          />
        ) : (
          <Volume2
            className={cn('size-4.5', isLanding ? 'text-[#916033]' : undefined)}
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
}
