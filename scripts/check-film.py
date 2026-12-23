# Offline visual checkpoints. Run after npm run build.
from pathlib import Path
import os
from runpy import run_path
from playwright.sync_api import sync_playwright

probe = run_path(str(Path(__file__).with_name('verify-paired.py')))['PROBE']
qa = run_path(str(Path(__file__).with_name('check-carp.py')))
shots = qa['shots'].parent / 'cinema'
shots.mkdir(exist_ok=True)


def check(browser, w, h):
    page = browser.new_page(viewport=dict(width=w, height=h), locale='vi')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', qa['offline'])
    page.add_init_script('(' + probe + ')()')
    page.goto('https://demo.invalid/', wait_until='domcontentloaded')
    page.wait_for_selector('.stitch-frame[data-shot="1"] img')
    assert not page.locator('canvas').count()
    # Sample in the page so screenshot encoding cannot hide a short dissolve.
    page.evaluate('''() => {
        window.blends = new Set();
        function sample() {
          const frames = document.querySelectorAll('.stitch-frame:not(.stitch-frame-staged)');
          if (!frames.length) return;
          if (frames.length === 2 && +getComputedStyle(frames[0]).opacity === 1) {
            const alpha = +getComputedStyle(frames[1]).opacity;
            if (alpha > .1 && alpha < .95) blends.add(+frames[1].dataset.shot);
          }
          requestAnimationFrame(sample);
        }
        sample();
    }''')
    # No interaction needed from navigation to the menu.
    for i in range(1, 9):
        frame = page.locator(f'.stitch-frame:not(.stitch-frame-staged)[data-shot="{i}"]')
        frame.wait_for(state="attached", timeout=5500)
        page.wait_for_timeout(1750 if i == 8 else 560)
        assert frame.locator('img').evaluate('el=>el.complete && el.naturalWidth > 0')
        page.screenshot(path=shots / f'stitch-{w}-{i}.jpg', quality=90)
    assert page.evaluate('[...blends]') == list(range(2, 9))
    page.wait_for_selector('.river-gift .carp-print')
    page.wait_for_timeout(1600)
    page.screenshot(path=shots / f'stitch-{w}-river.jpg', quality=90)
    page.wait_for_selector('.stitch-orders', timeout=6500)
    page.click('.village-replay')
    page.wait_for_selector('.stitch-frame img')
    page.mouse.click(w//2, h//2)
    page.wait_for_selector('.stitch-film-hud')
    audio = page.locator('.film-sound button')
    if audio.get_attribute('aria-pressed') == 'false':
        audio.click()
    page.wait_for_function('qa.peak() > .0001', timeout=6000)
    audio.click()
    page.wait_for_timeout(420)
    assert page.evaluate('qa.peak() === 0')
    audio.click()
    page.wait_for_function('qa.peak() > .0001', timeout=6000)
    page.keyboard.press('Escape')
    page.wait_for_selector('.stitch-orders')
    page.emulate_media(reduced_motion='reduce')
    page.click('.village-replay')
    page.wait_for_selector('.stitch-frame img')
    page.click('.stitch-film-hud')
    page.wait_for_selector('.stitch-orders')
    assert not errors, errors
    print(w, 'OK', flush=True)
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(**(
            dict(channel='chromium', args=['--enable-gpu', '--use-angle=d3d11'])
            if os.getenv('TOHE_D3D11') == '1' else dict(args=['--enable-unsafe-swiftshader'])))
    check(browser, 960, 540)
    check(browser, 390, 844)
    browser.close()
