'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Hand, Timer } from 'lucide-react';
import { isMusicRequested, subscribeGameAudio } from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { getStudioUi } from './studioI18n';
import { getStudioFigurineMeta } from './worldCatalog';
import { createCounter } from './boothScene';
import type { StudioKeepsake } from './studioKeepsakes';

type Props = {
  live: boolean;
  lang: StudioLang;
  works: StudioKeepsake[];
  onOpen: (work: StudioKeepsake) => void;
  actions: Record<'orders' | 'tray' | 'chest' | 'book' | 'radio' | 'globe' | 'back' | 'free', () => void>;
};

export default function Booth({ live, lang, works, onOpen, actions }: Props) {
  const vi = lang === 'vi';
  const copy = STUDIO_COPY[lang];
  const ui = getStudioUi(lang).booth;
  const sound = useSyncExternalStore(subscribeGameAudio, isMusicRequested, () => false);
  const [gallery, setGallery] = useState(false);
  const [selected, select] = useState<string>();
  const work = works.find(item => item.id === selected) ?? works[0];
  const meta = work && getStudioFigurineMeta(work.baseId);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const display = useRef<ReturnType<typeof createCounter> | null>(null);
  const album = useRef<HTMLDialogElement>(null);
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
  useEffect(() => { display.current?.setLive(live && !gallery && !failed); }, [live, gallery, failed]);
  useEffect(() => { display.current?.radio(sound); }, [sound]);
  useEffect(() => { if (gallery) album.current?.showModal(); }, [gallery]);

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
      <p className="booth-eyebrow">{ui.eyebrow}</p>
      <h1>{ui.title}</h1>
      <p className="booth-hint" aria-live="polite">{focus ? hints[focus] : ui.subtitle}</p>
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
      {failed && <p role="status">{copy.webglUnavailableTitle}</p>}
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
        {work && meta && <>
          <figure className="booth-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={work.dataUrl} alt={vi ? meta.nameVi : meta.nameEn} />
            <figcaption aria-live="polite">
              <strong>{vi ? meta.nameVi : meta.nameEn}</strong>
              {vi ? meta.meaningVi : meta.meaningEn}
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
