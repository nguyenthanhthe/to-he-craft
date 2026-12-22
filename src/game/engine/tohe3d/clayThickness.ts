/**
 * Procedural Per-Vertex Clay Thickness Baking (`aThickness`) for 3D Tò He Mascots,
 * Clay Accessories, and Phase 1 Deformable Rice Dough.
 *
 * Encodes normalized clay thickness in `[0.08, 1.0]`:
 *  - Lower values (`~0.10–0.38`) on thin sculpted details: fins, ears, lotus petals,
 *    dragonfly/phoenix wings, comb ridges, ribbons, and tapered cone tips.
 *  - Higher values (`~0.72–1.00`) on solid plump torsos, heads, and core dough mounds.
 *
 * Consumed by the dedicated custom clay shader (`clayShader.ts`) to drive physically
 * believable thickness-weighted subsurface scattering.
 */
import * as THREE from 'three';

export type ClayThicknessRole = 'thin' | 'medium' | 'thick';

const THICKNESS_ATTR_NAME = 'aThickness';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Infer a default semantic thickness role from scaled bounding-box extents when
 * a clay mesh has not been explicitly tagged.
 */
function inferThicknessRole(dx: number, dy: number, dz: number): ClayThicknessRole {
  const sorted = [dx, dy, dz].sort((a, b) => a - b);
  const minExt = sorted[0];
  const maxExt = Math.max(1e-4, sorted[2]);
  const flatness = minExt / maxExt;

  if (minExt < 0.24 || flatness < 0.42) return 'thin';
  if (minExt < 0.56) return 'medium';
  return 'thick';
}

/**
 * Compute deterministic per-vertex `aThickness` values in `[0.08, 1.0]` for a
 * `THREE.BufferGeometry`, accounting for local `mesh.scale`, geometry shape
 * (cone tip tapering, lathe cross-section, ellipsoid edge thinning), and optional role.
 */
export function computeGeometryThickness(
  geometry: THREE.BufferGeometry,
  scale?: THREE.Vector3,
  role?: ClayThicknessRole,
): Float32Array {
  const posAttr = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count === 0) {
    return new Float32Array(0);
  }

  const sx = Math.abs(scale?.x ?? 1);
  const sy = Math.abs(scale?.y ?? 1);
  const sz = Math.abs(scale?.z ?? 1);

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const minX = (bb ? bb.min.x : -0.5) * sx;
  const maxX = (bb ? bb.max.x : 0.5) * sx;
  const minY = (bb ? bb.min.y : -0.5) * sy;
  const maxY = (bb ? bb.max.y : 0.5) * sy;
  const minZ = (bb ? bb.min.z : -0.5) * sz;
  const maxZ = (bb ? bb.max.z : 0.5) * sz;

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  const dx = Math.max(1e-4, maxX - minX);
  const dy = Math.max(1e-4, maxY - minY);
  const dz = Math.max(1e-4, maxZ - minZ);
  const hx = dx * 0.5;
  const hy = dy * 0.5;
  const hz = dz * 0.5;

  const sorted = [dx, dy, dz].sort((a, b) => a - b);
  const minExt = sorted[0];
  const midExt = sorted[1];
  const resolvedRole = role ?? inferThicknessRole(dx, dy, dz);

  // Characteristic part bulk in world-ish units (plump torso ~0.85, thin petal ~0.18)
  const characteristic = minExt * 0.65 + midExt * 0.35;
  let baseBulk = clamp(characteristic / 0.88, 0.14, 1.0);

  // Calibrate ranges per semantic role so thin sculpted features glow distinctly warmer
  // than solid figurine torsos while preserving smooth per-vertex gradients.
  if (resolvedRole === 'thin') {
    baseBulk = clamp(0.14 + baseBulk * 0.30, 0.12, 0.42);
  } else if (resolvedRole === 'medium') {
    baseBulk = clamp(0.34 + baseBulk * 0.40, 0.32, 0.72);
  } else {
    baseBulk = clamp(0.68 + baseBulk * 0.32, 0.70, 1.0);
  }

  const geoType = geometry.type;
  const isCone = geoType === 'ConeGeometry';
  const isLathe = geoType === 'LatheGeometry';
  const isTorusOrTube = geoType === 'TorusGeometry' || geoType === 'TubeGeometry';

  // Identify the index of the thinnest axis (0=x, 1=y, 2=z) for edge-thinning on flat parts
  const thinAxis = dx <= dy && dx <= dz ? 0 : dy <= dz ? 1 : 2;

  const out = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i += 1) {
    const vx = posAttr.getX(i) * sx - cx;
    const vy = posAttr.getY(i) * sy - cy;
    const vz = posAttr.getZ(i) * sz - cz;

    let localFactor = 1.0;

    if (isCone) {
      // ConeGeometry apex sits at +hy (thin tip), base at -hy (thicker root)
      const hFrac = clamp((vy + hy) / dy, 0, 1);
      localFactor = 1.0 - 0.62 * Math.pow(hFrac, 1.15);
    } else if (isLathe) {
      // LatheGeometry (e.g. carp teardrop body): radial cross-section varies strongly with height
      const radial = Math.hypot(vx, vz);
      const maxRadial = Math.max(1e-4, Math.max(hx, hz));
      const rFrac = clamp(radial / maxRadial, 0, 1);
      localFactor = 0.56 + 0.44 * Math.pow(rFrac, 0.75);
    } else if (isTorusOrTube) {
      // Uniform slender cross-section with gentle variation along outer bend
      const radial = Math.hypot(vx, vy, vz);
      const maxR = Math.max(1e-4, Math.hypot(hx, hy, hz));
      localFactor = 0.82 + 0.18 * (1 - clamp(radial / maxR, 0, 1));
    } else {
      // Ellipsoid / sphere / capsule / cylinder: taper thinner toward outer silhouette & tips
      let edgeSq: number;
      if (thinAxis === 0) {
        edgeSq = (vy / hy) ** 2 + (vz / hz) ** 2;
      } else if (thinAxis === 1) {
        edgeSq = (vx / hx) ** 2 + (vz / hz) ** 2;
      } else {
        edgeSq = (vx / hx) ** 2 + (vy / hy) ** 2;
      }
      const edgeFrac = clamp(edgeSq, 0, 1);
      // Thin parts taper strongly toward edges (petals, fins, wings); thick torsos stay fuller
      const taperStrength = resolvedRole === 'thin' ? 0.56 : resolvedRole === 'medium' ? 0.34 : 0.18;
      localFactor = Math.sqrt(Math.max(0.14, 1.0 - taperStrength * edgeFrac));
    }

    out[i] = clamp(baseBulk * localFactor, 0.08, 1.0);
  }

  return out;
}

/**
 * Attach procedural per-vertex `aThickness` attribute to a clay mesh's geometry.
 */
export function attachClayThickness(
  mesh: THREE.Mesh,
  role?: ClayThicknessRole,
): THREE.Mesh {
  const values = computeGeometryThickness(mesh.geometry, mesh.scale, role);
  mesh.geometry.setAttribute(THICKNESS_ATTR_NAME, new THREE.BufferAttribute(values, 1));
  return mesh;
}

/**
 * Ensure every clay mesh inside `root` carries a valid `aThickness` vertex attribute.
 * Preserves any explicitly baked `aThickness` attribute already attached by the builder.
 */
export function ensureClayThicknessOnGroup(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const mat = mesh.material;
    const isClay = Array.isArray(mat)
      ? mat.some((m) => Boolean(m.userData?.isClayShader))
      : Boolean(mat?.userData?.isClayShader);
    if (!isClay) return;
    const existing = mesh.geometry.getAttribute(THICKNESS_ATTR_NAME) as THREE.BufferAttribute | undefined;
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (existing && pos && existing.count === pos.count) return;
    attachClayThickness(mesh);
  });
}

/**
 * Initialize Phase 1 deformable dough `aThickness` (plump core, gently thinner outer rim)
 * and return a copy of the baseline thickness values for real-time kneading deformation.
 */
export function initDoughThickness(geometry: THREE.BufferGeometry): Float32Array {
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const base = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const horizR = Math.hypot(x, z);
    // Core of mound is thick (~0.92); outer pinched skirt thins down to ~0.34
    const rimThin = clamp(1.0 - (horizR / 1.15) * 0.58, 0.34, 0.96);
    const heightBoost = y > 0 ? 0.04 : -0.06;
    base[i] = clamp(rimThin + heightBoost, 0.28, 0.96);
  }
  geometry.setAttribute(THICKNESS_ATTR_NAME, new THREE.BufferAttribute(new Float32Array(base), 1));
  return base;
}

/**
 * Dynamically update Phase 1 dough `aThickness` during fingertip kneading deformation:
 * pressed dent areas become thinner (more translucent), while pushed-out ridges thicken slightly.
 */
export function updateDoughThickness(
  geometry: THREE.BufferGeometry,
  basePos: Float32Array,
  baseThickness: Float32Array,
  dentX: number,
  dentY: number,
  dentStrength: number,
): void {
  const attr = geometry.getAttribute(THICKNESS_ATTR_NAME) as THREE.BufferAttribute | undefined;
  if (!attr) return;
  const count = Math.min(attr.count, baseThickness.length);
  for (let i = 0; i < count; i += 1) {
    const bx = basePos[i * 3];
    const by = basePos[i * 3 + 1];
    const bz = basePos[i * 3 + 2];
    const dist = Math.hypot(bx - dentX * 0.85, bz - dentY * 0.85);
    const dent = dentStrength * Math.exp(-dist * dist * 3.4);
    const bulge = dentStrength * 0.24 * Math.exp(-Math.pow(dist - 0.65, 2) * 3.0);
    const delta = by > 0 ? -dent * 0.46 + bulge * 0.16 : -dent * 0.12;
    attr.setX(i, clamp(baseThickness[i] + delta, 0.12, 1.0));
  }
  attr.needsUpdate = true;
}
