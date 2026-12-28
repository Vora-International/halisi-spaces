"""Takes the two phone pictures on the front page from the site itself, so they always show the real thing.
Run after npm start: python3 scripts/screens.py [address]"""
import io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, reduced_motion='reduce', service_workers='block')
    for page, name, h in [('space-HS-0142', 'space', 1450), ('find', 'find', 844)]:
        g.goto('about:blank'); g.goto(U + '#' + page); g.wait_for_timeout(900)
        g.add_style_tag(content='#buy{display:none!important}#bar{position:absolute!important;top:34px!important}#view{padding-top:130px!important}')
        g.evaluate('[...document.images].forEach(i=>i.loading="eager")'); g.wait_for_timeout(900)
        shot = g.screenshot(full_page=True, clip={'x': 0, 'y': 0, 'width': 390, 'height': h})
        Image.open(io.BytesIO(shot)).convert('RGB').save(f'public/img/screen-{name}.webp', quality=82, method=6)
    b.close()
