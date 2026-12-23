'use client';

import { useRef } from 'react';
import { ArrowLeft, ArrowRight, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { STUDIO_LANG_META, type StudioLang } from './copy';
import { getStudioUi, VISIBLE_STUDIO_LANGS } from './studioI18n';
import type { StudioKeepsake } from './studioKeepsakes';

export type FairMode = 'stage' | 'join';

export function CarpModel() {
  return <span aria-hidden="true" className="fair-model" />;
}

function Invitation({ lang }: { lang: StudioLang }) {
  const ui = getStudioUi(lang).fair;
  // Never copy a presenter's query string, fragment or saved work into the invitation.
  const url = new URL('/?join', window.location.origin);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  return <div className="fair-qr">
    <h2>{ui.qrTitle}</h2>
    <QRCodeSVG value={url.href} marginSize={4} level="M" size={320} title={url.href} />
    <a href={url.href}>{url.host}/?join</a>
    {local && <small>{ui.qrLocalNote}</small>}
  </div>;
}

export function ShowInvitation({ lang }: { lang: StudioLang }) {
  const ui = getStudioUi(lang).fair;
  const modal = useRef<HTMLDialogElement>(null);
  return <>
    <button className="fair-share" onClick={() => modal.current?.showModal()}>
      <QrCode aria-hidden="true"/> {ui.invite}
    </button>
    <dialog ref={modal} className="fair-dialog" aria-label={ui.qrTitle}>
      <button onClick={() => modal.current?.close()} aria-label={ui.close}><X/></button>
      <Invitation lang={lang}/>
    </dialog>
  </>;
}

export function FairEntry({ mode, lang, choose, start, leave, works, reopen }: {
  mode: FairMode;
  works: StudioKeepsake[];
  reopen: (item: StudioKeepsake) => void;
  lang: StudioLang;
  choose: (code: StudioLang) => void;
  start: () => void;
  leave: () => void;
}) {
  const ui = getStudioUi(lang).fair;
  const presenting = mode === 'stage';
  const gallery = useRef<HTMLDialogElement>(null);
  const fish = works.filter(w => w.baseId === 'carp' && w.snapshot?.dna.carpForm);
  return <section className="fair-welcome" aria-labelledby="fair-title">
    <div className="fair-intro">
      <button className="fair-return" onClick={leave}><ArrowLeft size={18}/> {ui.returnVillage}</button>
      <div className="fair-languages">
        {VISIBLE_STUDIO_LANGS.map((code) => (
          <button
            key={code}
            lang={code}
            aria-pressed={lang === code}
            onClick={() => choose(code)}
          >
            {STUDIO_LANG_META[code].nativeLabel}
          </button>
        ))}
      </div>
      {!presenting && fish.length > 0 ? <div className="fair-collection">
        <button onClick={() => gallery.current?.showModal()}>
          <CarpModel/>
          <span>{ui.myCarp} · {fish.length}</span>
        </button>
        <dialog ref={gallery} className="fair-dialog" aria-labelledby="collection-title">
          <button onClick={() => gallery.current?.close()} aria-label={ui.close}><X/></button>
          <h2 id="collection-title">{ui.collectionTitle}</h2>
          <div className="fair-shelf">
            {fish.map((item,i) => <button key={item.id} onClick={() => {
              gallery.current?.close();
              reopen(item);
            }}>
              <span style={{backgroundImage: 'url("' + item.dataUrl + '")'}}/>
              {ui.carpItem} {fish.length-i} · {item.snapshot!.dna.carpForm!.length-1} {ui.scales}
            </button>)}
          </div>
        </dialog>
      </div> : <CarpModel/>}
      <div className="fair-copy">
        <span>{ui.eyebrow}</span>
        <h1 id="fair-title">{ui.title}</h1>
        <p>{ui.body}</p>
        <button className="stitch-action" onClick={start}>{ui.start} <ArrowRight/></button>
      </div>
    </div>
    {presenting && <Invitation lang={lang}/>}
  </section>;
}
