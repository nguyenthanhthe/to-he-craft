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

WORLD_BASES = [
    "maneki", "haetae", "panda", "rooster", "matryoshka", "elephant",
    "axolotl", "bastet", "giong", "turtle", "daruma", "llama",
]
WORLD_ACCS = [
    "khandong", "quaithao", "canhchuon", "mulan", "lotushalo", "gat", "kabuto",
    "sombrero", "nemes", "marigold", "kimco", "drum", "flute", "feathered",
]
FACES = ["smile", "wink", "proud", "awe"]


def save_webp(data_url: str, dest: Path, quality: int = 82) -> None:
    b64 = data_url.split(",", 1)[1]
    raw = base64.b64decode(b64)
    img = Image.open(io.BytesIO(raw))
    img.save(dest, "WEBP", quality=quality, method=4)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def main() -> None:
    handler = functools.partial(QuietHandler, directory=str(OUT_DIR))
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                page.on("console", lambda m: print("CONSOLE:", m.type, m.text, flush=True) if m.type in ("error", "warning") else None)
                page.on("pageerror", lambda e: print("PAGEERR:", e, flush=True))
                page.goto(f"http://127.0.0.1:{port}/qa/thumbs.html", wait_until="domcontentloaded")
                page.wait_for_function("() => Boolean(window.__TOHE_THUMBS_READY__)", timeout=30000)

                bg16 = page.evaluate("() => window.__TOHE_THUMBS_RENDER__({ kind: 'bg', id: 'fair', w: 1280, h: 720 })")
                save_webp(bg16, GAME_ART / "bg-fair-16x9.webp", 80)
                bg9 = page.evaluate("() => window.__TOHE_THUMBS_RENDER__({ kind: 'bg', id: 'fair', w: 720, h: 1280 })")
                save_webp(bg9, GAME_ART / "bg-fair-9x16.webp", 80)
                print("Rendered bg-fair-16x9.webp & bg-fair-9x16.webp", flush=True)

                for bid in WORLD_BASES:
                    url = page.evaluate("(id) => window.__TOHE_THUMBS_RENDER__({ kind: 'base', id, w: 280, h: 280 })", bid)
                    save_webp(url, THUMBS / f"base-{bid}.webp", 82)
                print(f"Rendered {len(WORLD_BASES)} world base thumbnails", flush=True)

                for aid in WORLD_ACCS:
                    url = page.evaluate("(id) => window.__TOHE_THUMBS_RENDER__({ kind: 'acc', id, w: 240, h: 240 })", aid)
                    save_webp(url, THUMBS / f"acc-{aid}.webp", 82)
                print(f"Rendered {len(WORLD_ACCS)} world accessory thumbnails", flush=True)

                for fid in FACES:
                    url = page.evaluate("(id) => window.__TOHE_THUMBS_RENDER__({ kind: 'face', id, w: 240, h: 240 })", fid)
                    save_webp(url, THUMBS / f"face-{fid}.webp", 82)
                print(f"Rendered {len(FACES)} face thumbnails", flush=True)
                browser.close()
        finally:
            httpd.shutdown()


if __name__ == "__main__":
    main()
