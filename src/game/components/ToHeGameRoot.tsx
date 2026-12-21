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
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  Download,
  Hammer,
  Link2,
  Mic,
  Pin,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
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
import { getKeepsakeStrings } from '@/game/data/keepsakeStrings';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import {
  serializeCollectionBackup,
  useToHeGameStore,
  type CollectedToHe,
} from '@/game/store/game-ui-store';
import { CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { decodeKeepsakeParam, type FigurineDNA } from '@/atelier/engine/figurineDna';
import { mixPigments } from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { PostcardModal } from '@/atelier/components/PostcardModal';
import {
  buildKeepsakeUrl,
  buildStudyPinUrl,
  extractKeepsakeParam,
  normalizeWallCode,
} from '@/lib/routes';
import { LandingScreen } from './LandingScreen';
import { GameStallScreen, type PlayMode } from './GameStallScreen';
import { PhotoBoothModal } from './PhotoBoothModal';
import { PhrasebookModal } from './PhrasebookModal';
import { FeedbackModal } from './FeedbackModal';
import { FigurineThumb } from './FigurineThumb';
import { KeepsakeViewerModal } from './KeepsakeViewerModal';

const emptySubscribe = () => () => {};
function readUrlSearch(): string {
  if (typeof window === 'undefined') return '';
  return window.location.search;
}
function subscribeHashChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}
function readUrlHash(): string {
  if (typeof window === 'undefined') return '';
  return window.location.hash;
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
  const hashStr = useSyncExternalStore(subscribeHashChange, readUrlHash, () => '');
  const { wallCode, legacyPin, keepsakeRaw } = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const normWall = normalizeWallCode(params.get('wall') ?? '');
    const rawPin = (params.get('pin') ?? '').replace(/\D/g, '');
    return {
      wallCode: normWall.length === 6 ? normWall : '',
      legacyPin: rawPin.length === 6 ? rawPin : '',
      keepsakeRaw: extractKeepsakeParam(hashStr, searchStr),
    };
  }, [hashStr, searchStr]);

  const parsedKeepsake = useMemo<{
    dna: FigurineDNA | null;
    invalid: boolean;
  }>(() => {
    if (keepsakeRaw === null) return { dna: null, invalid: false };
    const decoded = decodeKeepsakeParam(keepsakeRaw);
    if (decoded.ok) return { dna: decoded.dna, invalid: false };
    return { dna: null, invalid: true };
  }, [keepsakeRaw]);

  const [keepsakeDismissedRaw, setKeepsakeDismissedRaw] = useState<string | null>(null);
  const [invalidDismissedRaw, setInvalidDismissedRaw] = useState<string | null>(null);
  const activeKeepsakeDna =
    keepsakeRaw !== null && keepsakeDismissedRaw !== keepsakeRaw ? parsedKeepsake.dna : null;
  const showInvalidKeepsakeNotice =
    keepsakeRaw !== null && parsedKeepsake.invalid && invalidDismissedRaw !== keepsakeRaw;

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
  const storageStatus = useToHeGameStore((s) => s.storageStatus);
  const shelfEvictionNotice = useToHeGameStore((s) => s.shelfEvictionNotice);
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
  const dismissShelfEvictionNotice = useToHeGameStore((s) => s.dismissShelfEvictionNotice);
  const recordRushScore = useToHeGameStore((s) => s.recordRushScore);
  const markDailyCompleted = useToHeGameStore((s) => s.markDailyCompleted);
  const markWordDiscovered = useToHeGameStore((s) => s.markWordDiscovered);
  const toggleGlaze = useToHeGameStore((s) => s.toggleGlaze);
  const addCollectionItem = useToHeGameStore((s) => s.addCollectionItem);
  const removeCollectionItem = useToHeGameStore((s) => s.removeCollectionItem);
  const togglePinCollectionItem = useToHeGameStore((s) => s.togglePinCollectionItem);

  const [view, setView] = useState<'landing' | 'play'>(() => (wallCode ? 'play' : 'landing'));
  const [playMode, setPlayMode] = useState<PlayMode>(() =>
    wallCode ? 'stage-express' : 'orders',
  );
  const [workbenchSeed, setWorkbenchSeed] = useState<{
    token: number;
    item: CollectedToHe;
  } | null>(null);
  const [copiedShelfId, setCopiedShelfId] = useState<string | null>(null);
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

  // Silent backward-compatibility forward for legacy classroom QR (`/?pin=XXXXXX`)
  useEffect(() => {
    if (!legacyPin || typeof window === 'undefined') return;
    window.location.replace(buildStudyPinUrl(window.location.origin, legacyPin));
  }, [legacyPin]);

  const activeView = wallCode ? 'play' : view;
  const activeMode: PlayMode = wallCode ? 'stage-express' : playMode;
  const ui = getUiStrings(lang);
  const ks = getKeepsakeStrings(lang);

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
    setWorkbenchSeed(null);
    setPlayMode(mode);
    setView('play');
  };

  const clearKeepsakeUrlFromLocation = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.hash.includes('keepsake=')) url.hash = '';
      if (url.searchParams.has('keepsake')) url.searchParams.delete('keepsake');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history errors in restricted sandboxes.
    }
  }, []);

  const handleDownloadCollectionBackup = useCallback(() => {
    if (typeof document === 'undefined') return;
    playGameSfx('sfx-bamboo-tap', 0.55);
    const json = serializeCollectionBackup(collection);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `to-he-craft-shelf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [collection]);

  const handleOpenWorkbenchFromShelf = (item: CollectedToHe) => {
    playGameSfx('sfx-clay-pop', 0.68);
    setAlbumOpen(false);
    setWorkbenchSeed({ token: Date.now(), item });
    setPlayMode('free');
    setView('play');
  };

  const handleCopyShelfShareLink = async (item: CollectedToHe) => {
    playGameSfx('sfx-bamboo-tap', 0.55);
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://tohe-ulis.pages.dev';
    const url = buildKeepsakeUrl(origin, item.dna);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedShelfId(item.id);
      window.setTimeout(() => {
        setCopiedShelfId((curr) => (curr === item.id ? null : curr));
      }, 2200);
    } catch {
      setCopiedShelfId(null);
    }
  };

  const openSavedPostcard = (item: CollectedToHe) => {
    playGameSfx('sfx-bamboo-tap', 0.6);
    const prof = GAME_LANG_PROFILES[item.lang] ?? GAME_LANG_PROFILES.en;
    const baseMeta = FOLK_BASES.find((b) => b.id === item.dna.baseId) ?? FOLK_BASES[0];
    const accMeta = CULTURAL_ACCESSORIES.find((a) => a.id === item.dna.accId);
    const fallbackCard = prof.handoverCards[1];
    // Keep postcard card language consistent with `item.lang` & `item.nativeLine`;
    // viewer can toggle gloss separately inside PostcardModal.
    const localizedBridge = getCulturalBridge(item.dna.baseId, item.dna.accId, item.lang, item.lang);
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://tohe-ulis.pages.dev';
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
      locale: item.lang === 'vi' ? 'vi' : 'en',
      lang: item.lang,
      glossLang,
      keepsakeUrl: buildKeepsakeUrl(origin, item.dna),
    });
  };

  const viewProfile = GAME_LANG_PROFILES[lang] ?? GAME_LANG_PROFILES.en;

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
          onOpenAlbum={() => setAlbumOpen(true)}
          onOpenPhrasebook={() => setPhrasebookOpen(true)}
          onOpenFeedback={() => {
            setFeedbackInitialStar(0);
            setFeedbackOpen(true);
          }}
          invalidKeepsakeNotice={showInvalidKeepsakeNotice}
          onDismissInvalidKeepsake={() => {
            setInvalidDismissedRaw(keepsakeRaw);
            clearKeepsakeUrlFromLocation();
          }}
        />
      ) : (
        <GameStallScreen
          key={`${activeMode}:${wallCode}:${workbenchSeed?.token ?? 0}`}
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
          storageStatus={storageStatus}
          initialFigurine={workbenchSeed?.item ?? null}
          onGoHome={() => {
            setWorkbenchSeed(null);
            setView('landing');
          }}
          onSwitchPlayMode={(nextMode) => {
            setWorkbenchSeed(null);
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
          onDownloadBackup={handleDownloadCollectionBackup}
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

            {storageStatus !== 'persisted' && (
              <div
                role="alert"
                data-testid="shelf-storage-warning"
                className="mb-2.5 rounded-xl border border-[#C93B2B]/40 bg-[#FDECE8] p-2.5 text-[11px] text-[#7A1F14]"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold">
                      {storageStatus === 'quota-exceeded'
                        ? ks.storageQuotaTitle
                        : ks.storageFallbackTitle}
                    </p>
                    <p className="mt-0.5 font-medium">{ks.storageBackupHint}</p>
                  </div>
                </div>
                {collection.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDownloadCollectionBackup}
                    className="teak-btn mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    <span>{ks.downloadJsonBackupBtn}</span>
                  </button>
                )}
              </div>
            )}

            {shelfEvictionNotice && (
              <div
                role="status"
                data-testid="shelf-eviction-notice"
                className="mb-2.5 flex items-start justify-between gap-2 rounded-xl border border-[#D7A764] bg-[#FEF6E4] px-3 py-2 text-[11px] font-semibold text-[#5B3E16]"
              >
                <span>{ks.evictionWarningText}</span>
                <button
                  type="button"
                  onClick={dismissShelfEvictionNotice}
                  aria-label={ks.dismissNoticeAria}
                  className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-[#D7A764]/20"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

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
                  const isCopied = copiedShelfId === item.id;
                  return (
                    <div
                      key={item.id}
                      data-testid={`shelf-card-${item.id}`}
                      className="paper-inset relative flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-center"
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <button
                          type="button"
                          data-testid={`shelf-pin-${item.id}`}
                          aria-pressed={Boolean(item.pinned)}
                          aria-label={item.pinned ? ks.unpinAria : ks.pinAria}
                          onClick={() => {
                            playGameSfx('sfx-bamboo-tap', 0.5);
                            togglePinCollectionItem(item.id);
                          }}
                          className={
                            item.pinned
                              ? 'inline-flex size-7 cursor-pointer items-center justify-center rounded-lg bg-[#D7A764] text-[#1C140D]'
                              : 'inline-flex size-7 cursor-pointer items-center justify-center rounded-lg bg-[#EFE4CC] text-[#6B5440] hover:text-[#1C140D]'
                          }
                        >
                          <Pin className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-testid={`shelf-delete-${item.id}`}
                          aria-label={ks.deleteAria}
                          onClick={() => {
                            playGameSfx('sfx-bamboo-tap', 0.5);
                            removeCollectionItem(item.id);
                          }}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg bg-[#EFE4CC] text-[#8F2217] hover:bg-[#FBE0DB]"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="relative flex size-18 items-center justify-center rounded-xl bg-[#F3E7D0] p-1">
                        <FigurineThumb dna={item.dna} size={64} className="h-full w-full object-contain" />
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
                          data-testid={`shelf-workbench-${item.id}`}
                          onClick={() => handleOpenWorkbenchFromShelf(item)}
                          className="lacquer-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-extrabold"
                        >
                          <Hammer className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{ks.openWorkbenchBtn}</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`shelf-share-${item.id}`}
                          onClick={() => void handleCopyShelfShareLink(item)}
                          title={ks.shareLinkBtn}
                          aria-label={ks.shareLinkBtn}
                          className="teak-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-bold"
                        >
                          {isCopied ? (
                            <Check className="size-3 shrink-0 text-[#15803D]" aria-hidden="true" />
                          ) : (
                            <Link2 className="size-3 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{isCopied ? ks.copiedLinkBadge : ks.shareLinkBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            albumNestedOpenerRef.current = e.currentTarget;
                            openSavedPostcard(item);
                          }}
                          className="teak-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-bold"
                        >
                          <Download className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{ui.shelfCardBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            albumNestedOpenerRef.current = e.currentTarget;
                            playGameSfx('sfx-bamboo-tap', 0.6);
                            setAlbumPhotoItem(item);
                          }}
                          className="teak-btn inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-bold"
                        >
                          <Camera className="size-3 shrink-0" aria-hidden="true" />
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

      {/* Read-only International Keepsake Viewer opened via #keepsake=... */}
      <KeepsakeViewerModal
        open={Boolean(activeKeepsakeDna)}
        dna={activeKeepsakeDna}
        initialViewerLang={lang}
        storageStatus={storageStatus}
        onSelectViewerLang={setLang}
        onSaveToShelf={(item) => addCollectionItem(item)}
        onDownloadBackup={handleDownloadCollectionBackup}
        onCraftOwn={() => {
          setKeepsakeDismissedRaw(keepsakeRaw);
          clearKeepsakeUrlFromLocation();
          startMode('free');
        }}
        onClose={() => {
          setKeepsakeDismissedRaw(keepsakeRaw);
          clearKeepsakeUrlFromLocation();
        }}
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
