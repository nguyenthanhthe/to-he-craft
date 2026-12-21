/**
 * Deterministic Bilingual PNG Souvenir Postcard Generator (`1080x1350`).
 * Awaits `document.fonts.ready` before drawing so Fraunces / Plus Jakarta Sans / JetBrains Mono
 * render crisply with 100% same-origin Canvas art (zero CORS taint).
 */
import { encode } from 'uqr';
import type { FigurineDNA } from './figurineDna';
import { renderBambooTrayBackdrop, renderFigurine } from './figurineRenderer';
import { getPigmentMeta, mixPigments } from './pigmentRecipes';
import {
  ensureFigurineSpritesReady,
  renderIllustratedFigurine,
  renderIllustratedWorkbench,
} from '@/game/engine/claySpriteRenderer';
import { renderToHe3DSnapshot } from '@/game/engine/tohe3d/ToHe3DScene';
import { GAME_LANG_PROFILES, getMixedWord, type GameLangId } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { GlossLang } from '@/game/store/game-ui-store';
import { buildFigurineShareUrl } from '@/lib/routes';
import { SITE_CONFIG } from '@/lib/siteConfig';

export interface PostcardPayload {
  dna: FigurineDNA;
  titleVi: string;
  titleEn: string;
  nativeLine: string;
  romanization: string;
  glossVi: string;
  glossEn: string;
  culturalNote?: string;
  /** Legacy bilingual switch (kept for backward compatibility when `lang` is absent). */
  locale: 'vi' | 'en';
  /** Single game language: when set, every postcard label renders in this language. */
  lang?: GameLangId;
  /** Gloss line under the greeting: 'off' (default) shows only native text + romanization. */
  glossLang?: GlossLang;
  /** Optional custom origin for QR deep link (defaults to window.location.origin or SITE_CONFIG.url). */
  shareOrigin?: string;
}

/** Localized share-sheet copy ("My handcrafted Tò He Craft figurine!"). */
export const SHARE_TEXT: Record<GameLangId, string> = {
  en: 'My handcrafted Tò He Craft figurine!',
  kr: 'Tò He Craft에서 직접 빚은 나만의 또헤!',
  jp: 'Tò He Craftで手作りしたトーヘ！',
  fr: 'Mon Tò He fait main avec Tò He Craft !',
  cn: '我在 Tò He Craft 亲手捏的面人！',
  ru: 'Мой Tò He ручной работы в Tò He Craft!',
  vi: 'Tò He mình tự tay nặn tại Tò He Craft!',
};

/** QR version 10 has 57×57 modules; with border: 1 that is 59×59. */
export const MAX_POSTCARD_QR_SIZE = 59;

/**
 * Build a scan-friendly `uqr` QR matrix for a figurine deep link.
 * Automatically trims optional `grooves` if the full URL exceeds the QR version 10 module budget.
 */
export function buildPostcardQrData(
  dna: FigurineDNA,
  lang: GameLangId,
  origin: string = SITE_CONFIG.url,
): { url: string; size: number; data: boolean[][]; trimmedGrooves: boolean } {
  const fullUrl = buildFigurineShareUrl(origin, dna, lang);
  const fullQr = encode(fullUrl, { border: 1, ecc: 'M' });
  if (fullQr.size <= MAX_POSTCARD_QR_SIZE) {
    return { url: fullUrl, size: fullQr.size, data: fullQr.data, trimmedGrooves: false };
  }

  const trimmedUrl = buildFigurineShareUrl(origin, dna, lang, { trimGrooves: true });
  const trimmedQrM = encode(trimmedUrl, { border: 1, ecc: 'M' });
  if (trimmedQrM.size <= MAX_POSTCARD_QR_SIZE) {
    return { url: trimmedUrl, size: trimmedQrM.size, data: trimmedQrM.data, trimmedGrooves: true };
  }

  const trimmedQrL = encode(trimmedUrl, { border: 1, ecc: 'L' });
  return { url: trimmedUrl, size: trimmedQrL.size, data: trimmedQrL.data, trimmedGrooves: true };
}

interface PostcardLabels {
  eyebrow: string;
  title: string;
  subtitle: string;
  swatches: [string, string, string];
  gloss: string;
  footer: string;
}

function resolvePostcardLabels(payload: PostcardPayload): PostcardLabels {
  const { dna } = payload;
  const p1 = getPigmentMeta(dna.p1);
  const p2 = getPigmentMeta(dna.p2);
  const blend = mixPigments(dna.p1, dna.p2, 1);

  if (!payload.lang) {
    const vi = payload.locale === 'vi';
    return {
      eyebrow: vi ? 'TÒ HE CRAFT · NGHỆ THUẬT DÂN GIAN' : 'TÒ HE CRAFT · VIETNAMESE FOLK ART',
      title: vi ? payload.titleVi : payload.titleEn,
      subtitle: vi ? payload.titleEn : payload.titleVi,
      swatches: vi
        ? [p1.nameVi, p2.nameVi, blend.nameVi]
        : [p1.nameEn, p2.nameEn, blend.nameEn],
      gloss: vi ? `${payload.glossVi} · ${payload.glossEn}` : payload.glossEn,
      footer: payload.culturalNote
        ? `${payload.culturalNote} · tohe-ulis.pages.dev`
        : vi
          ? 'tohe-ulis.pages.dev · Tò He Craft — Nghệ Thuật Nặn Tò He Dân Gian'
          : 'tohe-ulis.pages.dev · Tò He Craft — Vietnamese Folk Clay Art',
    };
  }

  const lang = payload.lang;
  const glossLang: GlossLang = payload.glossLang ?? 'off';
  const ui = getUiStrings(lang);
  const ui6 = getUiStringsV6(lang);
  const prof = GAME_LANG_PROFILES[lang];
  const base = prof.bases[dna.baseId];
  const acc = dna.accId !== 'none' ? prof.accessories[dna.accId] : null;
  const mixed = getMixedWord(lang, dna.p1, dna.p2);

  const subtitle =
    glossLang === 'vi' && lang !== 'vi'
      ? payload.titleVi
      : glossLang === 'en' && lang !== 'en'
        ? payload.titleEn
        : payload.culturalNote ?? '';

  return {
    eyebrow: ui.villageEyebrow.toLocaleUpperCase(),
    title: acc ? `${base.native} · ${acc.native}` : base.native,
    subtitle,
    swatches: [prof.dyes[dna.p1].native, prof.dyes[dna.p2].native, mixed.native],
    gloss:
      glossLang === 'vi' && lang !== 'vi'
        ? payload.glossVi
        : glossLang === 'en' && lang !== 'en'
          ? payload.glossEn
          : '',
    footer: `tohe-ulis.pages.dev · ${ui6.heritageFootnote}`,
  };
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

  ctx.strokeStyle = '#C93B2B';
  ctx.fillStyle = 'rgba(201, 59, 43, 0.08)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 12);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(201, 59, 43, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-size * 0.42, -size * 0.42, size * 0.84, size * 0.84, 8);
  ctx.stroke();

  ctx.fillStyle = '#C93B2B';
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

  const labels = resolvePostcardLabels(payload);

  // 1. Warm handmade Dó paper outer card
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Honey bamboo frame
  ctx.strokeStyle = '#D7A764';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(38, 38, CARD_W - 76, CARD_H - 76, 32);
  ctx.stroke();

  // Top editorial eyebrow strip
  ctx.fillStyle = '#B22F21';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(labels.eyebrow, 78, 98, CARD_W - 360);

  const activeLang: GameLangId = payload.lang ?? (payload.locale === 'vi' ? 'vi' : payload.dna.lang);
  const activeProfile = GAME_LANG_PROFILES[activeLang] ?? GAME_LANG_PROFILES.en;
  const ui6 = getUiStringsV6(activeLang);

  ctx.fillStyle = '#5B4A3A';
  ctx.textAlign = 'right';
  ctx.fillText(`${activeProfile.nameNative.toLocaleUpperCase()} · ${activeProfile.code}`, CARD_W - 78, 98);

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
    const snap3d = renderToHe3DSnapshot(payload.dna, { size: 720, timeOfDay: 'morning', yaw: 0.14 });
    if (snap3d) {
      const coverScale = Math.max(stageW / snap3d.width, stageH / snap3d.height);
      const dw = snap3d.width * coverScale;
      const dh = snap3d.height * coverScale;
      ctx.drawImage(snap3d, (stageW - dw) * 0.5, (stageH - dh) * 0.5, dw, dh);
    } else {
      renderIllustratedWorkbench(ctx, stageW, stageH, 0);
      renderIllustratedFigurine(
        ctx,
        payload.dna,
        { x: 30, y: 12, w: stageW - 60, h: stageH - 24 },
        { timeSec: 0.4, whistlePulse: 0 },
      );
    }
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

  ctx.strokeStyle = '#DFD2B8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(stageX, stageY, stageW, stageH, 28);
  ctx.stroke();

  // Red artist chop seal anchored on lower-right corner of bamboo frame
  drawFolkSeal(ctx, stageX + stageW - 92, stageY + stageH - 86, 126);

  // 3. Natural botanical pigment swatches & title
  const p1 = getPigmentMeta(payload.dna.p1);
  const p2 = getPigmentMeta(payload.dna.p2);
  const blend = mixPigments(payload.dna.p1, payload.dna.p2, 1);

  const infoY = 895;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1C140D';
  ctx.font = '700 46px "Fraunces", Georgia, serif';
  ctx.fillText(labels.title, 78, infoY, CARD_W - 156);

  ctx.fillStyle = '#5B4A3A';
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(labels.subtitle, 78, infoY + 38, CARD_W - 156);

  // Swatch pills (p1 + p2 -> blend), auto-sizing font if 3 labels are wide
  const swatchY = infoY + 88;
  const dots: Array<{ hex: string; label: string }> = [
    { hex: p1.hex, label: labels.swatches[0] },
    { hex: p2.hex, label: labels.swatches[1] },
    { hex: blend.hex, label: labels.swatches[2] },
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
    ctx.strokeStyle = 'rgba(28, 20, 13, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#3F3024';
    ctx.font = `600 ${swatchFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(d.label, cursorX + 38, swatchY + 6);
    const labelW = ctx.measureText(d.label).width;
    cursorX += 52 + labelW;
    if (i < dots.length - 1) {
      ctx.fillStyle = '#A8916F';
      ctx.fillText(i === 0 ? '+' : '→', cursorX - 5, swatchY + 6);
      cursorX += 24;
    }
  }

  // 4. Bilingual greeting keepsake panel + scannable QR remix badge
  const quoteY = 1008;
  const quoteH = 248;
  const textX = 118;
  const qrBoxSize = 166;
  const qrBoxX = CARD_W - 76 - 24 - qrBoxSize;
  const qrBoxY = quoteY + 24;
  const textMaxW = qrBoxX - textX - 24;

  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(76, quoteY, CARD_W - 152, quoteH, 24);
  ctx.fill();
  ctx.strokeStyle = '#DFD2B8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vermilion artisan book-spine bar along left inner margin of speech card
  ctx.fillStyle = '#C93B2B';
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
  const gloss = labels.gloss;
  const isDense = nativeLines.length >= 2 || romLines.length >= 2;
  if (isDense) {
    glossFontPx = 22;
    glossLineH = 29;
  }
  ctx.font = `500 ${glossFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const glossLines = gloss ? wrapCanvasText(ctx, gloss, textMaxW, 2) : [];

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

  ctx.fillStyle = '#1C140D';
  ctx.font = `700 ${nativeFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  nativeLines.forEach((line, idx) => {
    ctx.fillText(line, textX, cursorY + idx * nativeLineH);
  });
  cursorY += nativeLines.length * nativeLineH;

  if (romLines.length > 0) {
    cursorY += gapAfterNative;
    ctx.fillStyle = '#916033';
    ctx.font = `600 ${romFontPx}px "JetBrains Mono", ui-monospace, monospace`;
    romLines.forEach((line, idx) => {
      ctx.fillText(line, textX, cursorY + idx * romLineH);
    });
    cursorY += romLines.length * romLineH + gapAfterRom;
  } else {
    cursorY += gapAfterNative;
  }

  ctx.fillStyle = '#5B4A3A';
  ctx.font = `500 ${glossFontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  glossLines.forEach((line, idx) => {
    ctx.fillText(line, textX, cursorY + idx * glossLineH);
  });

  // Draw scannable uqr QR code on right side of keepsake panel
  const shareOrigin =
    payload.shareOrigin ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : SITE_CONFIG.url);
  const qrMatrix = buildPostcardQrData(payload.dna, activeLang, shareOrigin);
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DFD2B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 14);
  ctx.fill();
  ctx.stroke();

  const qrPad = 10;
  const qrInner = qrBoxSize - qrPad * 2;
  const cell = qrInner / qrMatrix.size;
  ctx.fillStyle = '#1C140D';
  for (let row = 0; row < qrMatrix.size; row += 1) {
    for (let col = 0; col < qrMatrix.size; col += 1) {
      if (qrMatrix.data[row][col]) {
        ctx.fillRect(
          qrBoxX + qrPad + col * cell,
          qrBoxY + qrPad + row * cell,
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }
  ctx.fillStyle = '#7A5428';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(ui6.postcardScanToRemix, qrBoxX + qrBoxSize * 0.5, qrBoxY + qrBoxSize + 10, qrBoxSize + 16);
  ctx.restore();

  // Reset baseline before footer colophon
  ctx.textBaseline = 'alphabetic';

  // Footer colophon (optionally includes Cultural Bridge title)
  ctx.fillStyle = '#7A5428';
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(labels.footer, CARD_W / 2, CARD_H - 64, CARD_W - 140);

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
  lang: GameLangId = 'en',
  shareUrl?: string,
): Promise<'shared' | 'downloaded' | 'fallback'> {
  if (typeof navigator !== 'undefined' && blob && typeof File !== 'undefined') {
    const file = new File([blob], filename, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data: ShareData) => boolean;
    };
    const baseText = SHARE_TEXT[lang] ?? SHARE_TEXT.en;
    const textWithUrl = shareUrl ? `${baseText}\n${shareUrl}` : baseText;
    if (typeof nav.share === 'function') {
      const payloadWithUrl: ShareData = shareUrl
        ? { files: [file], title: 'Tò He Craft', text: textWithUrl, url: shareUrl }
        : { files: [file], title: 'Tò He Craft', text: baseText };
      const payloadFilesOnly: ShareData = {
        files: [file],
        title: 'Tò He Craft',
        text: textWithUrl,
      };
      const chosenPayload =
        !nav.canShare || nav.canShare(payloadWithUrl)
          ? payloadWithUrl
          : nav.canShare(payloadFilesOnly)
            ? payloadFilesOnly
            : null;
      if (chosenPayload) {
        try {
          await nav.share(chosenPayload);
          return 'shared';
        } catch (err) {
          // User cancel or unsupported share target falls through to download
          if (err instanceof DOMException && err.name === 'AbortError') {
            return 'fallback';
          }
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
