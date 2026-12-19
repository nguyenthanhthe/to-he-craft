/**
 * Deterministic Bilingual PNG Souvenir Postcard Generator (`1080x1350`).
 * Awaits `document.fonts.ready` before drawing so Fraunces / Plus Jakarta Sans / JetBrains Mono
 * render crisply with 100% same-origin Canvas art (zero CORS taint).
 */
import type { FigurineDNA } from './figurineDna';
import { renderBambooTrayBackdrop, renderFigurine } from './figurineRenderer';
import { getPigmentMeta, mixPigments } from './pigmentRecipes';
import {
  ensureFigurineSpritesReady,
  renderIllustratedFigurine,
  renderIllustratedWorkbench,
} from '@/game/engine/claySpriteRenderer';

export interface PostcardPayload {
  dna: FigurineDNA;
  titleVi: string;
  titleEn: string;
  nativeLine: string;
  romanization: string;
  glossVi: string;
  glossEn: string;
  culturalNote?: string;
  locale: 'vi' | 'en';
}

const CARD_W = 1080;
const CARD_H = 1350;

function truncateWithEllipsis(
  measure: (s: string) => number,
  text: string,
  maxWidth: number,
): string {
  const ellipsis = '…';
  const chars = Array.from(text.trimEnd());
  while (chars.length > 1 && measure(chars.join('').trimEnd() + ellipsis) > maxWidth) {
    chars.pop();
  }
  return chars.join('').trimEnd() + ellipsis;
}

/**
 * Pure line-wrapper supporting both space-delimited scripts (EN/FR/RU/VI)
 * and spaceless CJK scripts (CN/JP/KR), preserving all fitting words on the final line
 * and adding an ellipsis only when overflow truly occurs.
 */
export function wrapTextByWidth(
  text: string,
  maxWidth: number,
  maxLines: number,
  measure: (s: string) => number,
): string[] {
  const trimmed = text.trim();
  if (!trimmed || maxLines <= 0) return [];

  // Tokenize into words + CJK/long-token chunks so both Latin and CJK wrap naturally.
  const rawUnits = trimmed.split(/(\s+)/).filter((t) => t.length > 0);
  const tokens: string[] = [];
  for (const unit of rawUnits) {
    if (/^\s+$/.test(unit)) {
      tokens.push(' ');
    } else if (measure(unit) <= maxWidth) {
      tokens.push(unit);
    } else {
      // Break spaceless CJK phrases or very long tokens by Unicode code point.
      for (const ch of Array.from(unit)) {
        tokens.push(ch);
      }
    }
  }

  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === ' ' && current.length === 0) continue;

    const candidate = current + tok;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
    } else if (lines.length < maxLines - 1) {
      lines.push(current.trimEnd());
      current = tok === ' ' ? '' : tok;
    } else {
      truncated = true;
      break;
    }
  }

  if (current.trim().length > 0) {
    lines.push(current.trimEnd());
  }

  if (truncated && lines.length > 0) {
    const lastIdx = lines.length - 1;
    lines[lastIdx] = truncateWithEllipsis(measure, lines[lastIdx], maxWidth);
  }

  return lines.slice(0, maxLines);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  return wrapTextByWidth(text, maxWidth, maxLines, (s) => ctx.measureText(s).width);
}

function drawFolkSeal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.08);

  ctx.strokeStyle = '#E11D48';
  ctx.fillStyle = 'rgba(225, 29, 72, 0.08)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 12);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-size * 0.42, -size * 0.42, size * 0.84, size * 0.84, 8);
  ctx.stroke();

  ctx.fillStyle = '#E11D48';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px "Fraunces", Georgia, serif';
  ctx.fillText('TÒ HE', 0, -14);
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('CRAFT', 0, 16);
  ctx.restore();
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return null;
    const binary = atob(dataUrl.slice(commaIdx + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: 'image/png' });
  } catch {
    return null;
  }
}

export async function renderPostcardImage(
  payload: PostcardPayload,
): Promise<{ blob: Blob | null; dataUrl: string }> {
  if (typeof document === 'undefined') {
    return { blob: null, dataUrl: '' };
  }

  // Wait for Next.js Google fonts with a bounded 1.2s cap so offline / slow venue Wi-Fi never hangs export.
  if ('fonts' in document && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 1200);
        }),
      ]);
    } catch {
      // Proceed gracefully if font API rejects in headless/restricted contexts.
    }
  }

  // Ensure Nano Banana clay body, clay prop & workbench WebP sprites are decoded before drawing.
  await ensureFigurineSpritesReady(payload.dna, 1200);

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { blob: null, dataUrl: '' };

  // 1. Warm handmade Dó paper outer card
  ctx.fillStyle = '#FBF2DE';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Lacquer & Gold heritage frame
  ctx.strokeStyle = '#C89F65';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(38, 38, CARD_W - 76, CARD_H - 76, 32);
  ctx.stroke();

  // Top editorial eyebrow strip
  ctx.fillStyle = '#B22F21';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    payload.locale === 'vi' ? 'TÒ HE CRAFT · NGHỆ THUẬT DÂN GIAN' : 'TÒ HE CRAFT · VIETNAMESE FOLK ART',
    78,
    98,
  );

  ctx.fillStyle = '#6E4B23';
  ctx.textAlign = 'right';
  ctx.fillText(`LANG · ${payload.dna.lang.toUpperCase()}`, CARD_W - 78, 98);

  // 2. Woven bamboo showcase window
  const stageX = 76;
  const stageY = 128;
  const stageW = CARD_W - 152;
  const stageH = 710;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(stageX, stageY, stageW, stageH, 28);
  ctx.clip();
  ctx.translate(stageX, stageY);
  try {
    renderIllustratedWorkbench(ctx, stageW, stageH, 0);
    renderIllustratedFigurine(
      ctx,
      payload.dna,
      { x: 30, y: 12, w: stageW - 60, h: stageH - 24 },
      { timeSec: 0.4, whistlePulse: 0 },
    );
  } catch {
    renderBambooTrayBackdrop(ctx, stageW, stageH, 0.5);
    renderFigurine(
      ctx,
      payload.dna,
      { x: 40, y: 20, w: stageW - 80, h: stageH - 30 },
      { timeSec: 0.4, whistlePulse: 0 },
    );
  }
  ctx.restore();

  ctx.strokeStyle = '#D8CEB8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(stageX, stageY, stageW, stageH, 28);
  ctx.stroke();

  // Red artist chop seal anchored on lower-right corner of bamboo frame
  drawFolkSeal(ctx, stageX + stageW - 92, stageY + stageH - 86, 126);

  // 3. Natural Folk Clay pigment swatches & title
  const p1 = getPigmentMeta(payload.dna.p1);
  const p2 = getPigmentMeta(payload.dna.p2);
  const blend = mixPigments(payload.dna.p1, payload.dna.p2, 1);

  const infoY = 895;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 46px "Fraunces", Georgia, serif';
  ctx.fillText(
    payload.locale === 'vi' ? payload.titleVi : payload.titleEn,
    78,
    infoY,
  );

  ctx.fillStyle = '#475569';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    payload.locale === 'vi' ? payload.titleEn : payload.titleVi,
    78,
    infoY + 38,
  );

  // Swatch pills (p1 + p2 -> blend), auto-sizing font if 3 labels are wide
  const swatchY = infoY + 88;
  const dots: Array<{ hex: string; label: string }> = [
    { hex: p1.hex, label: payload.locale === 'vi' ? p1.nameVi : p1.nameEn },
    { hex: p2.hex, label: payload.locale === 'vi' ? p2.nameVi : p2.nameEn },
    { hex: blend.hex, label: payload.locale === 'vi' ? blend.nameVi : blend.nameEn },
  ];
  let swatchFontPx = 20;
  ctx.font = `600 ${swatchFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const estTotalW = dots.reduce(
    (sum, d, idx) => sum + 58 + ctx.measureText(d.label).width + (idx < dots.length - 1 ? 26 : 0),
    0,
  );
  if (estTotalW > CARD_W - 156) {
    swatchFontPx = 17;
    ctx.font = `600 ${swatchFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  }
  let cursorX = 78;
  for (let i = 0; i < dots.length; i += 1) {
    const d = dots[i];
    ctx.beginPath();
    ctx.arc(cursorX + 15, swatchY, 14, 0, Math.PI * 2);
    ctx.fillStyle = d.hex;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = `600 ${swatchFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(d.label, cursorX + 38, swatchY + 6);
    const labelW = ctx.measureText(d.label).width;
    cursorX += 52 + labelW;
    if (i < dots.length - 1) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(i === 0 ? '+' : '→', cursorX - 5, swatchY + 6);
      cursorX += 24;
    }
  }

  // 4. Bilingual greeting keepsake panel (generous, vertically balanced mobile-legible typography)
  const quoteY = 1008;
  const quoteH = 248;
  const textX = 118;
  const textMaxW = CARD_W - 226;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(76, quoteY, CARD_W - 152, quoteH, 24);
  ctx.fill();
  ctx.strokeStyle = '#E2DFD5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle crimson artisan book-spine bar along left inner margin of speech card
  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.roundRect(96, quoteY + 26, 6, quoteH - 52, 3);
  ctx.fill();

  // Measure lines first so the entire bilingual quote block centers cleanly inside the card
  // without truncating long honorific Romanizations (JP/KR/CN/RU/FR/EN) or leaving empty gaps.
  const quotedNative = `“${payload.nativeLine}”`;
  let nativeFontPx = 40;
  let nativeLineH = 49;
  ctx.font = `700 ${nativeFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  let nativeLines = wrapCanvasText(ctx, quotedNative, textMaxW, 2);
  if (nativeLines.length >= 2) {
    nativeFontPx = 34;
    nativeLineH = 42;
    ctx.font = `700 ${nativeFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
    nativeLines = wrapCanvasText(ctx, quotedNative, textMaxW, 2);
  }

  let romFontPx = 24;
  let romLineH = 31;
  let romLines: string[] = [];
  if (payload.romanization) {
    ctx.font = `600 ${romFontPx}px "JetBrains Mono", ui-monospace, monospace`;
    if (ctx.measureText(payload.romanization).width <= textMaxW) {
      romLines = [payload.romanization];
    } else {
      romFontPx = 21;
      romLineH = 27;
      ctx.font = `600 ${romFontPx}px "JetBrains Mono", ui-monospace, monospace`;
      romLines = wrapCanvasText(ctx, payload.romanization, textMaxW, 2);
    }
  }

  let glossFontPx = 25;
  let glossLineH = 33;
  const gloss = payload.locale === 'vi'
    ? `${payload.glossVi} · ${payload.glossEn}`
    : payload.glossEn;
  const isDense = nativeLines.length >= 2 || romLines.length >= 2;
  if (isDense) {
    glossFontPx = 22;
    glossLineH = 29;
  }
  ctx.font = `500 ${glossFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const glossLines = wrapCanvasText(ctx, gloss, textMaxW, 2);

  const gapAfterNative = romLines.length > 0 ? (isDense ? 10 : 14) : 16;
  const gapAfterRom = romLines.length > 0 ? (isDense ? 9 : 12) : 0;
  const totalTextH =
    nativeLines.length * nativeLineH +
    (romLines.length > 0 ? gapAfterNative + romLines.length * romLineH : 0) +
    (glossLines.length > 0
      ? (romLines.length > 0 ? gapAfterRom : gapAfterNative) + glossLines.length * glossLineH
      : 0);

  let cursorY = quoteY + Math.max(18, Math.round((quoteH - totalTextH) * 0.5));
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${nativeFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  nativeLines.forEach((line, idx) => {
    ctx.fillText(line, textX, cursorY + idx * nativeLineH);
  });
  cursorY += nativeLines.length * nativeLineH;

  if (romLines.length > 0) {
    cursorY += gapAfterNative;
    ctx.fillStyle = '#1D4ED8';
    ctx.font = `600 ${romFontPx}px "JetBrains Mono", ui-monospace, monospace`;
    romLines.forEach((line, idx) => {
      ctx.fillText(line, textX, cursorY + idx * romLineH);
    });
    cursorY += romLines.length * romLineH + gapAfterRom;
  } else {
    cursorY += gapAfterNative;
  }

  ctx.fillStyle = '#475569';
  ctx.font = `500 ${glossFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  glossLines.forEach((line, idx) => {
    ctx.fillText(line, textX, cursorY + idx * glossLineH);
  });

  // Reset baseline before footer colophon
  ctx.textBaseline = 'alphabetic';

  // Footer colophon (optionally includes Cultural Bridge title)
  ctx.fillStyle = '#7A5428';
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  const footerLine = payload.culturalNote
    ? `${payload.culturalNote} · tohe-ulis.pages.dev`
    : payload.locale === 'vi'
      ? 'tohe-ulis.pages.dev · Tò He Craft — Nghệ Thuật Nặn Tò He Dân Gian'
      : 'tohe-ulis.pages.dev · Tò He Craft — Vietnamese Folk Clay Art';
  ctx.fillText(footerLine, CARD_W / 2, CARD_H - 64, CARD_W - 140);

  const dataUrl = canvas.toDataURL('image/png');
  // Race toBlob against a 1.2s timeout and fall back to direct base64->Blob decoding so constrained
  // mobile WebViews or busy software compositors never stall the postcard modal on the loading spinner.
  const blob =
    (await new Promise<Blob | null>((resolve) => {
      let settled = false;
      const done = (b: Blob | null) => {
        if (settled) return;
        settled = true;
        resolve(b);
      };
      const timer = window.setTimeout(() => done(null), 1200);
      try {
        canvas.toBlob((b) => {
          window.clearTimeout(timer);
          done(b);
        }, 'image/png');
      } catch {
        window.clearTimeout(timer);
        done(null);
      }
    })) ?? dataUrlToBlob(dataUrl);

  return { blob, dataUrl };
}

/**
 * Deliver postcard via Web Share API (iOS Photos / Android Share Sheet) when available,
 * falling back to direct PNG download or inline press-and-hold preview.
 */
export async function shareOrDownloadPostcard(
  blob: Blob | null,
  dataUrl: string,
  filename: string,
): Promise<'shared' | 'downloaded' | 'fallback'> {
  if (typeof navigator !== 'undefined' && blob && typeof File !== 'undefined') {
    const file = new File([blob], filename, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data: { files?: File[] }) => boolean;
    };
    if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
      try {
        await nav.share({
          files: [file],
          title: 'Global Tò He Atelier',
          text: 'My handcrafted Folk Clay Tò He figurine from Festival!',
        });
        return 'shared';
      } catch (err) {
        // User cancel or unsupported share target falls through to download
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'fallback';
        }
      }
    }
  }

  if (typeof document !== 'undefined' && dataUrl) {
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return 'downloaded';
    } catch {
      return 'fallback';
    }
  }

  return 'fallback';
}
