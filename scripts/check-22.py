"""Run against the local export. Reserve port 4924 for disposable MuMu fixtures."""
import asyncio
from pathlib import Path
from runpy import run_path
from playwright.async_api import async_playwright

IDS = "carp lotus dragon cat dragonfly rabbit phoenix buffalo teu monkey maneki haetae panda rooster matryoshka elephant axolotl bastet giong turtle daruma llama".split()
OUT = Path('build/awakenings')
OUT.mkdir(parents=True, exist_ok=True)
PROBE = run_path(str(Path(__file__).with_name('verify-paired.py')))['PROBE']
KEY = 'tohe_studio_keepsakes_v1'


async def exercise(page, tag, url):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.set_default_timeout(14000)
    await page.bring_to_front()
    await page.goto(url)
    # Allow Chromium on Android to finish reading the manifest before reloading.
    await page.evaluate("""async () => {
        const icon = new Image();
        icon.src = '/icon.svg';
        await icon.decode();
    }""")
    await page.wait_for_timeout(600)
    assert await page.evaluate("k=>localStorage.getItem(k)", KEY) is None, 'Use an empty QA origin'
    try:
        for start in range(0, len(IDS), 8):
            batch = IDS[start:start+8]
            await page.evaluate("""([key,ids]) => {
                const img = document.createElement('canvas').toDataURL();
                localStorage.setItem(key, JSON.stringify(ids.map((id,i)=>({
                    id,baseId:id,dataUrl:img,createdAt:i+1
                }))));
            }""", [KEY,batch])
            await page.reload(wait_until='domcontentloaded')
            await page.evaluate(PROBE)
            await page.wait_for_selector('.stitch-frame-staged',state='attached')
            await page.click('.stitch-film-hud')
            await page.locator('.stitch-modes-keepsake-chip').first.click()
            await page.wait_for_selector('.stitch-tray canvas[data-painted]')
            for i, name in enumerate(batch):
                if i:
                    toggle = page.locator('.stitch-tools-toggle[aria-expanded=false]')
                    if await toggle.is_visible():
                        await toggle.click()
                    await page.locator('.stitch-keepsake-open').nth(i).evaluate('el=>el.click()')
                await page.wait_for_selector(f'canvas[data-figurine="{name}"]')
                await page.evaluate('window.scrollTo(0,0)')
                await page.wait_for_timeout(300)
                before = await page.evaluate('qa.trails')
                await page.click('.stitch-glaze[aria-pressed=false]')
                await page.wait_for_function('n=>qa.trails>n', arg=before, timeout=4000)
                await page.wait_for_timeout(885)
                await page.screenshot(path=OUT/f'{tag}-{name}.jpg', quality=87, scale='css')
                await page.wait_for_timeout(650)
                frames = await page.evaluate('qa.trails') - before
                assert frames > 2 and not errors, (name, frames, errors)
                print(tag,name,frames,flush=True)
    finally:
        await page.evaluate("k=>localStorage.removeItem(k)",KEY)


async def main():
    async with async_playwright() as pw:
        device = await pw.chromium.connect_over_cdp('http://127.0.0.1:4921')
        tab = next(t for t in device.contexts[0].pages if t.url in
                   [f'http://127.0.0.1:{n}/' for n in (4918,4923,4924)])
        desktop = await pw.chromium.launch(channel='chromium',args=['--enable-gpu','--use-angle=d3d11'])
        pc = await desktop.new_page(viewport=dict(width=1440,height=900),locale='vi')
        try:
            results = await asyncio.gather(exercise(pc,'pc','http://127.0.0.1:4918/'),
                exercise(tab,'mumu','http://127.0.0.1:4924/'),return_exceptions=True)
            for result in results:
                if isinstance(result,Exception):
                    raise result
            print('22 awakenings on both devices')
        finally:
            await desktop.close()
            await tab.goto('http://127.0.0.1:4923/',wait_until='domcontentloaded')


if __name__ == '__main__':
    asyncio.run(main())
