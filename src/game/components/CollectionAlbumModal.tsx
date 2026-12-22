/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Collection Album Modal (`CollectionAlbumModal.tsx`).
 *
 * Extracted from `ToHeGameRoot` so `mixPigments`, `FOLK_BASES`, `CULTURAL_ACCESSORIES`,
 * and `getCulturalBridge` are only downloaded when the player opens their collection shelf.
 */
import { useRef } from 'react';
import { BookOpen, Camera, Download, Mic, Sparkles, Star, X } from 'lucide-react';
import { playGameSfx } from '@/game/audio/soundEngine';
import { GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { getUiStrings } from '@/game/data/uiStrings';
import type { CollectedToHe } from '@/game/store/game-ui-store';
import { CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';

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

export interface CollectionAlbumModalProps {
  lang: GameLangId;
  collection: readonly CollectedToHe[];
  onClose: () => void;
  onOpenPostcard: (payload: PostcardPayload, opener: HTMLElement) => void;
  onOpenPhotoBooth: (
    item: CollectedToHe,
    nativeLine: string,
    glossLine: string,
    opener: HTMLElement,
  ) => void;
}

export function CollectionAlbumModal({
  lang,
  collection,
  onClose,
  onOpenPostcard,
  onOpenPhotoBooth,
}: CollectionAlbumModalProps) {
  const albumDialogRef = useRef<HTMLDivElement | null>(null);
  const ui = getUiStrings(lang);
  const viewProfile = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;

  const handleOpenSavedPostcard = (item: CollectedToHe, opener: HTMLElement) => {
    playGameSfx('sfx-bamboo-tap', 0.6);
    const prof = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
    const baseMeta = FOLK_BASES.find((b) => b.id === item.dna.baseId) ?? FOLK_BASES[0];
    const accMeta = CULTURAL_ACCESSORIES.find((a) => a.id === item.dna.accId);
    const fallbackCard = prof.handoverCards[1];
    const localizedBridge = getCulturalBridge(item.dna.baseId, item.dna.accId, item.lang, lang);
    onOpenPostcard(
      {
        dna: item.dna,
        titleVi:
          item.dna.accId !== 'none' && accMeta
            ? `${baseMeta.nameVi} · ${accMeta.nameVi}`
            : baseMeta.nameVi,
        titleEn:
          item.dna.accId !== 'none' && accMeta
            ? `${baseMeta.nameEn} · ${accMeta.nameEn}`
            : baseMeta.nameEn,
        nativeLine: item.nativeLine ?? fallbackCard.native,
        romanization: item.phonetic ?? fallbackCard.phonetic,
        glossVi: item.glossVi ?? fallbackCard.meaningVi,
        glossEn: item.glossEn ?? fallbackCard.meaningEn,
        culturalNote: localizedBridge.title,
        locale: lang === 'vi' ? 'vi' : 'en',
        lang,
      },
      opener,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tohe-album-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C10]/45 p-4 backdrop-blur-[3px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          onClose();
          return;
        }
        if (e.key !== 'Tab' || !albumDialogRef.current) return;
        const focusables = Array.from(
          albumDialogRef.current.querySelectorAll<HTMLElement>(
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
        ref={albumDialogRef}
        className="paper-card flex max-h-[85dvh] w-full max-w-md flex-col rounded-2xl p-4 text-[#1C140D]"
      >
        <div className="mb-3 flex items-center justify-between border-b border-[#DFD2B8] pb-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="size-5 text-[#916033]" aria-hidden="true" />
            <h2 id="tohe-album-title" className="font-serif text-lg font-bold text-[#1C140D]">
              {ui.shelfTitle}
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onClose();
            }}
            aria-label={ui.shelfCloseAria}
            className="teak-btn inline-flex size-9 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </div>

        {collection.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-[#5C4A38]">
            <Sparkles className="size-8 text-[#D7A764]" aria-hidden="true" />
            <p>{ui.shelfEmptyText}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1">
            {collection.map((item) => {
              const itemProf = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
              const blend = mixPigments(item.dna.p1, item.dna.p2, 1);
              const itemBridge = getCulturalBridge(
                item.dna.baseId,
                item.dna.accId,
                item.lang,
                lang,
              );
              return (
                <div
                  key={item.id}
                  className="paper-inset flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-center"
                >
                  <div className="relative flex size-16 items-center justify-center rounded-xl bg-[#F3E7D0] p-1">
                    <img
                      src={CLAY_THUMB[item.dna.baseId] ?? CLAY_THUMB.carp}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                    <span
                      className="absolute bottom-1 right-1 size-3.5 rounded-full border border-white"
                      style={{ backgroundColor: blend.hex }}
                    />
                    {item.voiceBadge && (
                      <span
                        title={ui.shelfVoiceMedalTitle}
                        className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-[#D7A764] text-[#1C140D] shadow"
                      >
                        <Mic className="size-3" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <span className="max-w-full truncate text-xs font-bold text-[#1C140D]">
                    {viewProfile.bases[item.dna.baseId].native}
                  </span>
                  <span className="line-clamp-1 text-[10px] font-semibold text-[#6B5440]">
                    {itemBridge.title}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="rounded bg-[#C93B2B] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      {itemProf.code}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={
                            s <= item.stars
                              ? 'size-3 fill-[#E0A526] text-[#B07A12]'
                              : 'size-3 text-[#CBB896]'
                          }
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  </div>
                  <div className="mt-0.5 grid w-full grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        handleOpenSavedPostcard(item, e.currentTarget);
                      }}
                      className="teak-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-bold"
                    >
                      <Download className="size-3" aria-hidden="true" />
                      <span className="truncate">{ui.shelfCardBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        playGameSfx('sfx-bamboo-tap', 0.6);
                        const nativeLine =
                          item.nativeLine ?? itemProf.handoverCards[1].native;
                        onOpenPhotoBooth(item, nativeLine, itemBridge.title, e.currentTarget);
                      }}
                      className="lacquer-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-bold"
                    >
                      <Camera className="size-3" aria-hidden="true" />
                      <span className="truncate">{ui.shelfArBtn}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
