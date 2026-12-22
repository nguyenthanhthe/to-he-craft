'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getSoundVolume,
  isAudioMuted,
  setSoundVolume,
  toggleAudioMute,
} from '@/lib/audioFeedback';
import { cn } from '@/lib/utils';

/* Điều khiển âm thanh tactile: thanh equalizer phản hồi thời gian thực
   (nhấp nháy theo từng earcon đang phát) + nút tắt tiếng + popover âm lượng. */

const ACTIVITY_WINDOW_MS = 650;

export function SoundControl({
  compactOnMobile = false,
  locale = 'vi',
}: {
  compactOnMobile?: boolean;
  locale?: 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru' | 'vi';
} = {}) {
  // Khởi tạo giá trị mặc định để SSR/hydration khớp; đồng bộ giá trị đã lưu sau mount.
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [playing, setPlaying] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const playingTimerRef = useRef<number | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (syncedRef.current) return;
    syncedRef.current = true;
    setMuted(isAudioMuted());
    setVolume(getSoundVolume());
  }, []);

  useEffect(() => {
    const onActivity = () => {
      setPlaying(true);
      if (playingTimerRef.current !== null) {
        window.clearTimeout(playingTimerRef.current);
      }
      playingTimerRef.current = window.setTimeout(() => {
        setPlaying(false);
        playingTimerRef.current = null;
      }, ACTIVITY_WINDOW_MS);
    };
    const onSoundChange = (e: Event) => {
      const custom = e as CustomEvent<{ isMuted: boolean }>;
      if (custom.detail) setMuted(custom.detail.isMuted);
    };
    const onVolumeChange = (e: Event) => {
      const custom = e as CustomEvent<{ volume: number }>;
      if (custom.detail) setVolume(custom.detail.volume);
    };
    window.addEventListener('tohe_sound_activity', onActivity);
    window.addEventListener('tohe_sound_change', onSoundChange);
    window.addEventListener('tohe_sound_volume_change', onVolumeChange);
    return () => {
      window.removeEventListener('tohe_sound_activity', onActivity);
      window.removeEventListener('tohe_sound_change', onSoundChange);
      window.removeEventListener('tohe_sound_volume_change', onVolumeChange);
      if (playingTimerRef.current !== null) {
        window.clearTimeout(playingTimerRef.current);
      }
    };
  }, []);

  /* Đóng popover khi bấm ra ngoài hoặc nhấn Escape. */
  useEffect(() => {
    if (!popoverOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [popoverOpen]);

  /* Trả focus về nút equalizer sau khi popover đóng. */
  useEffect(() => {
    if (wasOpenRef.current && !popoverOpen) {
      triggerRef.current?.focus();
    }
    wasOpenRef.current = popoverOpen;
  }, [popoverOpen]);

  /* Mở popover thì đưa focus vào thanh trượt. */
  useEffect(() => {
    if (popoverOpen) sliderRef.current?.focus();
  }, [popoverOpen]);

  const handleTogglePopover = () => {
    setPopoverOpen((prev) => !prev);
  };

  const handleToggleMute = () => {
    setMuted(toggleAudioMute());
  };

  const volumePercent = Math.round(volume * 100);
  const isEn = locale !== 'vi';
  const labels = isEn
    ? {
        eqAriaMuted: 'Sound is muted — open volume controls',
        eqAriaUnmuted: `Volume ${volumePercent}% — open volume controls`,
        eqTitle: `Volume ${volumePercent}%${muted ? ' (muted)' : ''}`,
        muteTitleMuted: 'Unmute Tò He tactile sound',
        muteTitleUnmuted: 'Mute sound',
        muteAriaMuted: 'Unmute sound',
        muteAriaUnmuted: 'Mute sound',
        dialogAria: 'Adjust tactile audio volume',
        heading: 'Tò He Tactile Sound',
        sliderAria: 'Volume',
        statusMuted: 'Sound is off',
        statusUnmuted: 'Sound is on',
        caption: 'Ceramic, bamboo & folk chime audio — your preference is saved on this device.',
      }
    : {
        eqAriaMuted: 'Âm thanh đang tắt — mở phần chỉnh âm lượng',
        eqAriaUnmuted: `Âm lượng ${volumePercent}% — mở phần chỉnh âm lượng`,
        eqTitle: `Âm lượng ${volumePercent}%${muted ? ' (đang tắt tiếng)' : ''}`,
        muteTitleMuted: 'Bật âm thanh xúc giác Tò He',
        muteTitleUnmuted: 'Tắt âm thanh',
        muteAriaMuted: 'Bật âm thanh',
        muteAriaUnmuted: 'Tắt âm thanh',
        dialogAria: 'Chỉnh âm lượng phản hồi xúc giác',
        heading: 'Âm thanh xúc giác Tò He',
        sliderAria: 'Âm lượng',
        statusMuted: 'Âm thanh đang tắt',
        statusUnmuted: 'Âm thanh đang bật',
        caption: 'Âm sắc gốm – tre – chuông khánh, luôn nhớ lựa chọn của bạn trên thiết bị này.',
      };

  return (
    <div className="relative flex shrink-0 items-center">
      {/* Thanh equalizer — mở popover âm lượng */}
      <button
        type="button"
        ref={triggerRef}
        onClick={handleTogglePopover}
        aria-label={muted ? labels.eqAriaMuted : labels.eqAriaUnmuted}
        aria-expanded={popoverOpen}
        title={labels.eqTitle}
        className={cn(
          'h-9 cursor-pointer touch-manipulation items-center justify-center gap-[3px] rounded-full border border-[#E2DFD5] bg-white px-2.5 transition-colors hover:border-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
          compactOnMobile ? 'hidden md:inline-flex' : 'inline-flex',
        )}
      >
        {muted ? (
          <VolumeX className="size-4 text-[#E11D48]" aria-hidden="true" />
        ) : (
          <span
            className="flex h-4 items-center gap-[3px]"
            aria-hidden="true"
            data-playing={playing ? 'true' : 'false'}
          >
            {[0, 1, 2, 3].map((bar) => (
              <span
                key={bar}
                className={cn(
                  'eq-bar w-[3px] rounded-full bg-[#1D4ED8]',
                  playing ? 'eq-playing' : 'eq-idle',
                )}
                style={{ animationDelay: `${bar * 120}ms` }}
              />
            ))}
          </span>
        )}
      </button>

      {/* Nút tắt/bật tiếng nhanh */}
      <button
        type="button"
        onClick={handleToggleMute}
        aria-pressed={muted}
        title={muted ? labels.muteTitleMuted : labels.muteTitleUnmuted}
        aria-label={muted ? labels.muteAriaMuted : labels.muteAriaUnmuted}
        className={cn(
          'inline-flex cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-[#EFECE3] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]',
          compactOnMobile
            ? 'size-9 border border-[#E2DFD5] bg-white md:border-transparent md:bg-transparent'
            : 'size-9',
        )}
      >
        {muted ? (
          <VolumeX className="size-4 shrink-0 text-[#E11D48]" aria-hidden="true" />
        ) : (
          <Volume2 className="size-4 shrink-0 text-[#059669]" aria-hidden="true" />
        )}
      </button>

      {/* Popover âm lượng */}
      {popoverOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={labels.dialogAria}
          className="bento-card absolute right-0 top-full z-40 mt-2 w-56 space-y-3 p-3.5"
        >
          <p className="text-xs font-bold text-[#0F172A]">{labels.heading}</p>
          <div className="flex items-center gap-2.5">
            <Volume2 className="size-4 shrink-0 text-[#475569]" aria-hidden="true" />
            <input
              ref={sliderRef}
              type="range"
              min={0}
              max={100}
              step={5}
              value={volumePercent}
              onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
              aria-label={labels.sliderAria}
              className="eq-volume-range h-1.5 w-full cursor-pointer"
            />
            <span className="w-9 shrink-0 text-right font-mono text-[11px] font-bold tabular-nums text-[#0F172A]">
              {volumePercent}%
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={muted}
            className={cn(
              'flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
              muted
                ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]'
                : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
            )}
          >
            <span>{muted ? labels.statusMuted : labels.statusUnmuted}</span>
            <span className="font-mono text-[11px]">{muted ? 'OFF' : 'ON'}</span>
          </button>
          <p className="text-[11px] leading-relaxed text-[#475569]">
            {labels.caption}
          </p>
        </div>
      )}
    </div>
  );
}
