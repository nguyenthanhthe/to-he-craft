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
import dynamic from 'next/dynamic';
import {
  getGameAudioState,
  hydrateGameAudioPrefs,
  setGameBgmEnabled,
  setGameMuted,
  subscribeGameAudio,
} from '@/game/audio/soundEngine';
import type { GameLangId } from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { useToHeGameStore, type CollectedToHe } from '@/game/store/game-ui-store';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { buildStudyPinUrl, normalizeWallCode } from '@/lib/routes';
import { LandingScreen } from './LandingScreen';
import type { PlayMode } from './GameStallScreen';

function GameStallLoadingFallback() {
  const lang = useToHeGameStore((s) => s.lang);
  const ui = getUiStrings(lang);
  const ui6 = getUiStringsV6(lang);
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh w-full items-center justify-center bg-[#F8F1E1] p-6 text-[#1C140D]"
    >
      <div className="paper-card flex flex-col items-center gap-3 rounded-2xl px-8 py-6 text-center shadow-lg">
        <span
          aria-hidden="true"
          className="inline-block size-8 animate-spin rounded-full border-3 border-[#DFD2B8] border-t-[#C93B2B]"
        />
        <p className="font-serif text-base font-bold text-[#1C140D]">{ui.villageEyebrow}</p>
        <p className="text-xs font-medium text-[#6B5440]">{ui6.brandSubtitle}</p>
      </div>
    </div>
  );
}

const GameStallScreen = dynamic(
  () => import('./GameStallScreen').then((mod) => mod.GameStallScreen),
  {
    ssr: false,
    loading: () => <GameStallLoadingFallback />,
  },
);

const CollectionAlbumModal = dynamic(
  () => import('./CollectionAlbumModal').then((mod) => mod.CollectionAlbumModal),
  { ssr: false },
);

const PostcardModal = dynamic(
  () => import('@/atelier/components/PostcardModal').then((mod) => mod.PostcardModal),
  { ssr: false },
);

const PhotoBoothModal = dynamic(
  () => import('./PhotoBoothModal').then((mod) => mod.PhotoBoothModal),
  { ssr: false },
);

const PhrasebookModal = dynamic(
  () => import('./PhrasebookModal').then((mod) => mod.PhrasebookModal),
  { ssr: false },
);

const FeedbackModal = dynamic(
  () => import('./FeedbackModal').then((mod) => mod.FeedbackModal),
  { ssr: false },
);

interface AlbumPhotoSelection {
  item: CollectedToHe;
  nativeLine: string;
  glossLine: string;
}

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

  const [view, setView] = useState<'landing' | 'play'>(() => (wallCode ? 'play' : 'landing'));
  const [playMode, setPlayMode] = useState<PlayMode>(() =>
    wallCode ? 'stage-express' : 'orders',
  );
  const [albumOpen, setAlbumOpen] = useState(false);
  const [phrasebookOpen, setPhrasebookOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackInitialStar, setFeedbackInitialStar] = useState(0);
  const [albumPostcard, setAlbumPostcard] = useState<PostcardPayload | null>(null);
  const [albumPhotoItem, setAlbumPhotoItem] = useState<AlbumPhotoSelection | null>(null);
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

  // Silent backward-compatibility forward for legacy classroom QR (`/?pin=XXXXXX`)
  useEffect(() => {
    if (!legacyPin || typeof window === 'undefined') return;
    window.location.replace(buildStudyPinUrl(window.location.origin, legacyPin));
  }, [legacyPin]);

  const activeView = wallCode ? 'play' : view;
  const activeMode: PlayMode = wallCode ? 'stage-express' : playMode;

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
    setPlayMode(mode);
    setView('play');
  };

  return (
    <>
      {activeView === 'landing' ? (
        <LandingScreen
          lang={lang}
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
          key={`${activeMode}:${wallCode}`}
          playMode={activeMode}
          wallCode={wallCode}
          lang={lang}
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
          onGoHome={() => setView('landing')}
          onSwitchPlayMode={(nextMode) => setPlayMode(nextMode)}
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
        <CollectionAlbumModal
          lang={lang}
          collection={collection}
          onClose={() => setAlbumOpen(false)}
          onOpenPostcard={(payload, opener) => {
            albumNestedOpenerRef.current = opener;
            setAlbumPostcard(payload);
          }}
          onOpenPhotoBooth={(item, nativeLine, glossLine, opener) => {
            albumNestedOpenerRef.current = opener;
            setAlbumPhotoItem({ item, nativeLine, glossLine });
          }}
        />
      )}

      {/* Re-open exact preserved Postcard from the album */}
      {albumPostcard && (
        <PostcardModal
          open
          payload={albumPostcard}
          lang={lang}
          glossLang={glossLang}
          onClose={() => {
            setAlbumPostcard(null);
            window.setTimeout(() => albumNestedOpenerRef.current?.focus(), 0);
          }}
        />
      )}

      {/* Re-open AR Photo Booth from the album */}
      {albumPhotoItem && (
        <PhotoBoothModal
          open
          dna={albumPhotoItem.item.dna}
          lang={lang}
          glossLang={glossLang}
          nativeLine={albumPhotoItem.nativeLine}
          glossLine={albumPhotoItem.glossLine}
          onClose={() => {
            setAlbumPhotoItem(null);
            window.setTimeout(() => albumNestedOpenerRef.current?.focus(), 0);
          }}
        />
      )}

      {/* 7-Language Artisan Phrasebook & Mastery Passport */}
      {phrasebookOpen && (
        <PhrasebookModal
          open
          lang={lang}
          glossLang={glossLang}
          initialLang={lang}
          discoveredWordKeys={discoveredWordKeys}
          onDiscoverWord={markWordDiscovered}
          onClose={() => setPhrasebookOpen(false)}
        />
      )}

      {/* 5-Star Community Review & Feedback -> GitHub Issues */}
      {feedbackOpen && (
        <FeedbackModal
          open
          lang={lang}
          glossLang={glossLang}
          initialRating={feedbackInitialStar}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
    </>
  );
}
