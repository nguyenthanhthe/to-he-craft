import * as THREE from 'three';
import type { CarpMark, CarpForm } from '../../../atelier/engine/carpForm';

// Both leaves grow from the same collar. Recompute from UV, never from the
// previous drag sample. Extension thins the paste instead of scaling the root.
export function shapeLeaf(geo: THREE.BufferGeometry, side: -1 | 1, tail: CarpMark) {
  const {position, uv} = geo.attributes;
  const i = side === -1 ? 0 : 2;
  const reach = tail[i]/100, drop = tail[i+1]/100;
  const length = Math.hypot(reach, drop);
  for (let n=0; n<position.count; n++) {
    const t = (1 - Math.cos((1-uv.getY(n))*Math.PI))*.5;
    const theta = uv.getX(n)*Math.PI*2;
    const arc = Math.sin(t*Math.PI);
    const envelope = Math.sqrt(Math.max(0,arc))*(.64+.64*t);
    const breadth = Math.min(.19,length*.33) * envelope;
    const across = -Math.cos(theta)*breadth;
    const pleat = .012*arc*Math.cos(9*Math.cos(theta));
    position.setXYZ(n,
      side*(.048 + reach*t + .045*arc) + across*drop/length,
      -.44 - drop*t + across*side*reach/length,
      .026 + .063*arc + Math.sin(theta)*envelope*.047/Math.sqrt(length) + pleat);
  }
  position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
}

export function previewTail(root: THREE.Group, tail: CarpMark) {
  for (const child of root.children) {
    if (child instanceof THREE.Mesh && child.userData.leafSide) {
      shapeLeaf(child.geometry, child.userData.leafSide, tail);
    }
  }
}

// Distance in the local tangent plane to a rounded U-shaped comb tooth.
// Wrap azimuth at the spine so a mark can cross the rear seam.
export function scaleRelief(angle: number, height: number, mark: CarpMark) {
  const delta = angle - (mark[0]/127.5-1)*Math.PI;
  const x = .42 * Math.atan2(Math.sin(delta),Math.cos(delta));
  const radius = mark[2]/100;
  if (Math.abs(x) > radius + .05) return 0;
  const t = Math.max(-1, Math.min(1,x/radius));
  const y = height - (mark[1]-34)/100 - x*(mark[3]-50)/100;
  const d = Math.hypot(x-t*radius,y+radius*(.38-.72*t*t));
  if (d > .065) return 0;
  // Narrow incised bed with a displaced lip on each side.
  return -.034*Math.exp(-((d/.019)**2)) + .012*Math.exp(-(((d-.037)/.016)**2));
}

export function carveScales(mesh: THREE.Mesh, form: CarpForm) {
  if (form.length < 2) return;
  const geo = mesh.geometry;
  const p = geo.attributes.position;
  for (let n=0; n<p.count; n++) {
    const x = p.getX(n)*mesh.scale.x;
    const y = p.getY(n)*mesh.scale.y+mesh.position.y;
    const z = p.getZ(n)*mesh.scale.z+mesh.position.z;
    if (y < -.49 || y > .4) continue;
    const angle = Math.atan2(x,z);
    let shift = 0;
    for (let i=1; i<form.length; i++) {
      if (Math.abs(y-(form[i][1]-34)/100) > .19) continue;
      const depth = scaleRelief(angle,y,form[i]);
      if (depth < 0 ? shift > depth : shift >= 0 && depth > shift) shift = depth;
    }
    if (shift) {
      p.setX(n,(x+Math.sin(angle)*shift)/mesh.scale.x);
      p.setZ(n,(z+Math.cos(angle)*shift-mesh.position.z)/mesh.scale.z);
    }
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
}

// A thin strip of yellow dough pressed into the incision. Interpolate the
// very same lathe profile used for the surface instead of projecting a decal.
export function scaleInlay(profile: THREE.Vector2[], mark: CarpMark) {
  const path: THREE.Vector3[] = [];
  const width = mark[2]/100;
  for (let index=0; index<=16; index++) {
    const t = index/8-1;
    const angle = (mark[0]/127.5-1)*Math.PI + t*width/.42;
    const y = (mark[1]-34)/100 + width*(t*(mark[3]-50)/100-.38+.72*t*t);
    const i = profile.findIndex(p => p.y >= y);
    if (i < 1) continue;
    const a = profile[i-1], b = profile[i];
    const r = THREE.MathUtils.lerp(a.x,b.x,(y-a.y)/(b.y-a.y))-.009;
    path.push(new THREE.Vector3(r*Math.sin(angle),y,r*.88*Math.cos(angle)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),20,.012,7,false);
}
