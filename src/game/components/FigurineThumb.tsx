'use client';

/**
 * Lightweight miniature FigurineDNA canvas preview for Shelf cards and KeepsakeViewerModal.
 * Renders the exact dyed clay body, accessory, expression, and bamboo-comb grooves.
 */
import { useEffect, useRef } from 'react';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { renderFigurine } from '@/atelier/engine/figurineRenderer';
import {
  ensureFigurineSpritesReady,
  renderIllustratedFigurine,
} from '@/game/engine/claySpriteRenderer';

interface FigurineThumbProps {
  dna: FigurineDNA;
  size?: number;
  className?: string;
}

export function FigurineThumb({ dna, size = 80, className }: FigurineThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      const px = Math.max(48, Math.round(size * dpr));
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, px, px);
      const pad = Math.round(px * 0.06);
      const box = { x: pad, y: pad, w: px - pad * 2, h: px - pad * 2 };
      try {
        renderIllustratedFigurine(ctx, dna, box, { timeSec: 0.4, whistlePulse: 0 });
      } catch {
        renderFigurine(ctx, dna, box, { timeSec: 0.4, whistlePulse: 0 });
      }
    };

    draw();
    void ensureFigurineSpritesReady(dna, 900).then(() => {
      if (!cancelled) draw();
    });

    return () => {
      cancelled = true;
    };
  }, [dna, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size }}
    />
  );
}
