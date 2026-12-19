/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Root Pure Web Game Controller (`ToHeGameRoot`) for `/`.
 *
 * - Default visit (`/`): Launches full-screen Cozy Illustrated `LandingScreen` -> `GameStallScreen`.
 * - Stage Express (`/?wall=CODE`): Jumps directly into fast sculpt & upward-flick planting.
 * - Legacy classroom link (`/?pin=123456`): Silently forwards to `/study?pin=123456`.
 * - Tủ Tò He Collection Album preserves each figurine's exact guest dialogue so re-opening
 *   Bilingual PNG Postcards or AR Hand-Tracking Photo Booth always matches that figurine!
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { BookOpen, Camera, Download, Mic, Sparkles, Star, X } from 'lucide-react';
import {
  getGameAudioState,
  hydrateGameAudioPrefs,
  playGameSfx,
  setGameBgmEnabled,
  setGameMuted,
  subscribeGameAudio,
} from '@/game/audio/soundEngine';
import { GAME_LANG_PROFILES } from '@/game/data/lexicon';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { getUiStrings } from '@/game/data/uiStrings';
import {
  resolveUiLang,
  useToHeGameStore,
  type CollectedToHe,
} from '@/game/store/game-ui-store';
import { CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { PostcardModal } from '@/atelier/components/PostcardModal';
import { buildStudyPinUrl, normalizeWallCode } from '@/lib/routes';
import { LandingScreen } from './LandingScreen';
import { GameStallScreen, type PlayMode } from './GameStallScreen';
import { PhotoBoothModal } from './PhotoBoothModal';
import { PhrasebookModal } from './PhrasebookModal';
import { FeedbackModal } from './FeedbackModal';

const emptySubscribe = () => () => {};
function readUrlSearch(): string {
  if (typeof window === 'undefined') return '';
  return window.location.search;
}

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
  const { wallCode, legacyPin } = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const normWall = normalizeWallCode(params.get('wall') ?? '');
    const rawPin = (params.get('pin') ?? '').replace(/\D/g, '');
    return {
      wallCode: normWall.length === 6 ? normWall : '',
      legacyPin: rawPin.length === 6 ? rawPin : '',
    };
  }, [searchStr]);

  const uiLangMode = useToHeGameStore((s) => s.uiLangMode);
  const learningLang = useToHeGameStore((s) => s.learningLang);
  const coachSeen = useToHeGameStore((s) => s.coachSeen);
  const hasHydrated = useToHeGameStore((s) => s.hasHydrated);
  const collection = useToHeGameStore((s) => s.collection);
  const bestRushScore = useToHeGameStore((s) => s.bestRushScore);
  const dailyCompletedDates = useToHeGameStore((s) => s.dailyCompletedDates);
  const discoveredWordKeys = useToHeGameStore((s) => s.discoveredWordKeys);
  const glazeEnabled = useToHeGameStore((s) => s.glazeEnabled);
  const cycleUiLangMode = useToHeGameStore((s) => s.cycleUiLangMode);
  const setLearningLang = useToHeGameStore((s) => s.setLearningLang);
  const markCoachSeen = useToHeGameStore((s) => s.markCoachSeen);
  const recordRushScore = useToHeGameStore((s) => s.recordRushScore);
  const markDailyCompleted = useToHeGameStore((s) => s.markDailyCompleted);
  const markWordDiscovered = useToHeGameStore((s) => s.markWordDiscovered);
  const toggleGlaze = useToHeGameStore((s) => s.toggleGlaze);
  const addCollectionItem = useToHeGameStore((s) => s.addCollectionItem);

  const [view, setView] = useState<'landing' | 'play'>(() => (wallCode ? 'play' : 'landing'));
  const [playMode, setPlayMode] = useState<PlayMode>(() =>
    wallCode ? 'stage-express' : 'orders',
  );
  const [albumOpen, setAlbumOpen] = useState(false);
  const [phrasebookOpen, setPhrasebookOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackInitialStar, setFeedbackInitialStar] = useState(0);
  const [albumPostcard, setAlbumPostcard] = useState<PostcardPayload | null>(null);
  const [albumPhotoItem, setAlbumPhotoItem] = useState<CollectedToHe | null>(null);
  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyCompletedToday = dailyCompletedDates.includes(todayKey);
  const [audioState, setAudioState] = useState<{ muted: boolean; bgm: boolean }>({
    muted: false,
    bgm: true,
  });

  useEffect(() => {
    const unsub = subscribeGameAudio(() => setAudioState(getGameAudioState()));
    const prefs = hydrateGameAudioPrefs();
    // Phones scanning live auditorium QR (?wall=) start muted politely without persisting mute to localStorage
    if (wallCode) {
      setGameMuted(true, false);
    } else {
      queueMicrotask(() => setAudioState(prefs));
    }
    return unsub;
  }, [wallCode]);

  // Silent backward-compatibility forward for legacy classroom QR (`/?pin=XXXXXX`)
  useEffect(() => {
    if (!legacyPin || typeof window === 'undefined') return;
    window.location.replace(buildStudyPinUrl(window.location.origin, legacyPin));
  }, [legacyPin]);

  const activeView = wallCode ? 'play' : view;
  const activeMode: PlayMode = wallCode ? 'stage-express' : playMode;
  const effectiveUiLang = resolveUiLang(learningLang, uiLangMode);
  const ui = getUiStrings(effectiveUiLang);

  // Sync <html lang> with active UI language so Chrome/Android never falsely prompts "Translate Vietnamese"
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const htmlLangMap: Record<typeof effectiveUiLang, string> = {
      en: 'en',
      kr: 'ko',
      jp: 'ja',
      fr: 'fr',
      cn: 'zh-CN',
      ru: 'ru',
      vi: 'vi',
    };
    document.documentElement.lang = htmlLangMap[effectiveUiLang] ?? 'en';
  }, [effectiveUiLang]);

  const openSavedPostcard = (item: CollectedToHe) => {
    playGameSfx('sfx-bamboo-tap', 0.6);
    const prof = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
    const baseMeta = FOLK_BASES.find((b) => b.id === item.dna.baseId) ?? FOLK_BASES[0];
    const accMeta = CULTURAL_ACCESSORIES.find((a) => a.id === item.dna.accId);
    const fallbackCard = prof.handoverCards[1];
    const localizedBridge = getCulturalBridge(
      item.dna.baseId,
      item.dna.accId,
      item.lang,
      effectiveUiLang,
    );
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
      locale: effectiveUiLang === 'vi' ? 'vi' : 'en',
    });
  };

  return (
    <>
      {activeView === 'landing' ? (
        <LandingScreen
          uiLang={effectiveUiLang}
          uiLangMode={uiLangMode}
          learningLang={learningLang}
          muted={audioState.muted}
          collectionCount={collection.length}
          bestRushScore={bestRushScore}
          dailyCompletedToday={dailyCompletedToday}
          onCycleUiLangMode={cycleUiLangMode}
          onSelectLearningLang={setLearningLang}
          onToggleMute={() => setGameMuted(!audioState.muted)}
          onStartPlay={() => {
            setPlayMode('orders');
            setView('play');
          }}
          onStartRush={() => {
            setPlayMode('rush');
            setView('play');
          }}
          onStartDaily={() => {
            setPlayMode('daily');
            setView('play');
          }}
          onStartFree={() => {
            setPlayMode('free');
            setView('play');
          }}
          onOpenPhrasebook={() => setPhrasebookOpen(true)}
          onOpenFeedback={() => {
            setFeedbackInitialStar(0);
            setFeedbackOpen(true);
          }}
        />
      ) : (
        <GameStallScreen
          key={`${activeMode}:${wallCode}`}
          playMode={activeMode}
          wallCode={wallCode}
          uiLang={effectiveUiLang}
          uiLangMode={uiLangMode}
          learningLang={learningLang}
          muted={audioState.muted}
          bgmOn={audioState.bgm}
          glazeEnabled={glazeEnabled}
          bestRushScore={bestRushScore}
          dailyStreak={dailyCompletedDates.length}
          showInitialCoach={hasHydrated && !coachSeen}
          collectionCount={collection.length}
          onGoHome={() => setView('landing')}
          onSwitchPlayMode={(nextMode) => setPlayMode(nextMode)}
          onCycleUiLangMode={cycleUiLangMode}
          onSelectLearningLang={setLearningLang}
          onToggleMute={() => setGameMuted(!audioState.muted)}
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
        />
      )}

      {/* Tủ Tò He Collection Album Modal (Lacquer & Lantern Wood Styling + Saved Postcard/AR Recall) */}
      {albumOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140B06]/78 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAlbumOpen(false);
          }}
        >
          <div className="teak-panel lantern-crest flex max-h-[85dvh] w-full max-w-md flex-col rounded-2xl border-2 border-[#C89F65]/55 p-4 text-[#F6EBD8]">
            <div className="mb-3 flex items-center justify-between border-b border-[#C89F65]/25 pb-2.5">
              <div className="flex items-center gap-2">
                <BookOpen className="size-5 text-[#FDBA49]" aria-hidden="true" />
                <h2 className="font-serif text-lg font-bold text-[#FFDDAF]">
                  {ui.shelfTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.5);
                  setAlbumOpen(false);
                }}
                aria-label={ui.shelfCloseAria}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl bg-[#37261D] text-[#E2BEB9]"
              >
                <X className="size-4.5" aria-hidden="true" />
              </button>
            </div>

            {collection.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-[#D7B8A8]">
                <Sparkles className="size-8 text-[#FDBA49]" aria-hidden="true" />
                <p>{ui.shelfEmptyText}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                {collection.map((item) => {
                  const prof = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
                  const blend = mixPigments(item.dna.p1, item.dna.p2, 1);
                  const itemBridge = getCulturalBridge(
                    item.dna.baseId,
                    item.dna.accId,
                    item.lang,
                    effectiveUiLang,
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-[#C89F65]/30 bg-[#1E1008]/88 p-2.5 text-center"
                    >
                      <div className="relative flex size-16 items-center justify-center rounded-xl bg-[#3A2418]/70 p-1">
                        <img
                          src={CLAY_THUMB[item.dna.baseId] ?? CLAY_THUMB.carp}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                        <span
                          className="absolute bottom-1 right-1 size-3.5 rounded-full border border-white/60"
                          style={{ backgroundColor: blend.hex }}
                        />
                        {item.voiceBadge && (
                          <span
                            title={ui.shelfVoiceMedalTitle}
                            className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-[#FDBA49] text-[#291800] shadow"
                          >
                            <Mic className="size-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <span className="max-w-full truncate text-xs font-bold text-[#FFDDAF]">
                        {prof.bases[item.dna.baseId].native}
                      </span>
                      <span className="line-clamp-1 text-[9px] font-semibold text-[#C89F65]">
                        {itemBridge.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="rounded bg-[#C93B2B] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FFF4ED]">
                          {prof.code}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={
                                s <= item.stars
                                  ? 'size-3 fill-[#FDBA49] text-[#FDBA49]'
                                  : 'size-3 text-[#5A413D]'
                              }
                              aria-hidden="true"
                            />
                          ))}
                        </span>
                      </div>
                      <div className="mt-0.5 grid w-full grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => openSavedPostcard(item)}
                          className="inline-flex min-h-7 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#37261D] px-1.5 text-[10px] font-bold text-[#FDBA49] hover:bg-[#4A2F20]"
                        >
                          <Download className="size-3" aria-hidden="true" />
                          <span>{ui.shelfCardBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playGameSfx('sfx-bamboo-tap', 0.6);
                            setAlbumPhotoItem(item);
                          }}
                          className="inline-flex min-h-7 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#C93B2B]/85 px-1.5 text-[10px] font-bold text-[#FFF5EE] hover:bg-[#C93B2B]"
                        >
                          <Camera className="size-3" aria-hidden="true" />
                          <span>{ui.shelfArBtn}</span>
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

      {/* Re-open exact preserved Postcard from Tủ Tò He */}
      <PostcardModal
        open={Boolean(albumPostcard)}
        payload={albumPostcard}
        uiLang={effectiveUiLang}
        onClose={() => setAlbumPostcard(null)}
      />

      {/* Re-open AR Photo Booth from Tủ Tò He */}
      {albumPhotoItem && (
        <PhotoBoothModal
          open={Boolean(albumPhotoItem)}
          dna={albumPhotoItem.dna}
          uiLang={effectiveUiLang}
          nativeLine={
            albumPhotoItem.nativeLine ??
            (GAME_LANG_PROFILES[albumPhotoItem.lang] ?? GAME_LANG_PROFILES.en).handoverCards[1].native
          }
          glossLine={
            getCulturalBridge(
              albumPhotoItem.dna.baseId,
              albumPhotoItem.dna.accId,
              albumPhotoItem.lang,
              effectiveUiLang,
            ).title
          }
          onClose={() => setAlbumPhotoItem(null)}
        />
      )}
      {/* 7-Language Artisan Phrasebook & Mastery Passport */}
      <PhrasebookModal
        open={phrasebookOpen}
        uiLang={effectiveUiLang}
        initialLang={learningLang}
        discoveredWordKeys={discoveredWordKeys}
        onDiscoverWord={markWordDiscovered}
        onClose={() => setPhrasebookOpen(false)}
      />

      {/* 5-Star Community Review & Feedback -> GitHub Issues */}
      <FeedbackModal
        open={feedbackOpen}
        uiLang={effectiveUiLang}
        initialRating={feedbackInitialStar}
        onClose={() => setFeedbackOpen(false)}
      />
    </>
  );
}
