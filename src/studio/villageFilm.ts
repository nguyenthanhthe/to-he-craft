import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ease, modelKit, soulShot } from './soulShot';

function dispose(root:T.Object3D) {
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse(node => {
    if(node instanceof T.Mesh || node instanceof T.Sprite) {
      geometries.add(node.geometry);
      for(const m of [node.material].flat()) materials.add(m);
    }
  });
  geometries.forEach(g=>g.dispose());
  materials.forEach(m=>{ if ('map' in m && m.map instanceof T.Texture) m.map.dispose(); m.dispose(); });
}

export function villageFilm(canvas:HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true, powerPreference:'low-power'});
  const scene = new T.Scene();
  scene.background = new T.Color(0xffd197);
  scene.fog = new T.FogExp2(0xffc484,.037);
  const camera = new T.PerspectiveCamera(36,1,.05,60);
  const kit = modelKit();
  const {oval,mesh,cord} = kit;
  const pose = soulShot(scene,kit);
  const wood=0x74331c, clay=0xb54220, dark=0x3a1a1a, straw=0xd28b3e;
  const block = (color:number,x:number,y:number,z:number,w:number,h:number,d:number) =>
    oval(scene,color,[x,y,z],[w,h,d],0,true);
  scene.add(new T.HemisphereLight(0xfff3df,0xd98160,1.62));
  const key = new T.DirectionalLight(0xffecd4,2.24);
  key.position.set(-3,6,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.012;
  Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:14});
  key.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const rim=new T.DirectionalLight(0xffb143,2.6);
  rim.position.set(3,3,-4);
  scene.add(key,rim);
  block(0xcb8750,0,-1.97,2,42,.14,35);
  for(let i=0;i<12;i++) block(0xe4a365,0,-1.88,1+i*1.18,5,.05,1.14);
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const x=side*(4.4+i%2), z=i*3-6;
      block(wood,x,.36,z,.29,4.6,.31);
      oval(scene,i%2?0x647336:0x878436,[x,2.47+i%3*.37,z],[1.65,1.67,1.53]);
      oval(scene,0x405934,[x+side,1.95,z],[1.5,1.24,1.6]);
    }
    block(clay,side*2.55,1,7.4,.64,6,.7);
    for(const y of [-1.55,3.63,4]) block(straw,side*2.55,y,7.4,.84,.21,.92);
    block(wood,side*2.9,1.4,-.25,.29,6.6,.29);
  }
  for(const z of [7.4,-.28]){
    block(wood,0,4.29,z,6.8,.6,.72);
    for(let i=0;i<5;i++) block(i%2?clay:0x932a15,0,4.67+i*.16,z,7.9-i*.46,.19,2.73-i*.49);
    for(const side of [-1,1]){
      cord(scene,dark,[[0,4.71,z+1.36],[side*3.25,4.71,z+1.36],[side*3.99,5.01,z+1.36]],.1);
    }
  }
  block(0x713421,0,1.57,-3.3,8,5.7,.28);
  for(let i=-12;i<=12;i++) block(0x99522a,i*.31,1.66,-3.1,.036,5.4,.075);
  for(const y of [.7,2.2,3.8]) block(dark,0,y,-2.84,7.9,.12,.52);
  block(wood,0,-.98,0,6.3,1.75,2.34);
  for(let i=0;i<7;i++) block(i%2?0xb86732:0xa75a2a,0,-.064,i*.39-1.17,6.55,.124,.385);
  const colors=[0xd52c1e,0xffb718,0x13776b,0xffdb8e,0x322339];
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=side*(1.17+i*.51);
      mesh(scene,new T.CylinderGeometry(.247,.15,.19,28),straw,[x,.105,.37]);
      oval(scene,colors[(i+(side+1))%5],[x,.21,.37],[.204,.16,.192],.12*i);
      for(const y of [.82,2.32]){
        mesh(scene,new T.CylinderGeometry(.17,.28,.54,20),i%2?0x287377:0xd48936,[x,y+.21,-2.63]);
        oval(scene,straw,[x,y+.51,-2.63],[.194,.06,.19]);
      }
    }
  }
  // Artisan behind the bench, with a palm-leaf hat and an animated smile.
  const granny=new T.Group();
  scene.add(granny);
  granny.position.set(.88,2.83,-1.34);
  oval(granny,0x254449,[0,-1.91,0],[.98,1.52,.57]);
  cord(scene,0x243f46,[[.45,1.5,-1.27],[-.24,1.38,-1.17],[-1.04,.71,-.83]],.273);
  cord(scene,0x243f46,[[1.45,1.52,-1.27],[1.78,.55,-.83],[.74,.415,-.31]],.29);
  oval(scene,0xd99468,[.489,.426,-.188],[.427,.206,.216]);
  for(let i=0;i<3;i++){
    oval(scene,0xd99468,[.143,.327+i*.106,.004],[.22,.064,.089],-.09);
  }
  oval(scene,0xd99468,[.255,.614,-.018],[.24,.089,.096],-.35);
  oval(granny,0x483436,[0,.01,0],[.66,.81,.59]);
  oval(granny,0xd99468,[0,-.043,.172],[.574,.675,.534]);
  for(const s of [-1,1]){
    oval(granny,0x6b5550,[s*.39,.37,.416],[.28,.155,.162],-s*.68);
    oval(granny,0x542d24,[s*.218,.107,.654],[.102,.021,.017],s*.11);
    oval(granny,dark,[s*.207,-.039,.669],[.042,.062,.023]);
    oval(granny,0xffeacc,[s*.207-.01,-.021,.691],[.011,.011,.006]);
    oval(granny,0xc66a49,[s*.32,-.19,.579],[.099,.046,.036]);
    cord(granny,0x923723,[[s*.91,.31,.09],[s*.48,-.51,.37],[0,-.76,.33]],.028);
  }
  oval(granny,0xcb8058,[0,-.169,.69],[.074,.082,.062]);
  const smile=cord(granny,0x86321f,[[-.153,.085,-.018],[0,0,0],[.153,.085,-.018]],.018);
  smile.position.set(0,-.395,.637);
  mesh(granny,new T.ConeGeometry(1.23,.78,48),0xe5ac59,[0,.89,0]);
  mesh(granny,new T.TorusGeometry(1.23,.033,8,48),wood,[0,.5,0]).rotation.x=Math.PI/2;
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    cord(granny,0xc58a42,[[0,1.28,0],[Math.cos(a)*1.23,.5,Math.sin(a)*1.23]],.009);
  }
  let stopped=false;
  new GLTFLoader().load('/art/lantern.glb',({scene:lamp})=>{
    if(stopped){dispose(lamp);return;}
    for(const s of [-1,1]) for(const z of [7.4,.34]){
      const copy=lamp.clone();
      copy.scale.setScalar(.86);
      copy.position.set(s*(z>1?1.84:2.05),3.34,z);
      scene.add(copy);
    }
  },undefined,()=>{canvas.dataset.lantern='unavailable';});

  const light = new T.PointLight(0xffaa29,0,3);
  scene.add(light);
  const gradient=document.createElement('canvas');
  gradient.width=gradient.height=128;
  const ctx=gradient.getContext('2d')!;
  const halo=ctx.createRadialGradient(64,64,0,64,64,64);
  ['#fffde6','#ffbd44aa','#fc5b0800'].forEach((c,i)=>halo.addColorStop([0,.21,1][i],c));
  ctx.fillStyle=halo;
  ctx.fillRect(0,0,128,128);
  const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(gradient),transparent:true,
    blending:T.AdditiveBlending,depthWrite:false}));
  scene.add(glow);
  const trail=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xffed93}),48);
  trail.frustumCulled=false;
  scene.add(trail);
  const stamp=new T.Object3D();
  const path=new T.CatmullRomCurve3([
    new T.Vector3(-.945,1.716,.45),new T.Vector3(-.62,1.35,.6),
    new T.Vector3(.18,1.32,.76),new T.Vector3(.4,1.82,.58),
    new T.Vector3(-.035,1.86,.49),new T.Vector3(-.24,1.47,.395),
  ]);
  function render(t:number){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(1550000/(w*h)));
    if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale))
      renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false);
    const enter=ease(t,0,5.15), leave=ease(t,12.95,16.8);
    camera.aspect=w/h;
    camera.fov=36;
    camera.updateProjectionMatrix();
    const portrait=Math.max(1,1/camera.aspect);
    const close=3.83*Math.min(2.3,portrait);
    camera.position.set(-.28*(1-enter)+.18*Math.sin(t*.49),3.1-1.28*enter+1.08*leave,
      T.MathUtils.lerp(17+3*(portrait-1),close,enter)+(9.9-close+3*(portrait-1))*leave);
    camera.lookAt(-.15*enter*(1-leave)+.34*leave,1.89-.45*enter+.91*leave,0);
    pose(t);
    granny.rotation.x=.105-.082*ease(t,12.1,14);
    granny.rotation.z=.028*Math.sin(t*.84);
    smile.scale.y=.26+.9*ease(t,12,13.85);
    const power=ease(t,8.6,9.12)*(1-ease(t,11.6,12.58));
    const u=ease(t,9,11.42);
    path.getPoint(u,light.position);
    light.intensity=power*(.54+u*.49);
    glow.position.copy(light.position);
    glow.scale.setScalar(power*(.39+.88*ease(t,11,11.6)));
    glow.visible=trail.visible=power>0;
    if(power>0){
      for(let i=0;i<48;i++){
        path.getPoint(Math.max(0,u-i*.006),stamp.position);
        stamp.position.y+=Math.sin(t*11+i)*i*.00086;
        stamp.scale.setScalar(power*.021*(1-i/48));
        stamp.updateMatrix();
        trail.setMatrixAt(i,stamp.matrix);
      }
      trail.instanceMatrix.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  return {render,close(){
    stopped=true;
    trail.dispose();
    dispose(scene);
    key.shadow.dispose();
    renderer.dispose();
  }};
}
