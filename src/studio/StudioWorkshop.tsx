'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GameBenchCanvas } from '@/game/components/GameBenchCanvas';
import type { BenchRendererState } from '@/game/engine/benchRenderer';
import { CLAY_FACES, CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { createDefaultDna, MAX_GROOVES, type FigurineDNA, type PolitenessTier } from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS } from '@/atelier/engine/pigmentRecipes';
import { GAME_LANG_PROFILES } from '@/game/data/lexicon';
import {
  createInitialKneadMetrics, createSculptChallenge, evaluateKneadQuality, FESTIVAL_ORDERS,
  KNEAD_READY_THRESHOLD, recordSculptStroke, SCULPT_TAP_ASSIST_ACCURACY,
  type CraftPhase, type FestivalTimeOfDay,
} from '@/game/engine/craftLoopEngine';
import {
  advanceCraftSession, countdownMs, createChallengeSession, createFreeSession, type CraftSession,
} from '@/game/engine/craftSession';
import { STUDIO_COPY, type StudioLang } from './copy';
import { StudioLangToggle } from './StudioLangToggle';

// One real festival order, isolated from the player's progression and album.
const order = FESTIVAL_ORDERS[0];
const target = createDefaultDna({
  baseId: order.targetBase, accId: order.targetAcc, p1: order.targetP1, p2: order.targetP2, mix: 100,
});

type Props = {
  mode: CraftSession['mode'];
  onBack: () => void;
  lang: StudioLang;
  onLangChange: (lang: StudioLang) => void;
};

function newOrder() {
  return createChallengeSession(order, createDefaultDna({ p1: 'rice', p2: 'rice' }));
}

export default function StudioWorkshop({ mode, onBack, lang, onLangChange }: Props) {
  const copy = STUDIO_COPY[lang];
  const [session, setSession] = useState<CraftSession>(() => mode === 'orders'
    ? newOrder()
    : createFreeSession(createDefaultDna({ mix: 100 })));
  const [phase, setPhase] = useState<CraftPhase>(mode === 'orders' ? 'dye' : 'style');
  const [metrics, setMetrics] = useState(createInitialKneadMetrics);
  const [sculpt, setSculpt] = useState(() => createSculptChallenge(session.dna.baseId));
  const [carving, setCarving] = useState(false);
  const [glaze, setGlaze] = useState(false);
  const [light, setLight] = useState<FestivalTimeOfDay>(order.timeOfDay);
  const [resetTick, setResetTick] = useState(0);
  const [retryGreeting, setRetryGreeting] = useState(false);
  const [rendererState, setRendererState] = useState<BenchRendererState>('initializing');
  const [rendererRetryTick, setRendererRetryTick] = useState(0);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const rendererPausedRef = useRef(false);
  const running = session.mode === 'orders' && session.status === 'running';
  const rendererReady = rendererState === 'active';
  const rendererFailed = rendererState === 'unavailable' || rendererState === 'context-lost';
  const clockRunning = running && rendererReady;
  const { dna } = session;

  // A lost or unavailable 3D context pauses the Challenge clock (never silently
  // expires or keeps counting) and resumes it once Three.js is live again.
  const handleRendererState = useCallback((next: BenchRendererState) => {
    setRendererState(next);
    if (next === 'active') {
      if (!rendererPausedRef.current) return;
      rendererPausedRef.current = false;
      const nowMs = performance.now();
      setSession((s) => (s.mode === 'orders' && s.status === 'paused'
        ? advanceCraftSession(s, { type: 'resume', nowMs })
        : s));
      return;
    }
    if (next !== 'context-lost' && next !== 'unavailable') return;
    const current = sessionRef.current;
    if (current.mode !== 'orders' || current.status !== 'running') return;
    rendererPausedRef.current = true;
    const nowMs = performance.now();
    setSession((s) => (s.mode === 'orders' && s.status === 'running'
      ? advanceCraftSession(s, { type: 'pause', nowMs })
      : s));
  }, []);

  useEffect(() => {
    if (!clockRunning) return;
    const timer = window.setInterval(() => {
      const nowMs = performance.now();
      setSession((s) => advanceCraftSession(s, { type: 'tick', nowMs }));
    }, 200);
    return () => window.clearInterval(timer);
  }, [clockRunning]);

  const nameOfBase = (id: FigurineDNA['baseId']) => {
    const meta = FOLK_BASES.find((b) => b.id === id);
    return (lang === 'vi' ? meta?.nameVi : meta?.nameEn) ?? id;
  };
  const nameOfAccessory = (id: FigurineDNA['accId']) => {
    const meta = CULTURAL_ACCESSORIES.find((a) => a.id === id);
    return (lang === 'vi' ? meta?.nameVi : meta?.nameEn) ?? id;
  };
  const recipe = [
    nameOfBase(target.baseId),
    nameOfAccessory(target.accId),
  ].join(' · ');

  function edit(change: Partial<FigurineDNA>) {
    setSession((s) => ({ ...s, dna: { ...s.dna, ...change } }));
  }

  function stroke(accuracy: number) {
    const result = recordSculptStroke(sculpt, accuracy);
    setSculpt(result.next);
    if (result.finishedNow) setPhase('style');
  }

  function deliver(pickedTier: PolitenessTier, nowMs: number) {
    setSession((s) => advanceCraftSession(s, {
      type: 'deliver', nowMs,
      delivery: {
        pickedTier, voiceBadge: false, currentCoins: 0, currentStreak: 0, completedOrderCount: 0,
        kneadQuality: evaluateKneadQuality(metrics, s.dna.mix).quality,
        sculptQuality: sculpt.quality,
      },
    }));
    setRetryGreeting(pickedTier !== order.targetTier);
  }

  const back = (
    <button type="button" className="stitch-back" onClick={onBack}>
      <ArrowLeft size={18} aria-hidden="true" /> {copy.backToModes}
    </button>
  );

  if (
    session.mode === 'orders' &&
    session.status !== 'running' &&
    session.status !== 'paused'
  ) {
    const { hint, result, status } = session;
    const parts = {
      first: lang === 'vi' ? hint.first.shortVi : hint.first.shortEn,
      second: lang === 'vi' ? hint.second.shortVi : hint.second.shortEn,
      blend: lang === 'vi' ? hint.blend.nameVi : hint.blend.nameEn,
      base: nameOfBase(session.order.targetBase),
      acc: nameOfAccessory(session.order.targetAcc),
    };
    return (
      <section className="stitch-ticket">
        <div className="stitch-ticket-top">
          {back}
          <StudioLangToggle lang={lang} onChange={onLangChange} />
        </div>
        {status === 'briefing' ? (
          <>
            <h1>{copy.briefingTitle}</h1>
            <strong>{recipe}</strong>
            <p>{copy.briefingInstructions(parts)}</p>
            <p>{copy.briefingDuration(session.durationMs / 1000)}</p>
            <button type="button" className="stitch-action" onClick={() =>
              setSession(advanceCraftSession(session, { type: 'ready', nowMs: performance.now() }))
            }>{copy.ready}</button>
          </>
        ) : (
          <>
            <h1>{result ? copy.deliveredTitle : copy.expiredTitle}</h1>
            {result && (
              <>
                <strong>{copy.stars(result.stars)}</strong>
                <p>{result.stars === 3 ? copy.perfectMatch : copy.partialMatch(recipe, parts.blend)}</p>
              </>
            )}
            <button type="button" className="stitch-action" onClick={() => {
              if (status === 'expired') {
                setSession(advanceCraftSession(session, { type: 'retry' }));
              } else {
                setSession(newOrder());
                setPhase('dye');
                setMetrics(createInitialKneadMetrics());
                setSculpt(createSculptChallenge(target.baseId));
                setCarving(false);
                setGlaze(false);
                setLight(order.timeOfDay);
                setResetTick((n) => n + 1);
              }
              setRetryGreeting(false);
            }}>{copy.tryAgain}</button>
          </>
        )}
      </section>
    );
  }

  const remaining = countdownMs(session);
  const free = session.mode === 'free';
  return (
    <section className="stitch-bench">
      <header>
        {back}
        <h1>{free ? copy.freeBenchTitle : copy.challengeBenchTitle}</h1>
        <div className="stitch-head-right">
          <StudioLangToggle lang={lang} onChange={onLangChange} />
          {remaining !== null && (
            <span role="timer" aria-label={copy.timerLabel}>{Math.ceil(remaining / 1000)}s</span>
          )}
        </div>
      </header>
      {session.mode === 'orders' && (
        <p>
          {recipe} · {lang === 'vi' ? session.hint.first.shortVi : session.hint.first.shortEn} +{' '}
          {lang === 'vi' ? session.hint.second.shortVi : session.hint.second.shortEn}
        </p>
      )}
      {rendererFailed && (
        <div
          className="stitch-renderer-state"
          role={rendererState === 'unavailable' ? 'alert' : 'status'}
          data-renderer-state={rendererState}
        >
          <strong>
            {rendererState === 'unavailable' ? copy.webglUnavailableTitle : copy.webglLostTitle}
          </strong>
          <p>
            {rendererState === 'unavailable' ? copy.webglUnavailableBody : copy.webglLostBody}
          </p>
          <button type="button" onClick={() => setRendererRetryTick((n) => n + 1)}>
            {copy.webglRetry}
          </button>
        </div>
      )}
      <div className="stitch-workspace">
        <div className="stitch-tray">
          <GameBenchCanvas
            sounds={null}
            normalizedFolds
            phase={phase}
            dyeReady
            dna={dna}
            lang={lang}
            glossLang="off"
            timeOfDay={light}
            floatingWord={null}
            glaze={glaze}
            combActive={phase === 'style' && carving}
            sculptChallenge={free ? null : sculpt}
            onSculptStroke={stroke}
            onKneadMetrics={setMetrics}
            celebrationTick={0}
            resetSimTick={resetTick}
            onMixChange={(mix) => edit({ mix })}
            onAddGroove={(stroke) => edit({ grooves: [...dna.grooves, stroke].slice(0, MAX_GROOVES) })}
            require3D
            rendererRetryTick={rendererRetryTick}
            onRendererStateChange={handleRendererState}
          />
        </div>
        <fieldset className="stitch-tools" disabled={!rendererReady}>
          {(free || phase === 'dye') && (
            <>
              {!free && <p>{copy.pickPigments(KNEAD_READY_THRESHOLD)}</p>}
              <div className="stitch-row">
                {(['p1', 'p2'] as const).map((key, i) => (
                  <label key={key}>{copy.pigmentLabel(i + 1)}
                    <select value={dna[key]} onChange={(e) => {
                      const pigment = e.target.value as FigurineDNA['p1'];
                      const mix = free ? 100 : 0;
                      edit(key === 'p1' ? { p1: pigment, mix } : { p2: pigment, mix });
                      if (!free) {
                        setMetrics(createInitialKneadMetrics());
                        setResetTick((n) => n + 1);
                      }
                    }}>
                      {FOLK_PIGMENTS.map((p) => (
                        <option key={p.id} value={p.id}>{lang === 'vi' ? p.shortVi : p.shortEn}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </>
          )}
          {phase === 'dye' && (
            <button type="button" className="stitch-action" disabled={dna.mix < KNEAD_READY_THRESHOLD}
              onClick={() => setPhase('sculpt')}>{copy.shapeDough}</button>
          )}
          {(phase === 'sculpt' || phase === 'style') && (
            <>
              <div className="stitch-row">
                <label>{copy.shapeLabel}
                  <select value={dna.baseId} onChange={(e) => {
                    const baseId = e.target.value as FigurineDNA['baseId'];
                    edit({ baseId, grooves: [] });
                    if (!free) {
                      setSculpt(createSculptChallenge(baseId));
                      setPhase('sculpt');
                    }
                  }}>
                    {FOLK_BASES.map((b) => (
                      <option key={b.id} value={b.id}>{lang === 'vi' ? b.nameVi : b.nameEn}</option>
                    ))}
                  </select>
                </label>
                <label>{copy.faceLabel}
                  <select value={dna.faceId} onChange={(e) => edit({ faceId: e.target.value as FigurineDNA['faceId'] })}>
                    {CLAY_FACES.map((f) => (
                      <option key={f.id} value={f.id}>{lang === 'vi' ? f.nameVi : f.nameEn}</option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}
          {phase === 'sculpt' && (
            <>
              <p>{copy.traceHint}</p>
              <button type="button" onClick={() => stroke(SCULPT_TAP_ASSIST_ACCURACY)}>
                {copy.strokeButton(sculpt.stepIndex + 1)}
              </button>
            </>
          )}
          {phase === 'style' && (
            <>
              <div className="stitch-row">
                <label>{copy.accessoryLabel}
                  <select value={dna.accId} onChange={(e) => edit({ accId: e.target.value as FigurineDNA['accId'] })}>
                    {CULTURAL_ACCESSORIES.map((a) => (
                      <option key={a.id} value={a.id}>{lang === 'vi' ? a.nameVi : a.nameEn}</option>
                    ))}
                  </select>
                </label>
                <label>{copy.lightLabel}
                  <select value={light} onChange={(e) => setLight(e.target.value as FestivalTimeOfDay)}>
                    <option value="morning">{copy.lights.morning}</option>
                    <option value="golden">{copy.lights.golden}</option>
                    <option value="lantern">{copy.lights.lantern}</option>
                  </select>
                </label>
              </div>
              <label>{copy.plumpnessLabel}
                <input type="range" min="-30" max="30" value={dna.squash}
                  onChange={(e) => edit({ squash: e.target.valueAsNumber })} />
              </label>
              <div className="stitch-row">
                <button type="button" aria-pressed={carving} onClick={() => setCarving(!carving)}>
                  {carving ? copy.rotate : copy.carve}
                </button>
                <button type="button" aria-pressed={glaze} onClick={() => setGlaze(!glaze)}>{copy.glaze}</button>
              </div>
              <p>{carving ? copy.carveHint(dna.grooves.length, MAX_GROOVES) : copy.rotateHint}</p>
              {dna.grooves.length > 0 && (
                <button type="button" onClick={() => edit({ grooves: dna.grooves.slice(0, -1) })}>
                  {copy.undoCarve}
                </button>
              )}
              {!free && (
                <button type="button" className="stitch-action" onClick={() => setPhase('serve')}>
                  {copy.handOver}
                </button>
              )}
            </>
          )}
          {phase === 'serve' && (
            <>
              <p role="status">{retryGreeting ? copy.greetingRetry : copy.greetingPrompt}</p>
              {GAME_LANG_PROFILES[lang].handoverCards.map((card) => (
                <button type="button" key={card.tier} onClick={() => deliver(card.tier, performance.now())}>
                  {card.native}
                </button>
              ))}
            </>
          )}
        </fieldset>
      </div>
    </section>
  );
}
