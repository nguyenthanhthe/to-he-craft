# Run after npm run build. No web server or external requests.
from pathlib import Path
import os
from urllib.parse import urlparse, unquote
from math import cos, sin, pi
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / 'out'
shots = root / 'build' / 'carp'
shots.mkdir(parents=True, exist_ok=True)


def offline(route):
    url = urlparse(route.request.url)
    file = (out / (unquote(url.path).lstrip('/') or 'index.html')).resolve()
    if url.hostname == 'demo.invalid' and file.is_relative_to(out) and file.is_file():
        route.fulfill(path=file)
    else:
        route.abort()


def run(browser, width, height, lang):
    context = browser.new_context(viewport=dict(width=width, height=height),
                                  locale=lang, has_touch=width < 600, service_workers='block')
    context.route('**/*', offline)
    page = context.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script(f"localStorage.setItem('tohe_studio_lang_v1', '{lang}')")
    page.goto('https://demo.invalid/', wait_until='domcontentloaded')
    page.wait_for_selector('.stitch-film-skip-pill')
    if width < 600:
        page.tap('.stitch-film-skip-pill')
    else:
        page.wait_for_selector('.stitch-frame[data-shot="1"] img', timeout=10000)
        page.wait_for_selector('.film-invitation', timeout=20000)
        page.wait_for_timeout(3100)
        page.screenshot(path=shots / 'invitation.jpg')
        page.wait_for_selector('.stitch-orders')
        page.click('.village-replay')
        page.wait_for_selector('.stitch-film-skip-pill')
        page.keyboard.press('Escape')
    page.wait_for_selector('.stitch-orders')
    page.screenshot(path=shots / f'{width}-village.jpg')
    page.click('.stitch-choices button:first-child')
    demo = page.locator('.carp-demo')

    def shot(name):
        page.wait_for_timeout(450)
        page.screenshot(path=shots / f'{width}-{name}.jpg', full_page=True)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

    def switch(code):
        page.click('.stitch-lang-btn')
        page.locator('.stitch-lang-option').filter(has=page.locator('.stitch-lang-opt-code', has_text=code.upper())).click()
        page.wait_for_selector(f'main[lang="{code}"]')

    page.click('.carp-colors button:first-child')
    shot('dough')
    box = page.locator('.stitch-tray').bounding_box()
    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
    r = min(box['width'], box['height']) * .22
    action = demo.locator('.stitch-action')
    mouse = page.mouse
    cdp = context.new_cdp_session(page)

    def drag(points):
        if width < 600:
            for i, (px, py) in enumerate(points):
                cdp.send('Input.dispatchTouchEvent', {
                    'type': 'touchMove' if i else 'touchStart',
                    'touchPoints': [dict(x=px, y=py)]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            mouse.move(*points[0])
            mouse.down()
            for point in points[1:]:
                mouse.move(*point)
            mouse.up()
        page.wait_for_timeout(150)

    for _ in range(6):
        drag([(x+r*cos(i*pi/12), y+r*sin(i*pi/12)) for i in range(25)])
        if action.is_enabled():
            break
    assert action.is_enabled()
    action.click()
    mouse.click(x,y)
    assert demo.get_attribute('data-step') == '2'
    drag([(x-r+i*r/5,y) for i in range(11)])
    page.wait_for_selector('[data-missed=true]')
    size = min(box['width']*.84,box['height']*.88)*1.017
    for n,(top,bottom) in enumerate([(.13,.29),(-.26,.05)]):
        drag([(x+.015*size,y-.01*box['height']+size*(top+(bottom-top)*i/14)) for i in range(15)])
        if n == 0:
            switch('en' if lang == 'vi' else 'vi')
            shot('stroke')
    page.wait_for_selector('[data-step="3"]')
    page.click('.carp-undo')
    page.wait_for_selector('[data-step="2"]')
    drag([(x+.015*size,y-.01*box['height']+size*(-.26+.31*i/14)) for i in range(15)])
    page.wait_for_selector('[data-step="3"]')
    shot('carp')
    action.click()
    page.wait_for_selector('blockquote')
    shot('hat')
    page.fill('.carp-gift [data-gift-input="name"]', 'Bà')
    with page.expect_download() as download:
        page.click('.carp-gift [data-gift-action="download"]')
    file = shots / f'{width}-gift.png'
    download.value.save_as(file)
    assert file.read_bytes()[:8] == bytes.fromhex('89504e470d0a1a0a')
    switch(lang)
    assert ('hội làng' if lang == 'vi' else 'village fair') in page.inner_text('blockquote')
    action.click()
    page.get_by_text('Đã lưu trên máy' if lang == 'vi' else 'Saved on this device').click()
    if width >= 960:
        page.click('.fair-invitation')
        page.click('[data-prop=shelf]')
        page.wait_for_selector('.booth-preview figcaption')
        assert page.locator('.booth-works button[aria-pressed=true]').count() == 1
        page.screenshot(path=shots / 'gallery.jpg')
        page.click('.craft-booth dialog footer button')
        page.wait_for_selector('main[data-trip]', state='detached')
    else:
        page.click('.stitch-modes-keepsake-chip')
    page.wait_for_selector('[data-scene="free"] .stitch-tray canvas[data-painted]')
    shot('reopened')
    assert not page.locator('[role=timer]').count()
    assert not errors, errors
    print(width, 'OK', flush=True)
    context.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(**(
            dict(channel='chromium', args=['--enable-gpu', '--use-angle=d3d11'])
            if os.getenv('TOHE_D3D11') == '1' else dict(args=['--enable-unsafe-swiftshader'])))
        run(browser, 1366, 768, 'vi')
        run(browser, 390, 844, 'en')
        browser.close()
