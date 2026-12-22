/**
 * Pure Spotlight Walkthrough step definitions, hydration gating, and viewport-safe
 * callout placement math for Global Tò He Atelier.
 * Zero React/DOM dependencies so Node unit tests verify all edge cases deterministically.
 */

export type SpotlightAnchorId =
  | 'guest-ticket'
  | 'clay-bench'
  | 'craft-tray'
  | 'top-tools';

export interface SpotlightStepDef {
  id: SpotlightAnchorId;
  topicVi: string;
  topicEn: string;
  badgeVi: string;
  badgeEn: string;
  titleVi: string;
  titleEn: string;
  bodyVi: string;
  bodyEn: string;
}

export const SPOTLIGHT_TOUR_STEPS: readonly SpotlightStepDef[] = [
  {
    id: 'guest-ticket',
    topicVi: 'Đón khách',
    topicEn: 'Meet Guest',
    badgeVi: 'Bước 1 · Đón khách',
    badgeEn: 'Step 1 · Meet Guest',
    titleVi: 'Nghe lời đặt hàng & xem phiếu mẫu',
    titleEn: 'Listen & check the visual order ticket',
    bodyVi:
      'Chạm nút loa để nghe giọng bản ngữ của vị khách, xem khách là bạn cùng tuổi hay thầy cô, và kiểm tra 3 món trên phiếu đặt hàng nhé!',
    bodyEn:
      'Tap the speaker to hear your guest’s native voice, spot Peer vs Elder cues, and check the 3 badges on the visual order ticket!',
  },
  {
    id: 'clay-bench',
    topicVi: 'Bàn nặn Tò He',
    topicEn: 'Craft Bench',
    badgeVi: 'Bước 2 · Bàn nặn Tò He',
    badgeEn: 'Step 2 · Craft Bench',
    titleVi: 'Xoay nhào bột & chạm còi “tò te”',
    titleEn: 'Swirl-knead clay & tap the crimson whistle',
    bodyVi:
      'Mẹt tre thủ công là nơi bạn xoay tròn nhào bột màu, quẹt lược tre khắc hoa văn, và thử chạm còi đất đỏ để nghe tiếng “tò te” vui tai!',
    bodyEn:
      'Swirl on this woven bamboo mat to blend rice dough, swipe bamboo-comb lines, and tap the red clay whistle for a playful “tò te” note!',
  },
  {
    id: 'craft-tray',
    topicVi: 'Khay dụng cụ',
    topicEn: 'Craft Tray',
    badgeVi: 'Bước 3 · Khay dụng cụ',
    badgeEn: 'Step 3 · Craft Tray',
    titleVi: '5 sắc thảo mộc, tạo hình & trao quà',
    titleEn: '5 natural dyes, folk forms & greeting',
    bodyVi:
      'Chọn 2 viên màu từ 5 nguyên liệu thảo mộc, nặn dáng & phụ kiện văn hóa, rồi chọn lời chào lịch sự phù hợp để nhận đủ 3 sao!',
    bodyEn:
      'Mix 2 of the 5 natural plant dyes, pick folk forms & cultural accessories, then choose the polite greeting tier to earn 3 stars!',
  },
  {
    id: 'top-tools',
    topicVi: 'Công cụ nhanh',
    topicEn: 'Quick Tools',
    badgeVi: 'Bước 4 · Công cụ nhanh',
    badgeEn: 'Step 4 · Quick Tools',
    titleVi: 'Đổi ngôn ngữ, Nặn Tự Do & Hộ Chiếu',
    titleEn: 'Switch VI | EN, Free Atelier & Passport',
    bodyVi:
      'Chuyển nhanh VI | EN, thử Xưởng Nặn Tự Do xuất bưu thiếp PNG, mở Hộ Chiếu 6 ngôn ngữ, bật nhạc Đàn Tranh hoặc mở Mẹt Hội Trường QR!',
    bodyEn:
      'Toggle VI | EN anytime, jump into Free Atelier to export PNG postcards, open your 6-language Passport, or launch the Stage QR tray!',
  },
] as const;

/**
 * Dynamically format step badge label using the active 0-based position in the visible tour
 * so replaying in Free Atelier / Stage Express (`1/3`) reads "Bước 1 · Bàn nặn Tò He" instead of "Bước 2".
 */
export function formatSpotlightBadge(
  step: SpotlightStepDef,
  stepIndex: number,
  locale: 'en' | 'kr' | 'jp' | 'fr' | 'cn' | 'ru' | 'vi',
): string {
  const num = Number.isFinite(stepIndex) && stepIndex >= 0 ? Math.floor(stepIndex) + 1 : 1;
  return locale === 'vi' ? `Bước ${num} · ${step.topicVi}` : `Step ${num} · ${step.topicEn}`;
}

export interface AutoOpenSpotlightParams {
  hasHydrated: boolean;
  onboardingSeen: boolean;
  wallCode: string;
  legacyPin: string;
  mode: 'orders' | 'free' | 'stage-express';
}

/**
 * Auto-open walkthrough strictly ONCE on first visit to `/`, after Zustand rehydration,
 * never flashing for returning players and suppressed in `?wall=` Stage Express or `?pin=`.
 */
export function shouldAutoOpenSpotlight(params: AutoOpenSpotlightParams): boolean {
  if (!params.hasHydrated) return false;
  if (params.onboardingSeen) return false;
  if (params.wallCode.trim().length > 0) return false;
  if (params.legacyPin.trim().length > 0) return false;
  if (params.mode !== 'orders') return false;
  return true;
}

/** Filter tour steps to anchors currently present in the DOM (preserves canonical order). */
export function resolveVisibleTourSteps(
  availableAnchors: ReadonlyArray<string>,
): SpotlightStepDef[] {
  const present = new Set(availableAnchors);
  const filtered = SPOTLIGHT_TOUR_STEPS.filter((step) => present.has(step.id));
  return filtered.length > 0 ? filtered : [...SPOTLIGHT_TOUR_STEPS];
}

/** Safe step index clamp supporting back/next navigation and dynamic step counts. */
export function clampSpotlightStepIndex(index: number, totalSteps: number): number {
  if (!Number.isFinite(totalSteps) || totalSteps <= 0) return 0;
  const maxIdx = Math.floor(totalSteps) - 1;
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(maxIdx, Math.floor(index)));
}

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ViewportSize {
  w: number;
  h: number;
}

export type CardPlacement = 'bottom' | 'top' | 'right' | 'left' | 'center';

export interface SpotlightCardPosition {
  x: number;
  y: number;
  maxWidth: number;
  placement: CardPlacement;
}

/**
 * Compute padded, viewport-clamped spotlight cutout around a target element rect
 * so the highlight ring stays cleanly visible inside every screen size.
 */
export function computeSpotlightCutout(
  target: RectBox,
  viewport: ViewportSize,
  padding = 8,
  edgeInset = 6,
): RectBox {
  const safeVw = Math.max(200, Number.isFinite(viewport.w) ? viewport.w : 390);
  const safeVh = Math.max(200, Number.isFinite(viewport.h) ? viewport.h : 844);
  const rawX = Number.isFinite(target.x) ? target.x : safeVw * 0.1;
  const rawY = Number.isFinite(target.y) ? target.y : safeVh * 0.1;
  const rawW = Number.isFinite(target.w) && target.w > 0 ? target.w : 120;
  const rawH = Number.isFinite(target.h) && target.h > 0 ? target.h : 60;

  const left = Math.max(edgeInset, Math.min(safeVw - edgeInset - 24, rawX - padding));
  const top = Math.max(edgeInset, Math.min(safeVh - edgeInset - 24, rawY - padding));
  const right = Math.min(safeVw - edgeInset, Math.max(left + 24, rawX + rawW + padding));
  const bottom = Math.min(safeVh - edgeInset, Math.max(top + 24, rawY + rawH + padding));

  return {
    x: left,
    y: top,
    w: right - left,
    h: bottom - top,
  };
}

function overlapArea(a: RectBox, b: RectBox): number {
  const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return ox * oy;
}

/**
 * Smart auto-positioning for the Spotlight Tutorial callout card.
 * Picks the cleanest non-overlapping side (`bottom`, `top`, `right`, `left`) and strictly
 * clamps `(x, y)` inside `[margin, viewport - cardSize - margin]` so it NEVER clips off-screen
 * across `360×740`, `390×844`, `1024×768`, and `1440×900`.
 */
export function computeSpotlightCardPosition(
  cutout: RectBox,
  viewport: ViewportSize,
  cardSize: { w: number; h: number },
  gap = 14,
  margin = 12,
): SpotlightCardPosition {
  const vw = Math.max(240, Number.isFinite(viewport.w) ? viewport.w : 390);
  const vh = Math.max(240, Number.isFinite(viewport.h) ? viewport.h : 844);
  const isShortLandscape = vw >= 560 && vh <= 480;
  const baseMaxWidth = Math.max(220, Math.min(isShortLandscape ? 320 : 352, vw - margin * 2));
  const ch = Math.min(vh - margin * 2, Math.max(120, Number.isFinite(cardSize.h) ? cardSize.h : 196));

  const rightSpace = vw - margin - (cutout.x + cutout.w + gap);
  const leftSpace = cutout.x - gap - margin;
  const bottomSpace = vh - margin - (cutout.y + cutout.h + gap);
  const topSpace = cutout.y - gap - margin;

  // On compact landscape phones or split viewports where vertical lanes are too shallow,
  // adapt card width cleanly to the wider side lane (`>= 224px`) so overlap drops to 0%.
  let maxWidth = baseMaxWidth;
  const fitsVertical = bottomSpace >= ch || topSpace >= ch;
  if (!fitsVertical && Math.max(rightSpace, leftSpace) >= 224) {
    maxWidth = Math.max(224, Math.min(baseMaxWidth, Math.floor(Math.max(rightSpace, leftSpace))));
  }

  const cw = Math.min(
    maxWidth,
    Math.max(200, Number.isFinite(cardSize.w) ? Math.min(cardSize.w, maxWidth) : maxWidth),
  );

  const clampX = (rawX: number) =>
    Math.max(margin, Math.min(vw - cw - margin, rawX));
  const clampY = (rawY: number) =>
    Math.max(margin, Math.min(vh - ch - margin, rawY));

  const centerX = cutout.x + cutout.w * 0.5 - cw * 0.5;
  const centerY = cutout.y + cutout.h * 0.5 - ch * 0.5;

  const candidates: Array<{
    placement: CardPlacement;
    fits: boolean;
    x: number;
    y: number;
    availSpace: number;
  }> = [
    {
      placement: 'bottom',
      fits: bottomSpace >= ch,
      x: clampX(centerX),
      y: clampY(cutout.y + cutout.h + gap),
      availSpace: bottomSpace,
    },
    {
      placement: 'top',
      fits: topSpace >= ch,
      x: clampX(centerX),
      y: clampY(cutout.y - gap - ch),
      availSpace: topSpace,
    },
    {
      placement: 'right',
      fits: rightSpace >= cw,
      x: clampX(cutout.x + cutout.w + gap),
      y: clampY(centerY),
      availSpace: rightSpace,
    },
    {
      placement: 'left',
      fits: leftSpace >= cw,
      x: clampX(cutout.x - gap - cw),
      y: clampY(centerY),
      availSpace: leftSpace,
    },
  ];

  // Prefer horizontal side placements first when wide/landscape and target occupies significant vertical height
  const preferHorizontal =
    (vw >= 900 && cutout.h > vh * 0.42) ||
    (isShortLandscape && cutout.h > vh * 0.25 && Math.max(rightSpace, leftSpace) >= 224);
  const ordered = preferHorizontal
    ? [candidates[2], candidates[3], candidates[0], candidates[1]]
    : candidates;

  const cleanFit = ordered.find((c) => c.fits);
  if (cleanFit) {
    return {
      x: Math.round(cleanFit.x),
      y: Math.round(cleanFit.y),
      maxWidth: Math.round(maxWidth),
      placement: cleanFit.placement,
    };
  }

  // Fallback for tight mobile viewports where target fills most of the screen:
  // pick candidate with minimum overlap with the target cutout, breaking ties by available space.
  let best = ordered[0];
  let bestOverlap = overlapArea({ x: best.x, y: best.y, w: cw, h: ch }, cutout);
  for (let i = 1; i < ordered.length; i += 1) {
    const c = ordered[i];
    const area = overlapArea({ x: c.x, y: c.y, w: cw, h: ch }, cutout);
    if (area < bestOverlap - 1 || (Math.abs(area - bestOverlap) <= 1 && c.availSpace > best.availSpace)) {
      best = c;
      bestOverlap = area;
    }
  }

  return {
    x: Math.round(clampX(best.x)),
    y: Math.round(clampY(best.y)),
    maxWidth: Math.round(maxWidth),
    placement: best.placement,
  };
}
