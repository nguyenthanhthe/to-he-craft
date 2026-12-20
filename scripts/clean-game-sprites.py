#!/usr/bin/env python3
"""
Studio sprite re-matting + silhouette measurement for Tò He Craft game art.

Cleans every cutout sprite in `public/game-art/` IN PLACE:
  * `clay-*.webp` (10 mascots + raw dough), `acc-*.webp` (6 props), `guest-*.webp` (7 portraits).

Pipeline per sprite (PIL + numpy + cv2):
  1. Exterior halo matting: geodesic flood-fill from the transparent exterior through neutral
     (low-chroma) grey/white "studio paper" pixels -> removes cast-shadow plates and white
     fringes left by the old crude flood-fill. Distance-capped per sprite family so warm ivory
     rice-dough highlights (which are never neutral) stay 100% protected.
  2. Enclosed-hole punch (opt-in per sprite, e.g. folding-fan ribs): interior islands of pure
     neutral paper white are removed.
  3. Speck cleanup: detached alpha islands smaller than `MIN_ISLAND_PX` are dropped.
  4. Smooth premultiplied anti-aliasing: a 0.75px Gaussian is applied to the alpha edge band
     only (premultiplied blur so colours never pick up dark/white fringes).
  5. HSV despill: edge-band pixels that are brighter / less saturated than the clay interior are
     re-coloured toward a normalised interior colour field (white-spill + grey-spill removal).
     Fully transparent pixels receive the bled interior colour so bilinear sampling and lossy
     WebP coding never leak paper white into the silhouette.

Idempotent: cleaned files carry an XMP marker and are skipped on re-runs unless `--force`
(use `--src <dir>` to re-clean from pristine originals).

Also prints exact pixel-normalised silhouette measurements for every `clay-*` mascot and every
`acc-*` prop, and optionally writes them to JSON (`--report path.json`) for anchor calibration.

Usage:
  python scripts/clean-game-sprites.py [--src DIR] [--force] [--report out.json] [--dry-run]
"""

from __future__ import annotations

import argparse
import io
import json
import sys
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "public" / "game-art"
MARKER = "tohe-studio-matte-v1"
MIN_ISLAND_PX = 24

MASCOTS = ["carp", "lotus", "dragon", "cat", "dragonfly", "rabbit", "phoenix", "buffalo", "teu", "monkey"]
ACCESSORIES = ["nonla", "hanbok", "sensu", "beret", "lantern", "ushanka"]
HATS = {"nonla", "hanbok", "beret", "ushanka"}
GUESTS = ["en", "kr", "jp", "fr", "cn", "ru", "vi"]


@dataclass(frozen=True)
class MatteConfig:
    # Max geodesic distance (px) the exterior neutral flood may travel into the old alpha.
    max_flood_px: int
    # Neutral-paper classification thresholds.
    max_chroma: int
    min_lum: int
    max_lum: int
    # Punch enclosed neutral islands (paper visible through gaps, e.g. fan ribs).
    punch_holes: bool = False
    hole_max_chroma: int = 9
    hole_min_lum: int = 200
    hole_min_area: int = 12


# Clay mascots / props: only grey cast-shadow fringe (never bright ivory highlights or pearls).
CLAY_CFG = MatteConfig(max_flood_px=3, max_chroma=10, min_lum=105, max_lum=232)
# Raw dough: large grey shadow plate under dough + skewer must go entirely.
DOUGH_CFG = MatteConfig(
    max_flood_px=10_000, max_chroma=11, min_lum=96, max_lum=246,
    punch_holes=True, hole_max_chroma=9, hole_min_lum=150, hole_min_area=20,
)
# Folding fan: white paper visible between bamboo ribs.
SENSU_CFG = MatteConfig(
    max_flood_px=3, max_chroma=10, min_lum=105, max_lum=232,
    punch_holes=True, hole_max_chroma=12, hole_min_lum=196, hole_min_area=10,
)
# Gouache guest portraits: white shirts/stripes touch the silhouette -> fringe-only, very tight.
GUEST_CFG = MatteConfig(max_flood_px=2, max_chroma=9, min_lum=150, max_lum=236)


def config_for(stem: str) -> MatteConfig:
    if stem == "clay-raw-dough":
        return DOUGH_CFG
    if stem == "acc-sensu":
        return SENSU_CFG
    if stem.startswith("guest-"):
        return GUEST_CFG
    return CLAY_CFG


def luminance(rgb: np.ndarray) -> np.ndarray:
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def chroma(rgb: np.ndarray) -> np.ndarray:
    return rgb.max(axis=-1) - rgb.min(axis=-1)


def geodesic_flood(seed: np.ndarray, passable: np.ndarray, max_steps: int) -> np.ndarray:
    """4-connected flood from `seed` through `passable`, limited to `max_steps` dilation rings."""
    kernel = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))
    if max_steps >= 10_000:
        # Unbounded: connected components touching the seed.
        both = (seed | passable).astype(np.uint8)
        _, labels = cv2.connectedComponents(both, connectivity=4)
        seed_labels = np.unique(labels[seed])
        seed_labels = seed_labels[seed_labels != 0]
        return np.isin(labels, seed_labels) & passable & ~seed
    reached = seed.copy()
    for _ in range(max_steps):
        grown = cv2.dilate(reached.astype(np.uint8), kernel).astype(bool) & (passable | reached)
        if np.array_equal(grown, reached):
            break
        reached = grown
    return reached & ~seed


def normalized_color_field(rgb: np.ndarray, weight: np.ndarray, sigma: float) -> np.ndarray:
    """Weighted Gaussian colour propagation (normalised convolution) -> smooth interior colour."""
    w = weight.astype(np.float32)
    num = cv2.GaussianBlur(rgb * w[..., None], (0, 0), sigma)
    den = cv2.GaussianBlur(w, (0, 0), sigma)[..., None]
    return num / np.maximum(den, 1e-4)


def bleed_fill(rgb: np.ndarray, valid: np.ndarray) -> np.ndarray:
    """Fill invalid pixels with the colour of the nearest-ish valid pixels via multi-scale field."""
    out = rgb.copy()
    remaining = ~valid
    for sigma in (2.0, 6.0, 18.0, 54.0):
        field = normalized_color_field(rgb, valid, sigma)
        den = cv2.GaussianBlur(valid.astype(np.float32), (0, 0), sigma)
        ok = remaining & (den > 1e-3)
        out[ok] = field[ok]
        remaining &= ~ok
        if not remaining.any():
            break
    return out


def matte_sprite(img: Image.Image, cfg: MatteConfig) -> tuple[Image.Image, dict]:
    arr = np.asarray(img.convert("RGBA")).astype(np.float32)
    rgb = arr[..., :3]
    alpha = arr[..., 3]
    h, w = alpha.shape

    lum = luminance(rgb)
    chr_ = chroma(rgb)
    exterior = alpha < 10

    # 1. Exterior neutral halo flood (grey cast-shadow plates + paper-white fringe)
    neutral = (chr_ <= cfg.max_chroma) & (lum >= cfg.min_lum) & (lum <= cfg.max_lum) & ~exterior
    halo = geodesic_flood(exterior, neutral, cfg.max_flood_px)

    # 2. Optional enclosed paper-hole punch
    holes = np.zeros_like(halo)
    if cfg.punch_holes:
        paper = (chr_ <= cfg.hole_max_chroma) & (lum >= cfg.hole_min_lum) & ~exterior & ~halo
        n, labels, stats, _ = cv2.connectedComponentsWithStats(paper.astype(np.uint8), connectivity=4)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] >= cfg.hole_min_area:
                holes |= labels == i

    keep = ~(exterior | halo | holes)

    # 3. Drop detached specks (keep any island >= MIN_ISLAND_PX)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(keep.astype(np.uint8), connectivity=8)
    specks = np.zeros_like(keep)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < MIN_ISLAND_PX:
            specks |= labels == i
    keep &= ~specks

    # Base alpha: original alpha inside kept region, zero elsewhere
    base_a = np.where(keep, alpha, 0.0) / 255.0

    # 4. Smooth premultiplied anti-aliasing restricted to the silhouette edge band
    hard = (base_a > 0.5).astype(np.uint8)
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    band = (cv2.dilate(hard, k3, iterations=2) - cv2.erode(hard, k3, iterations=2)).astype(bool)
    blurred_a = cv2.GaussianBlur(base_a.astype(np.float32), (0, 0), 0.75)
    new_a = np.where(band, np.clip(blurred_a, 0.0, 1.0), base_a)
    # Never grow alpha beyond one pixel into removed halo/exterior (premultiplied-safe)
    grow_limit = cv2.dilate(keep.astype(np.uint8), k3, iterations=1).astype(bool)
    new_a = np.where(grow_limit, new_a, 0.0)
    # Interior stays exactly as authored
    core = cv2.erode(hard, k3, iterations=3).astype(bool)
    new_a = np.where(core, base_a, new_a)

    # 5. HSV despill toward the interior colour field
    interior = core & (base_a > 0.98)
    if interior.sum() < 50:
        interior = base_a > 0.9
    field = normalized_color_field(rgb, interior, 2.2)
    den = cv2.GaussianBlur(interior.astype(np.float32), (0, 0), 2.2)
    field = np.where((den > 1e-3)[..., None], field, rgb)

    in_lum = luminance(field)
    in_chr = chroma(field)
    white_spill = np.clip((lum - in_lum - 4.0) / 28.0, 0.0, 1.0)
    grey_spill = np.clip((in_chr - chr_ - 6.0) / 22.0, 0.0, 1.0) * (lum > 60)
    spill = np.maximum(white_spill, grey_spill)
    edge = band & ~core
    spill = np.where(edge, spill, 0.0)
    # Keep authored luminance detail, swap the hue/saturation toward the interior field
    target = field * np.clip(lum / np.maximum(in_lum, 1.0), 0.7, 1.05)[..., None]
    target = np.where((white_spill > 0)[..., None], field, target)
    out_rgb = rgb * (1.0 - spill[..., None]) + target * spill[..., None]

    # Premultiplied-safe colour bleed into fully transparent pixels
    visible = new_a > 0.02
    out_rgb = bleed_fill(out_rgb, visible & (core | (spill < 0.5)) | (visible & ~edge))
    out_rgb = np.clip(out_rgb, 0, 255)

    out = np.dstack([out_rgb, np.clip(new_a * 255.0, 0, 255)]).round().astype(np.uint8)
    report = {
        "halo_px": int(halo.sum()),
        "hole_px": int(holes.sum()),
        "speck_px": int(specks.sum()),
        "despilled_px": int((spill > 0.05).sum()),
        "opaque_before": float((alpha > 128).mean()),
        "opaque_after": float((out[..., 3] > 128).mean()),
    }
    return Image.fromarray(out, "RGBA"), report


# ----------------------------------------------------------------------------- measurements


def row_extent(mask_row: np.ndarray) -> tuple[int, int] | None:
    xs = np.flatnonzero(mask_row)
    if xs.size == 0:
        return None
    return int(xs[0]), int(xs[-1])


def detect_eyes(rgb: np.ndarray, solid: np.ndarray, y_lim: float) -> list[tuple[float, float]]:
    """Find dark pupil blobs (black dough beads) in the upper figure -> normalised centroids."""
    h, w = solid.shape
    lum = luminance(rgb)
    dark = (lum < 70) & solid
    dark[int(h * y_lim):, :] = False
    n, _, stats, cents = cv2.connectedComponentsWithStats(dark.astype(np.uint8), connectivity=8)
    blobs = []
    for i in range(1, n):
        area = stats[i, cv2.CC_STAT_AREA]
        bw, bh = stats[i, cv2.CC_STAT_WIDTH], stats[i, cv2.CC_STAT_HEIGHT]
        if 4 <= area <= 500 and 0.4 <= bw / max(1, bh) <= 2.5:
            blobs.append((float(cents[i][0] / w), float(cents[i][1] / h), int(area)))
    if not blobs:
        return []
    blobs.sort(key=lambda b: b[1])
    top_y = blobs[0][1]
    eyes = [b for b in blobs if b[1] - top_y < 0.035][:2]
    return [(round(x, 4), round(y, 4)) for x, y, _ in eyes]


def measure_clay(img: Image.Image) -> dict:
    arr = np.asarray(img.convert("RGBA")).astype(np.float32)
    a = arr[..., 3]
    h, w = a.shape
    solid = a > 128
    rows = np.flatnonzero(solid.sum(axis=1) >= 3)
    cols = np.flatnonzero(solid.sum(axis=0) >= 3)
    y_top, y_bot = rows[0] / h, rows[-1] / h
    x_l, x_r = cols[0] / w, cols[-1] / w

    def span_at(yf: float) -> tuple[float, float, float]:
        ext = row_extent(solid[min(h - 1, int(round(yf * h)))])
        if ext is None:
            return (0.5, 0.5, 0.0)
        return (ext[0] / w, ext[1] / w, (ext[1] - ext[0]) / w)

    cl, cr, cw = span_at(y_top + 0.06)
    fl, fr, _ = span_at(0.42)
    eyes = detect_eyes(arr[..., :3], solid, 0.62)
    eye_y = float(np.mean([e[1] for e in eyes])) if eyes else y_top + 0.16
    hl, hr, hw = span_at(eye_y)
    # Face band: brow ridge (~0.045 above pupils) to chin/mouth (~0.085 below)
    face_top = max(y_top, eye_y - 0.05)
    face_bot = eye_y + 0.085
    # Right/left flank silhouette per row (for accessory clearance)
    prof_l, prof_r = [], []
    for i in range(20):
        yf = 0.05 + i * 0.045
        l, r, _ = span_at(yf)
        prof_l.append(round(l, 4))
        prof_r.append(round(r, 4))
    return {
        "bbox": [round(float(x_l), 4), round(float(y_top), 4), round(float(x_r), 4), round(float(y_bot), 4)],
        "y_top": round(float(y_top), 4),
        "crown_y": round(float(y_top) + 0.06, 4),
        "crown_l": round(cl, 4),
        "crown_r": round(cr, 4),
        "crown_w": round(cw, 4),
        "eyes": eyes,
        "eye_y": round(eye_y, 4),
        "head_l": round(hl, 4),
        "head_r": round(hr, 4),
        "head_w": round(hw, 4),
        "face_band": [round(face_top, 4), round(face_bot, 4)],
        "flank_y": 0.42,
        "flank_l": round(fl, 4),
        "flank_r": round(fr, 4),
        "profile_y0": 0.05,
        "profile_dy": 0.045,
        "profile_l": prof_l,
        "profile_r": prof_r,
    }


def measure_acc(img: Image.Image, is_hat: bool) -> dict:
    arr = np.asarray(img.convert("RGBA")).astype(np.float32)
    a = arr[..., 3]
    h, w = a.shape
    solid = a > 128
    rows = np.flatnonzero(solid.sum(axis=1) >= 2)
    cols = np.flatnonzero(solid.sum(axis=0) >= 2)
    y_top, y_bot = rows[0] / h, rows[-1] / h
    x_l, x_r = cols[0] / w, cols[-1] / w
    widths = solid.sum(axis=1) / w
    out = {
        "bbox": [round(float(x_l), 4), round(float(y_top), 4), round(float(x_r), 4), round(float(y_bot), 4)],
        "center_x": round(float(x_l + x_r) / 2, 4),
        "width": round(float(x_r - x_l), 4),
        "height": round(float(y_bot - y_top), 4),
    }
    if is_hat:
        lo = int(rows[0] + (rows[-1] - rows[0]) * 0.55)
        widest = lo + int(np.argmax(widths[lo : rows[-1] + 1]))
        ext = row_extent(solid[widest])
        # Brim line: bottom-most row whose width still >= 60% of widest brim row
        thresh = widths[widest] * 0.6
        brim_bot = widest
        for y in range(widest, rows[-1] + 1):
            if widths[y] >= thresh:
                brim_bot = y
        brim_ext = row_extent(solid[brim_bot]) or ext
        out.update({
            "brim_widest_y": round(widest / h, 4),
            "brim_y": round(brim_bot / h, 4),
            "brim_center_x": round(((brim_ext[0] + brim_ext[1]) / 2) / w, 4),
            "brim_w": round((ext[1] - ext[0]) / w, 4),
        })
    return out


def has_marker(path: Path) -> bool:
    try:
        with Image.open(path) as im:
            xmp = im.info.get("xmp") or b""
            if isinstance(xmp, str):
                xmp = xmp.encode()
            return MARKER.encode() in xmp
    except Exception:
        return False


def xmp_packet() -> bytes:
    return (
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
        f'<rdf:Description xmlns:tohe="https://tohe.craft/ns/" tohe:matte="{MARKER}"/>'
        "</rdf:RDF></x:xmpmeta>"
    ).encode()


def sprite_list() -> list[str]:
    names = [f"clay-{m}" for m in MASCOTS] + ["clay-raw-dough"]
    names += [f"acc-{a}" for a in ACCESSORIES] + [f"guest-{g}" for g in GUESTS]
    return names


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", type=Path, default=ART_DIR, help="read sprites from here (default: public/game-art)")
    ap.add_argument("--force", action="store_true", help="re-clean even if XMP marker present")
    ap.add_argument("--dry-run", action="store_true", help="measure + report without writing")
    ap.add_argument("--report", type=Path, default=None, help="write measurements JSON here")
    args = ap.parse_args()

    results: dict[str, dict] = {"clean": {}, "clay": {}, "acc": {}}
    for stem in sprite_list():
        src = args.src / f"{stem}.webp"
        dst = ART_DIR / f"{stem}.webp"
        if not src.exists():
            print(f"[matte] MISSING {src}", file=sys.stderr)
            return 1
        from_pristine = src.resolve() != dst.resolve()
        if not args.force and not from_pristine and has_marker(src):
            cleaned = Image.open(src).convert("RGBA")
            print(f"[matte] {stem:16s} already clean (marker) - skipped")
        else:
            with Image.open(src) as im:
                cleaned, rep = matte_sprite(im, config_for(stem))
            results["clean"][stem] = rep
            if not args.dry_run:
                buf = io.BytesIO()
                cleaned.save(buf, format="WEBP", quality=90, alpha_quality=100, method=6, exact=False, xmp=xmp_packet())
                dst.write_bytes(buf.getvalue())
            print(
                f"[matte] {stem:16s} halo={rep['halo_px']:6d} holes={rep['hole_px']:5d} specks={rep['speck_px']:4d} "
                f"despill={rep['despilled_px']:5d} opaque {rep['opaque_before']*100:5.1f}% -> {rep['opaque_after']*100:5.1f}%"
                + ("" if args.dry_run else f"  ({dst.stat().st_size/1024:.1f} KiB)")
            )
        if stem.startswith("clay-") and stem != "clay-raw-dough":
            results["clay"][stem[5:]] = measure_clay(cleaned)
        elif stem.startswith("acc-"):
            results["acc"][stem[4:]] = measure_acc(cleaned, stem[4:] in HATS)

    print("\n=== Clay mascot silhouettes (normalised 0..1 sprite box) ===")
    print(f"{'mascot':10s} {'bbox(x0,y0,x1,y1)':30s} {'y_top':>6s} {'crownW':>7s} {'eye_y':>6s} {'headW':>6s} {'face band':>14s} {'flankL':>7s} {'flankR':>7s}")
    for k, m in results["clay"].items():
        print(
            f"{k:10s} {str(m['bbox']):30s} {m['y_top']:6.3f} {m['crown_w']:7.3f} {m['eye_y']:6.3f} {m['head_w']:6.3f} "
            f"{m['face_band'][0]:6.3f}-{m['face_band'][1]:6.3f} {m['flank_l']:7.3f} {m['flank_r']:7.3f}"
        )
    print("\n=== Accessory props ===")
    for k, m in results["acc"].items():
        extra = f" brim_y={m['brim_y']:.3f} brim_cx={m['brim_center_x']:.3f} brim_w={m['brim_w']:.3f}" if "brim_y" in m else ""
        print(f"{k:8s} bbox={m['bbox']} center_x={m['center_x']:.3f} width={m['width']:.3f}{extra}")

    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(results, indent=2), encoding="utf-8")
        print(f"\n[matte] report -> {args.report}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
