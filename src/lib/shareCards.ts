/**
 * Spoiler-free Wordle-style emoji share card builders & Web Share / Clipboard delivery
 * for 60s Festival Rush Finale and Daily Craft completion across all 7 languages.
 */
import type { GameLangId } from '@/game/data/lexicon';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { buildGameShareUrl } from '@/lib/routes';
import { SITE_CONFIG } from '@/lib/siteConfig';

export interface ShareCardPayload {
  title: string;
  text: string;
  url: string;
}

export interface RushShareCardInput {
  lang: GameLangId;
  score: number;
  served: number;
  bestScore: number;
  isNewRecord?: boolean;
  origin?: string;
}

export interface DailyCraftShareCardInput {
  lang: GameLangId;
  dateKey: string;
  stars: 1 | 2 | 3;
  dailyStreak: number;
  earnedVoiceBadge?: boolean;
  origin?: string;
}

/**
 * Build a spoiler-free localized emoji summary for 60s Festival Rush Finale
 * with a canonical `?mode=rush&lang=<lang>` challenge link.
 */
export function buildRushShareCard(input: RushShareCardInput): ShareCardPayload {
  const { lang, score, served, bestScore, isNewRecord = false, origin } = input;
  const ui6 = getUiStringsV6(lang);
  const url = buildGameShareUrl(origin ?? SITE_CONFIG.url, { mode: 'rush', lang });
  const safeServed = Math.max(0, Math.round(served));
  const safeScore = Math.max(0, Math.round(score));
  const safeBest = Math.max(safeScore, Math.round(bestScore));

  const visibleIcons = Math.min(safeServed, 10);
  const emojiRow =
    safeServed > 0
      ? `${'🍡'.repeat(visibleIcons)}${safeServed > 10 ? ` +${safeServed - 10}` : ''}`
      : '🏮';
  const recordSuffix = isNewRecord ? ` 🏆 ${ui6.rushNewRecordBadge}` : '';

  const lines = [
    `🏮 ${SITE_CONFIG.name} · ${ui6.shareRushTitle}`,
    `🔥 ${safeScore} · ${ui6.rushOrdersDone(safeServed)} · ${ui6.rushBestLabel} ${safeBest}${recordSuffix}`,
    emojiRow,
    ui6.shareRushCta,
    url,
  ];

  return {
    title: `${SITE_CONFIG.name} · ${ui6.shareRushTitle}`,
    text: lines.join('\n'),
    url,
  };
}

/**
 * Build a spoiler-free Wordle-style emoji stamp card for Daily Craft completion
 * (never reveals the mystery mascot, dye recipe, or accessory) with `?mode=daily&lang=<lang>`.
 */
export function buildDailyCraftShareCard(input: DailyCraftShareCardInput): ShareCardPayload {
  const { lang, dateKey, stars, dailyStreak, earnedVoiceBadge = false, origin } = input;
  const ui6 = getUiStringsV6(lang);
  const url = buildGameShareUrl(origin ?? SITE_CONFIG.url, { mode: 'daily', lang });
  const clampedStars = Math.max(1, Math.min(3, Math.round(stars)));
  const starEmojis = `${'⭐'.repeat(clampedStars)}${'☆'.repeat(3 - clampedStars)}`;
  const voiceEmoji = earnedVoiceBadge ? ' 🎙️' : '';
  const streakPart = dailyStreak > 0 ? ` · ${ui6.dailyStreakLabel(dailyStreak)}` : '';

  const lines = [
    `🗓️ ${SITE_CONFIG.name} · ${ui6.shareDailyTitle} · ${dateKey}`,
    `🟩🟩🟩🟩 ${starEmojis}${voiceEmoji}${streakPart}`,
    ui6.shareDailyCta,
    url,
  ];

  return {
    title: `${SITE_CONFIG.name} · ${ui6.shareDailyTitle}`,
    text: lines.join('\n'),
    url,
  };
}

/**
 * Share a text card via native Web Share API when available,
 * falling back cleanly to `navigator.clipboard.writeText` on desktop browsers.
 */
export async function shareTextCard(
  card: ShareCardPayload,
): Promise<'shared' | 'copied' | 'cancelled' | 'fallback'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: card.title,
        text: card.text,
        url: card.url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if share fails or is unsupported for this payload
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(card.text);
      return 'copied';
    } catch {
      return 'fallback';
    }
  }

  return 'fallback';
}
