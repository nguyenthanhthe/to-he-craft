import * as T from 'three';

type Point = [number, number, number];
export const ease = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);
const v = (p: Point) => new T.Vector3(...p);

export function modelKit() {
  const clay = new Map<number, T.MeshStandardMaterial>();
  const sphere = new T.SphereGeometry(1, 24, 16);
  const box = new T.BoxGeometry();
  function mesh(parent: T.Object3D, geo: T.BufferGeometry, color: number, p: Point) {
    if (!clay.has(color)) clay.set(color, new T.MeshStandardMaterial({color, roughness: .82}));
    const m = new T.Mesh(geo, clay.get(color)!);
    m.position.set(...p);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function oval(parent: T.Object3D, color: number, p: Point, size: Point, angle = 0, cube = false) {
    const m = mesh(parent, cube ? box : sphere, color, p);
    m.scale.set(...size);
    m.rotation.z = angle;
    return m;
  }
  function cord(parent: T.Object3D, color: number, points: Point[], radius: number) {
    const path = new T.CatmullRomCurve3(points.map(v));
    return mesh(parent, new T.TubeGeometry(path, 16, radius, 8), color, [0,0,0]);
  }
  return {oval, cord, mesh};
}

export function soulShot(scene: T.Scene, kit: ReturnType<typeof modelKit>) {
  const {oval, cord, mesh} = kit;
  const gold = 0xffb321, red = 0xd72717, ink = 0x271321, skin = 0xc57a51;
  const bird = new T.Group();
  scene.add(bird);
  bird.position.y = 1.38;
  oval(scene, 0xd49947, [0,.58,0], [.033,.72,.033]);
  oval(scene, 0x94431c, [0,.12,0], [.29,.1,.29]);
  oval(scene, gold, [0,.2,0], [.13,.07,.13]);
  // Folded tail plumes, each with an inset strip of contrasting dough.
  [0x11564c,0x128e87,0x216097,red].forEach((c,i) => {
    const x = .48+i*.092, y = .46-i*.13;
    oval(bird,c,[x,y,-.08+i*.035],[.135,.42,.085],-.43-i*.29);
    oval(bird,gold,[x+.012,y+.035,.004+i*.035],[.026,.28,.022],-.43-i*.29);
  });
  oval(bird,red,[0,0,0],[.54,.425,.39],-.12);
  oval(bird,gold,[-.255,.22,0],[.307,.4,.319],.42);
  oval(bird,0x087671,[.095,.035,.31],[.34,.215,.104],.29);
  for(let i=0;i<3;i++) {
    oval(bird,[gold,0xff6740,0xffdfa0][i],[.14,.132-i*.081,.403],[.17-i*.024,.033,.019],.3);
  }
  oval(bird,gold,[-.145,.004,.406],[.06,.06,.027]);
  const head = new T.Group();
  bird.add(head);
  head.position.set(-.34,.46,0);
  oval(head,gold,[0,.1,0],[.303,.293,.286]);
  for(let i=-1;i<=1;i++) oval(head,red,[i*.119,.375-.03*Math.abs(i),0],[.106,.152,.096],-i*.5);
  oval(head,red,[-.223,-.085,0],[.078,.132,.071],-.35);
  const beak = mesh(head,new T.ConeGeometry(.095,.235,24),0xf47311,[-.344,.055,0]);
  beak.rotation.z = Math.PI*.52;
  const eye = new T.Group();
  head.add(eye);
  eye.position.set(-.099,.12,.272);
  oval(eye,0xffedbf,[0,0,0],[.092,.098,.03]);
  oval(eye,ink,[-.012,0,.023],[.068,.077,.027]);
  oval(eye,0xfffcdf,[-.035,.029,.049],[.02,.021,.009]);
  cord(head,ink,[[-.17,.227,.182],[-.114,.25,.211],[-.053,.239,.234]],.012);

  // The hand's local origin is the pad of the index finger.
  const hand = new T.Group();
  scene.add(hand);
  const sleeve=mesh(scene,new T.CylinderGeometry(.21,.262,1,22),0x243f46,[0,0,0]);
  const elbow=v([-1.04,.71,-.83]);
  oval(scene,0x243f46,[-1.04,.71,-.83],[.266,.265,.264]);
  const wrist = new T.Vector3();
  const axis = new T.Vector3(0,1,0);
  const direction = new T.Vector3();
  oval(hand,skin,[-.793,-.051,-.04],[.416,.24,.207],.04);
  const index = new T.Group();
  hand.add(index);
  cord(index,skin,[[-.66,.075,-.04],[-.43,.114,-.022],[-.25,.077,0],[-.082,0,0]],.083);
  oval(index,skin,[-.083,0,0],[.086,.083,.084]);
  oval(index,0xe9aa83,[-.099,.022,.073],[.071,.049,.014],-.28);
  for(let i=0;i<3;i++){
    const x=-.33-i*.125, y=-.098-i*.068;
    cord(hand,skin,[[-.69,y+.09,.005],[x-.055,y+.03,.079],[x,y-.045,.093],[x-.092,y-.14,.035]],.078-i*.005);
    oval(hand,skin,[x-.092,y-.14,.035],[.08,.076,.071]);
  }
  const thumb = new T.Group();
  hand.add(thumb);
  thumb.position.set(-.68,-.09,.15);
  oval(thumb,skin,[.215,-.071,.044],[.304,.119,.108],-.23);
  oval(thumb,skin,[.467,-.077,.014],[.18,.099,.093],.38);
  oval(thumb,0xe9aa83,[.53,-.042,.094],[.076,.049,.013],.38);
  const pellet = oval(hand,ink,[.026,-.046,0],[.059,.059,.045]);

  const target = new T.Vector3();
  const touch = new T.Vector3();
  function pose(t:number) {
    const press = ease(t,5.5,7.2);
    const release = ease(t,7.48,9);
    const alive = ease(t,11.35,12.25);
    const nod = Math.sin(Math.PI*ease(t,12,13.6));
    bird.rotation.z = alive*.052 + nod*.08;
    head.rotation.z = -.27*nod + alive*.07;
    head.rotation.y = .35*alive;
    const blink = Math.sin(Math.PI*ease(t,11.85,12.25));
    eye.visible = t>=7.2;
    eye.scale.y = 1-.94*blink;
    eye.getWorldPosition(target);
    target.z += .045;
    const roll = Math.sin(t*8)*(1-press);
    hand.position.copy(target).add(new T.Vector3(
      -.026-.47*(1-press)-.48*release, .046-.55*(1-press)+roll*.055-.29*release,
      .19*(1-press)+.13*release));
    const rest=ease(t,9.45,12.35);
    hand.position.x += .87*rest;
    hand.position.y -= 1.36*rest;
    hand.position.z -= .62*rest;
    hand.rotation.z = .13*roll+.19*release;
    wrist.set(-.98,-.069,-.065);
    hand.localToWorld(wrist);
    sleeve.position.lerpVectors(elbow,wrist,.5);
    direction.subVectors(wrist,elbow);
    sleeve.scale.y=direction.length();
    sleeve.quaternion.setFromUnitVectors(axis,direction.normalize());
    index.rotation.z = -.09*roll;
    thumb.rotation.z = .16+.07*roll-.47*ease(t,6.6,7.25);
    pellet.visible = !eye.visible;
    pellet.scale.y = .059+.007*roll;
    pellet.getWorldPosition(touch);
    return {touch, target, hand, eye};
  }
  return pose;
}
