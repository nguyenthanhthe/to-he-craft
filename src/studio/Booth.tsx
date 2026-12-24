'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Hand, Timer } from 'lucide-react';
import { isMusicRequested, playGameSfx, subscribeGameAudio } from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { getStudioUi } from './studioI18n';
import { getLocalizedFigurine, getStudioFigurineMeta } from './worldCatalog';
import { createCounter } from './boothScene';
import type { StudioKeepsake } from './studioKeepsakes';

type Props = {
  live: boolean;
  lang: StudioLang;
  works: StudioKeepsake[];
  onOpen: (work: StudioKeepsake) => void;
  actions: Record<'orders' | 'tray' | 'chest' | 'book' | 'radio' | 'globe' | 'back' | 'free', () => void>;
  playIntroOnMount?: boolean;
  introKey?: number;
  onIntroDone?: () => void;
  maxDpr?: number;
};

export default function Booth({
  live,
  lang,
  works,
  onOpen,
  actions,
  playIntroOnMount = false,
  introKey = 0,
  onIntroDone,
  maxDpr,
}: Props) {
  const copy = STUDIO_COPY[lang];
  const ui = getStudioUi(lang).booth;
  const sound = useSyncExternalStore(subscribeGameAudio, isMusicRequested, () => false);
  const [gallery, setGallery] = useState(false);
  const [selected, select] = useState<string>();
  const [introPlaying, setIntroPlaying] = useState(false);
  const work = works.find(item => item.id === selected) ?? works[0];
  const meta = work && getStudioFigurineMeta(work.baseId);
  const locMeta = meta ? getLocalizedFigurine(meta, lang) : null;
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const display = useRef<ReturnType<typeof createCounter> | null>(null);
  const album = useRef<HTMLDialogElement>(null);
  const introDoneRef = useRef(onIntroDone);
  useEffect(() => { introDoneRef.current = onIntroDone; }, [onIntroDone]);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const lost = (e: Event) => { e.preventDefault(); setFailed(true); };
    const restored = () => {
      setFailed(false);
      display.current?.resize();
      display.current?.draw();
    };
    surface.addEventListener('webglcontextlost', lost);
    surface.addEventListener('webglcontextrestored', restored);
    try {
      display.current = createCounter(surface);
    } catch {
      queueMicrotask(() => setFailed(true));
    }
    return () => {
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', restored);
      display.current?.dispose();
      display.current = null;
    };
  }, []);
  useEffect(() => {
    if (typeof maxDpr === 'number') display.current?.setMaxDpr(maxDpr);
  }, [maxDpr]);
  useEffect(() => { display.current?.setLive(live && !gallery && !failed); }, [live, gallery, failed]);
  useEffect(() => { display.current?.radio(sound); }, [sound]);
  useEffect(() => { if (gallery) album.current?.showModal(); }, [gallery]);
  useEffect(() => {
    if (!playIntroOnMount || failed || gallery || !live) return;
    const ctrl = display.current;
    if (!ctrl) return;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-reduced-motion') === 'true';
    if (reduced) {
      introDoneRef.current?.();
      return;
    }
    queueMicrotask(() => setIntroPlaying(true));
    ctrl.playIntro({
      onBeat: (beat) => {
        if (beat === 1) playGameSfx('sfx-bamboo-tap', 0.24);
        else if (beat === 2) playGameSfx('sfx-glaze', 0.28);
      },
      onComplete: () => {
        setIntroPlaying(false);
        introDoneRef.current?.();
      },
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        ctrl.skipIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [playIntroOnMount, introKey, failed, gallery, live]);

  const labels = {
    book: ui.labels.book,
    shelf: ui.labels.shelf,
    radio: sound ? ui.labels.radioOn : ui.labels.radioOff,
    globe: ui.labels.globe,
    orders: ui.labels.orders,
    tray: ui.labels.tray,
    chest: ui.labels.chest,
  };
  const [focus, setFocus] = useState<keyof typeof labels | null>(null);
  const hints = ui.hints;
  function highlight(id: keyof typeof labels | null) {
    setFocus(id);
    display.current?.focus(id);
  }
  return (
    <section className="craft-booth" aria-label={ui.title}>
      <div className="stall-canopy" aria-hidden="true">
        {[0, 1].map(i => <i key={i} className="stall-lantern"><span /></i>)}
      </div>
      <div className="booth-counter" data-fallback={failed}>
        <canvas ref={canvas} aria-hidden="true" />
        {(Object.keys(labels) as Array<keyof typeof labels>).map(id =>
          <button key={id} data-prop={id}
            aria-pressed={id === 'radio' ? sound : undefined}
            onPointerEnter={() => highlight(id)}
            onPointerLeave={() => highlight(null)}
            onFocus={() => highlight(id)}
            onBlur={() => highlight(null)}
            onClick={id === 'shelf' ? () => setGallery(true) : actions[id]}>
            <span>{labels[id]}{id === 'shelf' && works.length ? ' · ' + works.length : ''}</span>
          </button>)}
      </div>
      <div className="booth-header-hud">
        <p className="booth-eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p className="booth-hint" aria-live="polite">{focus ? hints[focus] : ui.subtitle}</p>
      </div>
      {failed && <p className="booth-webgl-status" role="status">{copy.webglUnavailableTitle}</p>}
      {introPlaying && (
        <div
          className="booth-intro-hud"
          role="status"
          aria-live="polite"
          onClick={() => display.current?.skipIntro()}
        >
          <span>{ui.eyebrow} · {ui.title}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              display.current?.skipIntro();
            }}
          >
            {copy.skipFilm}
          </button>
        </div>
      )}
      <div className="booth-ctas">
        <button type="button" className="booth-cta-primary" onClick={actions.tray}>
          <Timer size={20} aria-hidden="true" />
          <span>
            <strong>{ui.ctaChallenge}</strong>
            <small>{ui.ctaChallengeDesc}</small>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <button type="button" className="booth-cta-secondary" onClick={actions.free}>
          <Hand size={19} aria-hidden="true" />
          <span>{ui.ctaFree}</span>
        </button>
        <button type="button" className="booth-cta-tertiary" onClick={actions.orders}>
          {ui.ctaOrders}
        </button>
      </div>
      <dialog ref={album} onClose={() => setGallery(false)} aria-label={labels.shelf}>
        <h2>{labels.shelf}</h2>
        {!works.length && <p>{ui.collectionEmpty}</p>}
        {work && locMeta && <>
          <figure className="booth-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={work.dataUrl} alt={locMeta.name} />
            <figcaption aria-live="polite">
              <strong>{locMeta.name}</strong>
              {locMeta.meaning}
            </figcaption>
          </figure>
          <div className="booth-works">
            {works.map((item, i) => <button key={item.id} aria-pressed={item === work}
              onClick={() => select(item.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.dataUrl} alt={labels.shelf + ' ' + (i + 1)} />
            </button>)}
          </div>
        </>}
        <footer>
          <button onClick={() => {
            album.current?.close();
            if (work) onOpen(work);
            else actions.free();
          }}>{work ? copy.reopenKeepsake : ui.ctaFree}</button>
        </footer>
        <button onClick={() => album.current?.close()}>{ui.close}</button>
      </dialog>
    </section>
  );
}
