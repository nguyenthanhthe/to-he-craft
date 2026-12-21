'use client';

import { Pause, Sparkles } from 'lucide-react';
import { useMotionPreferences } from '@/components/MotionPreferencesProvider';
import { cn } from '@/lib/utils';

export type MotionControlVariant = 'bamboo' | 'header' | 'teak';

export interface MotionControlProps {
  variant?: MotionControlVariant;
  locale?: 'vi' | 'en';
  compactOnMobile?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<MotionControlVariant, { base: string; pressed: string }> = {
  bamboo: {
    base: 'bamboo-chip min-h-11 min-w-11 px-3 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
    pressed: '',
  },
  header: {
    base: 'inline-flex min-h-11 min-w-11 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full border border-[#E2DFD5] bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] motion-reduce:transition-none',
    pressed: 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E3A8A]',
  },
  teak: {
    base: 'inline-flex min-h-11 min-w-11 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full border border-[#C89F65]/55 bg-[#2B190E]/90 px-3 text-xs font-semibold text-[#FFDDAF] transition-colors hover:border-[#FDBA49] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDBA49] motion-reduce:transition-none',
    pressed: 'border-[#FDBA49] bg-[#4A2B16] text-[#FFF4DC]',
  },
};

export function MotionControl({
  variant = 'header',
  locale = 'en',
  compactOnMobile = false,
  className,
}: MotionControlProps) {
  const { reducedMotion, toggleReducedMotion } = useMotionPreferences();
  const isVi = locale === 'vi';

  const label = isVi
    ? reducedMotion
      ? 'Động: Tắt'
      : 'Động: Bật'
    : reducedMotion
      ? 'Motion: Off'
      : 'Motion: On';

  const ariaLabel = isVi
    ? reducedMotion
      ? 'Chuyển động đang tắt — bấm để bật lại hiệu ứng'
      : 'Chuyển động đang bật — bấm để dừng hiệu ứng'
    : reducedMotion
      ? 'Animations paused (Motion: Off) — activate to resume motion'
      : 'Animations active (Motion: On) — activate to pause motion';

  const styles = VARIANT_CLASSES[variant];

  return (
    <button
      type="button"
      data-testid="motion-toggle-btn"
      onClick={toggleReducedMotion}
      aria-pressed={reducedMotion}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={cn(
        styles.base,
        reducedMotion && styles.pressed,
        className,
      )}
    >
      {reducedMotion ? (
        <Pause
          className={cn(
            'size-4 shrink-0',
            variant === 'bamboo'
              ? 'text-[#8F2217]'
              : variant === 'teak'
                ? 'text-[#FDBA49]'
                : 'text-[#1D4ED8]',
          )}
          aria-hidden="true"
        />
      ) : (
        <Sparkles
          className={cn(
            'size-4 shrink-0',
            variant === 'bamboo'
              ? 'text-[#916033]'
              : variant === 'teak'
                ? 'text-[#FDBA49]'
                : 'text-[#059669]',
          )}
          aria-hidden="true"
        />
      )}
      <span className={cn('whitespace-nowrap', compactOnMobile && 'hidden sm:inline')}>
        {label}
      </span>
    </button>
  );
}
