'use client';

/**
 * Bilingual PNG Souvenir Postcard Modal with Web Share API, Direct Download & iOS Safari Press-and-Hold Preview.
 */
import { useEffect, useState } from 'react';
import { Check, Download, Loader2, Send, Share2, X } from 'lucide-react';
import {
  renderPostcardImage,
  shareOrDownloadPostcard,
  type PostcardPayload,
} from '@/atelier/engine/postcardExporter';
import type { GameLangId } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { playButtonPress } from '@/lib/audioFeedback';

interface PostcardModalProps {
  open: boolean;
  payload: PostcardPayload | null;
  uiLang?: GameLangId;
  wallCode?: string;
  onPlantToWall?: () => void;
  onClose: () => void;
}

interface RenderedCard {
  key: string;
  blob: Blob | null;
  dataUrl: string;
}

function getPayloadKey(payload: PostcardPayload | null): string {
  if (!payload) return '';
  return JSON.stringify([
    payload.dna,
    payload.titleVi,
    payload.titleEn,
    payload.nativeLine,
    payload.locale,
  ]);
}

export function PostcardModal({
  open,
  payload,
  uiLang,
  wallCode,
  onPlantToWall,
  onClose,
}: PostcardModalProps) {
  const [rendered, setRendered] = useState<RenderedCard | null>(null);
  const [status, setStatus] = useState<'idle' | 'shared' | 'downloaded' | 'fallback'>('idle');
  const payloadKey = getPayloadKey(payload);

  useEffect(() => {
    if (!open || !payload || !payloadKey) return;
    let cancelled = false;

    void renderPostcardImage(payload)
      .then((result) => {
        if (cancelled) return;
        setRendered({
          key: payloadKey,
          blob: result.blob,
          dataUrl: result.dataUrl,
        });
        setStatus('idle');
      })
      .catch((err) => {
        console.error('[PostcardModal] render error:', err);
        if (cancelled) return;
        setRendered({ key: payloadKey, blob: null, dataUrl: '' });
        setStatus('fallback');
      });

    return () => {
      cancelled = true;
    };
  }, [open, payload, payloadKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !payload) return null;
  const ui = getUiStrings(uiLang ?? payload.locale);
  const isReady = rendered?.key === payloadKey && Boolean(rendered.dataUrl);
  const dataUrl = isReady ? rendered.dataUrl : '';
  const blob = isReady ? rendered.blob : null;
  const filename = `to-he-atelier-${payload.dna.baseId}-${payload.dna.lang}.png`;

  const handleShare = async () => {
    playButtonPress();
    const res = await shareOrDownloadPostcard(blob, dataUrl, filename);
    setStatus(res);
  };

  const handleDownloadOnly = () => {
    playButtonPress();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatus('downloaded');
  };

  const modalTitle = ui.postcardModalTitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140B06]/75 p-3 backdrop-blur-xs sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="teak-panel lantern-crest flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[#C89F65]/55 text-[#F6EBD8]">
        <header className="flex items-center justify-between gap-2 border-b border-[#C89F65]/25 bg-[#1E1008]/85 px-4 py-3">
          <h2 className="font-serif text-base font-bold text-[#FFDDAF]">
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.postcardCloseAria}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-xl border border-[#C89F65]/30 bg-[#37261D] text-[#F6EBD8] hover:border-[#FDBA49] hover:text-[#FDBA49]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
          <div className="mx-auto aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-2xl border-2 border-[#C89F65]/45 bg-[#FBF2DE] shadow-md">
            {!isReady ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#5F410F]">
                <Loader2 className="size-7 animate-spin text-[#C93B2B]" aria-hidden="true" />
                <span className="text-xs font-semibold">
                  {ui.postcardPrinting}
                </span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dataUrl}
                alt={modalTitle}
                className="h-full w-full object-contain"
              />
            )}
          </div>

          <p className="mt-2.5 text-center text-[11px] text-[#E2BEB9]">
            {ui.postcardIosTip}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!isReady}
              onClick={handleShare}
              className="lacquer-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFF5EE]"
            >
              {status === 'shared' ? (
                <Check className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <Share2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{ui.postcardShareBtn}</span>
            </button>

            <button
              type="button"
              disabled={!isReady}
              onClick={handleDownloadOnly}
              className="teak-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FDBA49]"
            >
              {status === 'downloaded' ? (
                <Check className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <Download className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{ui.postcardDownloadBtn}</span>
            </button>
          </div>

          {wallCode && onPlantToWall && (
            <button
              type="button"
              onClick={() => {
                playButtonPress();
                onPlantToWall();
                onClose();
              }}
              className="tactile-btn mt-2 min-h-12 w-full gap-1.5 rounded-xl border-[#059669] border-b-[#065F46] bg-[#059669] px-3 text-xs font-bold text-white hover:bg-[#047857]"
            >
              <Send className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {ui.postcardPlantWallBtn} (#{wallCode})
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
