'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Camera, Download, ExternalLink, RotateCcw } from 'lucide-react';
import './CarpGift.module.css';

export const GIFT_CARD_WIDTH = 720;
export const GIFT_CARD_HEIGHT = 960;
export const GIFT_NAME_MAX = 36;

export type CarpWishId = 'shade' | 'joy' | 'fair';

export interface CarpWishOption {
  id: CarpWishId;
  vi: string;
  en: string;
}

export const CARP_WISHES: readonly CarpWishOption[] = [
  {
    id: 'shade',
    vi: 'Tôi nặn chiếc nón để cá khỏi nắng.',
    en: 'I made a little hat to shade the carp.',
  },
  {
    id: 'joy',
    vi: 'Gửi bạn chú cá chép bột gạo mang niềm vui.',
    en: 'A handmade rice-dough carp to bring you joy.',
  },
  {
    id: 'fair',
    vi: 'Kỷ niệm một lượt nặn tò he ngày hội làng.',
    en: 'A keepsake from sculpting tò he at the fair.',
  },
];

export function formatGiftRecipient(rawName: string, vi: boolean): string {
  // Slice by Unicode code points so emoji/surrogate pairs are never split.
  const cleaned = [...rawName.trim()].slice(0, GIFT_NAME_MAX).join('');
  if (!cleaned) return vi ? 'Tặng bạn' : 'For you';
  return `${vi ? 'Tặng ' : 'For '}${cleaned}`;
}

export function getWishText(wishId: CarpWishId, vi: boolean): string {
  const found = CARP_WISHES.find((w) => w.id === wishId) ?? CARP_WISHES[0];
  return vi ? found.vi : found.en;
}

export function giftRenderKey(src: string, vi: boolean, name: string, wishId: CarpWishId): string {
  return `${vi ? '1' : '0'}|${wishId}|${name}|${src.length}|${src.slice(-24)}`;
}

export function computeGiftImageRect(imgW: number, imgH: number): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  const safeW = imgW > 0 && Number.isFinite(imgW) ? imgW : 1;
  const safeH = imgH > 0 && Number.isFinite(imgH) ? imgH : 1;
  const maxW = 604;
  const maxH = 540;
  const centerX = GIFT_CARD_WIDTH / 2;
  const centerY = 400;
  const scale = Math.min(maxW / safeW, maxH / safeH);
  const w = scale * safeW;
  const h = scale * safeH;
  return { x: centerX - w / 2, y: centerY - h / 2, w, h };
}

export function wrapWishLines(text: string, maxCharsPerLine = 34): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const next = `${current} ${words[i]}`;
    if (next.length <= maxCharsPerLine) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 2);
}

export function renderGiftCardToCanvas(
  card: HTMLCanvasElement,
  image: HTMLImageElement,
  opts: { vi: boolean; name: string; wishId: CarpWishId },
): void {
  card.width = GIFT_CARD_WIDTH;
  card.height = GIFT_CARD_HEIGHT;
  const ctx = card.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.fillStyle = '#ffedc8';
  ctx.fillRect(0, 0, GIFT_CARD_WIDTH, GIFT_CARD_HEIGHT);
  for (const inset of [14, 24]) {
    ctx.strokeStyle = inset === 14 ? '#924424' : '#c38b42';
    ctx.lineWidth = inset === 14 ? 6 : 2;
    ctx.strokeRect(inset, inset, GIFT_CARD_WIDTH - 2 * inset, GIFT_CARD_HEIGHT - 2 * inset);
  }

  // Use system sans/serif fallbacks with crisp Vietnamese combined diacritic kerning.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8e2c16';
  ctx.font = 'bold 42px "Times New Roman", "Segoe UI", serif';
  ctx.fillText(opts.vi ? 'Quà hội làng' : 'A gift from the fair', GIFT_CARD_WIDTH / 2, 92);

  const rect = computeGiftImageRect(image.width, image.height);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 28);
  ctx.clip();
  ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();

  ctx.fillStyle = '#1e5548';
  ctx.font = 'italic bold 40px "Times New Roman", "Segoe UI", serif';
  ctx.fillText(formatGiftRecipient(opts.name, opts.vi), GIFT_CARD_WIDTH / 2, 746, 600);

  const wishLines = wrapWishLines(getWishText(opts.wishId, opts.vi), 34);
  ctx.font = '500 26px "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  wishLines.forEach((line, idx) => {
    const y = wishLines.length === 1 ? 814 : 802 + idx * 36;
    ctx.fillText(line, GIFT_CARD_WIDTH / 2, y, 610);
  });

  ctx.fillStyle = '#8e2c16';
  ctx.font = 'bold 21px "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TÒ HE   ·   VIỆT NAM', GIFT_CARD_WIDTH / 2, 908);
}

async function decodeImageFromUrl(src: string): Promise<HTMLImageElement> {
  if (!src) throw new Error('Empty capture source');
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    if (!image.complete || image.naturalWidth === 0) {
      throw new Error('Image decode failed');
    }
  }
  if (image.naturalWidth === 0) throw new Error('Zero-width image');
  return image;
}

function canvasToPngUrl(canvas: HTMLCanvasElement): Promise<{ url: string; isBlob: boolean }> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob && typeof URL.createObjectURL === 'function') {
          resolve({ url: URL.createObjectURL(blob), isBlob: true });
        } else {
          resolve({ url: canvas.toDataURL('image/png'), isBlob: false });
        }
      }, 'image/png');
    } else {
      resolve({ url: canvas.toDataURL('image/png'), isBlob: false });
    }
  });
}

function triggerAnchorDownload(href: string): void {
  const link = document.createElement('a');
  link.download = 'to-he-ca-chep.png';
  link.href = href;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function CarpGift({ vi, capture }: { vi: boolean; capture: () => string | null }) {
  const wishGroupId = useId();
  const [name, setName] = useState('');
  const [wishId, setWishId] = useState<CarpWishId>('shade');
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const captureRef = useRef(capture);
  const genRef = useRef(0);
  const renderedKeyRef = useRef('');
  const decodedCacheRef = useRef<{ src: string; img: HTMLImageElement } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const revokeTimersRef = useRef<number[]>([]);
  const latestStateRef = useRef({ vi, name, wishId });
  const prevViWishRef = useRef({ vi, wishId });

  useEffect(() => {
    captureRef.current = capture;
  }, [capture]);

  useEffect(() => {
    latestStateRef.current = { vi, name, wishId };
  }, [vi, name, wishId]);

  const setManagedCardUrl = useCallback((nextUrl: string, isBlob: boolean) => {
    const prev = activeBlobUrlRef.current;
    if (prev && prev !== nextUrl) {
      // Delay revoking replaced blob URL so a freshly opened fallback tab finishes loading.
      const timer = window.setTimeout(() => {
        URL.revokeObjectURL(prev);
        revokeTimersRef.current = revokeTimersRef.current.filter((id) => id !== timer);
      }, 15000);
      revokeTimersRef.current.push(timer);
    }
    activeBlobUrlRef.current = isBlob ? nextUrl : null;
    setCardUrl(nextUrl);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const timer of revokeTimersRef.current) window.clearTimeout(timer);
      revokeTimersRef.current = [];
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
    };
  }, []);

  const buildCardFromSource = useCallback(
    async (src: string, nextVi: boolean, nextName: string, nextWishId: CarpWishId) => {
      let image: HTMLImageElement;
      if (decodedCacheRef.current?.src === src) {
        image = decodedCacheRef.current.img;
      } else {
        image = await decodeImageFromUrl(src);
        decodedCacheRef.current = { src, img: image };
      }
      if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
      renderGiftCardToCanvas(canvasRef.current, image, {
        vi: nextVi,
        name: nextName,
        wishId: nextWishId,
      });
      return canvasToPngUrl(canvasRef.current);
    },
    [],
  );

  // Wait two rAFs after mount so step-4 layout resize and golden-hat frame finish painting.
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let cancelled = false;
    const myGen = ++genRef.current;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        void (async () => {
          try {
            const raw = captureRef.current();
            if (!raw) {
              if (!cancelled && mountedRef.current && myGen === genRef.current) setError(true);
              return;
            }
            const latest = latestStateRef.current;
            const built = await buildCardFromSource(raw, latest.vi, latest.name, latest.wishId);
            if (!cancelled && mountedRef.current && myGen === genRef.current) {
              renderedKeyRef.current = giftRenderKey(raw, latest.vi, latest.name, latest.wishId);
              setSnapshotUrl(raw);
              setManagedCardUrl(built.url, built.isBlob);
              setError(false);
            } else if (built.isBlob) {
              URL.revokeObjectURL(built.url);
            }
          } catch {
            if (!cancelled && mountedRef.current && myGen === genRef.current) setError(true);
          }
        })();
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [buildCardFromSource, setManagedCardUrl]);

  // Wish & language changes re-render immediately (0ms); name typing debounces lightly (60ms).
  useEffect(() => {
    if (!snapshotUrl) return;
    const targetKey = giftRenderKey(snapshotUrl, vi, name, wishId);
    const instant = prevViWishRef.current.vi !== vi || prevViWishRef.current.wishId !== wishId;
    prevViWishRef.current = { vi, wishId };
    if (targetKey === renderedKeyRef.current) return;

    let cancelled = false;
    const myGen = ++genRef.current;
    const run = () => {
      void (async () => {
        try {
          const built = await buildCardFromSource(snapshotUrl, vi, name, wishId);
          if (!cancelled && mountedRef.current && myGen === genRef.current) {
            renderedKeyRef.current = targetKey;
            setManagedCardUrl(built.url, built.isBlob);
            setError(false);
          } else if (built.isBlob) {
            URL.revokeObjectURL(built.url);
          }
        } catch {
          if (!cancelled && mountedRef.current && myGen === genRef.current) setError(true);
        }
      })();
    };

    if (instant) {
      run();
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setTimeout(run, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [buildCardFromSource, name, setManagedCardUrl, snapshotUrl, vi, wishId]);

  async function handleRetake() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(false);
    const myGen = ++genRef.current;
    try {
      const raw = captureRef.current();
      if (!raw) {
        if (mountedRef.current && myGen === genRef.current) setError(true);
        return;
      }
      const latest = latestStateRef.current;
      const built = await buildCardFromSource(raw, latest.vi, latest.name, latest.wishId);
      if (mountedRef.current && myGen === genRef.current) {
        renderedKeyRef.current = giftRenderKey(raw, latest.vi, latest.name, latest.wishId);
        setSnapshotUrl(raw);
        setManagedCardUrl(built.url, built.isBlob);
      } else if (built.isBlob) {
        URL.revokeObjectURL(built.url);
      }
    } catch {
      if (mountedRef.current && myGen === genRef.current) setError(true);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  }

  async function handleDownload() {
    if (busyRef.current) return;
    const latest = latestStateRef.current;
    if (
      snapshotUrl &&
      cardUrl &&
      renderedKeyRef.current === giftRenderKey(snapshotUrl, latest.vi, latest.name, latest.wishId)
    ) {
      triggerAnchorDownload(cardUrl);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(false);
    const myGen = ++genRef.current;
    try {
      const src = snapshotUrl ?? captureRef.current();
      if (!src) {
        if (mountedRef.current && myGen === genRef.current) setError(true);
        return;
      }
      const built = await buildCardFromSource(src, latest.vi, latest.name, latest.wishId);
      if (mountedRef.current && myGen === genRef.current) {
        renderedKeyRef.current = giftRenderKey(src, latest.vi, latest.name, latest.wishId);
        setSnapshotUrl(src);
        setManagedCardUrl(built.url, built.isBlob);
      }
      triggerAnchorDownload(built.url);
    } catch {
      if (mountedRef.current && myGen === genRef.current) setError(true);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  }

  return (
    <div className="carp-gift">
      <label className="carp-gift-field">
        {vi ? 'Bạn tặng cá cho ai? (không bắt buộc)' : 'Who is your carp for? (optional)'}
        <input
          type="text"
          data-gift-input="name"
          className="carp-gift-input"
          value={name}
          maxLength={GIFT_NAME_MAX}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={vi ? 'Tên người nhận' : 'Recipient’s name'}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <fieldset className="carp-gift-wishes">
        <legend className="carp-gift-wish-legend">
          {vi ? 'Chọn lời chúc ngắn' : 'Choose a short wish'}
        </legend>
        {CARP_WISHES.map((wish) => (
          <label key={wish.id} className="carp-gift-wish">
            <input
              type="radio"
              className="carp-gift-radio"
              name={`carp-wish-${wishGroupId}`}
              value={wish.id}
              checked={wishId === wish.id}
              onChange={() => setWishId(wish.id)}
            />
            <span>{vi ? wish.vi : wish.en}</span>
          </label>
        ))}
      </fieldset>

      <div className="carp-gift-preview-wrap">
        <div className="carp-gift-preview">
          {cardUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              className="carp-gift-preview-img"
              src={cardUrl}
              alt={vi ? 'Xem trước thiệp cá chép tò he' : 'Preview of the tò he carp gift card'}
              width={GIFT_CARD_WIDTH}
              height={GIFT_CARD_HEIGHT}
            />
          ) : (
            <div className="carp-gift-placeholder" role="status" aria-live="polite">
              {error
                ? vi
                  ? 'Chưa chụp được hình cá từ bàn 3D.'
                  : 'Could not capture the carp from the 3D bench.'
                : vi
                  ? 'Đang chuẩn bị xem trước thiệp…'
                  : 'Preparing card preview…'}
            </div>
          )}
        </div>
        <p className="carp-gift-privacy">
          {vi
            ? 'Tên chỉ nằm trên máy bạn, không đưa vào QR hay gửi đi.'
            : 'Names stay on this device and are never added to QR codes or sent online.'}
        </p>
      </div>

      <div className="carp-gift-actions">
        <button
          type="button"
          className="carp-gift-btn-primary"
          data-gift-action="download"
          aria-busy={busy}
          disabled={busy}
          onClick={() => void handleDownload()}
        >
          <Download size={18} aria-hidden="true" />
          {vi ? 'Tải thiệp PNG' : 'Download PNG'}
        </button>

        <button
          type="button"
          className="carp-gift-btn-secondary"
          data-gift-action="retake"
          aria-busy={busy}
          disabled={busy}
          onClick={() => void handleRetake()}
        >
          <Camera size={18} aria-hidden="true" />
          {vi ? 'Chụp góc mới' : 'Retake angle'}
        </button>

        {cardUrl && (
          <a
            className="carp-gift-open-link"
            href={cardUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={18} aria-hidden="true" />
            {vi ? 'Mở ảnh để lưu (nếu tải bị chặn)' : 'Open image to save'}
          </a>
        )}
      </div>

      {error && (
        <div className="carp-gift-alert" role="alert">
          <span>
            {vi
              ? 'Chưa chụp được thiệp từ bàn 3D. Kiểm tra hình cá rồi thử lại nhé.'
              : 'Could not capture the card from the 3D bench. Check your carp and try again.'}
          </span>
          <button
            type="button"
            className="carp-gift-btn-secondary"
            aria-busy={busy}
            disabled={busy}
            onClick={() => void handleRetake()}
          >
            <RotateCcw size={16} aria-hidden="true" />
            {vi ? 'Thử lại' : 'Try again'}
          </button>
        </div>
      )}
    </div>
  );
}
