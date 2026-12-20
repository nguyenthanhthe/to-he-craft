#!/usr/bin/env python3
"""
Tò He Craft — end-to-end smoke verifier (Python Playwright).

Runs against an ALREADY RUNNING server (dev or static `out/` preview); builds nothing.

  python scripts/verify-game.py --url http://localhost:3000 --out ./verify-out
  python scripts/verify-game.py --url http://localhost:3000 --out ./verify-out --langs en,kr --headed

Checks
  (a) /qa/anchors full-page screenshots at 1600px wide (morning / golden / lantern).
  (b) For each of the 7 languages (fresh browser context each): pick the language on the
      Landing bar, keep Gloss Off, enter the stall and step dye → sculpt → style → serve with
      the tap-assist controls. Whenever lang != vi, document.body.innerText must contain no
      Vietnamese-specific letters (brand "Tò He"/"TÒ HE", its "tò te" whistle call, the
      "Tiếng Việt" language name, and authentic cultural proper nouns "Nón Lá" / "Chú Tễu" /
      "Tễu" are ignored). Also checks document.title and <html lang>.
  (c) Mobile 390x844 overflow check (scrollWidth <= clientWidth) on Landing and Stall phases.
  (d) Records console errors, page errors, failed requests and HTTP >= 400 responses.
  (e) Prints a JSON summary; exit code 1 on any failure (2 on usage / connection errors).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin

try:
    from playwright.sync_api import Error as PwError
    from playwright.sync_api import Page, sync_playwright
except ImportError:  # pragma: no cover
    print("playwright is required: pip install playwright && python -m playwright install chromium", file=sys.stderr)
    sys.exit(2)

LANGS = ["en", "kr", "jp", "fr", "cn", "ru", "vi"]
HTML_LANG_PREFIX = {"en": "en", "kr": "ko", "jp": "ja", "fr": "fr", "cn": "zh", "ru": "ru", "vi": "vi"}

# Letters only Vietnamese uses among our 7 languages (no French à â ç é è ê ë î ï ô ù û ü, no pinyin ā ǎ ē ě ī ǐ ō ǒ ū ǔ ǖ-ǜ).
VI_STRONG = re.compile(
    r"[ýỳõĩũỹ"
    r"ăắằẳẵặầấẩẫậềếểễệồốổỗộơớờởỡợưứừửữự"
    r"ảạẻẽẹỉịỏọủụỷỵđ]",
    re.IGNORECASE,
)
# Acute/grave on a/i/o/u: Vietnamese tone marks, but also pinyin tones — not used for `cn`.
VI_WEAK = re.compile(r"[áíóúìò]", re.IGNORECASE)
# Allowed Vietnamese tokens: brand ("Tò He"), "tò te" whistle, "Tiếng Việt", and cultural proper nouns ("Nón Lá", "Chú Tễu", "Tễu").
VI_ALLOWED = re.compile(
    r"t[òo]\s*(?:he|te)\b|tiếng\s+việt|nón\s+lá|(?:chú\s+)?tễu",
    re.IGNORECASE,
)

TIMES = ["morning", "golden", "lantern"]


def vi_leaks(text: str, lang: str) -> list[str]:
    cleaned = VI_ALLOWED.sub(" ", text)
    hits: list[str] = []
    for line in cleaned.splitlines():
        if VI_STRONG.search(line) or (lang != "cn" and VI_WEAK.search(line)):
            snippet = line.strip()
            if snippet and snippet not in hits:
                hits.append(snippet[:140])
    return hits


class Recorder:
    """Collects console/page/network problems for one page."""

    def __init__(self, page: Page, base_url: str, ignore: re.Pattern[str] | None) -> None:
        self.console_errors: list[str] = []
        self.page_errors: list[str] = []
        self.failed_requests: list[str] = []
        self.bad_responses: list[str] = []
        self._ignore = ignore

        def keep(msg: str) -> bool:
            return not (self._ignore and self._ignore.search(msg))

        page.on("console", lambda m: m.type == "error" and keep(m.text) and self.console_errors.append(m.text[:300]))
        page.on("pageerror", lambda e: keep(str(e)) and self.page_errors.append(str(e)[:300]))
        page.on(
            "requestfailed",
            lambda r: keep(r.url)
            and not (r.failure or "").startswith("net::ERR_ABORTED")
            and self.failed_requests.append(f"{r.method} {r.url} :: {r.failure}"),
        )
        page.on(
            "response",
            lambda r: r.status >= 400 and keep(r.url) and self.bad_responses.append(f"{r.status} {r.url}"),
        )

    def as_dict(self) -> dict[str, list[str]]:
        return {
            "console_errors": self.console_errors,
            "page_errors": self.page_errors,
            "failed_requests": self.failed_requests,
            "bad_responses": self.bad_responses,
        }

    def problem_count(self) -> int:
        return sum(len(v) for v in self.as_dict().values())


def visible(page: Page, selector: str, timeout: int = 1500) -> bool:
    try:
        page.locator(selector).first.wait_for(state="visible", timeout=timeout)
        return True
    except PwError:
        return False


def enabled(page: Page, selector: str) -> bool:
    loc = page.locator(selector).first
    try:
        return loc.count() > 0 and loc.is_visible() and loc.is_enabled()
    except PwError:
        return False


def click(page: Page, selector: str, timeout: int = 5000) -> bool:
    try:
        page.locator(selector).first.click(timeout=timeout)
        page.wait_for_timeout(250)
        return True
    except PwError:
        return False


def dismiss_overlays(page: Page) -> None:
    """Close the first-run coach / any blocking dialog so the stall can be driven."""
    for sel in ('[data-testid="coach-skip-btn"]', '[data-testid="coach-close-btn"]', '[data-testid="coach-done-btn"]'):
        if enabled(page, sel):
            click(page, sel, 2000)
            return
    if page.locator('[role="dialog"]:visible, dialog[open]').count() > 0:
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)


def stall_phase(page: Page) -> str:
    try:
        return page.locator('[data-testid="stall-root"]').first.get_attribute("data-phase", timeout=1000) or ""
    except PwError:
        return ""


def wait_phase(page: Page, phase: str, timeout_ms: int = 6000) -> bool:
    deadline = time.time() + timeout_ms / 1000
    while time.time() < deadline:
        if stall_phase(page) == phase:
            return True
        page.wait_for_timeout(150)
    return False


def scan(page: Page, lang: str, where: str, report: dict) -> None:
    text = page.evaluate("() => document.body ? document.body.innerText : ''")
    entry = {"where": where, "chars": len(text)}
    if lang != "vi":
        leaks = vi_leaks(text, lang)
        if leaks:
            entry["vi_leaks"] = leaks[:12]
            report["failures"].append(f"{lang}@{where}: {len(leaks)} Vietnamese line(s) leaked")
    report["scans"].append(entry)


def check_document(page: Page, lang: str, report: dict) -> None:
    title = page.title()
    html_lang = page.evaluate("() => document.documentElement.getAttribute('lang') || ''")
    report["title"] = title
    report["html_lang"] = html_lang
    if not title.strip():
        report["failures"].append(f"{lang}: empty document.title")
    elif lang != "vi" and vi_leaks(title, lang):
        report["failures"].append(f"{lang}: document.title has Vietnamese: {title!r}")
    expected = HTML_LANG_PREFIX[lang]
    if not html_lang.lower().startswith(expected):
        report["failures"].append(f"{lang}: <html lang> is {html_lang!r}, expected {expected}*")


def ensure_gloss_off_landing(page: Page) -> None:
    btn = page.locator('[data-testid="landing-gloss-btn"]').first
    for _ in range(3):
        if btn.count() == 0 or btn.get_attribute("aria-pressed") != "true":
            return
        btn.click()
        page.wait_for_timeout(200)


def drive_stall(page: Page, lang: str, out: Path, report: dict) -> None:
    flow = report["flow"]

    def snap(name: str) -> None:
        page.screenshot(path=str(out / f"{lang}_{name}.png"))

    if not visible(page, '[data-testid="stall-root"]', 15000):
        report["failures"].append(f"{lang}: stall-root never appeared after Play")
        return
    flow.append("stall")
    page.wait_for_timeout(600)
    scan(page, lang, "stall-entry", report)  # includes coach overlay text, if shown
    dismiss_overlays(page)
    snap("stall_dye")

    # --- dye: two pigments, then knead until the sculpt CTA unlocks
    dyes = page.locator("[data-dye-id]")
    picked = 0
    for pid in ("gac", "hoe"):
        if click(page, f'[data-dye-id="{pid}"]', 3000):
            picked += 1
    if picked < 2 and dyes.count() >= 2:
        for i in range(2 - picked):
            dyes.nth(i).click(timeout=3000)
    for _ in range(10):
        if enabled(page, '[data-testid="to-sculpt-btn"]'):
            break
        if not click(page, '[data-testid="quick-knead-btn"]', 2000):
            page.wait_for_timeout(300)
    scan(page, lang, "dye", report)
    if not click(page, '[data-testid="to-sculpt-btn"]') or not wait_phase(page, "sculpt"):
        report["failures"].append(f"{lang}: could not reach sculpt phase")
        snap("stuck_dye")
        return
    flow.append("sculpt")

    # --- sculpt: pick an unlocked mascot, tap-assist the two strokes
    if not click(page, '[data-base-id="carp"]:not([disabled])', 3000):
        click(page, "[data-base-id]:not([disabled])", 3000)
    for _ in range(4):
        if enabled(page, '[data-testid="to-style-btn"]'):
            break
        click(page, '[data-testid="sculpt-tap-assist"]', 2500)
        page.wait_for_timeout(350)
    scan(page, lang, "sculpt", report)
    snap("stall_sculpt")
    if not click(page, '[data-testid="to-style-btn"]') or not wait_phase(page, "style"):
        report["failures"].append(f"{lang}: could not reach style phase")
        snap("stuck_sculpt")
        return
    flow.append("style")

    # --- style: fit a prop
    if not click(page, '[data-acc-id="nonla"]', 3000):
        click(page, "[data-acc-id]:not([disabled])", 3000)
    page.wait_for_timeout(400)
    scan(page, lang, "style", report)
    snap("stall_style")
    if not click(page, '[data-testid="to-serve-btn"]') or not wait_phase(page, "serve"):
        report["failures"].append(f"{lang}: could not reach serve phase")
        snap("stuck_style")
        return
    flow.append("serve")

    # --- serve: polite card for the first guest (order 0 wants friendly)
    if not click(page, '[data-tier="friendly"]', 4000):
        click(page, "[data-tier]", 4000)
    if visible(page, '[data-testid="serve-result"]', 8000):
        flow.append("served")
    else:
        report["failures"].append(f"{lang}: serve-result did not appear")
    page.wait_for_timeout(500)
    scan(page, lang, "serve", report)
    snap("stall_serve")


def run_lang(browser, base: str, lang: str, out: Path, ignore, skip_stall: bool) -> dict:
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-US")
    page = ctx.new_page()
    rec = Recorder(page, base, ignore)
    report: dict = {"lang": lang, "flow": [], "scans": [], "failures": []}
    try:
        page.goto(base, wait_until="domcontentloaded", timeout=90000)
        if not visible(page, f'[data-landing-lang="{lang}"]', 60000):
            report["failures"].append(f"{lang}: landing language bar not found")
            return report
        page.locator(f'[data-landing-lang="{lang}"]').first.click()
        page.wait_for_timeout(700)
        ensure_gloss_off_landing(page)
        report["flow"].append("landing")
        check_document(page, lang, report)
        scan(page, lang, "landing", report)
        page.screenshot(path=str(out / f"{lang}_landing.png"))
        if not skip_stall:
            if click(page, '[data-testid="landing-play-btn"]', 8000):
                drive_stall(page, lang, out, report)
                check_document(page, lang, report)
            else:
                report["failures"].append(f"{lang}: Play button not clickable")
    except PwError as exc:
        report["failures"].append(f"{lang}: playwright error: {str(exc).splitlines()[0][:200]}")
    finally:
        report["network_console"] = rec.as_dict()
        if rec.problem_count():
            report["failures"].append(f"{lang}: {rec.problem_count()} console/page/network problem(s)")
        ctx.close()
    return report


def check_overflow(page: Page, where: str, report: dict) -> None:
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth,"
        " clientWidth: document.documentElement.clientWidth })"
    )
    sw = int(metrics["scrollWidth"])
    cw = int(metrics["clientWidth"])
    entry = {"where": where, "scrollWidth": sw, "clientWidth": cw, "ok": sw <= cw}
    report["checks"].append(entry)
    if sw > cw:
        report["failures"].append(f"mobile@{where}: horizontal overflow scrollWidth={sw} > clientWidth={cw}")


def run_mobile(browser, base: str, out: Path, ignore, skip_stall: bool) -> dict:
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="en-US")
    page = ctx.new_page()
    rec = Recorder(page, base, ignore)
    report: dict = {"viewport": "390x844", "checks": [], "shots": [], "failures": []}
    try:
        page.goto(base, wait_until="domcontentloaded", timeout=90000)
        if not visible(page, '[data-landing-lang="en"]', 60000):
            report["failures"].append("mobile: landing language bar not found")
            return report
        page.wait_for_timeout(500)
        check_overflow(page, "landing-en", report)
        p_en = out / "mobile_landing_en.png"
        page.screenshot(path=str(p_en))
        report["shots"].append(str(p_en))

        # Check Russian (longest UI strings) on Landing at 390x844
        if click(page, '[data-landing-lang="ru"]', 4000):
            page.wait_for_timeout(400)
            check_overflow(page, "landing-ru", report)
            p_ru = out / "mobile_landing_ru.png"
            page.screenshot(path=str(p_ru))
            report["shots"].append(str(p_ru))
            click(page, '[data-landing-lang="en"]', 4000)

        if not skip_stall:
            if not click(page, '[data-testid="landing-play-btn"]', 8000) or not visible(
                page, '[data-testid="stall-root"]', 15000
            ):
                report["failures"].append("mobile: could not enter stall")
                return report
            page.wait_for_timeout(500)
            dismiss_overlays(page)
            check_overflow(page, "stall-dye", report)
            p_dye = out / "mobile_stall_dye.png"
            page.screenshot(path=str(p_dye))
            report["shots"].append(str(p_dye))

            # Advance through sculpt -> style -> serve checking mobile overflow at each phase
            for pid in ("gac", "hoe"):
                click(page, f'[data-dye-id="{pid}"]', 3000)
            for _ in range(10):
                if enabled(page, '[data-testid="to-sculpt-btn"]'):
                    break
                if not click(page, '[data-testid="quick-knead-btn"]', 2000):
                    page.wait_for_timeout(250)
            if click(page, '[data-testid="to-sculpt-btn"]') and wait_phase(page, "sculpt"):
                check_overflow(page, "stall-sculpt", report)
                if not click(page, '[data-base-id="carp"]:not([disabled])', 3000):
                    click(page, "[data-base-id]:not([disabled])", 3000)
                for _ in range(4):
                    if enabled(page, '[data-testid="to-style-btn"]'):
                        break
                    click(page, '[data-testid="sculpt-tap-assist"]', 2500)
                    page.wait_for_timeout(300)
                if click(page, '[data-testid="to-style-btn"]') and wait_phase(page, "style"):
                    check_overflow(page, "stall-style", report)
                    if not click(page, '[data-acc-id="nonla"]', 3000):
                        click(page, "[data-acc-id]:not([disabled])", 3000)
                    if click(page, '[data-testid="to-serve-btn"]') and wait_phase(page, "serve"):
                        check_overflow(page, "stall-serve", report)
                        p_srv = out / "mobile_stall_serve.png"
                        page.screenshot(path=str(p_srv))
                        report["shots"].append(str(p_srv))
    except PwError as exc:
        report["failures"].append(f"mobile: playwright error: {str(exc).splitlines()[0][:200]}")
    finally:
        report["network_console"] = rec.as_dict()
        if rec.problem_count():
            report["failures"].append(f"mobile: {rec.problem_count()} console/page/network problem(s)")
        ctx.close()
    return report


def run_anchors(browser, base: str, out: Path, ignore) -> dict:
    ctx = browser.new_context(viewport={"width": 1600, "height": 1000})
    page = ctx.new_page()
    rec = Recorder(page, base, ignore)
    report: dict = {"shots": [], "failures": []}
    try:
        page.goto(urljoin(base, "qa/anchors"), wait_until="domcontentloaded", timeout=90000)
        for t in TIMES:
            if t != "morning":
                page.locator(f'[data-qa-time-btn="{t}"]').click()
            try:
                page.wait_for_selector(f'main[data-qa-ready="true"][data-qa-time="{t}"]', timeout=60000)
            except PwError:
                report["failures"].append(f"qa/anchors: tiles not ready for {t}")
            page.wait_for_timeout(750)  # let the 600ms atmosphere cross-fade settle
            path = out / f"qa_anchors_{t}.png"
            page.screenshot(path=str(path), full_page=True)
            report["shots"].append(str(path))
    except PwError as exc:
        report["failures"].append(f"qa/anchors: {str(exc).splitlines()[0][:200]}")
    finally:
        report["network_console"] = rec.as_dict()
        if rec.problem_count():
            report["failures"].append(f"qa/anchors: {rec.problem_count()} console/page/network problem(s)")
        ctx.close()
    return report


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--url", default="http://localhost:3000", help="Base URL of the running server")
    ap.add_argument("--out", default="verify-out", help="Directory for screenshots + summary.json")
    ap.add_argument("--langs", default=",".join(LANGS), help="Comma list of languages to run")
    ap.add_argument("--skip-anchors", action="store_true", help="Skip the /qa/anchors screenshots")
    ap.add_argument("--skip-mobile", action="store_true", help="Skip the 390x844 mobile overflow check")
    ap.add_argument("--skip-stall", action="store_true", help="Only check the Landing screen per language")
    ap.add_argument("--ignore", default="", help="Regex of console/network messages or URLs to ignore")
    ap.add_argument("--headed", action="store_true", help="Show the browser")
    args = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # JSON summary contains CJK / Cyrillic text

    base = args.url if args.url.endswith("/") else args.url + "/"
    langs = [l.strip() for l in args.langs.split(",") if l.strip()]
    bad = [l for l in langs if l not in LANGS]
    if bad:
        print(f"unknown language(s): {bad}; valid: {LANGS}", file=sys.stderr)
        return 2
    out = Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    ignore = re.compile(args.ignore) if args.ignore else None

    summary: dict = {"url": base, "out": str(out), "langs": {}, "anchors": None, "mobile": None, "failures": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=not args.headed,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
        )
        try:
            probe = browser.new_page()
            probe.goto(base, wait_until="domcontentloaded", timeout=30000)
            probe.close()
        except PwError as exc:
            print(f"cannot reach {base}: {str(exc).splitlines()[0]}", file=sys.stderr)
            browser.close()
            return 2

        if not args.skip_anchors:
            summary["anchors"] = run_anchors(browser, base, out, ignore)
            summary["failures"].extend(summary["anchors"]["failures"])
        if not args.skip_mobile:
            summary["mobile"] = run_mobile(browser, base, out, ignore, args.skip_stall)
            summary["failures"].extend(summary["mobile"]["failures"])
        for lang in langs:
            rep = run_lang(browser, base, lang, out, ignore, args.skip_stall)
            summary["langs"][lang] = rep
            summary["failures"].extend(rep["failures"])
        browser.close()

    summary["ok"] = not summary["failures"]
    (out / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if summary["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
