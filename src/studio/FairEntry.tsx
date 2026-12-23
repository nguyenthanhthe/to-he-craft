'use client';

import { useRef } from 'react';
import { ArrowLeft, ArrowRight, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export type FairMode = 'stage' | 'join';

export function CarpModel() {
  return <span aria-hidden="true" className="fair-model" />;
}

function Invitation({ vi }: { vi: boolean }) {
  // Never copy a presenter's query string, fragment or saved work into the invitation.
  const url = new URL('/?join', window.location.origin);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  return <div className="fair-qr">
    <h2>{vi ? 'Quét để nặn cá' : 'Scan to make a carp'}</h2>
    <QRCodeSVG value={url.href} marginSize={4} level="M" size={320} title={url.href} />
    <a href={url.href}>{url.host}/?join</a>
    {local && <small>{vi ? 'Bản thử cục bộ · Cần chuyển tiếp cổng ADB' : 'Local preview · Requires ADB port forwarding'}</small>}
  </div>;
}

export function ShowInvitation({ vi }: { vi: boolean }) {
  const modal = useRef<HTMLDialogElement>(null);
  return <>
    <button className="fair-share" onClick={() => modal.current?.showModal()}>
      <QrCode aria-hidden="true"/> {vi ? 'Mời chơi' : 'Invite'}
    </button>
    <dialog ref={modal} className="fair-dialog" aria-label={vi ? 'Mã tham gia' : 'Join QR'}>
      <button onClick={() => modal.current?.close()} aria-label={vi ? 'Đóng' : 'Close'}><X/></button>
      <Invitation vi={vi}/>
    </dialog>
  </>;
}

export function FairEntry({ mode, vi, choose, start, leave }: {
  mode: FairMode;
  vi: boolean;
  choose: (code: 'vi' | 'en') => void;
  start: () => void;
  leave: () => void;
}) {
  const presenting = mode === 'stage';
  return <section className="fair-welcome" aria-labelledby="fair-title">
    <div className="fair-intro">
      <button className="fair-return" onClick={leave}><ArrowLeft size={18}/> {vi ? 'Về làng' : 'Village'}</button>
      <div className="fair-languages">
        <button lang="vi" aria-pressed={vi} onClick={() => choose('vi')}>Tiếng Việt</button>
        <button lang="en" aria-pressed={!vi} onClick={() => choose('en')}>English</button>
      </div>
      <CarpModel/>
      <div className="fair-copy">
        <span>TÒ HE · VIỆT NAM</span>
        <h1 id="fair-title">{vi ? 'Cá chép đội nón' : 'A carp in a conical hat'}</h1>
        <p>{vi ? 'Nặn bột gạo, đội nón lá cho cá rồi làm thiệp tặng bạn.' : 'Shape rice dough, add a palm-leaf hat and make a card for a friend.'}</p>
        <button className="stitch-action" onClick={start}>{vi ? 'Bắt đầu nặn' : 'Start shaping'} <ArrowRight/></button>
      </div>
    </div>
    {presenting && <Invitation vi={vi}/>}
  </section>;
}
