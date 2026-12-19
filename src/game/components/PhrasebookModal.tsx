/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * 7-Language Artisan Phrasebook & Audio Mastery Passport (`PhrasebookModal.tsx`).
 *
 * Lets players browse & tap-to-hear ALL 31 pre-baked Neural MP3 vocabulary items
 * across EN, KR, JP, FR, CN, RU, VI (10 natural & mixed dyes, 10 Nano Banana clay mascots,
 * 6 sculpted cultural props, 5 greetings), with live discovered-word mastery progress!
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, Check, Volume2, X } from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
  type WordEntry,
} from '@/game/data/lexicon';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import {
  playGameSfx,
  playNativeVoice,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';
import { cn } from '@/lib/utils';

type BookTab = 'mascots' | 'dyes' | 'props' | 'greetings';

const MASCOT_THUMBS: Record<FolkBaseId, string> = {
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

const PROP_THUMBS: Record<Exclude<AccessoryId, 'none'>, string> = {
  nonla: '/game-art/acc-nonla.webp',
  hanbok: '/game-art/acc-hanbok.webp',
  sensu: '/game-art/acc-sensu.webp',
  beret: '/game-art/acc-beret.webp',
  lantern: '/game-art/acc-lantern.webp',
  ushanka: '/game-art/acc-ushanka.webp',
};

const DYE_HEX: Record<PigmentId | 'orange' | 'pink' | 'bamboo' | 'purple' | 'jade', string> = {
  rice: '#F5ECD8',
  gac: '#D92B3A',
  hoe: '#EAB308',
  cham: '#059669',
  nhonoi: '#1E293B',
  orange: '#F97316',
  pink: '#F472B6',
  bamboo: '#84CC16',
  purple: '#7E22CE',
  jade: '#14B8A6',
};

export interface PhrasebookModalProps {
  open: boolean;
  uiLang: GameLangId;
  initialLang: GameLangId;
  discoveredWordKeys: readonly string[];
  onDiscoverWord: (lang: GameLangId, audioKey: string) => void;
  onClose: () => void;
}

export function PhrasebookModal(props: PhrasebookModalProps) {
  if (!props.open) return null;
  return <PhrasebookModalDialog {...props} />;
}

function PhrasebookModalDialog({
  uiLang,
  initialLang,
  discoveredWordKeys,
  onDiscoverWord,
  onClose,
}: PhrasebookModalProps) {
  const ui = getUiStringsV6(uiLang);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [bookLang, setBookLang] = useState<GameLangId>(initialLang);
  const [tab, setTab] = useState<BookTab>('mascots');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (!dlg.open) {
      try {
        dlg.showModal();
      } catch {}
    }
    return () => {
      if (dlg.open) dlg.close();
    };
  }, []);

  const prof = GAME_LANG_PROFILES[bookLang];
  const discoveredSet = useMemo(() => new Set(discoveredWordKeys), [discoveredWordKeys]);

  const allKeysForLang = useMemo(() => {
    const keys: string[] = [
      ...Object.values(prof.dyes).map((w) => w.audioKey),
      ...Object.values(prof.mixes).map((w) => w.audioKey),
      ...Object.values(prof.bases).map((w) => w.audioKey),
      ...Object.values(prof.accessories).map((w) => w.audioKey),
      prof.orderGreeting.audioKey,
      prof.cheerLine.audioKey,
      ...prof.handoverCards.map((c) => c.audioKey),
    ];
    return keys;
  }, [prof]);

  const foundCount = useMemo(
    () => allKeysForLang.filter((k) => discoveredSet.has(`${bookLang}:${k}`)).length,
    [allKeysForLang, bookLang, discoveredSet],
  );

  const speakEntry = (w: WordEntry) => {
    unlockAndStartBgm();
    onDiscoverWord(bookLang, w.audioKey);
    playNativeVoice(bookLang, w.audioKey, w.native, { forceUnmute: true });
  };

  const subText = (w: WordEntry) =>
    uiLang === bookLang ? w.phonetic : uiLang === 'vi' ? w.meaningVi : w.meaningEn;

  const pct = Math.round((foundCount / Math.max(1, allKeysForLang.length)) * 100);

  return (
    <dialog
      ref={dialogRef}
      aria-label={ui.phrasebookTitle}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-visible bg-transparent p-0 text-[#F6EBD8] backdrop:bg-[#140B06]/80 backdrop:backdrop-blur-xs"
    >
      <div className="teak-panel lantern-crest flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl border-2 border-[#C89F65]/55 text-[#F6EBD8]">
        <header className="flex items-center justify-between gap-2 border-b border-[#C89F65]/25 bg-[#1E1008]/90 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <BookMarked className="size-5 shrink-0 text-[#FDBA49]" aria-hidden="true" />
            <h2 className="truncate font-serif text-base font-bold text-[#FFDDAF]">
              {ui.phrasebookTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.phrasebookCloseAria}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#C89F65]/30 bg-[#37261D] text-[#F6EBD8] hover:text-[#FDBA49]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
          {/* 7-Language Selector + Mastery Progress Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 rounded-full border border-[#C89F65]/25 bg-[#180B04]/90 p-0.5">
              {GAME_LANG_ORDER.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    playGameSfx('sfx-bamboo-tap', 0.45);
                    setBookLang(lang);
                  }}
                  className={cn(
                    'min-h-7 cursor-pointer rounded-full px-2 font-mono text-[10px] font-extrabold transition-all',
                    bookLang === lang
                      ? 'bg-[#C93B2B] text-[#FFF5EE]'
                      : 'text-[#D7B8A8] hover:text-[#FFDDAF]',
                  )}
                >
                  {GAME_LANG_PROFILES[lang].code}
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] font-bold text-[#FDBA49]">
              {ui.phrasebookMastery(foundCount, allKeysForLang.length)}
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#180B04]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C93B2B] to-[#FDBA49] transition-all duration-300"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>

          {/* 4 Category Tabs */}
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#180B04]/85 p-1">
            {(
              [
                { id: 'mascots', label: ui.phrasebookTabMascots },
                { id: 'dyes', label: ui.phrasebookTabDyes },
                { id: 'props', label: ui.phrasebookTabProps },
                { id: 'greetings', label: ui.phrasebookTabGreetings },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.45);
                  setTab(id);
                }}
                className={cn(
                  'min-h-8 cursor-pointer truncate rounded-lg px-1.5 text-[11px] font-bold transition-all',
                  tab === id
                    ? 'bg-[#433127] text-[#FDBA49] ring-1 ring-[#FDBA49]/45'
                    : 'text-[#C8A89A] hover:text-[#F6EBD8]',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="text-center text-[10px] font-medium text-[#C8A89A]">
            {ui.phrasebookTapHint}
          </p>

          {/* Scrollable Audio Flashcard Grid */}
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            {tab === 'mascots' && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(prof.bases) as FolkBaseId[]).map((baseId) => {
                  const w = prof.bases[baseId];
                  const seen = discoveredSet.has(`${bookLang}:${w.audioKey}`);
                  return (
                    <button
                      key={baseId}
                      type="button"
                      onClick={() => speakEntry(w)}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#C89F65]/30 bg-[#1E1008]/90 p-2 text-left transition-colors hover:border-[#FDBA49]"
                    >
                      <img
                        src={MASCOT_THUMBS[baseId]}
                        alt=""
                        className="size-10 shrink-0 object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#FFDDAF]">
                          {w.native}
                        </div>
                        <div className="truncate font-mono text-[10px] text-[#C8A89A]">
                          {subText(w)}
                        </div>
                      </div>
                      {seen ? (
                        <Check className="size-3.5 shrink-0 text-[#86EFAC]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="size-3.5 shrink-0 text-[#FDBA49]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'dyes' && (
              <div className="grid grid-cols-2 gap-2">
                {[
                  ...(Object.entries(prof.dyes) as Array<[PigmentId, WordEntry]>),
                  ...(Object.entries(prof.mixes) as Array<['orange' | 'pink' | 'bamboo' | 'purple' | 'jade', WordEntry]>),
                ].map(([k, w]) => {
                  const seen = discoveredSet.has(`${bookLang}:${w.audioKey}`);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => speakEntry(w)}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#C89F65]/30 bg-[#1E1008]/90 p-2.5 text-left transition-colors hover:border-[#FDBA49]"
                    >
                      <span
                        className="size-7 shrink-0 rounded-full ring-1 ring-white/30"
                        style={{ backgroundColor: DYE_HEX[k] }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#FFDDAF]">{w.native}</div>
                        <div className="truncate font-mono text-[10px] text-[#C8A89A]">
                          {subText(w)}
                        </div>
                      </div>
                      {seen ? (
                        <Check className="size-3.5 shrink-0 text-[#86EFAC]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="size-3.5 shrink-0 text-[#FDBA49]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'props' && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(prof.accessories) as Array<Exclude<AccessoryId, 'none'>>).map((accId) => {
                  const w = prof.accessories[accId];
                  const seen = discoveredSet.has(`${bookLang}:${w.audioKey}`);
                  return (
                    <button
                      key={accId}
                      type="button"
                      onClick={() => speakEntry(w)}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#C89F65]/30 bg-[#1E1008]/90 p-2 text-left transition-colors hover:border-[#FDBA49]"
                    >
                      <img
                        src={PROP_THUMBS[accId]}
                        alt=""
                        className="size-9 shrink-0 object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#FFDDAF]">{w.native}</div>
                        <div className="truncate font-mono text-[10px] text-[#C8A89A]">
                          {subText(w)}
                        </div>
                      </div>
                      {seen ? (
                        <Check className="size-3.5 shrink-0 text-[#86EFAC]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="size-3.5 shrink-0 text-[#FDBA49]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'greetings' && (
              <div className="space-y-2">
                {[prof.orderGreeting, ...prof.handoverCards, prof.cheerLine].map((w) => {
                  const seen = discoveredSet.has(`${bookLang}:${w.audioKey}`);
                  return (
                    <button
                      key={w.audioKey}
                      type="button"
                      onClick={() => speakEntry(w)}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[#C89F65]/30 bg-[#1E1008]/90 p-2.5 text-left transition-colors hover:border-[#FDBA49]"
                    >
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#C93B2B] text-[#FFF5EE]">
                        <Volume2 className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#FFDDAF]">{w.native}</div>
                        <div className="font-mono text-[10px] text-[#FDBA49]">{w.phonetic}</div>
                        {uiLang !== bookLang && (
                          <div className="text-[10px] text-[#C8A89A]">
                            {uiLang === 'vi' ? w.meaningVi : w.meaningEn}
                          </div>
                        )}
                      </div>
                      {seen && <Check className="size-4 shrink-0 text-[#86EFAC]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
