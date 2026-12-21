'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { Captions, X } from 'lucide-react';
import {
  clearVoiceCaption,
  getActiveVoiceCaption,
  subscribeVoiceCaption,
  type ActiveVoiceCaption,
} from '@/game/audio/soundEngine';
import { GAME_LANG_PROFILES, type GameLangId, type WordEntry } from '@/game/data/lexicon';
import { getA11yStrings } from '@/game/data/a11yStrings';
import type { GlossLang } from '@/game/store/game-ui-store';

export interface VoiceCaptionBarProps {
  lang: GameLangId;
  glossLang: GlossLang;
}

const getServerCaption = (): ActiveVoiceCaption | null => null;

function lookupLexiconEntry(
  clipLang: GameLangId,
  audioKey: string,
): { phonetic?: string; meaningVi?: string; meaningEn?: string } | null {
  const profile = GAME_LANG_PROFILES[clipLang];
  if (!profile) return null;

  if (profile.orderGreeting.audioKey === audioKey) return profile.orderGreeting;
  if (profile.cheerLine.audioKey === audioKey) return profile.cheerLine;

  const card = profile.handoverCards.find((c) => c.audioKey === audioKey);
  if (card) return card;

  const pools: Array<Record<string, WordEntry>> = [
    profile.dyes,
    profile.mixes,
    profile.bases,
    profile.accessories,
  ];
  for (const pool of pools) {
    for (const entry of Object.values(pool)) {
      if (entry.audioKey === audioKey) return entry;
    }
  }
  return null;
}

/**
 * Shared synchronized voice caption bar for all prerecorded native voice clips
 * played via `playNativeVoice` (WCAG 2.2 SC 1.2.1 / G158).
 */
export function VoiceCaptionBar({ lang, glossLang }: VoiceCaptionBarProps) {
  const caption = useSyncExternalStore(
    subscribeVoiceCaption,
    getActiveVoiceCaption,
    getServerCaption,
  );
  const a11y = getA11yStrings(lang);

  const resolved = useMemo(() => {
    if (!caption) return null;
    const lex = lookupLexiconEntry(caption.lang, caption.audioKey);
    const phonetic = caption.phonetic || lex?.phonetic || '';
    let gloss = caption.gloss || '';
    if (!gloss && lex) {
      if (glossLang === 'vi' && caption.lang !== 'vi') {
        gloss = lex.meaningVi ?? '';
      } else if (glossLang === 'en' && caption.lang !== 'en') {
        gloss = lex.meaningEn ?? '';
      } else if (lang === 'vi' && caption.lang !== 'vi') {
        gloss = lex.meaningVi ?? '';
      } else if (caption.lang !== 'en') {
        gloss = lex.meaningEn ?? '';
      }
    }
    const profile = GAME_LANG_PROFILES[caption.lang] ?? GAME_LANG_PROFILES.en;
    return {
      ...caption,
      langCode: profile.code,
      phonetic,
      gloss,
    };
  }, [caption, glossLang, lang]);

  if (!resolved) return null;

  return (
    <div
      role="region"
      aria-label={a11y.voiceCaptionRegionAria}
      data-testid="voice-caption-bar"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3"
    >
      <div className="paper-card pointer-events-auto flex max-w-[min(92vw,30rem)] items-center gap-2.5 rounded-2xl border-2 border-[#D7A764] bg-[#FFFDF8]/97 px-3.5 py-2 text-[#1C140D] shadow-xl">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F7E2B8] text-[#916033]">
          <Captions className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 leading-snug">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="rounded bg-[#1C140D] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#FFFDF8]">
              {resolved.langCode}
            </span>
            <span className="font-serif text-xs font-extrabold text-[#1C140D] sm:text-sm">
              {resolved.text}
            </span>
          </div>
          {(resolved.gloss || resolved.phonetic) && (
            <p className="mt-0.5 truncate text-[11px] font-medium text-[#5B4A3A]">
              {resolved.gloss ? <span>{resolved.gloss}</span> : null}
              {resolved.gloss && resolved.phonetic ? <span className="mx-1.5">·</span> : null}
              {resolved.phonetic ? (
                <span className="font-mono text-[10px] font-semibold text-[#916033]">
                  {resolved.phonetic}
                </span>
              ) : null}
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="voice-caption-close-btn"
          onClick={clearVoiceCaption}
          aria-label={a11y.voiceCaptionCloseAria}
          className="teak-btn inline-flex size-7 shrink-0 items-center justify-center rounded-lg"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
