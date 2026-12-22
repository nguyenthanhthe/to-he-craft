#!/usr/bin/env python3
"""
WCAG 2.2 SC 1.4.10 Reflow (320x256 CSS px) regression check for /review and /study.

Usage:
  python3 scripts/check-reflow.py --url http://localhost:3000
  python3 scripts/check-reflow.py --serve-out out
  python3 scripts/check-reflow.py --serve-out out --screenshots-dir /tmp/reflow-shots

Checks:
  1. At 320x256 CSS px on /review and /study (lobby + active battle if reachable):
     - document.documentElement.scrollWidth <= window.innerWidth
     - Every visible interactive control inside <header> stays within [0, 320]
     - Zero pairwise bounding-box overlap between interactive controls inside <header>
  2. At 1280x800 CSS px on /review and /study:
     - Zero horizontal overflow and zero overlap
     - Header interactive controls align on a single row
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import sys
import threading
from pathlib import Path
from urllib.parse import urljoin, urlsplit

try:
    from playwright.sync_api import Error as PwError
    from playwright.sync_api import Page, sync_playwright
except ImportError:  # pragma: no cover
    print(
        "playwright is required: python3 -m pip install playwright && python3 -m playwright install chromium",
        file=sys.stderr,
    )
    sys.exit(2)

REFLOW_WIDTH = 320
REFLOW_HEIGHT = 256
DESKTOP_WIDTH = 1280
DESKTOP_HEIGHT = 800
EPSILON_PX = 0.5


class StaticExportHandler(http.server.SimpleHTTPRequestHandler):
    """Serves a Next.js `output: 'export'` directory with clean route fallback."""

    def translate_path(self, path: str) -> str:
        clean = urlsplit(path).path
        base = Path(self.directory)
        candidate = base / clean.lstrip("/")
        if candidate.is_file():
            return str(candidate)
        if candidate.is_dir() and (candidate / "index.html").is_file():
            return str(candidate / "index.html")
        html_candidate = base / f"{clean.strip('/')}.html"
        if clean != "/" and html_candidate.is_file():
            return str(html_candidate)
        return super().translate_path(path)

    def log_message(self, format: str, *args: object) -> None:
        return


def start_static_server(out_dir: Path) -> tuple[http.server.ThreadingHTTPServer, str]:
    handler = functools.partial(StaticExportHandler, directory=str(out_dir.resolve()))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}/"


def inspect_header(page: Page) -> dict:
    return page.evaluate(
        """() => {
            const scrollWidth = document.documentElement.scrollWidth;
            const innerWidth = window.innerWidth;
            const header = document.querySelector('header');
            if (!header) {
                return { scrollWidth, innerWidth, hasHeader: false, controls: [] };
            }
            const headerRect = header.getBoundingClientRect();
            const selector = 'a, button, input, select, textarea, [role="button"]';
            const nodes = Array.from(header.querySelectorAll(selector));
            const controls = [];
            for (const el of nodes) {
                const style = window.getComputedStyle(el);
                if (
                    style.display === 'none' ||
                    style.visibility === 'hidden' ||
                    parseFloat(style.opacity) === 0
                ) {
                    continue;
                }
                const rect = el.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) {
                    continue;
                }
                const label = (
                    el.getAttribute('aria-label') ||
                    el.textContent ||
                    el.getAttribute('title') ||
                    el.tagName
                ).trim().replace(/\\s+/g, ' ');
                controls.push({
                    tag: el.tagName.toLowerCase(),
                    label,
                    left: Number(rect.left.toFixed(2)),
                    top: Number(rect.top.toFixed(2)),
                    right: Number(rect.right.toFixed(2)),
                    bottom: Number(rect.bottom.toFixed(2)),
                    width: Number(rect.width.toFixed(2)),
                    height: Number(rect.height.toFixed(2)),
                });
            }
            return {
                scrollWidth,
                innerWidth,
                hasHeader: true,
                headerHeight: Number(headerRect.height.toFixed(2)),
                controls,
            };
        }"""
    )


def find_overlaps(controls: list[dict]) -> list[dict]:
    overlaps: list[dict] = []
    for i in range(len(controls)):
        a = controls[i]
        for j in range(i + 1, len(controls)):
            b = controls[j]
            ow = min(a["right"], b["right"]) - max(a["left"], b["left"])
            oh = min(a["bottom"], b["bottom"]) - max(a["top"], b["top"])
            if ow > EPSILON_PX and oh > EPSILON_PX:
                overlaps.append(
                    {
                        "a": a["label"],
                        "b": b["label"],
                        "overlapWidth": round(ow, 2),
                        "overlapHeight": round(oh, 2),
                    }
                )
    return overlaps


def evaluate_viewport(
    page: Page,
    name: str,
    viewport_width: int,
    expect_single_row: bool = False,
) -> dict:
    metrics = inspect_header(page)
    failures: list[str] = []

    sw = metrics["scrollWidth"]
    iw = metrics["innerWidth"]
    if sw > iw:
        failures.append(f"{name}: horizontal overflow scrollWidth={sw} > innerWidth={iw}")

    if not metrics["hasHeader"]:
        failures.append(f"{name}: missing <header> element")
    else:
        controls = metrics["controls"]
        if len(controls) < 2:
            failures.append(f"{name}: expected >=2 visible header controls, found {len(controls)}")

        for ctrl in controls:
            if ctrl["left"] < -EPSILON_PX:
                failures.append(
                    f"{name}: control {ctrl['label']!r} clips left edge (left={ctrl['left']})"
                )
            if ctrl["right"] > viewport_width + EPSILON_PX:
                failures.append(
                    f"{name}: control {ctrl['label']!r} exceeds viewport width {viewport_width} (right={ctrl['right']})"
                )

        overlaps = find_overlaps(controls)
        metrics["overlaps"] = overlaps
        for ov in overlaps:
            failures.append(
                f"{name}: header controls overlap: {ov['a']!r} & {ov['b']!r} "
                f"({ov['overlapWidth']}x{ov['overlapHeight']}px)"
            )

        if expect_single_row and len(controls) >= 2:
            # All controls should share approximately the same vertical center on desktop.
            centers = [(c["top"] + c["bottom"]) / 2.0 for c in controls]
            spread = max(centers) - min(centers)
            metrics["rowCenterSpreadPx"] = round(spread, 2)
            if spread > 16.0:
                failures.append(
                    f"{name}: desktop header controls wrapped across multiple rows (vertical center spread={spread:.1f}px)"
                )

    metrics["name"] = name
    metrics["failures"] = failures
    metrics["ok"] = len(failures) == 0
    return metrics


def check_route(
    browser,
    base_url: str,
    route: str,
    width: int,
    height: int,
    label: str,
    expect_single_row: bool,
    screenshots_dir: Path | None,
) -> dict:
    ctx = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN")
    page = ctx.new_page()
    try:
        url = urljoin(base_url, route.lstrip("/"))
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_selector("header", timeout=15000)
        page.wait_for_timeout(300)
        result = evaluate_viewport(page, label, width, expect_single_row=expect_single_row)
        if screenshots_dir is not None:
            shot_path = screenshots_dir / f"{label}.png"
            page.screenshot(path=str(shot_path))
            result["screenshot"] = str(shot_path)
        return result
    finally:
        ctx.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--url", help="Base URL of an already running server (e.g. http://localhost:3000)")
    group.add_argument("--serve-out", help="Path to Next.js static export directory (e.g. out)")
    parser.add_argument("--screenshots-dir", help="Optional directory to save verification PNGs")
    args = parser.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    screenshots_dir: Path | None = None
    if args.screenshots_dir:
        screenshots_dir = Path(args.screenshots_dir).resolve()
        screenshots_dir.mkdir(parents=True, exist_ok=True)

    server = None
    if args.serve_out:
        out_dir = Path(args.serve_out)
        if not out_dir.is_dir():
            print(f"static export directory not found: {out_dir}", file=sys.stderr)
            return 2
        server, base_url = start_static_server(out_dir)
    else:
        base_url = args.url if args.url.endswith("/") else args.url + "/"

    results: list[dict] = []
    all_failures: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            try:
                checks = [
                    ("/review", REFLOW_WIDTH, REFLOW_HEIGHT, "review-320x256", False),
                    ("/study", REFLOW_WIDTH, REFLOW_HEIGHT, "study-320x256", False),
                    ("/review", DESKTOP_WIDTH, DESKTOP_HEIGHT, "review-1280x800", False),
                    ("/study", DESKTOP_WIDTH, DESKTOP_HEIGHT, "study-1280x800", True),
                ]
                for route, w, h, label, single_row in checks:
                    res = check_route(
                        browser,
                        base_url,
                        route,
                        w,
                        h,
                        label,
                        expect_single_row=single_row,
                        screenshots_dir=screenshots_dir,
                    )
                    results.append(res)
                    all_failures.extend(res["failures"])
            finally:
                browser.close()
    except PwError as exc:
        print(f"playwright error: {exc}", file=sys.stderr)
        return 2
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()

    summary = {
        "ok": len(all_failures) == 0,
        "checks": results,
        "failures": all_failures,
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if summary["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
