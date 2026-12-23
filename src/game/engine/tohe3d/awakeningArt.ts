import { CatmullRomCurve3, Vector3 } from 'three';
import type { StudioBaseId } from '@/studio/worldCatalog';

// Draw in the plane around the skewer. Negative depth lets a figure occlude
// the back of a ribbon. Each row is an independent stroke, never a jump.
type Stroke = [number, number][];
type Signature = { colour: number; paths: Stroke[] };
const mirror = (path: Stroke): Stroke[] => [path, path.map(([x,y]) => [-x,y])];
function ring(x: number, y: number, w: number, h: number, petals = 0, ripple = 0): Stroke {
  return Array.from({length: 49}, (_,i) => {
    const angle = i*Math.PI/24;
    const r = 1 + ripple*Math.cos(petals*angle);
    return [x + w*r*Math.cos(angle), y + h*r*Math.sin(angle)];
  });
}

export const signatures: Record<StudioBaseId, Signature> = {
  // Carp breaking the surface, lotus petals, a spiral cloud and curling whiskers.
  carp: { colour: 0x30cdff, paths: [
    ...mirror([[0,-.84],[.66,-.73],[1.24,-.29],[1.32,.31],[1.1,.42],[1,.2],[1.16,.14]]),
    ...mirror([[.62,-.58],[.93,-.08],[.89,.54],[1.15,.93]])] },
  lotus: { colour: 0xff65a6, paths: [ring(0,0,1.09,1.06,8,.22)] },
  dragon: { colour: 0x48ffae, paths: [
    [[-.97,-.98],[-1.3,-.34],[-.83,.13],[.87,.37],[1.27,.87],[.77,1.29],[.4,1.04],[.65,.82],[.83,1]],
    [[-1.33,.14],[-1.03,.83],[-.53,1.04],[.31,.93],[1.2,.07],[1.1,-.57],[.8,-.44]]] },
  cat: { colour: 0xffb563, paths: [...mirror([[.13,.93],[.55,1],[1,1.31],[1.03,.52],[1.18,.18],[1,-.42],[.51,-.68]]),
    ...mirror([[.58,.02],[1,.12],[1.42,.26]]), ...mirror([[.58,-.1],[1.05,-.13],[1.38,-.31]])] },
  dragonfly: { colour: 0x73ecff, paths: [...mirror([[0,.27],[.75,.91],[1.35,.96],[1.26,.57],[0,.27]]),
    ...mirror([[0,.22],[1.26,.13],[1.36,-.25],[.82,-.3],[0,.22]])] },
  rabbit: { colour: 0xff92c2, paths: [...mirror([[.22,.32],[.34,1.01],[.76,1.41],[.88,1.1],[.61,.49],[1.06,-.11],[.74,-.73]]),
    ring(-1,-.45,.23,.23)] },
  phoenix: { colour: 0xff622f, paths: mirror([[.12,-.81],[.88,-.48],[1.39,.37],[.82,.12],[1.39,.89],[.66,.58],[1.18,1.33],[0,.57]]) },
  buffalo: { colour: 0xffbe38, paths: mirror([[.15,.12],[.89,.39],[1.3,.88],[1.28,1.28],[1.04,.9],[.51,.69],[.14,.65]]) },
  teu: { colour: 0x41daec, paths: [ring(0,-.66,1.32,.33),ring(0,-.81,.93,.28),
    ...mirror([[.69,-.4],[1.09,.16],[1.29,.09],[1.36,-.16]])] },
  monkey: { colour: 0xff9933, paths: [[[-.78,.91],[-1.21,.75],[-1.28,-.06],[-.87,-.66],[.53,-.83],[1.27,-.5],[1.33,.38],[.95,.74],[.67,.45],[.93,.18],[1.1,.39]]] },
  // Coin, protective flame, bamboo, sunrise, nesting dolls, fountain and gills.
  maneki: { colour: 0xffd23b, paths: [ring(0,.05,1.22,1.22),ring(.91,.86,.39,.39),ring(.91,.86,.17,.17)] },
  haetae: { colour: 0xff5839, paths: mirror([[0,-.83],[.94,-.49],[1.28,.41],[.92,.16],[1.07,1.02],[.66,.81],[0,1.44],[.2,.62]]) },
  panda: { colour: 0x73ed58, paths: [...mirror([[.83,-.97],[.96,.1],[.77,1.25]]),
    ...mirror([[.95,.22],[1.37,.66],[1.35,.33],[.95,.22],[.48,.9],[.87,.68]])] },
  rooster: { colour: 0xff8133, paths: [ring(0,.1,1.06,1.06,12,.19),[[-1.38,-.44],[-.7,-.51],[.64,-.51],[1.38,-.44]]] },
  matryoshka: { colour: 0xff548f, paths: [1,.76].map(k => ([
    [0,1.34],[.87,.89],[.75,.29],[1.18,-.57],[.85,-.97],[-.85,-.97],[-1.18,-.57],[-.75,.29],[-.87,.89],[0,1.34]
  ] as Stroke).map(([x,y]) => [x*k,y*k])) },
  elephant: { colour: 0x61bdff, paths: [...mirror([[0,-.17],[.14,.97],[.77,1.28],[1.31,.83],[1.23,.23]]),
    ...mirror([[0,.28],[.62,.87],[.94,.59],[1.06,-.18]])] },
  axolotl: { colour: 0xff78dd, paths: [-1,0,1].flatMap(i => mirror([[.57,.14],[1,.18+i*.44],[1.34,.2+i*.76],[1.02,.36+i*.44],[.57,.14]])) },
  bastet: { colour: 0xffc750, paths: [ring(0,.98,.46,.46),...mirror([[0,-.72],[1,-.39],[1.28,.58],[.85,.19],[.5,.04],[0,.04]])] },
  giong: { colour: 0xff5323, paths: [...mirror([[.81,-.79],[.95,.32],[.86,1.3],[1.18,.77],[.95,.32],[1.39,-.05]]),
    [[-1.37,-.7],[-.69,-.5],[.64,-.32],[1.35,.31]]] },
  turtle: { colour: 0x26d5a1, paths: [ring(0,0,1.19,1.05),ring(0,0,.92,.81,6,.09)] },
  daruma: { colour: 0xff5140, paths: [ring(0,0,1.12,1.15,3,.09),...mirror([[.53,.5],[.9,.69],[1.27,.52],[.89,.26],[.53,.5]])] },
  llama: { colour: 0xcc87ff, paths: [...mirror([[0,-.92],[.52,-.33],[.81,-.57],[1.05,.19],[1.38,.05]]),
    ...mirror([[0,-.53],[.52,.06],[.81,-.18],[1.05,.58],[1.38,.44]])] },
};

export const SPARKS = 108;
export function traceSignature(id: StudioBaseId): Float32Array {
  const paths = signatures[id].paths.map(path => new CatmullRomCurve3(
    path.map(([x,y]) => new Vector3(x,y+.22,-.28)), false, 'centripetal'));
  const total = paths.reduce((sum,path) => sum + path.getLength(),0);
  const target = new Float32Array(SPARKS*3);
  let cursor = 0, distance = 0;
  paths.forEach((path,index) => {
    distance += path.getLength();
    const end = index === paths.length-1 ? SPARKS : Math.round(distance/total*SPARKS);
    const start = cursor;
    for (;cursor<end;cursor++) {
      const t = (cursor-start+.5)/(end-start);
      path.getPointAt(t).toArray(target, cursor*3);
    }
  });
  return target;
}
