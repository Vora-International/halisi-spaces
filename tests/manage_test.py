"""The team adds, changes and removes real spaces, and a visitor sees them. Uses the local database.
POSTGREST=... node tests/local_db.mjs &   DB=http://localhost:3099 PORT=3022 node scripts/serve.mjs &   python3 tests/manage_test.py http://localhost:3022/"""
import json,os,sys,datetime
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3022/'; F=os.environ.get('LOCAL_DB','http://localhost:3099'); R=[]; ERR=[]
P=os.path.join(os.path.dirname(__file__),'../public/img/')
def ok(n,c,g=''): R.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n+(f'   -> {g}' if g!='' else ''),flush=True)
D=lambda k:(datetime.date.today()-datetime.timedelta(k)).isoformat()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def ctx(w,h,**k):
        c=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce',**k); g=c.new_page(); g.on('pageerror',lambda e:ERR.append(str(e)))
        g.on('console',lambda m:ERR.append(m.text) if m.type=='error' and 'status of 4' not in m.text and 'ERR_' not in m.text else None); return c,g
    c,g=ctx(390,844,has_touch=True); api=lambda x:g.request.get(F+'/test/'+x).json(); api('reset')
    T=lambda s:g.locator(s).first.inner_text(); bad=lambda:T('.bad') if g.is_visible('.bad') else ''
    v,h=ctx(390,844); h.goto(U+'spaces'); h.wait_for_selector('#res .card'); ok('no real spaces: the samples show, and say so','Samples for now' in h.inner_text('#kind') and h.locator('.card').count()==6)
    g.goto(U+'manage'); g.wait_for_selector('#lg'); ok('manage asks to sign in',g.locator('#add').count()==0)
    g.click('.btn'); ok('empty sign-in is stopped','email' in bad(),bad())
    g.fill('#l-e','team@halisi.test'); g.fill('#l-p','wrong'); g.click('.btn'); g.wait_for_timeout(500); ok('wrong password is stopped',bad()=='That name and password do not match.',bad())
    g.fill('#l-p','right-one'); g.click('.btn'); g.wait_for_selector('#add'); ok('right password opens it','No real spaces yet' in T('#mg'))
    g.click('#add'); live='[data-to=live]'
    g.click(live); ok('no place is stopped','Where is it' in bad(),bad())
    g.fill('#f-area','Kisumu'); g.click(live); ok('no size is stopped','size' in bad(),bad())
    g.fill('#f-size','2,500'); g.click(live); ok('no rent is stopped','rent' in bad(),bad())
    g.fill('#f-rent','150,000'); g.fill('#f-op','123'); g.click(live); ok('wrong owner phone is stopped','0712' in bad(),bad())
    g.fill('#f-op','0712345678'); g.fill('#f-on','Real Owner'); g.fill('#f-note','gate code 4411'); g.click(live); ok('no photo: cannot go live','photo' in bad(),bad())
    g.set_input_files('#f-ph',[{'name':'notes.jpg','mimeType':'image/jpeg','buffer':b'not a picture'}]); g.wait_for_timeout(400); ok('a broken photo is explained','could not be opened' in bad(),bad())
    g.set_input_files('#f-ph',[P+'godown-a.webp',P+'bays.webp',P+'shop.webp']); g.wait_for_selector('.shot1:nth-child(3)'); ok('three photos ready',True)
    g.click('[data-first="1"]'); ok('another photo becomes the cover',g.locator('.shot1').count()==3)
    g.click('[data-off="2"]'); ok('a photo is taken out',g.locator('.shot1').count()==2)
    g.click(live); ok('no checks: cannot go live','three checks' in bad(),bad())
    g.fill('#f-docs',D(5)); g.fill('#f-search',D(4)); g.fill('#f-visit',D(120)); g.click(live); ok('an old visit cannot go live','90 days' in bad(),bad())
    g.fill('#f-visit',D(-3)); g.click(live); ok('a check in the future is stopped','future' in bad(),bad())
    g.fill('#f-visit',D(1)); g.check('.pick [value=Godown]'); g.fill('#f-bays','2'); g.fill('#f-about','Near the <b>port</b> road'); g.locator('#f-about').scroll_into_view_if_needed(); g.screenshot(path='/tmp/shots/manage-form.png',full_page=True)
    g.click('[data-to=draft]'); g.wait_for_selector('#add'); s=api('state'); ok('saved unfinished',s['rows'][0]['status']=='draft' and s['rows'][0]['size']==2500 and len(s['photos'])==4,s['rows'][0]['id'])
    h.goto('about:blank'); h.goto(U+'spaces'); h.wait_for_selector('#res .card'); ok('a visitor does not see it yet','Samples' in h.inner_text('#kind') and h.locator('.card').count()==6)
    g.click('[data-id]'); g.wait_for_selector('#ef'); ok('everything typed is still there',g.input_value('#f-area')=='Kisumu' and g.input_value('#f-rent')=='150,000' and g.input_value('#f-op')=='0712345678' and g.input_value('#f-note')=='gate code 4411' and g.is_checked('[value=Godown]') and g.locator('.shot1').count()==2)
    g.click(live); g.wait_for_selector('#add'); ok('put on the site','On the site' in T('#mg')); g.screenshot(path='/tmp/shots/manage-list.png')
    h.goto('about:blank'); h.goto(U+'spaces'); h.wait_for_selector('#res .card'); h.wait_for_timeout(500)
    ok('a visitor sees the real one, and no samples',h.locator('.card').count()==1 and 'Godown, Kisumu' in h.inner_text('.card') and 'Sample' not in h.inner_text('#view'),h.inner_text('#cnt'))
    ok('its photo loads',h.evaluate("(async()=>{const i=document.querySelector('.card img');i.loading='eager';await i.decode();return i.naturalWidth})()")>0)
    r=h.request.get(U+'db/rest/v1/spaces?select=*',headers={'apikey':'x'}).text(); ok('owner name, phone and note never leave','Real Owner' not in r and '0712345678' not in r and 'gate code' not in r)
    h.click('.card h3 a'); h.wait_for_selector('.gal'); ok('space page works',"Godown, Kisumu" in h.inner_text('#view h1') and h.locator('#view b:text-is("port")').count()==0 and '<b>port</b>' in h.inner_text('#view') and 'Seen by our team' in h.inner_text('figcaption')); h.wait_for_timeout(300); h.screenshot(path='/tmp/shots/real-space.png')
    h.goto(U); h.wait_for_timeout(1500); ok('front page shows it, and does not break',h.locator('#feat .card').count()==1)
    h.click('#seek [data-ask=area]'); h.wait_for_timeout(300); ok('search counts it',h.locator('.q-list [data-area=Kisumu] small').count()==1); h.keyboard.press('Escape')
    h.goto(U+'terms'); h.wait_for_selector('.law'); ok('terms no longer say samples','They are samples' not in h.inner_text('.law'))
    h.goto(U+'#find*'.replace('*','')); h.wait_for_selector('.card'); h.click('[data-f=map][data-v=true]'); h.wait_for_timeout(400); ok('the map copes with a place outside Nairobi',h.locator('.maplist li').count()==1)
    g.click('[data-id]'); g.wait_for_selector('#ef'); g.fill('#f-rent','120000'); api('expire'); g.click(live); g.wait_for_timeout(700); ok('signed out while editing: nothing typed is lost','signed out' in bad() and g.input_value('#f-rent')=='120000',bad())
    q=c.new_page(); q.goto(U+'manage'); q.wait_for_selector('#lg'); q.fill('#l-e','team@halisi.test'); q.fill('#l-p','right-one'); q.click('.btn'); q.wait_for_selector('#add'); q.close()
    g.click(live); g.wait_for_timeout(900); ok('sign in again in another tab, and Save works',g.locator('#add').count()==1 and api('state')['rows'][0]['rent']==120000,bad() if g.locator('.bad').count() else '')
    h.goto('about:blank'); h.goto(U+'spaces'); h.wait_for_timeout(1200); ok('the rent cut shows','Was KSh 150,000' in h.inner_text('.card'))
    g.click('[data-id]'); g.wait_for_selector('#ef'); g.click('[data-off="1"]'); g.set_input_files('#f-ph',[P+'office-a.webp']); g.wait_for_selector('.shot1:nth-child(2)'); g.click(live); g.wait_for_selector('#add'); s=api('state'); ok('a removed photo is really deleted',len(s['photos'])==4 and len(s['rows'][0]['photos'])==2)
    c.set_offline(True); g.click('[data-id]'); g.wait_for_selector('#ef'); g.fill('#f-about','x'); g.click(live); g.wait_for_timeout(500); ok('no internet is said plainly','No connection' in bad(),bad()); c.set_offline(False)
    g.click('[data-to=let]'); g.wait_for_selector('#add'); ok('marked as let',api('state')['rows'][0]['status']=='let')
    h.goto('about:blank'); h.goto(U+'spaces'); h.wait_for_timeout(1200); ok('a let space leaves the site',"Kisumu" not in h.inner_text('#res'))
    for w,hh in ((320,568),(768,1024),(1440,900)):
        g.set_viewport_size({'width':w,'height':hh}); 
        for scr in ('list','form'):
            if scr=='form': g.click('[data-id]'); g.wait_for_selector('#ef')
            x=g.evaluate("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#mg button,#mg .btn,#mg label.addp')].filter(e=>e.offsetParent&&(e.offsetHeight<40||e.scrollWidth>e.clientWidth+2)).map(e=>e.innerText+e.offsetHeight)]"); ok(f'manage {scr} fits {w}',x[0]<=0 and not x[1],x)
        if w==1440: g.screenshot(path='/tmp/shots/manage-desk.png',full_page=True)
        g.click('#back'); g.wait_for_selector('#add')
    g.click('[data-id]'); g.wait_for_selector('.del'); g.click('.del'); ok('delete asks first','for good' in T('.del')); g.click('.del'); g.wait_for_selector('#add'); s=api('state'); ok('deleted, with its photos and owner details',not s['rows'] and not s['photos'] and not s['secret'])
    g.click('#out'); g.wait_for_selector('#lg'); ok('signed out',not g.evaluate("localStorage['halisi.staff']")); g.goto(U+'manage'); g.wait_for_selector('#lg'); ok('and it stays closed',True)
    ok('no browser errors',not ERR,ERR[:4]); b.close()
print(f'RESULT  {sum(R)} passed, {len(R)-sum(R)} failed, of {len(R)}')
