/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Lightweight Persistent Global Gallery Modal (`GlobalGalleryModal`).
 * Displays up to 100 featured enum-only FigurineDNA creations across all 7 languages
 * (EN, KR, JP, FR, CN, RU, VI) with language badges and server-derived country codes.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Sparkles, X } from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { playGameSfx } from '@/game/audio/soundEngine';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import type { CommunityGalleryEntry } from '@/game/lib/communityGallery';
import { cn } from '@/lib/utils';

const CLAY_THUMB: Record<string, string> = {
  carp: '/game-art/clay-carp.webp',
  lotus: '/game-art/clay-lotus.webp',
  dragon: '/game-art/clay-dragon.webp',
  cat: '/game-art/clay-cat.webp',
  dragonfly: '/game-art/clay-dragonfly.webp',
  rabbit: '/game-art/clay-rabbit.webp',
  phoenix: '/game-art/clay-phoenix.webp',
  buffalo: '/game-art/clay-buffalo.webp',
  teu: '/game-art/clay-teu.webp',
  monkey: '/game-art/clay-monkey.webp',
};

export interface GlobalGalleryModalProps {
  open: boolean;
  lang: GameLangId;
  entries: CommunityGalleryEntry[];
  loading: boolean;
  offline: boolean;
  dailyCount: number | null;
  onClose: () => void;
}

export function GlobalGalleryModal({
  open,
  lang,
  entries,
  loading,
  offline,
  dailyCount,
  onClose,
}: GlobalGalleryModalProps) {
  const [filterLang, setFilterLang] = useState<'all' | GameLangId>('all');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const prevOpenRef = useRef(false);

  const ui6 = getUiStringsV6(lang);
  const viewProfile = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;

  useEffect(() => {
    if (open && !prevOpenRef.current && typeof document !== 'undefined') {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!open && prevOpenRef.current) {
      openerRef.current?.focus();
      openerRef.current = null;
    }
    prevOpenRef.current = open;
  }, [open]);

  const filteredEntries = useMemo(() => {
    if (filterLang === 'all') return entries;
    return entries.filter((entry) => entry.lang === filterLang);
  }, [entries, filterLang]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tohe-global-gallery-title"
      data-testid="global-gallery-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C10]/45 p-3 backdrop-blur-[3px] sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          onClose();
          return;
        }
        if (e.key !== 'Tab' || !dialogRef.current) return;
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
      }}
    >
      <div
        ref={dialogRef}
        className="paper-card flex max-h-[86dvh] w-full max-w-xl flex-col rounded-2xl p-4 text-[#1C140D] sm:p-5"
      >
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#DFD2B8] pb-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Globe className="size-5 shrink-0 text-[#916033]" aria-hidden="true" />
              <h2
                id="tohe-global-gallery-title"
                className="font-serif text-lg font-extrabold text-[#1C140D]"
              >
                {ui6.globalGalleryTitle}
              </h2>
              {dailyCount !== null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F7E2B8] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#7A4B1E]">
                  <Sparkles className="size-3" aria-hidden="true" />
                  <span>{ui6.globalDailyCountBadge(dailyCount)}</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#5C4A38]">
              {ui6.globalGallerySubtitle}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            data-testid="global-gallery-close-btn"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onClose();
            }}
            aria-label={ui6.globalGalleryCloseAria}
            className="teak-btn inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* 7-language filter bar */}
        <div
          className="mb-3 flex flex-wrap items-center gap-1"
          role="tablist"
          aria-label={ui6.globalGalleryTitle}
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterLang === 'all'}
            data-gallery-filter="all"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.45);
              setFilterLang('all');
            }}
            className={cn(
              'min-h-8 cursor-pointer rounded-full px-2.5 text-[11px] font-extrabold transition-colors',
              filterLang === 'all'
                ? 'bg-[#1C140D] text-[#FFFDF8]'
                : 'paper-inset text-[#5C4A38] hover:text-[#1C140D]',
            )}
          >
            {ui6.globalGalleryAllLangs} ({entries.length})
          </button>
          {GAME_LANG_ORDER.map((code) => {
            const prof = GAME_LANG_PROFILES[code];
            const active = filterLang === code;
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={active}
                data-gallery-filter={code}
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.45);
                  setFilterLang(code);
                }}
                className={cn(
                  'min-h-8 cursor-pointer rounded-full px-2.5 font-mono text-[11px] font-extrabold transition-colors',
                  active
                    ? 'bg-[#C93B2B] text-white'
                    : 'paper-inset text-[#5C4A38] hover:text-[#1C140D]',
                )}
              >
                {prof.code}
              </button>
            );
          })}
        </div>

        {/* Body */}
        {loading && entries.length === 0 ? (
          <div className="grid grid-cols-2 gap-2.5 py-2 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="paper-inset h-32 animate-pulse rounded-xl bg-[#EFE4CE]/70"
              />
            ))}
          </div>
        ) : offline && entries.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm font-medium text-[#5C4A38]">
            <Globe className="size-8 text-[#B79D78]" aria-hidden="true" />
            <p>{ui6.globalGalleryOffline}</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm font-medium text-[#5C4A38]">
            <Sparkles className="size-8 text-[#D7A764]" aria-hidden="true" />
            <p>{ui6.globalGalleryEmpty}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
            {filteredEntries.map((entry) => {
              const entryLang: GameLangId =
                entry.lang in GAME_LANG_PROFILES ? (entry.lang as GameLangId) : 'en';
              const entryProf = GAME_LANG_PROFILES[entryLang];
              const blend = mixPigments(entry.dna.p1, entry.dna.p2, 1);
              const bridge = getCulturalBridge(
                entry.dna.baseId,
                entry.dna.accId,
                entryLang,
                lang,
              );
              return (
                <article
                  key={entry.id}
                  data-testid="global-gallery-card"
                  data-entry-lang={entryLang}
                  className="paper-inset flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-center"
                >
                  <div className="relative flex size-16 items-center justify-center rounded-xl bg-[#F3E7D0] p-1">
                    <img
                      src={CLAY_THUMB[entry.dna.baseId] ?? CLAY_THUMB.carp}
                      alt={viewProfile.bases[entry.dna.baseId].native}
                      className="h-full w-full object-contain"
                    />
                    <span
                      className="absolute bottom-1 right-1 size-3.5 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: blend.hex }}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="max-w-full truncate text-xs font-extrabold text-[#1C140D]">
                    {viewProfile.bases[entry.dna.baseId].native}
                  </span>
                  <span className="line-clamp-1 text-[10px] font-semibold text-[#6B5440]">
                    {bridge.title}
                  </span>
                  <div className="mt-auto flex items-center justify-center gap-1 pt-0.5">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-white"
                      style={{ backgroundColor: entryProf.accentHex }}
                    >
                      {entryProf.code}
                    </span>
                    {entry.country && (
                      <span className="rounded bg-[#E9DEC7] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#4A3828]">
                        {entry.country}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
