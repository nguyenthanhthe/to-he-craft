/**
 * Deterministic 3D Mascot Mesh Vertex Delta Extraction & Application.
 *
 * Traverses a `BuiltMascot3D.group` in exact child order, skipping meshes marked with
 * `userData.clayDeltaExclude` (interchangeable face features), so vertex indices remain
 * 100% deterministic for any `(baseId, meshTopologyVersion)` pair.
 */
import * as THREE from 'three';

/** Return all sculptable meshes in deterministic scene-graph traversal order. */
export function collectMascotSculptMeshes(group: THREE.Group): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj.userData?.clayDeltaExclude) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const pos = mesh.geometry.getAttribute('position');
      if (pos && pos.count > 0) {
        meshes.push(mesh);
      }
    }
  });
  return meshes;
}

/** Total deterministic sculptable vertex count for a mascot group. */
export function countMascotSculptVertices(group: THREE.Group): number {
  const meshes = collectMascotSculptMeshes(group);
  let total = 0;
  for (const mesh of meshes) {
    const pos = mesh.geometry.getAttribute('position');
    if (pos) total += pos.count;
  }
  return total;
}

/**
 * Extract flat `(dx, dy, dz) * vertexCount` displacements between a base mascot group
 * and a sculpted mascot group of matching deterministic topology.
 */
export function extractMascotVertexDeltas(
  baseGroup: THREE.Group,
  sculptedGroup: THREE.Group,
): Float32Array {
  const baseMeshes = collectMascotSculptMeshes(baseGroup);
  const sculptedMeshes = collectMascotSculptMeshes(sculptedGroup);
  if (baseMeshes.length !== sculptedMeshes.length) {
    throw new Error('mesh_topology_mismatch');
  }

  let totalVertices = 0;
  for (let m = 0; m < baseMeshes.length; m += 1) {
    const bp = baseMeshes[m].geometry.getAttribute('position');
    const sp = sculptedMeshes[m].geometry.getAttribute('position');
    if (!bp || !sp || bp.count !== sp.count) {
      throw new Error('mesh_topology_mismatch');
    }
    totalVertices += bp.count;
  }

  const deltas = new Float32Array(totalVertices * 3);
  let offset = 0;
  for (let m = 0; m < baseMeshes.length; m += 1) {
    const bp = baseMeshes[m].geometry.getAttribute('position') as THREE.BufferAttribute;
    const sp = sculptedMeshes[m].geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i += 1) {
      deltas[offset] = sp.getX(i) - bp.getX(i);
      deltas[offset + 1] = sp.getY(i) - bp.getY(i);
      deltas[offset + 2] = sp.getZ(i) - bp.getZ(i);
      offset += 3;
    }
  }
  return deltas;
}

/**
 * Apply vertex displacements to a freshly constructed mascot group.
 * Returns `true` if applied, or `false` (leaving base geometry untouched) if vertex counts
 * or topology versions do not match.
 */
export function applyMascotVertexDeltas(
  group: THREE.Group,
  deltas: Float32Array,
  expectedTopologyVersion?: number,
  actualTopologyVersion?: number,
): boolean {
  if (
    expectedTopologyVersion !== undefined &&
    actualTopologyVersion !== undefined &&
    expectedTopologyVersion !== actualTopologyVersion
  ) {
    return false;
  }

  const meshes = collectMascotSculptMeshes(group);
  let totalVertices = 0;
  for (const mesh of meshes) {
    const pos = mesh.geometry.getAttribute('position');
    if (pos) totalVertices += pos.count;
  }

  if (totalVertices === 0 || deltas.length !== totalVertices * 3) {
    return false;
  }

  let offset = 0;
  for (const mesh of meshes) {
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    let meshModified = false;
    for (let i = 0; i < pos.count; i += 1) {
      const dx = deltas[offset];
      const dy = deltas[offset + 1];
      const dz = deltas[offset + 2];
      offset += 3;
      if (
        Number.isFinite(dx) &&
        Number.isFinite(dy) &&
        Number.isFinite(dz) &&
        (dx !== 0 || dy !== 0 || dz !== 0)
      ) {
        pos.setXYZ(i, pos.getX(i) + dx, pos.getY(i) + dy, pos.getZ(i) + dz);
        meshModified = true;
      }
    }
    if (meshModified) {
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
    }
  }

  return true;
}
