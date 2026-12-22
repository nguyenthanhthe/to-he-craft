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
  const led=part(radio,gold,.35,.099,.33,.31,.048,.033);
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
  [red,teal,0xf47920].forEach((c,i)=>{
    const x=(i-1)*.486, y=i===1?.26:.12;
    part(shelf,paper,x,-.125,0,.032,.62,.032);
    part(shelf,c,x,y,0,.198,.231,.175,ball);
    for(const s of [-1,1]){
      part(shelf,c,x+s*.12,y+.19,0,.073,.11,.066,ball);
      part(shelf,ink,x+s*.07,y+.05,.161,.026,.034,.018,ball);
    }
    part(shelf,gold,x,y-.052,.166,.055,.043,.032,ball);
  });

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
    controls.forEach(button=>{
      const id=button.dataset.prop!;
      const g=groups.get(id)!;
      const rect=button.getBoundingClientRect();
      const scale=Math.min(rect.width*.47,(rect.height-32)*.59);
      g.position.set(rect.x-bounds.x+rect.width/2,h-(rect.y-bounds.y)-(rect.height-30)*.52,0);
      g.scale.setScalar(scale);
      g.rotation.x=['orders', 'book'].includes(id) ? .95 : id === 'tray' ? .68 : .2;
      g.rotation.y=id==='orders'?-.29:.14;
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
      if(Math.abs(delta)>.005)pending=true;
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
