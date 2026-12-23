from pathlib import Path
from math import cos, sin, pi
from playwright.sync_api import sync_playwright
out=Path('build/marks')
out.mkdir(exist_ok=True)
def start(page):
    page.click('.fair-copy button')
    page.wait_for_selector('.carp-colors button:enabled')
    page.click('.carp-colors button:first-child')


def finish(page, tag, side):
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

    page.wait_for_timeout(650)
    print(tag,centre(),flush=True)
    page.screenshot(path=out/f'{tag}-before.png')
    def gesture(a,b,c,d,n=12):
        drag([(x+size*(a+(c-a)*i/n),y+size*(b+(d-b)*i/n)) for i in range(n+1)])
    if tag == 'pc':
        page.mouse.move(x+size*.1,y+size*.14)
        page.mouse.down()
        page.mouse.move(x+size*.18,y+size*.2)
        page.evaluate("""() => {
          const canvas=document.querySelector('[data-testid=bench-canvas]');
          canvas.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,bubbles:true}));
        }""")
        page.mouse.up()
    gesture(.1*side,.14,.22*side,.205)
    page.click('[data-carp-tool=scale]')
    page.wait_for_timeout(650)
    for i in [-1,0,1]:
        gesture(.092*i,-.096+.022*i*side,.092*i+.018,-.096+.022*i*side,3)
    page.screenshot(path=out/f'{tag}-{"left" if side<0 else "right"}-detail.png')
    page.wait_for_selector('.carp-demo [role=status] b:text("3/12")')
    page.click('.carp-undo')
    page.wait_for_selector('.carp-demo [role=status] b:text("2/12")')
    gesture(.008,-.015,.04,-.015,3)
    page.click('[data-carp-tool=turn]')
    gesture(0,0,.02,0,5)
    page.click('.switch-fair-language')
    action.click()
    page.wait_for_timeout(1700)
    page.screenshot(path=out/f'{tag}-{"left" if side<0 else "right"}-gift.png')
    action.click()
    page.wait_for_timeout(400)
    marks=page.evaluate("JSON.parse(localStorage.tohe_studio_keepsakes_v1)[0].snapshot.dna.carpForm")
    print('saved',marks,flush=True)
    assert len(marks)==4 and marks[0][0 if side<0 else 2]>47
    assert marks[0][2 if side<0 else 0] == 42, "other lobe was edited"
    cdp.detach()
    return marks


def run(page, tag):
    origin = 'http://127.0.0.1:4924/' if tag=='mumu' else 'http://127.0.0.1:4918/'
    url = origin+('?join' if tag=='mumu' else '?stage')
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.bring_to_front()
    page.goto(url)
    page.wait_for_selector('.fair-copy')
    assert page.evaluate('localStorage.getItem("tohe_studio_keepsakes_v1")') is None
    try:
        forms=[]
        for side in [-1,1]:
            if side==1:
                page.reload()
            start(page)
            forms.insert(0,finish(page,tag,side))
        for idx in range(2):
            page.goto(url)
            page.reload()
            if tag == 'mumu':
                page.click('.fair-collection > button')
                page.screenshot(path=out/'mumu-shelf.png')
            else:
                page.click('.fair-return')
            assert forms==page.evaluate('JSON.parse(localStorage.tohe_studio_keepsakes_v1).map(i=>i.snapshot.dna.carpForm)')
            page.locator('.fair-shelf button' if tag=='mumu' else '.stitch-modes-keepsake-chip').nth(idx).click()
            page.wait_for_selector('[data-scene=free] canvas[data-painted]')
            page.wait_for_timeout(600)
            page.screenshot(path=out/f'{tag}-reopened-{idx}.png')
        assert not errors,errors
    finally:
        page.evaluate('localStorage.removeItem("tohe_studio_keepsakes_v1")')


with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chromium',args=['--enable-gpu','--use-angle=d3d11'])
    pc=browser.new_page(locale='vi',viewport=dict(width=1366,height=768))
    run(pc,'pc')
    browser.close()
    device=pw.chromium.connect_over_cdp('http://127.0.0.1:4921')
    phone=next(t for t in device.contexts[0].pages if t.url=='http://127.0.0.1:4918/')
    try:
        run(phone,'mumu')
    finally:
        phone.goto('http://127.0.0.1:4918/')
