'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { BookOpen, Presentation, Settings2, ShieldCheck } from 'lucide-react';
import type { CraftSession } from '@/game/engine/craftSession';
import { ensureMobileAudioUnlock, hydrateGameAudioPrefs, playGameSfx, unlockAndStartBgm } from '@/game/audio/soundEngine';
import { moveBetweenScenes, type Destination, type Travel } from './boothTravel';
import { FairEntry, type FairMode } from './FairEntry';
import { CraftFilm } from './CraftFilm';
import { getStudioLangDir, STUDIO_COPY, type StudioLang } from './copy';
import {
  getCodexUi,
  loadStudioFestival,
  saveStudioFestival,
  type StudioFestivalId,
} from './culturalCodex';
import { StudioAudioToggle } from './StudioAudioToggle';
import { StudioBootLoader } from './StudioBootLoader';
import { StudioCodexModal } from './StudioCodexModal';
import { StudioErrorBoundary } from './StudioErrorBoundary';
import { getStudioUi, isVisibleStudioLang, resolveUiLang } from './studioI18n';
import { StudioLangToggle } from './StudioLangToggle';
import { isOnboarded, setOnboarded, StudioOnboarding } from './StudioOnboarding';
import {
  loadGraphicsQuality,
  loadReducedMotionOverride,
  StudioSettingsModal,
} from './StudioSettingsModal';
import { TransparencyModal } from './TransparencyModal';
import {
  loadStudioKeepsakes,
  readStudioShareFromLocation,
  snapshotFromKeepsake,
  STUDIO_SHARE_PARAM,
  type StudioKeepsake,
  type StudioKeepsakeSnapshot,
} from './studioKeepsakes';

const STUDIO_LANG_STORAGE_KEY = 'tohe_studio_lang_v1';

const StudioLanguageContext = createContext<StudioLang>('vi');

const StudioWorkshop = dynamic(() => import('./StudioWorkshop'), {
  ssr: false,
  loading: () => <StudioLoading />,
});

const CarpDemo = dynamic(() => import('./CarpDemo'), {
  ssr: false,
  loading: () => <StudioLoading />,
});

const Booth = dynamic(() => import('./Booth'), {
  ssr: false,
  loading: () => <StudioLoading />,
});

function StudioLoading() {
  const lang = useContext(StudioLanguageContext);
  return <p role="status" className="stitch-status">{STUDIO_COPY[lang].loadingWorkshop}</p>;
}

type Scene = 'film' | 'modes' | 'viewer' | 'carp' | CraftSession['mode'];

function clearShareParamFromUrl() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has(STUDIO_SHARE_PARAM)) {
      url.searchParams.delete(STUDIO_SHARE_PARAM);
      window.history.replaceState(null, '', url.toString());
    }
  } catch {
    // Ignore history API errors in restricted environments.
  }
}

export function StudioApp() {
  const [lang, setLangState] = useState<StudioLang>('vi');
  const [festival, setFestivalState] = useState<StudioFestivalId>('default');
  // Open straight into the living sunlit 3D Booth by default (no dark empty menu, no 3D intro blocker).
  const [booth, setBooth] = useState(true);
  const stage = useRef<HTMLElement>(null);
  const origin = useRef<Destination>('tray');
  const [trip, setTrip] = useState<Travel | null>(null);
  const [shopEntry, setShopEntry] = useState(false);
  const radio = useRef<HTMLButtonElement>(null);
  const globe = useRef<HTMLButtonElement>(null);
  const [codexOpen, setCodexOpen] = useState(false);
  const [transparencyOpen, setTransparencyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [scene, setScene] = useState<Scene | null>(null);
  const [fair, setFair] = useState<FairMode | null>(null);
  const [activeSnapshot, setActiveSnapshot] = useState<StudioKeepsakeSnapshot | null>(null);
  const [savedKeepsakes, setSavedKeepsakes] = useState<StudioKeepsake[]>([]);

  const setLang = useCallback((next: StudioLang) => {
    const safe = resolveUiLang(next);
    setLangState(safe);
    try {
      window.localStorage.setItem(STUDIO_LANG_STORAGE_KEY, safe);
    } catch {
      // Ignore storage errors in private browsing modes.
    }
  }, []);

  const setFestival = useCallback((next: StudioFestivalId) => {
    setFestivalState(next);
    saveStudioFestival(next);
  }, []);

  const finish = useCallback(() => {
    clearShareParamFromUrl();
    setActiveSnapshot(null);
    setSavedKeepsakes(loadStudioKeepsakes());
    setShopEntry(false);
    setTransparencyOpen(false);
    setSettingsOpen(false);
    setBooth(true);
    setScene('modes');
  }, []);

  useEffect(() => {
    if (!trip || !stage.current) return;
    return moveBetweenScenes(stage.current, trip, () => {
      if (trip.returning) finish();
      setTrip(null);
    });
  }, [trip, finish]);

  function depart(target: Destination) {
    origin.current = target;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTrip({ target, returning: false });
    }
  }

  function backToMenu() {
    if (!booth || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    setTrip({ target: origin.current, returning: true });
  }

  useEffect(() => {
    const dir = getStudioLangDir(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang]);

  useEffect(() => {
    hydrateGameAudioPrefs();
    ensureMobileAudioUnlock();
    try {
      document.documentElement.dataset.graphics = loadGraphicsQuality();
      document.documentElement.dataset.reducedMotion = loadReducedMotionOverride() ? 'true' : 'false';
    } catch {}
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const stored = window.localStorage.getItem(STUDIO_LANG_STORAGE_KEY);
        if (stored && isVisibleStudioLang(stored)) {
          setLangState(stored);
        } else if (typeof navigator !== 'undefined' && navigator.language) {
          const baseCode = navigator.language.toLowerCase().split('-')[0] ?? '';
          if (isVisibleStudioLang(baseCode)) {
            setLangState(baseCode);
          } else {
            setLangState('en');
          }
        }
      } catch {
        // Ignore storage read errors.
      }
      setFestivalState(loadStudioFestival());
      const shared = readStudioShareFromLocation(window.location.search, window.location.hash);
      if (shared) {
        setActiveSnapshot(shared);
        setBooth(false);
        setScene('viewer');
      } else {
        setSavedKeepsakes(loadStudioKeepsakes());
        const query = new URLSearchParams(window.location.search);
        const mode = query.has('join') ? 'join' : query.has('stage') ? 'stage' : null;
        if (mode) {
          setFair(mode);
          setBooth(false);
          setScene('modes');
        } else if (query.get('intro') === '1') {
          setBooth(false);
          setScene('film');
        } else {
          // Living 3D Booth default landing!
          setBooth(true);
          setScene('modes');
          if (!isOnboarded()) setOnboardingOpen(true);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const enterMode = useCallback((nextMode: 'carp' | CraftSession['mode']) => {
    unlockAndStartBgm();
    setActiveSnapshot(null);
    setTransparencyOpen(false);
    setSettingsOpen(false);
    setOnboardingOpen(false);
    playGameSfx('sfx-bamboo-tap', 0.32);
    setScene(nextMode);
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const openSavedKeepsake = useCallback((item: StudioKeepsake) => {
    unlockAndStartBgm();
    setActiveSnapshot(snapshotFromKeepsake(item));
    setOnboardingOpen(false);
    setScene('free');
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const remixSharedSnapshot = useCallback((snapshot: StudioKeepsakeSnapshot) => {
    clearShareParamFromUrl();
    setActiveSnapshot(snapshot);
    setBooth(false);
    setScene('free');
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const copy = STUDIO_COPY[lang];
  const ui = getStudioUi(lang);
  const codexUi = getCodexUi(lang);

  if (!scene) return <StudioBootLoader lang={lang} />;

  if (fair && scene === 'modes') {
    return (
      <StudioErrorBoundary lang={lang}>
        <main className="stitch-studio" data-scene="welcome" data-fair={fair} lang={lang}>
          <FairEntry
            works={savedKeepsakes}
            reopen={openSavedKeepsake}
            mode={fair}
            lang={lang}
            choose={setLang}
            start={() => enterMode('carp')}
            leave={() => {
              const url = new URL(location.href);
              url.searchParams.delete('stage');
              url.searchParams.delete('join');
              history.replaceState(history.state, '', url);
              setFair(null);
              setBooth(true);
            }}
          />
        </main>
      </StudioErrorBoundary>
    );
  }

  if (scene === 'film') {
    return (
      <StudioErrorBoundary lang={lang}>
        <CraftFilm lang={lang} onFinish={finish} skipLabel={copy.skipFilm} />
        <div className="film-sound">
          <StudioAudioToggle lang={lang} />
        </div>
      </StudioErrorBoundary>
    );
  }

  return (
    <StudioErrorBoundary lang={lang}>
      <main
        ref={stage}
        data-trip={trip ? (trip.returning ? 'out' : 'in') : undefined}
        inert={!!trip}
        aria-busy={!!trip}
        className="stitch-studio"
        data-fair={fair ?? undefined}
        data-scene={scene}
        data-booth={booth && scene === 'modes'}
        lang={lang}
        dir={getStudioLangDir(lang)}
        data-festival={festival}
      >
        {scene === 'modes' && (
          <div className="stitch-modes-top">
            <button
              type="button"
              className="present-fair"
              onClick={() => {
                const url = new URL(location.href);
                url.searchParams.set('stage', '');
                history.replaceState(history.state, '', url);
                setTransparencyOpen(false);
                setSettingsOpen(false);
                setBooth(false);
                setFair('stage');
                window.scrollTo(0, 0);
              }}
            >
              <Presentation size={17} aria-hidden="true" />
              <span>{ui.topBar.present}</span>
            </button>
            <StudioLangToggle buttonRef={globe} lang={lang} onChange={setLang} />
            <StudioAudioToggle buttonRef={radio} lang={lang} />
            <button
              type="button"
              className="stitch-shop-trigger stitch-codex-trigger"
              aria-label={codexUi.buttonLabel}
              onClick={() => setCodexOpen(true)}
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>{codexUi.buttonLabel}</span>
            </button>
            <button
              type="button"
              className="stitch-shop-trigger stitch-trust-trigger"
              aria-label={ui.topBar.sourcesAria}
              onClick={() => setTransparencyOpen(true)}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              <span>{ui.topBar.sources}</span>
            </button>
            <button
              type="button"
              className="stitch-shop-trigger stitch-settings-trigger"
              aria-label={ui.topBar.settings}
              onClick={() => setSettingsOpen(true)}
            >
              <Settings2 size={15} aria-hidden="true" />
              <span>{ui.topBar.settings}</span>
            </button>
          </div>
        )}

        {scene === 'modes' && (
          <>
            <StudioCodexModal
              open={codexOpen}
              lang={lang}
              activeFestival={festival}
              onSelectFestival={setFestival}
              onClose={() => setCodexOpen(false)}
            />
            <TransparencyModal
              open={transparencyOpen}
              lang={lang}
              onClose={() => setTransparencyOpen(false)}
            />
            <StudioSettingsModal
              open={settingsOpen}
              lang={lang}
              onClose={() => setSettingsOpen(false)}
              onResetOnboarding={() => {
                setOnboarded(false);
                setOnboardingOpen(true);
              }}
            />
            <StudioOnboarding
              open={onboardingOpen && !codexOpen && !transparencyOpen && !settingsOpen}
              lang={lang}
              onDone={() => setOnboardingOpen(false)}
            />
          </>
        )}

        {booth && (
          <div className="booth-layer" inert={scene !== 'modes'}>
            <StudioLanguageContext.Provider value={lang}>
              <Booth
                live={scene === 'modes' && !trip && !codexOpen && !transparencyOpen && !settingsOpen}
                lang={lang}
                works={savedKeepsakes}
                onOpen={(item) => {
                  depart('shelf');
                  openSavedKeepsake(item);
                }}
                actions={{
                  back: () => setBooth(true),
                  tray: () => {
                    depart('tray');
                    enterMode('carp');
                  },
                  free: () => {
                    depart('tray');
                    enterMode('free');
                  },
                  orders: () => {
                    depart('orders');
                    enterMode('orders');
                  },
                  book: () => setCodexOpen(true),
                  chest: () => {
                    depart('chest');
                    setShopEntry(true);
                    enterMode('free');
                  },
                  radio: () => radio.current?.click(),
                  globe: () => globe.current?.click(),
                }}
              />
            </StudioLanguageContext.Provider>
          </div>
        )}

        {scene === 'carp' ? (
          <StudioLanguageContext.Provider value={lang}>
            <CarpDemo fair={fair} lang={lang} onLangChange={setLang} onBack={backToMenu} />
          </StudioLanguageContext.Provider>
        ) : scene !== 'modes' ? (
          <StudioLanguageContext.Provider value={lang}>
            <StudioWorkshop
              key={
                scene === 'viewer'
                  ? 'viewer'
                  : activeSnapshot
                    ? `reopen-${activeSnapshot.studioBaseId}-${activeSnapshot.dna.seed}`
                    : scene
              }
              mode={scene === 'viewer' ? 'free' : scene}
              onBack={backToMenu}
              lang={lang}
              onLangChange={setLang}
              festival={festival}
              onFestivalChange={setFestival}
              startInShop={shopEntry}
              initialSnapshot={activeSnapshot}
              readOnlyViewer={scene === 'viewer'}
              onRemixSnapshot={remixSharedSnapshot}
            />
          </StudioLanguageContext.Provider>
        ) : null}
      </main>
    </StudioErrorBoundary>
  );
}
