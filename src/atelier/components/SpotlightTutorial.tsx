'use client';

/**
 * Interactive Sequential Spotlight Walkthrough (`SpotlightTutorial.tsx`).
 * Uses a full-viewport SVG Spotlight Mask overlay with a smooth rounded cutout
 * tightly framing ONLY the active `data-tour` target element + pulsing crimson-gold ring
 * + smart auto-positioning bilingual (`VI | EN`) kid-friendly callout card.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Hand,
  MessageCircle,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import type { Locale } from '@/atelier/data/i18n';
import { LabeledControl } from '@/components/ui';
import { playSpotlightStep } from '@/atelier/engine/folkAudio';
import {
  clampSpotlightStepIndex,
  computeSpotlightCardPosition,
  computeSpotlightCutout,
  formatSpotlightBadge,
  resolveVisibleTourSteps,
  SPOTLIGHT_TOUR_STEPS,
  type RectBox,
  type SpotlightAnchorId,
  type SpotlightStepDef,
} from '@/atelier/lib/spotlightLayout';
import { cn } from '@/lib/utils';

interface SpotlightTutorialProps {
  open: boolean;
  locale: Locale;
  onComplete: () => void;
  onSkip: () => void;
}

const STEP_ICONS: Record<SpotlightAnchorId, typeof Sparkles> = {
  'guest-ticket': MessageCircle,
  'clay-bench': Hand,
  'craft-tray': Palette,
  'top-tools': Compass,
};

function readAnchorRect(anchorId: SpotlightAnchorId): RectBox | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>(`[data-tour="${anchorId}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: rect.left,
    y: rect.top,
    w: rect.width,
    h: rect.height,
  };
}

function listAvailableAnchors(): string[] {
  if (typeof document === 'undefined') return [];
  const found: string[] = [];
  for (const step of SPOTLIGHT_TOUR_STEPS) {
    if (readAnchorRect(step.id)) {
      found.push(step.id);
    }
  }
  return found;
}

function measureTargetCutout(anchorId: SpotlightAnchorId, vw: number, vh: number): RectBox {
  const targetRect = readAnchorRect(anchorId);
  if (targetRect) {
    const pad = anchorId === 'top-tools' ? 3 : 8;
    return computeSpotlightCutout(targetRect, { w: vw, h: vh }, pad, 6);
  }
  return {
    x: Math.round(vw * 0.12),
    y: Math.round(vh * 0.2),
    w: Math.round(vw * 0.76),
    h: Math.round(vh * 0.24),
  };
}

function SpotlightTutorialOverlay({
  locale,
  onComplete,
  onSkip,
}: Omit<SpotlightTutorialProps, 'open'>) {
  const maskId = useId().replace(/:/g, '');
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);

  const [steps] = useState<SpotlightStepDef[]>(() =>
    resolveVisibleTourSteps(listAvailableAnchors()),
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [layout, setLayout] = useState<{
    viewport: { w: number; h: number };
    cutout: RectBox;
    cardSize: { w: number; h: number };
  }>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const initialAnchor = resolveVisibleTourSteps(listAvailableAnchors())[0]?.id ?? 'guest-ticket';
    return {
      viewport: { w: vw, h: vh },
      cutout: measureTargetCutout(initialAnchor, vw, vh),
      cardSize: { w: 336, h: 214 },
    };
  });

  const safeIdx = clampSpotlightStepIndex(stepIdx, steps.length);
  const currentStep = steps[safeIdx] ?? SPOTLIGHT_TOUR_STEPS[0];

  const measureLayout = useCallback(() => {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const nextCutout = measureTargetCutout(currentStep.id, vw, vh);
    const cr = cardRef.current?.getBoundingClientRect();

    setLayout((prev) => {
      const nextCardW = cr && cr.width > 120 ? Math.ceil(cr.width) : prev.cardSize.w;
      const nextCardH = cr && cr.height > 80 ? Math.ceil(cr.height) : prev.cardSize.h;
      const unchanged =
        prev.viewport.w === vw &&
        prev.viewport.h === vh &&
        Math.abs(prev.cutout.x - nextCutout.x) < 1 &&
        Math.abs(prev.cutout.y - nextCutout.y) < 1 &&
        Math.abs(prev.cutout.w - nextCutout.w) < 1 &&
        Math.abs(prev.cutout.h - nextCutout.h) < 1 &&
        Math.abs(prev.cardSize.w - nextCardW) <= 2 &&
        Math.abs(prev.cardSize.h - nextCardH) <= 2;
      if (unchanged) return prev;
      return {
        viewport: { w: vw, h: vh },
        cutout: nextCutout,
        cardSize: { w: nextCardW, h: nextCardH },
      };
    });
  }, [currentStep.id]);

  // Subscribe to rAF measurement, scroll-into-view, ResizeObserver, resize & scroll
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${currentStep.id}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 6 || r.bottom > window.innerHeight - 6) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
      }
    }

    const rafId = window.requestAnimationFrame(measureLayout);
    window.addEventListener('resize', measureLayout);
    window.addEventListener('scroll', measureLayout, true);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureLayout);
      if (el) ro.observe(el);
      if (cardRef.current) ro.observe(cardRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureLayout);
      window.removeEventListener('scroll', measureLayout, true);
      ro?.disconnect();
    };
  }, [currentStep.id, measureLayout]);

  // Move focus into the modal on open and restore prior focus cleanly when dismissed
  useEffect(() => {
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    nextBtnRef.current?.focus({ preventScroll: true });
    return () => {
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  const handleNext = useCallback(() => {
    if (safeIdx >= steps.length - 1) {
      playSpotlightStep(3);
      onComplete();
      return;
    }
    const nextIdx = clampSpotlightStepIndex(safeIdx + 1, steps.length);
    playSpotlightStep(nextIdx);
    setStepIdx(nextIdx);
  }, [onComplete, safeIdx, steps.length]);

  const handleBack = useCallback(() => {
    if (safeIdx <= 0) return;
    const prevIdx = clampSpotlightStepIndex(safeIdx - 1, steps.length);
    playSpotlightStep(prevIdx);
    setStepIdx(prevIdx);
  }, [safeIdx, steps.length]);

  // Escape dismissal, Tab focus trap inside modal dialog & gentle arrow keyboard stepping
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleBack();
      } else if (e.key === 'Tab') {
        const root = cardRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex]:not([tabindex="-1"])'),
        );
        if (focusables.length === 0) return;
        const active = document.activeElement as HTMLElement | null;
        const idx = active ? focusables.indexOf(active) : -1;
        e.preventDefault();
        if (e.shiftKey) {
          const prevIdx = idx <= 0 ? focusables.length - 1 : idx - 1;
          focusables[prevIdx]?.focus();
        } else {
          const nextIdx = idx < 0 || idx >= focusables.length - 1 ? 0 : idx + 1;
          focusables[nextIdx]?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBack, handleNext, onSkip]);

  const isFirst = safeIdx === 0;
  const isLast = safeIdx >= steps.length - 1;
  const Icon = STEP_ICONS[currentStep.id] ?? Sparkles;
  const { viewport, cutout, cardSize } = layout;
  const cardPos = computeSpotlightCardPosition(cutout, viewport, cardSize, 14, 12);
  const cutoutRadius = currentStep.id === 'top-tools' ? 12 : 18;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Hướng dẫn Tiệm Tò He' : 'Tò He Atelier Walkthrough'}
      className="fixed inset-0 z-50"
    >
      {/* Full-viewport interactive click blocker behind SVG spotlight mask */}
      <div
        className="fixed inset-0"
        onClick={(e) => e.stopPropagation()}
        aria-hidden="true"
      />

      {/* Full-viewport SVG Spotlight Mask overlay + smooth rounded glowing cutout */}
      <svg
        className="pointer-events-none fixed inset-0 h-full w-full"
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            <rect
              x={cutout.x}
              y={cutout.y}
              width={cutout.w}
              height={cutout.h}
              rx={cutoutRadius}
              ry={cutoutRadius}
              fill="black"
              className="transition-all duration-300 ease-out motion-reduce:transition-none"
            />
          </mask>
          <linearGradient id={`${maskId}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E11D48" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>

        {/* Soft atmospheric slate dim backdrop */}
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill="rgba(15, 23, 42, 0.56)"
          mask={`url(#${maskId})`}
        />

        {/* Soft golden outer glow halo around active target (stays strictly unclipped inside edgeInset=6) */}
        <rect
          x={cutout.x - 2.25}
          y={cutout.y - 2.25}
          width={cutout.w + 4.5}
          height={cutout.h + 4.5}
          rx={cutoutRadius + 2.25}
          ry={cutoutRadius + 2.25}
          fill="none"
          stroke="rgba(250, 204, 21, 0.55)"
          strokeWidth="4.5"
          className="spotlight-ring-glow transition-all duration-300 ease-out motion-reduce:transition-none"
        />

        {/* Crisp crimson-gold highlight ring tightly framing active target */}
        <rect
          x={cutout.x}
          y={cutout.y}
          width={cutout.w}
          height={cutout.h}
          rx={cutoutRadius}
          ry={cutoutRadius}
          fill="none"
          stroke={`url(#${maskId}-ring)`}
          strokeWidth="2.75"
          className="transition-all duration-300 ease-out motion-reduce:transition-none"
        />
      </svg>

      {/* Smart Auto-Positioned Kid-Friendly Bilingual Callout Card */}
      <div
        ref={cardRef}
        data-spotlight-step={currentStep.id}
        style={{
          left: `${cardPos.x}px`,
          top: `${cardPos.y}px`,
          width: `${cardPos.maxWidth}px`,
        }}
        className="fixed z-10 max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl border-2 border-[#E11D48]/30 bg-[#FFFDF8] p-3 shadow-2xl ring-1 ring-[#F59E0B]/30 transition-[left,top] duration-300 ease-out motion-reduce:transition-none sm:p-4"
      >
        {/* Top pill row: step badge + progress counter + Skip */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412]">
            <Icon className="size-3.5 shrink-0 text-[#E11D48]" aria-hidden="true" />
            <span>{formatSpotlightBadge(currentStep, safeIdx, locale)}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold text-[#64748B] tabular-nums">
              {safeIdx + 1}/{steps.length}
            </span>
            <LabeledControl
              onClick={onSkip}
              visibleLabel={locale === 'vi' ? 'Bỏ qua' : 'Skip'}
              srContext={locale === 'vi' ? 'hướng dẫn' : 'walkthrough'}
              trailingIcon={<X className="size-3" aria-hidden="true" />}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#E2DFD5] bg-white px-2 text-[11px] font-bold text-[#64748B] hover:border-[#94A3B8] hover:text-[#0F172A]"
            />
          </div>
        </div>

        {/* Title & Friendly Instruction */}
        <h2 className="mt-2 font-serif text-base font-bold leading-snug text-[#0F172A]">
          {locale === 'vi' ? currentStep.titleVi : currentStep.titleEn}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-[13px]">
          {locale === 'vi' ? currentStep.bodyVi : currentStep.bodyEn}
        </p>

        {/* Bottom Progress Dots + Back / Next CTA */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#EFECE3] pt-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {steps.map((s, i) => (
              <span
                key={s.id}
                className={cn(
                  'h-2 rounded-full transition-all duration-200 motion-reduce:transition-none',
                  i === safeIdx
                    ? 'w-5 bg-[#E11D48]'
                    : i < safeIdx
                      ? 'w-2 bg-[#059669]'
                      : 'w-2 bg-[#CBD5E1]',
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={handleBack}
                className="tactile-btn min-h-10 gap-1 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#334155] hover:border-[#94A3B8] hover:text-[#0F172A]"
              >
                <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Lùi lại' : 'Back'}</span>
              </button>
            )}

            <button
              ref={nextBtnRef}
              type="button"
              onClick={handleNext}
              className="tactile-btn min-h-10 gap-1.5 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-3.5 text-xs font-bold text-white hover:bg-[#BE123C]"
            >
              {isLast ? (
                <>
                  <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{locale === 'vi' ? 'Bắt đầu nặn!' : 'Start Sculpting'}</span>
                </>
              ) : (
                <>
                  <span>{locale === 'vi' ? 'Tiếp theo' : 'Next'}</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SpotlightTutorial({
  open,
  locale,
  onComplete,
  onSkip,
}: SpotlightTutorialProps) {
  if (!open) return null;
  return (
    <SpotlightTutorialOverlay
      locale={locale}
      onComplete={onComplete}
      onSkip={onSkip}
    />
  );
}
