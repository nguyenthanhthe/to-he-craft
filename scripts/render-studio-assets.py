"""Render sunlit 3D village fair backgrounds (16:9 + 9:16) and 30 real 3D Wardrobe
thumbnails from /qa/thumbs using Python Playwright + Pillow WebP.
"""
from __future__ import annotations

import base64
import functools
import http.server
import io
import socketserver
import threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "out"
GAME_ART = ROOT / "public" / "game-art"
THUMBS = GAME_ART / "thumbs"
THUMBS.mkdir(parents=True, exist_ok=True)

STARTER_BASES = [
    "carp", "lotus", "dragon", "cat", "dragonfly",
    "rabbit", "phoenix", "buffalo", "teu", "monkey",
]
WORLD_BASES = [
    "maneki", "haetae", "panda", "rooster", "matryoshka", "elephant",
    "axolotl", "bastet", "giong", "turtle", "daruma", "llama",
]
ALL_BASES = STARTER_BASES + WORLD_BASES

STARTER_ACCS = ["nonla", "hanbok", "sensu", "beret", "lantern", "ushanka"]
WORLD_ACCS = [
    "khandong", "quaithao", "canhchuon", "mulan", "lotushalo", "gat", "kabuto",
    "sombrero", "nemes", "marigold", "kimco", "drum", "flute", "feathered",
]
ALL_ACCS = STARTER_ACCS + WORLD_ACCS
FACES = ["smile", "wink", "proud", "awe"]


def save_webp(data_url: str, dest: Path, quality: int = 82) -> None:
    b64 = data_url.split(",", 1)[1]
    raw = base64.b64decode(b64)
    if len(raw) < 1500:
        raise RuntimeError(f"Blank/tiny WebGL capture ({len(raw)} B) for {dest.name}")
    img = Image.open(io.BytesIO(raw))
    tmp = dest.with_suffix(".webp.tmp")
    img.save(tmp, "WEBP", quality=quality, method=4)
    tmp.replace(dest)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def open_thumbs_page(pw, url: str):
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.on("console", lambda m: print("CONSOLE:", m.type, m.text, flush=True) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: print("PAGEERR:", e, flush=True))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_function("() => Boolean(window.__TOHE_THUMBS_READY__)", timeout=30000)
    return browser, page


def render_batched(pw, url: str, items: list[str], kind: str, w: int, h: int, prefix: str, batch_size: int = 8) -> None:
    for i in range(0, len(items), batch_size):
        chunk = items[i : i + batch_size]
        browser, page = open_thumbs_page(pw, url)
        try:
            for item_id in chunk:
                data_url = page.evaluate(
                    "([k, id, ww, hh]) => window.__TOHE_THUMBS_RENDER__({ kind: k, id, w: ww, h: hh })",
                    [kind, item_id, w, h],
                )
                save_webp(data_url, THUMBS / f"{prefix}-{item_id}.webp", 82)
        finally:
            browser.close()


def main() -> None:
    handler = functools.partial(QuietHandler, directory=str(OUT_DIR))
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        url = f"http://127.0.0.1:{port}/qa/thumbs.html"
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                browser, page = open_thumbs_page(pw, url)
                try:
                    bg16 = page.evaluate("() => window.__TOHE_THUMBS_RENDER__({ kind: 'bg', id: 'fair', w: 1280, h: 720 })")
                    save_webp(bg16, GAME_ART / "bg-fair-16x9.webp", 80)
                    bg9 = page.evaluate("() => window.__TOHE_THUMBS_RENDER__({ kind: 'bg', id: 'fair', w: 720, h: 1280 })")
                    save_webp(bg9, GAME_ART / "bg-fair-9x16.webp", 80)
                finally:
                    browser.close()
                print("Rendered bg-fair-16x9.webp & bg-fair-9x16.webp", flush=True)

                render_batched(pw, url, ALL_BASES, "base", 280, 280, "base", batch_size=6)
                print(f"Rendered {len(ALL_BASES)} base thumbnails (1:1 live 3D)", flush=True)

                render_batched(pw, url, ALL_ACCS, "acc", 240, 240, "acc", batch_size=6)
                print(f"Rendered {len(ALL_ACCS)} accessory thumbnails (1:1 live 3D)", flush=True)

                render_batched(pw, url, FACES, "face", 240, 240, "face", batch_size=4)
                print(f"Rendered {len(FACES)} face thumbnails", flush=True)
        finally:
            httpd.shutdown()


if __name__ == "__main__":
    main()
