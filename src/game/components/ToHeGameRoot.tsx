/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Root Pure Web Game Controller (`ToHeGameRoot`) for `/`.
 *
 * - Default visit (`/`): full-screen `LandingScreen` -> `GameStallScreen`.
 * - Stage Express (`/?wall=CODE`): jumps directly into fast styling & upward-flick planting.
 * - Legacy classroom link (`/?pin=123456`): silently forwards to `/study?pin=123456`.
 * - ONE authoritative `lang` (store v4) drives 100% of UI, guest dialogue, `<html lang>`,
 *   `document.title` and audio. `glossLang` (off | vi | en) is the only extra meaning layer.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BookOpen, Camera, Download, Mic, Sparkles, Star, X } from 'lucide-react';
import {
  getGameAudioState,
  hydrateGameAudioPrefs,
  playGameSfx,
  setGameBgmEnabled,
  setGameMuted,
  subscribeGameAudio,
} from '@/game/audio/soundEngine';
import { GAME_LANG_PROFILES, type GameLangId } from '@/game/data/lexicon';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { useToHeGameStore, type CollectedToHe } from '@/game/store/game-ui-store';
import { CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { PostcardModal } from '@/atelier/components/PostcardModal';
import { buildStudyPinUrl, parseGameDeepLink, type RushBeatTarget } from '@/lib/routes';
import { LandingScreen } from './LandingScreen';
import { GameStallScreen, type PlayMode } from './GameStallScreen';
import { FriendShowcaseModal } from './FriendShowcaseModal';
import { PhotoBoothModal } from './PhotoBoothModal';
import { PhrasebookModal } from './PhrasebookModal';
import { FeedbackModal } from './FeedbackModal';

const emptySubscribe = () => () => {};
function readUrlSearch(): string {
  if (typeof window === 'undefined') return '';
  return window.location.search;
}

const HTML_LANG: Record<GameLangId, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
  fr: 'fr',
  cn: 'zh-CN',
  ru: 'ru',
  vi: 'vi',
};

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

export function ToHeGameRoot() {
  const searchStr = useSyncExternalStore(emptySubscribe, readUrlSearch, () => '');
  const deepLink = useMemo(() => parseGameDeepLink(searchStr), [searchStr]);
  const { wallCode, legacyPin } = deepLink;

  const lang = useToHeGameStore((s) => s.lang);
  const glossLang = useToHeGameStore((s) => s.glossLang);
  const atmosphereOverride = useToHeGameStore((s) => s.atmosphereOverride);
  const coins = useToHeGameStore((s) => s.coins);
  const streak = useToHeGameStore((s) => s.streak);
  const unlockedMascots = useToHeGameStore((s) => s.unlockedMascots);
  const unlockedGlaze = useToHeGameStore((s) => s.unlockedGlaze);
  const completedOrderIds = useToHeGameStore((s) => s.completedOrderIds);
  const coachSeen = useToHeGameStore((s) => s.coachSeen);
  const hasHydrated = useToHeGameStore((s) => s.hasHydrated);
  const collection = useToHeGameStore((s) => s.collection);
  const bestRushScore = useToHeGameStore((s) => s.bestRushScore);
  const dailyCompletedDates = useToHeGameStore((s) => s.dailyCompletedDates);
  const discoveredWordKeys = useToHeGameStore((s) => s.discoveredWordKeys);
  const glazeEnabled = useToHeGameStore((s) => s.glazeEnabled);
  const setLang = useToHeGameStore((s) => s.setLang);
  const cycleGlossLang = useToHeGameStore((s) => s.cycleGlossLang);
  const setAtmosphereOverride = useToHeGameStore((s) => s.setAtmosphereOverride);
  const applyCraftReward = useToHeGameStore((s) => s.applyCraftReward);
  const markCoachSeen = useToHeGameStore((s) => s.markCoachSeen);
  const recordRushScore = useToHeGameStore((s) => s.recordRushScore);
  const markDailyCompleted = useToHeGameStore((s) => s.markDailyCompleted);
  const markWordDiscovered = useToHeGameStore((s) => s.markWordDiscovered);
  const toggleGlaze = useToHeGameStore((s) => s.toggleGlaze);
  const addCollectionItem = useToHeGameStore((s) => s.addCollectionItem);

  const [view, setView] = useState<'landing' | 'play'>(() =>
    wallCode || deepLink.mode === 'rush' || deepLink.mode === 'daily' ? 'play' : 'landing',
  );
  const [playMode, setPlayMode] = useState<PlayMode>(() =>
    wallCode
      ? 'stage-express'
      : deepLink.mode === 'rush'
        ? 'rush'
        : deepLink.mode === 'daily'
          ? 'daily'
          : 'orders',
  );
  const [userNavigated, setUserNavigated] = useState(false);
  const [showcaseDismissed, setShowcaseDismissed] = useState(false);
  const [initialFreeDna, setInitialFreeDna] = useState<FigurineDNA | null>(null);
  const [rushBeatTargetOverride, setRushBeatTargetOverride] = useState<RushBeatTarget | null | undefined>(
    undefined,
  );
  const [albumOpen, setAlbumOpen] = useState(false);
  const [phrasebookOpen, setPhrasebookOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackInitialStar, setFeedbackInitialStar] = useState(0);
  const [albumPostcard, setAlbumPostcard] = useState<PostcardPayload | null>(null);
  const [albumPhotoItem, setAlbumPhotoItem] = useState<CollectedToHe | null>(null);
  const albumDialogRef = useRef<HTMLDivElement | null>(null);
  const albumOpenerRef = useRef<HTMLElement | null>(null);
  const albumNestedOpenerRef = useRef<HTMLElement | null>(null);
  const prevAlbumOpenRef = useRef(false);

  useEffect(() => {
    if (albumOpen && !prevAlbumOpenRef.current && typeof document !== 'undefined') {
      albumOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!albumOpen && prevAlbumOpenRef.current) {
      albumOpenerRef.current?.focus();
      albumOpenerRef.current = null;
    }
    prevAlbumOpenRef.current = albumOpen;
  }, [albumOpen]);
  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyCompletedToday = dailyCompletedDates.includes(todayKey);
  const [audioState, setAudioState] = useState<{ muted: boolean; bgm: boolean }>({
    muted: false,
    bgm: true,
  });

  useEffect(() => {
    const unsub = subscribeGameAudio(() => setAudioState(getGameAudioState()));
    const prefs = hydrateGameAudioPrefs();
    // Phones scanning a live auditorium QR (?wall=) start muted without persisting mute
    if (wallCode) {
      setGameMuted(true, false);
    } else {
      queueMicrotask(() => setAudioState(prefs));
    }
    return unsub;
  }, [wallCode]);

  const [deepLinkLangApplied, setDeepLinkLangApplied] = useState(false);

  // Apply deep-link ?lang= once after Zustand store hydrates so persisted lang doesn't overwrite it.
  useEffect(() => {
    if (!hasHydrated || !deepLink.lang || deepLinkLangApplied) return;
    setLang(deepLink.lang);
    queueMicrotask(() => setDeepLinkLangApplied(true));
  }, [hasHydrated, deepLink.lang, deepLinkLangApplied, setLang]);

  const effectiveLang: GameLangId =
    deepLink.lang && !deepLinkLangApplied ? deepLink.lang : lang;

  // Silent backward-compatibility forward for legacy classroom QR (`/?pin=XXXXXX`)
  useEffect(() => {
    if (!legacyPin || typeof window === 'undefined') return;
    window.location.replace(buildStudyPinUrl(window.location.origin, legacyPin));
  }, [legacyPin]);

  const activeView = wallCode
    ? 'play'
    : userNavigated
      ? view
      : deepLink.mode === 'rush' || deepLink.mode === 'daily'
        ? 'play'
        : view;
  const activeMode: PlayMode = wallCode
    ? 'stage-express'
    : userNavigated
      ? playMode
      : deepLink.mode === 'rush'
        ? 'rush'
        : deepLink.mode === 'daily'
          ? 'daily'
          : playMode;
  const activeRushTarget: RushBeatTarget | null =
    rushBeatTargetOverride !== undefined ? rushBeatTargetOverride : deepLink.rushTarget;
  const showFriendShowcase = Boolean(
    !wallCode && !legacyPin && deepLink.dna && !showcaseDismissed,
  );
  const ui = getUiStrings(effectiveLang);

  // Sync <html lang> + browser tab title with the ONE active language on mount, hydration,
  // every language change, and if Next.js streaming metadata touches <title> post-mount.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const expectedLang = HTML_LANG[lang] ?? 'en';
    const expectedTitle = getUiStringsV6(lang).docTitle;
    const apply = () => {
      if (document.documentElement.lang !== expectedLang) {
        document.documentElement.lang = expectedLang;
      }
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };
    apply();
    const rafId = window.requestAnimationFrame(apply);
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [lang, hasHydrated, activeView]);

  const toggleMute = () => setGameMuted(!audioState.muted);
  const startMode = (mode: PlayMode) => {
    setUserNavigated(true);
    if (mode !== 'free') setInitialFreeDna(null);
    if (mode !== 'rush') setRushBeatTargetOverride(null);
    setPlayMode(mode);
    setView('play');
  };

  const openSavedPostcard = (item: CollectedToHe) => {
    playGameSfx('sfx-bamboo-tap', 0.6);
    const prof = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
    const baseMeta = FOLK_BASES.find((b) => b.id === item.dna.baseId) ?? FOLK_BASES[0];
    const accMeta = CULTURAL_ACCESSORIES.find((a) => a.id === item.dna.accId);
    const fallbackCard = prof.handoverCards[1];
    const localizedBridge = getCulturalBridge(item.dna.baseId, item.dna.accId, item.lang, lang);
    setAlbumPostcard({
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
    });
  };

  const viewProfile = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;

  return (
    <>
      {activeView === 'landing' ? (
        <LandingScreen
          lang={effectiveLang}
          glossLang={glossLang}
          muted={audioState.muted}
          collectionCount={collection.length}
          bestRushScore={bestRushScore}
          dailyCompletedToday={dailyCompletedToday}
          coins={coins}
          onSelectLang={setLang}
          onCycleGloss={cycleGlossLang}
          onToggleMute={toggleMute}
          onStartPlay={() => startMode('orders')}
          onStartRush={() => startMode('rush')}
          onStartDaily={() => startMode('daily')}
          onStartFree={() => startMode('free')}
          onOpenPhrasebook={() => setPhrasebookOpen(true)}
          onOpenFeedback={() => {
            setFeedbackInitialStar(0);
            setFeedbackOpen(true);
          }}
        />
      ) : (
        <GameStallScreen
          key={`${activeMode}:${wallCode}:${initialFreeDna ? `${initialFreeDna.baseId}-${initialFreeDna.seed}` : ''}:${activeRushTarget ? activeRushTarget.score : ''}`}
          playMode={activeMode}
          wallCode={wallCode}
          initialFreeDna={activeMode === 'free' ? initialFreeDna : null}
          rushBeatTarget={activeMode === 'rush' ? activeRushTarget : null}
          lang={effectiveLang}
          glossLang={glossLang}
          atmosphereOverride={atmosphereOverride}
          coins={coins}
          streak={streak}
          unlockedMascots={unlockedMascots}
          unlockedGlaze={unlockedGlaze}
          completedOrderCount={completedOrderIds.length}
          muted={audioState.muted}
          bgmOn={audioState.bgm}
          glazeEnabled={glazeEnabled}
          bestRushScore={bestRushScore}
          dailyStreak={dailyCompletedDates.length}
          showInitialCoach={hasHydrated && !coachSeen}
          collectionCount={collection.length}
          onGoHome={() => {
            setUserNavigated(true);
            setInitialFreeDna(null);
            setRushBeatTargetOverride(null);
            setView('landing');
          }}
          onSwitchPlayMode={(nextMode) => {
            setUserNavigated(true);
            if (nextMode !== 'free') setInitialFreeDna(null);
            if (nextMode !== 'rush') setRushBeatTargetOverride(null);
            setPlayMode(nextMode);
          }}
          onSelectLang={setLang}
          onCycleGloss={cycleGlossLang}
          onSetAtmosphere={setAtmosphereOverride}
          onToggleMute={toggleMute}
          onToggleBgm={() => setGameBgmEnabled(!audioState.bgm)}
          onToggleGlaze={toggleGlaze}
          onDismissCoach={markCoachSeen}
          onOpenAlbum={() => setAlbumOpen(true)}
          onOpenPhrasebook={() => setPhrasebookOpen(true)}
          onOpenFeedback={(initialStar = 0) => {
            setFeedbackInitialStar(initialStar);
            setFeedbackOpen(true);
          }}
          onDiscoverWord={markWordDiscovered}
          onRecordRushScore={recordRushScore}
          onCompleteDaily={markDailyCompleted}
          onSaveResult={(item) => addCollectionItem(item)}
          onApplyReward={applyCraftReward}
        />
      )}

      {/* Collection album (light Dó paper shelf + saved postcard / AR recall) */}
      {albumOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tohe-album-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C10]/45 p-4 backdrop-blur-[3px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAlbumOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setAlbumOpen(false);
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
          <div ref={albumDialogRef} className="paper-card flex max-h-[85dvh] w-full max-w-md flex-col rounded-2xl p-4 text-[#1C140D]">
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
                  setAlbumOpen(false);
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
                            albumNestedOpenerRef.current = e.currentTarget;
                            openSavedPostcard(item);
                          }}
                          className="teak-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-bold"
                        >
                          <Download className="size-3" aria-hidden="true" />
                          <span className="truncate">{ui.shelfCardBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            albumNestedOpenerRef.current = e.currentTarget;
                            playGameSfx('sfx-bamboo-tap', 0.6);
                            setAlbumPhotoItem(item);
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
      )}

      {/* Re-open exact preserved Postcard from the album */}
      <PostcardModal
        open={Boolean(albumPostcard)}
        payload={albumPostcard}
        lang={lang}
        glossLang={glossLang}
        onClose={() => {
          setAlbumPostcard(null);
          window.setTimeout(() => albumNestedOpenerRef.current?.focus(), 0);
        }}
      />

      {/* Re-open AR Photo Booth from the album */}
      {albumPhotoItem && (
        <PhotoBoothModal
          open={Boolean(albumPhotoItem)}
          dna={albumPhotoItem.dna}
          lang={lang}
          glossLang={glossLang}
          nativeLine={
            albumPhotoItem.nativeLine ??
            (GAME_LANG_PROFILES[albumPhotoItem.lang] ?? GAME_LANG_PROFILES.en).handoverCards[1]
              .native
          }
          glossLine={
            getCulturalBridge(
              albumPhotoItem.dna.baseId,
              albumPhotoItem.dna.accId,
              albumPhotoItem.lang,
              lang,
            ).title
          }
          onClose={() => {
            setAlbumPhotoItem(null);
            window.setTimeout(() => albumNestedOpenerRef.current?.focus(), 0);
          }}
        />
      )}

      {/* 7-Language Artisan Phrasebook & Mastery Passport */}
      <PhrasebookModal
        open={phrasebookOpen}
        lang={lang}
        glossLang={glossLang}
        initialLang={lang}
        discoveredWordKeys={discoveredWordKeys}
        onDiscoverWord={markWordDiscovered}
        onClose={() => setPhrasebookOpen(false)}
      />

      {/* Friend Figurine Showcase sheet for valid ?dna= deep links */}
      <FriendShowcaseModal
        open={showFriendShowcase}
        dna={deepLink.dna}
        lang={effectiveLang}
        onRemix={(sharedDna) => {
          setShowcaseDismissed(true);
          setInitialFreeDna(sharedDna);
          setRushBeatTargetOverride(null);
          setUserNavigated(true);
          setPlayMode('free');
          setView('play');
        }}
        onStartPlaying={() => {
          setShowcaseDismissed(true);
          setInitialFreeDna(null);
          setRushBeatTargetOverride(null);
          setUserNavigated(true);
          setPlayMode('orders');
          setView('play');
        }}
        onClose={() => setShowcaseDismissed(true)}
      />

      {/* 5-Star Community Review & Feedback -> GitHub Issues */}
      <FeedbackModal
        open={feedbackOpen}
        lang={lang}
        glossLang={glossLang}
        initialRating={feedbackInitialStar}
        onClose={() => setFeedbackOpen(false)}
      />
    </>
  );
}
