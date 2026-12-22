/**
 * 14 Expanded Vietnamese & Multicultural 3D Clay Headwear & Festival Accessories.
 *
 * Includes traditional Vietnamese headwear & festival props (Khăn Đóng, Nón Quai Thao,
 * Mũ Cánh Chuồn, Mũ Lân, Hào Quang Sen, Vòng Kim Cô, Trống Bỏi, Sáo Trúc) and world
 * cultural headwear (Gat, Kabuto, Sombrero, Nemes, Marigold Garland Crown, Andean Sun
 * Crown), all with baked clay thickness for subsurface scattering.
 */
import * as THREE from 'three';
import type { WorldAccessoryId } from '@/studio/worldCatalog';
import type { ClayMaterialSet } from './clayMaterials';
import { attachClayThickness, ensureClayThicknessOnGroup } from './clayThickness';
import type { MascotSockets } from './accessories3d';

function enableShadows(obj: THREE.Object3D): void {
  ensureClayThicknessOnGroup(obj);
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function buildWorldAccessory3D(
  accId: WorldAccessoryId,
  sockets: MascotSockets,
  mats: ClayMaterialSet,
): THREE.Group | null {
  const root = new THREE.Group();
  root.name = `accessory-${accId}`;
  const [hx, hy, hz] = sockets.headPos;
  const hr = sockets.headRadius;

  if (accId === 'khandong') {
    // Authentic Vietnamese folded pleated royal turban ("Khăn Đóng")
    const turban = new THREE.Group();
    turban.position.set(hx, hy - hr * 0.04, hz - hr * 0.02);
    turban.rotation.x = sockets.headTiltX * 0.6;

    const r = hr * 0.94;
    for (let i = 0; i < 3; i += 1) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(r * (0.98 - i * 0.04), hr * 0.14, 12, 32),
        i === 1 ? mats.accent : mats.crimson,
      );
      band.rotation.x = Math.PI * 0.5;
      band.position.y = i * hr * 0.16;
      attachClayThickness(band, 'medium');
      turban.add(band);
    }
    const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.90, hr * 0.34, 24), mats.crimson);
    crownCap.position.y = hr * 0.16;
    attachClayThickness(crownCap, 'thick');
    turban.add(crownCap);

    // Golden front medallion ("chữ Thọ") + framed rim & diagonal pleat folds
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.22, hr * 0.22, 0.045, 20), mats.gold);
    crest.rotation.x = Math.PI * 0.5;
    crest.position.set(0, hr * 0.20, r * 0.96);
    turban.add(crest);

    const crestRim = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.23, 0.016, 8, 22), mats.gold);
    crestRim.name = 'khandong-crest-rim';
    crestRim.position.set(0, hr * 0.20, r * 0.98);
    turban.add(crestRim);

    for (const side of [-1, 1]) {
      const pleat = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, hr * 0.42, 6, 10), mats.gold);
      pleat.name = 'khandong-pleat';
      pleat.position.set(side * hr * 0.42, hr * 0.18, r * 0.88);
      pleat.rotation.z = side * 0.58;
      turban.add(pleat);
    }

    root.add(turban);
  } else if (accId === 'quaithao') {
    // Traditional Northern Vietnamese Quan Họ flat drum hat ("Nón Quai Thao")
    const hat = new THREE.Group();
    hat.position.set(hx, hy - hr * 0.06, hz - hr * 0.06);
    hat.rotation.x = sockets.headTiltX * 1.1;

    const brimR = hr * 1.72;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(brimR, brimR, hr * 0.24, 36), mats.straw);
    crown.position.y = hr * 0.14;
    hat.add(crown);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(brimR, 0.032, 10, 36), mats.bamboo);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = hr * 0.04;
    hat.add(rim);

    // Concentric woven palm-leaf top rings
    for (const frac of [0.45, 0.78]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(brimR * frac, 0.014, 8, 32), mats.bamboo);
      ring.name = 'quaithao-ring';
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = hr * 0.265;
      hat.add(ring);
    }

    // Crimson silk tassel cords ("quai thao") draping outside both cheeks
    for (const side of [-1, 1]) {
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * hr * 1.10, 0.0, 0.02),
        new THREE.Vector3(side * hr * 1.24, -hr * 0.45, hr * 0.14),
        new THREE.Vector3(side * hr * 1.12, -hr * 0.92, hr * 0.22),
      ]);
      const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 14, 0.024, 8, false), mats.crimson);
      attachClayThickness(cord, 'thin');
      hat.add(cord);

      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), mats.gold);
      bead.name = 'quaithao-bead';
      bead.position.set(side * hr * 1.12, -hr * 0.90, hr * 0.22);
      hat.add(bead);

      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.20, 12), mats.crimson);
      tassel.position.set(side * hr * 1.12, -hr * 1.02, hr * 0.22);
      attachClayThickness(tassel, 'thin');
      hat.add(tassel);
    }

    root.add(hat);
  } else if (accId === 'canhchuon') {
    // Vietnamese scholar / mandarin winged cap ("Mũ Cánh Chuồn")
    const cap = new THREE.Group();
    cap.position.set(hx, hy - hr * 0.05, hz - hr * 0.02);
    cap.rotation.x = sockets.headTiltX * 0.65;

    const dome = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.72, hr * 0.88, hr * 0.58, 24), mats.charcoal);
    dome.position.y = hr * 0.28;
    attachClayThickness(dome, 'thick');
    cap.add(dome);

    const ridge = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.70, 22, 16), mats.charcoal);
    ridge.scale.set(1, 0.45, 1);
    ridge.position.y = hr * 0.56;
    attachClayThickness(ridge, 'medium');
    cap.add(ridge);

    const trim = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.86, 0.022, 8, 28), mats.gold);
    trim.name = 'canhchuon-trim';
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = hr * 0.04;
    cap.add(trim);

    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(hr * 0.16, 0), mats.gold);
    emblem.scale.set(1, 1.1, 0.4);
    emblem.position.set(0, hr * 0.30, hr * 0.84);
    cap.add(emblem);

    // Twin symmetrical horizontal dragonfly wings + gold mounting pins
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.55, 22, 16), mats.charcoal);
      wing.scale.set(1.55, 0.34, 0.16);
      wing.position.set(side * hr * 1.38, hr * 0.28, -hr * 0.12);
      attachClayThickness(wing, 'thin');
      cap.add(wing);

      const wingRim = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.24, 0.015, 8, 20), mats.gold);
      wingRim.scale.set(2.2, 0.52, 0.5);
      wingRim.position.set(side * hr * 1.38, hr * 0.28, -hr * 0.04);
      cap.add(wingRim);

      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), mats.gold);
      pin.name = 'canhchuon-pin';
      pin.position.set(side * hr * 0.86, hr * 0.28, -hr * 0.06);
      cap.add(pin);
    }

    root.add(cap);
  } else if (accId === 'mulan') {
    // Vietnamese Mid-Autumn Lion Dance hood ("Mũ Đầu Lân")
    const hood = new THREE.Group();
    hood.position.set(hx, hy - hr * 0.08, hz - hr * 0.02);
    hood.rotation.x = sockets.headTiltX * 0.6;

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(hr * 1.10, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
      mats.crimson,
    );
    dome.scale.set(1.06, 0.90, 1.02);
    attachClayThickness(dome, 'thick');
    hood.add(dome);

    const furTrim = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.02, hr * 0.14, 12, 30), mats.fur);
    furTrim.rotation.x = Math.PI * 0.5;
    furTrim.position.y = hr * 0.08;
    hood.add(furTrim);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.16, hr * 0.52, 16), mats.gold);
    horn.position.set(0, hr * 0.92, hr * 0.24);
    horn.rotation.x = 0.28;
    hood.add(horn);

    // Sculpted festive lion forehead pom & golden brows
    const pomNose = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.14, 12, 10), mats.gold);
    pomNose.name = 'mulan-pom';
    pomNose.position.set(0, hr * 0.42, hr * 0.98);
    hood.add(pomNose);

    for (const side of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(hr * 0.07, hr * 0.26, 6, 10), mats.gold);
      brow.name = 'mulan-brow';
      brow.rotation.z = Math.PI * 0.5 - side * 0.24;
      brow.position.set(side * hr * 0.42, hr * 0.54, hr * 0.88);
      hood.add(brow);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.22, 16, 14), mats.crimson);
      ear.position.set(side * hr * 0.88, hr * 0.66, hr * 0.06);
      attachClayThickness(ear, 'thin');
      hood.add(ear);

      const pom = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.12, 12, 10), mats.gold);
      pom.position.set(side * hr * 0.88, hr * 0.66, hr * 0.22);
      hood.add(pom);
    }

    root.add(hood);
  } else if (accId === 'lotushalo') {
    // Radiant Vietnamese Lotus Aura Halo ("Hào Quang Sen") framing behind the head
    const halo = new THREE.Group();
    halo.position.set(hx, hy - hr * 0.14, hz - hr * 0.62);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.38, 0.036, 12, 36), mats.gold);
    halo.add(ring);

    for (let i = 0; i < 7; i += 1) {
      const ang = -Math.PI * 0.68 + (i / 6) * Math.PI * 1.36;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.26, 20, 16), i % 2 === 0 ? mats.crimson : mats.blush);
      petal.scale.set(0.62, 1.38, 0.28);
      petal.position.set(Math.sin(ang) * hr * 1.48, Math.cos(ang) * hr * 1.48, 0);
      petal.rotation.z = -ang;
      attachClayThickness(petal, 'thin');
      halo.add(petal);

      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, hr * 0.42, 8), mats.gold);
      ray.name = 'lotushalo-ray';
      ray.position.set(Math.sin(ang) * hr * 1.12, Math.cos(ang) * hr * 1.12, -0.02);
      ray.rotation.z = -ang;
      halo.add(ray);

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.gold);
      pearl.name = 'lotushalo-pearl';
      pearl.position.set(Math.sin(ang) * hr * 1.38, Math.cos(ang) * hr * 1.38, 0.04);
      halo.add(pearl);
    }

    root.add(halo);
  } else if (accId === 'gat') {
    // Korean Joseon wide-brimmed cylindrical scholar hat ("Mũ Gat")
    const gat = new THREE.Group();
    gat.position.set(hx, hy - hr * 0.04, hz - hr * 0.03);
    gat.rotation.x = sockets.headTiltX * 0.85;

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.65, hr * 1.70, 0.035, 36), mats.charcoal);
    brim.position.y = hr * 0.06;
    attachClayThickness(brim, 'thin');
    gat.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.64, hr * 0.72, hr * 0.92, 24), mats.charcoal);
    crown.position.y = hr * 0.50;
    attachClayThickness(crown, 'medium');
    gat.add(crown);

    const topRim = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.64, 0.018, 8, 24), mats.gold);
    topRim.name = 'gat-top-rim';
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = hr * 0.95;
    gat.add(topRim);

    const band = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.72, 0.022, 10, 28), mats.gold);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = hr * 0.12;
    gat.add(band);

    // Amber bead chin strap (gaskkeun) + crimson silk tassel
    for (const side of [-1, 1]) {
      for (let b = 0; b < 4; b += 1) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.gold);
        bead.position.set(side * (hr * 0.76 - b * hr * 0.14), -b * hr * 0.16, hr * 0.22 + b * hr * 0.06);
        gat.add(bead);
      }
    }
    const gatTassel = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.16, 10), mats.crimson);
    gatTassel.name = 'gat-tassel';
    gatTassel.position.set(0, -hr * 0.74, hr * 0.44);
    attachClayThickness(gatTassel, 'thin');
    gat.add(gatTassel);

    root.add(gat);
  } else if (accId === 'kabuto') {
    // Japanese Samurai Kabuto helmet with sweeping golden crescent kuwagata
    const kabuto = new THREE.Group();
    kabuto.position.set(hx, hy - hr * 0.08, hz - hr * 0.02);
    kabuto.rotation.x = sockets.headTiltX * 0.6;

    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(hr * 1.06, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.60),
      mats.navy,
    );
    bowl.scale.set(1.04, 0.88, 1.04);
    attachClayThickness(bowl, 'thick');
    kabuto.add(bowl);

    // Layered flared neck guard (shikoro) wrapping back & sides
    const shikoro = new THREE.Mesh(
      new THREE.CylinderGeometry(hr * 1.04, hr * 1.32, hr * 0.36, 24, 1, true, Math.PI * 0.35, Math.PI * 1.30),
      mats.navy,
    );
    shikoro.position.y = -hr * 0.08;
    attachClayThickness(shikoro, 'thin');
    kabuto.add(shikoro);

    // Golden front visor brim (mabizashi) & crest rivet
    const mabizashi = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.98, 0.028, 8, 24, Math.PI * 0.72), mats.gold);
    mabizashi.name = 'kabuto-mabizashi';
    mabizashi.rotation.x = Math.PI * 0.5;
    mabizashi.rotation.z = Math.PI * 0.14;
    mabizashi.position.set(0, hr * 0.14, hr * 0.12);
    kabuto.add(mabizashi);

    // Golden crescent horns (kuwagata)
    for (const side of [-1, 1]) {
      const crestCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, hr * 0.42, hr * 0.94),
        new THREE.Vector3(side * hr * 0.56, hr * 0.76, hr * 0.86),
        new THREE.Vector3(side * hr * 0.86, hr * 1.34, hr * 0.64),
      ]);
      const crest = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 14, 0.036, 8, false), mats.gold);
      kabuto.add(crest);
    }

    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.16, hr * 0.16, 0.04, 18), mats.crimson);
    sunDisc.rotation.x = Math.PI * 0.5;
    sunDisc.position.set(0, hr * 0.44, hr * 0.98);
    attachClayThickness(sunDisc, 'thin');
    kabuto.add(sunDisc);

    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), mats.gold);
    rivet.name = 'kabuto-rivet';
    rivet.position.set(0, hr * 0.44, hr * 1.02);
    kabuto.add(rivet);

    root.add(kabuto);
  } else if (accId === 'sombrero') {
    // Mexican Fiesta Sombrero with high crown, upturned wide brim & golden pom-poms
    const hat = new THREE.Group();
    hat.position.set(hx, hy - hr * 0.06, hz - hr * 0.04);
    hat.rotation.x = sockets.headTiltX * 0.9;

    const brimR = hr * 1.78;
    const brimProfile = [
      new THREE.Vector2(hr * 0.68, 0.0),
      new THREE.Vector2(brimR * 0.76, -hr * 0.04),
      new THREE.Vector2(brimR, hr * 0.16),
      new THREE.Vector2(brimR * 0.96, hr * 0.22),
      new THREE.Vector2(hr * 0.66, hr * 0.06),
    ];
    const brim = new THREE.Mesh(new THREE.LatheGeometry(brimProfile, 36), mats.straw);
    hat.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.46, hr * 0.76, hr * 0.96, 24), mats.straw);
    crown.position.y = hr * 0.48;
    hat.add(crown);

    const band = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.74, 0.045, 10, 28), mats.crimson);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = hr * 0.12;
    attachClayThickness(band, 'thin');
    hat.add(band);

    const crownCord = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.62, 0.022, 8, 24), mats.gold);
    crownCord.name = 'sombrero-cord';
    crownCord.rotation.x = Math.PI * 0.5;
    crownCord.position.y = hr * 0.42;
    hat.add(crownCord);

    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), i % 2 === 0 ? mats.gold : mats.crimson);
      pom.position.set(Math.cos(a) * brimR * 0.96, hr * 0.10, Math.sin(a) * brimR * 0.96);
      attachClayThickness(pom, 'thin');
      hat.add(pom);

      const stitch = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.gold);
      stitch.name = 'sombrero-stitch';
      stitch.position.set(Math.cos(a + 0.26) * brimR * 0.72, hr * 0.03, Math.sin(a + 0.26) * brimR * 0.72);
      hat.add(stitch);
    }

    root.add(hat);
  } else if (accId === 'nemes') {
    // Egyptian Pharaoh Nemes striped royal headcloth with uraeus crest
    const nemes = new THREE.Group();
    nemes.position.set(hx, hy - hr * 0.10, hz - hr * 0.02);
    nemes.rotation.x = sockets.headTiltX * 0.55;

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(hr * 1.06, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      mats.navy,
    );
    dome.scale.set(1.06, 0.84, 1.02);
    attachClayThickness(dome, 'thick');
    nemes.add(dome);

    const browBand = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.02, 0.045, 10, 30), mats.gold);
    browBand.rotation.x = Math.PI * 0.5;
    browBand.position.y = hr * 0.12;
    nemes.add(browBand);

    // Flaring side lappets with alternating navy & gold bands
    for (const side of [-1, 1]) {
      const lappet = new THREE.Mesh(new THREE.CapsuleGeometry(hr * 0.22, hr * 0.72, 10, 16), mats.navy);
      lappet.scale.set(0.68, 1, 0.95);
      lappet.position.set(side * hr * 1.08, -hr * 0.24, hr * 0.04);
      lappet.rotation.z = side * 0.18;
      attachClayThickness(lappet, 'medium');
      nemes.add(lappet);

      for (const gy of [-0.04, -0.26, -0.48]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.30, 0.04, hr * 0.42), mats.gold);
        stripe.position.set(side * hr * 1.08, hr * gy, hr * 0.04);
        nemes.add(stripe);
      }
    }

    const uraeus = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.15, 14, 12), mats.gold);
    uraeus.scale.set(0.75, 1.35, 0.65);
    uraeus.position.set(0, hr * 0.34, hr * 0.98);
    nemes.add(uraeus);

    const cobraHood = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.14, 0.022, 8, 18), mats.gold);
    cobraHood.name = 'nemes-cobra-hood';
    cobraHood.scale.set(1.1, 1.35, 0.6);
    cobraHood.position.set(0, hr * 0.34, hr * 0.95);
    nemes.add(cobraHood);

    const tailQueue = new THREE.Mesh(new THREE.CapsuleGeometry(hr * 0.16, hr * 0.62, 8, 14), mats.navy);
    tailQueue.name = 'nemes-tail';
    tailQueue.position.set(0, -hr * 0.28, -hr * 0.92);
    tailQueue.rotation.x = 0.22;
    attachClayThickness(tailQueue, 'medium');
    nemes.add(tailQueue);

    root.add(nemes);
  } else if (accId === 'marigold') {
    // Festive Indian Marigold floral garland crown ("Vòng Hoa Cúc Vạn Thọ")
    const garland = new THREE.Group();
    garland.position.set(hx, hy - hr * 0.04, hz);
    garland.rotation.x = sockets.headTiltX * 0.7;

    const ringR = hr * 0.94;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(hr * 0.20, 16, 14),
        i % 2 === 0 ? mats.accent : mats.crimson,
      );
      bloom.scale.set(1.0, 0.85, 1.0);
      bloom.position.set(Math.cos(a) * ringR, hr * 0.10, Math.sin(a) * ringR);
      attachClayThickness(bloom, 'thin');
      garland.add(bloom);

      const stamen = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.075, 10, 8), mats.gold);
      stamen.name = 'marigold-stamen';
      stamen.position.set(Math.cos(a) * (ringR * 1.08), hr * 0.14, Math.sin(a) * (ringR * 1.08));
      garland.add(stamen);

      const leaf = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.13, 12, 10), mats.jade);
      leaf.scale.set(1.3, 0.45, 0.7);
      leaf.position.set(Math.cos(a + 0.3) * (ringR * 1.06), hr * 0.02, Math.sin(a + 0.3) * (ringR * 1.06));
      leaf.rotation.y = -(a + 0.3);
      attachClayThickness(leaf, 'thin');
      garland.add(leaf);
    }

    for (const side of [-1, 1]) {
      const ribbon = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, hr * 0.48, 6, 10), mats.crimson);
      ribbon.name = 'marigold-ribbon';
      ribbon.position.set(side * hr * 0.24, -hr * 0.28, -ringR * 0.96);
      ribbon.rotation.z = side * 0.18;
      attachClayThickness(ribbon, 'thin');
      garland.add(ribbon);
    }

    root.add(garland);
  } else if (accId === 'kimco') {
    // Iconic Monkey King curled golden headband ("Vòng Kim Cô")
    const circlet = new THREE.Group();
    circlet.position.set(hx, hy - hr * 0.08, hz);
    circlet.rotation.x = sockets.headTiltX * 0.65;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.96, 0.048, 12, 34), mats.gold);
    ring.rotation.x = Math.PI * 0.5;
    circlet.add(ring);

    // Symmetrical forehead spiral curls
    for (const side of [-1, 1]) {
      const curl = new THREE.Mesh(new THREE.TorusGeometry(hr * 0.22, 0.042, 10, 22, Math.PI * 1.45), mats.gold);
      curl.position.set(side * hr * 0.24, hr * 0.16, hr * 0.94);
      curl.rotation.z = side * 0.45;
      circlet.add(curl);

      // Twin phoenix-feather crest plumes sweeping behind the circlet
      const plumeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * hr * 0.20, hr * 0.12, -hr * 0.72),
        new THREE.Vector3(side * hr * 0.58, hr * 0.78, -hr * 0.96),
        new THREE.Vector3(side * hr * 0.88, hr * 1.24, -hr * 0.80),
      ]);
      const plume = new THREE.Mesh(new THREE.TubeGeometry(plumeCurve, 12, 0.026, 8, false), mats.crimson);
      plume.name = 'kimco-plume';
      attachClayThickness(plume, 'thin');
      circlet.add(plume);
    }

    const gem = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.14, 16, 14), mats.crimson);
    gem.position.set(0, hr * 0.14, hr * 0.99);
    attachClayThickness(gem, 'thin');
    circlet.add(gem);

    root.add(circlet);
  } else if (accId === 'drum') {
    // Traditional Vietnamese festival rattle drum ("Trống Bỏi") mounted beside the figurine
    const drum = new THREE.Group();
    const [fx, fy, fz] = sockets.fanPos;
    drum.position.set(fx, fy + 0.06, fz + 0.04);
    drum.rotation.set(0.08, sockets.fanRot[1], sockets.fanRot[2] * 0.6);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.72, 12), mats.bamboo);
    handle.position.y = -0.26;
    drum.add(handle);

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.15, 26), mats.crimson);
    shell.rotation.x = Math.PI * 0.5;
    shell.position.y = 0.16;
    attachClayThickness(shell, 'medium');
    drum.add(shell);

    const headFace = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.165, 24), mats.cream);
    headFace.rotation.x = Math.PI * 0.5;
    headFace.position.y = 0.16;
    attachClayThickness(headFace, 'thin');
    drum.add(headFace);

    const centerDot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.175, 18), mats.crimson);
    centerDot.name = 'drum-center';
    centerDot.rotation.x = Math.PI * 0.5;
    centerDot.position.y = 0.16;
    attachClayThickness(centerDot, 'thin');
    drum.add(centerDot);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 10, 26), mats.gold);
    rim.position.set(0, 0.16, 0.075);
    drum.add(rim);

    for (const side of [-1, 1]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), mats.gold);
      cord.name = 'drum-cord';
      cord.position.set(side * 0.27, 0.09, 0);
      cord.rotation.z = side * 0.35;
      drum.add(cord);

      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), mats.accent);
      bead.position.set(side * 0.31, 0.02, 0);
      attachClayThickness(bead, 'thin');
      drum.add(bead);
    }

    root.add(drum);
  } else if (accId === 'flute') {
    // Pastoral Vietnamese bamboo flute ("Sáo Trúc") with crimson silk tassel
    const flute = new THREE.Group();
    const [fx, fy, fz] = sockets.fanPos;
    flute.position.set(fx * 0.92, fy + 0.04, fz + 0.12);
    flute.rotation.set(0.12, -0.18, 0.42);

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.05, 16), mats.bamboo);
    tube.rotation.z = Math.PI * 0.5;
    flute.add(tube);

    // Authentic bamboo node rings & embouchure rim
    for (const nx of [-0.36, 0.34]) {
      const node = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.010, 8, 18), mats.gold);
      node.name = 'flute-node';
      node.rotation.y = Math.PI * 0.5;
      node.position.x = nx;
      flute.add(node);
    }
    const embouchure = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.006, 8, 14), mats.gold);
    embouchure.name = 'flute-embouchure';
    embouchure.rotation.x = Math.PI * 0.5;
    embouchure.position.set(-0.42, 0.042, 0.01);
    flute.add(embouchure);

    for (let i = -2; i <= 2; i += 1) {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 10), mats.charcoal);
      hole.position.set(i * 0.13, 0.036, 0.01);
      flute.add(hole);
    }

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), mats.crimson);
    knot.position.set(0.46, -0.05, 0);
    attachClayThickness(knot, 'thin');
    flute.add(knot);

    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 12), mats.crimson);
    tassel.position.set(0.46, -0.20, 0);
    attachClayThickness(tassel, 'thin');
    flute.add(tassel);

    root.add(flute);
  } else if (accId === 'feathered') {
    // Andean Inti Raymi golden sun crown with radiant festival plumes
    const crown = new THREE.Group();
    crown.position.set(hx, hy - hr * 0.04, hz);
    crown.rotation.x = sockets.headTiltX * 0.7;

    const band = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.94, hr * 0.96, hr * 0.28, 28), mats.gold);
    band.position.y = hr * 0.12;
    crown.add(band);

    const plumeMats = [mats.crimson, mats.accent, mats.jade, mats.navy, mats.crimson, mats.accent, mats.jade];
    for (let i = 0; i < plumeMats.length; i += 1) {
      const t = (i / (plumeMats.length - 1)) - 0.5;
      const angle = t * Math.PI * 0.78;
      const plume = new THREE.Mesh(new THREE.CapsuleGeometry(hr * 0.10, hr * 0.54, 10, 14), plumeMats[i]);
      plume.scale.set(0.85, 1.0, 0.38);
      plume.position.set(Math.sin(angle) * hr * 0.82, hr * (0.48 - Math.abs(t) * 0.18), -hr * 0.12 + Math.cos(angle) * hr * 0.18);
      plume.rotation.z = -angle * 0.65;
      attachClayThickness(plume, 'thin');
      crown.add(plume);

      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.024, hr * 0.24, 8), mats.gold);
      ray.name = 'feathered-ray';
      ray.position.set(Math.sin(angle) * hr * 0.96, hr * 0.32, Math.cos(angle) * hr * 0.22);
      ray.rotation.z = -angle * 0.7;
      crown.add(ray);
    }

    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.22, hr * 0.22, 0.045, 18), mats.gold);
    sunDisc.rotation.x = Math.PI * 0.5;
    sunDisc.position.set(0, hr * 0.16, hr * 0.96);
    crown.add(sunDisc);

    const centerGem = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.10, 12, 10), mats.jade);
    centerGem.name = 'feathered-gem';
    centerGem.position.set(0, hr * 0.16, hr * 1.00);
    attachClayThickness(centerGem, 'thin');
    crown.add(centerGem);

    root.add(crown);
  }

  enableShadows(root);
  return root;
}
