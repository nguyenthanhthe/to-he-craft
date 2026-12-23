"""PC projector + Android Chrome. See docs/QA-PC-MUMU.md for ADB routing."""
from pathlib import Path
from math import cos, sin, pi
import cv2
from playwright.sync_api import sync_playwright

out = Path('build/fair')
out.mkdir(exist_ok=True, parents=True)
origin = 'http://127.0.0.1:4923/'
errors = []


def shot(page, name):
    page.wait_for_timeout(400)
    file = out / (name + '.png')
    page.screenshot(path=file)
    size = page.evaluate('[innerWidth, innerHeight, document.documentElement.scrollWidth, document.documentElement.scrollHeight]')
    print(name, size, flush=True)
    assert size[2] <= size[0] + 1
    return file


def qr(page, name):
    file = shot(page, name)
    code = cv2.QRCodeDetector().detectAndDecode(cv2.imread(str(file)))[0]
    print('QR', code, flush=True)
    assert code == origin + '?join'
    return code


def start(page):
    page.click('.fair-copy button')
    page.wait_for_selector('.carp-colors button:enabled')
    page.click('.carp-colors button:first-child')


def finish(page, tag):
    cdp = page.context.new_cdp_session(page)

    def drag(points):
        if tag == 'mumu':
            for i, (px, py) in enumerate(points):
                cdp.send('Input.dispatchTouchEvent', dict(type='touchStart' if not i else 'touchMove',
                                                         touchPoints=[dict(x=px, y=py)]))
            cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
        else:
            page.mouse.move(*points[0])
            page.mouse.down()
            for point in points[1:]:
                page.mouse.move(*point)
            page.mouse.up()
        page.wait_for_timeout(200)

    def centre():
        b = page.locator('.stitch-tray').bounding_box()
        return b['x']+b['width']/2, b['y']+b['height']*.49, min(b['width']*.84, b['height']*.88)*1.017

    x, y, size = centre()
    action = page.locator('.carp-demo .stitch-action')
    for _ in range(6):
        drag([(x+size*.26*cos(i*pi/10), y+size*.26*sin(i*pi/10)) for i in range(21)])
        if action.is_enabled():
            break
    assert action.is_enabled()
    assert action.evaluate('el=>el.getBoundingClientRect().bottom <= innerHeight')
    action.click()
    page.wait_for_selector('[data-step="2"]')
    page.wait_for_timeout(350)
    x, y, size = centre()
    for top, bottom in [(.13, .29), (-.26, .05)]:
        drag([(x+.015*size, y+size*(top+(bottom-top)*i/12)) for i in range(13)])
    page.wait_for_selector('[data-step="3"]')
    page.click('.switch-fair-language')
    action.click()
    page.wait_for_selector('[data-step="4"]')
    shot(page, tag+'-gift')
    if tag == 'pc':
        page.click('.fair-share')
        qr(page, 'end-qr')
        page.keyboard.press('Escape')
        with page.expect_download() as download:
            page.click('.carp-gift button')
        download.value.save_as(out / 'card.png')
    else:
        # Check the PNG handed to Android without adding files to the user's Downloads.
        page.evaluate("""() => {
          const click = HTMLAnchorElement.prototype.click;
          HTMLAnchorElement.prototype.click = function () {
            if (this.download) { window.card = this.href; return; }
            click.call(this);
          };
        }""")
        page.click('.carp-gift button')
        page.wait_for_function("window.card?.startsWith('data:image/png;base64,iVBOR')")
    cdp.detach()


def run(pc, phone):
    for page in (pc, phone):
        page.set_default_timeout(10000)
        page.on('pageerror', lambda e: errors.append(str(e)))
    pc.goto(origin + '?stage&test=private#sample')
    pc.wait_for_selector('.fair-qr svg')
    for w, h in [(1024, 768), (1920, 1080), (1366, 768)]:
        pc.set_viewport_size(dict(width=w, height=h))
        url = qr(pc, 'stage-' + str(w))
    phone.bring_to_front()
    phone.goto(url)
    phone.wait_for_selector('.fair-copy')
    shot(phone, 'join')
    phone.click('.fair-languages [lang=en]')
    start(phone)
    shot(phone, 'mumu-dough')
    start(pc)
    shot(pc, 'pc-dough')
    pc.click('.fair-share')
    qr(pc, 'dialog')
    pc.keyboard.press('Escape')
    pc.click('.stitch-back')
    pc.wait_for_selector('.fair-copy')
    assert phone.locator('.carp-demo').get_attribute('data-step') == '1'
    start(pc)
    finish(phone, 'mumu')
    finish(pc, 'pc')
    pc.click('.stitch-back')
    pc.click('.fair-return')
    pc.wait_for_selector('.present-fair:visible')
    shot(pc, 'village')
    pc.click('.present-fair')
    pc.wait_for_selector('.fair-qr svg')
    pc.reload()
    pc.wait_for_selector('.fair-qr svg')
    assert not errors, errors


with sync_playwright() as playwright:
    desktop = playwright.chromium.launch(channel='chromium', args=['--enable-gpu', '--use-angle=d3d11'])
    device = playwright.chromium.connect_over_cdp('http://127.0.0.1:4921')
    phone = next(p for p in device.contexts[0].pages if p.url in (origin, 'http://127.0.0.1:4918/'))
    original = phone.url
    try:
        run(desktop.new_page(locale='vi'), phone)
    finally:
        phone.goto(original)
        desktop.close()
