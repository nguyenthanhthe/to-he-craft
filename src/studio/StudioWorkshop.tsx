'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { GameBenchCanvas } from '@/game/components/GameBenchCanvas';
import type { BenchRendererState } from '@/game/engine/benchRenderer';
import {
  CLAY_PART_CHANNELS,
  type ClayPartChannel,
  type ClayPartColors,
} from '@/game/engine/tohe3d/clayMaterials';
import { CLAY_FACES, CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
import { createDefaultDna, MAX_GROOVES, type FigurineDNA, type PolitenessTier } from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS } from '@/atelier/engine/pigmentRecipes';
import {
  createInitialKneadMetrics, createSculptChallenge, evaluateKneadQuality, FESTIVAL_ORDERS,
  KNEAD_READY_THRESHOLD, recordSculptStroke, SCULPT_TAP_ASSIST_ACCURACY,
  type CraftPhase, type FestivalTimeOfDay,
} from '@/game/engine/craftLoopEngine';
import {
  advanceCraftSession, applyCraftRendererState, countdownMs, createChallengeSession, createFreeSession,
  editCraftGrooves, prepareCraftChallenge, retryCraftPhase, type CraftSession,
} from '@/game/engine/craftSession';
import {
  playGameSfx,
  startTactileDrag,
  stopTactileDrag,
  unlockAndStartBgm,
  updateTactileDrag,
} from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { StudioAudioToggle } from './StudioAudioToggle';
import { StudioLangToggle } from './StudioLangToggle';
import {
  deleteStudioKeepsake,
  loadStudioKeepsakes,
  saveStudioKeepsake,
  type StudioKeepsake,
} from './studioKeepsakes';
import {
  getStudioAccessoryMeta,
  getStudioFigurineMeta,
  isWorldAccessoryId,
  isWorldBaseId,
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
  type StudioAccessoryId,
  type StudioBaseId,
} from './worldCatalog';

const STUDIO_SOUNDS = {
  playGameSfx,
  unlockAndStartBgm,
  startTactileDrag,
  updateTactileDrag,
  stopTactileDrag,
};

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
  const [partColors, setPartColors] = useState<ClayPartColors>({});
  const [activePartChannel, setActivePartChannel] = useState<ClayPartChannel>('primary');
  const [studioBaseId, setStudioBaseId] = useState<StudioBaseId>(() => session.dna.baseId);
  const [studioAccId, setStudioAccId] = useState<StudioAccessoryId>(() => session.dna.accId);
  const [keepsakes, setKeepsakes] = useState<StudioKeepsake[]>(() => loadStudioKeepsakes());
  const [keepsakeFlash, setKeepsakeFlash] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [retryGreeting, setRetryGreeting] = useState(false);
  const [rendererState, setRendererState] = useState<BenchRendererState>('initializing');
  const [rendererRetryTick, setRendererRetryTick] = useState(0);
  const snapshotFnRef = useRef<(() => string | null) | null>(null);
  const running = session.mode === 'orders' && session.status === 'running';
  const rendererReady = rendererState === 'active';
  const rendererFailed = rendererState === 'unavailable' || rendererState === 'context-lost';
  const clockRunning = running && rendererReady;
  const { dna } = session;

  const handleRegisterSnapshot = useCallback((capture: (() => string | null) | null) => {
    snapshotFnRef.current = capture;
  }, []);

  // A lost or unavailable 3D context pauses the Challenge clock (never silently
  // expires or keeps counting) and resumes it once Three.js is live again.
  const handleRendererState = useCallback((next: BenchRendererState) => {
    setRendererState(next);
    const nowMs = performance.now();
    setSession((s) => applyCraftRendererState(s, next, nowMs));
  }, []);

  useEffect(() => {
    if (!clockRunning) return;
    const timer = window.setInterval(() => {
      const nowMs = performance.now();
      setSession((s) => advanceCraftSession(s, { type: 'tick', nowMs }));
    }, 200);
    return () => window.clearInterval(timer);
  }, [clockRunning]);

  const nameOfBase = (id: StudioBaseId) => {
    const meta = getStudioFigurineMeta(id);
    return lang === 'vi' ? meta.nameVi : meta.nameEn;
  };
  const nameOfAccessory = (id: StudioAccessoryId) => {
    const meta = getStudioAccessoryMeta(id);
    return lang === 'vi' ? meta.nameVi : meta.nameEn;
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

  function startOrder() {
    const nowMs = performance.now();
    setSession((s) => prepareCraftChallenge(s, nowMs));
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
          <div className="stitch-head-right">
            <StudioAudioToggle lang={lang} />
            <StudioLangToggle lang={lang} onChange={onLangChange} />
          </div>
        </div>
        {status === 'briefing' ? (
          <>
            <h1>{copy.briefingTitle}</h1>
            <strong>{recipe}</strong>
            <p>{copy.briefingInstructions(parts)}</p>
            <p>{copy.briefingDuration(session.durationMs / 1000)}</p>
            <button type="button" className="stitch-action" onClick={() => {
              unlockAndStartBgm();
              startOrder();
            }}>{copy.ready}</button>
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
              unlockAndStartBgm();
              if (status === 'expired') {
                setSession((s) => advanceCraftSession(s, { type: 'retry' }));
                setPhase(retryCraftPhase);
              } else {
                setSession(newOrder());
                setPhase('dye');
                setMetrics(createInitialKneadMetrics());
                setSculpt(createSculptChallenge(target.baseId));
                setCarving(false);
                setGlaze(false);
                setPartColors({});
                setStudioBaseId('carp');
                setStudioAccId('none');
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
  const hasPartOverrides = Object.keys(partColors).length > 0;
  const activeBaseId: StudioBaseId = free ? studioBaseId : dna.baseId;
  const activeAccId: StudioAccessoryId = free ? studioAccId : dna.accId;
  const activeBaseMeta = getStudioFigurineMeta(activeBaseId);
  const activeAccMeta = getStudioAccessoryMeta(activeAccId);

  function handleSaveKeepsake() {
    const dataUrl = snapshotFnRef.current?.();
    if (!dataUrl) return;
    const item: StudioKeepsake = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      baseId: activeBaseId,
      createdAt: Date.now(),
      dataUrl,
    };
    setKeepsakes(saveStudioKeepsake(item));
    setKeepsakeFlash(true);
    playGameSfx('sfx-coin-chime');
    window.setTimeout(() => setKeepsakeFlash(false), 1800);
  }

  return (
    <section className="stitch-bench">
      <header>
        {back}
        <h1>{free ? copy.freeBenchTitle : copy.challengeBenchTitle}</h1>
        <div className="stitch-head-right">
          <StudioAudioToggle lang={lang} />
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
            sounds={STUDIO_SOUNDS}
            normalizedFolds
            phase={phase}
            dyeReady
            dna={dna}
            partColors={partColors}
            studioBaseId={activeBaseId}
            studioAccId={activeAccId}
            lang={lang}
            timeOfDay={light}
            glaze={glaze}
            combActive={phase === 'style' && carving}
            sculptChallenge={free ? null : sculpt}
            onSculptStroke={stroke}
            onKneadMetrics={setMetrics}
            celebrationTick={0}
            resetSimTick={resetTick}
            onMixChange={(mix) => edit({ mix })}
            onAddGroove={(stroke) => setSession((s) => editCraftGrooves(s, { type: 'add', stroke }))}
            onRegisterSnapshot={handleRegisterSnapshot}
            require3D
            rendererRetryTick={rendererRetryTick}
            onRendererStateChange={handleRendererState}
          />
        </div>
        <button
          type="button"
          className="stitch-tools-toggle"
          aria-expanded={mobileToolsOpen}
          onClick={() => setMobileToolsOpen((open) => !open)}
        >
          {mobileToolsOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
          <span>{mobileToolsOpen ? copy.toggleToolsHide : copy.toggleToolsShow}</span>
        </button>
        <fieldset
          className={`stitch-tools${mobileToolsOpen ? '' : ' is-collapsed-mobile'}`}
          disabled={!rendererReady}
        >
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
                  <select value={activeBaseId} onChange={(e) => {
                    const nextBase = e.target.value as StudioBaseId;
                    setStudioBaseId(nextBase);
                    if (isWorldBaseId(nextBase)) {
                      const meta = getStudioFigurineMeta(nextBase);
                      edit({ p1: meta.defaultP1, p2: meta.defaultP2, mix: 100, grooves: [] });
                    } else {
                      edit({ baseId: nextBase, grooves: [] });
                      if (!free) {
                        setSculpt(createSculptChallenge(nextBase));
                        setPhase('sculpt');
                      }
                    }
                  }}>
                    {free
                      ? STUDIO_FIGURINES.map((b) => (
                          <option key={b.id} value={b.id}>
                            {lang === 'vi'
                              ? `${b.nameVi} (${b.countryVi})`
                              : `${b.nameEn} (${b.countryEn})`}
                          </option>
                        ))
                      : FOLK_BASES.map((b) => (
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
              <p className="stitch-heritage-note">
                <strong>
                  {lang === 'vi' ? activeBaseMeta.countryVi : activeBaseMeta.countryEn}:
                </strong>{' '}
                {lang === 'vi' ? activeBaseMeta.meaningVi : activeBaseMeta.meaningEn}
              </p>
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
                  <select value={activeAccId} onChange={(e) => {
                    const nextAcc = e.target.value as StudioAccessoryId;
                    setStudioAccId(nextAcc);
                    if (!isWorldAccessoryId(nextAcc)) {
                      edit({ accId: nextAcc });
                    }
                  }}>
                    {free
                      ? STUDIO_ACCESSORIES.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.id === 'none'
                              ? lang === 'vi' ? a.nameVi : a.nameEn
                              : lang === 'vi'
                                ? `${a.nameVi} · ${a.cultureVi}`
                                : `${a.nameEn} · ${a.cultureEn}`}
                          </option>
                        ))
                      : CULTURAL_ACCESSORIES.map((a) => (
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
              {activeAccId !== 'none' && (
                <p className="stitch-heritage-note">
                  <strong>
                    {lang === 'vi' ? activeAccMeta.nameVi : activeAccMeta.nameEn} (
                    {lang === 'vi' ? activeAccMeta.cultureVi : activeAccMeta.cultureEn}):
                  </strong>{' '}
                  {lang === 'vi' ? activeAccMeta.heritageVi : activeAccMeta.heritageEn}
                </p>
              )}
              <div className="stitch-part-palette">
                <div className="stitch-part-palette-head">
                  <span>{copy.paintPartsTitle}</span>
                  {hasPartOverrides && (
                    <button
                      type="button"
                      className="stitch-link-btn"
                      onClick={() => setPartColors({})}
                    >
                      {copy.paintReset}
                    </button>
                  )}
                </div>
                <div className="stitch-part-tabs" role="group" aria-label={copy.paintPartsTitle}>
                  {CLAY_PART_CHANNELS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      aria-pressed={activePartChannel === ch}
                      onClick={() => setActivePartChannel(ch)}
                    >
                      {copy.paintPartChannels[ch]}
                    </button>
                  ))}
                </div>
                <div className="stitch-swatches">
                  {FOLK_PIGMENTS.map((p) => {
                    const active = partColors[activePartChannel] === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className="stitch-swatch"
                        style={{ backgroundColor: p.hex }}
                        aria-label={`${copy.paintPartChannels[activePartChannel]}: ${lang === 'vi' ? p.shortVi : p.shortEn}`}
                        aria-pressed={active}
                        title={lang === 'vi' ? p.shortVi : p.shortEn}
                        onClick={() => {
                          setPartColors((prev) => ({ ...prev, [activePartChannel]: p.id }));
                          playGameSfx('sfx-clay-pop');
                        }}
                      />
                    );
                  })}
                </div>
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
                <button type="button" onClick={() => setSession((s) => editCraftGrooves(s, { type: 'undo' }))}>
                  {copy.undoCarve}
                </button>
              )}
              {free && (
                <div className="stitch-keepsake-panel">
                  <button type="button" className="stitch-action stitch-keepsake-btn" onClick={handleSaveKeepsake}>
                    <Camera size={16} aria-hidden="true" />
                    <span>{keepsakeFlash ? copy.keepsakeSaved : copy.saveKeepsake}</span>
                  </button>
                  {keepsakes.length > 0 && (
                    <div className="stitch-keepsakes">
                      <span className="stitch-keepsakes-label">{copy.keepsakesTitle} ({keepsakes.length})</span>
                      <div className="stitch-keepsake-grid">
                        {keepsakes.map((item) => (
                          <div key={item.id} className="stitch-keepsake-card">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.dataUrl} alt={nameOfBase(item.baseId)} />
                            <button
                              type="button"
                              className="stitch-keepsake-del"
                              aria-label={`${copy.deleteKeepsake}: ${nameOfBase(item.baseId)}`}
                              onClick={() => setKeepsakes(deleteStudioKeepsake(item.id))}
                            >
                              <Trash2 size={12} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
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
              {copy.greetingCards.map((card) => (
                <button type="button" key={card.tier} onClick={() => deliver(card.tier, performance.now())}>
                  {card.label}
                </button>
              ))}
            </>
          )}
        </fieldset>
      </div>
    </section>
  );
}
