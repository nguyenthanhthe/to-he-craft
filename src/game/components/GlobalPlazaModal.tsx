/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Global Plaza Modal/Drawer (`GlobalPlazaModal.tsx`).
 *
 * Three tabs:
 *  1. Recent Figurines (`gallery`): persistent community figurines across all 7 languages with country & language badges.
 *  2. Daily Craft Counter (`daily`): global today & all-time completion counts, language & region breakdown.
 *  3. 60s Rush Leaderboard (`rush`): daily & all-time top scores alongside the player's local best.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Flame,
  Globe,
  RefreshCw,
  Sparkles,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  type GameLangId,
} from '@/game/data/lexicon';
import { getPlazaStrings } from '@/game/data/plazaStrings';
import { playGameSfx } from '@/game/audio/soundEngine';
import {
  countryCodeToFlag,
  fetchDailyCounter,
  fetchGlobalPlaza,
  fetchRushLeaderboard,
  type DailyCounterResponse,
  type GlobalPlazaResponse,
  type RushLeaderboardResponse,
} from '@/lib/globalPlaza';
import { cn } from '@/lib/utils';

export type PlazaTab = 'gallery' | 'daily' | 'rush';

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

export interface GlobalPlazaModalProps {
  open: boolean;
  lang: GameLangId;
  initialTab?: PlazaTab;
  bestRushScore?: number;
  dailyCompletedToday?: boolean;
  onStartDaily?: () => void;
  onDailyCountLoaded?: (todayCount: number) => void;
  onClose: () => void;
}

export function GlobalPlazaModal(props: GlobalPlazaModalProps) {
  if (!props.open) return null;
  return <GlobalPlazaDialog {...props} />;
}

function GlobalPlazaDialog({
  lang,
  initialTab = 'gallery',
  bestRushScore = 0,
  dailyCompletedToday = false,
  onStartDaily,
  onDailyCountLoaded,
  onClose,
}: GlobalPlazaModalProps) {
  const copy = getPlazaStrings(lang);
  const viewProfile = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [tab, setTab] = useState<PlazaTab>(initialTab);
  const [langFilter, setLangFilter] = useState<GameLangId | 'all'>('all');
  const [rushScope, setRushScope] = useState<'daily' | 'allTime'>('daily');
  const [loading, setLoading] = useState<boolean>(true);
  const [plazaData, setPlazaData] = useState<GlobalPlazaResponse | null>(null);
  const [dailyData, setDailyData] = useState<DailyCounterResponse | null>(null);
  const [rushData, setRushData] = useState<RushLeaderboardResponse | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dlg.open) {
      try {
        dlg.showModal();
      } catch {
        // Fallback if already open
      }
    }
    return () => {
      if (dlg.open) dlg.close();
      opener?.focus?.();
    };
  }, []);

  const loadActiveTab = useCallback(
    async (activeTab: PlazaTab, filter: GameLangId | 'all') => {
      setLoading(true);
      if (activeTab === 'gallery') {
        const res = await fetchGlobalPlaza(filter, 36);
        setPlazaData(res);
      } else if (activeTab === 'daily') {
        const res = await fetchDailyCounter();
        setDailyData(res);
        if (res.ok && onDailyCountLoaded) {
          onDailyCountLoaded(res.todayCount);
        }
      } else {
        const res = await fetchRushLeaderboard({ lang: filter, limit: 20 });
        setRushData(res);
      }
      setLoading(false);
    },
    [onDailyCountLoaded],
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      if (tab === 'gallery') {
        const res = await fetchGlobalPlaza(langFilter, 36);
        if (!cancelled) setPlazaData(res);
      } else if (tab === 'daily') {
        const res = await fetchDailyCounter();
        if (!cancelled) {
          setDailyData(res);
          if (res.ok && onDailyCountLoaded) onDailyCountLoaded(res.todayCount);
        }
      } else {
        const res = await fetchRushLeaderboard({ lang: langFilter, limit: 20 });
        if (!cancelled) setRushData(res);
      }
      if (!cancelled) setLoading(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [tab, langFilter, onDailyCountLoaded]);

  const formatRelativeTime = (createdAt: number, serverTime: number): string => {
    const diffSec = Math.max(0, Math.floor((serverTime - createdAt) / 1000));
    if (diffSec < 60) return copy.justNow;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return copy.minutesAgo(mins);
    const hours = Math.floor(mins / 60);
    if (hours < 24) return copy.hoursAgo(hours);
    const days = Math.floor(hours / 24);
    return copy.daysAgo(days);
  };

  const isOffline =
    (tab === 'gallery' && Boolean(plazaData?.offline)) ||
    (tab === 'daily' && Boolean(dailyData?.offline)) ||
    (tab === 'rush' && Boolean(rushData?.offline));

  const rushEntries =
    rushScope === 'daily' ? (rushData?.daily ?? []) : (rushData?.allTime ?? []);

  return (
    <dialog
      ref={dialogRef}
      data-testid="global-plaza-dialog"
      aria-labelledby="global-plaza-title"
      onCancel={(e) => {
        e.preventDefault();
        playGameSfx('sfx-bamboo-tap', 0.45);
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playGameSfx('sfx-bamboo-tap', 0.45);
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(94vw,640px)] overflow-visible bg-transparent p-0 backdrop:bg-[#2A1C10]/50 backdrop:backdrop-blur-[3px]"
    >
      <div className="paper-card flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-3xl p-4 text-[#1C140D] sm:p-5">
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#DFD2B8] pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#F7E2B8] text-[#916033] ring-1 ring-[#D7A764]">
              <Globe className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="global-plaza-title"
                className="truncate font-serif text-lg font-extrabold text-[#1C140D] sm:text-xl"
              >
                {copy.title}
              </h2>
              <p className="truncate text-[11px] font-medium text-[#5B4A3A] sm:text-xs">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playGameSfx('sfx-bamboo-tap', 0.45);
                void loadActiveTab(tab, langFilter);
              }}
              aria-label={copy.refreshAria}
              className="teak-btn inline-flex size-9 cursor-pointer items-center justify-center rounded-xl"
            >
              <RefreshCw
                className={cn('size-4', loading && 'animate-spin')}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => {
                playGameSfx('sfx-bamboo-tap', 0.45);
                onClose();
              }}
              aria-label={copy.closeAria}
              data-testid="plaza-close-btn"
              className="teak-btn inline-flex size-9 cursor-pointer items-center justify-center rounded-xl"
            >
              <X className="size-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3 Primary Tabs */}
        <div
          role="tablist"
          aria-label={copy.title}
          className="mb-3 grid grid-cols-3 gap-1.5"
        >
          {(
            [
              { id: 'gallery', label: copy.tabGallery, Icon: Sparkles },
              { id: 'daily', label: copy.tabDaily, Icon: CalendarCheck },
              { id: 'rush', label: copy.tabRush, Icon: Trophy },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-plaza-tab={id}
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.45);
                  setTab(id);
                }}
                className={cn(
                  'bamboo-chip inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold',
                  active && 'is-active',
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* 7-Language Filter Chips (Gallery & Rush tabs) */}
        {(tab === 'gallery' || tab === 'rush') && (
          <div
            role="group"
            aria-label={copy.filterAll}
            className="no-scrollbar mb-3 flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            <button
              type="button"
              data-plaza-lang="all"
              aria-pressed={langFilter === 'all'}
              onClick={() => {
                playGameSfx('sfx-bamboo-tap', 0.4);
                setLangFilter('all');
              }}
              className={cn(
                'min-h-8 shrink-0 cursor-pointer rounded-full border px-2.5 text-[11px] font-bold transition-colors',
                langFilter === 'all'
                  ? 'border-[#8F2217] bg-[#C93B2B] text-white'
                  : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#5B4A3A] hover:bg-[#F3E7D0]',
              )}
            >
              {copy.filterAll}
            </button>
            {GAME_LANG_ORDER.map((code) => {
              const p = GAME_LANG_PROFILES[code];
              const active = langFilter === code;
              const count = tab === 'gallery' ? plazaData?.langCounts?.[code] : undefined;
              return (
                <button
                  key={code}
                  type="button"
                  data-plaza-lang={code}
                  aria-pressed={active}
                  title={p.nameNative}
                  onClick={() => {
                    playGameSfx('sfx-bamboo-tap', 0.4);
                    setLangFilter(code);
                  }}
                  className={cn(
                    'inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 font-mono text-[11px] font-extrabold transition-colors',
                    active
                      ? 'border-[#1C140D] bg-[#1C140D] text-[#FFFDF8]'
                      : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#5B4A3A] hover:bg-[#F3E7D0]',
                  )}
                >
                  <span>{p.code}</span>
                  {typeof count === 'number' && count > 0 && (
                    <span className="text-[10px] opacity-75">{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Offline Notice */}
        {isOffline && !loading && (
          <div
            role="status"
            className="mb-2.5 flex items-center gap-2 rounded-xl border border-[#D7A764]/60 bg-[#FFF7E6] px-3 py-2 text-[11px] font-semibold text-[#7A4E0C]"
          >
            <WifiOff className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.offlineNote}</span>
          </div>
        )}

        {/* Tab Body */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-xs font-semibold text-[#5B4A3A]">
              <RefreshCw className="size-6 animate-spin text-[#916033]" aria-hidden="true" />
              <span>{copy.loading}</span>
            </div>
          ) : tab === 'gallery' ? (
            /* TAB 1: RECENT FIGURINES */
            <div className="space-y-2.5">
              {plazaData && plazaData.totalCount > 0 && (
                <p className="text-right font-mono text-[11px] font-bold text-[#6B5440]">
                  {copy.galleryCountLabel(plazaData.totalCount)}
                </p>
              )}
              {!plazaData || plazaData.entries.length === 0 ? (
                <div className="paper-inset flex flex-col items-center gap-2 rounded-2xl px-4 py-10 text-center text-xs font-semibold text-[#5B4A3A]">
                  <Sparkles className="size-8 text-[#D7A764]" aria-hidden="true" />
                  <p>{copy.galleryEmpty}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {plazaData.entries.map((entry) => {
                    const entryProf = GAME_LANG_PROFILES[entry.lang] ?? GAME_LANG_PROFILES.en;
                    const blend = mixPigments(entry.dna.p1, entry.dna.p2, 1);
                    const flag = countryCodeToFlag(entry.country);
                    const accThumb =
                      entry.dna.accId !== 'none'
                        ? PROP_THUMBS[entry.dna.accId as Exclude<AccessoryId, 'none'>]
                        : null;
                    return (
                      <article
                        key={entry.id}
                        data-testid="plaza-figurine-card"
                        className="paper-inset flex flex-col items-center gap-1.5 rounded-2xl p-2.5 text-center"
                      >
                        <div className="relative flex size-16 items-center justify-center rounded-xl bg-[#F3E7D0] p-1">
                          <img
                            src={MASCOT_THUMBS[entry.dna.baseId] ?? MASCOT_THUMBS.carp}
                            alt={viewProfile.bases[entry.dna.baseId]?.native ?? entry.dna.baseId}
                            className="h-full w-full object-contain"
                          />
                          <span
                            className="absolute bottom-1 right-1 size-3.5 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: blend.hex }}
                            title={blend.nameEn}
                          />
                          {accThumb && (
                            <img
                              src={accThumb}
                              alt=""
                              className="absolute -left-1 -top-1 size-6 rounded-full border border-[#DFD2B8] bg-[#FFFDF8] p-0.5 object-contain shadow-sm"
                            />
                          )}
                        </div>
                        <span className="max-w-full truncate text-xs font-extrabold text-[#1C140D]">
                          {viewProfile.bases[entry.dna.baseId]?.native ?? entry.dna.baseId}
                        </span>
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          <span className="rounded bg-[#C93B2B] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                            {entryProf.code}
                          </span>
                          {entry.country && (
                            <span className="rounded bg-[#F3E7D0] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#3F3024]">
                              {flag ? `${flag} ` : ''}
                              {entry.country}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[9.5px] text-[#6B5440]">
                          {formatRelativeTime(entry.createdAt, plazaData.serverTime)}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : tab === 'daily' ? (
            /* TAB 2: DAILY CRAFT COUNTER */
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="paper-inset flex flex-col items-center rounded-2xl px-3 py-4 text-center">
                  <span className="text-[11px] font-bold text-[#6B5440]">
                    {copy.dailyTodayLabel}
                  </span>
                  <span
                    data-testid="plaza-daily-today-count"
                    className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-[#C93B2B]"
                  >
                    {dailyData?.todayCount ?? 0}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-[#6B5440]">
                    {dailyData?.dateKey ?? new Date().toISOString().slice(0, 10)}
                  </span>
                </div>
                <div className="paper-inset flex flex-col items-center rounded-2xl px-3 py-4 text-center">
                  <span className="text-[11px] font-bold text-[#6B5440]">
                    {copy.dailyAllTimeLabel}
                  </span>
                  <span className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-[#1C140D]">
                    {dailyData?.totalCount ?? 0}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-[#6B5440]">
                    7 {copy.filterAll}
                  </span>
                </div>
              </div>

              {/* Player daily status */}
              <div className="paper-inset flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex size-8 shrink-0 items-center justify-center rounded-full',
                      dailyCompletedToday
                        ? 'bg-[#DCF2E3] text-[#15803D]'
                        : 'bg-[#E2E9FB] text-[#1D4ED8]',
                    )}
                  >
                    {dailyCompletedToday ? (
                      <Check className="size-4" aria-hidden="true" />
                    ) : (
                      <CalendarCheck className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <p className="text-xs font-bold text-[#1C140D]">
                    {dailyCompletedToday ? copy.dailyYourStatusDone : copy.dailyYourStatusPending}
                  </p>
                </div>
                {onStartDaily && !dailyCompletedToday && (
                  <button
                    type="button"
                    onClick={() => {
                      playGameSfx('sfx-clay-pop', 0.65);
                      onClose();
                      onStartDaily();
                    }}
                    className="lacquer-btn inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
                  >
                    <CalendarCheck className="size-3.5" aria-hidden="true" />
                    <span>{copy.dailyPlayCta}</span>
                  </button>
                )}
              </div>

              {/* Language breakdown */}
              <div className="paper-inset rounded-2xl p-3">
                <h3 className="mb-2 text-xs font-extrabold text-[#5B4A3A]">
                  {copy.dailyByLangHeading}
                </h3>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {GAME_LANG_ORDER.map((code) => {
                    const p = GAME_LANG_PROFILES[code];
                    const cnt = dailyData?.byLang?.[code] ?? 0;
                    return (
                      <div
                        key={code}
                        className="flex flex-col items-center rounded-xl bg-[#FFFDF8] px-1 py-1.5 ring-1 ring-[#DFD2B8]"
                      >
                        <span className="font-mono text-[10px] font-extrabold text-[#916033]">
                          {p.code}
                        </span>
                        <span className="mt-0.5 font-mono text-xs font-extrabold tabular-nums text-[#1C140D]">
                          {cnt}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Regions breakdown */}
              {dailyData && dailyData.byCountry.length > 0 && (
                <div className="paper-inset rounded-2xl p-3">
                  <h3 className="mb-2 text-xs font-extrabold text-[#5B4A3A]">
                    {copy.dailyByCountryHeading}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {dailyData.byCountry.map((item) => (
                      <span
                        key={item.country}
                        className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#1C140D] ring-1 ring-[#DFD2B8]"
                      >
                        <span>{countryCodeToFlag(item.country)}</span>
                        <span>{item.country}</span>
                        <span className="text-[#C93B2B]">{item.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* TAB 3: 60s RUSH LEADERBOARD */
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-[#DFD2B8] bg-[#FFFDF8] p-0.5">
                  {(
                    [
                      { id: 'daily', label: copy.rushTodayTab },
                      { id: 'allTime', label: copy.rushAllTimeTab },
                    ] as const
                  ).map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      data-rush-scope={id}
                      aria-pressed={rushScope === id}
                      onClick={() => {
                        playGameSfx('sfx-bamboo-tap', 0.4);
                        setRushScope(id);
                      }}
                      className={cn(
                        'min-h-8 cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors',
                        rushScope === id
                          ? 'bg-[#C93B2B] text-white'
                          : 'text-[#5B4A3A] hover:bg-[#F3E7D0]',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="paper-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold">
                  <Flame className="size-3.5 text-[#C93B2B]" aria-hidden="true" />
                  <span className="text-[#5B4A3A]">{copy.rushYourBestLabel}:</span>
                  <span className="font-mono tabular-nums text-[#1C140D]">{bestRushScore}</span>
                </div>
              </div>

              {rushEntries.length === 0 ? (
                <div className="paper-inset flex flex-col items-center gap-2 rounded-2xl px-4 py-10 text-center text-xs font-semibold text-[#5B4A3A]">
                  <Trophy className="size-8 text-[#D7A764]" aria-hidden="true" />
                  <p>{copy.rushEmpty}</p>
                </div>
              ) : (
                <ol className="space-y-1.5">
                  {rushEntries.map((row, index) => {
                    const rankNum = index + 1;
                    const p = GAME_LANG_PROFILES[row.lang] ?? GAME_LANG_PROFILES.en;
                    const flag = countryCodeToFlag(row.country);
                    return (
                      <li
                        key={row.id}
                        data-testid="plaza-rush-row"
                        className="paper-inset flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              'inline-flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-extrabold',
                              rankNum === 1
                                ? 'bg-[#F5C542] text-[#1C140D]'
                                : rankNum === 2
                                  ? 'bg-[#D6D3CE] text-[#1C140D]'
                                  : rankNum === 3
                                    ? 'bg-[#DDA168] text-[#1C140D]'
                                    : 'bg-[#F3E7D0] text-[#5B4A3A]',
                            )}
                          >
                            {rankNum}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#C93B2B] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                              {p.code}
                            </span>
                            {row.country && (
                              <span className="rounded bg-[#FFFDF8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#3F3024] ring-1 ring-[#DFD2B8]">
                                {flag ? `${flag} ` : ''}
                                {row.country}
                              </span>
                            )}
                            {row.ordersServed > 0 && (
                              <span className="text-[11px] font-semibold text-[#6B5440]">
                                {copy.rushOrdersUnit(row.ordersServed)}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-base font-extrabold tabular-nums text-[#C93B2B]">
                          {row.score}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
