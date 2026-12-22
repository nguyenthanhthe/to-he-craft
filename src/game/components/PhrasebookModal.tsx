/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * 7-Language Artisan Phrasebook & Audio Mastery Passport (`PhrasebookModal.tsx`).
 *
 * Browse & tap-to-hear every pre-baked native vocabulary item across EN, KR, JP, FR,
 * CN, RU, VI (dyes, clay mascots, props, greetings) with live mastery progress.
 * Gloss: `glossLang === 'off'` shows only target-language text + phonetic;
 * 'vi' / 'en' add the Vietnamese / English meaning line.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BookMarked, Check, Volume2, X } from 'lucide-react';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
  type GuestGreetingCard,
  type WordEntry,
} from '@/game/data/lexicon';
import {
  resolveGlossEntry,
  resolveHandoverNote,
} from '@/game/data/glossDictionaries/loader';
import { useGlossDictionary } from '@/game/hooks/useGlossDictionary';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import type { GlossLang } from '@/game/store/game-ui-store';
import {
  playGameSfx,
  playNativeVoice,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import type { PigmentId } from '@/atelier/engine/pigmentRecipes';
import { cn } from '@/lib/utils';

type BookTab = 'mascots' | 'dyes' | 'props' | 'greetings';
type MixKey = 'orange' | 'pink' | 'bamboo' | 'purple' | 'jade';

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

const DYE_HEX: Record<PigmentId | MixKey, string> = {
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
  lang: GameLangId;
  glossLang?: GlossLang;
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
  lang,
  glossLang = 'off',
  initialLang,
  discoveredWordKeys,
  onDiscoverWord,
  onClose,
}: PhrasebookModalProps) {
  const ui = getUiStringsV6(lang);
  const { dictionary: glossDict } = useGlossDictionary(glossLang);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [bookLang, setBookLang] = useState<GameLangId>(initialLang);
  const [tab, setTab] = useState<BookTab>('mascots');

  // Native <dialog>.showModal(): built-in focus trap, Escape (onCancel) & focus restore.
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dlg.open) {
      try {
        dlg.showModal();
      } catch {}
    }
    return () => {
      if (dlg.open) dlg.close();
      opener?.focus?.();
    };
  }, []);

  const prof = GAME_LANG_PROFILES[bookLang];
  const discoveredSet = useMemo(() => new Set(discoveredWordKeys), [discoveredWordKeys]);

  const allKeysForLang = useMemo(
    () => [
      ...Object.values(prof.dyes).map((w) => w.audioKey),
      ...Object.values(prof.mixes).map((w) => w.audioKey),
      ...Object.values(prof.bases).map((w) => w.audioKey),
      ...Object.values(prof.accessories).map((w) => w.audioKey),
      prof.orderGreeting.audioKey,
      prof.cheerLine.audioKey,
      ...prof.handoverCards.map((c) => c.audioKey),
    ],
    [prof],
  );

  const foundCount = useMemo(
    () => allKeysForLang.filter((k) => discoveredSet.has(`${bookLang}:${k}`)).length,
    [allKeysForLang, bookLang, discoveredSet],
  );

  const speakEntry = (w: WordEntry) => {
    unlockAndStartBgm();
    onDiscoverWord(bookLang, w.audioKey);
    playNativeVoice(bookLang, w.audioKey, w.native, { forceUnmute: true });
  };

  /** Editorial gloss meaning line (null when gloss is off or matches the target language). */
  const glossText = (w: WordEntry): string | null => {
    const resolved = resolveGlossEntry(glossDict, glossLang, bookLang, w.audioKey, w.native);
    return resolved || null;
  };

  /** Cultural politeness register note for handover cards when glossLang is active. */
  const greetingCulturalNote = (w: WordEntry | GuestGreetingCard): string | null => {
    if (!('tier' in w) || glossLang === 'off' || glossLang === bookLang) return null;
    const note = resolveHandoverNote(
      glossDict,
      glossLang,
      bookLang,
      w.tier,
      getUiStringsV6(bookLang).handoverHints[w.tier],
    );
    return note || null;
  };

  const isSeen = (w: WordEntry) => discoveredSet.has(`${bookLang}:${w.audioKey}`);
  const pct = Math.round((foundCount / Math.max(1, allKeysForLang.length)) * 100);

  const tabs: ReadonlyArray<{ id: BookTab; label: string }> = [
    { id: 'mascots', label: ui.phrasebookTabMascots },
    { id: 'dyes', label: ui.phrasebookTabDyes },
    { id: 'props', label: ui.phrasebookTabProps },
    { id: 'greetings', label: ui.phrasebookTabGreetings },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="phrasebook-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-visible bg-transparent p-0 text-[#1C140D]"
    >
      <div className="paper-dialog flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[22px]">
        <header className="paper-dialog-header flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F7E2B8] text-[#916033] ring-1 ring-[#D7A764]">
              <BookMarked className="size-4" aria-hidden="true" />
            </span>
            <h2 id="phrasebook-title" className="truncate font-serif text-lg font-bold text-[#1C140D]">
              {ui.phrasebookTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.phrasebookCloseAria}
            className="paper-icon-btn size-10"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          {/* 7-language selector */}
          <div className="paper-inset grid grid-cols-7 gap-1 rounded-2xl p-1" role="radiogroup" aria-label={ui.phrasebookTitle}>
            {GAME_LANG_ORDER.map((code) => {
              const p = GAME_LANG_PROFILES[code];
              const active = bookLang === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={p.nameNative}
                  title={p.nameNative}
                  onClick={() => {
                    playGameSfx('sfx-bamboo-tap', 0.45);
                    setBookLang(code);
                  }}
                  className={cn(
                    'min-h-9 cursor-pointer rounded-xl font-mono text-[11px] font-extrabold transition-colors',
                    active
                      ? 'bg-[#1C140D] text-[#FFFDF8] shadow-[0_0_0_2px_#D7A764]'
                      : 'text-[#5B4A3A] hover:bg-[#FFFDF8] hover:text-[#1C140D]',
                  )}
                >
                  {p.code}
                </button>
              );
            })}
          </div>

          {/* Mastery progress */}
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EADFCB] shadow-[inset_0_1px_2px_rgba(92,62,28,0.18)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D7A764] to-[#C93B2B] transition-[width] duration-300"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold text-[#5B4A3A]">
              {ui.phrasebookMastery(foundCount, allKeysForLang.length)}
            </span>
          </div>

          {/* Category tabs */}
          <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label={ui.phrasebookTitle}>
            {tabs.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.45);
                  setTab(id);
                }}
                className={cn('bamboo-chip min-h-9 truncate px-2 text-[11.5px]', tab === id && 'is-active')}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="text-center text-[11px] font-medium text-[#5B4A3A]">{ui.phrasebookTapHint}</p>

          {/* Scrollable audio flashcards */}
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            {tab === 'mascots' && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(prof.bases) as FolkBaseId[]).map((baseId) => {
                  const w = prof.bases[baseId];
                  return (
                    <WordCard
                      key={baseId}
                      word={w}
                      gloss={glossText(w)}
                      seen={isSeen(w)}
                      onSpeak={() => speakEntry(w)}
                      media={<img src={MASCOT_THUMBS[baseId]} alt="" className="size-10 shrink-0 object-contain" />}
                    />
                  );
                })}
              </div>
            )}

            {tab === 'dyes' && (
              <div className="grid grid-cols-2 gap-2">
                {[
                  ...(Object.entries(prof.dyes) as Array<[PigmentId, WordEntry]>),
                  ...(Object.entries(prof.mixes) as Array<[MixKey, WordEntry]>),
                ].map(([k, w]) => (
                  <WordCard
                    key={k}
                    word={w}
                    gloss={glossText(w)}
                    seen={isSeen(w)}
                    onSpeak={() => speakEntry(w)}
                    media={
                      <span
                        className="size-8 shrink-0 rounded-full shadow-[inset_0_-3px_4px_rgba(0,0,0,0.18),0_1px_0_#CBB896] ring-1 ring-black/10"
                        style={{ backgroundColor: DYE_HEX[k] }}
                      />
                    }
                  />
                ))}
              </div>
            )}

            {tab === 'props' && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(prof.accessories) as Array<Exclude<AccessoryId, 'none'>>).map((accId) => {
                  const w = prof.accessories[accId];
                  return (
                    <WordCard
                      key={accId}
                      word={w}
                      gloss={glossText(w)}
                      seen={isSeen(w)}
                      onSpeak={() => speakEntry(w)}
                      media={<img src={PROP_THUMBS[accId]} alt="" className="size-9 shrink-0 object-contain" />}
                    />
                  );
                })}
              </div>
            )}

            {tab === 'greetings' && (
              <div className="space-y-2">
                {[prof.orderGreeting, ...prof.handoverCards, prof.cheerLine].map((w) => (
                  <WordCard
                    key={w.audioKey}
                    word={w}
                    gloss={glossText(w)}
                    culturalNote={greetingCulturalNote(w)}
                    seen={isSeen(w)}
                    wide
                    onSpeak={() => speakEntry(w)}
                    media={
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#C93B2B] text-white shadow-[0_2px_0_#8F2217]">
                        <Volume2 className="size-4" aria-hidden="true" />
                      </span>
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

function WordCard({
  word,
  gloss,
  culturalNote,
  seen,
  media,
  wide = false,
  onSpeak,
}: {
  word: Pick<WordEntry, 'native' | 'phonetic'>;
  gloss: string | null;
  culturalNote?: string | null;
  seen: boolean;
  media: ReactNode;
  wide?: boolean;
  onSpeak: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSpeak}
      className="teak-btn flex w-full cursor-pointer items-center gap-2.5 rounded-2xl p-2.5 text-left"
    >
      {media}
      <div className="min-w-0 flex-1">
        <div className={cn('text-[13px] font-bold leading-snug text-[#1C140D]', !wide && 'truncate')}>{word.native}</div>
        <div className={cn('font-mono text-[10.5px] text-[#916033]', !wide && 'truncate')}>{word.phonetic}</div>
        {gloss && <div className={cn('text-[11px] text-[#5B4A3A]', !wide && 'truncate')}>{gloss}</div>}
        {culturalNote && (
          <div className="mt-0.5 text-[10.5px] font-semibold leading-snug text-[#916033]">
            {culturalNote}
          </div>
        )}
      </div>
      {seen ? (
        <Check className="size-4 shrink-0 text-[#15803D]" aria-hidden="true" />
      ) : (
        <Volume2 className="size-4 shrink-0 text-[#916033]" aria-hidden="true" />
      )}
    </button>
  );
}
