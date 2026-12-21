'use client';

/**
 * Friend Figurine Showcase Sheet (`FriendShowcaseModal`).
 *
 * Displayed when a recipient opens a valid `?dna=<base64url>&lang=<lang>` deep link.
 * Renders the exact shared FigurineDNA in-app (3D WebGL snapshot with 2D clay sprite fallback)
 * and offers one-tap "Remix This Figurine" (into Free Craft) or "Start Playing".
 */
import { useEffect, useRef } from 'react';
import { Palette, Play, Sparkles, X } from 'lucide-react';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { renderBambooTrayBackdrop, renderFigurine } from '@/atelier/engine/figurineRenderer';
import { getPigmentMeta, mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  ensureFigurineSpritesReady,
  renderIllustratedFigurine,
  renderIllustratedWorkbench,
} from '@/game/engine/claySpriteRenderer';
import { renderToHe3DSnapshot } from '@/game/engine/tohe3d/ToHe3DScene';
import { GAME_LANG_PROFILES, getMixedWord, type GameLangId } from '@/game/data/lexicon';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { playGameSfx } from '@/game/audio/soundEngine';

export interface FriendShowcaseModalProps {
  open: boolean;
  dna: FigurineDNA | null;
  lang: GameLangId;
  onRemix: (dna: FigurineDNA) => void;
  onStartPlaying: () => void;
  onClose: () => void;
}

export function FriendShowcaseModal({
  open,
  dna,
  lang,
  onRemix,
  onStartPlaying,
  onClose,
}: FriendShowcaseModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open || !dna) return;
    let cancelled = false;

    const drawPreview = async () => {
      await ensureFigurineSpritesReady(dna, 1200);
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = 320;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      try {
        const snap3d = renderToHe3DSnapshot(dna, {
          size: 512,
          timeOfDay: 'morning',
          yaw: 0.16,
        });
        if (snap3d) {
          ctx.drawImage(snap3d, 0, 0, size, size);
          return;
        }
        renderIllustratedWorkbench(ctx, size, size, 0);
        renderIllustratedFigurine(
          ctx,
          dna,
          { x: 18, y: 10, w: size - 36, h: size - 20 },
          { timeSec: 0.4, whistlePulse: 0 },
        );
      } catch {
        renderBambooTrayBackdrop(ctx, size, size, 0.5);
        renderFigurine(
          ctx,
          dna,
          { x: 24, y: 14, w: size - 48, h: size - 28 },
          { timeSec: 0.4, whistlePulse: 0 },
        );
      }
    };

    void drawPreview();
    return () => {
      cancelled = true;
    };
  }, [open, dna]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !dna) return null;

  const ui6 = getUiStringsV6(lang);
  const prof = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;
  const baseWord = prof.bases[dna.baseId];
  const accWord = dna.accId !== 'none' ? prof.accessories[dna.accId] : null;
  const p1 = getPigmentMeta(dna.p1);
  const p2 = getPigmentMeta(dna.p2);
  const blend = mixPigments(dna.p1, dna.p2, 1);
  const mixedWord = getMixedWord(lang, dna.p1, dna.p2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="friend-showcase-title"
      data-testid="friend-showcase-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C10]/50 p-3 backdrop-blur-[3px] sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="paper-dialog flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[22px] text-[#1C140D]">
        <header className="paper-dialog-header flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F7E2B8] text-[#916033] ring-1 ring-[#D7A764]">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
                {ui6.showcaseBadge}
              </p>
              <h2
                id="friend-showcase-title"
                className="truncate font-serif text-base font-extrabold text-[#1C140D]"
              >
                {ui6.showcaseTitle}
              </h2>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onClose();
            }}
            aria-label={ui6.showcaseCloseAria}
            className="paper-icon-btn size-9 shrink-0"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {/* Exact rendered figurine preview */}
          <div className="mx-auto aspect-square w-full max-w-[270px] overflow-hidden rounded-2xl border-2 border-[#DFD2B8] bg-[#FAF6EE] shadow-[0_3px_0_#CBB896]">
            <canvas
              ref={canvasRef}
              aria-label={accWord ? `${baseWord.native} · ${accWord.native}` : baseWord.native}
              className="block h-full w-full"
            />
          </div>

          {/* Figurine identity & pigment recipe pills */}
          <div className="paper-inset space-y-2 rounded-xl p-3 text-center">
            <p className="font-serif text-lg font-extrabold text-[#1C140D]">
              {accWord ? `${baseWord.native} · ${accWord.native}` : baseWord.native}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-[#3F3024]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EE] px-2 py-0.5 ring-1 ring-[#DFD2B8]">
                <span
                  className="size-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: p1.hex }}
                />
                <span>{prof.dyes[dna.p1].native}</span>
              </span>
              <span className="text-[#916033]">+</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EE] px-2 py-0.5 ring-1 ring-[#DFD2B8]">
                <span
                  className="size-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: p2.hex }}
                />
                <span>{prof.dyes[dna.p2].native}</span>
              </span>
              <span className="text-[#916033]">→</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EE] px-2 py-0.5 ring-1 ring-[#D7A764]">
                <span
                  className="size-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: blend.hex }}
                />
                <span>{mixedWord.native}</span>
              </span>
            </div>
            <p className="text-xs text-[#5B4A3A]">{ui6.showcaseSubtitle}</p>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              data-testid="showcase-remix-btn"
              onClick={() => {
                playGameSfx('sfx-bamboo-tap', 0.65);
                onRemix(dna);
              }}
              className="lacquer-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
            >
              <Palette className="size-4 shrink-0" aria-hidden="true" />
              <span>{ui6.showcaseRemixBtn}</span>
            </button>
            <button
              type="button"
              data-testid="showcase-play-btn"
              onClick={() => {
                playGameSfx('sfx-bamboo-tap', 0.55);
                onStartPlaying();
              }}
              className="teak-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
            >
              <Play className="size-4 shrink-0" aria-hidden="true" />
              <span>{ui6.showcasePlayBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
