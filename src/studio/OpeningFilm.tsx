'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { playGameSfx, unlockAndStartBgm } from '@/game/audio/soundEngine';
import { CraftFilm } from './CraftFilm';

export function OpeningFilm(props: ComponentProps<typeof CraftFilm>) {
  const {onFinish, skipLabel, lang} = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback,setFallback] = useState(false);
  const [ending,setEnding] = useState(false);
  const finished = useRef(false);

  useEffect(()=>{
    const surface=canvas.current;
    if(!surface || fallback) return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches || new URLSearchParams(location.search).get('intro')==='stitch'){
      queueMicrotask(()=>setFallback(true));
      return;
    }
    let alive=true;
    let frame=0;
    let close: (()=>void) | undefined;
    function fail(){
      if(alive && !finished.current)setFallback(true);
    }
    const timeout=window.setTimeout(fail,5500);
    function skip(e:KeyboardEvent){
      if(e.repeat || e.altKey || e.ctrlKey || e.metaKey)return;
      if(e.key!=='Escape' && (e.target as Element)?.closest?.('[data-audio-toggle]'))return;
      if(['Escape','Enter',' '].includes(e.key)){
        e.preventDefault();
        surface?.parentElement?.click();
      }
    }
    window.addEventListener('keydown',skip);
    surface.addEventListener('webglcontextlost',fail);
    motion.addEventListener('change',fail);
    import('./villageFilm').then(({villageFilm})=>{
      if(!alive || finished.current)return;
      const scene=villageFilm(surface);
      close=scene.close;
      scene.render(0);
      clearTimeout(timeout);
      const screen=surface;
      let elapsed=0,previous=performance.now(),cue=0;
      const cues=[
        [3.65,'sfx-bamboo-tap',.22],[5.2,'sfx-clay-squish',.24],
        [7.2,'sfx-clay-pop',.26],[9,'sfx-glaze',.42],[11.48,'sfx-coin-chime',.24],
      ] as const;
      function tick(now:number){
        if(!alive || finished.current)return;
        if(!document.hidden)elapsed+=Math.max(0,now-previous)/1000;
        previous=now;
        if(elapsed>=17){
          finished.current=true;
          onFinish();
          return;
        }
        try{scene.render(elapsed);}catch{fail();return;}
        screen.dataset.time=elapsed.toFixed(2);
        if(elapsed>=14)setEnding(true);
        while(cue<cues.length && elapsed>=cues[cue][0]){
          const [at,id,gain]=cues[cue++];
          if(navigator.userActivation?.hasBeenActive && elapsed-at<.65)playGameSfx(id,gain);
        }
        frame=requestAnimationFrame(tick);
      }
      const resetClock=()=>{previous=performance.now();};
      document.addEventListener('visibilitychange',resetClock);
      close=()=>{document.removeEventListener('visibilitychange',resetClock);scene.close();};
      frame=requestAnimationFrame(tick);
    }).catch(fail);
    return ()=>{
      alive=false;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown',skip);
      surface.removeEventListener('webglcontextlost',fail);
      motion.removeEventListener('change',fail);
      close?.();
    };
  },[fallback,onFinish]);

  if(fallback)return <CraftFilm {...props}/>;
  return <button className="stitch-film" aria-label={skipLabel} aria-keyshortcuts="Escape Enter Space"
    onClick={()=>{
      if(finished.current)return;
      finished.current=true;
      unlockAndStartBgm();
      onFinish();
    }}>
    <canvas ref={canvas} className="village-cinema" aria-hidden="true" />
    {ending && <span className="film-invitation" aria-hidden="true">
      <strong>Tò He Craft</strong>
      {lang==='vi'?'Bạn sẽ nặn tò he tặng ai?':lang==='en'?'Who will you make a tò he for?':''}
    </span>}
    <span className="stitch-film-hud"><span className="stitch-film-skip-pill">{skipLabel}</span></span>
  </button>;
}
