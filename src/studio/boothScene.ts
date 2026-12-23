import { counters } from './boothTravel';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// One orthographic camera. The accessible controls also define the layout of the props.
export function createCounter(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 5000);
  camera.position.z = 2000;
  const sun = new T.DirectionalLight(0xffedcd, 2.25);
  sun.position.set(-4, 7, 5);
  const edge = new T.DirectionalLight(0xffc064, 1.7);
  edge.position.set(4, 3, -4);
  scene.add(new T.HemisphereLight(0xfff6ec, 0xe0a477, 1.65), sun, edge);

  const gold = 0xf9b63a, red = 0xb9311c, teal = 0x107272, wood = 0x833719;
  const paper = 0xffdf9c, ink = 0x3c1710, jade = 0x56ad6c;
  const paints = new Map<number,T.MeshStandardMaterial>();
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
    w: number, h: number, d: number, geo: T.BufferGeometry = cube) {
    if (!paints.has(c)) paints.set(c, new T.MeshStandardMaterial({ color: c, roughness: .68 }));
    const m = new T.Mesh(geo, paints.get(c)!);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  const tray = prop('tray');
  part(tray, wood, 0,-.23,0, .89,.11,.71,ball);
  part(tray, gold, 0,-.18,0, .9,.09,.72,ball);
  part(tray, 0xc97c2b, 0,-.12,0, .83,.065,.65,ball);
  [red,gold,teal,paper,0x92204a,0x71b343,0xff681b].forEach((c,i)=>{
    const a=i*Math.PI/3;
    part(tray,c,i ? Math.cos(a)*.51 : 0,.035,i ? Math.sin(a)*.405 : 0,.226,.209,.208,ball);
  });
  const orders = prop('orders');
  part(orders,red,0,0,0,1.18,.15,1.34);
  part(orders,paper,0,.11,0,1.08,.13,1.26);
  for(let i=0;i<4;i++)part(orders,wood,-.11,.18,-.35+i*.19,.6,.016,.03);
  part(orders,red,.29,.186,.32,.26,.03,.23);
  part(orders,ink,.36,.219,-.19,.049,.056,1.26).rotation.y=.25;
  const book = prop('book');
  for(const s of [-1,1]){
    part(book,teal,.418*s,-.14,0,.89,.12,1.1).rotation.z=s*.15;
    part(book,paper,.4*s,0,0,.803,.24,1.02).rotation.z=s*.15;
    for(let i=0;i<4;i++)part(book,wood,.41*s,.131,-.12+i*.145,.47,.015,.024).rotation.z=s*.15;
    part(book,red,.41*s,.131,-.33,.32,.02,.068).rotation.z=s*.15;
  }
  part(book,red,.08,.11,.46,.085,.028,.57);
  const chest = prop('chest');
  part(chest,red,0,-.14,0,1.41,.61,.85);
  part(chest,wood,0,.22,0,1.44,.3,.88);
  for(const x of [-.55,.55])part(chest,gold,x,-.025,0,.088,.84,.91);
  part(chest,gold,0,.072,0,1.47,.045,.92);
  part(chest,gold,0,-.036,.479,.27,.31,.047);
  part(chest,ink,0,-.036,.509,.045,.113,.023);
  const radio = prop('radio');
  part(radio,wood,0,-.08,0,1.46,.87,.53);
  part(radio,paper,0,-.08,.255,1.33,.74,.07);
  for(let i=0;i<7;i++)part(radio,ink,-.54+i*.098,-.085,.3,.047,.5,.035);
  part(radio,ink,.351,.099,.3,.46,.155,.033);
  const led=part(radio,0xffac38,.35,.099,.33,.31,.048,.033);
  for(const x of [.23,.47])part(radio,red,x,-.213,.336,.095,.095,.066,ball);
  part(radio,ink,-.29,.539,0,.027,.56,.03).rotation.z=.68;
  const globe=prop('globe');
  part(globe,wood,0,-.56,0,.405,.075,.28,ball);
  part(globe,gold,0,-.39,0,.085,.37,.087);
  part(globe,teal,0,.12,0,.504,.504,.504,ball);
  part(globe,jade,-.17,.27,.401,.225,.131,.088,ball);
  part(globe,jade,-.13,.064,.457,.119,.18,.065,ball).rotation.z=.32;
  part(globe,jade,.25,.25,.38,.171,.19,.091,ball);
  part(globe,gold,0,.12,0,1,1,1,new T.TorusGeometry(.58,.025,8,48)).rotation.y=.45;
  const shelf=prop('shelf');
  part(shelf,wood,0,-.45,0,1.55,.175,.46);
  part(shelf,gold,0,-.44,.235,1.48,.04,.021);
  // Three different pieces on bamboo skewers, with the same carp as the invitation.
  for (const x of [-.54, 0, .54]) {
    part(shelf,paper,x,-.12,0,.035,.6,.035);
    part(shelf,gold,x,-.35,0,.08,.035,.08,ball);
  }
  for (let i=-2;i<=2;i++) {
    part(shelf,i%2 ? 0xf48483 : 0xffc6a1,-.54+i*.085,.15,0,.083,.22,.1,ball).rotation.z=-i*.53;
  }
  part(shelf,jade,-.54,-.015,0,.24,.055,.14,ball);
  part(shelf,red,0,.27,0,.245,.265,.22,ball);
  const hat = new T.ConeGeometry(.31,.2,24);
  part(shelf,paper,0,.59,0,1,1,1,hat);
  part(shelf,gold,0,.49,0,.315,.025,.315,ball);
  for (const side of [-1,1]) {
    part(shelf,ink,side*.1,.33,.196,.035,.043,.035,ball);
    part(shelf,0xff9b22,side*.21,.18,.07,.084,.13,.069,ball).rotation.z=-side*.62;
    part(shelf,teal,.54+.11*side,.33,0,.071,.164,.071,ball).rotation.z=-side*.26;
    part(shelf,ink,.54+.07*side,.145,.16,.024,.031,.022,ball);
  }
  part(shelf,gold,0,.23,.222,.067,.041,.029,ball);
  part(shelf,teal,.54,.12,0,.197,.204,.17,ball);
  part(shelf,paper,.54,.068,.16,.063,.045,.021,ball);

  // Split bamboo binding, a pair of modelling tools and brass fittings.
  const rim = new T.TorusGeometry(.86,.028,6,48);
  for (const y of [-.16,-.1]) {
    part(tray,paper,0,y,0,1,.8,1,rim).rotation.x=Math.PI/2;
  }
  for (const x of [-.12,.12]) {
    part(tray,paper,x,-.045,.63,1.18,.045,.044).rotation.z=x*.75;
    part(tray,wood,x+.43,-.045+.32*x,.63,.27,.07,.07).rotation.z=x*.75;
  }
  for (const x of [-.62,.62]) {
    for (const y of [-.33,.32]) part(chest,paper,x,y,.46,.037,.037,.025,ball);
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
  let active: string | null = null;
  let frame=0;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(){
    renderer.render(scene,camera);
  }
  function layout(){
    const bounds=canvas.getBoundingClientRect();
    const {width:w,height:h}=bounds;
    if(!w || !h) return;
    renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
    renderer.setSize(w,h,false);
    Object.assign(camera,{left:0,right:w,top:h,bottom:0});
    camera.updateProjectionMatrix();
    const rows = new Set<number>();
    controls.forEach(button=>{
      const id=button.dataset.prop!;
      const g=groups.get(id)!;
      const rect=button.getBoundingClientRect();
      const scale=Math.min(rect.width*.47,(rect.height-32)*.59);
      g.position.set(rect.x-bounds.x+rect.width/2,h-(rect.y-bounds.y)-(rect.height-30)*.52,0);
      rows.add(rect.bottom-bounds.y);
      homes.set(id,g.position.y);
      g.scale.setScalar(scale);
      g.rotation.x=['orders', 'book'].includes(id) ? .95 : id === 'tray' ? .68 : .2;
      g.rotation.y=id==='orders'?-.29:.14;
    });
    const bottoms = [...rows];
    rails.forEach((rail,i) => {
      rail.visible = i < bottoms.length;
      rail.scale.set(w, Math.max(10,h/bottoms.length*.095), 10);
      rail.position.set(w/2,h-bottoms[i]+12,-w);
    });
    draw();
  }
  const observer=new ResizeObserver(layout);
  observer.observe(canvas);
  layout();
  function animate(){
    let pending=false;
    groups.forEach((g,id)=>{
      const target=(id==='orders'?-.29:.14)+(active === id ? .34 : 0);
      const delta=target-g.rotation.y;
      g.rotation.y+=delta*.21;
      const dy = homes.get(id)! + (active === id ? g.scale.x*.1 : 0) - g.position.y;
      g.position.y += dy*.21;
      if(Math.abs(delta)>.005 || Math.abs(dy)>.1)pending=true;
    });
    draw();
    frame=pending?requestAnimationFrame(animate):0;
  }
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
    focus(id:string|null){
      active=id;
      if(!motion.matches && !frame)frame=requestAnimationFrame(animate);
    },
    radio(on:boolean){led.material.emissive.setHex(on?0xff6600:0);led.visible=on;draw();},
    dispose(){
      cancelAnimationFrame(frame);
      counters.delete(canvas);
      observer.disconnect();
      const geometries=new Set<T.BufferGeometry>();
      scene.traverse(node=>{if(node instanceof T.Mesh)geometries.add(node.geometry);});
      geometries.forEach(g=>g.dispose());
      paints.forEach(m=>m.dispose());
      renderer.dispose();
    },
  };
}
