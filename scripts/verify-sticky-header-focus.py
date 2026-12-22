#!/usr/bin/env python3
"""
Playwright regression test for WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum).

Verifies that:
1. Forward Tab and reverse Shift+Tab on /study (375x667, 1280x720), /account (320x256),
   /profiles (320x256), and / (375x667) produce zero focused controls obscured by a
   sticky top header (both geometry overlap and 9-point elementFromPoint checks).
2. `document.documentElement` syncs `--sticky-header-height` dynamically via
   `ResizeObserver` across mobile, compact landscape, and desktop breakpoints.
3. Unmounting a sticky-header shell resets `--sticky-header-height` back to the
   `:root` CSS fallback (`4.5rem`).
4. `.atelier-viewport` declares `scroll-padding-top` using the shared header tokens.

Usage:
  python scripts/verify-sticky-header-focus.py --serve-out out
  python scripts/verify-sticky-header-focus.py --url http://127.0.0.1:3000
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import sys
import threading
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit

try:
    from playwright.sync_api import Page, sync_playwright
except ImportError:  # pragma: no cover
    print(
        "playwright is required: pip install playwright && python -m playwright install chromium",
        file=sys.stderr,
    )
    sys.exit(2)


class StaticExportHandler(http.server.SimpleHTTPRequestHandler):
    """Serves Next.js `output: 'export'` with extensionless HTML route resolution."""

    def translate_path(self, path: str) -> str:
        clean = unquote(urlsplit(path).path)
        root = Path(self.directory).resolve()
        rel = clean.lstrip("/")
        candidate = (root / rel).resolve()
        if not str(candidate).startswith(str(root)):
            return str(root / "404.html")
        if candidate.is_file():
            return str(candidate)
        if candidate.is_dir() and (candidate / "index.html").is_file():
            return str(candidate / "index.html")
        html_candidate = root / f"{rel.rstrip('/')}.html"
        if rel and html_candidate.is_file():
            return str(html_candidate)
        return str(candidate)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return


def start_static_server(out_dir: Path) -> tuple[http.server.ThreadingHTTPServer, str]:
    handler = functools.partial(StaticExportHandler, directory=str(out_dir.resolve()))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}"


INSPECT_ACTIVE_JS = """
() => {
  const active = document.activeElement;
  if (!active || active === document.body || active === document.documentElement) {
    return { skip: true, reason: 'no-active' };
  }
  const rect = active.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return { skip: true, reason: 'zero-size' };
  }

  const headers = Array.from(document.querySelectorAll('header')).filter((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return (cs.position === 'sticky' || cs.position === 'fixed') && r.height > 0 && r.top <= 4;
  });

  const stickyHeader = headers[0] || null;
  const inHeader = stickyHeader ? stickyHeader.contains(active) : false;
  const headerRect = stickyHeader ? stickyHeader.getBoundingClientRect() : null;

  let coveredPoints = 0;
  const totalPoints = 9;
  if (stickyHeader && !inHeader) {
    const xs = [0.2, 0.5, 0.8];
    const ys = [0.2, 0.5, 0.8];
    for (const fx of xs) {
      for (const fy of ys) {
        const px = rect.left + rect.width * fx;
        const py = rect.top + rect.height * fy;
        if (px < 0 || py < 0 || px >= window.innerWidth || py >= window.innerHeight) {
          continue;
        }
        const hit = document.elementFromPoint(px, py);
        if (hit && (hit === stickyHeader || stickyHeader.contains(hit))) {
          coveredPoints += 1;
        }
      }
    }
  }

  const overlapPx =
    stickyHeader && !inHeader && headerRect
      ? Math.max(0, Math.round((headerRect.bottom - rect.top) * 10) / 10)
      : 0;

  return {
    skip: false,
    tag: active.tagName.toLowerCase(),
    type: active.getAttribute('type') || '',
    label: (
      active.getAttribute('aria-label') ||
      active.textContent ||
      active.getAttribute('placeholder') ||
      ''
    )
      .replace(/\\s+/g, ' ')
      .trim()
      .slice(0, 60),
    inHeader,
    rect: {
      top: Math.round(rect.top * 10) / 10,
      bottom: Math.round(rect.bottom * 10) / 10,
      left: Math.round(rect.left * 10) / 10,
      height: Math.round(rect.height * 10) / 10,
    },
    headerBottom: headerRect ? Math.round(headerRect.bottom * 10) / 10 : 0,
    overlapPx,
    coveredPoints,
    totalPoints,
    scrollY: Math.round(window.scrollY),
    tokenInline: document.documentElement.style.getPropertyValue('--sticky-header-height').trim(),
    tokenComputed: getComputedStyle(document.documentElement)
      .getPropertyValue('--sticky-header-height')
      .trim(),
  };
}
"""


def check_header_token(page: Page, expect_sticky: bool) -> dict[str, Any]:
    return page.evaluate(
        """(expectSticky) => {
          const header = Array.from(document.querySelectorAll('header')).find((el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return (cs.position === 'sticky' || cs.position === 'fixed') && r.height > 0;
          });
          const rootStyle = document.documentElement.style;
          const computed = getComputedStyle(document.documentElement);
          const inlineVal = rootStyle.getPropertyValue('--sticky-header-height').trim();
          const computedVal = computed.getPropertyValue('--sticky-header-height').trim();
          const scrollPaddingTop = parseFloat(computed.scrollPaddingTop) || 0;
          const headerHeight = header ? Math.round(header.getBoundingClientRect().height) : 0;
          return {
            hasStickyHeader: Boolean(header),
            expectSticky,
            headerHeight,
            inlineVal,
            computedVal,
            scrollPaddingTop: Math.round(scrollPaddingTop * 10) / 10,
          };
        }""",
        expect_sticky,
    )


def run_tab_sweep(
    page: Page,
    route: str,
    width: int,
    height: int,
    base_url: str,
    expect_sticky: bool,
    max_forward: int = 80,
    screenshot_path: Path | None = None,
) -> dict[str, Any]:
    page.set_viewport_size({"width": width, "height": height})
    page.goto(f"{base_url}{route}", wait_until="networkidle")
    page.wait_for_timeout(250)

    # On `/`, dismiss the opening CraftFilm button if present so we test interactive Studio controls.
    if route == "/":
        film = page.locator("button.stitch-film")
        if film.count() > 0 and film.first.is_visible():
            film.first.click()
            page.wait_for_timeout(250)

    token_info = check_header_token(page, expect_sticky)
    violations: list[dict[str, Any]] = []

    if expect_sticky:
        if not token_info["hasStickyHeader"]:
            violations.append({"phase": "token", "error": "Expected sticky <header> not found"})
        else:
            expected_px = f"{token_info['headerHeight']}px"
            if token_info["inlineVal"] != expected_px:
                violations.append(
                    {
                        "phase": "token",
                        "error": f"--sticky-header-height inline is {token_info['inlineVal']!r}, expected {expected_px!r}",
                    }
                )
            if token_info["scrollPaddingTop"] < token_info["headerHeight"]:
                violations.append(
                    {
                        "phase": "token",
                        "error": f"html scroll-padding-top ({token_info['scrollPaddingTop']}px) < headerHeight ({token_info['headerHeight']}px)",
                    }
                )

    def record_if_obscured(direction: str, step: int, info: dict[str, Any]) -> None:
        if info.get("skip") or info.get("inHeader"):
            return
        if info["coveredPoints"] > 0 or info["overlapPx"] > 1.0:
            violations.append(
                {
                    "direction": direction,
                    "step": step,
                    "tag": info["tag"],
                    "type": info["type"],
                    "label": info["label"],
                    "overlapPx": info["overlapPx"],
                    "coveredPoints": f"{info['coveredPoints']}/{info['totalPoints']}",
                    "rectTop": info["rect"]["top"],
                    "headerBottom": info["headerBottom"],
                    "scrollY": info["scrollY"],
                }
            )

    # Forward Tab sweep
    forward_steps = 0
    seen_keys: set[str] = set()
    for step in range(1, max_forward + 1):
        page.keyboard.press("Tab")
        page.wait_for_timeout(25)
        info = page.evaluate(INSPECT_ACTIVE_JS)
        if info.get("skip"):
            continue
        forward_steps += 1
        record_if_obscured("Tab", step, info)
        key = f"{info['tag']}|{info['label']}|{info['rect']['left']}|{info['rect']['top'] + info['scrollY']}"
        if step > 4 and key in seen_keys and info["scrollY"] == 0 and info["inHeader"]:
            # Wrapped back to top header
            break
        seen_keys.add(key)

    # Reverse Shift+Tab sweep (the primary F110 failure path)
    reverse_steps = max(forward_steps, 20)
    captured_shot = False
    for step in range(1, reverse_steps + 1):
        page.keyboard.press("Shift+Tab")
        page.wait_for_timeout(25)
        info = page.evaluate(INSPECT_ACTIVE_JS)
        if info.get("skip"):
            continue
        record_if_obscured("Shift+Tab", step, info)
        if (
            screenshot_path is not None
            and not captured_shot
            and not info["inHeader"]
            and info["scrollY"] > 0
            and info["rect"]["top"] < info["headerBottom"] + 160
        ):
            screenshot_path.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(screenshot_path))
            captured_shot = True

    if screenshot_path is not None and not captured_shot:
        screenshot_path.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(screenshot_path))

    return {
        "route": route,
        "viewport": f"{width}x{height}",
        "token": token_info,
        "forward_steps": forward_steps,
        "reverse_steps": reverse_steps,
        "violations": violations,
    }


def check_dynamic_resize_and_unmount(page: Page, base_url: str) -> dict[str, Any]:
    errors: list[str] = []

    # 1. Dynamic resize across narrow wrapped (320x256), compact landscape (667x375), desktop (1280x720) on /account
    page.set_viewport_size({"width": 320, "height": 256})
    page.goto(f"{base_url}/account", wait_until="networkidle")
    page.wait_for_timeout(250)
    narrow = check_header_token(page, True)

    page.set_viewport_size({"width": 667, "height": 375})
    page.wait_for_timeout(250)
    landscape = check_header_token(page, True)

    page.set_viewport_size({"width": 1280, "height": 720})
    page.wait_for_timeout(250)
    desktop = check_header_token(page, True)

    for label, snap in [("320x256", narrow), ("667x375", landscape), ("1280x720", desktop)]:
        expected = f"{snap['headerHeight']}px"
        if snap["inlineVal"] != expected:
            errors.append(
                f"/account resize {label}: inline --sticky-header-height={snap['inlineVal']!r}, expected {expected!r}"
            )

    if narrow["headerHeight"] <= desktop["headerHeight"]:
        errors.append(
            f"Expected wrapped /account header at 320x256 ({narrow['headerHeight']}px) > desktop ({desktop['headerHeight']}px)"
        )

    # 2. Client-side navigation to `/` unmounts ProfileFrame and resets inline `--sticky-header-height`
    home_link = page.locator('header a[href="/"]').first
    home_link.click()
    page.wait_for_url(f"{base_url}/", timeout=10000)
    page.wait_for_timeout(250)
    after_unmount = check_header_token(page, False)
    if after_unmount["inlineVal"] != "":
        errors.append(
            f"Expected inline --sticky-header-height to be cleared on unmount, got {after_unmount['inlineVal']!r}"
        )
    if after_unmount["computedVal"] != "4.5rem":
        errors.append(
            f"Expected CSS fallback --sticky-header-height='4.5rem' after unmount, got {after_unmount['computedVal']!r}"
        )

    # 3. Verify `.atelier-viewport` stylesheet rule declares scroll-padding-top
    has_atelier_scroll_padding = page.evaluate(
        """() => {
          for (const sheet of Array.from(document.styleSheets)) {
            let rules;
            try {
              rules = sheet.cssRules;
            } catch {
              continue;
            }
            const stack = Array.from(rules);
            while (stack.length) {
              const rule = stack.pop();
              if (rule.cssRules) {
                stack.push(...Array.from(rule.cssRules));
              }
              if (
                rule.selectorText &&
                rule.selectorText.includes('.atelier-viewport') &&
                rule.style &&
                rule.style.scrollPaddingTop
              ) {
                return true;
              }
            }
          }
          return false;
        }"""
    )
    if not has_atelier_scroll_padding:
        errors.append("Expected .atelier-viewport CSS rule to declare scroll-padding-top")

    return {
        "narrow": narrow,
        "landscape": landscape,
        "desktop": desktop,
        "after_unmount": after_unmount,
        "has_atelier_scroll_padding": has_atelier_scroll_padding,
        "errors": errors,
    }


def run_negative_regression_check(page: Page, base_url: str) -> dict[str, Any]:
    """Confirms the test catches F110 regressions when scroll-padding-top/scroll-margin-top are stripped."""
    page.set_viewport_size({"width": 375, "height": 667})
    page.goto(f"{base_url}/study", wait_until="networkidle")
    page.wait_for_timeout(250)
    page.add_style_tag(
        content="html, .atelier-viewport { scroll-padding-top: 0px !important; } * { scroll-margin-top: 0px !important; }"
    )
    page.wait_for_timeout(100)

    # Tab down the page then Shift+Tab back up
    for _ in range(45):
        page.keyboard.press("Tab")
        page.wait_for_timeout(15)

    caught = 0
    for _ in range(45):
        page.keyboard.press("Shift+Tab")
        page.wait_for_timeout(15)
        info = page.evaluate(INSPECT_ACTIVE_JS)
        if not info.get("skip") and not info.get("inHeader"):
            if info["coveredPoints"] > 0 or info["overlapPx"] > 1.0:
                caught += 1

    return {"caught_obscured_when_padding_removed": caught}


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify sticky header scroll-padding and keyboard focus visibility.")
    parser.add_argument("--url", help="Base URL of an already running server (e.g. http://127.0.0.1:3000)")
    parser.add_argument("--serve-out", help="Path to Next.js static export directory (e.g. out)")
    parser.add_argument("--screenshots-dir", help="Optional directory to save verification screenshots")
    parser.add_argument(
        "--negative-check",
        action="store_true",
        help="Also verify that stripping scroll-padding-top triggers obscured focus failures",
    )
    args = parser.parse_args()

    if not args.url and not args.serve_out:
        parser.error("Provide either --url or --serve-out")

    server: http.server.ThreadingHTTPServer | None = None
    if args.serve_out:
        out_path = Path(args.serve_out)
        if not (out_path / "index.html").is_file():
            print(f"Static export not found at {out_path} (missing index.html)", file=sys.stderr)
            return 2
        server, base_url = start_static_server(out_path)
    else:
        base_url = args.url.rstrip("/")

    shots_dir = Path(args.screenshots_dir) if args.screenshots_dir else None

    matrix = [
        ("/study", 375, 667, True, "study-375x667-shift-tab.png"),
        ("/study", 1280, 720, True, "study-1280x720-shift-tab.png"),
        ("/account", 320, 256, True, "account-320x256-shift-tab.png"),
        ("/profiles", 320, 256, True, "profiles-320x256-shift-tab.png"),
        ("/", 375, 667, False, "home-375x667-shift-tab.png"),
    ]

    report: dict[str, Any] = {"base_url": base_url, "sweeps": [], "dynamic": {}, "ok": True}

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context()
            page = context.new_page()

            for route, w, h, expect_sticky, shot_name in matrix:
                shot_path = (shots_dir / shot_name) if shots_dir else None
                res = run_tab_sweep(
                    page=page,
                    route=route,
                    width=w,
                    height=h,
                    base_url=base_url,
                    expect_sticky=expect_sticky,
                    screenshot_path=shot_path,
                )
                report["sweeps"].append(res)
                if res["violations"]:
                    report["ok"] = False

            dynamic = check_dynamic_resize_and_unmount(page, base_url)
            report["dynamic"] = dynamic
            if dynamic["errors"]:
                report["ok"] = False

            if args.negative_check:
                neg = run_negative_regression_check(page, base_url)
                report["negative_check"] = neg
                if neg["caught_obscured_when_padding_removed"] == 0:
                    report["ok"] = False

            browser.close()
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()

    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
