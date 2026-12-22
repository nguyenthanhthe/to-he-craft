"""Run desktop Chromium and an ADB-forwarded MuMu Chromium tab together.
Requires the local QA export on 4918 and a dedicated MuMu tab already open there.
Reverse device port 4923 to the export for isolated QA saves. Optionally set
MUMU_SERIAL to exercise Home and re-open Chromium on the specified emulator.
"""
import asyncio
import os
import tempfile
from pathlib import Path

from playwright.async_api import async_playwright, expect

URL = 'http://127.0.0.1:4918/'
DEVICE_URL = 'http://127.0.0.1:4923/'
OUTPUT = Path(os.environ.get('QA_SCREENSHOT_DIR', tempfile.gettempdir()))
OUTPUT.mkdir(parents=True, exist_ok=True)

# Observe the app's final Web Audio gain, without routing to another speaker output.
PROBE = """() => {
  const connect = AudioNode.prototype.connect;
  const start = OscillatorNode.prototype.start;
  const draw = WebGL2RenderingContext.prototype.drawArrays;
  const meters = [];
  window.qa = {notes: 0, trails: 0, states: [], peak: () => Math.max(0, ...meters.map(m => {
    const data = new Float32Array(m.fftSize);
    m.getFloatTimeDomainData(data);
    return Math.max(...data.map(Math.abs));
  }))};
  AudioNode.prototype.connect = function(dest, ...args) {
    if (dest === this.context.destination && this instanceof GainNode) {
      const meter = this.context.createAnalyser();
      this.context.addEventListener('statechange', () => qa.states.push(this.context.state));
      meter.fftSize = 4096;
      connect.call(this, meter);
      meters.push(meter);
    }
    return connect.call(this, dest, ...args);
  };
  OscillatorNode.prototype.start = function(...args) {
    qa.notes++;
    return start.apply(this, args);
  };
  WebGL2RenderingContext.prototype.drawArrays = function(mode, first, count) {
    if (mode === this.POINTS && count === 108) qa.trails++;
    return draw.call(this, mode, first, count);
  };
}"""


async def run(p, mobile):
    tag = 'mumu' if mobile else 'pc'
    if mobile:
        browser = await p.chromium.connect_over_cdp('http://127.0.0.1:4921')
        page = next(t for t in browser.contexts[0].pages if t.url in [URL, DEVICE_URL])
        await page.bring_to_front()
    else:
        browser = await p.chromium.launch(executable_path=p.chromium.executable_path,
                                          args=['--enable-unsafe-swiftshader'])
        page = await browser.new_page(viewport={'width': 1440, 'height': 900}, locale='vi')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(str(r.status) + r.url) if r.status >= 400 else None)
    page.set_default_timeout(18000)

    async def shot(name):
        print(tag, name, await page.evaluate('''() => [innerWidth, innerHeight,
              document.documentElement.scrollWidth, qa.peak(), qa.notes, qa.trails]'''), flush=True)
        assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        await page.screenshot(path=OUTPUT / f'{tag}-{name}.jpg', type='jpeg', quality=88)

    async def press(selector):
        if mobile:
            # CDP on Android does not always advertise hasTouch to Playwright.
            el = page.locator(selector)
            await el.wait_for()
            await el.scroll_into_view_if_needed()
            await el.evaluate("""el => {
              const r = el.getBoundingClientRect();
              if (el.closest('.stitch-tools') && r.top < innerHeight * .5)
                window.scrollBy(0, r.top - innerHeight * .65);
            }""")
            await page.wait_for_timeout(120)
            box = await el.bounding_box()
            point = dict(x=box['x'] + box['width']/2, y=box['y'] + box['height']/2)
            await session.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[point]))
            await session.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
        else:
            await page.locator(selector).click()

    session = await page.context.new_cdp_session(page)
    if mobile:
        # Playwright pins document focus by default, hiding Android Home events.
        await session.send('Emulation.setFocusEmulationEnabled', {'enabled': False})
    try:
        await page.add_init_script('(' + PROBE + ')()')
        await page.goto(DEVICE_URL if mobile else URL, wait_until='domcontentloaded')
        await page.wait_for_selector('.stitch-film')
        await page.wait_for_timeout(750)
        await press('.film-sound button')
        await page.wait_for_function('qa.peak() > .0001')
        await press('.stitch-film-hud')
        toggle = page.locator('.stitch-audio-toggle')
        await toggle.wait_for()
        original = await toggle.get_attribute('aria-pressed')
        if original == 'false':
            await press('.stitch-audio-toggle')
        await page.wait_for_function('qa.peak() > .0001')
        await shot('menu')
        await press('.stitch-audio-toggle')
        await page.wait_for_timeout(400)
        assert await page.evaluate('qa.peak() === 0')
        await press('.stitch-audio-toggle')
        await page.wait_for_function('qa.peak() > .0001')
        await press('.village-replay')
        await page.wait_for_selector('.village-light')
        await page.wait_for_timeout(1950)
        await shot('spirit')
        await page.wait_for_selector('.stitch-modes')
        await press('.stitch-choices button:last-child')
        await page.wait_for_selector('.stitch-glaze:enabled')
        await page.wait_for_timeout(650)
        await shot('free')
        assert await page.evaluate('!!document.querySelector(".stitch-tray canvas").getContext("webgl2")')
        async with page.expect_response(lambda r: '/audio/voice/vi/base_' in r.url) as voice:
            await press('.stitch-pronounce')
        assert (await voice.value).ok
        await page.wait_for_timeout(500)
        await shot('voice')
        before = await page.evaluate('qa.notes')
        await press('.stitch-glaze')
        await page.wait_for_function('qa.trails > 0')
        await page.wait_for_timeout(450)
        await shot('glaze')
        assert await page.evaluate('qa.notes') == before + 10
        await press('.stitch-tray button[aria-label="360°"]')
        await page.wait_for_timeout(800)
        await shot('orbit')
        await page.wait_for_timeout(1300)
        await press('.stitch-audio-toggle')
        await page.wait_for_timeout(300)
        await expect(page.locator('.stitch-pronounce')).to_be_disabled()
        await press('.stitch-glaze')
        await press('.stitch-glaze')
        await page.wait_for_timeout(250)
        assert await page.evaluate('qa.peak() === 0')
        await press('.stitch-audio-toggle')
        await page.wait_for_function('qa.peak() > .0001')
        await page.evaluate("""() => {
            window.ext = document.querySelector('.stitch-tray canvas').getContext('webgl2')
                .getExtension('WEBGL_lose_context');
            ext.loseContext();
        }""")
        await page.wait_for_selector('.stitch-renderer-state')
        await page.wait_for_timeout(450)
        await page.evaluate('ext.restoreContext()')
        await page.wait_for_selector('.stitch-glaze:enabled')
        await shot('restored')
        assert await page.locator('.stitch-swatch').evaluate_all("""buttons =>
          new Set(buttons.filter(b => getComputedStyle(b).backgroundImage === 'none')
            .map(b => getComputedStyle(b).backgroundColor)).size >= 5""")
        await page.locator('input[max="6.28"]').fill('4.75')
        await page.locator('select:has(option[value="lantern"]):has(option[value="golden"])').select_option('lantern')
        await press('.stitch-swatch:nth-child(2)')
        await press('.stitch-part-palette-head button[aria-pressed]')
        await press('.stitch-brush-toggle')
        canvas = page.locator('[data-testid="bench-canvas"]')
        await canvas.scroll_into_view_if_needed()
        await page.wait_for_timeout(300)
        box = await canvas.bounding_box()
        x, y = box['x'] + box['width'] * .48, box['y'] + box['height'] * .36
        if mobile:
            for i in range(8):
                point = dict(x=x+i*3, y=y+i)
                await session.send('Input.dispatchTouchEvent',
                                   dict(type='touchMove' if i else 'touchStart', touchPoints=[point]))
                await page.wait_for_timeout(45)
            await session.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
        else:
            await page.mouse.move(x, y)
            await page.mouse.down()
            await page.mouse.move(x+28, y+12, steps=10)
            await page.mouse.up()
        await shot('lantern')
        await press('.stitch-keepsake-btn')
        await page.wait_for_selector('.stitch-keepsake-open')
        saved = await page.evaluate("JSON.parse(localStorage.getItem('tohe_studio_keepsakes_v1'))[0].snapshot")
        print(tag, 'brush ops', len(saved.get('sculptOps', [])), flush=True)
        assert saved.get('sculptOps') and saved['solidPrimary'] and saved['swirlAngle'] == 4.75
        await press('.stitch-back')
        await press('.stitch-modes-keepsake-chip:first-child')
        await expect(page.locator('input[max="6.28"]')).to_have_value('4.75')
        await expect(page.locator('.stitch-glaze')).to_have_attribute('aria-pressed', 'true')
        await expect(page.locator('.stitch-part-palette-head button[aria-pressed]')).to_have_attribute('aria-pressed', 'true')
        await shot('reopened')
        await press('.stitch-back')
        await press('.stitch-orders')
        await page.wait_for_selector('.stitch-action-cta')
        await press('.stitch-action-cta')
        await page.wait_for_selector('[data-testid="quick-knead-btn"]:enabled')
        await press('[data-testid="quick-knead-btn"]')
        await page.wait_for_timeout(700)
        await shot('challenge')
        if mobile and os.environ.get('MUMU_SERIAL'):
            async def adb(*args):
                proc = await asyncio.create_subprocess_exec('adb', '-s', os.environ['MUMU_SERIAL'],
                                                            'shell', *args)
                assert await proc.wait() == 0
            timer = page.locator('[role="timer"]')
            before = int((await timer.inner_text()).rstrip('s'))
            await adb('input', 'keyevent', 'KEYCODE_HOME')
            await asyncio.sleep(4)
            await adb('monkey', '-p', 'com.android.chromium', '-c', 'android.intent.category.LAUNCHER', '1')
            await page.wait_for_function('!document.hidden && qa.peak() > .0001')
            after = int((await timer.inner_text()).rstrip('s'))
            states = await page.evaluate('qa.states')
            print(tag, 'Home and resume', before, after, states, flush=True)
            assert before - after <= 2 and 'suspended' in states and states[-1] == 'running'
        for _ in range(7):
            if await page.locator('.stitch-tools > .stitch-action').is_enabled():
                break
            await press('[data-testid="quick-knead-btn"]')
            await page.wait_for_timeout(150)
        await press('.stitch-tools > .stitch-action')
        await press('.stitch-tools > button:last-child')
        await page.wait_for_timeout(300)
        await press('.stitch-tools > button:last-child')
        await page.wait_for_selector('.stitch-glaze')
        await press('.stitch-tools > .stitch-action')
        await page.wait_for_selector('.stitch-tools [role="status"]')
        for index in (2, 3, 1):
            await press(f'.stitch-tools > button:nth-of-type({index})')
            await page.wait_for_timeout(300)
            if await page.locator('.stitch-reward-box').count():
                break
        await page.wait_for_selector('.stitch-reward-box')
        await shot('delivery')
        await press('.stitch-back')
        await page.wait_for_selector('.stitch-modes')
        if original == 'false':
            await press('.stitch-audio-toggle')
        assert not errors, errors
        print(tag, 'PASS', flush=True)
    finally:
        print(tag, 'errors', errors[:4], flush=True)
        if mobile:
            await page.goto(URL, wait_until='domcontentloaded')
        await session.detach()
        if not mobile:
            await browser.close()


async def main():
    async with async_playwright() as p:
        results = await asyncio.gather(run(p, False), run(p, True), return_exceptions=True)
        for result in results:
            if isinstance(result, BaseException):
                raise result


if __name__ == '__main__':
    asyncio.run(main())
