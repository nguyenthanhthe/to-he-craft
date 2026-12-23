'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft } from 'lucide-react';
import { isMusicRequested, subscribeGameAudio } from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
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
  useEffect(() => { display.current?.setLive(live && !gallery && !failed); }, [live, gallery, failed]);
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
  const [focus, setFocus] = useState<keyof typeof labels | null>(null);
  const hints = vi ? {
    tray: 'Vê bột, vuốt đuôi rồi đội nón cho cá chép', book: 'Lật sách tìm chuyện sau mỗi con giống',
    shelf: 'Ngắm lại và nặn tiếp món quà đã lưu', chest: 'Chọn thêm mẫu và đồ trang trí',
    orders: 'Nhận đơn của khách đi hội', globe: 'Đổi ngôn ngữ cho gian hàng', radio: 'Bật, tắt tiếng hội làng',
  } : {
    tray: 'Roll, shape and crown your carp', book: 'Read the stories behind the figures',
    shelf: 'View and reshape saved gifts', chest: 'Browse shapes and decorations',
    orders: 'Take an order from a visitor', globe: 'Change the stall language', radio: 'Toggle the sounds of the fair',
  };
  function highlight(id: keyof typeof labels | null) {
    setFocus(id);
    display.current?.focus(id);
  }
  const title = vi ? 'Gian hàng tò he' : 'Tò he stall';
  return (
    <section className="craft-booth" aria-label={title}>
      <div className="stall-canopy" aria-hidden="true">
        {[0,1].map(i => <i key={i} className="stall-lantern"><span /></i>)}
      </div>
      <h1>{title}</h1>
      <p>{focus ? hints[focus] : vi ? 'Chạm vào món đồ để khám phá' : 'Choose an object to explore'}</p>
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
      <footer>
        <button onClick={actions.back} className="booth-back"><ArrowLeft size={16}/>{vi ? 'Về làng' : 'Village'}</button>
        <button onClick={actions.free}>{copy.free}</button>
      </footer>
      <dialog ref={album} onClose={() => setGallery(false)} aria-label={labels.shelf}>
        <h2>{labels.shelf}</h2>
        {!works.length && <p>{vi ? 'Hãy nặn và lưu món tò he đầu tiên để đặt lên giá.' : 'Make and save your first tò he to display it here.'}</p>}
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
          }}>{work ? copy.reopenKeepsake : copy.free}</button>
        </footer>
        <button onClick={() => album.current?.close()}>{vi ? 'Đóng' : 'Close'}</button>
      </dialog>
    </section>
  );
}
