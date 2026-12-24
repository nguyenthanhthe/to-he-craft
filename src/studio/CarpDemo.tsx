'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { guidedTail, SCALE_LIMIT, type CarpForm, type CarpTool } from '@/atelier/engine/carpForm';
import { ArrowLeft, Camera, Check, ChevronDown, ChevronUp, MessageSquareHeart, ShieldCheck, Undo2, Rotate3D, Waves, MoveDiagonal2 } from 'lucide-react';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import { GameBenchCanvas } from '@/game/components/GameBenchCanvas';
import type { BenchRendererState } from '@/game/engine/benchRenderer';
import {
  createSculptChallenge, KNEAD_READY_THRESHOLD, recordSculptStroke,
} from '@/game/engine/craftLoopEngine';
import {
  playGameSfx, playNativeVoice, startTactileDrag, stopTactileDrag, unlockAndStartBgm, updateTactileDrag,
} from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { CarpModel, ShowInvitation, type FairMode } from './FairEntry';
import { CarpGift } from './CarpGift';
import { FeedbackModal } from './FeedbackModal';
import { StudioAudioToggle } from './StudioAudioToggle';
import { getStudioUi } from './studioI18n';
import { StudioLangToggle } from './StudioLangToggle';
import { saveStudioKeepsakeWithStatus } from './studioKeepsakes';
import { TransparencyModal } from './TransparencyModal';

const sounds = { playGameSfx, startTactileDrag, stopTactileDrag, unlockAndStartBgm, updateTactileDrag };
const noop = () => {};

const DYE_NAME_KEY: Record<'gac' | 'hoe' | 'cham' | 'nhonoi', 'gac' | 'hoe' | 'cham' | 'nhonoi'> = {
  gac: 'gac',
  hoe: 'hoe',
  cham: 'cham',
  nhonoi: 'nhonoi',
};

export default function CarpDemo({ lang, onLangChange, onBack, fair }: {
  fair: FairMode | null;
  lang: StudioLang;
  onLangChange: (lang: StudioLang) => void;
  onBack: () => void;
}) {
  const copy = STUDIO_COPY[lang];
  const ui = getStudioUi(lang).carp;
  const [base] = useState(() => createDefaultDna({ baseId: 'carp', accId: 'none' }));
  const [color, setColor] = useState<PigmentId | null>(null);
  const [mix, setMix] = useState(0);
  const [reset, setReset] = useState(0);
  const [sculpt, setSculpt] = useState(() => createSculptChallenge('carp'));
  const [missed, setMissed] = useState(false);
  const [history, setHistory] = useState<CarpForm[]>([]);
  const [tool, setTool] = useState<CarpTool>('tail');
  const [hint, setHint] = useState(false);
  const [squash, setSquash] = useState(0);
  const form = history.at(-1);
  const scales = form ? form.length - 1 : 0;
  const [hat, setHat] = useState(false);
  const [shaping, setShaping] = useState(false);
  const [renderer, setRenderer] = useState<BenchRendererState>('initializing');
  const [retry, setRetry] = useState(0);
  const capture = useRef<(() => string | null) | null>(null);
  const registerSnapshot = useCallback((fn: (() => string | null) | null) => {
    capture.current = fn;
  }, []);
  const [saveState, setSaveState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [transparencyOpen, setTransparencyOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const phase = sculpt.completed ? 'style' : shaping ? 'sculpt' : 'dye';
  const step = hat ? 4 : sculpt.completed ? 3 : shaping ? 2 : color ? 1 : 0;
  const titles = ui.titles;
  const craftNotes = ui.craftNotes;
  const dna = {
    ...base,
    lang,
    squash,
    ...(form ? { v: 2 as const, carpForm: form } : {}),
    p1: color ?? ('rice' as const),
    p2: color ?? ('rice' as const),
    mix: shaping ? 100 : mix,
    accId: hat ? ('nonla' as const) : ('none' as const),
  };

  function dyeLabel(id: PigmentId): string {
    if (id === 'gac' || id === 'hoe' || id === 'cham' || id === 'nhonoi') {
      return ui.dyes[DYE_NAME_KEY[id]];
    }
    return lang === 'vi' ? 'Gạo trắng' : 'Rice dough';
  }

  function trackContact(event: React.PointerEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (!el.dataset.pressed || event.pointerType !== 'mouse') return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--contact-x', (event.clientX - rect.left) + 'px');
    el.style.setProperty('--contact-y', (event.clientY - rect.top) + 'px');
  }

  function choose(id: PigmentId) {
    const label = dyeLabel(id);
    if (id === 'gac' || id === 'hoe' || id === 'cham' || id === 'nhonoi') {
      playNativeVoice(lang, `dye_${id}`, label, { forceUnmute: true });
    }
    if (id === color) return;
    setColor(id);
    setReset(n => n + 1);
    setMix(0);
    playGameSfx('sfx-clay-pop', 0.4);
  }

  function stroke(accuracy: number, dx: number, dy: number) {
    const result = recordSculptStroke(sculpt, accuracy);
    setMissed(!result.stepJustCompleted);
    if (!result.stepJustCompleted) return;
    if (!sculpt.stepIndex) setHistory([[guidedTail(dx, dy)]]);
    else setSquash(Math.round(Math.max(-16, Math.min(16, (0.31 - dy) * 115))));
    setSculpt(result.next);
    playGameSfx(result.finishedNow ? 'sfx-sculpt-pop' : 'sfx-clay-pop', 0.42);
  }

  function editCarp(next: CarpForm | null) {
    setHint(!next);
    // Keep the guided baseline and the last 24 changes, guarded against empty prev.
    if (next) {
      setHistory(prev => (prev.length === 0 ? [next] : [prev[0], ...prev.slice(1).slice(-23), next]));
    }
  }

  function undoStroke() {
    setHint(false);
    if (history.length > 1) {
      setHistory(prev => prev.slice(0, -1));
      playGameSfx('sfx-bamboo-tap', 0.3);
      return;
    }
    if (!sculpt.completed) setHistory([]);
    setSquash(0);
    const start = createSculptChallenge('carp');
    setSculpt(sculpt.completed ? recordSculptStroke(start, sculpt.accuracies[0]).next : start);
    setMissed(false);
    playGameSfx('sfx-bamboo-tap', 0.3);
  }

  const whistleTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (whistleTimerRef.current !== null) window.clearTimeout(whistleTimerRef.current);
  }, []);

  function finishWithHat() {
    setHat(true);
    playGameSfx('sfx-glaze', 0.5, 900, 'carp');
    if (whistleTimerRef.current !== null) window.clearTimeout(whistleTimerRef.current);
    whistleTimerRef.current = window.setTimeout(() => {
      playGameSfx('sfx-whistle-tote', 0.34, 400);
    }, 620);
  }

  function save() {
    const dataUrl = capture.current?.();
    if (!dataUrl) return setSaveState('error');
    const createdAt = Date.now();
    const { persisted } = saveStudioKeepsakeWithStatus({
      id: String(createdAt),
      baseId: 'carp',
      dataUrl,
      createdAt,
      snapshot: {
        v: 1,
        dna,
        studioBaseId: 'carp',
        studioAccId: 'nonla',
        partColors: {},
        glaze: true,
        light: 'golden',
        activeFinish: null,
      },
    });
    setSaveState(persisted ? 'saved' : 'error');
    if (persisted) playGameSfx('sfx-bamboo-tap', 0.32);
  }

  const toolLabels: Record<CarpTool, string> =
    lang === 'vi' ? { tail: 'Kéo đuôi', scale: 'Khắc vảy', turn: 'Xoay' }
    : lang === 'ja' ? { tail: '尾びれ', scale: 'うろこ', turn: '回転' }
    : lang === 'ko' ? { tail: '꼬리', scale: '비늘', turn: '회전' }
    : lang === 'zh' ? { tail: '拉鱼尾', scale: '刻鱼鳞', turn: '旋转' }
    : lang === 'fr' ? { tail: 'Queue', scale: 'Écailles', turn: 'Tourner' }
    : { tail: 'Tail', scale: 'Scales', turn: 'Turn' };

  return (
    <section
      className="stitch-bench carp-demo studio-fullscreen"
      data-step={step}
      data-tool={step === 3 ? tool : undefined}
      data-drawer-open={drawerOpen}
    >
      <div className="stitch-tray studio-viewport"
        onPointerDownCapture={event => {
          if (fair === 'stage' && event.pointerType === 'mouse') {
            event.currentTarget.dataset.pressed = 'true';
            trackContact(event);
          }
        }}
        onPointerMoveCapture={trackContact}
        onPointerUpCapture={e => delete e.currentTarget.dataset.pressed}
        onPointerCancelCapture={e => delete e.currentTarget.dataset.pressed}
        onPointerLeave={e => delete e.currentTarget.dataset.pressed}>
        <GameBenchCanvas className="studio-bench-canvas" sounds={sounds} normalizedFolds manualOnly require3D phase={phase}
          dyeReady={!!color} dna={dna} studioBaseId="carp" studioAccId={dna.accId}
          lang={lang} timeOfDay={hat ? 'golden' : 'morning'} glaze={hat} combActive={false}
          carpTool={step === 3 ? tool : 'turn'} onCarpEdit={editCarp}
          sculptChallenge={sculpt} onSculptStroke={stroke} celebrationTick={0}
          resetSimTick={reset} onMixChange={setMix} onAddGroove={noop}
          onRegisterSnapshot={registerSnapshot}
          rendererRetryTick={retry} onRendererStateChange={setRenderer} />
      </div>
      <header className="studio-hud-top carp-hud-top">
        <div className="studio-hud-left">
          <button type="button" className="stitch-back" onClick={onBack} aria-label={ui.back}><ArrowLeft size={18} aria-hidden="true" /></button>
          <div className="carp-hud-title-wrap">
            <h1 aria-live="polite">{fair === 'join' ? titles[step] : ui.headerTitle}</h1>
            <div className="carp-step-pill" aria-hidden="true">
              <span>{ui.stepOf(step + 1, 5)}</span>
              <span className="carp-steps">{titles.map((t, i) => <i key={t} data-lit={i <= step} />)}</span>
            </div>
          </div>
        </div>
        <div className="studio-hud-right">
          {fair === 'stage' && <ShowInvitation lang={lang} />}
          <StudioAudioToggle lang={lang} />
          <StudioLangToggle lang={lang} onChange={onLangChange} />
        </div>
      </header>
      {(renderer === 'unavailable' || renderer === 'context-lost') && (
        <div className="stitch-renderer-state studio-renderer-banner" role="alert">
          {renderer === 'unavailable' ? copy.webglUnavailableBody : copy.webglLostBody}
          <button type="button" onClick={() => setRetry(n => n + 1)}>{copy.webglRetry}</button>
        </div>
      )}
      <div className={`studio-drawer-shell carp-drawer-shell${drawerOpen ? ' is-open' : ' is-collapsed'}`}>
        <button
          type="button"
          className="carp-drawer-toggle"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(o => !o)}
        >
          <span>{fair !== 'join' ? `${ui.stepOf(step + 1, 5)} · ${titles[step]}` : titles[step]}</span>
          {drawerOpen ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
        </button>
        {drawerOpen && (
          <fieldset className="stitch-tools studio-drawer-body carp-drawer-body" disabled={renderer !== 'active' && !hat}>
            <div aria-live="polite">
              {fair !== 'join' && <h2>{ui.stepOf(step + 1, 5)} · {titles[step]}</h2>}
              <p className="craft-note">{craftNotes[step]}</p>
            </div>
            {phase === 'dye' && <>
              <p>{!color ? ui.prompts[0] : mix >= KNEAD_READY_THRESHOLD ? ui.kneadReady : ui.kneadHint}</p>
              <div className="carp-colors">
                {FOLK_PIGMENTS.filter(p => p.id !== 'rice').map(p =>
                  <button key={p.id} type="button" aria-pressed={color === p.id} onClick={() => choose(p.id)}>
                    <i style={{ backgroundColor: p.hex }}>{color === p.id && <Check size={20} />}</i>
                    {dyeLabel(p.id)}
                  </button>)}
              </div>
              {color && <div className="dough-recipe">
                <span>{ui.doughRecipe} ({dyeLabel(color)})</span>
                <progress value={Math.min(mix, KNEAD_READY_THRESHOLD)} max={KNEAD_READY_THRESHOLD}
                  aria-label={ui.progressLabel} />
              </div>}
              {color && <button type="button" className="stitch-action" disabled={mix < KNEAD_READY_THRESHOLD}
                onClick={() => { setShaping(true); playGameSfx('sfx-bamboo-tap', 0.3); }}>
                {ui.next}
              </button>}
            </>}
            {phase === 'sculpt' && <p role="status" data-missed={missed}>
              {missed ? `${ui.sculptMissed} ` : ''}{ui.sculptHint}
            </p>}
            {step === 2 && sculpt.stepIndex > 0 && <button type="button" className="carp-undo" onClick={undoStroke}>
              {ui.undo}
            </button>}
            {step === 3 && <>
              <div className="carp-toolbox" role="group" aria-label={ui.toolsLabel}>
                {(['tail', 'scale', 'turn'] as const).map(id => {
                  const Icon = { tail: MoveDiagonal2, scale: Waves, turn: Rotate3D }[id];
                  return <button key={id} type="button" data-carp-tool={id} aria-pressed={tool === id}
                    onClick={() => { setTool(id); setHint(false); }}><Icon size={20} aria-hidden />{toolLabels[id]}</button>;
                })}
                <button type="button" className="carp-undo" onClick={undoStroke}>
                  <Undo2 size={20} aria-hidden />{ui.undo}
                </button>
              </div>
              <p role="status" data-missed={hint}>
                {tool === 'scale' ? <b>{scales}/{SCALE_LIMIT} · </b> : null}
                {ui.prompts[2]}
              </p>
              <button type="button" className="stitch-action" onClick={finishWithHat}>
                {ui.titles[3]}
              </button>
            </>}
            {step < 3 && <figure className="carp-study">
              <CarpModel />
              <figcaption>{ui.prompts[step]}</figcaption>
            </figure>}
            {hat && <>
              {!fair && <blockquote>{ui.storyQuote}</blockquote>}
              <p className="carp-fiction-cue">{ui.fictionCue}</p>
              <div className="carp-gift-paper-wrap">
                <CarpGift
                  lang={lang}
                  captureDisabled={renderer !== 'active'}
                  capture={() => capture.current?.() ?? null}
                />
              </div>
              {saveState === 'saved' ? <button type="button" className="stitch-action" onClick={onBack}>
                {ui.saved} · {ui.back}
              </button> : <button type="button" className="stitch-action" disabled={renderer !== 'active'} onClick={save}><Camera size={18} />
                {ui.keepsakeLabel}
              </button>}
              {saveState === 'error' && <p role="alert">{ui.saveError}</p>}
              <div className="carp-trust-links">
                <button type="button" onClick={() => setFeedbackOpen(true)}>
                  <MessageSquareHeart size={16} aria-hidden="true" />
                  {ui.feedbackLink}
                </button>
                <button type="button" onClick={() => setTransparencyOpen(true)}>
                  <ShieldCheck size={16} aria-hidden="true" />
                  {ui.sourcesLink}
                </button>
              </div>
            </>}
          </fieldset>
        )}
      </div>
      <TransparencyModal open={transparencyOpen} lang={lang} onClose={() => setTransparencyOpen(false)} />
      <FeedbackModal open={feedbackOpen} lang={lang} onClose={() => setFeedbackOpen(false)} />
    </section>
  );
}
