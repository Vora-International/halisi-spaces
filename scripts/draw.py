"""Opens every page once and keeps what it looks like, so a page arrives already drawn. Runs inside: npm run pages
Writes the menu and the footer into public/index.html, and the rest into pages/views.json for scripts/pages.mjs."""
import json, os, re, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = '3077'
PAGES = ['spaces', 'offices', 'godowns', 'shops', 'about', 'list', 'shortlist', 'privacy', 'terms', 'cookies']
CLEAN = """() => { document.querySelectorAll('.sh,.sk').forEach((x) => { x.innerHTML = ''; x.removeAttribute('style');
  x.className = x.className.split(' ').filter((c) => ['sh', 'sk', 'plan', 'word', 'sun', 'hero'].includes(c)).join(' ') });
  document.querySelectorAll('#view input,#view textarea').forEach((x) => x.removeAttribute('value'));
  // a form cannot be sent before the scripts are there: it would put a name and a phone in the address
  document.querySelectorAll('#view form').forEach((f) => { f.setAttribute('method', 'dialog');
    f.querySelectorAll('button:not([type])').forEach((b) => b.setAttribute('type', 'button')) }) }"""
env = {**os.environ, 'PORT': PORT, 'DB': 'http://localhost:1'}  # no database: the samples
srv = subprocess.Popen(['node', 'scripts/serve.mjs'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL)
try:
    for _ in range(50):
        try: urllib.request.urlopen(f'http://localhost:{PORT}/robots.txt'); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
        g = b.new_context(viewport={'width': 1366, 'height': 900}, reduced_motion='reduce', service_workers='block', timezone_id='Africa/Nairobi').new_page()
        def look(path, wait):
            g.goto(f'http://localhost:{PORT}/{path}'); g.wait_for_selector(wait, state='attached'); g.wait_for_timeout(500); g.evaluate(CLEAN)
        look('', '#foot nav')
        bar, foot = g.inner_html('#bar'), g.inner_html('#foot')
        views = {}
        for n in PAGES:
            look(n, '#view h1')
            views[n] = g.inner_html('#view')
        b.close()
finally:
    srv.kill()
bar = re.sub(r' aria-current="page"', '', bar)
f = os.path.join(ROOT, 'public/index.html')
s = open(f).read()
for tag, name, html in (('header', 'bar', bar), ('footer', 'foot', foot)):
    s, n = re.subn(rf'(<{tag} id="{name}"[^>]*>).*?(</{tag}>\n)', lambda m: m[1] + html + m[2], s, count=1, flags=re.S)
    assert n == 1, name
open(f, 'w').write(s)
json.dump(views, open(os.path.join(ROOT, 'pages/views.json'), 'w'), ensure_ascii=False, indent=1)
print(len(views), 'pages drawn')
