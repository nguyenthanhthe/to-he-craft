'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createDefaultDna } from '@/atelier/engine/figurineDna';
import {
  createClayMaterials,
  getBambooTexture,
  getStudioEnvironmentTexture,
} from '@/game/engine/tohe3d/clayMaterials';
import { buildMascot3D } from '@/game/engine/tohe3d/mascots3d';
import { buildAccessory3D } from '@/game/engine/tohe3d/accessories3d';
import { buildWorldMascot3D } from '@/game/engine/tohe3d/worldMascots3d';
import { buildWorldAccessory3D } from '@/game/engine/tohe3d/worldAccessories3d';
import {
  getStudioAccessoryMeta,
  getStudioFigurineMeta,
  WORLD_ACCESSORY_IDS,
  WORLD_BASE_IDS,
  type StudioAccessoryId,
  type StudioBaseId,
} from '@/studio/worldCatalog';

declare global {
  interface Window {
    __TOHE_THUMBS_RENDER__?: (spec: { kind: 'bg' | 'base' | 'acc' | 'face'; id: string; w: number; h: number }) => string;
    __TOHE_THUMBS_READY__?: boolean;
  }
}

function buildSunlitVillageScene(renderer: THREE.WebGLRenderer, w: number, h: number): string {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(0, 2.6, w > h ? 11.2 : 13.5);
  camera.lookAt(0, 1.4, -2.5);

  // Golden-hour warm sunlit sky dome (Dó-paper cream -> apricot sunset -> soft sky blue zenith)
  const skyGeo = new THREE.SphereGeometry(48, 32, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vP;
      void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      varying vec3 vP;
      void main() {
        float t = clamp((vP.y + 4.0) / 30.0, 0.0, 1.0);
        vec3 warmGround = vec3(0.95, 0.80, 0.56);
        vec3 goldenHorizon = vec3(0.99, 0.87, 0.64);
        vec3 softSky = vec3(0.66, 0.82, 0.86);
        vec3 c = mix(warmGround, goldenHorizon, smoothstep(0.0, 0.25, t));
        c = mix(c, softSky, smoothstep(0.28, 0.92, t));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  scene.fog = new THREE.Fog('#f5dcb0', 18, 46);

  scene.add(new THREE.HemisphereLight('#fff9eb', '#d8a060', 1.35));
  const sun = new THREE.DirectionalLight('#ffebb8', 1.9);
  sun.position.set(-7, 11, 8);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(36, 48),
    new THREE.MeshStandardMaterial({ color: '#cfa16c', roughness: 0.94 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.2;
  scene.add(ground);

  // Soft golden courtyard hills / village silhouette
  const hillMat = new THREE.MeshStandardMaterial({ color: '#9c7856', roughness: 0.95 });
  for (const [hx, hz, hr] of [[-12, -16, 8], [13, -18, 9.5], [0, -24, 12]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 24, 12), hillMat);
    hill.scale.set(1.6, 0.34, 0.7);
    hill.position.set(hx, -2.0, hz);
    scene.add(hill);
  }

  // Stylized curved Vietnamese communal house pavilion ("đình làng") in background
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7a3820', roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#8f2d1e', roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#d99e3c', roughness: 0.55 });
  for (const px of [-5.2, -2.6, 2.6, 5.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 12), woodMat);
    p.position.set(px, 1.1, -6.5);
    scene.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.32, 0.45), woodMat);
  beam.position.set(0, 3.25, -6.5);
  scene.add(beam);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.45, 1.0, 0.6);
  roof.position.set(0, 4.35, -6.8);
  scene.add(roof);

  // Festive hanging silk lanterns & pennants across the courtyard eaves
  const lColors = ['#e03c22', '#f4a226', '#168072', '#e03c22', '#f2bd3a', '#168072'];
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.5, 4.8, -2.5),
    new THREE.Vector3(-3.0, 3.9, -2.8),
    new THREE.Vector3(3.0, 3.9, -2.8),
    new THREE.Vector3(8.5, 4.8, -2.5),
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.025, 6, false), trimMat));
  lColors.forEach((hex, idx) => {
    const t = (idx + 0.5) / lColors.length;
    const pos = curve.getPointAt(t);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 12),
      new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.48, roughness: 0.45 }),
    );
    globe.scale.set(1, 1.18, 1);
    globe.position.set(pos.x, pos.y - 0.5, pos.z);
    scene.add(globe);
  });

  // Bamboo clusters framing left & right edges
  const bambooMat = new THREE.MeshStandardMaterial({ map: getBambooTexture(), color: '#538246', roughness: 0.72 });
  for (const [bx, bz, bh, rz] of [
    [-7.8, -4.5, 7.8, -0.09], [-7.1, -5.2, 6.8, -0.04], [-6.6, -5.9, 6.2, 0.03],
    [7.4, -4.8, 8.0, 0.08], [6.8, -5.4, 7.0, 0.04], [6.3, -6.1, 6.0, -0.03],
  ]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, bh, 10), bambooMat);
    stalk.position.set(bx, bh * 0.5 - 1.2, bz);
    stalk.rotation.z = rz;
    scene.add(stalk);
  }

  renderer.setSize(w, h, false);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
}

export default function ThumbsRenderPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    window.__TOHE_THUMBS_RENDER__ = ({ kind, id, w, h }) => {
      if (kind === 'bg') {
        return buildSunlitVillageScene(renderer, w, h);
      }
      renderer.setSize(w, h, false);
      renderer.setClearColor(0x000000, 0);
      const scene = new THREE.Scene();
      scene.environment = getStudioEnvironmentTexture('morning');
      scene.add(new THREE.HemisphereLight('#fff8eb', '#c88c52', 1.25));
      const key = new THREE.DirectionalLight('#ffefc8', 1.85);
      key.position.set(-2.5, 4.0, 3.8);
      scene.add(key);
      const rim = new THREE.DirectionalLight('#ffbe6a', 0.95);
      rim.position.set(3.0, 2.5, -3.0);
      scene.add(rim);

      const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
      if (kind === 'base') {
        const meta = getStudioFigurineMeta(id as StudioBaseId);
        const dna = createDefaultDna({ p1: meta.defaultP1, p2: meta.defaultP2, mix: 70 });
        const mats = createClayMaterials(dna, true, 'morning');
        const built = (WORLD_BASE_IDS as readonly string[]).includes(id)
          ? buildWorldMascot3D(id as never, 'smile', mats)
          : buildMascot3D(id as never, 'smile', mats);
        scene.add(built.group);
        for (const eye of built.rigidEyes) scene.add(eye.group);
        const box = new THREE.Box3().setFromObject(built.group);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3()).length();
        camera.position.set(center.x + size * 0.25, center.y + size * 0.18, center.z + size * 1.48);
        camera.lookAt(center);
        renderer.render(scene, camera);
        mats.dispose();
      } else if (kind === 'acc') {
        const meta = getStudioAccessoryMeta(id as StudioAccessoryId);
        const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 60 });
        const mats = createClayMaterials(dna, true, 'morning');
        const refCarp = buildMascot3D('carp', 'smile', mats);
        const group = (WORLD_ACCESSORY_IDS as readonly string[]).includes(id)
          ? buildWorldAccessory3D(id as never, refCarp.sockets, mats)
          : buildAccessory3D(id as never, refCarp.sockets, mats);
        if (group) {
          scene.add(group);
          const box = new THREE.Box3().setFromObject(group);
          const center = box.getCenter(new THREE.Vector3());
          const size = Math.max(0.5, box.getSize(new THREE.Vector3()).length());
          camera.position.set(center.x + size * 0.45, center.y + size * 0.35, center.z + size * 1.65);
          camera.lookAt(center);
        } else {
          camera.position.set(0, 0.5, 2.2);
          camera.lookAt(0, 0, 0);
        }
        renderer.render(scene, camera);
        mats.dispose();
        void meta;
      } else if (kind === 'face') {
        const dna = createDefaultDna({ p1: 'gac', p2: 'hoe', mix: 40, faceId: id as never });
        const mats = createClayMaterials(dna, true, 'morning');
        const built = buildMascot3D('carp', id as never, mats);
        scene.add(built.group);
        for (const eye of built.rigidEyes) scene.add(eye.group);
        camera.position.set(0.08, 0.52, 1.85);
        camera.lookAt(0, 0.46, 0.15);
        renderer.render(scene, camera);
        mats.dispose();
      }
      return renderer.domElement.toDataURL('image/png');
    };
    window.__TOHE_THUMBS_READY__ = true;
    return () => {
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} width={512} height={512} style={{ background: 'transparent' }} />;
}
