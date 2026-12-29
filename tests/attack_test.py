"""Attack test. Behaves like somebody who wants to break the site, and like somebody with very slow internet.
Run after npm start, with the stand-in database: python3 tests/attack_test.py [address]"""
import json, os, sys, time, threading, urllib.request, urllib.error, urllib.parse
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/'
R = []
def ok(name, cond, got=''):
    R.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + (f'   -> {got}' if got != '' else ''), flush=True)
def get(path, method='GET', body=None, head={}):
    try:
        r = urllib.request.urlopen(urllib.request.Request(U + path, method=method, data=body and json.dumps(body).encode(), headers={'apikey': 'x', 'content-type': 'application/json', **head}), timeout=30); return r.status, r.read().decode('utf8', 'replace')
    except urllib.error.HTTPError as e: return e.code, e.read().decode('utf8', 'replace')
    except Exception as e: return 0, str(e)
print('== somebody writes code into the address')
X = '"><img src=x onerror=alert(1)></script><script>alert(2)</script>'
for q in ('area', 'upto', 'size', 'type', 'order', 'view', 'other'):
    s, t = get('offices?' + urllib.parse.urlencode({q: X})); ok(f'{q}: the page opens and the code stays words', s == 200 and '<img src=x' not in t and '<script>alert' not in t, s)
for p in ('HS-0142%00', 'HS-0142%27%20or%201=1', '..%2f..%2fapi%2f_rows.js', 'HS-99999999999999999999', 'constructor', '__proto__', '%E0%A4%A', 'offices/../../package.json', '.env', '.git/config', 'package.json', 'CLAUDE.md', 'pages/views.json'):
    s, t = get(p); ok(f'/{p}: nothing private comes out', s in (0, 400, 403, 404) and 'service_role' not in t and '"dependencies"' not in t, s)
s, t = get('offices?area=' + 'A' * 6000); ok('a very long address does not break it', s in (200, 414, 431), s)
print('== somebody opens everything at once')
got = []; t0 = time.time()
def many(n):
    for i in range(12): got.append(get(f"{('offices', 'godowns', 'spaces', 'HS-0142')[i % 4]}?x={n}-{i}")[0])
T = [threading.Thread(target=many, args=(n,)) for n in range(25)]; [x.start() for x in T]; [x.join() for x in T]
ok('300 pages at the same time all open', got.count(200) == 300, f'{got.count(200)} of 300 in {time.time() - t0:.1f} s'); ok('and the site still answers', get('about')[0] == 200)
print('== somebody sends the form again and again')
ask = lambda phone, **k: get('db/rest/v1/rpc/ask', 'POST', {'kind': 'visit', 'space': None, 'name': 'Spam', 'company': '', 'phone': phone, 'day': '', 'more': {}, **k})
a = [ask('0712345678')[0] for _ in range(12)]; ok('one phone number: six a day, then stopped', a.count(200) == 6 and all(x >= 400 for x in a[6:]), a)
ok('no name, no phone, a strange kind: refused', all(x[0] >= 400 for x in (ask('0712345679', name=''), ask('123'), ask('0712345679', kind='admin'))))
ok('a note of 1 MB: refused', ask('0712345670', more={'need': 'x' * 1000000})[0] >= 400)
b = [ask(f'07{i:08d}')[0] for i in range(10000000, 10000170)]; ok('many made-up numbers: stopped at 150 in an hour', b.count(200) <= 150 and b[-1] >= 400, f'{b.count(200)} went in')
print('== somebody without a sign-in tries the doors')
for t in ('requests', 'owners', 'offers', 'papers', 'files', 'feed', 'staff', 'space_private', 'opens', 'searches'):
    s, x = get(f'db/rest/v1/{t}?select=*'); ok(f'cannot read {t}', s >= 400 or x.strip() == '[]', s)
for f in ('admin_home', 'owner_home', 'team_home', 'invite', 'remove_staff', 'claim_invite', 'uid_of'):
    s, x = get(f'db/rest/v1/rpc/{f}', 'POST', {}); ok(f'cannot call {f}', s >= 400, s)
s, x = get('db/rest/v1/spaces', 'POST', {'id': 'HS-6666', 'type': 'Office'}); ok('cannot add a space', s >= 400, s)
s, x = get('db/rest/v1/spaces?id=neq.x', 'DELETE'); ok('cannot delete spaces', s >= 400 or x.strip() in ('', '[]'), s)
print('== very slow internet')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    def slow(kbit, wait, **k):
        c = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); g = c.new_page(); g.set_default_timeout(60000); d = c.new_cdp_session(g); d.send('Network.enable'); d.send('Network.emulateNetworkConditions', {'offline': False, 'latency': wait, 'downloadThroughput': kbit * 125, 'uploadThroughput': kbit * 125}); return c, g
    for kbit, wait, name, most in ((9000, 150, '4G', 1.5), (1600, 300, '3G', 3), (250, 700, '2G', 9)):
        for path, sel in (('', '#lead h1'), ('offices', '#res .card h3'), ('HS-0142', '#view h1'), ('about', '#view h1')):
            c, g = slow(kbit, wait); g.goto(U + path, wait_until='commit'); g.wait_for_selector(sel); g.wait_for_selector('#bar .act', state='attached'); [g.wait_for_timeout(100) for _ in range(99) if not g.evaluate("performance.getEntriesByName('first-contentful-paint').length")]; f = g.evaluate("performance.getEntriesByName('first-contentful-paint')[0].startTime/1000"); ok(f'{name} /{path}: words and menu on the screen', f < most, f'{f:.1f} s'); c.close()
    c, g = slow(250, 700); g.goto(U + 'shortlist', wait_until='commit'); g.wait_for_selector('#q-name'); g.fill('#q-name', 'Early Bird'); g.press('#q-name', 'Enter'); g.locator('#sl .btn').evaluate('b => b.click()'); early = g.evaluate('!window.awake')
    [g.wait_for_timeout(200) for _ in range(150) if not g.evaluate('!!window.awake')]; ok('typing before the scripts arrive: the words stay, and nothing goes into the address', early and g.input_value('#q-name') == 'Early Bird' and '?' not in g.url, [early, g.input_value('#q-name'), g.url]); c.close()
    c, g = slow(250, 700); g.goto(U + 'offices', wait_until='commit'); g.wait_for_selector('#menuB'); [g.wait_for_timeout(20) for _ in range(400) if not g.evaluate("performance.getEntriesByType('resource').some(r => r.name.endsWith('/early.js') && r.responseEnd)")]; early = g.evaluate('!window.awake && (document.querySelector("#menuB").click(), true)'); g.wait_for_selector('#menu.open'); ok('pressing the menu before the scripts arrive: it opens when they do', early, early); c.close()
    c, g = slow(1600, 300); g.goto(U + 'shortlist'); g.fill('#q-name', 'Slow Person'); g.fill('#q-ph', '0799000111')
    for _ in range(8): g.locator('#sl button.btn').evaluate_all('l => l.forEach(b => b.click())')
    g.wait_for_selector('#q-done'); ok('8 quick presses on Send on a slow phone: one answer', g.locator('#q-done').count() == 1); c.close()
    c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.goto(U + 'shortlist'); g.fill('#q-name', 'No Net'); g.fill('#q-ph', '0799000222'); c.set_offline(True); g.click('#sl .btn'); g.wait_for_selector('#q-done'); ok('the internet stops while sending: WhatsApp carries it, nothing is lost', 'wa.me' in g.get_attribute('#q-done a', 'href') and 'Your request is ready' in g.inner_text('#q-done')); c.close()
    b.close()
print(f'RESULT  {sum(R)} passed, {len(R) - sum(R)} failed, of {len(R)}')
