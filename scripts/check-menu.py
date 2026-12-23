"""Check exported menu artwork with returning players' saved festival themes."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(browser, url, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height), locale='en')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url, wait_until='domcontentloaded')
    for theme in ('default', 'tet', 'trungthu', 'village'):
        page.evaluate("theme => localStorage.setItem('tohe_studio_festival_v1', theme)", theme)
        page.reload(wait_until='domcontentloaded')
        # Wait for React to decode the first painting and attach input handlers.
        page.locator('.stitch-frame-staged').wait_for(state='attached')
        page.click('.stitch-film-hud')
        menu = page.locator(f'.stitch-studio[data-scene="modes"][data-festival="{theme}"]')
        menu.wait_for()
        assert menu.evaluate("""async el => {
            await document.fonts.ready;
            const image = new Image();
            image.src = '/game-art/landing-village.webp';
            await image.decode();
            return getComputedStyle(el).backgroundImage.includes(image.src)
                && document.documentElement.scrollWidth <= innerWidth
                && [...el.querySelectorAll('button')].every(button => {
                    const rect = button.getBoundingClientRect();
                    return rect.left >= 0 && rect.right <= innerWidth;
                });
        }"""), (url, width, theme)
    folder = Path('build/cinema')
    folder.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=folder / f'menu-{width}.png')
    assert not errors, errors
    print(url, width, 'all themes OK', flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for w, h in [(1440, 900), (390, 600), (320, 560)]:
            check(browser, sys.argv[1], w, h)
        browser.close()
