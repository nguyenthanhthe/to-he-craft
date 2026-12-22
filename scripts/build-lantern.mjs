import { execFileSync } from 'node:child_process';
import { readFileSync, copyFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3 } from 'three';

const base = 'assets/sculta/lantern';
const start = performance.now();
execFileSync(process.execPath, [
  'node_modules/sculta-3d/bin/sculta.mjs', 'eval', '--strict', '--scene',
  '--out', base + '.glb', '--render', base + '.png',
], { input: readFileSync(base + '.pipe') });
const bytes = readFileSync(base + '.glb');
const { scene } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
);
const size = new Box3().setFromObject(scene).getSize(new Vector3());
let meshes = 0;
scene.traverse(node => {
  if (node.isMesh) meshes++;
});
if (meshes !== 9 || !size.toArray().every(v => Number.isFinite(v) && v > 0)) {
  throw new Error('Unexpected lantern geometry');
}
copyFileSync(base + '.glb', 'public/art/lantern.glb');
console.log({ meshes, bytes: bytes.length, size: size.toArray(), elapsedMs: Math.round(performance.now() - start) });
