'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, Globe, Hand, Timer } from 'lucide-react';
import type { CraftSession } from '@/game/engine/craftSession';
import { getPlazaStrings } from '@/game/data/plazaStrings';
import { getWeeklyChallengeForDate, type WeeklyThemeId } from '@/lib/weeklyChallenge';
import type { PlazaFigurineEntry } from '@/game/lib/plazaClient';
import { useToHeGameStore } from '@/game/store/game-ui-store';
import { CraftFilm } from './CraftFilm';
import { STUDIO_COPY, type StudioLang } from './copy';
import { StudioLangToggle } from './StudioLangToggle';

const StudioLanguageContext = createContext<StudioLang>('vi');

// No Three.js download or graphics context until the player chooses a mode.
const StudioWorkshop = dynamic(() => import('./StudioWorkshop'), {
  ssr: false,
  loading: () => <StudioLoading />,
});

const GlobalPlazaModal = dynamic(
  () => import('@/game/components/GlobalPlazaModal').then((mod) => mod.GlobalPlazaModal),
  { ssr: false },
);

const PlazaRemixHost = dynamic(
  () => import('@/game/components/ToHeGameRoot').then((mod) => mod.ToHeGameRoot),
  { ssr: false, loading: () => <StudioLoading /> },
);

function StudioLoading() {
  const lang = useContext(StudioLanguageContext);
  return <p role="status" className="stitch-status">{STUDIO_COPY[lang].loadingWorkshop}</p>;
}

type Scene = 'film' | 'modes' | 'plaza-remix' | CraftSession['mode'];

export function StudioApp() {
  const [lang, setLang] = useState<StudioLang>('vi');
  const [scene, setScene] = useState<Scene>('film');
  const [plazaOpen, setPlazaOpen] = useState(false);
  const [remixSource, setRemixSource] = useState<PlazaFigurineEntry | null>(null);
  const [weeklyThemeTag, setWeeklyThemeTag] = useState<WeeklyThemeId | null>(null);
  const bestRushScore = useToHeGameStore((s) => s.bestRushScore);
  const setGameLang = useToHeGameStore((s) => s.setLang);
  const finish = useCallback(() => setScene('modes'), []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const copy = STUDIO_COPY[lang];
  const plazaUi = getPlazaStrings(lang);
  const weekly = useMemo(() => getWeeklyChallengeForDate(), []);

  if (scene === 'film') {
    return <CraftFilm onFinish={finish} skipLabel={copy.skipFilm} />;
  }

  if (scene === 'plaza-remix') {
    return (
      <PlazaRemixHost
        initialRemixSource={remixSource}
        initialWeeklyThemeId={weeklyThemeTag}
        onExitToStudio={() => {
          setRemixSource(null);
          setWeeklyThemeTag(null);
          setScene('modes');
        }}
      />
    );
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
            <button
              type="button"
              data-testid="studio-plaza-btn"
              aria-label={plazaUi.plazaAria}
              aria-describedby="plaza-description"
              onClick={() => setPlazaOpen(true)}
            >
              <Globe aria-hidden="true" />
              <span>
                {plazaUi.plazaBtn}
                <small id="plaza-description">
                  {weekly.weekId} · {weekly.theme.titles[lang]}
                </small>
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : (
        <StudioLanguageContext.Provider value={lang}>
          <StudioWorkshop mode={scene} onBack={finish} lang={lang} onLangChange={setLang} />
        </StudioLanguageContext.Provider>
      )}
      {plazaOpen && (
        <GlobalPlazaModal
          open={plazaOpen}
          lang={lang}
          bestRushScore={bestRushScore}
          onRemixFigurine={(entry) => {
            setGameLang(lang);
            setPlazaOpen(false);
            setRemixSource(entry);
            setWeeklyThemeTag(entry.weeklyThemeId ?? null);
            setScene('plaza-remix');
          }}
          onCraftWeeklyTheme={(themeId) => {
            setGameLang(lang);
            setPlazaOpen(false);
            setRemixSource(null);
            setWeeklyThemeTag(themeId);
            setScene('plaza-remix');
          }}
          onClose={() => setPlazaOpen(false)}
        />
      )}
    </main>
  );
}
