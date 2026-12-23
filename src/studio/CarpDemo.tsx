'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, Camera, Check } from 'lucide-react';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS, getPigmentMeta, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import { GameBenchCanvas } from '@/game/components/GameBenchCanvas';
import type { BenchRendererState } from '@/game/engine/benchRenderer';
import {
  createSculptChallenge, KNEAD_READY_THRESHOLD, recordSculptStroke,
} from '@/game/engine/craftLoopEngine';
import {
  playGameSfx, startTactileDrag, stopTactileDrag, unlockAndStartBgm, updateTactileDrag,
} from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { CarpModel, ShowInvitation, type FairMode } from './FairEntry';
import { CarpGift } from './CarpGift';
import { StudioAudioToggle } from './StudioAudioToggle';
import { StudioLangToggle } from './StudioLangToggle';
import { saveStudioKeepsakeWithStatus } from './studioKeepsakes';

const sounds = { playGameSfx, startTactileDrag, stopTactileDrag, unlockAndStartBgm, updateTactileDrag };
const noop = () => {};

export default function CarpDemo({ lang, onLangChange, onBack, fair }: {
  fair: FairMode | null;
  lang: StudioLang;
  onLangChange: (lang: StudioLang) => void;
  onBack: () => void;
}) {
  const vi = lang === 'vi';
  const copy = STUDIO_COPY[lang];
  const [base] = useState(() => createDefaultDna({ baseId: 'carp', accId: 'none' }));
  const [color, setColor] = useState<PigmentId | null>(null);
  const [mix, setMix] = useState(0);
  const [reset, setReset] = useState(0);
  const [sculpt, setSculpt] = useState(() => createSculptChallenge('carp'));
  const [missed, setMissed] = useState(false);
  const [hat, setHat] = useState(false);
  const [shaping, setShaping] = useState(false);
  const [renderer, setRenderer] = useState<BenchRendererState>('initializing');
  const [retry, setRetry] = useState(0);
  const capture = useRef<(() => string | null) | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saved' | 'error'>('idle');
  const phase = sculpt.completed ? 'style' : shaping ? 'sculpt' : 'dye';
  const step = hat ? 4 : sculpt.completed ? 3 : shaping ? 2 : color ? 1 : 0;
  const titles = vi
    ? ['Chọn màu bột', 'Nhào bột', 'Vuốt hình cá', 'Đội nón cho cá', 'Quà hội làng']
    : ['Choose a dough colour', 'Knead the dough', 'Shape the carp', 'Add a conical hat', 'A gift from the fair'];
  const dna = { ...base, lang, p1: color ?? 'rice' as const, p2: color ?? 'rice' as const,
    mix: shaping ? 100 : mix, accId: hat ? 'nonla' as const : 'none' as const };

  function trackContact(event: React.PointerEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (!el.dataset.pressed || event.pointerType !== 'mouse') return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--contact-x', (event.clientX - rect.left) + 'px');
    el.style.setProperty('--contact-y', (event.clientY - rect.top) + 'px');
  }

  function choose(id: PigmentId) {
    if (id === color) return;
    setColor(id);
    setReset(n => n + 1);
    setMix(0);
    playGameSfx('sfx-clay-pop', .4);
  }

  function stroke(accuracy: number) {
    const result = recordSculptStroke(sculpt, accuracy);
    setMissed(!result.stepJustCompleted);
    if (!result.stepJustCompleted) return;
    setSculpt(result.next);
    playGameSfx(result.finishedNow ? 'sfx-sculpt-pop' : 'sfx-clay-pop', .42);
  }

  function undoStroke() {
    const start = createSculptChallenge('carp');
    setSculpt(sculpt.completed ? recordSculptStroke(start, sculpt.accuracies[0]).next : start);
    setMissed(false);
    playGameSfx('sfx-bamboo-tap', .3);
  }

  function save() {
    const dataUrl = capture.current?.();
    if (!dataUrl) return setSaveState('error');
    const createdAt = Date.now();
    const { persisted } = saveStudioKeepsakeWithStatus({
      id: String(createdAt), baseId: 'carp', dataUrl, createdAt,
      snapshot: { v: 1, dna, studioBaseId: 'carp', studioAccId: 'nonla', partColors: {},
        glaze: true, light: 'golden', activeFinish: null },
    });
    setSaveState(persisted ? 'saved' : 'error');
    if (persisted) playGameSfx('sfx-bamboo-tap', .32);
  }

  return (
    <section className="stitch-bench carp-demo" data-step={step}>
      <header>
        <button className="stitch-back" onClick={onBack} aria-label={fair ? (vi ? 'Về đầu lượt' : 'Back to start') : vi ? 'Về làng' : 'Back to village'}><ArrowLeft /></button>
        <h1 aria-live="polite">{fair === 'join' ? titles[step] : vi ? 'Cá chép' : 'The carp'}</h1>
        <StudioAudioToggle lang={lang} />
        {fair === 'stage' && <ShowInvitation vi={vi}/>}
        {fair ? <button className="switch-fair-language" onClick={() => onLangChange(vi ? 'en' : 'vi')}
          aria-label={vi ? 'English' : 'Tiếng Việt'}>{vi ? 'EN' : 'VI'}</button>
          : <StudioLangToggle lang={lang} onChange={onLangChange} />}
      </header>
      {(renderer === 'unavailable' || renderer === 'context-lost') && (
        <div className="stitch-renderer-state" role="alert">
          {renderer === 'unavailable' ? copy.webglUnavailableBody : copy.webglLostBody}
          <button onClick={() => setRetry(n => n + 1)}>{copy.webglRetry}</button>
        </div>
      )}
      <div className="stitch-workspace">
        <div className="stitch-tray"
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
          <GameBenchCanvas sounds={sounds} normalizedFolds manualOnly require3D phase={phase}
            dyeReady={!!color} dna={dna} studioBaseId="carp" studioAccId={dna.accId}
            lang={lang} timeOfDay={hat ? 'golden' : 'morning'} glaze={hat} combActive={false}
            sculptChallenge={sculpt} onSculptStroke={stroke} celebrationTick={0}
            resetSimTick={reset} onMixChange={setMix} onAddGroove={noop}
            onRegisterSnapshot={fn => { capture.current = fn; }}
            rendererRetryTick={retry} onRendererStateChange={setRenderer} />
        </div>
        <fieldset className="stitch-tools" disabled={renderer !== 'active'}>
          <div aria-live="polite">
            <div className="carp-steps" aria-hidden="true">{titles.map((t,i) => <i key={t} data-lit={i <= step} />)}</div>
            {fair !== 'join' && <h2>{step + 1}/5 · {titles[step]}</h2>}
            {fair === 'stage' && <strong className="craft-term">{[
              'Bột gạo · Rice dough', 'Vê tròn · Roll', 'Miết · Smooth', 'Nón lá · Conical hat', 'Trao tặng · Give'
            ][step]}</strong>}
          </div>
          {phase === 'dye' && <>
            <p>{!color ? (vi ? 'Chạm vào một màu cho thân cá.' : 'Pick a colour for your carp.')
              : mix >= KNEAD_READY_THRESHOLD ? (vi ? 'Bột đã dẻo. Bắt đầu tạo hình nhé!' : 'The dough is ready to shape!')
              : (vi ? 'Rê tròn trên bột đến 80%.' : 'Roll in circles until you reach 80%.')}</p>
            <div className="carp-colors">
              {FOLK_PIGMENTS.filter(p => p.id !== 'rice').map(p =>
                <button key={p.id} aria-pressed={color === p.id} onClick={() => choose(p.id)}>
                  <i style={{ backgroundColor: p.hex }}>{color === p.id && <Check size={20} />}</i>
                  {vi ? p.shortVi : p.shortEn}
                </button>)}
            </div>
            {color && <div className="dough-recipe">
              <span>{vi ? 'Bột gạo' : 'Rice dough'} + {vi ? getPigmentMeta(color).sourceVi : getPigmentMeta(color).sourceEn}</span>
              <progress value={Math.min(mix, KNEAD_READY_THRESHOLD)} max={KNEAD_READY_THRESHOLD}
                aria-label={vi ? 'Độ dẻo' : 'Kneading progress'}/>
            </div>}
            {color && <button className="stitch-action" disabled={mix < KNEAD_READY_THRESHOLD}
              onClick={() => { setShaping(true); playGameSfx('sfx-bamboo-tap', .3); }}>
              {vi ? 'Tạo hình cá' : 'Shape the carp'}
            </button>}
          </>}
          {phase === 'sculpt' && <p role="status" data-missed={missed}>
            {missed && (vi ? 'Thử lại nhé. ' : 'Try again. ')}
            {vi
              ? (sculpt.stepIndex ? 'Vuốt từ đầu cá xuống lưng' : 'Kéo đuôi cá xuống dưới') + ', từ vòng tròn đến mũi tên. Thả tay khi thấy dấu tích xanh.'
              : (sculpt.stepIndex ? 'Shape the back' : 'Pull the tail down') + ' by dragging from the circle to the arrow. Release at the green check.'}
          </p>}
          {shaping && !hat && sculpt.stepIndex > 0 && <button className="carp-undo" onClick={undoStroke}>
            {vi ? 'Nặn lại nét vừa rồi' : 'Redo last stroke'}
          </button>}
          {step === 3 && <>
            <p>{vi ? 'Kéo để ngắm cá từ mọi phía. Chiếc nón lá nhỏ đang chờ bạn.' : 'Drag to turn your carp. A tiny palm-leaf hat awaits.'}</p>
            <button className="stitch-action" onClick={() => { setHat(true); playGameSfx('sfx-glaze', .5, 900); }}>
              {vi ? 'Gắn nón lá' : 'Attach the hat'}
            </button>
          </>}
          {!hat && <figure className="carp-study">
            <CarpModel/>
            <figcaption>{vi ? [
              'Chọn áo mới cho cá ngày hội.',
              'Vê tròn trong lòng bàn tay, cho bột đều màu.',
              sculpt.stepIndex ? 'Miết nhẹ cho lưng cá cong mềm.' : 'Kéo một ít bột làm đuôi cá.',
              '“Để cá khỏi nắng, bà ạ.”',
            ][step] : [
              'Choose a festival colour for your carp.',
              'Roll the dough until the colour is even.',
              sculpt.stepIndex ? 'Smooth the curve of the back.' : 'Pull a pinch of dough into a tail.',
              '“To keep the sun off, Grandma.”',
            ][step]}</figcaption>
          </figure>}
          {hat && <>
            {!fair && <blockquote>{vi
              ? 'Ở hội làng, bà vê một viên bột gạo, vuốt ra chiếc đuôi rồi đặt cá lên que tre. Cháu ngắt một nhúm bột, ép mỏng thành chiếc nón. “Để cá khỏi nắng, bà ạ.” Trên đường về, bóng hai bà cháu và chú cá nhỏ cùng bơi trên mặt đê.'
              : 'At the village fair, Grandma rolled a ball of rice dough, pinched out a tail and set the carp on a bamboo stick. I pressed a pinch of dough into a tiny hat. “To keep the sun off, Grandma.” On the way home, our two shadows and a little fish swam along the riverbank.'}</blockquote>}
            {fair !== 'join' && <p>{vi ? 'Kéo để xoay cá trước khi lưu.' : 'Drag to turn your carp before saving.'}</p>}
            <CarpGift vi={vi} capture={() => capture.current?.() ?? null} />
            {saveState === 'saved' ? <button className="stitch-action" onClick={onBack}>
              {fair ? (vi ? 'Đã lưu · Nặn lượt mới' : 'Saved · Start again')
                : (vi ? 'Đã lưu trên máy · Về làng' : 'Saved on this device · Back to village')}
            </button> : <button className="stitch-action" onClick={save}><Camera size={18} />
              {vi ? 'Lưu vào bộ sưu tập' : 'Save to collection'}</button>}
            {saveState === 'error' && <p role="alert">{vi ? 'Chưa lưu được. Kiểm tra bộ nhớ trình duyệt rồi thử lại.' : 'Unable to save. Check browser storage and try again.'}</p>}
          </>}
        </fieldset>
      </div>
    </section>
  );
}
