'use client';

/**
 * Read-only International Keepsake Recipient Viewer (`KeepsakeViewerModal`).
 * Opened when a recipient visits a stateless `#keepsake=...` (or `?keepsake=...`) link.
 * Renders the sculpted FigurineDNA, maker's original greeting with audio playback,
 * cultural bridge context, 7-language viewer switcher with automatic gloss scaffolding,
 * opt-in Save to My Shelf action, and Craft Your Own CTA.
 */
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Download,
  Globe,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  getMixedWord,
  type GameLangId,
} from '@/game/data/lexicon';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { getKeepsakeStrings } from '@/game/data/keepsakeStrings';
import { playGameSfx, playNativeVoice, unlockAndStartBgm } from '@/game/audio/soundEngine';
import type { CollectedToHe, StorageStatus } from '@/game/store/game-ui-store';
import { cn } from '@/lib/utils';
import { FigurineThumb } from './FigurineThumb';

export interface KeepsakeViewerModalProps {
  open: boolean;
  dna: FigurineDNA | null;
  initialViewerLang: GameLangId;
  storageStatus: StorageStatus;
  onSelectViewerLang: (lang: GameLangId) => void;
  onSaveToShelf: (item: Omit<CollectedToHe, 'id' | 'createdAt'>) => void;
  onDownloadBackup: () => void;
  onCraftOwn: () => void;
  onClose: () => void;
}

export function KeepsakeViewerModal({
  open,
  dna,
  initialViewerLang,
  storageStatus,
  onSelectViewerLang,
  onSaveToShelf,
  onDownloadBackup,
  onCraftOwn,
  onClose,
}: KeepsakeViewerModalProps) {
  const [localViewerLang, setLocalViewerLang] = useState<GameLangId | null>(null);
  const [savedDnaSig, setSavedDnaSig] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !dna) return null;

  const viewerLang: GameLangId = localViewerLang ?? initialViewerLang;
  const dnaSig = JSON.stringify(dna);
  const savedRequested = savedDnaSig === dnaSig;

  const makerLang: GameLangId = (GAME_LANG_ORDER as readonly string[]).includes(dna.lang)
    ? (dna.lang as GameLangId)
    : 'en';
  const makerProfile = GAME_LANG_PROFILES[makerLang] ?? GAME_LANG_PROFILES.en;
  const viewerProfile = GAME_LANG_PROFILES[viewerLang] ?? GAME_LANG_PROFILES.en;
  const ks = getKeepsakeStrings(viewerLang);

  const greetingCard =
    makerProfile.handoverCards.find((c) => c.tier === dna.tier) ?? makerProfile.handoverCards[1];
  const viewerGreetingCard =
    viewerProfile.handoverCards.find((c) => c.tier === dna.tier) ?? viewerProfile.handoverCards[1];

  const bridge = getCulturalBridge(dna.baseId, dna.accId, makerLang, viewerLang);
  const blend = mixPigments(dna.p1, dna.p2, 1);
  const mixedWord = getMixedWord(viewerLang, dna.p1, dna.p2);
  const baseWord = viewerProfile.bases[dna.baseId];
  const accWord = dna.accId !== 'none' ? viewerProfile.accessories[dna.accId] : null;

  // Automatic gloss scaffolding: when viewer reads in a language different from maker's language,
  // display the localized equivalent meaning beneath the maker's original greeting.
  const autoGlossLine =
    viewerLang !== makerLang
      ? viewerLang === 'vi'
        ? greetingCard.meaningVi
        : viewerLang === 'en'
          ? greetingCard.meaningEn
          : viewerGreetingCard.native
      : '';

  const storageDegraded = storageStatus !== 'persisted';
  const showVerifiedSaved = savedRequested && !storageDegraded;

  const handleSwitchViewerLang = (next: GameLangId) => {
    playGameSfx('sfx-bamboo-tap', 0.5);
    setLocalViewerLang(next);
    onSelectViewerLang(next);
  };

  const handleListenGreeting = () => {
    unlockAndStartBgm();
    playNativeVoice(makerLang, greetingCard.audioKey, greetingCard.native, { forceUnmute: true });
  };

  const handleSave = () => {
    playGameSfx('sfx-clay-pop', 0.65);
    onSaveToShelf({
      dna,
      lang: makerLang,
      orderId: 'keepsake-gift',
      stars: 3,
      nativeLine: greetingCard.native,
      phonetic: greetingCard.phonetic,
      glossVi: greetingCard.meaningVi,
      glossEn: greetingCard.meaningEn,
      culturalTitleVi: bridge.titleVi,
      culturalTitleEn: bridge.titleEn,
    });
    setSavedDnaSig(dnaSig);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keepsake-viewer-title"
      data-testid="keepsake-viewer-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C10]/55 p-3 backdrop-blur-[3px] sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        lang={
          viewerLang === 'kr'
            ? 'ko'
            : viewerLang === 'jp'
              ? 'ja'
              : viewerLang === 'cn'
                ? 'zh'
                : viewerLang
        }
        className="paper-dialog flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[24px] text-[#1C140D]"
      >
        <header className="paper-dialog-header flex items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-extrabold tracking-[0.18em] text-[#C93B2B]">
              {ks.viewerEyebrow}
            </p>
            <h2 id="keepsake-viewer-title" className="truncate font-serif text-lg font-extrabold">
              {ks.viewerTitle}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={ks.viewerCloseAria}
            className="paper-icon-btn size-10 shrink-0"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {/* Figurine showcase */}
          <div className="paper-inset relative flex flex-col items-center rounded-2xl p-3.5 text-center">
            <div className="mb-1 flex w-full items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF8] px-2.5 py-0.5 text-[10px] font-bold text-[#5B4A3A] ring-1 ring-[#DFD2B8]">
                <Sparkles className="size-3 text-[#C93B2B]" aria-hidden="true" />
                <span>{ks.viewerReadOnlyBadge}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1C140D] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFFDF8]">
                <span>{ks.viewerMakerLangLabel}:</span>
                <span>{makerProfile.code}</span>
              </span>
            </div>

            <div className="my-1 flex items-center justify-center rounded-2xl bg-[#F3E7D0]/80 p-2">
              <FigurineThumb dna={dna} size={168} />
            </div>

            <p className="mt-1 font-serif text-lg font-extrabold text-[#1C140D]">
              {accWord ? `${baseWord.native} · ${accWord.native}` : baseWord.native}
            </p>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B4A3A]">
              <span
                className="inline-block size-3.5 rounded-full border border-[#1C140D]/20"
                style={{ backgroundColor: blend.hex }}
              />
              <span>{mixedWord.native}</span>
            </div>
          </div>

          {/* 7-language viewer switcher */}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2 px-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5B4A3A]">
                <Globe className="size-3.5 text-[#916033]" aria-hidden="true" />
                <span>{ks.viewerSwitchLangLabel}</span>
              </span>
              <span className="text-[11px] font-bold text-[#1C140D]">
                {viewerProfile.nameNative}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label={ks.viewerSwitchLangLabel}
              className="paper-inset grid grid-cols-7 gap-1 rounded-xl p-1"
            >
              {GAME_LANG_ORDER.map((code) => {
                const prof = GAME_LANG_PROFILES[code];
                const active = code === viewerLang;
                return (
                  <button
                    key={code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-keepsake-lang={code}
                    onClick={() => handleSwitchViewerLang(code)}
                    className={cn(
                      'min-h-8 cursor-pointer rounded-lg font-mono text-[11px] font-extrabold transition',
                      active
                        ? 'bg-[#1C140D] text-[#FFFDF8] shadow-[0_1px_0_#000]'
                        : 'text-[#5B4A3A] hover:bg-[#FFFDF8] hover:text-[#1C140D]',
                    )}
                  >
                    {prof.code}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Original greeting + automatic gloss */}
          <div className="paper-inset rounded-2xl p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
                {ks.viewerOriginalGreeting} ({makerProfile.code})
              </span>
              <button
                type="button"
                onClick={handleListenGreeting}
                aria-label={ks.viewerListenAria}
                className="teak-btn inline-flex size-8 cursor-pointer items-center justify-center rounded-full"
              >
                <Volume2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm font-extrabold leading-snug text-[#1C140D]">
              “{greetingCard.native}”
            </p>
            {greetingCard.phonetic && (
              <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#916033]">
                {greetingCard.phonetic}
              </p>
            )}
            {autoGlossLine && (
              <p
                data-testid="keepsake-viewer-gloss"
                className="mt-1.5 border-t border-[#DFD2B8] pt-1.5 text-xs font-semibold text-[#3F3024]"
              >
                {autoGlossLine}
              </p>
            )}
          </div>

          {/* Cultural bridge note */}
          <div className="paper-inset rounded-2xl p-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
              {ks.viewerCulturalBridge}
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-[#1C140D]">{bridge.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#4A3A2C]">{bridge.body}</p>
          </div>

          {/* Storage degradation warning */}
          {savedRequested && storageDegraded && (
            <div
              role="alert"
              data-testid="keepsake-storage-warning"
              className="rounded-xl border border-[#C93B2B]/40 bg-[#FDECE8] p-2.5 text-xs text-[#7A1F14]"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">
                    {storageStatus === 'quota-exceeded'
                      ? ks.storageQuotaTitle
                      : ks.storageFallbackTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium">{ks.storageBackupHint}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDownloadBackup}
                className="teak-btn mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>{ks.downloadJsonBackupBtn}</span>
              </button>
            </div>
          )}

        </div>

        {/* Sticky action footer */}
        <footer className="grid shrink-0 grid-cols-2 gap-2 border-t border-[#DFD2B8] bg-[#FAF6EE] px-4 py-3">
          <button
            type="button"
            data-testid="keepsake-save-btn"
            onClick={handleSave}
            disabled={showVerifiedSaved}
            className="teak-btn inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
          >
            {showVerifiedSaved ? (
              <Check className="size-4 shrink-0 text-[#15803D]" aria-hidden="true" />
            ) : (
              <BookmarkPlus className="size-4 shrink-0 text-[#916033]" aria-hidden="true" />
            )}
            <span className="truncate">
              {showVerifiedSaved ? ks.viewerSavedMyShelfBadge : ks.viewerSaveMyShelfBtn}
            </span>
          </button>

          <button
            type="button"
            data-testid="keepsake-craft-own-btn"
            onClick={() => {
              playGameSfx('sfx-whistle-tote', 0.72);
              onCraftOwn();
            }}
            className="lacquer-btn inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
          >
            <Sparkles className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{ks.viewerCraftOwnBtn}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
