#!/usr/bin/env python3
"""
Game Studio Art Asset Pipeline for Tò He: Làng Nghề Xuân La (v3).

Takes Nano Banana generated artworks from the conversation artifact directory:
  - 16:9 widescreen hero scenes (`landing_village`, `stall_workbench`) -> optimized crisp WebP
  - 1:1 studio cutouts (`clay_*`, `guest_*`) -> border-connected flood-fill alpha removal
    with smooth edge feathering & light-clay preservation (protects cream-ivory clay interiors!)
    -> tight trimmed square RGBA WebP sprites in `public/game-art/`.
"""

import glob
import json
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ARTIFACT_DIR = Path(r"C:\Users\Admin\.gemini\antigravity\brain\45ac3fd8-02e4-460a-9fa8-ebfdb6e907eb")
OUT_DIR = ROOT / "public" / "game-art"

SCENE_MAP = {
    "landing-village": ("landing_village_*.jpg", (1600, 900)),
    "stall-workbench": ("stall_workbench_*.jpg", (1600, 900)),
}

SPRITE_MAP = {
    "clay-carp": ("clay_carp_*.jpg", 560, 22),
    "clay-lotus": ("clay_lotus_*.jpg", 560, 22),
    "clay-dragon": ("clay_dragon_*.jpg", 560, 22),
    "clay-cat": ("clay_cat_*.jpg", 560, 22),
    "clay-dragonfly": ("clay_dragonfly_*.jpg", 560, 22),
    "clay-rabbit": ("clay_rabbit_*.jpg", 560, 22),
    "clay-raw-dough": ("clay_raw_dough_*.jpg", 560, 20),
    "guest-en": ("guest_en_*.jpg", 420, 26),
    "guest-kr": ("guest_kr_*.jpg", 420, 26),
    "guest-jp": ("guest_jp_*.jpg", 420, 26),
    "guest-fr": ("guest_fr_*.jpg", 420, 26),
    "guest-cn": ("guest_cn_*.jpg", 420, 26),
    "guest-ru": ("guest_ru_*.jpg", 420, 26),
    "guest-vi": ("guest_vi_*.jpg", 420, 26),
    "acc-nonla": ("to_he_non_la_prop_*.jpg", 320, 24),
    "acc-hanbok": ("tohe_korean_jokduri_crown_*.jpg", 320, 24),
    "acc-sensu": ("to_he_sensu_fan_*.jpg", 320, 24),
    "acc-beret": ("tohe_french_beret_*.jpg", 320, 24),
    "acc-lantern": ("to_he_festival_lantern_*.jpg", 320, 24),
    "acc-ushanka": ("tohe_ushanka_hat_*.jpg", 320, 24),
}


def find_latest(pattern: str) -> Path:
    matches = sorted(ARTIFACT_DIR.glob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)
    if not matches:
        raise FileNotFoundError(f"Missing Nano Banana artwork matching {pattern} in {ARTIFACT_DIR}")
    return matches[0]


def key_white_background(img: Image.Image, tolerance: int = 22) -> Image.Image:
    """
    Border-connected flood-fill background removal tailored for cream-ivory clay sprites
    and gouache portraits on pure #FFFFFF backgrounds.
    Only removes white pixels reachable from the image edges so white highlights / eyes /
    collars INSIDE the figurine or portrait stay 100% opaque!
    """
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int32)

    # Distance from pure white (255, 255, 255) + low saturation check
    max_c = rgb.max(axis=2)
    min_c = rgb.min(axis=2)
    chroma = max_c - min_c
    dist_white = np.sqrt(((255 - rgb) ** 2).sum(axis=2))

    # Candidate exterior background mask: very close to white and near-neutral
    cand = (dist_white <= tolerance * 1.45) & (chroma <= max(14, tolerance))

    bg = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    # Seed from all 4 edges
    for x in range(w):
        if cand[0, x] and not bg[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if cand[h - 1, x] and not bg[h - 1, x]:
            bg[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if cand[y, 0] and not bg[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if cand[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and cand[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(bg, 0, 255).astype(np.uint8)

    # Soft 1-pixel anti-alias transition on foreground pixels touching the background
    bg_img = Image.fromarray(np.where(bg, 255, 0).astype(np.uint8), mode="L")
    dilated_bg = np.array(bg_img.filter(ImageFilter.MaxFilter(3))) > 0
    edge_ring = dilated_bg & (~bg)

    # Gently feather bright white fringe pixels along the 1px cutout border
    fringe_alpha = np.clip((dist_white - tolerance * 0.45) / (tolerance * 1.35), 0.0, 1.0)
    alpha = np.where(edge_ring & (dist_white < tolerance * 1.85), (fringe_alpha * 255).astype(np.uint8), alpha)

    # Smooth alpha slightly for crisp studio anti-aliasing
    alpha_img = Image.fromarray(alpha, mode="L").filter(ImageFilter.GaussianBlur(radius=0.55))
    arr[:, :, 3] = np.where(bg, 0, np.array(alpha_img))

    # Decontaminate white halo on semi-transparent edge pixels
    semi = (arr[:, :, 3] > 0) & (arr[:, :, 3] < 220)
    if np.any(semi):
        a_f = arr[semi, 3:4].astype(np.float32) / 255.0
        c_f = arr[semi, :3].astype(np.float32)
        unmatted = np.clip((c_f - 255.0 * (1.0 - a_f)) / np.maximum(0.25, a_f), 0, 255)
        arr[semi, :3] = unmatted.astype(np.uint8)

    out = Image.fromarray(arr, mode="RGBA")

    # Trim tight around opaque content, then center cleanly inside a balanced square with 6% padding
    bbox = out.getbbox()
    if bbox:
        cropped = out.crop(bbox)
        cw, ch = cropped.size
        side = int(max(cw, ch) * 1.08)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(cropped, ((side - cw) // 2, (side - ch) // 2), cropped)
        return canvas
    return out


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, dict] = {"scenes": {}, "sprites": {}}

    for name, (pattern, (tw, th)) in SCENE_MAP.items():
        src = find_latest(pattern)
        img = Image.open(src).convert("RGB")
        # Aspect-fill resize to 16:9
        img_ratio = img.width / img.height
        target_ratio = tw / th
        if img_ratio > target_ratio:
            new_w = int(img.height * target_ratio)
            left = (img.width - new_w) // 2
            img = img.crop((left, 0, left + new_w, img.height))
        else:
            new_h = int(img.width / target_ratio)
            top = (img.height - new_h) // 2
            img = img.crop((0, top, img.width, top + new_h))
        img = img.resize((tw, th), Image.Resampling.LANCZOS)
        dst = OUT_DIR / f"{name}.webp"
        img.save(dst, format="WEBP", quality=84, method=6)
        manifest["scenes"][name] = {
            "webp": f"/game-art/{name}.webp",
            "width": tw,
            "height": th,
            "bytes": dst.stat().st_size,
        }
        print(f"[art] scene {name}: {dst.stat().st_size / 1024:.1f} KiB ({tw}x{th})")

    for name, (pattern, size, tol) in SPRITE_MAP.items():
        src = find_latest(pattern)
        img = Image.open(src)
        cutout = key_white_background(img, tolerance=tol)
        cutout = cutout.resize((size, size), Image.Resampling.LANCZOS)
        dst = OUT_DIR / f"{name}.webp"
        cutout.save(dst, format="WEBP", quality=86, method=6)
        manifest["sprites"][name] = {
            "webp": f"/game-art/{name}.webp",
            "size": size,
            "bytes": dst.stat().st_size,
        }
        print(f"[art] sprite {name}: {dst.stat().st_size / 1024:.1f} KiB ({size}x{size})")

    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    total_kb = sum(p.stat().st_size for p in OUT_DIR.glob("*.webp")) / 1024
    print(f"[art] Done! Total game-art pack: {total_kb:.1f} KiB across {len(SCENE_MAP) + len(SPRITE_MAP)} WebP assets.")


if __name__ == "__main__":
    main()
