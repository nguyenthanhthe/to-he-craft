/**
 * Tò He Asset Optimizer (Node + sharp)
 * Converts staged RGBA transparent cutouts into multi-width AVIF + WebP in public/art/
 * and generates src/lib/artManifest.json (zero CLS + tiny LQIP blur data URIs).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const STAGE_DIR =
  'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\422b617b-dc61-482c-8940-d64addc2be9c\\scratch\\art_rgba';
const OUT_DIR = path.resolve('public/art');
const MANIFEST_PATH = path.resolve('src/lib/artManifest.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

// Remove legacy unoptimized .jpg files in public/art/ so out/ stays ultra-lean
for (const f of fs.readdirSync(OUT_DIR)) {
  if (f.endsWith('.jpg') || f.endsWith('.png')) {
    fs.unlinkSync(path.join(OUT_DIR, f));
  }
}

const FIGURINES = ['tohe-en', 'tohe-jp', 'tohe-kr', 'tohe-fr', 'tohe-cn', 'tohe-ru'];
const manifest = { figurines: {}, hero: null };

let totalBytes = 0;

for (const slug of FIGURINES) {
  const input = path.join(STAGE_DIR, `${slug}.png`);

  // 512px interactive stage cutout
  const avif512 = path.join(OUT_DIR, `${slug}-512.avif`);
  const webp512 = path.join(OUT_DIR, `${slug}-512.webp`);
  await sharp(input)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .avif({ quality: 68, effort: 5 })
    .toFile(avif512);
  await sharp(input)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(webp512);

  // 160px crisp faculty-chip thumbnail
  const avif160 = path.join(OUT_DIR, `${slug}-160.avif`);
  const webp160 = path.join(OUT_DIR, `${slug}-160.webp`);
  await sharp(input)
    .resize(160, 160, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .avif({ quality: 65, effort: 5 })
    .toFile(avif160);
  await sharp(input)
    .resize(160, 160, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 80, alphaQuality: 90 })
    .toFile(webp160);

  // Tiny 16px LQIP placeholder
  const lqipBuf = await sharp(input)
    .resize(16, 16, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 40 })
    .toBuffer();

  const s512 = fs.statSync(webp512).size;
  const a512 = fs.statSync(avif512).size;
  const s160 = fs.statSync(webp160).size;
  totalBytes += s512 + a512 + s160 + fs.statSync(avif160).size;

  manifest.figurines[slug] = {
    width: 512,
    height: 512,
    avif: `/art/${slug}-512.avif`,
    webp: `/art/${slug}-512.webp`,
    thumbAvif: `/art/${slug}-160.avif`,
    thumbWebp: `/art/${slug}-160.webp`,
    blurDataURL: `data:image/webp;base64,${lqipBuf.toString('base64')}`,
  };
  console.log(`${slug}: 512w avif=${(a512 / 1024).toFixed(1)}KB webp=${(s512 / 1024).toFixed(1)}KB | 160w webp=${(s160 / 1024).toFixed(1)}KB`);
}

// Hero 16:9 Mẹt Tò He banner (1280x720)
const heroInput = path.join(STAGE_DIR, 'tohe-atelier-hero.jpg');
const heroAvif = path.join(OUT_DIR, 'tohe-atelier-hero.avif');
const heroWebp = path.join(OUT_DIR, 'tohe-atelier-hero.webp');
await sharp(heroInput).resize(1280, 720, { fit: 'cover' }).avif({ quality: 65, effort: 5 }).toFile(heroAvif);
await sharp(heroInput).resize(1280, 720, { fit: 'cover' }).webp({ quality: 80 }).toFile(heroWebp);

const heroLqip = await sharp(heroInput).resize(24, 14, { fit: 'cover' }).webp({ quality: 35 }).toBuffer();
const hAvifSz = fs.statSync(heroAvif).size;
const hWebpSz = fs.statSync(heroWebp).size;
totalBytes += hAvifSz + hWebpSz;

manifest.hero = {
  width: 1280,
  height: 720,
  avif: '/art/tohe-atelier-hero.avif',
  webp: '/art/tohe-atelier-hero.webp',
  blurDataURL: `data:image/webp;base64,${heroLqip.toString('base64')}`,
};

fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`hero: avif=${(hAvifSz / 1024).toFixed(1)}KB webp=${(hWebpSz / 1024).toFixed(1)}KB`);
console.log(`TOTAL public/art (both AVIF+WebP variants): ${(totalBytes / 1024).toFixed(1)} KB`);
