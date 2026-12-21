/**
 * Pure 3D Vertex-Sculpting Brush Engine for Subdivided Rice Clay.
 *
 * Implements Gaussian-falloff vertex deformation for four tactile sculpting tools:
 *  - `pull`: raises clay smoothly outward along the hit surface normal
 *  - `push`: indents clay inward along the negative surface normal
 *  - `pinch`: gathers vertices toward the brush center with a gentle ridge lift
 *  - `smooth`: relaxes bumpy regions via topological Laplacian neighborhood averaging
 *
 * Guardrails:
 *  - Per-stroke displacement and cumulative displacement from rest positions are clamped
 *    so meshes never tear, explode, or invert normals.
 *  - Optional X=0 mirror symmetry applies an exact symmetric pass across the centerline.
 *  - Deterministic replay from cached rest positions guarantees saved v2 DNA reproduces
 *    the exact sculpted shape on the Collection Shelf, Postcards, and AR Photo Booth.
 */
import * as THREE from 'three';
import {
  decodeSculptStroke,
  SCULPT_MAX_RADIUS,
  SCULPT_MIN_RADIUS,
  type SculptBrushStroke,
  type SculptBrushTool,
} from '@/atelier/engine/figurineDna';

export const MAX_STROKE_DISP = 0.16;
export const MAX_TOTAL_DISP = 0.54;

const _vLocal = new THREE.Vector3();
const _vGroup = new THREE.Vector3();
const _restGroup = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _center = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _meshToGroup = new THREE.Matrix4();
const _groupToMesh = new THREE.Matrix4();
const _invGroupWorld = new THREE.Matrix4();

function getOrBuildAdjacency(geometry: THREE.BufferGeometry): number[][] {
  const cached = geometry.userData.sculptAdjacency as number[][] | undefined;
  if (cached) return cached;

  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos) return [];

  const count = pos.count;
  const sets: Array<Set<number>> = Array.from({ length: count }, () => new Set<number>());

  const addEdge = (a: number, b: number) => {
    if (a !== b && a >= 0 && b >= 0 && a < count && b < count) {
      sets[a].add(b);
      sets[b].add(a);
    }
  };

  const index = geometry.index;
  if (index) {
    for (let i = 0; i + 2 < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      addEdge(a, b);
      addEdge(b, c);
      addEdge(c, a);
    }
  } else {
    for (let i = 0; i + 2 < count; i += 3) {
      addEdge(i, i + 1);
      addEdge(i + 1, i + 2);
      addEdge(i + 2, i);
    }
  }

  // Weld coincident UV-seam vertices so spheres/lathes smooth cleanly across their seam
  const buckets = new Map<string, number[]>();
  for (let i = 0; i < count; i += 1) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const arr = buckets.get(key);
    if (arr) arr.push(i);
    else buckets.set(key, [i]);
  }
  for (const group of buckets.values()) {
    if (group.length < 2) continue;
    const merged = new Set<number>();
    for (const idx of group) {
      for (const n of sets[idx]) merged.add(n);
    }
    for (const idx of group) {
      for (const n of merged) {
        if (n !== idx) sets[idx].add(n);
      }
    }
  }

  const adj = sets.map((s) => Array.from(s));
  geometry.userData.sculptAdjacency = adj;
  return adj;
}

/** Snapshot rest vertex positions on every sculptable mesh inside a mascot group. */
export function cacheRestPositions(group: THREE.Group): void {
  group.updateMatrixWorld(true);
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    if (!mesh.userData.restPositions) {
      mesh.userData.restPositions = new Float32Array(pos.array);
    }
  });
}

/** Reset all mesh vertices in a mascot group back to their cached rest positions. */
export function resetGroupToRestPositions(group: THREE.Group): void {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const rest = mesh.userData.restPositions as Float32Array | undefined;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!rest || !pos || rest.length !== pos.array.length) return;
    (pos.array as Float32Array).set(rest);
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  });
}

function gaussianFalloff(dist: number, radius: number): number {
  if (dist >= radius || radius <= 0) return 0;
  const u = dist / radius;
  // Smooth Gaussian bell tapered cleanly to 0 at u = 1 so no hard ring edge forms
  return Math.exp(-2.8 * u * u) * (1 - u * u);
}

function applySinglePassToMesh(
  mesh: THREE.Mesh,
  tool: SculptBrushTool,
  centerGroup: THREE.Vector3,
  normalGroup: THREE.Vector3,
  radius: number,
  strength: number,
  meshToGroup: THREE.Matrix4,
  groupToMesh: THREE.Matrix4,
): boolean {
  const pos = mesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
  const rest = mesh.userData.restPositions as Float32Array | undefined;
  if (!pos || !rest) return false;

  const count = pos.count;
  const radiusSq = radius * radius;

  if (tool === 'smooth') {
    const adj = getOrBuildAdjacency(mesh.geometry);
    const affected: number[] = [];
    const weights: number[] = [];
    const groupPts = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      _vLocal.set(pos.getX(i), pos.getY(i), pos.getZ(i));
      _vGroup.copy(_vLocal).applyMatrix4(meshToGroup);
      groupPts[i * 3] = _vGroup.x;
      groupPts[i * 3 + 1] = _vGroup.y;
      groupPts[i * 3 + 2] = _vGroup.z;
      const dSq = _vGroup.distanceToSquared(centerGroup);
      if (dSq < radiusSq) {
        const w = gaussianFalloff(Math.sqrt(dSq), radius);
        if (w > 0.001) {
          affected.push(i);
          weights.push(w);
        }
      }
    }

    if (affected.length === 0) return false;

    const blendRate = Math.min(0.68, strength * 0.65);
    for (let k = 0; k < affected.length; k += 1) {
      const idx = affected[k];
      const w = weights[k];
      const neighbors = adj[idx];
      if (!neighbors || neighbors.length === 0) continue;

      let ax = 0;
      let ay = 0;
      let az = 0;
      for (const n of neighbors) {
        ax += groupPts[n * 3];
        ay += groupPts[n * 3 + 1];
        az += groupPts[n * 3 + 2];
      }
      const invN = 1 / neighbors.length;
      const gx = groupPts[idx * 3];
      const gy = groupPts[idx * 3 + 1];
      const gz = groupPts[idx * 3 + 2];

      _delta.set(ax * invN - gx, ay * invN - gy, az * invN - gz).multiplyScalar(w * blendRate);
      if (_delta.length() > MAX_STROKE_DISP) {
        _delta.setLength(MAX_STROKE_DISP);
      }

      _vGroup.set(gx + _delta.x, gy + _delta.y, gz + _delta.z);

      // Clamp total displacement from rest position
      _restGroup.set(rest[idx * 3], rest[idx * 3 + 1], rest[idx * 3 + 2]).applyMatrix4(meshToGroup);
      _delta.subVectors(_vGroup, _restGroup);
      if (_delta.length() > MAX_TOTAL_DISP) {
        _delta.setLength(MAX_TOTAL_DISP);
        _vGroup.copy(_restGroup).add(_delta);
      }

      _vLocal.copy(_vGroup).applyMatrix4(groupToMesh);
      pos.setXYZ(idx, _vLocal.x, _vLocal.y, _vLocal.z);
    }

    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    return true;
  }

  let modified = false;
  const dispMag = Math.min(MAX_STROKE_DISP, strength * MAX_STROKE_DISP);

  for (let i = 0; i < count; i += 1) {
    _vLocal.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    _vGroup.copy(_vLocal).applyMatrix4(meshToGroup);
    const dSq = _vGroup.distanceToSquared(centerGroup);
    if (dSq >= radiusSq) continue;

    const dist = Math.sqrt(dSq);
    const w = gaussianFalloff(dist, radius);
    if (w <= 0.001) continue;

    if (tool === 'pull') {
      _delta.copy(normalGroup).multiplyScalar(w * dispMag);
    } else if (tool === 'push') {
      _delta.copy(normalGroup).multiplyScalar(-w * dispMag);
    } else {
      // Pinch: draw vertices radially toward center + subtle outward ridge lift
      _delta.subVectors(centerGroup, _vGroup).multiplyScalar(w * strength * 0.42);
      _delta.addScaledVector(normalGroup, w * dispMag * 0.28);
      if (_delta.length() > MAX_STROKE_DISP) {
        _delta.setLength(MAX_STROKE_DISP);
      }
    }

    _vGroup.add(_delta);

    // Guardrail: clamp total cumulative displacement from rest to avoid tearing/inversion
    _restGroup.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).applyMatrix4(meshToGroup);
    _delta.subVectors(_vGroup, _restGroup);
    if (_delta.length() > MAX_TOTAL_DISP) {
      _delta.setLength(MAX_TOTAL_DISP);
      _vGroup.copy(_restGroup).add(_delta);
    }

    _vLocal.copy(_vGroup).applyMatrix4(groupToMesh);
    pos.setXYZ(i, _vLocal.x, _vLocal.y, _vLocal.z);
    modified = true;
  }

  if (modified) {
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }
  return modified;
}

/**
 * Apply a single quantized SculptBrushStroke to all meshes in a mascot group.
 * Returns true if at least one vertex was deformed.
 */
export function applySculptStrokeToGroup(
  group: THREE.Group,
  stroke: SculptBrushStroke,
): boolean {
  cacheRestPositions(group);
  const decoded = decodeSculptStroke(stroke);
  const radius = Math.max(SCULPT_MIN_RADIUS, Math.min(SCULPT_MAX_RADIUS, decoded.radius));
  const strength = Math.max(0.05, Math.min(1, decoded.strength));

  group.updateMatrixWorld(true);
  _invGroupWorld.copy(group.matrixWorld).invert();

  const passes: Array<{ cx: number; cy: number; cz: number; nx: number; ny: number; nz: number }> = [
    {
      cx: decoded.x,
      cy: decoded.y,
      cz: decoded.z,
      nx: decoded.nx,
      ny: decoded.ny,
      nz: decoded.nz,
    },
  ];

  // Mirror across X = 0 plane when mirror symmetry is enabled (avoid double-applying on seam)
  if (decoded.mirror && Math.abs(decoded.x) >= 0.015) {
    passes.push({
      cx: -decoded.x,
      cy: decoded.y,
      cz: decoded.z,
      nx: -decoded.nx,
      ny: decoded.ny,
      nz: decoded.nz,
    });
  }

  let anyModified = false;
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || !mesh.userData.restPositions) return;

    _meshToGroup.multiplyMatrices(_invGroupWorld, mesh.matrixWorld);
    _groupToMesh.copy(_meshToGroup).invert();

    for (const p of passes) {
      _center.set(p.cx, p.cy, p.cz);
      _normal.set(p.nx, p.ny, p.nz).normalize();
      if (
        applySinglePassToMesh(
          mesh,
          decoded.tool,
          _center,
          _normal,
          radius,
          strength,
          _meshToGroup,
          _groupToMesh,
        )
      ) {
        anyModified = true;
      }
    }
  });

  return anyModified;
}

/** Reset a mascot group to rest positions and deterministically replay all v2 brush strokes. */
export function replaySculptStrokesOnGroup(
  group: THREE.Group,
  strokes: readonly SculptBrushStroke[] | undefined,
): void {
  cacheRestPositions(group);
  resetGroupToRestPositions(group);
  if (!strokes || strokes.length === 0) return;
  for (const stroke of strokes) {
    applySculptStrokeToGroup(group, stroke);
  }
}

/** Map UI brush size slider (5..100) to figurine-local radius in [SCULPT_MIN_RADIUS, SCULPT_MAX_RADIUS]. */
export function brushSizePctToRadius(pct: number): number {
  const t = Math.max(0, Math.min(1, (pct - 5) / 95));
  return SCULPT_MIN_RADIUS + t * (SCULPT_MAX_RADIUS - SCULPT_MIN_RADIUS);
}

/** Map UI brush strength slider (5..100) to normalized strength in [0.05, 1.0]. */
export function brushStrengthPctToFactor(pct: number): number {
  const t = Math.max(0, Math.min(1, pct / 100));
  return Math.max(0.05, Math.min(1.0, t));
}
