"""
Tò He Asset Cutout Pipeline (Python Pillow 12.2)
Removes uniform studio ivory backdrop (#F7F5EE) from the 6 Tò He clay figurines
using exterior border flood-fill + soft alpha feathering (preserving interior
white/ivory collars, notebooks, and shirts), then saves trimmed RGBA PNGs for
Node `sharp` AVIF/WebP multi-width compression.
"""
import collections
import math
import os
import sys
from PIL import Image, ImageFilter

ARTIFACT_DIR = r"C:\Users\Admin\.gemini\antigravity\brain\422b617b-dc61-482c-8940-d64addc2be9c"
STAGE_DIR = os.path.join(ARTIFACT_DIR, "scratch", "art_rgba")
os.makedirs(STAGE_DIR, exist_ok=True)

FIGURINES = {
    "tohe-en": "tohe_en_1797520557297.jpg",
    "tohe-jp": "tohe_jp_1797520176094.jpg",
    "tohe-kr": "tohe_kr_1797520566494.jpg",
    "tohe-fr": "tohe_fr_1797520611054.jpg",
    "tohe-cn": "to_he_tea_house_scholar_1797521255010.jpg",
    "tohe-ru": "to_he_russian_scholar_1797521266772.jpg",
}

HERO_SRC = os.path.join(ARTIFACT_DIR, "tohe_atelier_hero_1797520166450.jpg")


def color_dist(c1, c2):
    # Weighted perceptual Euclidean RGB distance
    dr = c1[0] - c2[0]
    dg = c1[1] - c2[1]
    db = c1[2] - c2[2]
    return math.sqrt(0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db)


def cutout_figurine(src_path: str, out_path: str) -> tuple[int, int]:
    im = Image.open(src_path).convert("RGBA")
    w, h = im.size
    px = im.load()

    # Sample average background from the 4 corners (12x12 patches)
    samples = []
    for cx, cy in [(4, 4), (w - 16, 4), (4, h - 16), (w - 16, h - 16)]:
        for x in range(cx, cx + 10):
            for y in range(cy, cy + 10):
                samples.append(px[x, y][:3])
    bg = (
        sum(s[0] for s in samples) / len(samples),
        sum(s[1] for s in samples) / len(samples),
        sum(s[2] for s in samples) / len(samples),
    )

    # Exterior BFS flood-fill from image border (only removes connected backdrop & faint grey floor cast shadow)
    HARD_THRESH = 21.0   # definitely studio paper background
    SOFT_THRESH = 36.0   # anti-aliased edge transition
    visited = bytearray(w * h)
    is_bg = bytearray(w * h)
    q = collections.deque()

    def is_floor_shadow(x, y, rgb):
        # Bottom 24% faint desaturated neutral cast shadow next to the bamboo stick
        if y < int(h * 0.74):
            return False
        mx, mn = max(rgb), min(rgb)
        sat = mx - mn
        lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]
        return sat < 26 and lum > 170

    def enqueue(x, y):
        idx = y * w + x
        if not visited[idx]:
            rgb = px[x, y][:3]
            d = color_dist(rgb, bg)
            if d <= SOFT_THRESH or is_floor_shadow(x, y, rgb):
                visited[idx] = 1
                q.append((x, y, 0.0 if is_floor_shadow(x, y, rgb) else d))

    for x in range(w):
        enqueue(x, 0)
        enqueue(x, h - 1)
    for y in range(h):
        enqueue(0, y)
        enqueue(w - 1, y)

    while q:
        x, y, d = q.popleft()
        idx = y * w + x
        is_bg[idx] = 1 if d <= HARD_THRESH else 2  # 1 = clear, 2 = feather
        # Propagate across background & faint floor shadow without leaking into warm wood/skin/clothing
        if d <= HARD_THRESH + 4.5:
            if x > 0:
                enqueue(x - 1, y)
            if x + 1 < w:
                enqueue(x + 1, y)
            if y > 0:
                enqueue(x, y - 1)
            if y + 1 < h:
                enqueue(x, y + 1)

    # Build alpha channel with smooth feathering at boundary
    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            tag = is_bg[row + x]
            if tag == 1:
                apx[x, y] = 0
            elif tag == 2:
                d = color_dist(px[x, y][:3], bg)
                t = max(0.0, min(1.0, (d - HARD_THRESH) / (SOFT_THRESH - HARD_THRESH)))
                # Smoothstep curve for natural soft matte edge
                t = t * t * (3.0 - 2.0 * t)
                apx[x, y] = int(round(t * 255))

    # Slight 0.6px blur on alpha to smooth stair-stepping without washing solid core
    blurred = alpha.filter(ImageFilter.GaussianBlur(radius=0.6))
    bpx = blurred.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            # Only soften pixels near border
            if is_bg[row + x] != 0:
                apx[x, y] = min(apx[x, y], bpx[x, y])

    im.putalpha(alpha)

    # Trim transparent bounding box with small breathing margin (4%)
    bbox = alpha.point(lambda v: 255 if v > 16 else 0).getbbox()
    if bbox:
        bw = bbox[2] - bbox[0]
        bh = bbox[3] - bbox[1]
        pad = int(max(bw, bh) * 0.04)
        left = max(0, bbox[0] - pad)
        top = max(0, bbox[1] - pad)
        right = min(w, bbox[2] + pad)
        bottom = min(h, bbox[3] + pad)
        im = im.crop((left, top, right, bottom))

    # Fit into square canvas preserving aspect ratio so all 6 figurines have uniform alignment
    cw, ch = im.size
    side = max(cw, ch)
    square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    square.paste(im, ((side - cw) // 2, side - ch))  # bottom-align bamboo sticks!
    square.save(out_path, "PNG")
    return square.size


def main():
    for slug, filename in FIGURINES.items():
        src = os.path.join(ARTIFACT_DIR, filename)
        if not os.path.exists(src):
            print(f"MISSING: {src}", file=sys.stderr)
            sys.exit(1)
        out = os.path.join(STAGE_DIR, f"{slug}.png")
        sz = cutout_figurine(src, out)
        print(f"Cutout {slug}: {sz[0]}x{sz[1]} -> {out}")

    # Copy hero as-is for sharp conversion
    hero_out = os.path.join(STAGE_DIR, "tohe-atelier-hero.jpg")
    Image.open(HERO_SRC).convert("RGB").save(hero_out, "JPEG", quality=95)
    print(f"Hero staged -> {hero_out}")


if __name__ == "__main__":
    main()
