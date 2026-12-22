'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft } from 'lucide-react';
import { isMusicRequested, subscribeGameAudio } from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { createCounter } from './boothScene';
import type { StudioKeepsake } from './studioKeepsakes';

type Props = {
  lang: StudioLang;
  works: StudioKeepsake[];
  onOpen: (work: StudioKeepsake) => void;
  actions: Record<'orders' | 'tray' | 'chest' | 'book' | 'radio' | 'globe' | 'back' | 'free', () => void>;
};

export default function Booth({ lang, works, onOpen, actions }: Props) {
  const vi = lang === 'vi';
  const copy = STUDIO_COPY[lang];
  const sound = useSyncExternalStore(subscribeGameAudio, isMusicRequested, () => false);
  const [gallery, setGallery] = useState(false);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const display = useRef<ReturnType<typeof createCounter> | null>(null);
  const album = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const surface = canvas.current!;
    const lost = (e: Event) => { e.preventDefault(); setFailed(true); };
    const restored = () => { setFailed(false); display.current?.draw(); };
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
  useEffect(() => { display.current?.radio(sound); }, [sound]);
  useEffect(() => { if (gallery) album.current?.showModal(); }, [gallery]);

  const labels = {
    book: vi ? 'Sách văn hóa' : 'Stories',
    shelf: vi ? 'Giá trưng bày' : 'Collection',
    radio: sound ? (vi ? 'Tắt tiếng' : 'Mute') : (vi ? 'Bật tiếng' : 'Sound on'),
    globe: vi ? 'Ngôn ngữ' : 'Language',
    orders: vi ? 'Sổ đơn' : 'Orders',
    tray: copy.challenge,
    chest: vi ? 'Hòm đồ' : 'Shop',
  };
  const title = vi ? 'Gian hàng tò he' : 'Tò he stall';
  return (
    <section className="craft-booth" aria-label={title}>
      <h1>{title}</h1>
      <p>{vi ? 'Chạm vào món đồ để khám phá' : 'Choose an object to explore'}</p>
      <div className="booth-counter" data-fallback={failed}>
        <canvas ref={canvas} aria-hidden="true" />
        {(Object.keys(labels) as Array<keyof typeof labels>).map(id =>
          <button key={id} data-prop={id}
            aria-pressed={id === 'radio' ? sound : undefined}
            onPointerEnter={() => display.current?.focus(id)}
            onPointerLeave={() => display.current?.focus(null)}
            onFocus={() => display.current?.focus(id)}
            onBlur={() => display.current?.focus(null)}
            onClick={id === 'shelf' ? () => setGallery(true) : actions[id]}>
            <span>{labels[id]}{id === 'shelf' && works.length ? ' · ' + works.length : ''}</span>
          </button>)}
      </div>
      {failed && <p role="status">{copy.webglUnavailableTitle}</p>}
      <footer>
        <button onClick={actions.back} className="booth-back"><ArrowLeft size={16}/>{vi ? 'Về làng' : 'Village'}</button>
        <button onClick={actions.free}>{copy.free}</button>
      </footer>
      <dialog ref={album} onClose={() => setGallery(false)} aria-label={labels.shelf}>
        <h2>{labels.shelf}</h2>
        {!works.length && <p>{vi ? 'Hãy nặn và lưu món tò he đầu tiên để đặt lên giá.' : 'Make and save your first tò he to display it here.'}</p>}
        <div className="booth-works">
          {works.map((work, i) => <button key={work.id} onClick={() => { album.current?.close(); onOpen(work); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={work.dataUrl} alt={copy.reopenKeepsake + ' ' + (i + 1)} />
          </button>)}
        </div>
        <button onClick={() => album.current?.close()}>{vi ? 'Đóng' : 'Close'}</button>
      </dialog>
    </section>
  );
}
