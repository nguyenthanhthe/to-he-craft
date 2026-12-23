#!/usr/bin/env python3
"""
Automated Pre-Push Web UI, Layout & DESIGN.md QA Gate for Tò He Studio.

Serves the built static export (`out/`) locally and verifies desktop (1440x900)
and mobile (390x844) viewports in headless Chromium via Playwright:
  - Locked DESIGN.md exists in repository root
  - Zero console errors and zero uncaught page errors
  - Zero broken <img> elements (naturalWidth > 0)
  - Zero real human photo <img> inside the illustrated folkloric CraftFilm intro
  - Zero horizontal document overflow (scrollWidth <= innerWidth)
  - Zero inner UI elements overflowing outer card/container bounds
  - Zero native <select> elements in HUD headers or Order Briefing card
  - Zero pure-white / bleached near-white bars on UI controls, headers, cards, or modals
  - All Studio Bench <select> elements use custom non-native appearance & warm parchment fill
  - Captures visual verification screenshots for Intro, Modes, Order Modal, Studio Bench,
    Shop Modal, and Codex Modal to /tmp/qa-*.png
"""

from __future__ import annotations

import functools
import http.server
import os
import socketserver
import sys
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import Page, sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "out"
DESIGN_DOC = REPO_ROOT / "DESIGN.md"
SCREENSHOT_DIR = Path(os.environ.get("QA_SCREENSHOT_DIR", "/tmp"))

VIEWPORTS = [
    ("desktop", {"width": 1440, "height": 900}),
    ("mobile", {"width": 390, "height": 844}),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        pass


def start_static_server(directory: Path) -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def check_common_invariants(page: Page, label: str, errors: list[str]) -> None:
    metrics = page.evaluate(
        """() => {
          const docWidth = document.documentElement.scrollWidth;
          const winWidth = window.innerWidth;
          const brokenImgs = Array.from(document.querySelectorAll('img'))
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src') || '(no-src)');
          const hudSelects = Array.from(
            document.querySelectorAll('.stitch-modes-top select, .stitch-ticket-top select, .stitch-bench header select')
          ).length;

          // DESIGN.md anti-white-bar check: flag pure white or bleached near-white chrome surfaces
          const whiteBarViolations = [];
          const selectors = [
            'button', 'select', 'header', 'nav', '[role="dialog"]',
            '.stitch-ticket', '.stitch-bench', '.stitch-shop-modal', '.stitch-shop-card',
            '.stitch-order-preview', '.stitch-challenge-pill', '.stitch-lang-popover'
          ].join(', ');
          for (const el of document.querySelectorAll(selectors)) {
            if (el.classList.contains('stitch-swatch') || el.classList.contains('stitch-pigment-dot') || el.classList.contains('stitch-dye-swatch')) {
              continue;
            }
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 12 || rect.height < 12) continue;

            // Check native select appearance
            if (el.tagName === 'SELECT') {
              const app = style.appearance || style.webkitAppearance || '';
              if (app !== 'none') {
                whiteBarViolations.push(`Unstyled native <select> appearance="${app}"`);
              }
            }

            // If element uses a background-image gradient, it's intentionally styled; check solid backgroundColor otherwise
            const hasGradient = style.backgroundImage && style.backgroundImage !== 'none';
            const bg = style.backgroundColor || '';
            const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
            if (m) {
              const r = Number(m[1]);
              const g = Number(m[2]);
              const b = Number(m[3]);
              const a = m[4] === undefined ? 1 : Number(m[4]);
              if (a > 0.5 && !hasGradient && r >= 252 && g >= 252 && b >= 246) {
                whiteBarViolations.push(
                  `Bleached/white surface on <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 60)}">: ${bg}`
                );
              }
            }
          }

          return { docWidth, winWidth, brokenImgs, hudSelects, whiteBarViolations };
        }"""
    )
    if metrics["docWidth"] > metrics["winWidth"] + 1:
        errors.append(
            f"[{label}] Horizontal overflow: scrollWidth={metrics['docWidth']} > innerWidth={metrics['winWidth']}"
        )
    if metrics["brokenImgs"]:
        errors.append(f"[{label}] Broken images: {metrics['brokenImgs']}")
    if metrics["hudSelects"] > 0:
        errors.append(f"[{label}] Found {metrics['hudSelects']} native <select> element(s) in HUD header")
    for violation in metrics["whiteBarViolations"]:
        errors.append(f"[{label}] DESIGN.md violation: {violation}")


def check_container_bounds(page: Page, container_selector: str, label: str, errors: list[str]) -> None:
    violations = page.evaluate(
        """(selector) => {
          const container = document.querySelector(selector);
          if (!container) return [`Container ${selector} not found`];
          const cRect = container.getBoundingClientRect();
          const winWidth = window.innerWidth;
          const issues = [];
          if (cRect.left < -1 || cRect.right > winWidth + 1) {
            issues.push(
              `Container ${selector} exceeds viewport: left=${cRect.left.toFixed(1)}, right=${cRect.right.toFixed(1)}, winWidth=${winWidth}`
            );
          }
          const targets = container.querySelectorAll(
            'button, a, h1, h2, select, .stitch-ticket-top, .stitch-head-right, .stitch-order-preview, .stitch-challenge-modes, .stitch-challenge-pill, .stitch-ticket-actions, .stitch-shop-card'
          );
          for (const el of targets) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.left < cRect.left - 1.5 || r.right > cRect.right + 1.5) {
              issues.push(
                `Child <${el.tagName.toLowerCase()} class="${el.className}"> overflows ${selector}: child=[${r.left.toFixed(1)}, ${r.right.toFixed(1)}] vs parent=[${cRect.left.toFixed(1)}, ${cRect.right.toFixed(1)}]`
              );
            }
          }
          return issues;
        }""",
        container_selector,
    )
    for v in violations:
        errors.append(f"[{label}] {v}")


def run_viewport_qa(page: Page, url: str, vp_name: str, errors: list[str]) -> None:
    console_errors: list[str] = []
    page_errors: list[str] = []

    def on_console(msg: Any) -> None:
        if msg.type == "error":
            console_errors.append(msg.text)

    page.on("console", on_console)
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    # Automatic Stitch opening, including the shelf detail and wide finale.
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_selector(".stitch-film", timeout=10_000)
    for index, name in enumerate(("village", "artisan", "trays", "hands", "trays", "artisan", "artisan", "artisan"), 1):
        frame = f'.stitch-frame:not(.stitch-frame-staged)[data-shot="{index}"] img'
        page.wait_for_function(
            """([selector, name]) => {
              const image = document.querySelector(selector);
              if (!image || !image.naturalWidth || !image.src.endsWith('/art/stitch-' + name + '.avif')) return false;
              const r = image.closest(".stitch-frame").getBoundingClientRect();
              return r.left <= 1 && r.top <= 1 && r.right >= innerWidth - 1 && r.bottom >= innerHeight - 1;
            }""", arg=[frame, name], timeout=6000)
        if index == 8:
            page.wait_for_selector(".village-light #toheLifeHalo", state="attached", timeout=1000)
            check_common_invariants(page, f"{vp_name}:intro", errors)
        page.wait_for_timeout(1450 if index == 8 else 560)
        page.screenshot(path=str(SCREENSHOT_DIR / f"qa-frame-{index}-{vp_name}.png"))


    # Verify automatic completion and tap-to-skip on replay.
    page.wait_for_selector(".village-replay", timeout=8000)
    page.click(".village-replay")
    page.click(".stitch-film-hud")
    page.wait_for_selector(".stitch-modes", timeout=10_000)
    page.wait_for_timeout(300)

    check_common_invariants(page, f"{vp_name}:modes", errors)
    check_container_bounds(page, ".stitch-modes", f"{vp_name}:modes", errors)

    check_container_bounds(page, ".stitch-modes-top", f"{vp_name}:toolbar", errors)

    # Test custom language popover opens with 12 options and stays inside viewport
    page.click(".stitch-lang-btn")
    page.wait_for_selector(".stitch-lang-popover", timeout=5_000)
    lang_info = page.evaluate(
        """() => {
          const pop = document.querySelector('.stitch-lang-popover');
          const opts = pop ? pop.querySelectorAll('[role="option"]').length : 0;
          const r = pop ? pop.getBoundingClientRect() : null;
          return { opts, left: r ? r.left : -1, right: r ? r.right : 99999, winWidth: window.innerWidth };
        }"""
    )
    if lang_info["opts"] != 12:
        errors.append(f"[{vp_name}:modes] Expected 12 language options in popover, found {lang_info['opts']}")
    if lang_info["left"] < -1 or lang_info["right"] > lang_info["winWidth"] + 1:
        errors.append(f"[{vp_name}:modes] Language popover overflows viewport: {lang_info}")
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)

    # Blur focus so screenshot reflects idle visual state cleanly
    page.evaluate("() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }")
    page.screenshot(path=str(SCREENSHOT_DIR / f"qa-modes-{vp_name}.png"), full_page=False)

    # 2b. Codex Modal check from Modes screen (never skip silently)
    codex_btn = page.locator(".stitch-codex-trigger").first
    if codex_btn.count() == 0:
        errors.append(f"[{vp_name}:modes] Missing .stitch-codex-trigger button")
    else:
        codex_btn.click()
        page.wait_for_selector(".stitch-codex-modal", timeout=5_000)
        page.wait_for_timeout(200)
        check_common_invariants(page, f"{vp_name}:codex-modal", errors)
        check_container_bounds(page, ".stitch-codex-modal", f"{vp_name}:codex-modal", errors)
        page.screenshot(path=str(SCREENSHOT_DIR / f"qa-codex-{vp_name}.png"), full_page=False)
        page.click(".stitch-codex-modal .stitch-shop-close")
        page.wait_for_timeout(150)

    # 3. Order & Mode Selection screen (Challenge mode)
    page.click(".stitch-orders")
    page.wait_for_selector(".stitch-ticket", timeout=10_000)
    page.wait_for_timeout(350)

    ticket_info = page.evaluate(
        """() => ({
          hasPreview: Boolean(document.querySelector('.stitch-order-preview')),
          modeCount: document.querySelectorAll('.stitch-challenge-pill').length,
          hasCta: Boolean(document.querySelector('.stitch-action-cta')),
          hasDaily: Boolean(document.querySelector('.stitch-daily-btn')),
          selectCount: document.querySelectorAll('.stitch-ticket select').length,
        })"""
    )
    if not ticket_info["hasPreview"]:
        errors.append(f"[{vp_name}:order-modal] Missing .stitch-order-preview pedestal")
    if ticket_info["modeCount"] != 4:
        errors.append(f"[{vp_name}:order-modal] Expected 4 challenge mode cards, found {ticket_info['modeCount']}")
    if not ticket_info["hasCta"]:
        errors.append(f"[{vp_name}:order-modal] Missing primary .stitch-action-cta button")
    if not ticket_info["hasDaily"]:
        errors.append(f"[{vp_name}:order-modal] Missing .stitch-daily-btn reward banner")
    if ticket_info["selectCount"] > 0:
        errors.append(f"[{vp_name}:order-modal] Found {ticket_info['selectCount']} native <select> in .stitch-ticket")

    check_common_invariants(page, f"{vp_name}:order-modal", errors)
    check_container_bounds(page, ".stitch-ticket", f"{vp_name}:order-modal", errors)
    page.screenshot(path=str(SCREENSHOT_DIR / f"qa-order-modal-{vp_name}.png"), full_page=True)

    # 3b. 3D Shop Modal check from Order Briefing screen (never skip silently)
    shop_btn = page.locator(".stitch-shop-trigger").first
    if shop_btn.count() == 0:
        errors.append(f"[{vp_name}:order-modal] Missing .stitch-shop-trigger button")
    else:
        shop_btn.click()
        page.wait_for_selector(".stitch-shop-modal", timeout=5_000)
        page.wait_for_timeout(200)
        check_common_invariants(page, f"{vp_name}:shop-modal", errors)
        check_container_bounds(page, ".stitch-shop-modal", f"{vp_name}:shop-modal", errors)
        page.screenshot(path=str(SCREENSHOT_DIR / f"qa-shop-{vp_name}.png"), full_page=False)
        page.click(".stitch-shop-modal .stitch-shop-close")
        page.wait_for_timeout(150)

    # 4. Studio 3D Bench screen
    page.click(".stitch-action-cta")
    page.wait_for_selector(".stitch-bench", timeout=10_000)
    page.wait_for_timeout(800)

    bench_header_top = page.evaluate(
        """() => {
          const h = document.querySelector('.stitch-bench header');
          return h ? h.getBoundingClientRect().top : -999;
        }"""
    )
    if bench_header_top < 0:
        errors.append(f"[{vp_name}:studio] Studio Bench header clipped off top of viewport: top={bench_header_top:.1f}")

    check_common_invariants(page, f"{vp_name}:studio", errors)
    check_container_bounds(page, ".stitch-bench", f"{vp_name}:studio", errors)
    page.screenshot(path=str(SCREENSHOT_DIR / f"qa-studio-{vp_name}.png"), full_page=False)

    for err in console_errors:
        errors.append(f"[{vp_name}] Console error: {err}")
    for err in page_errors:
        errors.append(f"[{vp_name}] Page error: {err}")


def main() -> int:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    if not DESIGN_DOC.is_file():
        print(f"ERROR: Locked DESIGN.md not found at {DESIGN_DOC}.", file=sys.stderr)
        return 1
    if not OUT_DIR.is_dir() or not (OUT_DIR / "index.html").is_file():
        print(f"ERROR: Static export not found at {OUT_DIR}. Run `npm run build` first.", file=sys.stderr)
        return 1

    server, port = start_static_server(OUT_DIR)
    url = f"http://127.0.0.1:{port}/"
    errors: list[str] = []

    chrome_path = os.environ.get("QA_CHROME", "/usr/bin/google-chrome")
    launch_kwargs: dict[str, Any] = {
        "headless": True,
        "args": [
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-webgl",
            "--ignore-gpu-blocklist",
        ],
    }
    if os.path.exists(chrome_path):
        launch_kwargs["executable_path"] = chrome_path

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(**launch_kwargs)
            try:
                for vp_name, vp_size in VIEWPORTS:
                    context = browser.new_context(viewport=vp_size, device_scale_factor=2 if vp_name == "mobile" else 1)
                    page = context.new_page()
                    run_viewport_qa(page, url, vp_name, errors)
                    context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()

    if errors:
        print("WEB UI QA GATE FAILED:", file=sys.stderr)
        for item in errors:
            print(f"  - {item}", file=sys.stderr)
        return 1

    print("WEB UI QA GATE PASSED (DESIGN.md locked, desktop 1440x900 & mobile 390x844)")
    print(f"Screenshots written to {SCREENSHOT_DIR}/qa-{{frame-1..8,modes,order-modal,studio,shop,codex}}-{{desktop,mobile}}.png")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
