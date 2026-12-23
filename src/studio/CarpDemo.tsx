'use client';

import { useCallback, useRef, useState } from 'react';
import { guidedTail, SCALE_LIMIT, type CarpForm, type CarpTool } from '@/atelier/engine/carpForm';
import { ArrowLeft, Camera, Check, MessageSquareHeart, ShieldCheck, Undo2, Rotate3D, Waves, MoveDiagonal2 } from 'lucide-react';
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
import { FeedbackModal } from './FeedbackModal';
import { StudioAudioToggle } from './StudioAudioToggle';
import { StudioLangToggle } from './StudioLangToggle';
import { saveStudioKeepsakeWithStatus } from './studioKeepsakes';
import { TransparencyModal } from './TransparencyModal';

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
  const [history, setHistory] = useState<CarpForm[]>([]);
  const [tool, setTool] = useState<CarpTool>('tail');
  const [hint, setHint] = useState(false);
  const [squash, setSquash] = useState(0);
  const form = history.at(-1);
  const scales = form ? form.length-1 : 0;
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
  const phase = sculpt.completed ? 'style' : shaping ? 'sculpt' : 'dye';
  const step = hat ? 4 : sculpt.completed ? 3 : shaping ? 2 : color ? 1 : 0;
  const titles = vi
    ? ['Chọn màu bột', 'Nhào bột', 'Vuốt hình cá', 'Nặn nét riêng', 'Quà hội làng']
    : ['Choose a dough colour', 'Knead the dough', 'Shape the carp', 'Make it yours', 'A gift from the fair'];
  // Verified Phase 4.2 craft notes (L01–L05 from task/gemini/CULTURE.md).
  // Conical hat and awakening shadow remain game fiction, not stated as tradition.
  const craftNotes = vi
    ? [
        'Tò he làm từ bột gạo tẻ, gạo nếp nhào kỹ rồi luộc chín.',
        'Bốn màu gốc lấy từ gấc, hoa hòe, lá chàm, nhọ nồi rồi pha thêm.',
        'Nghệ nhân vê bột bằng tay trần, ấn miết và kẻ vân bằng lược nhỏ.',
        'Không dùng khuôn đúc, từng mảnh bột nhỏ được đắp trực tiếp lên que tre.',
        'Từ đồ cúng chia lộc xưa, tò he nay là món quà gửi niềm vui.',
      ]
    : [
        'Tò he, Vietnamese rice-dough figurines, begin with kneaded, boiled rice dough.',
        'Traditional colors come from gấc fruit, pagoda tree buds, indigo leaves, and false daisy leaves.',
        'Artisans roll dough by hand, pressing details and fine lines with a small comb.',
        'Without molds, tiny pieces of dough are shaped directly onto a thin bamboo stick.',
        'Once festival offerings shared with children, tò he are now handmade gifts of joy.',
      ];
  const dna = { ...base, lang, squash,
    ...(form ? {v: 2 as const, carpForm: form} : {}), p1: color ?? 'rice' as const, p2: color ?? 'rice' as const,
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

  function stroke(accuracy: number, dx: number, dy: number) {
    const result = recordSculptStroke(sculpt, accuracy);
    setMissed(!result.stepJustCompleted);
    if (!result.stepJustCompleted) return;
    if (!sculpt.stepIndex) setHistory([[guidedTail(dx,dy)]]);
    else setSquash(Math.round(Math.max(-16,Math.min(16,(.31-dy)*115))));
    setSculpt(result.next);
    playGameSfx(result.finishedNow ? 'sfx-sculpt-pop' : 'sfx-clay-pop', .42);
  }

  function editCarp(next: CarpForm | null) {
    setHint(!next);
    // Keep the guided baseline and the last 24 changes, one undo per release.
    if (next) setHistory(prev => [prev[0],...prev.slice(1).slice(-23),next]);
  }

  function undoStroke() {
    setHint(false);
    if (history.length > 1) {
      setHistory(prev => prev.slice(0,-1));
      playGameSfx('sfx-bamboo-tap', .3);
      return;
    }
    if (!sculpt.completed) setHistory([]);
    setSquash(0);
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
    <section className="stitch-bench carp-demo" data-step={step} data-tool={step === 3 ? tool : undefined}>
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
            carpTool={step === 3 ? tool : 'turn'} onCarpEdit={editCarp}
            sculptChallenge={sculpt} onSculptStroke={stroke} celebrationTick={0}
            resetSimTick={reset} onMixChange={setMix} onAddGroove={noop}
            onRegisterSnapshot={registerSnapshot}
            rendererRetryTick={retry} onRendererStateChange={setRenderer} />
        </div>
        <fieldset className="stitch-tools" disabled={renderer !== 'active' && !hat}>
          <div aria-live="polite">
            <div className="carp-steps" aria-hidden="true">{titles.map((t,i) => <i key={t} data-lit={i <= step} />)}</div>
            {fair !== 'join' && <h2>{step + 1}/5 · {titles[step]}</h2>}
            {fair === 'stage' && <strong className="craft-term">{[
              'Bột gạo · Rice dough', 'Vê tròn · Roll', 'Miết · Smooth', 'Khắc vảy · Carve scales', 'Trao tặng · Give'
            ][step]}</strong>}
            <p className="craft-note">{craftNotes[step]}</p>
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
          {step === 2 && sculpt.stepIndex > 0 && <button className="carp-undo" onClick={undoStroke}>
            {vi ? 'Nặn lại nét vừa rồi' : 'Redo last stroke'}
          </button>}
          {step === 3 && <>
            <div className="carp-toolbox" role="group" aria-label={vi ? 'Dụng cụ nặn' : 'Shaping tools'}>
              {(['tail','scale','turn'] as const).map(id => {
                const Icon = { tail: MoveDiagonal2, scale: Waves, turn: Rotate3D }[id];
                const label = vi ? {tail:'Kéo đuôi',scale:'Khắc vảy',turn:'Xoay'} : {tail:'Tail',scale:'Scales',turn:'Turn'};
                return <button key={id} data-carp-tool={id} aria-pressed={tool === id}
                  onClick={() => { setTool(id); setHint(false); }}><Icon size={20} aria-hidden/>{label[id]}</button>;
              })}
              <button className="carp-undo" onClick={undoStroke}>
                <Undo2 size={20} aria-hidden/>{vi ? 'Lùi nét' : 'Undo'}
              </button>
            </div>
            <p role="status" data-missed={hint}>
              {tool === 'tail' ? hint
                ? (vi ? 'Kéo từ chóp đuôi. Xoay cá về phía trước nếu cần.' : 'Drag a tail tip. Turn the carp to face you if needed.')
                : (vi ? 'Kéo riêng mỗi bên đuôi, rồi chọn Khắc vảy.' : 'Stretch either tail tip, then choose Scales.')
              : tool === 'scale' ? <>
                <b>{scales}/{SCALE_LIMIT} · </b>
                {scales === SCALE_LIMIT ? (vi ? 'Lùi một nét để khắc lại.' : 'Undo to replace a scale.')
                  : hint ? (vi ? 'Chọn chỗ trống trên bụng hoặc sườn cá.' : 'Choose a bare spot on the belly or flank.')
                  : (vi ? 'Chạm bụng cá hoặc miết ngang để khắc vảy rộng.' : 'Tap the belly or drag across it for a wider scale.')}
              </> : (vi ? 'Kéo để xem hai mặt. Chọn Khắc vảy để làm tiếp.' : 'Drag to inspect both sides. Select Scales to keep carving.')}
            </p>
            <button className="stitch-action" onClick={() => { setHat(true); playGameSfx('sfx-glaze', .5, 900); }}>
              {vi ? 'Gắn nón lá' : 'Attach the hat'}
            </button>
          </>}
          {step < 3 && <figure className="carp-study">
            <CarpModel/>
            <figcaption>{vi ? [
              'Chọn áo mới cho cá ngày hội.',
              'Vê tròn trong lòng bàn tay, cho bột đều màu.',
              sculpt.stepIndex ? 'Miết nhẹ cho lưng cá cong mềm.' : 'Kéo một ít bột làm đuôi cá.',
            ][step] : [
              'Choose a festival colour for your carp.',
              'Roll the dough until the colour is even.',
              sculpt.stepIndex ? 'Smooth the curve of the back.' : 'Pull a pinch of dough into a tail.',
            ][step]}</figcaption>
          </figure>}
          {hat && <>
            {!fair && <blockquote>{vi
              ? 'Ở hội làng, bà vê một viên bột gạo, vuốt ra chiếc đuôi rồi đặt cá lên que tre. Cháu ngắt một nhúm bột, ép mỏng thành chiếc nón. “Để cá khỏi nắng, bà ạ.” Trên đường về, bóng hai bà cháu và chú cá nhỏ cùng bơi trên mặt đê.'
              : 'At the village fair, Grandma rolled a ball of rice dough, pinched out a tail and set the carp on a bamboo stick. I pressed a pinch of dough into a tiny hat. “To keep the sun off, Grandma.” On the way home, our two shadows and a little fish swam along the riverbank.'}</blockquote>}
            <p className="carp-fiction-cue">{vi
              ? 'Chi tiết cá đội nón và bóng thức tỉnh là sáng tác riêng của trò chơi.'
              : 'The conical hat and awakening shadow are playful game fiction, not traditional lore.'}</p>
            {fair !== 'join' && <p>{vi ? 'Kéo để xoay cá trước khi lưu.' : 'Drag to turn your carp before saving.'}</p>}
            <CarpGift vi={vi} capture={() => capture.current?.() ?? null} />
            {saveState === 'saved' ? <button className="stitch-action" onClick={onBack}>
              {fair ? (vi ? 'Đã lưu · Nặn lượt mới' : 'Saved · Start again')
                : (vi ? 'Đã lưu trên máy · Về làng' : 'Saved on this device · Back to village')}
            </button> : <button className="stitch-action" disabled={renderer !== 'active'} onClick={save}><Camera size={18} />
              {vi ? 'Lưu vào bộ sưu tập' : 'Save to collection'}</button>}
            {saveState === 'error' && <p role="alert">{vi ? 'Chưa lưu được. Kiểm tra bộ nhớ trình duyệt rồi thử lại.' : 'Unable to save. Check browser storage and try again.'}</p>}
            <div className="carp-trust-links">
              <button type="button" onClick={() => setFeedbackOpen(true)}>
                <MessageSquareHeart size={16} aria-hidden="true" />
                {vi ? 'Gửi cảm nhận (2 câu hỏi)' : 'Share feedback (2 questions)'}
              </button>
              <button type="button" onClick={() => setTransparencyOpen(true)}>
                <ShieldCheck size={16} aria-hidden="true" />
                {vi ? 'Nguồn & Minh bạch' : 'Sources & Credits'}
              </button>
            </div>
          </>}
        </fieldset>
      </div>
      <TransparencyModal open={transparencyOpen} vi={vi} onClose={() => setTransparencyOpen(false)} />
      <FeedbackModal open={feedbackOpen} vi={vi} onClose={() => setFeedbackOpen(false)} />
    </section>
  );
}
