'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, Hand, Timer } from 'lucide-react';
import type { CraftSession } from '@/game/engine/craftSession';
import { ensureMobileAudioUnlock, hydrateGameAudioPrefs, unlockAndStartBgm } from '@/game/audio/soundEngine';
import { CraftFilm } from './CraftFilm';
import { STUDIO_COPY, type StudioLang } from './copy';
import { StudioAudioToggle } from './StudioAudioToggle';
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
  const finish = useCallback(() => setScene('modes'), []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    hydrateGameAudioPrefs();
    ensureMobileAudioUnlock();
  }, []);

  const enterMode = useCallback((nextMode: CraftSession['mode']) => {
    unlockAndStartBgm();
    setScene(nextMode);
  }, []);

  const copy = STUDIO_COPY[lang];

  if (scene === 'film') {
    return <CraftFilm onFinish={finish} skipLabel={copy.skipFilm} />;
  }

  return (
    <main className="stitch-studio" lang={lang}>
      {scene === 'modes' ? (
        <section className="stitch-modes" aria-labelledby="craft-title">
          <div className="stitch-modes-top">
            <StudioLangToggle lang={lang} onChange={setLang} />
            <StudioAudioToggle lang={lang} />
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
        </section>
      ) : (
        <StudioLanguageContext.Provider value={lang}>
          <StudioWorkshop mode={scene} onBack={finish} lang={lang} onLangChange={setLang} />
        </StudioLanguageContext.Provider>
      )}
    </main>
  );
}
