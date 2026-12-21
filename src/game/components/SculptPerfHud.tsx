'use client';

/**
 * Query-gated local diagnostics overlay (`?perfHud=1`) for 3D sculpt performance.
 *
 * Reads live p50/p95 estimates and counters from the in-memory `SculptTelemetryCollector`
 * at a low 2 Hz polling cadence (zero per-frame React re-renders) and exports a compact,
 * zero-PII JSON histogram summary.
 */
import { useEffect, useState } from 'react';
import {
  isSculptTelemetryOptIn,
  setSculptTelemetryOptIn,
  type SculptPerfSnapshot,
  type SculptTelemetryCollector,
} from '@/game/engine/sculptTelemetry';

interface SculptPerfHudProps {
  collector: SculptTelemetryCollector;
}

function fmtMs(v: number | null): string {
  return v === null ? '—' : `${v.toFixed(1)}ms`;
}

export function SculptPerfHud({ collector }: SculptPerfHudProps) {
  const [snapshot, setSnapshot] = useState<SculptPerfSnapshot>(() =>
    collector.buildSnapshot(),
  );
  const [copied, setCopied] = useState(false);
  const [optIn, setOptIn] = useState<boolean>(() => isSculptTelemetryOptIn());

  useEffect(() => {
    const sync = () => {
      setSnapshot(collector.buildSnapshot());
    };
    sync();
    const timer = window.setInterval(sync, 500);
    return () => window.clearInterval(timer);
  }, [collector]);

  const handleCopyJson = async () => {
    const json = JSON.stringify(collector.buildPayload(), null, 2);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(json);
      } else {
        const ta = document.createElement('textarea');
        ta.value = json;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fail silently if clipboard is blocked
    }
  };

  const handleToggleOptIn = () => {
    const next = !optIn;
    setOptIn(next);
    setSculptTelemetryOptIn(next);
  };

  return (
    <aside
      data-testid="sculpt-perf-hud"
      aria-label="3D Sculpt Performance Diagnostics"
      className="absolute left-2 top-12 z-30 w-[236px] rounded-xl border border-[#DFD2B8]/40 bg-[#140F0A]/88 p-2.5 font-mono text-[10px] leading-snug text-[#F8F1E3] shadow-lg backdrop-blur-sm sm:left-3"
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5 border-b border-white/15 pb-1">
        <span className="shrink-0 whitespace-nowrap font-bold tracking-wide text-[#FDBA49]">PERF HUD</span>
        <span
          data-testid="perf-hud-provenance"
          className="min-w-0 truncate rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-[#E6D5B8]"
          title={snapshot.provenance}
        >
          {snapshot.provenance}
        </span>
      </div>

      <div className="mb-1.5 flex flex-wrap gap-1 text-[9px] text-[#D7C6AA]">
        <span className="rounded bg-white/10 px-1 py-0.5">{snapshot.deviceClass}</span>
        <span className="rounded bg-white/10 px-1 py-0.5">{snapshot.sculptMode}</span>
        <span className="rounded bg-white/10 px-1 py-0.5">{snapshot.qualityTier}</span>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 tabular-nums">
        <dt className="whitespace-nowrap text-[#C7B494]">Startup 1st RAF</dt>
        <dd data-testid="perf-hud-startup" className="text-right font-semibold">
          {fmtMs(snapshot.startupFirstRafMs)}
        </dd>

        <dt className="whitespace-nowrap text-[#C7B494]">RAF p50 / p95</dt>
        <dd data-testid="perf-hud-raf" className="text-right font-semibold">
          {fmtMs(snapshot.rafP50Ms)} / {fmtMs(snapshot.rafP95Ms)}
        </dd>

        <dt className="whitespace-nowrap text-[#C7B494]">RAF frames</dt>
        <dd data-testid="perf-hud-raf-count" className="text-right">
          {snapshot.rafCount}
        </dd>

        <dt className="whitespace-nowrap text-[#C7B494]">Stroke→RAF</dt>
        <dd data-testid="perf-hud-stroke" className="text-right font-semibold">
          {fmtMs(snapshot.strokeP50Ms)} / {fmtMs(snapshot.strokeP95Ms)}
        </dd>

        <dt className="whitespace-nowrap text-[#C7B494]">Slow triggers</dt>
        <dd data-testid="perf-hud-slow" className="text-right">
          {snapshot.slowFrameTriggers}
        </dd>

        <dt className="whitespace-nowrap text-[#C7B494]">GL lost / rest</dt>
        <dd data-testid="perf-hud-webgl" className="text-right">
          {snapshot.contextLostCount} / {snapshot.contextRestoredCount}
        </dd>
      </dl>

      <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-white/15 pt-1.5">
        <button
          type="button"
          data-testid="perf-hud-optin-btn"
          onClick={handleToggleOptIn}
          className="cursor-pointer rounded bg-white/10 px-1.5 py-1 text-[9px] font-semibold text-[#F8F1E3] hover:bg-white/20"
        >
          Beacon: {optIn ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          data-testid="perf-hud-copy-btn"
          onClick={() => {
            void handleCopyJson();
          }}
          className="cursor-pointer rounded bg-[#FDBA49] px-2 py-1 text-[9px] font-bold text-[#1C140D] hover:bg-[#F59E0B]"
        >
          {copied ? 'Copied!' : 'Copy JSON'}
        </button>
      </div>
    </aside>
  );
}
