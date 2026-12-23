import * as THREE from 'three';
import type { StudioBaseId } from '@/studio/worldCatalog';
import { signatures, SPARKS, traceSignature } from './awakeningArt';

/** One depth-tested draw call. Three trails curl up from the skewer and open into the selected figure’s signature. */
export class GlazeLight {
  private readonly progress = { value: 0 };
  private readonly density = { value: 1 };
  private readonly tint = { value: new THREE.Color() };
  private signature?: StudioBaseId;
  private loaded?: StudioBaseId;
  private started = -Infinity;
  private glazed: boolean | undefined;
  readonly points: THREE.Points;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    const count = SPARKS;
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seeds[i * 3] = Math.floor(i / 3) / (count / 3);
      seeds[i * 3 + 1] = (i % 3) * Math.PI * 2 / 3;
      seeds[i * 3 + 2] = (i * 47 % 101) / 101;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    geometry.setAttribute('destination', new THREE.BufferAttribute(new Float32Array(count*3), 3));
    const material = new THREE.ShaderMaterial({
      uniforms: { progress: this.progress, density: this.density, tint: this.tint },
      transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      vertexShader: `
        attribute vec3 destination;
        uniform float progress;
        uniform float density;
        varying float brightness;
        void main() {
          float t = clamp((progress - position.x * .24) / .76, 0., 1.);
          float angle = position.y + t * 8.2;
          float spread = smoothstep(.52, 1., t) * position.z;
          float radius = .32 + .58 * sin(t * 3.14159) + spread;
          vec3 p = vec3(cos(angle) * radius, -1.15 + t * 2.55 + spread * .45,
                        sin(angle) * radius);
          float bloom = smoothstep(.23 + position.x*.13, .63, progress);
          float drift = smoothstep(.78, 1., progress);
          vec3 target = destination * (1. + drift*.18);
          target.y += drift * position.z * .38;
          p = mix(p, target, bloom);
          vec4 view = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * view;
          brightness = smoothstep(0., .13, t) * (1. - smoothstep(.68, 1., t));
          brightness = mix(brightness, 1. - smoothstep(.82, 1., progress), bloom);
          gl_PointSize = density * (10. + 14. * position.z + bloom * 4.) * 5. / max(1., -view.z);
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        varying float brightness;
        void main() {
          vec2 p = abs(gl_PointCoord * 2. - 1.);
          float r = length(p);
          float star = pow(max(0., 1. - r), 1.3) * exp(-26. * p.x * p.y);
          // A translucent coloured skirt keeps bright morning scenes from
          // clipping to white where neighbouring points overlap.
          float halo = .72 * pow(max(0., 1. - r), 2.);
          float core = 1. - smoothstep(.02, .23, r);
          vec3 pigment = mix(tint * .63, vec3(1., .98, .83), max(core,star));
          gl_FragColor = vec4(pigment, brightness * min(1., core + star + halo));
        }
      `,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  replay() {
    // The next frame still respects motion preferences and the current finish.
    if (this.glazed) this.glazed = false;
  }

  update(glazed: boolean, animate: boolean, seconds: number, dpr: number, id: StudioBaseId = 'lotus') {
    // Loading a different saved figure must not inherit an unfinished burst.
    if (this.signature !== id) {
      this.started = -Infinity;
      this.signature = id;
      this.glazed = undefined;
    }
    if (!animate || !glazed) this.started = -Infinity;
    else if (this.glazed === false) this.started = seconds;
    this.glazed = glazed;
    const t = (seconds - this.started) / 1.45;
    this.points.visible = t >= 0 && t < 1;
    if (this.points.visible) {
      if (this.loaded !== id) {
        const attr = this.points.geometry.getAttribute('destination');
        attr.array.set(traceSignature(id));
        attr.needsUpdate = true;
        this.tint.value.setHex(signatures[id].colour);
        this.loaded = id;
      }
      this.progress.value = t;
      this.density.value = dpr;
    }
    return this.points.visible ? t : 0;
  }
}
