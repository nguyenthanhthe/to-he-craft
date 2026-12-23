import { useState } from 'react';
import { Download } from 'lucide-react';

export function CarpGift({ vi, capture }: { vi: boolean; capture: () => string | null }) {
  const [name, setName] = useState('');
  const [error, setError] = useState(false);

  async function download() {
    setError(false);
    try {
      const image = new Image();
      image.src = capture() ?? '';
      await image.decode();
      const card = document.createElement('canvas');
      card.width = 720;
      card.height = 960;
      const ctx = card.getContext('2d')!;
      ctx.fillStyle = '#ffedc8';
      ctx.fillRect(0, 0, 720, 960);
      for (const inset of [14, 24]) {
        ctx.strokeStyle = inset === 14 ? '#924424' : '#c38b42';
        ctx.lineWidth = inset === 14 ? 6 : 2;
        ctx.strokeRect(inset,inset,720-2*inset,960-2*inset);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8e2c16';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.fillText(vi ? 'Quà hội làng' : 'A gift from the fair',360,95);
      const scale = Math.min(604/image.width,590/image.height);
      const w = scale*image.width, h = scale*image.height;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(360-w/2,423-h/2,w,h,28);
      ctx.clip();
      ctx.drawImage(image,360-w/2,423-h/2,w,h);
      ctx.restore();
      ctx.fillStyle = '#1e5548';
      ctx.font = 'italic bold 44px Georgia, serif';
      ctx.fillText(name.trim() ? (vi ? 'Tặng ' : 'For ') + name.trim() : vi ? 'Tặng bạn' : 'For you',360,790,600);
      ctx.font = '26px Georgia, serif';
      ctx.fillText(vi ? 'Tôi nặn chiếc nón để cá khỏi nắng.' : 'I made a little hat to shade the carp.',360,846,610);
      ctx.fillStyle = '#8e2c16';
      ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText('TÒ HE   ·   VIỆT NAM',360,907);
      const link = document.createElement('a');
      link.download = 'to-he-ca-chep.png';
      link.href = card.toDataURL('image/png');
      link.click();
    } catch {
      setError(true);
    }
  }

  return <div className="carp-gift">
    <label>{vi ? 'Bạn tặng cá cho ai?' : 'Who is your carp for?'}
      <input value={name} maxLength={36} placeholder={vi ? 'Tên người nhận' : 'Recipient’s name'}
        onChange={event => setName(event.target.value)} />
    </label>
    <button type="button" onClick={download}><Download size={16} aria-hidden="true"/>
      {vi ? 'Tải thiệp' : 'Download card'}</button>
    {error && <p role="alert">{vi ? 'Chưa tạo được thiệp. Thử lại nhé.' : 'Could not create the card. Please retry.'}</p>}
  </div>;
}
