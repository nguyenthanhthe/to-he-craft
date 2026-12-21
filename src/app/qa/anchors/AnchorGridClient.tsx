'use client';

/**
 * QA grid: 10 mascots × (bare + 6 accessories) rendered with the REAL production
 * `renderIllustratedFigurine` on the illustrated workbench, per festival time of day.
 * `data-qa-ready="true"` is set on the root once every tile has drawn with sprites loaded.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ACCESSORY_IDS,
  FOLK_BASE_IDS,
  createDefaultDna,
  type AccessoryId,
  type FolkBaseId,
} from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';
import { FOLK_ORDER_PRESETS } from '@/game/data/lexicon';
import {
  ensureFigurineSpritesReady,
  renderIllustratedFigurine,
  renderIllustratedWorkbench,
  type FestivalTimeOfDay,
} from '@/game/engine/claySpriteRenderer';
import { renderToHe3DSnapshot } from '@/game/engine/tohe3d/ToHe3DScene';
import { cn } from '@/lib/utils';

const TILE = 200;
const TIMES: readonly FestivalTimeOfDay[] = ['morning', 'golden', 'lantern'];

function pigmentsFor(baseId: FolkBaseId): [PigmentId, PigmentId] {
  const preset = FOLK_ORDER_PRESETS.find((o) => o.targetBase === baseId);
  return preset ? [preset.targetP1, preset.targetP2] : ['gac', 'hoe'];
}

function AnchorTile({
  baseId,
  accId,
  tileIndex,
  timeOfDay,
  showSocket,
  onDrawn,
}: {
  baseId: FolkBaseId;
  accId: AccessoryId;
  tileIndex: number;
  timeOfDay: FestivalTimeOfDay;
  showSocket: boolean;
  onDrawn: (key: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const key = `${baseId}/${accId}`;

  useEffect(() => {
    let cancelled = false;
    const [p1, p2] = pigmentsFor(baseId);
    const dna = createDefaultDna({ baseId, accId, p1, p2, mix: 100 });
    const renderTile = () => {
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = TILE * dpr;
      canvas.height = TILE * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, TILE, TILE);

      const snap3d = renderToHe3DSnapshot(dna, {
        size: Math.min(256, TILE * dpr),
        timeOfDay,
        yaw: 0.16,
        showSocketForAcc: showSocket && accId !== 'none' ? accId : null,
      });
      if (snap3d) {
        ctx.drawImage(snap3d, 0, 0, TILE, TILE);
        onDrawn(key);
        return;
      }

      void ensureFigurineSpritesReady(dna, 4000).then(() => {
        if (cancelled) return;
        renderIllustratedWorkbench(ctx, TILE, TILE, 0, timeOfDay);
        renderIllustratedFigurine(
          ctx,
          dna,
          { x: TILE * 0.08, y: TILE * 0.04, w: TILE * 0.84, h: TILE * 0.9 },
          {
            timeSec: 0,
            timeOfDay,
            showSocketForAcc: showSocket && accId !== 'none' ? accId : null,
          },
        );
        onDrawn(key);
      });
    };
    // Stagger 3D snapshots in small batches so mobile GPUs (e.g. PowerVR GE8320) stay responsive
    const timer = window.setTimeout(() => {
      if (!cancelled) window.requestAnimationFrame(renderTile);
    }, Math.floor(tileIndex / 4) * 18);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [accId, baseId, key, onDrawn, showSocket, tileIndex, timeOfDay]);

  return (
    <figure className="paper-card flex flex-col items-center gap-1 rounded-xl p-1.5" data-qa-tile={key}>
      <canvas ref={canvasRef} width={TILE} height={TILE} className="block rounded-lg" style={{ width: TILE, height: TILE }} />
      <figcaption className="font-mono text-[11px] font-bold text-[#1C140D]">{key}</figcaption>
    </figure>
  );
}

export function AnchorGridClient() {
  const [timeOfDay, setTimeOfDay] = useState<FestivalTimeOfDay>('morning');
  const [showSocket, setShowSocket] = useState(false);
  const [drawn, setDrawn] = useState<ReadonlySet<string>>(() => new Set());
  const total = FOLK_BASE_IDS.length * ACCESSORY_IDS.length;

  const resetAnd = (fn: () => void) => {
    setDrawn(new Set());
    fn();
  };

  // Stable callback: tiles report once per render pass.
  const onDrawn = useCallback((key: string) => {
    setDrawn((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={cn(
        'min-h-[100dvh] p-4 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D4ED8]',
        `stall-atmo-${timeOfDay}`,
      )}
      data-qa-ready={drawn.size >= total ? 'true' : 'false'}
      data-qa-time={timeOfDay}
    >
      <header className="paper-card mb-4 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3">
        <h1 className="font-serif text-xl font-bold">QA · Accessory anchors ({FOLK_BASE_IDS.length}×{ACCESSORY_IDS.length - 1} + bare)</h1>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Time of day">
          {TIMES.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={timeOfDay === t}
              data-qa-time-btn={t}
              onClick={() => resetAnd(() => setTimeOfDay(t))}
              className={cn('bamboo-chip min-h-9 px-3 text-xs', timeOfDay === t && 'is-active')}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={showSocket}
          data-qa-socket-btn
          onClick={() => resetAnd(() => setShowSocket((v) => !v))}
          className="bamboo-chip min-h-9 px-3 text-xs"
        >
          sockets
        </button>
        <span className="font-mono text-xs text-[#5B4A3A]">
          drawn {drawn.size}/{total}
        </span>
      </header>

      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-2">
          <thead>
            <tr>
              {ACCESSORY_IDS.map((acc) => (
                <th key={acc} className="font-mono text-xs font-bold text-[#5B4A3A]">
                  {acc}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FOLK_BASE_IDS.map((baseId, rowIdx) => (
              <tr key={baseId}>
                {ACCESSORY_IDS.map((accId, colIdx) => (
                  <td key={accId}>
                    <AnchorTile
                      baseId={baseId}
                      accId={accId}
                      tileIndex={rowIdx * ACCESSORY_IDS.length + colIdx}
                      timeOfDay={timeOfDay}
                      showSocket={showSocket}
                      onDrawn={onDrawn}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
