'use client';

import { forwardRef, memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Award } from 'lucide-react';
import {
  evaluateKneadQuality,
  type KneadEvaluation,
  type KneadMetrics,
} from '@/game/engine/craftLoopEngine';

export interface KneadMetersHandle {
  updateLive: (mixPct: number, metrics: KneadMetrics) => void;
}

export interface KneadMetersProps {
  committedMix: number;
  committedMetrics: KneadMetrics;
  resetSimTick: number;
  mixedWordNative: string;
  mixedWordSub: string;
  blendHex: string;
  mixLabel: string;
  smoothnessLabel: string;
  masterBadgeLabel: string;
  silkyBadgeLabel: string;
}

interface LiveKneadSnapshot {
  resetSimTick: number;
  committedMix: number;
  committedMetrics: KneadMetrics;
  mixPct: number;
  evaluation: KneadEvaluation;
}

/**
 * Isolated kneading progress bars (`mix-meter` and `smooth-meter`).
 * Accepts high-frequency updates imperatively via ref so `GameStallScreen`
 * only re-renders on discrete kneading transitions.
 */
export const KneadMeters = memo(
  forwardRef<KneadMetersHandle, KneadMetersProps>(function KneadMeters(
    {
      committedMix,
      committedMetrics,
      resetSimTick,
      mixedWordNative,
      mixedWordSub,
      blendHex,
      mixLabel,
      smoothnessLabel,
      masterBadgeLabel,
      silkyBadgeLabel,
    },
    ref,
  ) {
    const [live, setLive] = useState<LiveKneadSnapshot | null>(null);
    const syncRef = useRef({ resetSimTick, committedMix, committedMetrics });

    useEffect(() => {
      syncRef.current = { resetSimTick, committedMix, committedMetrics };
    }, [resetSimTick, committedMix, committedMetrics]);

    useImperativeHandle(
      ref,
      () => ({
        updateLive(mixPct: number, metrics: KneadMetrics) {
          const evaluation = evaluateKneadQuality(metrics, mixPct);
          const cur = syncRef.current;
          setLive((prev) => {
            if (
              prev &&
              prev.resetSimTick === cur.resetSimTick &&
              prev.committedMix === cur.committedMix &&
              prev.committedMetrics === cur.committedMetrics &&
              prev.mixPct === mixPct &&
              prev.evaluation.smoothnessPct === evaluation.smoothnessPct &&
              prev.evaluation.quality === evaluation.quality &&
              prev.evaluation.readyToSculpt === evaluation.readyToSculpt
            ) {
              return prev;
            }
            return {
              resetSimTick: cur.resetSimTick,
              committedMix: cur.committedMix,
              committedMetrics: cur.committedMetrics,
              mixPct,
              evaluation,
            };
          });
        },
      }),
      [],
    );

    const committedEval = useMemo(
      () => evaluateKneadQuality(committedMetrics, committedMix),
      [committedMetrics, committedMix],
    );

    const useLive =
      live !== null &&
      live.resetSimTick === resetSimTick &&
      live.committedMix === committedMix &&
      live.committedMetrics === committedMetrics;

    const mixPct = useLive ? live.mixPct : committedMix;
    const kneadEval = useLive ? live.evaluation : committedEval;

    return (
      <div
        className="paper-inset flex flex-col gap-1 rounded-xl px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2"
        data-testid="knead-meters"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-serif text-xs font-extrabold sm:text-sm">
              {mixedWordNative}
            </div>
            <div className="truncate font-mono text-[9px] text-[#6B5440] sm:text-[10px]">
              {mixedWordSub}
            </div>
          </div>
          {kneadEval.readyToSculpt && kneadEval.quality !== 'good' && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D7A764] px-2 py-0.5 text-[10px] font-extrabold text-[#1C140D]">
              <Award className="size-3" aria-hidden="true" />
              {kneadEval.quality === 'master' ? masterBadgeLabel : silkyBadgeLabel}
            </span>
          )}
        </div>
        {[
          { label: mixLabel, pct: mixPct, color: blendHex, testid: 'mix-meter' },
          {
            label: smoothnessLabel,
            pct: kneadEval.smoothnessPct,
            color: '#2E7D4F',
            testid: 'smooth-meter',
          },
        ].map((m) => (
          <div key={m.testid} className="flex items-center gap-2 text-[10px] font-bold text-[#5C4A38]">
            <span className="w-16 shrink-0 truncate sm:w-20">{m.label}</span>
            <div
              className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#EADFC8] sm:h-2.5"
              role="progressbar"
              aria-label={m.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={m.pct}
              data-testid={m.testid}
            >
              <div
                className="h-full rounded-full transition-[width] duration-200"
                style={{ width: `${m.pct}%`, backgroundColor: m.color }}
              />
              {m.testid === 'mix-meter' && (
                <span
                  className="absolute inset-y-0 left-[80%] w-0.5 bg-[#1C140D]/40"
                  aria-hidden="true"
                />
              )}
            </div>
            <span className="w-8 shrink-0 text-right font-mono tabular-nums sm:w-9">{m.pct}%</span>
          </div>
        ))}
      </div>
    );
  }),
);
