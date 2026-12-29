"""Device test. Opens every page at real screen sizes, upright and sideways, and looks for
cut text, sideways scrolling, overlaps, tiny text and buttons too small to tap.
Run after npm start: python3 tests/device_test.py [address]"""
import os, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/'
SIZES = [('small phone', 320, 568), ('phone', 360, 640), ('phone', 360, 740), ('phone', 393, 852), ('big phone', 430, 932), ('phone sideways', 667, 375),
         ('phone sideways', 844, 390), ('small tablet', 600, 960), ('tablet', 768, 1024), ('tablet', 820, 1180), ('tablet sideways', 1024, 768),
         ('tablet sideways', 1180, 820), ('laptop', 1366, 768), ('desktop', 1920, 1080), ('wide screen', 2560, 1440),
         ('phone showing the computer version', 980, 1850), ('big phone, computer version', 1100, 2000)]
PAGES = ['home', 'find', 'find*map', 'space-HS-0142', 'space-HS-0131', 'saved', 'saved*5', 'shortlist', 'list', 'about', 'owner/today', 'owner/spaces', 'owner/viewings', 'owner/papers', 'owner/papers+sign', 'owner/numbers', 'admin/now', 'admin/spaces', 'admin/checks', 'admin/viewings', 'admin/papers', 'admin/numbers', 'admin/people', 'team/today', 'team/checks', 'team/viewings', 'team/visit-HS-0159', 'privacy', 'terms', 'cookies', 'nope', 'space-HS-9999', 'owner!', 'login!', 'guide!', 'offices!', 'owner!join-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa']
LOOK = r"""()=>{const o=[],W=innerWidth,vis=e=>{if(e.closest('#slide')||e.matches('#ph1 *'))return false;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&r.height&&s.visibility!=='hidden'&&!e.closest('[hidden],.sh,.track,.face,.sb,#ohead nav a:not([aria-current]),#menu:not(.open),#drop:not(.on),#toast,.vh,.skip,svg')},n=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&e.className.split?'.'+e.className.split(' ')[0]:'')+' "'+(e.innerText||'').trim().slice(0,24).replace(/\\n/g,' ')+'"';
if(document.documentElement.scrollWidth>W)o.push('PAGE wider by '+(document.documentElement.scrollWidth-W));
for(const e of document.querySelectorAll('body *')){if(!vis(e))continue;const s=getComputedStyle(e),r=e.getBoundingClientRect();
if(e.id!=='feat'&&/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.tagName!=='TEXTAREA')o.push('SIDE-SCROLL '+n(e)+' +'+(e.scrollWidth-e.clientWidth));
if(e.matches('h1,h2,h3,p,span,b,button,a,td,th,label,output,li,dd')&&!e.querySelector(':scope > .face')&&e.scrollWidth>e.clientWidth+2&&s.display!=='inline'&&e.clientWidth)o.push('TEXT SPILLS '+n(e));
if(e.matches('button,select,input:not([type=checkbox]):not([type=file]):not([type=range]),a.btn,a.link,nav a')&&r.height<40&&!e.closest('p'))o.push('SMALL TAP '+Math.round(r.height)+' '+n(e));
if(e.children.length===0&&(e.innerText||'').trim()&&parseFloat(s.fontSize)<13)o.push('TINY '+s.fontSize+' '+n(e));}
const hit=(a,b)=>{a=document.querySelector(a);b=document.querySelector(b);if(!a||!b||!vis(a)||!vis(b))return;const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();if(x.width&&y.width&&x.left<y.right-2&&y.left<x.right-2&&x.top<y.bottom-2&&y.top<x.bottom-2)o.push('OVERLAP '+n(a)+' / '+n(b))};
if(scrollY===0){hit('#ph1','#lead h1');hit('#ph1','#seek');hit('#bar','#lead h1');hit('#bar','#view h1');hit('#lead','#seek')}
// nothing may cover the building on the front page
const im=[...document.querySelectorAll('#bld img')],seek=document.querySelector('#seek');if(im.length&&seek&&vis(seek)&&scrollY===0)for(const [who,el] of [['SEARCH',seek],['PHONE',innerWidth<innerHeight?document.querySelector('#ph1'):null]])if(el)for(const k of who==='SEARCH'?['tower','floor5','floor0','walls']:['floor0','walls'])for(const e of im.filter(i=>i.src.includes('/'+k))){const x=el.getBoundingClientRect(),y=e.getBoundingClientRect();if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1)o.push(who+' COVERS '+k)}
// no footer link may run over the line of its own cell
document.querySelectorAll('.f-end>*').forEach(a=>{if(a.getBoundingClientRect().right>innerWidth-20||a.scrollWidth>a.clientWidth+1&&a.clientWidth)o.push('FOOTER LAST LINE '+a.textContent)});
document.querySelectorAll('#foot nav>div').forEach(c=>{const e=c.getBoundingClientRect().right-4;c.querySelectorAll('a,span').forEach(a=>{const r=document.createRange();r.selectNodeContents(a);if(r.getBoundingClientRect().right>e)o.push('FOOTER CELL '+a.textContent)})});
const L=document.querySelector('#lead');if(L&&vis(L)&&scrollY===0&&L.getBoundingClientRect().bottom>innerHeight+1)o.push('HERO TOO TALL');
o.splice(0,o.length,...o.filter(x=>!/OVERLAP div#lead/.test(x)));
return [...new Set(o)]}"""
# A photo pin (.face) is a turned square that overhangs its button on purpose. '.sb' is the picture of a phone's clock. '.sh' is a drawing.
# '#feat' is the row of spaces that is meant to slide sideways (arrows, swipe, keys). '#slide' is the big moving text and '#ph1' is a picture of a phone, both hidden from readers.
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for name, w, h in SIZES:
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1200, reduced_motion='reduce')
        g = c.new_page()
        found = []
        for q in PAGES:
            page, _, tab = q.partition('*')
            if page == 'saved':
                g.goto('about:blank'); g.goto(U + 'spaces'); g.wait_for_timeout(250)
                while g.locator('#res [data-save][aria-pressed=false]').count() > (1 if tab else 3):
                    g.locator('#res [data-save][aria-pressed=false]').first.evaluate('e => e.click()')
            who, slash, portal = page.partition('/')
            portal, _, sign = portal.partition('+')
            g.goto('about:blank'); g.goto(U + (f'{who}/{portal}?sample' if slash else page.replace('!', '#').rstrip('#') if '!' in page else {'home': '', 'find': 'spaces'}.get(page, page.removeprefix('space-')))); g.wait_for_timeout(300)
            if sign:
                g.locator('.pg:not(.done)').first.click(); g.wait_for_timeout(300)
            if tab == 'map':
                g.locator('[data-f=map][data-v=true]').evaluate('e => e.click()')
            g.wait_for_timeout(150)
            if page in ('home', 'find') and not tab:
                # both lists must stay on the screen and cut nothing
                for m, press in (('type', '[data-ask=type]'), ('area', '[data-ask=area]')) if page == 'home' else (('both', '#q-top'),):
                    g.evaluate(f"document.querySelector('{press}').click()"); g.wait_for_timeout(120)
                    for x in g.evaluate('''()=>{const o=[],q=document.querySelector('#q'),r=q.getBoundingClientRect();if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||r.height<180)o.push('SEARCH LIST OFF SCREEN '+[r.left,r.top,r.right,r.bottom].map(Math.round));q.querySelectorAll('button,b,p,input').forEach(e=>{if(e.offsetParent&&e.scrollWidth>e.clientWidth+1&&e.clientWidth&&e.tagName!=='INPUT')o.push('SEARCH LIST CUTS '+e.textContent);const f=parseFloat(getComputedStyle(e).fontSize);if(e.offsetParent&&f<13)o.push('SEARCH TINY '+e.textContent)});return o}'''):
                        found.append(f'#{q} {m}  {x}')
                    g.keyboard.press('Escape')
            for x in g.evaluate(LOOK):
                if tab == '5' and w <= 760 and 'cmpbox' in x:
                    continue  # five spaces on a phone: the table is meant to swipe, and says so
                found.append(f'#{q}  {x}')
        bad += len(found)
        print(('PASS ' if not found else 'FAIL ') + f'{name} {w} x {h}: {len(PAGES)} screens', flush=True)
        for x in found[:12]:
            print('       ', x[:150])
        c.close()
    b.close()
print(f'\nRESULT  {bad} problems on {len(SIZES)} devices x {len(PAGES)} screens')
sys.exit(1 if bad else 0)
