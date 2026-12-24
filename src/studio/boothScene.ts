import { counters } from './boothTravel';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type Finish = 'brass' | 'lacquer' | 'glaze' | 'dough' | 'paper' | 'ink' | 'emissive';

// One orthographic camera. The accessible controls also define the layout of the props.
export function createCounter(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  // Bake a lightweight studio room PMREM so brass fittings, lacquer wood, and glazed props catch crisp highlights.
  let envTarget: T.WebGLRenderTarget | null = null;
  try {
    const pmrem = new T.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmrem.dispose();
  } catch {
    envTarget = null;
  }
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 5000);
  camera.position.z = 2000;
  // 3-point sunlit studio lighting tuned for rich separation against the dark warm lacquer backdrop.
  const SUN_BASE = 2.35;
  const EDGE_BASE = 1.65;
  const sun = new T.DirectionalLight(0xffdfb0, SUN_BASE);
  sun.position.set(-4.5, 7.5, 6);
  const fill = new T.DirectionalLight(0xaec8f2, 0.62);
  fill.position.set(5.5, 2.5, 4.5);
  const edge = new T.DirectionalLight(0xffb347, EDGE_BASE);
  edge.position.set(3.8, 4.2, -5.2);
  scene.add(new T.HemisphereLight(0xdce8ff, 0x5c3018, 0.52), sun, fill, edge);

  const gold = 0xf5b942, red = 0xb9311c, teal = 0x0e6b6b, wood = 0x7a2e14;
  const paper = 0xffdf9c, ink = 0x34130d, jade = 0x3ea66b;
  const paints = new Map<string, T.MeshStandardMaterial>();
  function defaultFinish(c: number): Finish {
    if (c === gold) return 'brass';
    if (c === wood) return 'lacquer';
    if (c === paper || c === 0xffefbd) return 'paper';
    if (c === ink) return 'ink';
    return 'glaze';
  }
  function makeMaterial(c: number, finish: Finish): T.MeshStandardMaterial {
    switch (finish) {
      case 'brass':
        return new T.MeshStandardMaterial({ color: c, metalness: 0.72, roughness: 0.28, envMapIntensity: 1.4 });
      case 'lacquer':
        return new T.MeshPhysicalMaterial({ color: c, metalness: 0.08, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.28, envMapIntensity: 0.92 });
      case 'glaze':
        return new T.MeshPhysicalMaterial({ color: c, metalness: 0.06, roughness: 0.3, clearcoat: 0.48, clearcoatRoughness: 0.22, envMapIntensity: 1.08 });
      case 'dough':
        return new T.MeshPhysicalMaterial({
          color: c,
          metalness: 0.0,
          roughness: 0.62,
          sheen: 0.38,
          sheenRoughness: 0.56,
          sheenColor: new T.Color(0xfff1d6),
          envMapIntensity: 0.52,
        });
      case 'paper':
        return new T.MeshStandardMaterial({ color: c, metalness: 0.0, roughness: 0.82, envMapIntensity: 0.32 });
      case 'ink':
        return new T.MeshStandardMaterial({ color: c, metalness: 0.12, roughness: 0.46, envMapIntensity: 0.65 });
      case 'emissive':
        return new T.MeshStandardMaterial({ color: c, metalness: 0.1, roughness: 0.24, envMapIntensity: 0.85 });
    }
  }
  const ball = new T.SphereGeometry(1, 24, 16);
  const cube = new RoundedBoxGeometry(1, 1, 1, 2, .09);
  const groups = new Map<string,T.Group>();
  function prop(id: string) {
    const g = new T.Group();
    groups.set(id, g);
    scene.add(g);
    return g;
  }
  function part(g: T.Group, c: number, x: number, y: number, z: number,
    w: number, h: number, d: number, geo: T.BufferGeometry = cube, finish: Finish = defaultFinish(c)) {
    const key = `${c}:${finish}`;
    if (!paints.has(key)) paints.set(key, makeMaterial(c, finish));
    const m = new T.Mesh(geo, paints.get(key)!);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  const tray = prop('tray');
  part(tray, wood, 0,-.23,0, .89,.11,.71,ball, 'lacquer');
  part(tray, gold, 0,-.18,0, .9,.09,.72,ball, 'brass');
  part(tray, 0xc97c2b, 0,-.12,0, .83,.065,.65,ball, 'lacquer');
  [red,gold,teal,paper,0x92204a,0x71b343,0xff681b].forEach((c,i)=>{
    const a=i*Math.PI/3;
    part(tray,c,i ? Math.cos(a)*.51 : 0,.035,i ? Math.sin(a)*.405 : 0,.226,.209,.208,ball, 'dough');
  });
  const orders = prop('orders');
  part(orders,red,0,0,0,1.18,.15,1.34, cube, 'lacquer');
  part(orders,paper,0,.11,0,1.08,.13,1.26);
  for(let i=0;i<4;i++)part(orders,ink,-.11,.18,-.35+i*.19,.6,.016,.03);
  part(orders,red,.29,.186,.32,.26,.03,.23, cube, 'glaze');
  const pencil=part(orders,ink,.36,.219,-.19,.049,.056,1.26);
  pencil.rotation.y=.25;
  const book = prop('book');
  for(const s of [-1,1]){
    part(book,teal,.418*s,-.14,0,.89,.12,1.1, cube, 'glaze').rotation.z=s*.15;
    part(book,paper,.4*s,0,0,.803,.24,1.02).rotation.z=s*.15;
    for(let i=0;i<4;i++)part(book,ink,.41*s,.131,-.12+i*.145,.47,.015,.024).rotation.z=s*.15;
    part(book,red,.41*s,.131,-.33,.32,.02,.068, cube, 'glaze').rotation.z=s*.15;
  }
  part(book,red,.08,.11,.46,.085,.028,.57, cube, 'glaze');
  const leaf = new T.Group();
  book.add(leaf);
  leaf.position.y=.16;
  part(leaf,0xffefbd,.39,0,0,.78,.015,1);
  for(let i=0;i<4;i++)part(leaf,ink,.39,.012,-.26+i*.145,.49,.008,.021);
  part(leaf,red,.54,.014,.33,.16,.012,.16, cube, 'glaze');
  const chest = prop('chest');
  part(chest,red,0,-.14,0,1.41,.61,.85, cube, 'lacquer');
  const lid = new T.Group();
  chest.add(lid);
  lid.position.set(0,.14,-.44);
  part(lid,wood,0,.14,.44,1.44,.28,.88, cube, 'lacquer');
  for(const x of [-.55,.55]) {
    part(chest,gold,x,-.14,0,.088,.61,.91);
    part(lid,gold,x,.14,.44,.088,.31,.91);
  }
  part(chest,ink,0,.169,0,1.24,.023,.71);
  for(let i=-2;i<=2;i++)part(chest,gold,i*.22,.186,.1,.126,.04,.126,ball);
  part(lid,gold,0,.13,.895,.28,.16,.02);
  part(chest,gold,0,.072,0,1.47,.045,.92);
  part(chest,gold,0,-.036,.479,.27,.31,.047);
  part(chest,ink,0,-.036,.509,.045,.113,.023);
  const radio = prop('radio');
  part(radio,wood,0,-.08,0,1.46,.87,.53, cube, 'lacquer');
  part(radio,paper,0,-.08,.255,1.33,.74,.07);
  for(let i=0;i<7;i++)part(radio,ink,-.54+i*.098,-.085,.3,.047,.5,.035);
  part(radio,ink,.351,.099,.3,.46,.155,.033);
  const led=part(radio,0xffac38,.35,.099,.33,.31,.048,.033, cube, 'emissive');
  for(const x of [.23,.47])part(radio,red,x,-.213,.336,.095,.095,.066,ball, 'glaze');
  part(radio,ink,-.29,.539,0,.027,.56,.03).rotation.z=.68;
  const globe=prop('globe');
  part(globe,wood,0,-.56,0,.405,.075,.28,ball, 'lacquer');
  part(globe,gold,0,-.39,0,.085,.37,.087);
  const earth = new T.Group();
  globe.add(earth);
  part(earth,teal,0,.12,0,.504,.504,.504,ball, 'glaze');
  part(earth,jade,-.17,.27,.401,.225,.131,.088,ball, 'glaze');
  part(earth,jade,-.13,.064,.457,.119,.18,.065,ball, 'glaze').rotation.z=.32;
  part(earth,jade,.25,.25,.38,.171,.19,.091,ball, 'glaze');
  part(globe,gold,0,.12,0,1,1,1,new T.TorusGeometry(.58,.025,8,48)).rotation.y=.45;
  const shelf=prop('shelf');
  part(shelf,wood,0,-.45,0,1.55,.175,.46, cube, 'lacquer');
  part(shelf,gold,0,-.44,.235,1.48,.04,.021);
  // Three different pieces on bamboo skewers, with the same carp as the invitation.
  for (const x of [-.54, 0, .54]) {
    part(shelf,paper,x,-.12,0,.035,.6,.035);
    part(shelf,gold,x,-.35,0,.08,.035,.08,ball);
  }
  for (let i=-2;i<=2;i++) {
    part(shelf,i%2 ? 0xf48483 : 0xffc6a1,-.54+i*.085,.15,0,.083,.22,.1,ball, 'glaze').rotation.z=-i*.53;
  }
  part(shelf,jade,-.54,-.015,0,.24,.055,.14,ball, 'glaze');
  part(shelf,red,0,.27,0,.245,.265,.22,ball, 'glaze');
  const hat = new T.ConeGeometry(.31,.2,24);
  part(shelf,paper,0,.59,0,1,1,1,hat);
  part(shelf,gold,0,.49,0,.315,.025,.315,ball);
  for (const side of [-1,1]) {
    part(shelf,ink,side*.1,.33,.196,.035,.043,.035,ball);
    part(shelf,0xff9b22,side*.21,.18,.07,.084,.13,.069,ball, 'glaze').rotation.z=-side*.62;
    part(shelf,teal,.54+.11*side,.33,0,.071,.164,.071,ball, 'glaze').rotation.z=-side*.26;
    part(shelf,ink,.54+.07*side,.145,.16,.024,.031,.022,ball);
  }
  part(shelf,gold,0,.23,.222,.067,.041,.029,ball);
  part(shelf,teal,.54,.12,0,.197,.204,.17,ball, 'glaze');
  part(shelf,paper,.54,.068,.16,.063,.045,.021,ball);

  // Split bamboo binding, a pair of modelling tools and brass fittings.
  const rim = new T.TorusGeometry(.86,.028,6,48);
  for (const y of [-.16,-.1]) {
    part(tray,paper,0,y,0,1,.8,1,rim).rotation.x=Math.PI/2;
  }
  for (const x of [-.12,.12]) {
    part(tray,paper,x,-.045,.63,1.18,.045,.044).rotation.z=x*.75;
    part(tray,wood,x+.43,-.045+.32*x,.63,.27,.07,.07, cube, 'lacquer').rotation.z=x*.75;
  }
  for (const x of [-.62,.62]) {
    part(chest,gold,x,-.33,.46,.037,.037,.025,ball, 'brass');
    part(lid,gold,x,.17,.90,.037,.037,.025,ball, 'brass');
  }
  for (const z of [-.48,-.16,.16,.48]) part(orders,gold,-.53,.12,z,.21,.22,.046);
  // Each row is a continuous wooden ledge behind the interactive objects.
  const rails = Array.from({length:3}, () => {
    const rail = new T.Group();
    scene.add(rail);
    part(rail,wood,0,0,0,1,1,1);
    part(rail,gold,0,.32,.5,1,.08,.02);
    part(rail,ink,0,-.42,.5,1,.12,.02);
    return rail;
  });
  const homes = new Map<string,number>();
  const controls = canvas.parentElement!.querySelectorAll<HTMLButtonElement>('[data-prop]');
  const trayBalls = tray.children.filter((child): child is T.Mesh => child instanceof T.Mesh && child.geometry === ball).slice(3);
  const trayBallHomes = trayBalls.map((m) => m.scale.clone());
  let maxDpr = typeof window !== 'undefined' && window.innerWidth <= 480 ? 1.25 : 2;
  let active: string | null = null;
  let frame=0;
  const INTRO_DURATION = 5.5;
  let introActive = false;
  let introStart = 0;
  let introLastBeat = -1;
  let introOnBeat: ((beat: number) => void) | undefined;
  let introOnComplete: (() => void) | undefined;
  let introCompleted = false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(){
    renderer.render(scene,camera);
  }
  function applyDpr() {
    const lowGfx = document.documentElement.getAttribute('data-graphics') === 'low';
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    renderer.setPixelRatio(lowGfx ? 1 : Math.min(maxDpr, Math.max(1, dpr)));
  }
  function layout(){
    const bounds=canvas.getBoundingClientRect();
    const {width:w,height:h}=bounds;
    if(!w || !h) return;
    applyDpr();
    renderer.setSize(w,h,false);
    Object.assign(camera,{left:0,right:w,top:h,bottom:0});
    camera.updateProjectionMatrix();
    const rows = new Set<number>();
    controls.forEach(button=>{
      const id=button.dataset.prop!;
      const g=groups.get(id)!;
      const rect=button.getBoundingClientRect();
      const scale=Math.max(0.01, Math.min(rect.width*.47,(rect.height-32)*.59));
      g.position.set(rect.x-bounds.x+rect.width/2,h-(rect.y-bounds.y)-(rect.height-30)*.52,0);
      rows.add(Math.round((rect.bottom-bounds.y)/8)*8);
      homes.set(id,g.position.y);
      g.scale.setScalar(scale);
      g.rotation.x=['orders', 'book'].includes(id) ? .95 : id === 'tray' ? .68 : .2;
      g.rotation.y=id==='orders'?-.29:.14;
    });
    const bottoms = [...rows];
    rails.forEach((rail,i) => {
      rail.visible = i < bottoms.length;
      rail.scale.set(w, Math.max(10,h/bottoms.length*.095), 10);
      rail.position.set(w/2,h-bottoms[i]+12,-900);
    });
    draw();
  }
  const observer=new ResizeObserver(layout);
  observer.observe(canvas);
  layout();
  // Stop the scene behind modal dialogs, during travel and while the tab is
  // hidden. Ease towards the actual frame time on both 60 and 120 Hz screens.
  let live=false, last=0, clock=0;
  const needle = part(radio,red,.35,.099,.355,.027,.12,.02);
  const notes = [0,1,2].map(i=>{
    const note = part(radio,gold,.2+i*.14,.5,0,.052,.042,.03,ball);
    note.visible=false;
    return note;
  });
  function isReducedMotion(): boolean {
    return motion.matches || document.documentElement.getAttribute('data-reduced-motion') === 'true';
  }
  function smooth(t: number): number {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  }
  function resetIntroPose() {
    camera.zoom = 1;
    camera.position.x = 0;
    camera.position.y = 0;
    camera.updateProjectionMatrix();
    sun.intensity = SUN_BASE;
    edge.intensity = EDGE_BASE;
    shelf.rotation.y = 0.14;
    shelf.rotation.z = 0;
    leaf.rotation.z = 0.15;
    trayBalls.forEach((m, i) => m.scale.copy(trayBallHomes[i]));
  }
  function finishIntro() {
    if (!introActive && introCompleted) return;
    introActive = false;
    resetIntroPose();
    if (!introCompleted) {
      introCompleted = true;
      const done = introOnComplete;
      introOnComplete = undefined;
      introOnBeat = undefined;
      done?.();
    }
    draw();
    schedule();
  }
  function stepIntro(now: number) {
    const t = Math.max(0, (now - introStart) / 1000);
    if (t >= INTRO_DURATION) {
      finishIntro();
      return;
    }
    const beat = t < 1.4 ? 0 : t < 3.2 ? 1 : t < 4.8 ? 2 : 3;
    if (beat !== introLastBeat) {
      introLastBeat = beat;
      introOnBeat?.(beat);
    }
    // 0.0–1.4s: Morning sunlight rises & camera gently settles from 0.86 → 1.0
    const sunRise = smooth(t / 1.4);
    sun.intensity = SUN_BASE * (0.48 + 0.52 * sunRise);
    // Camera pan toward tray (1.4–3.2s), shelf (3.2–4.8s), back to rest (4.8–5.5s)
    const trayRect = tray.position;
    const shelfRect = shelf.position;
    const w = Math.max(1, canvas.clientWidth || 1);
    const h = Math.max(1, canvas.clientHeight || 1);
    const cx = w / 2;
    const cy = h / 2;
    let zoom = 0.86 + 0.14 * sunRise;
    let panX = 0;
    let panY = 0;
    if (t >= 1.4 && t < 3.2) {
      const p = smooth((t - 1.4) / 0.9);
      const back = smooth((t - 2.6) / 0.6);
      const weight = p * (1 - back * 0.65);
      zoom = 1 + 0.08 * weight;
      panX = (trayRect.x - cx) * 0.14 * weight;
      panY = (trayRect.y - cy) * 0.14 * weight;
    } else if (t >= 3.2 && t < 4.8) {
      const p = smooth((t - 3.2) / 0.8);
      const back = smooth((t - 4.2) / 0.6);
      const weight = p * (1 - back * 0.55);
      zoom = 1 + 0.07 * weight;
      panX = (shelfRect.x - cx) * 0.14 * weight;
      panY = (shelfRect.y - cy) * 0.14 * weight;
    } else if (t >= 4.8) {
      const settle = 1 - smooth((t - 4.8) / 0.7);
      zoom = 1 + 0.03 * settle;
      panX = (shelfRect.x - cx) * 0.06 * settle;
      panY = (shelfRect.y - cy) * 0.06 * settle;
    }
    camera.zoom = zoom;
    camera.position.x = panX;
    camera.position.y = panY;
    camera.updateProjectionMatrix();
    // Staggered spring pop-in for the 7 rice-dough balls on the tray
    trayBalls.forEach((m, i) => {
      const start = 1.42 + i * 0.12;
      const u = (t - start) / 0.42;
      const pop = u <= 0 ? 0.65 : u >= 1 ? 1 : 1 + Math.sin(u * Math.PI) * 0.24 * (1 - u * 0.4);
      const base = trayBallHomes[i];
      m.scale.set(base.x * pop, base.y * pop, base.z * pop);
    });
    // Gentle showcase turn on the shelf & book page flip during beat 2
    if (t >= 3.2 && t < 4.8) {
      const u = smooth((t - 3.2) / 1.6);
      shelf.rotation.y = 0.14 + Math.sin(u * Math.PI) * 0.42;
      leaf.rotation.z = 0.15 + Math.sin(u * Math.PI) * 1.1;
    } else {
      shelf.rotation.y = 0.14;
      leaf.rotation.z = 0.15;
    }
    draw();
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame=0;
    last=0;
    if(introActive && !document.hidden && !isReducedMotion()) {
      frame=requestAnimationFrame(animate);
    } else if (introActive && isReducedMotion()) {
      finishIntro();
    } else if(live && !document.hidden && !isReducedMotion()) {
      frame=requestAnimationFrame(animate);
    } else if(isReducedMotion()) {
      lid.rotation.x=0;
      leaf.rotation.z=.15;
      earth.rotation.y=0;
      shelf.rotation.z=tray.rotation.z=0;
      pencil.position.x=.36;
      needle.position.x=.35;
      edge.intensity=EDGE_BASE;
      resetIntroPose();
      groups.forEach((g,id)=>{
        g.rotation.y=id==='orders'?-.29:.14;
        g.position.y=homes.get(id) ?? g.position.y;
      });
      notes.forEach(note=>{note.visible=false;});
      draw();
    }
  }
  function animate(now:number){
    if (introActive) {
      stepIntro(now);
      if (introActive) frame=requestAnimationFrame(animate);
      return;
    }
    frame=requestAnimationFrame(animate);
    if(last && now-last < (active ? 24 : 55))return;
    const dt=last ? Math.min(.1,(now-last)/1000) : .016;
    clock+=dt;
    last=now;
    const ease=1-Math.exp(-dt*10);
    groups.forEach((g,id)=>{
      const target=(id==='orders'?-.29:.14)+(active === id ? .34 : 0);
      g.rotation.y+=(target-g.rotation.y)*ease;
      const home=homes.get(id);
      if(home!==undefined)g.position.y+=(home+(active===id ? g.scale.x*.08 : 0)-g.position.y)*ease;
    });
    // Brief alternating previews let touch-only visitors discover the hinges.
    const peek = (offset:number) => active ? 0 : Math.max(0, Math.sin(clock*.76 + offset)) ** 12;
    lid.rotation.x+=((active==='chest' ? -.83 : -.53*peek(0))-lid.rotation.x)*ease;
    leaf.rotation.z+=((active==='book' ? 1.14 : .15+.82*peek(Math.PI))-leaf.rotation.z)*ease;
    earth.rotation.y+=dt*(active==='globe' ? 1.1 : .19);
    pencil.position.x=.36+(active==='orders' ? .14*Math.sin(clock*6) : 0);
    shelf.rotation.z=.035*Math.sin(clock*1.6);
    tray.rotation.z=.022*Math.sin(clock*1.3);
    needle.position.x=.35+(led.visible ? .1*Math.sin(clock*4) : 0);
    notes.forEach((note,i)=>{
      const t=(clock*.81+i/3)%1;
      note.visible=led.visible;
      note.position.y=.43+.39*t;
      note.scale.setScalar(.054*Math.sin(t*Math.PI));
    });
    edge.intensity=EDGE_BASE+.18*Math.sin(clock*2.3);
    draw();
  }
  motion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
  counters.set(canvas, id => {
    cancelAnimationFrame(frame);
    frame = 0;
    const point = groups.get(id)!.position.clone().project(camera);
    const rect = canvas.getBoundingClientRect();
    return {
      x: rect.left + (point.x + 1) * rect.width / 2,
      y: rect.top + (1 - point.y) * rect.height / 2,
    };
  });
  return {draw,
    resize: layout,
    setMaxDpr(next: number) {
      maxDpr = Math.max(1, Math.min(2.5, next));
      applyDpr();
      draw();
    },
    playIntro(opts?: { onBeat?: (beat: number) => void; onComplete?: () => void }) {
      introOnBeat = opts?.onBeat;
      introOnComplete = opts?.onComplete;
      introCompleted = false;
      introLastBeat = -1;
      if (isReducedMotion()) {
        introActive = true;
        finishIntro();
        return;
      }
      introActive = true;
      introStart = performance.now();
      stepIntro(introStart);
      schedule();
    },
    skipIntro() {
      if (!introActive && introCompleted) return;
      introActive = true;
      finishIntro();
    },
    setLive(value:boolean){
      live=value;
      if(!value)active=null;
      schedule();
    },
    focus(id:string|null){
      active=id;
      if(!frame && live)schedule();
    },
    radio(on:boolean){led.material.emissive.setHex(on?0xff6600:0);led.visible=on;draw();},
    dispose(){
      cancelAnimationFrame(frame);
      motion.removeEventListener('change',schedule);
      document.removeEventListener('visibilitychange',schedule);
      counters.delete(canvas);
      observer.disconnect();
      const geometries=new Set<T.BufferGeometry>();
      scene.traverse(node=>{if(node instanceof T.Mesh)geometries.add(node.geometry);});
      geometries.forEach(g=>g.dispose());
      paints.forEach(m=>m.dispose());
      if (envTarget) {
        scene.environment = null;
        envTarget.dispose();
        envTarget = null;
      }
      renderer.dispose();
    },
  };
}
