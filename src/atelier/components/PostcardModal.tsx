'use client';

/**
 * PNG Souvenir Postcard Modal (light Dó paper dialog) with Web Share API,
 * direct download & iOS Safari press-and-hold preview.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Loader2, Mail, Send, Share2, X } from 'lucide-react';
import {
  renderPostcardImage,
  shareOrDownloadPostcard,
  type PostcardPayload,
} from '@/atelier/engine/postcardExporter';
import type { GameLangId } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getA11yStrings } from '@/game/data/a11yStrings';
import type { GlossLang } from '@/game/store/game-ui-store';
import { useAnnouncer } from '@/components/a11y/LiveAnnouncerProvider';
import { playButtonPress } from '@/lib/audioFeedback';

interface PostcardModalProps {
  open: boolean;
  payload: PostcardPayload | null;
  /** UI + postcard label language (falls back to `payload.lang`, then `payload.locale`). */
  lang?: GameLangId;
  /** Gloss line on the card; falls back to `payload.glossLang`, then 'off'. */
  glossLang?: GlossLang;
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
    payload.lang,
    payload.glossLang,
  ]);
}

export function PostcardModal({
  open,
  payload,
  lang,
  glossLang,
  wallCode,
  onPlantToWall,
  onClose,
}: PostcardModalProps) {
  const [rendered, setRendered] = useState<RenderedCard | null>(null);
  const [status, setStatus] = useState<'idle' | 'shared' | 'downloaded' | 'fallback'>('idle');
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const { announce } = useAnnouncer();

  // Effective payload: modal-level lang/glossLang override the payload's own values.
  const effectiveLang = lang ?? payload?.lang;
  const effectivePayload = useMemo<PostcardPayload | null>(
    () =>
      payload
        ? { ...payload, lang: effectiveLang, glossLang: glossLang ?? payload.glossLang ?? 'off' }
        : null,
    [payload, effectiveLang, glossLang],
  );
  const payloadKey = getPayloadKey(effectivePayload);

  useEffect(() => {
    if (!open || !effectivePayload || !payloadKey) return;
    let cancelled = false;

    void renderPostcardImage(effectivePayload)
      .then((result) => {
        if (cancelled) return;
        setRendered({ key: payloadKey, blob: result.blob, dataUrl: result.dataUrl });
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
  }, [open, effectivePayload, payloadKey]);

  const effectiveUiLang: GameLangId = effectiveLang ?? (payload?.locale === 'vi' ? 'vi' : 'en');
  const a11y = getA11yStrings(effectiveUiLang);
  const cardReady = Boolean(rendered && rendered.key === payloadKey && rendered.dataUrl);

  useEffect(() => {
    if (!open || !effectivePayload) return;
    const modalUi = getUiStrings(effectiveUiLang);
    if (!cardReady) {
      announce(modalUi.postcardPrinting, 'polite');
    } else {
      announce(a11y.postcardReadyNote, 'polite');
    }
  }, [a11y.postcardReadyNote, announce, cardReady, effectivePayload, effectiveUiLang, open]);

  useEffect(() => {
    if (!open || status === 'idle') return;
    if (status === 'shared') {
      announce(a11y.postcardSharedNote, 'polite');
    } else if (status === 'downloaded') {
      announce(a11y.postcardDownloadedNote, 'polite');
    }
  }, [a11y.postcardDownloadedNote, a11y.postcardSharedNote, announce, open, status]);

  // Escape to close, Tab focus trap inside the panel, restore focus to opener on close.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (!open || !payload) return null;
  const uiLang: GameLangId = effectiveLang ?? payload.locale;
  const ui = getUiStrings(uiLang);
  const isReady = rendered?.key === payloadKey && Boolean(rendered.dataUrl);
  const dataUrl = isReady ? rendered.dataUrl : '';
  const blob = isReady ? rendered.blob : null;
  const filename = `to-he-craft-${payload.dna.baseId}-${uiLang}.png`;

  const handleShare = async () => {
    playButtonPress();
    const res = await shareOrDownloadPostcard(blob, dataUrl, filename, uiLang);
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
      aria-labelledby="postcard-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C0E]/45 p-3 backdrop-blur-[3px] sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="paper-dialog flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[22px]"
      >
        <header className="paper-dialog-header flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F7E2B8] text-[#916033] ring-1 ring-[#D7A764]">
              <Mail className="size-4" aria-hidden="true" />
            </span>
            <h2 id="postcard-title" className="truncate font-serif text-lg font-bold text-[#1C140D]">
              {modalTitle}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={ui.postcardCloseAria}
            className="paper-icon-btn size-10"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="mx-auto aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-2xl border border-[#DFD2B8] bg-[#FAF6EE] shadow-[0_3px_0_#CBB896,0_16px_30px_-18px_rgba(60,36,14,0.5)]">
            {!isReady ? (
              <div
                role="status"
                aria-live="polite"
                className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#5B4A3A]"
              >
                <Loader2 className="size-7 animate-spin text-[#C93B2B]" aria-hidden="true" />
                <span className="text-xs font-semibold">{ui.postcardPrinting}</span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={dataUrl} alt={modalTitle} className="h-full w-full object-contain" />
            )}
          </div>

          <p className="mt-3 text-center text-[11px] text-[#5B4A3A]">{ui.postcardIosTip}</p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!isReady}
              onClick={handleShare}
              className="lacquer-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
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
              className="teak-btn inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
            >
              {status === 'downloaded' ? (
                <Check className="size-4 shrink-0 text-[#15803D]" aria-hidden="true" />
              ) : (
                <Download className="size-4 shrink-0 text-[#916033]" aria-hidden="true" />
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
              className="tactile-btn mt-2 min-h-12 w-full gap-1.5 rounded-xl border-[#15803D] border-b-[#14532D] bg-[#15803D] px-3 text-xs font-bold text-white hover:bg-[#166534]"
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
