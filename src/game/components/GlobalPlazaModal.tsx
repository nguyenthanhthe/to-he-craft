/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Global Plaza Modal (`GlobalPlazaModal.tsx`).
 *
 * Community gallery, preset reactions (deduplicated per client), 1-tap Remix into
 * Free Craft, deterministic Weekly Folk Challenge banner, global Daily Craft counter,
 * and Weekly + All-Time 60s Rush leaderboards — 100% zero free-text, 7-language UI.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Flame,
  Globe,
  Heart,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import { playGameSfx } from '@/game/audio/soundEngine';
import { GAME_LANG_ORDER, GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import {
  PLAZA_REACTION_IDS,
  getPlazaStrings,
  type PlazaReactionId,
} from '@/game/data/plazaStrings';
import {
  fetchGlobalPlaza,
  reactToPlazaFigurine,
  type PlazaFigurineEntry,
  type PlazaLangFilter,
  type PlazaSnapshot,
  type PlazaSortMode,
} from '@/game/lib/plazaClient';
import { getWeeklyChallengeForDate, type WeeklyThemeId } from '@/lib/weeklyChallenge';
import { cn } from '@/lib/utils';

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

const ACC_THUMBS: Partial<Record<AccessoryId, string>> = {
  nonla: '/game-art/acc-nonla.webp',
  hanbok: '/game-art/acc-hanbok.webp',
  sensu: '/game-art/acc-sensu.webp',
  beret: '/game-art/acc-beret.webp',
  lantern: '/game-art/acc-lantern.webp',
  ushanka: '/game-art/acc-ushanka.webp',
};

const REACTION_ICONS: Record<PlazaReactionId, typeof Heart> = {
  clap: ThumbsUp,
  heart: Heart,
  lantern: Flame,
  sparkle: Sparkles,
};

export interface GlobalPlazaModalProps {
  open: boolean;
  lang: GameLangId;
  bestRushScore: number;
  onRemixFigurine: (entry: PlazaFigurineEntry) => void;
  onCraftWeeklyTheme: (themeId: WeeklyThemeId) => void;
  onClose: () => void;
}

export function GlobalPlazaModal(props: GlobalPlazaModalProps) {
  if (!props.open) return null;
  return <GlobalPlazaDialog {...props} />;
}

function GlobalPlazaDialog({
  lang,
  bestRushScore,
  onRemixFigurine,
  onCraftWeeklyTheme,
  onClose,
}: GlobalPlazaModalProps) {
  const ui = getPlazaStrings(lang);
  const viewProfile = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;
  const weekly = useMemo(() => getWeeklyChallengeForDate(), []);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [tab, setTab] = useState<'gallery' | 'leaderboards'>('gallery');
  const [boardWindow, setBoardWindow] = useState<'weekly' | 'alltime'>('weekly');
  const [langFilter, setLangFilter] = useState<PlazaLangFilter>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | WeeklyThemeId>('all');
  const [sortMode, setSortMode] = useState<PlazaSortMode>('newest');
  const [snapshot, setSnapshot] = useState<PlazaSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [reactingKey, setReactingKey] = useState<string | null>(null);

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

  const loadPlaza = useCallback(async () => {
    setLoading(true);
    const data = await fetchGlobalPlaza({
      lang: langFilter,
      themeId: themeFilter,
      sort: sortMode,
      weekId: weekly.weekId,
    });
    setSnapshot(data);
    setLoading(false);
  }, [langFilter, sortMode, themeFilter, weekly.weekId]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const data = await fetchGlobalPlaza({
        lang: langFilter,
        themeId: themeFilter,
        sort: sortMode,
        weekId: weekly.weekId,
      });
      if (!active) return;
      setSnapshot(data);
      setLoading(false);
    };
    void run();
    return () => {
      active = false;
    };
  }, [langFilter, sortMode, themeFilter, weekly.weekId]);

  const handleReact = async (figurineId: string, reaction: PlazaReactionId) => {
    const key = `${figurineId}:${reaction}`;
    if (reactingKey === key) return;
    const already = snapshot?.viewerReactions[figurineId]?.includes(reaction) ?? false;
    if (already) return;

    playGameSfx('sfx-clay-pop', 0.55);
    setReactingKey(key);
    const res = await reactToPlazaFigurine(figurineId, reaction);
    setReactingKey(null);
    if (!res.ok) return;

    setSnapshot((prev) => {
      if (!prev) return prev;
      const prevViewer = prev.viewerReactions[figurineId] ?? [];
      const nextViewer = prevViewer.includes(reaction) ? prevViewer : [...prevViewer, reaction];
      const nextFigurines = prev.figurines.map((item) => {
        if (item.id !== figurineId) return item;
        const nextReactions = res.reactions ?? {
          ...item.reactions,
          [reaction]: item.reactions[reaction] + (res.alreadyReacted ? 0 : 1),
        };
        const nextTotal =
          typeof res.totalReactions === 'number'
            ? res.totalReactions
            : item.totalReactions + (res.alreadyReacted ? 0 : 1);
        return { ...item, reactions: nextReactions, totalReactions: nextTotal };
      });
      return {
        ...prev,
        figurines: nextFigurines,
        viewerReactions: {
          ...prev.viewerReactions,
          [figurineId]: nextViewer,
        },
      };
    });
  };

  const activeLeaderboard =
    boardWindow === 'weekly'
      ? (snapshot?.weeklyLeaderboard ?? [])
      : (snapshot?.allTimeLeaderboard ?? []);

  return (
    <dialog
      ref={dialogRef}
      data-testid="global-plaza-dialog"
      aria-labelledby="plaza-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-3xl border-2 border-[#D7A764] bg-[#FBF6EA] p-0 text-[#1C140D] shadow-2xl backdrop:bg-[#2A1C10]/55 backdrop:backdrop-blur-[3px]"
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b border-[#DFD2B8] bg-[#F5ECD8] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Globe className="size-5 shrink-0 text-[#C93B2B]" aria-hidden="true" />
              <h2 id="plaza-modal-title" className="font-serif text-lg font-extrabold text-[#1C140D] sm:text-xl">
                {ui.plazaTitle}
              </h2>
              <span
                data-testid="plaza-daily-counter"
                className="inline-flex items-center gap-1 rounded-full border border-[#9BD3AE] bg-[#E3F6E8] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#14532D] tabular-nums"
              >
                <CalendarCheck className="size-3.5" aria-hidden="true" />
                <span>{ui.dailyGlobalCount(snapshot?.dailyCount ?? 0)}</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#5C4A38]">{ui.plazaSubtitle}</p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onClose();
            }}
            aria-label={ui.plazaCloseAria}
            className="teak-btn inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        {/* Weekly Folk Challenge Banner */}
        <section
          data-testid="plaza-weekly-banner"
          className="border-b border-[#DFD2B8] bg-gradient-to-r from-[#FFF9EC] via-[#F9EDD4] to-[#FFF9EC] px-4 py-2.5 sm:px-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div
                className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 bg-[#FFFDF8] p-1 shadow-sm"
                style={{ borderColor: weekly.theme.accentHex }}
              >
                <img
                  src={MASCOT_THUMBS[weekly.theme.featuredBaseId]}
                  alt=""
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: weekly.theme.accentHex }}
                  >
                    {ui.weeklyBadge(weekly.weekId)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#6B5440] tabular-nums">
                    <Clock className="size-3" aria-hidden="true" />
                    {ui.weeklyDaysLeft(weekly.daysRemaining)}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-serif text-sm font-extrabold text-[#1C140D]">
                  {weekly.theme.titles[lang]}
                </p>
                <p className="line-clamp-1 text-[11px] font-medium text-[#5C4A38]">
                  {weekly.theme.prompts[lang]}
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="plaza-weekly-craft-btn"
              onClick={() => {
                playGameSfx('sfx-whistle-tote', 0.65);
                onCraftWeeklyTheme(weekly.theme.id);
              }}
              className="lacquer-btn inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>{ui.weeklyCraftCta}</span>
            </button>
          </div>
        </section>

        {/* Primary Tabs + Filters */}
        <div className="flex flex-col gap-2 border-b border-[#DFD2B8] bg-[#FBF6EA] px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="paper-inset inline-flex rounded-xl p-1">
              <button
                type="button"
                data-testid="plaza-tab-gallery"
                aria-pressed={tab === 'gallery'}
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.45);
                  setTab('gallery');
                }}
                className={cn(
                  'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition-colors',
                  tab === 'gallery'
                    ? 'bg-[#1C140D] text-[#FFFDF8]'
                    : 'text-[#5C4A38] hover:text-[#1C140D]',
                )}
              >
                <Globe className="size-3.5" aria-hidden="true" />
                <span>{ui.tabGallery}</span>
              </button>
              <button
                type="button"
                data-testid="plaza-tab-leaderboards"
                aria-pressed={tab === 'leaderboards'}
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.45);
                  setTab('leaderboards');
                }}
                className={cn(
                  'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition-colors',
                  tab === 'leaderboards'
                    ? 'bg-[#1C140D] text-[#FFFDF8]'
                    : 'text-[#5C4A38] hover:text-[#1C140D]',
                )}
              >
                <Trophy className="size-3.5" aria-hidden="true" />
                <span>{ui.tabLeaderboards}</span>
              </button>
            </div>

            {tab === 'gallery' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="plaza-theme-filter-btn"
                  aria-pressed={themeFilter !== 'all'}
                  onClick={() => {
                    playGameSfx('sfx-bamboo-tap', 0.45);
                    setThemeFilter((prev) => (prev === 'all' ? weekly.theme.id : 'all'));
                  }}
                  className={cn(
                    'teak-btn inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold',
                    themeFilter !== 'all' && 'is-active',
                  )}
                >
                  <Sparkles className="size-3" aria-hidden="true" />
                  <span>{themeFilter === 'all' ? ui.weeklyFilterAll : ui.weeklyFilterOnly}</span>
                </button>
                <div className="paper-inset inline-flex rounded-lg p-0.5">
                  <button
                    type="button"
                    data-testid="plaza-sort-newest"
                    aria-pressed={sortMode === 'newest'}
                    onClick={() => {
                      playGameSfx('sfx-bamboo-tap', 0.45);
                      setSortMode('newest');
                    }}
                    className={cn(
                      'min-h-7 cursor-pointer rounded-md px-2.5 text-[11px] font-bold',
                      sortMode === 'newest' ? 'bg-[#C93B2B] text-white' : 'text-[#5C4A38]',
                    )}
                  >
                    {ui.sortNewest}
                  </button>
                  <button
                    type="button"
                    data-testid="plaza-sort-reactions"
                    aria-pressed={sortMode === 'reactions'}
                    onClick={() => {
                      playGameSfx('sfx-bamboo-tap', 0.45);
                      setSortMode('reactions');
                    }}
                    className={cn(
                      'min-h-7 cursor-pointer rounded-md px-2.5 text-[11px] font-bold',
                      sortMode === 'reactions' ? 'bg-[#C93B2B] text-white' : 'text-[#5C4A38]',
                    )}
                  >
                    {ui.sortMostReacted}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-[#5C4A38] tabular-nums">
                  {ui.yourBestRushLabel(bestRushScore)}
                </span>
                <div className="paper-inset inline-flex rounded-lg p-0.5">
                  <button
                    type="button"
                    data-testid="plaza-board-weekly"
                    aria-pressed={boardWindow === 'weekly'}
                    onClick={() => {
                      playGameSfx('sfx-bamboo-tap', 0.45);
                      setBoardWindow('weekly');
                    }}
                    className={cn(
                      'min-h-7 cursor-pointer rounded-md px-2.5 text-[11px] font-bold',
                      boardWindow === 'weekly' ? 'bg-[#C93B2B] text-white' : 'text-[#5C4A38]',
                    )}
                  >
                    {ui.leaderboardWeeklyTab}
                  </button>
                  <button
                    type="button"
                    data-testid="plaza-board-alltime"
                    aria-pressed={boardWindow === 'alltime'}
                    onClick={() => {
                      playGameSfx('sfx-bamboo-tap', 0.45);
                      setBoardWindow('alltime');
                    }}
                    className={cn(
                      'min-h-7 cursor-pointer rounded-md px-2.5 text-[11px] font-bold',
                      boardWindow === 'alltime' ? 'bg-[#C93B2B] text-white' : 'text-[#5C4A38]',
                    )}
                  >
                    {ui.leaderboardAllTimeTab}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 7-Language Filter Bar */}
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              data-plaza-lang="all"
              aria-pressed={langFilter === 'all'}
              onClick={() => {
                playGameSfx('sfx-bamboo-tap', 0.45);
                setLangFilter('all');
              }}
              className={cn(
                'min-h-7 shrink-0 cursor-pointer rounded-full border px-2.5 font-mono text-[11px] font-extrabold transition-colors',
                langFilter === 'all'
                  ? 'border-[#1C140D] bg-[#1C140D] text-[#FFFDF8]'
                  : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#5C4A38] hover:border-[#916033]',
              )}
            >
              {ui.filterAllLangs}
            </button>
            {GAME_LANG_ORDER.map((code) => {
              const p = GAME_LANG_PROFILES[code];
              const active = langFilter === code;
              return (
                <button
                  key={code}
                  type="button"
                  data-plaza-lang={code}
                  aria-pressed={active}
                  title={p.nameNative}
                  onClick={() => {
                    playGameSfx('sfx-bamboo-tap', 0.45);
                    setLangFilter(code);
                  }}
                  className={cn(
                    'min-h-7 shrink-0 cursor-pointer rounded-full border px-2.5 font-mono text-[11px] font-extrabold transition-colors',
                    active
                      ? 'border-[#8F2217] bg-[#C93B2B] text-white'
                      : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#5C4A38] hover:border-[#916033]',
                  )}
                >
                  {p.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          {snapshot && !snapshot.online && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-[#DFD2B8] bg-[#F5ECD8] px-3 py-1.5 text-[11px] font-semibold text-[#6B5440]">
              <WifiOff className="size-3.5 shrink-0 text-[#916033]" aria-hidden="true" />
              <span>{ui.offlineHint}</span>
            </div>
          )}

          {loading && !snapshot ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-52 animate-pulse rounded-2xl border border-[#DFD2B8] bg-[#F3E7D0]/60"
                />
              ))}
            </div>
          ) : tab === 'gallery' ? (
            snapshot && snapshot.figurines.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {snapshot.figurines.map((item) => {
                  const blend = mixPigments(item.dna.p1, item.dna.p2, 1);
                  const itemProf = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
                  const accThumb = item.dna.accId !== 'none' ? ACC_THUMBS[item.dna.accId] : null;
                  const viewerList = snapshot.viewerReactions[item.id] ?? [];

                  return (
                    <article
                      key={item.id}
                      data-testid={`plaza-card-${item.id}`}
                      className="paper-card flex flex-col justify-between gap-2 rounded-2xl p-2.5"
                    >
                      <div>
                        {/* Figurine Visual */}
                        <div className="relative flex h-24 items-center justify-center rounded-xl bg-[#F3E7D0] p-2">
                          <img
                            src={MASCOT_THUMBS[item.dna.baseId] ?? MASCOT_THUMBS.carp}
                            alt={viewProfile.bases[item.dna.baseId].native}
                            className="h-full w-full object-contain"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1.5 right-1.5 size-4 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: blend.hex }}
                          />
                          {accThumb && (
                            <img
                              src={accThumb}
                              alt=""
                              aria-hidden="true"
                              className="absolute left-1.5 top-1.5 size-6 rounded-lg border border-[#DFD2B8] bg-[#FFFDF8] object-contain p-0.5"
                            />
                          )}
                          {item.parentId && (
                            <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#1C140D]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FFFDF8]">
                              <Shuffle className="size-2.5" aria-hidden="true" />
                              <span>{ui.remixBadge}</span>
                            </span>
                          )}
                        </div>

                        {/* Metadata */}
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-extrabold text-[#1C140D]">
                            {viewProfile.bases[item.dna.baseId].native}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <span className="rounded bg-[#C93B2B] px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-white">
                              {itemProf.code}
                            </span>
                            <span className="rounded border border-[#DFD2B8] bg-[#FFFDF8] px-1 py-0.5 font-mono text-[9px] font-bold text-[#5C4A38]">
                              {item.country}
                            </span>
                          </div>
                        </div>

                        {item.remixCount > 0 && (
                          <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#6B5440] tabular-nums">
                            {ui.remixCountLabel(item.remixCount)}
                          </p>
                        )}
                      </div>

                      {/* Preset Reactions */}
                      <div className="flex flex-col gap-1.5">
                        <div className="grid grid-cols-4 gap-1">
                          {PLAZA_REACTION_IDS.map((rId) => {
                            const Icon = REACTION_ICONS[rId];
                            const active = viewerList.includes(rId);
                            const count = item.reactions[rId] ?? 0;
                            return (
                              <button
                                key={rId}
                                type="button"
                                data-testid={`react-${item.id}-${rId}`}
                                aria-label={`${ui.reactionLabels[rId]} (${count})`}
                                aria-pressed={active}
                                disabled={active || reactingKey === `${item.id}:${rId}`}
                                onClick={() => void handleReact(item.id, rId)}
                                className={cn(
                                  'inline-flex min-h-7 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-0.5 font-mono text-[10px] font-bold tabular-nums transition-colors',
                                  active
                                    ? 'border-[#C93B2B] bg-[#FDECE8] text-[#8F2217]'
                                    : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#5C4A38] hover:border-[#916033] hover:text-[#1C140D]',
                                )}
                              >
                                <Icon className="size-3" aria-hidden="true" />
                                <span>{count}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* One-Tap Remix CTA */}
                        <button
                          type="button"
                          data-testid={`remix-btn-${item.id}`}
                          onClick={() => {
                            playGameSfx('sfx-whistle-tote', 0.65);
                            onRemixFigurine(item);
                          }}
                          className="teak-btn inline-flex min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-extrabold"
                        >
                          <Shuffle className="size-3.5" aria-hidden="true" />
                          <span>{ui.remixBtn}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-sm font-medium text-[#5C4A38]">
                <Sparkles className="size-8 text-[#D7A764]" aria-hidden="true" />
                <p>{ui.emptyGalleryText}</p>
                <button
                  type="button"
                  onClick={() => void loadPlaza()}
                  className="teak-btn mt-1 rounded-xl px-3 py-1.5 text-xs font-bold"
                >
                  {ui.weeklyFilterAll}
                </button>
              </div>
            )
          ) : activeLeaderboard.length > 0 ? (
            <div className="paper-card overflow-hidden rounded-2xl">
              <div className="grid grid-cols-[44px_1fr_76px_96px] items-center border-b border-[#DFD2B8] bg-[#F5ECD8] px-3 py-2 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#5C4A38]">
                <span>{ui.leaderboardRankCol}</span>
                <span>{ui.leaderboardRegionCol}</span>
                <span className="text-right">{ui.leaderboardServedCol}</span>
                <span className="text-right">{ui.leaderboardScoreCol}</span>
              </div>
              <ul className="divide-y divide-[#EDE2CC]">
                {activeLeaderboard.map((row, idx) => {
                  const rowProf = GAME_LANG_PROFILES[row.lang] ?? GAME_LANG_PROFILES.en;
                  return (
                    <li
                      key={row.id}
                      className="grid grid-cols-[44px_1fr_76px_96px] items-center px-3 py-2 text-xs"
                    >
                      <span
                        className={cn(
                          'font-mono font-extrabold tabular-nums',
                          idx === 0
                            ? 'text-[#B45309]'
                            : idx === 1
                              ? 'text-[#475569]'
                              : idx === 2
                                ? 'text-[#9A3412]'
                                : 'text-[#6B5440]',
                        )}
                      >
                        #{idx + 1}
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        <img
                          src={MASCOT_THUMBS[row.mascotId] ?? MASCOT_THUMBS.carp}
                          alt=""
                          className="size-7 shrink-0 rounded-lg bg-[#F3E7D0] object-contain p-0.5"
                        />
                        <span className="rounded bg-[#C93B2B] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                          {rowProf.code}
                        </span>
                        <span className="rounded border border-[#DFD2B8] bg-[#FFFDF8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#5C4A38]">
                          {row.country}
                        </span>
                      </div>
                      <span className="text-right font-mono font-bold text-[#5C4A38] tabular-nums">
                        {row.served}
                      </span>
                      <span className="text-right font-mono text-sm font-extrabold text-[#1C140D] tabular-nums">
                        {row.score}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-10 text-center text-sm font-medium text-[#5C4A38]">
              <Trophy className="size-8 text-[#D7A764]" aria-hidden="true" />
              <p>{ui.emptyLeaderboardText}</p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
