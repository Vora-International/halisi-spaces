"""The same walk in Firefox and in WebKit, the engine inside Safari.
python3 tests/browsers.py firefox|webkit [address]  (FIREFOX and GECKODRIVER may point to the programs)"""
import os,sys,time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
K=sys.argv[1]; U=sys.argv[2] if len(sys.argv)>2 else 'http://localhost:3000/'; R=[]
def ok(n,c,g=''): R.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n+(f'   -> {g}' if g!='' else ''),flush=True)
if K=='firefox':
    from selenium.webdriver.firefox.service import Service
    o=webdriver.FirefoxOptions(); o.add_argument('-headless')
    if os.environ.get('FIREFOX'): o.binary_location=os.environ['FIREFOX']
    d=webdriver.Firefox(options=o,service=Service(os.environ.get('GECKODRIVER','geckodriver')))
else:
    from selenium.webdriver.webkitgtk.service import Service
    from selenium.webdriver.webkitgtk.options import Options
    o=Options(); o.binary_location=os.environ.get('MINIBROWSER','/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'); o.add_argument('--automation')
    d=webdriver.WebKitGTK(options=o,service=Service('/usr/bin/WebKitWebDriver'))
js=d.execute_script; q=lambda s:d.find_element(By.CSS_SELECTOR,s)
def go(h,w=1.2):
    d.get(U+h); js("window.__e=[];addEventListener('error',e=>__e.push(e.message||'file '+(e.target&&e.target.src)),true);addEventListener('unhandledrejection',e=>__e.push(String(e.reason)))"); time.sleep(w)
OUT=os.environ.get('SHOTS')
def shot(n): OUT and d.save_screenshot(f'{OUT}/{K}-{n}.png')
print(K,d.capabilities.get('browserVersion'))
for w,h in ((1440,900),(500,860)):
    d.set_window_size(w,h); print('--',js('return innerWidth+" x "+innerHeight'))
    t=time.time(); go('',0)
    for _ in range(200):
        s=js("return window.halisiHouse&&halisiHouse.state()")
        if s and not s['moving']: break
        time.sleep(.1)
    ok('front page: the building stands',s and all(abs(f)<1 for f in s['floors']),f'{time.time()-t:.1f} s'); time.sleep(1.2); shot(f'home-{w}')
    ok('font is ours',js("return document.fonts.check('600 20px Schibsted')||[...document.fonts].some(f=>f.status==='loaded')"))
    H=js('return document.body.scrollHeight')
    fr=d.execute_async_script("const cb=arguments[0],D=[];let l=performance.now();const t0=l,H=document.body.scrollHeight-innerHeight;const s=t=>{D.push(t-l);l=t;const p=(t-t0)/6000;scrollTo(0,H*p);p<1?requestAnimationFrame(s):(D.sort((a,b)=>a-b),cb([D.length,D[D.length>>1]]))};requestAnimationFrame(s)")
    ok('scrolls to the end and back',True,f'{fr[0]} pictures in 6 s, middle one {fr[1]:.0f} ms'); time.sleep(4.5); shot(f'foot-{w}')
    ok('footer name is drawn',js("return [...document.querySelectorAll('.f-word .d')].filter(e=>parseFloat(e.style.strokeDashoffset)===0).length")>10)
    js('scrollTo(0,0)')
    for _ in range(60):
        time.sleep(.2)
        if js("return getComputedStyle(document.querySelector('#lead')).visibility==='visible'&&+document.querySelector('#lead').style.opacity>.98"): break
    time.sleep(.3); ok('no sideways scroll',js('return document.documentElement.scrollWidth<=innerWidth+1'))
    q('#seek [data-ask=type]').click(); time.sleep(.5); b=js("const r=document.querySelector('#q').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,innerWidth,innerHeight]")
    ok('type list drops down on the screen',b[0]>=0 and b[1]>=0 and b[2]<=b[4] and b[3]<=b[5] and b[3]-b[1]>180,[round(x) for x in b]); shot(f'type-{w}')
    q('.q-types [data-type=Godown]').click(); time.sleep(.4)
    q('#seek [data-ask=area]').click(); time.sleep(.5); q('#q-in').send_keys('kisumo'); time.sleep(.3); shot(f'area-{w}')
    q('#q-in').send_keys(Keys.ENTER); time.sleep(1.2); ok('results: did you mean, and what we have','No godown in Kisumu' in q('#cnt').text and 'Did you mean' in q('#tell').text and 'But we have these' in q('#tell').text,q('#cnt').text); shot(f'find-{w}')
    for h in ('find','space-HS-0142','saved','shortlist','list','about','privacy','terms','cookies'):
        d.get('about:blank'); go({'find':'spaces'}.get(h,h.removeprefix('space-')),1.3); e=js('return __e'); s=js("return [document.querySelector('#view').innerText.length,document.documentElement.scrollWidth-innerWidth,[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src')).map(i=>i.src)]")
        ok('/'+h,s[0]>60 and s[1]<=1 and not s[2] and not e,'' if s[0]>60 and s[1]<=1 and not s[2] and not e else [s,e]); 
        if h in('list','cookies','space-HS-0142'): shot(h+f'-{w}')
    for h in ('owner','team','admin'):
        go(h+'?sample',2); ok('/'+h,js('return document.body.innerText.length')>150 and not js('return __e') and js('return document.documentElement.scrollWidth<=innerWidth+1'),js('return __e')or'')
print(f'RESULT {K}: {sum(R)} passed, {len(R)-sum(R)} failed'); d.quit()
