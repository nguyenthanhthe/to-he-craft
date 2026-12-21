/**
 * Deterministic 3D clay sculpt replay engine for FigurineDNA v2.
 *
 * Replays bounded quantized `sculptOps` (`[tool, az, el, radius, strength]`) directly onto
 * Three.js mascot geometry and provides shared spherical ellipsoid projection so 3D snapshots,
 * postcards, AR Photo Booth cutouts, and 360-degree `grooves3d` match identically everywhere.
 */
import * as THREE from 'three';
import { SCULPT_TOOL, type SculptOp } from '@/atelier/engine/figurineDna';
import type { MascotSockets } from './accessories3d';

export interface EllipsoidSurfaceSample {
  point: THREE.Vector3;
  normal: THREE.Vector3;
}

/** Decode quantized spherical bytes (`az: 0..255`, `el: 0..255`) into radians (`theta`, `phi`). */
export function decodeSphericalBytes(
  azByte: number,
  elByte: number,
): { theta: number; phi: number } {
  const theta = ((azByte & 255) / 256) * Math.PI * 2;
  const phi = (Math.max(0, Math.min(255, elByte)) / 255 - 0.5) * Math.PI;
  return { theta, phi };
}

/** Project spherical angles (`theta` around Y with `0` = `+Z`, `phi` in `[-PI/2..PI/2]`) onto the body ellipsoid. */
export function projectSphericalToEllipsoid(
  theta: number,
  phi: number,
  sockets: Pick<MascotSockets, 'bodyCenter' | 'bodyRadius'>,
  normalOffset = 0,
): EllipsoidSurfaceSample {
  const [cx, cy, cz] = sockets.bodyCenter;
  const [rx, ry, rz] = sockets.bodyRadius;
  const cosPhi = Math.cos(phi);
  const dx = cosPhi * Math.sin(theta);
  const dy = Math.sin(phi);
  const dz = cosPhi * Math.cos(theta);

  const normal = new THREE.Vector3(
    dx / Math.max(0.05, rx),
    dy / Math.max(0.05, ry),
    dz / Math.max(0.05, rz),
  ).normalize();

  const point = new THREE.Vector3(
    cx + dx * rx + normal.x * normalOffset,
    cy + dy * ry + normal.y * normalOffset,
    cz + dz * rz + normal.z * normalOffset,
  );

  return { point, normal };
}

/**
 * Deterministically replay `sculptOps` on a single 3D point in mascot local space.
 * Uses C1 cubic falloff and bounded displacement clamping so extreme operations stay organic.
 */
export function evaluateSculptDisplacement(
  origin: THREE.Vector3,
  sockets: Pick<MascotSockets, 'bodyCenter' | 'bodyRadius'>,
  sculptOps: readonly SculptOp[],
): THREE.Vector3 {
  const out = origin.clone();
  if (sculptOps.length === 0) return out;

  const [cx, cy, cz] = sockets.bodyCenter;
  const [rx, ry, rz] = sockets.bodyRadius;
  const avgR = (rx + ry + rz) / 3;
  const maxTotalDisp = avgR * 0.48;

  for (let i = 0; i < sculptOps.length; i += 1) {
    const [tool, azByte, elByte, radiusByte, strengthByte] = sculptOps[i];
    if (strengthByte === 0) continue;

    const { theta, phi } = decodeSphericalBytes(azByte, elByte);
    const { point: center, normal } = projectSphericalToEllipsoid(theta, phi, sockets, 0);

    const brushR = (0.16 + (radiusByte / 255) * 0.72) * avgR;
    const dx = out.x - center.x;
    const dy = out.y - center.y;
    const dz = out.z - center.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    const brushRSq = brushR * brushR;
    if (distSq >= brushRSq) continue;

    const normSq = distSq / brushRSq;
    const falloff = (1 - normSq) * (1 - normSq);
    const strengthNorm = strengthByte / 127;
    const strengthMag = Math.abs(strengthNorm);
    const dispScale = strengthNorm * avgR * 0.28;

    if (tool === SCULPT_TOOL.PUSH) {
      out.addScaledVector(normal, dispScale * falloff);
    } else if (tool === SCULPT_TOOL.PINCH) {
      const pull = 0.42 * strengthNorm * falloff;
      out.x += (center.x - out.x) * pull + normal.x * dispScale * 0.52 * falloff;
      out.y += (center.y - out.y) * pull + normal.y * dispScale * 0.52 * falloff;
      out.z += (center.z - out.z) * pull + normal.z * dispScale * 0.52 * falloff;
    } else if (tool === SCULPT_TOOL.SMOOTH) {
      const relX = (out.x - cx) / Math.max(0.05, rx);
      const relY = (out.y - cy) / Math.max(0.05, ry);
      const relZ = (out.z - cz) / Math.max(0.05, rz);
      const relLen = Math.hypot(relX, relY, relZ) || 1;
      const baseX = cx + (relX / relLen) * rx;
      const baseY = cy + (relY / relLen) * ry;
      const baseZ = cz + (relZ / relLen) * rz;
      const blend = Math.min(0.85, strengthMag * falloff * 0.68);
      out.x += (baseX - out.x) * blend;
      out.y += (baseY - out.y) * blend;
      out.z += (baseZ - out.z) * blend;
    } else if (tool === SCULPT_TOOL.FLATTEN) {
      const planeOffset = dispScale * 0.35;
      const signedDist =
        (out.x - (center.x + normal.x * planeOffset)) * normal.x +
        (out.y - (center.y + normal.y * planeOffset)) * normal.y +
        (out.z - (center.z + normal.z * planeOffset)) * normal.z;
      const flattenFactor = Math.min(0.9, strengthMag * falloff * 0.78);
      out.addScaledVector(normal, -signedDist * flattenFactor);
    }
  }

  // Clamp total displacement so stacked strokes never invert or explode the clay mesh.
  const totalDx = out.x - origin.x;
  const totalDy = out.y - origin.y;
  const totalDz = out.z - origin.z;
  const totalLen = Math.hypot(totalDx, totalDy, totalDz);
  if (totalLen > maxTotalDisp && totalLen > 0) {
    const s = maxTotalDisp / totalLen;
    out.set(origin.x + totalDx * s, origin.y + totalDy * s, origin.z + totalDz * s);
  }

  return out;
}

/**
 * Apply deterministic `sculptOps` vertex deformations across a built 3D mascot group.
 * Keeps crisp unlit eye catchlights untouched while deforming clay meshes and recomputing normals.
 */
export function applySculptOpsToMascot3D(
  mascotGroup: THREE.Group,
  sockets: Pick<MascotSockets, 'bodyCenter' | 'bodyRadius'>,
  sculptOps: readonly SculptOp[],
): void {
  if (sculptOps.length === 0) return;

  mascotGroup.updateMatrixWorld(true);
  const groupInv = new THREE.Matrix4().copy(mascotGroup.matrixWorld).invert();
  const toGroup = new THREE.Matrix4();
  const toMesh = new THREE.Matrix4();
  const v = new THREE.Vector3();

  mascotGroup.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    // Skip unlit white eye catchlight specks so eyes always stay clean.
    if (mesh.material instanceof THREE.MeshBasicMaterial) return;

    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos || pos.count === 0) return;

    toGroup.multiplyMatrices(groupInv, mesh.matrixWorld);
    toMesh.copy(toGroup).invert();

    let modified = false;
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toGroup);
      const displaced = evaluateSculptDisplacement(v, sockets, sculptOps);
      if (
        displaced.x !== v.x ||
        displaced.y !== v.y ||
        displaced.z !== v.z
      ) {
        displaced.applyMatrix4(toMesh);
        pos.setXYZ(i, displaced.x, displaced.y, displaced.z);
        modified = true;
      }
    }

    if (modified) {
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
    }
  });
}
