import * as THREE from 'three';

/** One depth-tested draw call. Three trails curl up from the skewer and disperse. */
export class GlazeLight {
  private readonly progress = { value: 0 };
  private readonly density = { value: 1 };
  private started = -Infinity;
  private glazed: boolean | undefined;
  readonly points: THREE.Points;

  constructor() {
    const geometry = new THREE.BufferGeometry();
    const count = 108;
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seeds[i * 3] = Math.floor(i / 3) / (count / 3);
      seeds[i * 3 + 1] = (i % 3) * Math.PI * 2 / 3;
      seeds[i * 3 + 2] = (i * 47 % 101) / 101;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const material = new THREE.ShaderMaterial({
      uniforms: { progress: this.progress, density: this.density },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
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
          vec4 view = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * view;
          brightness = smoothstep(0., .13, t) * (1. - smoothstep(.68, 1., t));
          gl_PointSize = density * (5. + 17. * position.z) * 5. / max(1., -view.z);
        }
      `,
      fragmentShader: `
        varying float brightness;
        void main() {
          vec2 p = abs(gl_PointCoord * 2. - 1.);
          float r = length(p);
          float star = pow(max(0., 1. - r), 2.) * exp(-48. * p.x * p.y);
          float halo = .2 * pow(max(0., 1. - r), 3.);
          gl_FragColor = vec4(1., .68 + .28 * star, .22 + .48 * star, brightness * (star + halo));
        }
      `,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  update(glazed: boolean, animate: boolean, seconds: number, dpr: number) {
    if (!animate || !glazed) this.started = -Infinity;
    else if (this.glazed === false) this.started = seconds;
    this.glazed = glazed;
    const t = (seconds - this.started) / 1.45;
    this.points.visible = t >= 0 && t < 1;
    if (this.points.visible) {
      this.progress.value = t;
      this.density.value = dpr;
    }
    return this.points.visible ? t : 0;
  }
}
