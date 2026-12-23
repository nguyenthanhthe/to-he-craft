# Requires ADB routing as described in docs/QA-PC-MUMU.md.
import asyncio
import json
import sys
from runpy import run_path
from pathlib import Path
import os
from playwright.async_api import async_playwright

helpers = run_path(str(Path(__file__).with_name('verify-paired.py')))
out = Path('build/paired-film')
out.mkdir(exist_ok=True, parents=True)
measure = '''() => {
  const start=performance.now(), shots=[], fades=new Set(), gaps=[];
  let glow=0, path=0, spark=0, travel=0, peak=0, last=0, count=0;
  function sample(now) {
    const frames=[...document.querySelectorAll('.stitch-frame:not(.stitch-frame-staged)')];
    const f=frames.at(-1);
    if(f) {
      const n=Number(f.dataset.shot);
      if(n!==last) {shots.push([n,Math.max(0,Math.round(now-start))]);last=n;}
      if(frames.length===2 && +getComputedStyle(f).opacity>0 && +getComputedStyle(f).opacity<1
        && +getComputedStyle(frames[0]).opacity===1) fades.add(n);
      if(!frames.some(frame=>frame.querySelector('img').naturalWidth)) gaps.push(now-start);
      const [dot,halo]=f.querySelectorAll('.village-light circle');
      if(dot && halo){
        glow=Math.max(glow,+getComputedStyle(halo).opacity);
        spark=Math.max(spark,+getComputedStyle(dot).opacity);
        travel=Math.max(travel,parseFloat(getComputedStyle(dot).offsetDistance)||0);
        path=Math.max(path,+getComputedStyle(f.querySelector('.village-light path')).opacity);
      }
      if(count++%6===0) peak=Math.max(peak,qa.peak());
    }
    if(document.querySelector('.stitch-modes')){
      window.result={shots,fades:[...fades],glow,path,spark,travel,peak,blank:gaps.length,
        ms:Math.round(now-start),fps:Math.round(count*1000/(now-start)),size:[innerWidth,innerHeight],
        heapMB:Math.round(performance.memory.usedJSHeapSize/1048576),
        loadMs:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)};
      return;
    }
    requestAnimationFrame(sample);
  }
  window.result=null;
  requestAnimationFrame(sample);
}'''


async def run(page, mobile, gate):
    tag = 'mumu' if mobile else 'pc'
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(str(r.status)+r.url) if r.status>=400 else None)
    page.set_default_timeout(21000)
    session = await page.context.new_cdp_session(page)
    await page.add_init_script('('+helpers['PROBE']+')()')
    await page.bring_to_front()

    async def press(selector):
        button = page.locator(selector)
        await button.wait_for()
        await page.wait_for_selector('main[data-trip]',state='detached')
        if not mobile:
            return await button.click()
        await button.scroll_into_view_if_needed()
        await page.wait_for_timeout(160)
        box = await button.bounding_box()
        pt = dict(x=box['x']+box['width']/2, y=box['y']+box['height']/2)
        await session.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[pt]))
        await session.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))

    async def shot(label):
        await page.screenshot(path=out/f'{tag}-{label}.jpg',quality=86,scale="css")

    await gate.wait()
    await page.goto(helpers['DEVICE_URL' if mobile else 'URL'], wait_until='domcontentloaded')
    await page.wait_for_selector('.stitch-film-hud')
    if '--quick' in sys.argv:
        await press('.stitch-film-hud')
        await booth(page,press,shot)
        assert not errors, errors
        print(tag,'booth OK',flush=True)
        return
    for n in range(2):
        if n:
            await press('.village-replay')
            await page.wait_for_selector('.stitch-film-hud')
        await page.evaluate(measure)
        if n:
            toggle = '.film-sound button'
            if await page.get_attribute(toggle,'aria-pressed') == 'false':
                await press(toggle)
            await page.wait_for_function('qa.peak()>.0001',timeout=4000)
            await press(toggle)
            await page.wait_for_timeout(450)
            assert await page.evaluate('qa.peak()===0'),tag
            await press(toggle)
            await page.wait_for_function('qa.peak()>.0001',timeout=4000)
        await page.wait_for_selector('.village-light',state='attached')
        await page.wait_for_function(
            'Number(getComputedStyle(document.querySelector(".village-light circle:last-child")).opacity)>.65'
            if n else 'Number(getComputedStyle(document.querySelector(".village-light path")).opacity)>.65',
            timeout=3400)
        await shot('glow' if n else 'trail')
        await page.wait_for_function('window.result')
        info=await page.evaluate('window.result')
        print(tag,n,info,errors,flush=True)
        (out/f'{tag}-{n}.json').write_text(json.dumps(dict(info, errors=errors),indent=2))
        assert info['peak'] > .0001 if n else info['peak'] == 0
        assert [x[0] for x in info['shots']]==[1,2,3,4,5,6,7,8]
        assert info['fades']==[2,3,4,5,6,7,8] and not info['blank']
        assert min(info[k] for k in ['glow','path','spark'])>.65 and info['travel']>90
        assert 16500<info['ms']<21000 and not errors
    await press('.village-replay')
    await press('.stitch-film-hud')
    await page.wait_for_selector('.stitch-modes')
    await shot('menu')
    if '--booth' in sys.argv:
        await booth(page,press,shot)
    assert not errors, errors
    print(tag,'OK',flush=True)


async def guided_carp(page, press, shot):
    import math
    mobile=await page.evaluate('innerWidth<800')
    session=await page.context.new_cdp_session(page)
    await page.wait_for_selector('main[data-trip]',state='detached')
    await page.wait_for_selector('.carp-colors button:enabled')
    await press('.carp-colors button:first-child')
    await page.wait_for_timeout(200)
    async def drag(points):
        if mobile:
            for i,(px,py) in enumerate(points):
                await session.send('Input.dispatchTouchEvent',dict(
                    type='touchStart' if not i else 'touchMove', touchPoints=[dict(x=px,y=py)]))
            await session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        else:
            await page.mouse.move(*points[0])
            await page.mouse.down()
            for pt in points[1:]:
                await page.mouse.move(*pt)
            await page.mouse.up()
        await page.wait_for_timeout(200)

    async def centre():
        box=await page.locator('.carp-demo .stitch-tray').bounding_box()
        return box['x']+box['width']/2,box['y']+box['height']*.49,min(box['width']*.84,box['height']*.88)*1.017

    x,y,size=await centre()
    for _ in range(5):
        await drag([(x+size*.26*math.cos(i*math.pi/10),y+size*.26*math.sin(i*math.pi/10)) for i in range(21)])
        if await page.locator('.carp-demo .stitch-action').is_enabled():
            break
    await press('.carp-demo .stitch-action')
    await page.wait_for_selector('[data-step="2"]')
    await page.evaluate('window.scrollTo(0,0)')
    await page.wait_for_timeout(350)
    x,y,size=await centre()
    await drag([(x+size*(i/18-.26),y) for i in range(10)])
    await page.wait_for_selector('[data-missed=true]')
    for top,bottom in [(.13,.29),(-.26,.05)]:
        await drag([(x+.015*size,y+size*(top+(bottom-top)*i/12)) for i in range(13)])
    await page.wait_for_selector('[data-step="3"]')
    before=await page.evaluate('[qa.notes,qa.trails]')
    await press('.carp-demo .stitch-action')
    await page.wait_for_selector('[data-step="4"]')
    await page.wait_for_function('b=>qa.notes>=b[0]+10 && qa.trails>b[1]',arg=before)
    await page.wait_for_timeout(840)
    await shot('carp-awake')
    await page.wait_for_timeout(850)
    before=await page.evaluate('[qa.notes,qa.trails]')
    await press('.carp-demo .replay-awakening')
    await page.wait_for_function('b=>qa.notes>=b[0]+10 && qa.trails>b[1]',arg=before)
    await session.detach()


async def booth(page,press,shot):
    await page.evaluate('''() => {
      window.trips=[];
      let last;
      function track(t) {
        const dir=document.querySelector('main')?.dataset.trip;
        if(dir){
          if(!last){
            last={dir,start:t,frames:0,steps:0,flashes:0,peak:0,prev:t};
            trips.push(last);
          }
          const opacity=Number(getComputedStyle(document.querySelector('.booth-layer')).opacity);
          if(opacity>0 && opacity<1) {
            if(last.steps)last.peak=Math.max(last.peak,Math.round(t-last.prev));
            last.steps++;
          }
          if(last.steps && (dir==='in'?opacity>last.alpha+.01:opacity<last.alpha-.01))last.flashes++;
          last.frames++; last.prev=t; last.alpha=opacity;
        } else if(last){
          last.ms=Math.round(t-last.start);
          last.fps=Math.round(last.frames*1000/last.ms);
          last=null;
        }
        requestAnimationFrame(track);
      }
      requestAnimationFrame(track);
    }''')
    await press('.visit-booth:visible, .fair-invitation:visible')
    await page.wait_for_selector('.booth-counter canvas')
    await page.wait_for_timeout(700)
    await shot('booth')
    assert await page.evaluate('document.querySelector(".booth-back").getBoundingClientRect().bottom <= innerHeight')
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert await page.evaluate('!!document.querySelector(".booth-counter canvas").getContext("webgl2")')
    assert await page.locator('[data-prop]').count() == 7
    page.set_default_timeout(8000)
    for key, modal, close in [('book','.stitch-codex-modal','.stitch-shop-close'),
                              ('shelf','.craft-booth dialog[open]','.craft-booth dialog > button'),
                              ('globe','.stitch-lang-popover','.stitch-lang-option.is-selected')]:
        await press(f'[data-prop={key}]')
        await page.wait_for_selector(modal)
        await press(close)
        await page.wait_for_selector(modal,state='hidden')
    toggle='[data-prop=radio]'
    initial=await page.get_attribute(toggle,'aria-pressed')
    await press(toggle)
    await page.wait_for_function('(v)=>document.querySelector("[data-prop=radio]").getAttribute("aria-pressed")!==v',arg=initial)
    await press(toggle)
    await page.wait_for_function('(v)=>document.querySelector("[data-prop=radio]").getAttribute("aria-pressed")===v',arg=initial)
    for key,target in [('orders','.stitch-ticket'),('tray','.carp-demo'),('chest','.stitch-shop-modal')]:
        await press(f'[data-prop={key}]')
        await page.wait_for_selector(target)
        if key=='tray' and '--craft' in sys.argv:
            await guided_carp(page,press,shot)
        if key=='chest':
            await press('.stitch-shop-close')
        await press('.stitch-back')
        await page.wait_for_selector('main[data-trip]',state='detached')
        await page.wait_for_selector('.booth-counter canvas')
    await press('.craft-booth > footer button:last-child')
    await page.wait_for_selector('[data-scene=free] .stitch-tray canvas')
    assert not await page.locator('[role=timer]').count()
    await press('.stitch-back')
    await page.wait_for_selector('main[data-trip]', state='detached')
    await page.wait_for_timeout(160)
    trips=await page.evaluate('window.trips')
    tag='pc' if await page.evaluate('innerWidth>800') else 'mumu'
    (out/f'{tag}-trips.json').write_text(json.dumps(trips,indent=2))
    print(tag,[(t['dir'],t['ms'],t['fps'],t['steps'],t['flashes']) for t in trips],flush=True)
    assert len(trips)==8 and all(t['steps']>=6 and not t['flashes'] for t in trips)
    await press('.booth-back')
    await page.wait_for_selector('.stitch-modes')


async def main():
    async with async_playwright() as p:
        device=await p.chromium.connect_over_cdp('http://127.0.0.1:4921')
        tab=next(t for t in device.contexts[0].pages if t.url in (helpers['DEVICE_URL'],helpers['URL']))
        desktop=await p.chromium.launch(**(
            dict(channel='chromium', args=['--enable-gpu', '--use-angle=d3d11'])
            if os.getenv('TOHE_D3D11') == '1' else dict(args=['--enable-unsafe-swiftshader'])))
        pc=await desktop.new_page(viewport=dict(width=1440,height=900),locale='vi')
        gate=asyncio.Barrier(2)
        results=await asyncio.gather(run(pc,False,gate),run(tab,True,gate),return_exceptions=True)
        await desktop.close()
        for result in results:
            if isinstance(result,BaseException):
                raise result


asyncio.run(main())
