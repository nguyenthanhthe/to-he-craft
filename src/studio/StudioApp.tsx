'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, BookOpen, Film, Hand, Presentation, RotateCcw, ShieldCheck, Timer } from 'lucide-react';
import type { CraftSession } from '@/game/engine/craftSession';
import { ensureMobileAudioUnlock, hydrateGameAudioPrefs, playGameSfx, unlockAndStartBgm } from '@/game/audio/soundEngine';
import { moveBetweenScenes, type Destination, type Travel } from './boothTravel';
import { CarpModel, FairEntry, type FairMode } from './FairEntry';
import { CraftFilm } from './CraftFilm';
import { getStudioLangDir, isStudioLang, STUDIO_COPY, type StudioLang } from './copy';
import {
  getCodexUi,
  loadStudioFestival,
  saveStudioFestival,
  type StudioFestivalId,
} from './culturalCodex';
import { StudioAudioToggle } from './StudioAudioToggle';
import { StudioCodexModal } from './StudioCodexModal';
import { StudioLangToggle } from './StudioLangToggle';
import { TransparencyModal } from './TransparencyModal';
import {
  loadStudioKeepsakes,
  readStudioShareFromLocation,
  snapshotFromKeepsake,
  STUDIO_SHARE_PARAM,
  type StudioKeepsake,
  type StudioKeepsakeSnapshot,
} from './studioKeepsakes';
import { getStudioFigurineMeta } from './worldCatalog';

const STUDIO_LANG_STORAGE_KEY = 'tohe_studio_lang_v1';

const StudioLanguageContext = createContext<StudioLang>('vi');

// Keep the Three.js workshop out of the illustrated opening.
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
  const [booth, setBooth] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const origin = useRef<Destination>('tray');
  const [trip, setTrip] = useState<Travel | null>(null);
  const [shopEntry, setShopEntry] = useState(false);
  const radio = useRef<HTMLButtonElement>(null);
  const globe = useRef<HTMLButtonElement>(null);
  const [codexOpen, setCodexOpen] = useState(false);
  const [transparencyOpen, setTransparencyOpen] = useState(false);
  const [scene, setScene] = useState<Scene | null>(null);
  const [fair, setFair] = useState<FairMode | null>(null);
  const [activeSnapshot, setActiveSnapshot] = useState<StudioKeepsakeSnapshot | null>(null);
  const [savedKeepsakes, setSavedKeepsakes] = useState<StudioKeepsake[]>([]);

  const setLang = useCallback((next: StudioLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STUDIO_LANG_STORAGE_KEY, next);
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
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const stored = window.localStorage.getItem(STUDIO_LANG_STORAGE_KEY);
        if (stored && isStudioLang(stored)) {
          setLangState(stored);
        } else if (typeof navigator !== 'undefined' && navigator.language) {
          const baseCode = navigator.language.toLowerCase().split('-')[0] ?? '';
          if (isStudioLang(baseCode)) {
            setLangState(baseCode);
          }
        }
      } catch {
        // Ignore storage read errors.
      }
      setFestivalState(loadStudioFestival());
      const shared = readStudioShareFromLocation(window.location.search, window.location.hash);
      if (shared) {
        setActiveSnapshot(shared);
        setScene('viewer');
      } else {
        setSavedKeepsakes(loadStudioKeepsakes());
        const query = new URLSearchParams(window.location.search);
        const mode = query.has('join') ? 'join' : query.has('stage') ? 'stage' : null;
        if (mode) {
          setFair(mode);
          setLangState(current => current === 'vi' || current === 'en' ? current : 'en');
        }
        setScene(mode ? 'modes' : 'film');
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
    playGameSfx('sfx-bamboo-tap', 0.32);
    setScene(nextMode);
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const openSavedKeepsake = useCallback((item: StudioKeepsake) => {
    unlockAndStartBgm();
    setActiveSnapshot(snapshotFromKeepsake(item));
    setScene('free');
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const remixSharedSnapshot = useCallback((snapshot: StudioKeepsakeSnapshot) => {
    clearShareParamFromUrl();
    setActiveSnapshot(snapshot);
    setScene('free');
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }, []);

  const copy = STUDIO_COPY[lang];
  const codexUi = getCodexUi(lang);

  if (!scene) return <StudioLoading />;

  if (fair && scene === 'modes') {
    return <main className="stitch-studio" data-scene="welcome" data-fair={fair} lang={lang}>
      <FairEntry works={savedKeepsakes} reopen={openSavedKeepsake} mode={fair} vi={lang === 'vi'} choose={setLang} start={() => enterMode('carp')}
        leave={() => {
          const url = new URL(location.href);
          url.searchParams.delete('stage');
          url.searchParams.delete('join');
          history.replaceState(history.state, '', url);
          setFair(null);
        }}/>
    </main>;
  }

  if (scene === 'film') {
    return (
      <>
        <CraftFilm lang={lang} onFinish={finish} skipLabel={copy.skipFilm} />
        <div className="film-sound">
          <StudioAudioToggle lang={lang} />
        </div>
      </>
    );
  }

  return (
    <main ref={stage} data-trip={trip ? trip.returning ? 'out' : 'in' : undefined}
      inert={!!trip} aria-busy={!!trip} className="stitch-studio" data-fair={fair ?? undefined} data-scene={scene} data-booth={booth && scene === 'modes'} lang={lang} dir={getStudioLangDir(lang)} data-festival={festival}>
      {scene === 'modes' && (
        <div className="stitch-modes-top">
          {!booth && <button type="button" className="present-fair" onClick={() => {
            if (lang !== 'vi' && lang !== 'en') setLangState('en');
            const url = new URL(location.href);
            url.searchParams.set('stage', '');
            history.replaceState(history.state, '', url);
            setTransparencyOpen(false);
            setFair('stage');
            window.scrollTo(0, 0);
          }}><Presentation size={19}/>{lang === 'vi' ? 'Trình chiếu' : lang === 'id' ? 'Presentasi' : 'Present'}</button>}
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
            aria-label={lang === 'vi' ? 'Nguồn & Minh bạch' : 'Sources & Credits'}
            onClick={() => setTransparencyOpen(true)}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{lang === 'vi' ? 'Minh bạch' : 'Sources'}</span>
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
              vi={lang === 'vi'}
              onClose={() => setTransparencyOpen(false)}
            />
          </>
      )}
      {booth && (
        <div className="booth-layer" inert={scene !== 'modes'}>
          <StudioLanguageContext.Provider value={lang}>
            <Booth live={scene === 'modes' && !trip && !codexOpen && !transparencyOpen} lang={lang} works={savedKeepsakes} onOpen={item => { depart('shelf'); openSavedKeepsake(item); }}
              actions={{
                back: () => setBooth(false),
                tray: () => { depart('tray'); enterMode(lang === 'vi' || lang === 'en' ? 'carp' : 'orders'); },
                free: () => { depart('tray'); enterMode('free'); },
                orders: () => { depart('orders'); enterMode('orders'); },
                book: () => setCodexOpen(true),
                chest: () => { depart('chest'); setShopEntry(true); enterMode('free'); },
                radio: () => radio.current?.click(),
                globe: () => globe.current?.click(),
              }} />
          </StudioLanguageContext.Provider>
        </div>
      )}
      {scene === 'modes' ? booth ? null : (
        <section className="stitch-modes" aria-labelledby="craft-title">
          <button className="fair-invitation" onClick={() => { setBooth(true); window.scrollTo(0, 0); }}>
            <CarpModel />
            <span>{lang === 'vi' ? 'Ghé gánh tò he' : lang === 'id' ? 'Kunjungi stan tò he' : 'Explore the tò he stall'} <ArrowRight size={17}/></span>
          </button>
          <div className="village-sign">
            <p className="stitch-eyebrow">{lang === 'vi' ? 'Nghề nặn bột dân gian' : lang === 'en' ? 'Tò He Craft · Folk Art' : copy.studioBadge}</p>
            <h1 id="craft-title">{copy.title}</h1>
          </div>
          <p className="stitch-tagline">{copy.tagline}</p>
          <div className="stitch-choices">
            <button type="button" aria-label={copy.challenge} aria-describedby="challenge-description"
              onClick={() => enterMode(lang === 'vi' || lang === 'en' ? 'carp' : 'orders')}>
              <Timer aria-hidden="true" />
              <span>{copy.challenge}<small id="challenge-description">{lang === 'vi' ? 'Nặn cá chép đội nón lá\u00A0· 60–90\u00A0giây' : lang === 'en' ? 'Carp in a conical hat · 60–90\u00A0sec' : copy.challengeDesc}</small></span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" aria-label={copy.free} aria-describedby="free-description"
              onClick={() => enterMode('free')}>
              <Hand aria-hidden="true" />
              <span>{copy.free}<small id="free-description">{copy.freeDesc}</small></span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {(lang === 'vi' || lang === 'en') && (
            <button type="button" className="stitch-orders" onClick={() => enterMode('orders')}>
              {lang === 'vi' ? 'Đơn hàng tính giờ' : 'Timed orders'}
            </button>
          )}
          <button type="button" className="visit-booth" onClick={() => {
            setBooth(true);
            window.scrollTo(0, 0);
          }}>
            {lang === 'vi' ? 'Ghé gian hàng' : lang === 'id' ? 'Kunjungi stan' : 'Visit the stall'}
          </button>
          <button type="button" className="village-replay" onClick={() => {
            unlockAndStartBgm();
            setScene('film');
          }}>
            <Film size={16} aria-hidden="true" />
            {copy.replayFilm}
          </button>
          {savedKeepsakes.length > 0 && (
            <div className="stitch-modes-keepsakes">
              <span className="stitch-keepsakes-label">
                {copy.modesKeepsakesTitle} ({savedKeepsakes.length})
              </span>
              <div className="stitch-modes-keepsake-row">
                {savedKeepsakes.slice(0, 4).map((item) => {
                  const meta = getStudioFigurineMeta(item.baseId);
                  const baseName = lang === 'vi' ? meta.nameVi : meta.nameEn;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="stitch-modes-keepsake-chip"
                      aria-label={`${copy.reopenKeepsake}: ${baseName}`}
                      onClick={() => openSavedKeepsake(item)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.dataUrl} alt={baseName} />
                      <span>{baseName}</span>
                      <RotateCcw size={13} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      ) : scene === 'carp' ? (
        <StudioLanguageContext.Provider value={lang}>
          <CarpDemo fair={fair} lang={lang} onLangChange={setLang} onBack={backToMenu} />
        </StudioLanguageContext.Provider>
      ) : (
        <StudioLanguageContext.Provider value={lang}>
          <StudioWorkshop
            key={scene === 'viewer' ? 'viewer' : activeSnapshot ? `reopen-${activeSnapshot.studioBaseId}-${activeSnapshot.dna.seed}` : scene}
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
      )}
    </main>
  );
}
