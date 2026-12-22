'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, BookOpen, Hand, RotateCcw, Timer } from 'lucide-react';
import type { CraftSession } from '@/game/engine/craftSession';
import { ensureMobileAudioUnlock, hydrateGameAudioPrefs, unlockAndStartBgm } from '@/game/audio/soundEngine';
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

// No Three.js download or graphics context until the player chooses a mode or opens a shared figurine.
const StudioWorkshop = dynamic(() => import('./StudioWorkshop'), {
  ssr: false,
  loading: () => <StudioLoading />,
});

function StudioLoading() {
  const lang = useContext(StudioLanguageContext);
  return <p role="status" className="stitch-status">{STUDIO_COPY[lang].loadingWorkshop}</p>;
}

type Scene = 'film' | 'modes' | 'viewer' | CraftSession['mode'];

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
  const [codexOpen, setCodexOpen] = useState(false);
  const [scene, setScene] = useState<Scene>('film');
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
    setScene('modes');
  }, []);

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
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const enterMode = useCallback((nextMode: CraftSession['mode']) => {
    unlockAndStartBgm();
    setActiveSnapshot(null);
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

  if (scene === 'film') {
    return <CraftFilm onFinish={finish} skipLabel={copy.skipFilm} />;
  }

  return (
    <main className="stitch-studio" lang={lang} dir={getStudioLangDir(lang)} data-festival={festival}>
      {scene === 'modes' ? (
        <section className="stitch-modes" aria-labelledby="craft-title">
          <div className="stitch-modes-top">
            <StudioLangToggle lang={lang} onChange={setLang} />
            <StudioAudioToggle lang={lang} />
            <button
              type="button"
              className="stitch-shop-trigger stitch-codex-trigger"
              onClick={() => setCodexOpen(true)}
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>{codexUi.buttonLabel}</span>
            </button>
          </div>
          <p className="stitch-eyebrow">{copy.studioBadge}</p>
          <h1 id="craft-title">{copy.title}</h1>
          <p className="stitch-tagline">{copy.tagline}</p>
          <div className="stitch-choices">
            <button type="button" aria-label={copy.challenge} aria-describedby="challenge-description"
              onClick={() => enterMode('orders')}>
              <Timer aria-hidden="true" />
              <span>{copy.challenge}<small id="challenge-description">{copy.challengeDesc}</small></span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" aria-label={copy.free} aria-describedby="free-description"
              onClick={() => enterMode('free')}>
              <Hand aria-hidden="true" />
              <span>{copy.free}<small id="free-description">{copy.freeDesc}</small></span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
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
          <StudioCodexModal
            open={codexOpen}
            lang={lang}
            activeFestival={festival}
            onSelectFestival={setFestival}
            onClose={() => setCodexOpen(false)}
          />
        </section>
      ) : (
        <StudioLanguageContext.Provider value={lang}>
          <StudioWorkshop
            key={scene === 'viewer' ? 'viewer' : activeSnapshot ? `reopen-${activeSnapshot.studioBaseId}-${activeSnapshot.dna.seed}` : scene}
            mode={scene === 'viewer' ? 'free' : scene}
            onBack={finish}
            lang={lang}
            onLangChange={setLang}
            festival={festival}
            onFestivalChange={setFestival}
            initialSnapshot={activeSnapshot}
            readOnlyViewer={scene === 'viewer'}
            onRemixSnapshot={remixSharedSnapshot}
          />
        </StudioLanguageContext.Provider>
      )}
    </main>
  );
}
