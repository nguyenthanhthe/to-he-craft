'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, Globe, Hand, Timer } from 'lucide-react';
import type { CraftSession } from '@/game/engine/craftSession';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import {
  fetchCommunitySnapshot,
  type CommunityGalleryEntry,
} from '@/game/lib/communityGallery';
import { GlobalGalleryModal } from '@/game/components/GlobalGalleryModal';
import { CraftFilm } from './CraftFilm';
import { STUDIO_COPY, type StudioLang } from './copy';
import { StudioLangToggle } from './StudioLangToggle';

const StudioLanguageContext = createContext<StudioLang>('vi');

// No Three.js download or graphics context until the player chooses a mode.
const StudioWorkshop = dynamic(() => import('./StudioWorkshop'), {
  ssr: false,
  loading: () => <StudioLoading />,
});

function StudioLoading() {
  const lang = useContext(StudioLanguageContext);
  return <p role="status" className="stitch-status">{STUDIO_COPY[lang].loadingWorkshop}</p>;
}

type Scene = 'film' | 'modes' | CraftSession['mode'];

export function StudioApp() {
  const [lang, setLang] = useState<StudioLang>('vi');
  const [scene, setScene] = useState<Scene>('film');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [dailyGlobalCount, setDailyGlobalCount] = useState<number | null>(null);
  const [galleryEntries, setGalleryEntries] = useState<CommunityGalleryEntry[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryOffline, setGalleryOffline] = useState(false);
  const finish = useCallback(() => setScene('modes'), []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let cancelled = false;
    const todayKey = new Date().toISOString().slice(0, 10);
    queueMicrotask(() => {
      if (!cancelled) setGalleryLoading(true);
    });
    void fetchCommunitySnapshot(todayKey).then((snap) => {
      if (cancelled) return;
      setGalleryLoading(false);
      if (!snap) {
        setDailyGlobalCount(null);
        setGalleryOffline(true);
        return;
      }
      setDailyGlobalCount(snap.dailyCount);
      setGalleryEntries(snap.entries);
      setGalleryOffline(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenGallery = () => {
    setGalleryOpen(true);
    const todayKey = new Date().toISOString().slice(0, 10);
    void fetchCommunitySnapshot(todayKey).then((snap) => {
      if (!snap) {
        setGalleryOffline(true);
        return;
      }
      setDailyGlobalCount(snap.dailyCount);
      setGalleryEntries(snap.entries);
      setGalleryOffline(false);
    });
  };

  const copy = STUDIO_COPY[lang];
  const ui6 = getUiStringsV6(lang);

  if (scene === 'film') {
    return <CraftFilm onFinish={finish} skipLabel={copy.skipFilm} />;
  }

  return (
    <main className="stitch-studio" lang={lang}>
      {scene === 'modes' ? (
        <section className="stitch-modes" aria-labelledby="craft-title">
          <div className="stitch-modes-top">
            <StudioLangToggle lang={lang} onChange={setLang} />
          </div>
          <p className="stitch-eyebrow">{copy.studioBadge}</p>
          <h1 id="craft-title">{copy.title}</h1>
          <p className="stitch-tagline">{copy.tagline}</p>
          <div className="stitch-choices">
            <button type="button" aria-label={copy.challenge} aria-describedby="challenge-description"
              onClick={() => setScene('orders')}>
              <Timer aria-hidden="true" />
              <span>{copy.challenge}<small id="challenge-description">{copy.challengeDesc}</small></span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" aria-label={copy.free} aria-describedby="free-description"
              onClick={() => setScene('free')}>
              <Hand aria-hidden="true" />
              <span>{copy.free}<small id="free-description">{copy.freeDesc}</small></span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <div className="stitch-community">
            {dailyGlobalCount !== null && (
              <div data-testid="landing-daily-count" className="stitch-community-count">
                <Globe className="size-4 text-[#1D4ED8]" aria-hidden="true" />
                <span className="tabular-nums">{ui6.globalDailyCountBadge(dailyGlobalCount)}</span>
              </div>
            )}
            <button
              type="button"
              data-testid="landing-gallery-btn"
              onClick={handleOpenGallery}
              className={
                dailyGlobalCount === null
                  ? 'stitch-community-btn stitch-community-btn--full'
                  : 'stitch-community-btn'
              }
            >
              <Globe className="size-4 text-[#916033]" aria-hidden="true" />
              <span>{ui6.globalGalleryBtn}</span>
            </button>
          </div>
        </section>
      ) : (
        <StudioLanguageContext.Provider value={lang}>
          <StudioWorkshop mode={scene} onBack={finish} lang={lang} onLangChange={setLang} />
        </StudioLanguageContext.Provider>
      )}
      <GlobalGalleryModal
        open={galleryOpen}
        lang={lang}
        entries={galleryEntries}
        loading={galleryLoading}
        offline={galleryOffline}
        dailyCount={dailyGlobalCount}
        onClose={() => setGalleryOpen(false)}
      />
    </main>
  );
}
