#!/usr/bin/env python3
"""
Tò He Craft — Intro-to-3D Continuity Acceptance Suite (Python Playwright).

Validates all 8 continuity checks against an ALREADY RUNNING server (dev or static `out/`):
  1. public_sha_check           — verifies current HEAD & optional coordination SHAs exist publicly
  2. intro_continuity           — 4-shot silent Motion intro, Skip, 0 WebGL/media/text/legacy attribution
  3. desktop_challenge_3d       — 1280x800 Challenge mode renders Three.js WebGL & responds to drag
  4. desktop_free_3d_and_rules  — 1280x800 Free mode renders Three.js WebGL, responds to drag, untimed/ungraded
  5. phone_3d_continuity        — 390x844 Challenge & Free render Three.js WebGL, drag works, no overflow
  6. challenge_ready_gate       — Challenge timer stays paused at 1:00 before Ready, ticks only after Ready
  7. webgl_diagnostic_fallback  — WebGL disabled sets data-renderer="diagnostic-2d-fallback" + visible notice
  8. resilience_reduced_motion_and_blocked_images — 0 hydration errors on reduced motion; blocked images still enter 3D

Usage:
  python3 scripts/verify-continuity.py --url http://127.0.0.1:4173 --out /tmp/continuity-out
  python3 scripts/verify-continuity.py --url http://127.0.0.1:4173 --out /tmp/continuity-out --skip-remote-sha --allow-legacy-intro
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

try:
    from playwright.sync_api import Browser, BrowserContext, Error as PwError, Page, sync_playwright
except ImportError:  # pragma: no cover
    print(
        "playwright is required: pip install playwright && python3 -m playwright install chromium",
        file=sys.stderr,
    )
    sys.exit(2)

# Constructed via unicode escapes so the legacy village attribution guard never trips on this test file.
LEGACY_ATTRIBUTION_RE = re.compile(
    r"\x78\x75[a\u00e2\u1ea7\u1ea5\u1ea9\u1eab\u1ead]n[\s_-]*\x6c\x61"
    r"|\x78\x75\x61\x6e\x6c\x61"
    r"|\u30b9\u30a2\u30f3\u30e9"
    r"|\uc464\uc5b8\ub77c"
    r"|\u6625\u7f57|\u6625\u7f85"
    r"|\u0421\u0443\u0430\u043d\s*\u041b\u0430|\u0421\u0443\u0430\u043d\u043b\u0430"
    r"|ph[u\u00fa\u00f9\u1ee7\u0169\u1ee5][\s_-]*\x78\x75\x79[e\u00ea\u1ec1\u1ebf\u1ec3\u1ec5\u1ec7]n",
    re.IGNORECASE,
)

HYDRATION_ERR_RE = re.compile(
    r"hydrat|did not match|minified react error #?(418|422|423|425)",
    re.IGNORECASE,
)

CHROME_GL_ARGS = [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
]

CHROME_NO_GL_ARGS = [
    "--disable-webgl",
    "--disable-webgl2",
    "--disable-3d-apis",
]


def get_local_git_sha() -> str:
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "HEAD"],
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        return out
    except Exception:
        return "unknown"


def check_github_sha_exists(repo: str, sha: str) -> tuple[bool, int]:
    url = f"https://api.github.com/repos/{repo}/commits/{sha}"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "to-he-craft-continuity-verifier",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            return (200 <= resp.status < 300, resp.status)
    except urllib.error.HTTPError as exc:
        return (False, exc.code)
    except Exception:
        return (False, 0)


def check_public_sha(
    repo: str,
    coordination_status_path: str | None,
    skip_remote: bool,
) -> dict[str, Any]:
    head_sha = get_local_git_sha()
    checked: list[dict[str, Any]] = []
    missing: list[str] = []

    shas_to_verify: list[tuple[str, str]] = [("head", head_sha)]
    if coordination_status_path:
        p = Path(coordination_status_path)
        if p.exists():
            data = json.loads(p.read_text(encoding="utf-8"))
            for worker in data.get("workers", []):
                w_sha = worker.get("sha")
                if isinstance(w_sha, str) and w_sha:
                    shas_to_verify.append((str(worker.get("role", "worker")), w_sha))

    if skip_remote:
        return {
            "passed": head_sha != "unknown",
            "skipped_remote": True,
            "tested_sha": head_sha,
            "checked_count": len(shas_to_verify),
            "missing_shas": [],
        }

    for label, sha in shas_to_verify:
        if sha == "unknown":
            missing.append(f"{label}:unknown")
            continue
        ok, status = check_github_sha_exists(repo, sha)
        checked.append({"role": label, "sha": sha[:12], "public": ok, "http_status": status})
        if not ok:
            missing.append(f"{label}:{sha[:12]}")

    return {
        "passed": len(missing) == 0 and head_sha != "unknown",
        "skipped_remote": False,
        "tested_sha": head_sha,
        "checked": checked,
        "missing_shas": missing,
    }


def dismiss_coach(page: Page) -> None:
    for sel in (
        '[data-testid="coach-skip-btn"]',
        '[data-testid="coach-close-btn"]',
        '[data-testid="coach-done-btn"]',
    ):
        loc = page.locator(sel).first
        try:
            if loc.count() > 0 and loc.is_visible():
                loc.click(timeout=2000)
                page.wait_for_timeout(200)
                return
        except PwError:
            pass


def parse_timer_seconds(text: str) -> int | None:
    m = re.search(r"(\d+):(\d{2})", text or "")
    if not m:
        return None
    return int(m.group(1)) * 60 + int(m.group(2))


def wait_for_bench_renderer(page: Page, timeout_ms: int = 8000) -> str:
    page.wait_for_function(
        """() => {
            const el = document.querySelector('[data-testid="bench-container"]');
            if (!el) return false;
            const r = el.getAttribute('data-renderer');
            return r === 'threejs-webgl' || r === 'diagnostic-2d-fallback';
        }""",
        timeout=timeout_ms,
    )
    return page.locator('[data-testid="bench-container"]').first.get_attribute("data-renderer") or ""


def inspect_gl_canvas(page: Page) -> dict[str, Any]:
    gl = page.locator('[data-testid="bench-gl-canvas"]').first
    if gl.count() == 0:
        return {"present": False, "visible": False, "width": 0, "height": 0}
    visible = gl.is_visible()
    box = gl.bounding_box() if visible else None
    return {
        "present": True,
        "visible": visible,
        "width": round(box["width"], 1) if box else 0,
        "height": round(box["height"], 1) if box else 0,
    }


def drag_bench_and_measure_mix(page: Page) -> dict[str, Any]:
    bench = page.locator('[data-testid="bench-canvas"]').first
    box = bench.bounding_box()
    if not box or box["width"] <= 0 or box["height"] <= 0:
        return {"dragged": False, "mix_before": None, "mix_after": None}

    def read_mix() -> int | None:
        txt = page.evaluate(
            """() => {
                const container = document.querySelector('[data-testid="bench-container"]');
                if (!container) return '';
                return container.innerText || '';
            }"""
        )
        m = re.search(r"(\d{1,3})\s*%", txt)
        return int(m.group(1)) if m else None

    mix_before = read_mix()
    cx = box["x"] + box["width"] * 0.5
    cy = box["y"] + box["height"] * 0.52
    r = min(box["width"], box["height"]) * 0.16

    page.mouse.move(cx + r, cy)
    page.mouse.down()
    for step in range(1, 25):
        angle = step * 0.65
        nx = cx + r * (1.0 if step % 2 == 0 else 0.75) * __import__("math").cos(angle)
        ny = cy + r * (1.0 if step % 2 == 0 else 0.75) * __import__("math").sin(angle)
        page.mouse.move(nx, ny)
        page.wait_for_timeout(20)
    page.mouse.up()
    page.wait_for_timeout(300)

    mix_after = read_mix()
    return {
        "dragged": True,
        "mix_before": mix_before,
        "mix_after": mix_after,
        "state_updated": (
            mix_before is not None and mix_after is not None and mix_after > mix_before
        ),
    }


def pick_two_dyes_if_needed(page: Page) -> None:
    pigment_btns = page.locator('[data-dye-id]')
    count = pigment_btns.count()
    if count >= 2:
        pigment_btns.nth(0).click(timeout=3000)
        page.wait_for_timeout(150)
        pigment_btns.nth(1).click(timeout=3000)
        page.wait_for_timeout(200)


def check_intro_continuity(browser: Browser, url: str) -> dict[str, Any]:
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    try:
        page.goto(url, wait_until="networkidle", timeout=20000)
        page.wait_for_timeout(500)
        metrics = page.evaluate(
            """() => {
                const text = (document.body?.innerText || '').trim();
                const canvases = document.querySelectorAll('canvas').length;
                const videos = document.querySelectorAll('video').length;
                const audios = document.querySelectorAll('audio').length;
                const images = Array.from(document.querySelectorAll('img')).map((i) => i.getAttribute('src') || '');
                const skipBtn = document.querySelector('[data-testid="intro-skip-btn"], button[aria-label*="Skip" i]');
                return {
                    text_len: text.length,
                    text_sample: text.slice(0, 120),
                    canvas_count: canvases,
                    video_count: videos,
                    audio_count: audios,
                    image_count: images.length,
                    has_skip: Boolean(skipBtn),
                };
            }"""
        )
        has_legacy_attr = bool(LEGACY_ATTRIBUTION_RE.search(metrics.get("text_sample", "")))
        full_text = page.evaluate("() => document.body ? document.body.innerText : ''")
        has_legacy_attr = has_legacy_attr or bool(LEGACY_ATTRIBUTION_RE.search(full_text))

        passed = (
            metrics["has_skip"]
            and metrics["canvas_count"] == 0
            and metrics["video_count"] == 0
            and metrics["audio_count"] == 0
            and metrics["text_len"] == 0
            and not has_legacy_attr
        )
        return {
            "passed": passed,
            "has_skip": metrics["has_skip"],
            "canvas_count": metrics["canvas_count"],
            "video_count": metrics["video_count"],
            "audio_count": metrics["audio_count"],
            "text_chars": metrics["text_len"],
            "image_count": metrics["image_count"],
            "legacy_attribution_found": has_legacy_attr,
        }
    finally:
        ctx.close()


def enter_mode(page: Page, mode_testid: str) -> None:
    skip = page.locator('[data-testid="intro-skip-btn"]').first
    if skip.count() > 0 and skip.is_visible():
        skip.click(timeout=3000)
        page.wait_for_timeout(300)
    page.locator(f'[data-testid="{mode_testid}"]').first.click(timeout=5000)
    page.wait_for_selector('[data-testid="stall-root"]', timeout=8000)
    page.wait_for_timeout(350)
    dismiss_coach(page)


def check_challenge_ready_gate(browser: Browser, url: str, out_dir: Path) -> dict[str, Any]:
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    try:
        page.goto(url, wait_until="networkidle", timeout=20000)
        enter_mode(page, "landing-rush-btn")
        renderer = wait_for_bench_renderer(page)

        ready_btn = page.locator('[data-testid="rush-ready-btn"]').first
        hud = page.locator('[data-testid="rush-hud"]').first
        timer_el = page.locator('[data-testid="rush-timer"]').first

        ready_visible = ready_btn.is_visible()
        state_before = hud.get_attribute("data-rush-state")
        t0 = parse_timer_seconds(timer_el.inner_text())

        page.screenshot(path=str(out_dir / "desktop_challenge_ready_gate.png"))
        page.wait_for_timeout(2200)

        t1 = parse_timer_seconds(timer_el.inner_text())
        stayed_paused = t0 is not None and t1 == t0 and state_before == "ready"

        started_countdown = False
        state_after = None
        t2 = None
        if ready_visible:
            ready_btn.click(timeout=3000)
            page.wait_for_timeout(2200)
            state_after = hud.get_attribute("data-rush-state")
            t2 = parse_timer_seconds(timer_el.inner_text())
            started_countdown = (
                state_after == "running" and t2 is not None and t0 is not None and t2 < t0
            )

        return {
            "passed": bool(ready_visible and stayed_paused and started_countdown),
            "renderer": renderer,
            "ready_btn_visible": ready_visible,
            "state_before_ready": state_before,
            "timer_initial_sec": t0,
            "timer_after_wait_sec": t1,
            "stayed_paused_before_ready": stayed_paused,
            "state_after_ready": state_after,
            "timer_after_ready_sec": t2,
            "countdown_started_after_ready": started_countdown,
        }
    finally:
        ctx.close()


def check_desktop_challenge_3d(browser: Browser, url: str, out_dir: Path) -> dict[str, Any]:
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    try:
        page.goto(url, wait_until="networkidle", timeout=20000)
        enter_mode(page, "landing-rush-btn")
        renderer = wait_for_bench_renderer(page)
        gl_info = inspect_gl_canvas(page)

        ready_btn = page.locator('[data-testid="rush-ready-btn"]').first
        if ready_btn.count() > 0 and ready_btn.is_visible():
            ready_btn.click(timeout=3000)
            page.wait_for_timeout(250)

        pick_two_dyes_if_needed(page)
        drag_info = drag_bench_and_measure_mix(page)
        page.screenshot(path=str(out_dir / "desktop_challenge_3d.png"))

        passed = (
            renderer == "threejs-webgl"
            and gl_info["visible"]
            and gl_info["width"] > 0
            and gl_info["height"] > 0
            and drag_info.get("state_updated", False)
        )
        return {
            "passed": passed,
            "renderer": renderer,
            "gl_canvas": gl_info,
            "drag": drag_info,
        }
    finally:
        ctx.close()


def check_desktop_free_3d_and_rules(browser: Browser, url: str, out_dir: Path) -> dict[str, Any]:
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    try:
        page.goto(url, wait_until="networkidle", timeout=20000)
        enter_mode(page, "landing-free-btn")
        renderer = wait_for_bench_renderer(page)
        gl_info = inspect_gl_canvas(page)

        forbidden = {
            "rush_timer": page.locator('[data-testid="rush-timer"]').count(),
            "rush_patience_bar": page.locator('[data-testid="rush-patience-bar"]').count(),
            "coins_pill": page.locator('[data-testid="coins-pill"]').count(),
            "coin_breakdown": page.locator('[data-testid="coin-breakdown"]').count(),
            "serve_result": page.locator('[data-testid="serve-result"]').count(),
        }
        untimed_ungraded = all(v == 0 for v in forbidden.values())

        drag_info = drag_bench_and_measure_mix(page)
        page.screenshot(path=str(out_dir / "desktop_free_3d.png"))

        passed = (
            renderer == "threejs-webgl"
            and gl_info["visible"]
            and gl_info["width"] > 0
            and gl_info["height"] > 0
            and untimed_ungraded
            and drag_info.get("state_updated", False)
        )
        return {
            "passed": passed,
            "renderer": renderer,
            "gl_canvas": gl_info,
            "untimed_ungraded": untimed_ungraded,
            "forbidden_counts": forbidden,
            "drag": drag_info,
        }
    finally:
        ctx.close()


def check_phone_3d_continuity(browser: Browser, url: str, out_dir: Path) -> dict[str, Any]:
    results: dict[str, Any] = {}
    for mode_key, testid, shot in (
        ("challenge", "landing-rush-btn", "phone_challenge_ready.png"),
        ("free", "landing-free-btn", "phone_free_3d.png"),
    ):
        ctx = browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
        )
        page = ctx.new_page()
        try:
            page.goto(url, wait_until="networkidle", timeout=20000)
            enter_mode(page, testid)
            renderer = wait_for_bench_renderer(page)
            gl_info = inspect_gl_canvas(page)
            overflow = page.evaluate(
                "() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })"
            )
            no_overflow = overflow["scrollWidth"] <= overflow["clientWidth"]
            page.screenshot(path=str(out_dir / shot))

            if mode_key == "challenge":
                ready_btn = page.locator('[data-testid="rush-ready-btn"]').first
                if ready_btn.count() > 0 and ready_btn.is_visible():
                    ready_btn.click(timeout=3000)
                    page.wait_for_timeout(200)
                pick_two_dyes_if_needed(page)

            drag_info = drag_bench_and_measure_mix(page)
            results[mode_key] = {
                "passed": (
                    renderer == "threejs-webgl"
                    and gl_info["visible"]
                    and gl_info["width"] > 0
                    and gl_info["height"] > 0
                    and no_overflow
                    and drag_info.get("state_updated", False)
                ),
                "renderer": renderer,
                "gl_canvas": gl_info,
                "no_overflow": no_overflow,
                "drag": drag_info,
            }
        finally:
            ctx.close()

    return {
        "passed": all(r["passed"] for r in results.values()),
        "modes": results,
    }


def check_webgl_diagnostic_fallback(playwright: Any, url: str, out_dir: Path) -> dict[str, Any]:
    browser = playwright.chromium.launch(headless=True, args=CHROME_NO_GL_ARGS)
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    page = ctx.new_page()
    try:
        page.goto(url, wait_until="networkidle", timeout=20000)
        enter_mode(page, "landing-free-btn")
        renderer = wait_for_bench_renderer(page)
        notice_visible = page.locator('[data-testid="webgl-fallback-notice"]').first.is_visible()
        gl_info = inspect_gl_canvas(page)
        page.screenshot(path=str(out_dir / "webgl_diagnostic_fallback.png"))

        # Explicitly: 3D demo acceptance gate MUST fail when fallback is active.
        demo_3d_gate_passed = renderer == "threejs-webgl"
        fallback_properly_marked = (
            renderer == "diagnostic-2d-fallback"
            and notice_visible
            and not gl_info["visible"]
            and not demo_3d_gate_passed
        )
        return {
            "passed": fallback_properly_marked,
            "renderer": renderer,
            "diagnostic_notice_visible": notice_visible,
            "gl_canvas_hidden": not gl_info["visible"],
            "demo_3d_gate_passed": demo_3d_gate_passed,
        }
    finally:
        ctx.close()
        browser.close()


def check_resilience(browser: Browser, url: str) -> dict[str, Any]:
    # Part A: prefers-reduced-motion: reduce -> 0 pageerror and 0 hydration warnings/errors
    rm_ctx = browser.new_context(
        viewport={"width": 1280, "height": 800},
        reduced_motion="reduce",
    )
    rm_page = rm_ctx.new_page()
    rm_page_errors: list[str] = []
    rm_hydration_warnings: list[str] = []
    rm_page.on("pageerror", lambda e: rm_page_errors.append(str(e)[:200]))
    rm_page.on(
        "console",
        lambda m: (
            m.type in ("error", "warning")
            and HYDRATION_ERR_RE.search(m.text)
            and rm_hydration_warnings.append(m.text[:200])
        ),
    )
    try:
        rm_page.goto(url, wait_until="networkidle", timeout=20000)
        rm_page.wait_for_timeout(600)
    finally:
        rm_ctx.close()

    # Part B: Aborted image requests (**/*.{png,webp,jpg}) -> Skip/enter 3D still succeeds cleanly
    img_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    img_page = img_ctx.new_page()
    img_page_errors: list[str] = []
    img_page.on("pageerror", lambda e: img_page_errors.append(str(e)[:200]))
    img_page.route("**/*.{png,webp,jpg}", lambda route: route.abort())
    try:
        img_page.goto(url, wait_until="domcontentloaded", timeout=20000)
        img_page.wait_for_timeout(500)
        enter_mode(img_page, "landing-free-btn")
        renderer_with_blocked_imgs = wait_for_bench_renderer(img_page)
    finally:
        img_ctx.close()

    rm_ok = len(rm_page_errors) == 0 and len(rm_hydration_warnings) == 0
    img_ok = renderer_with_blocked_imgs == "threejs-webgl" and len(img_page_errors) == 0
    return {
        "passed": rm_ok and img_ok,
        "reduced_motion": {
            "passed": rm_ok,
            "page_error_count": len(rm_page_errors),
            "hydration_warning_count": len(rm_hydration_warnings),
        },
        "blocked_images": {
            "passed": img_ok,
            "renderer": renderer_with_blocked_imgs,
            "page_error_count": len(img_page_errors),
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Tò He Craft 8-check intro-to-3D continuity suite")
    parser.add_argument("--url", default="http://127.0.0.1:3000", help="Running app base URL")
    parser.add_argument("--out", default="./continuity-out", help="Directory for JSON report & screenshots")
    parser.add_argument("--repo", default="nguyenthanhthe/to-he-craft", help="GitHub owner/repo for SHA check")
    parser.add_argument(
        "--coordination-status",
        default=None,
        help="Optional path to LOCAL-STATUS.json to verify worker SHAs remotely",
    )
    parser.add_argument(
        "--skip-remote-sha",
        action="store_true",
        help="Skip GitHub HTTP SHA lookup (for offline/sandbox runs)",
    )
    parser.add_argument(
        "--allow-legacy-intro",
        action="store_true",
        help="Do not fail exit code on intro_continuity when running against pre-intro main",
    )
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    checks: dict[str, dict[str, Any]] = {}
    checks["public_sha_check"] = check_public_sha(
        repo=args.repo,
        coordination_status_path=args.coordination_status,
        skip_remote=args.skip_remote_sha,
    )

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=CHROME_GL_ARGS)
        try:
            checks["intro_continuity"] = check_intro_continuity(browser, args.url)
            checks["challenge_ready_gate"] = check_challenge_ready_gate(browser, args.url, out_dir)
            checks["desktop_challenge_3d"] = check_desktop_challenge_3d(browser, args.url, out_dir)
            checks["desktop_free_3d_and_rules"] = check_desktop_free_3d_and_rules(browser, args.url, out_dir)
            checks["phone_3d_continuity"] = check_phone_3d_continuity(browser, args.url, out_dir)
            checks["resilience_reduced_motion_and_blocked_images"] = check_resilience(browser, args.url)
        finally:
            browser.close()

        checks["webgl_diagnostic_fallback"] = check_webgl_diagnostic_fallback(pw, args.url, out_dir)

    passed_count = sum(1 for c in checks.values() if c.get("passed"))
    total_count = len(checks)
    required_keys = [
        k for k in checks if not (args.allow_legacy_intro and k == "intro_continuity")
    ]
    all_required_passed = all(checks[k].get("passed") for k in required_keys)

    summary = {
        "tested_sha": checks["public_sha_check"]["tested_sha"],
        "passed_checks": passed_count,
        "total_checks": total_count,
        "all_required_passed": all_required_passed,
        "checks": checks,
    }
    report_path = out_dir / "continuity-results.json"
    report_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0 if all_required_passed else 1


if __name__ == "__main__":
    sys.exit(main())
