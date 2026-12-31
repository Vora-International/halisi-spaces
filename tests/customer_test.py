"""Customer test. Drives the real site in a real browser and prints PASS or FAIL for every step.
Needs: pip install playwright && playwright install chromium. Start the site first with: npm start
Run: python3 tests/customer_test.py [address]"""
import json,os,re,sys,time
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
R=[];ERR=[]
def ok(name,cond,got=''):
    R.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+name+(f'   -> {got}' if got!='' else ''),flush=True)
A=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=A)
    # The samples are examples: nobody can ask to visit one. swap=True lets them stand in for real spaces, only in this test, so booking can be tried.
    REAL=[True]; real=lambda on:REAL.__setitem__(0,on)
    AS_REAL=lambda route: (lambda x: route.fulfill(response=x,body=re.sub(r'=\(\)=>![\w$]+\.length(?=[,;])','=()=>!1',x.text()) if REAL[0] and 'halisi.real' in x.text() else x.text()))(route.fetch())
    def ctx(w=1280,h=800,swap=False,**k):
        if swap: k['service_workers']='block'
        c=b.new_context(viewport={'width':w,'height':h},**k); swap and c.route('**/a/*.js',AS_REAL); g=c.new_page(); g.set_default_timeout(8000)
        g.on('pageerror',lambda e:ERR.append(str(e))); g.on('console',lambda m:m.type=='error' and ERR.append(m.text)); return c,g
    def go(g,h,t=250): g.evaluate(f"location.hash='#{h}'"); g.wait_for_timeout(t)
    # the address of a page: find-Office is /offices, space-HS-0142 is /HS-0142
    at=lambda h:{'home':'','find':'spaces','find-Office':'offices','find-Godown':'godowns','find-Shop':'shops'}.get(h,h.removeprefix('space-'))
    tx=lambda g,s:g.locator(s).first.inner_text()
    def own(g,t='today'): g.goto('about:blank'); g.goto(U+'owner/'+t+'?sample'); g.wait_for_timeout(500)
    def adm(g,t='now'): g.goto('about:blank'); g.goto(U+'admin/'+t+'?sample'); g.wait_for_timeout(500)
    def crew(g,t='today'): g.goto('about:blank'); g.goto(U+'team/'+t+'?sample'); g.wait_for_timeout(500)
    def pub(g,h): g.goto('about:blank'); g.goto(U+at(h)); g.wait_for_timeout(500)
    def act(g,k): g.click(f'dialog [data-act="{k}"]'); g.wait_for_timeout(350)
    def seek(g,t): g.click('#seek [data-ask=area]'); g.fill('#q-in',t); g.press('#q-in','Enter'); g.wait_for_timeout(600)
    print('\n== 0. Menu, documents, wording'); c,g=ctx(); g.goto(U); g.wait_for_timeout(1200); g.click('[data-drop="0"]'); g.wait_for_timeout(500); ok('menu: panel shows a photo and three kinds of space',g.locator('#drop.on .d-pic:visible').count()==1 and g.locator('#drop .d-links:visible a').count()==3); g.click('#drop a:has-text("Offices")'); g.wait_for_timeout(700); ok('Offices link opens only offices',tx(g,'#cnt')=='2 examples' and '#' not in g.url and g.locator('#drop.on').count()==0,tx(g,'#cnt'))
    g.focus('[data-drop="0"]'); g.keyboard.press('Enter'); g.keyboard.press('Tab'); ok('keyboard: Tab goes into the panel',g.evaluate("document.activeElement.closest('#drop')!==null")); g.keyboard.press('Escape'); ok('Escape closes the panel and goes back to its button',g.locator('#drop.on').count()==0 and g.evaluate("document.activeElement.dataset.drop")=='0')
    go(g,'home',900); pos=lambda: g.evaluate("[document.querySelector('#slide').getBoundingClientRect().left,document.querySelector('#ph1').getBoundingClientRect().top]")
    a=pos(); g.evaluate("scrollTo(0,innerHeight*1.2)"); g.wait_for_timeout(1200); b1=pos(); ok('scrolling lifts the phone and slides the big words left',b1[0]<a[0]-400 and b1[1]<a[1]-200,f'{a} to {b1}'); g.evaluate("scrollTo(0,0)"); g.wait_for_timeout(1200); a2=pos(); ok('scrolling back puts them back',abs(a2[0]-a[0])<2 and abs(a2[1]-a[1])<2)
    g.evaluate("document.querySelector('#facts').scrollIntoView()"); g.wait_for_timeout(2400); n=g.evaluate("[...document.querySelectorAll('#facts dd')].map(e=>e.textContent).join()"); ok('numbers count up to the true figures',n=='3,90,6',n)
    g.evaluate("document.querySelector('#now').scrollIntoView()"); g.wait_for_timeout(900); ok('back arrow is off at the start',g.is_disabled('[data-row="-1"]')); g.click('[data-row="1"]'); g.wait_for_timeout(900); ok('arrow moves the row of spaces',g.evaluate("document.querySelector('#feat').scrollLeft")>200 and g.is_enabled('[data-row="-1"]'))
    ok('no zero, no rent cards on the front page',g.locator('#home .calc, #home [data-rent]').count()==0 and '0' not in g.evaluate("[...document.querySelectorAll('#facts dd')].map(e=>e.textContent)"))
    g.evaluate("document.querySelector('#facts').scrollIntoView()"); g.wait_for_timeout(900); old=tx(g,'#pick'); g.click('#town button >> nth=2'); g.wait_for_timeout(300); new=tx(g,'#pick'); ok('map phone: tapping a pin changes the card',old!=new,new.replace('\n',' ')); g.click('#pick'); g.wait_for_timeout(700); ok('map phone: the card opens that space','/HS-' in g.url and '#' not in g.url,g.url[-14:]); go(g,'home',700)
    SC="scrollTo(0,(document.querySelector('#open').offsetHeight-innerHeight)"; st=lambda y:(g.evaluate(f"{SC}*{y})"),g.wait_for_timeout(1500),g.evaluate("getComputedStyle(document.querySelector('#ph1 .scr')).getPropertyValue('--t')"))[2]; q=[float(st(y)) for y in (.375,.625,.96)]; ok('phone goes through its three screens as you scroll',q==[0,1,2],q); ok('all three checks end ticked',g.locator('.s3 li.ok').count()==3)
    for h in ('home','about','list','find','privacy','terms','cookies','shortlist'):
        go(g,h,500); t=g.inner_text('body').lower(); w=[x for x in ('fee','commission','one month','half for','per cent','no tenant','pay once') if __import__('re').search(r'\b'+x+r'\b',t)]; ok(f'#{h}: no fee, share or terms are stated',not w,w or '')
    ok('the site never links to the owner portal',g.evaluate("[...document.querySelectorAll('a')].every(a=>!/owner/.test(a.href))")); go(g,'home',700)
    ok('documents say they are samples',g.locator('#checks img[alt*="not real"]').count()==3)
    g.evaluate("document.querySelector('#now').scrollIntoView()"); g.wait_for_timeout(500); g.mouse.wheel(0,-150); g.wait_for_timeout(700); k=g.evaluate("getComputedStyle(document.querySelector('#bar nav a')).color"); ok('header words are dark on white after the opening',k=='rgb(20, 18, 26)',k); c.close()
    for w,h in ((360,740),(390,844),(980,1850),(1440,900)):
        c,g=ctx(w,h); g.goto(U); g.wait_for_timeout(900); on=g.evaluate("[...document.querySelectorAll('#bar > *')].filter(e=>getComputedStyle(e).display!=='none').every(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>20&&e.contains(x)||e.tagName==='NAV'})")
        gap=g.evaluate("(()=>{let m=0;const s=[...document.querySelectorAll('#home > section')];s.slice(2).forEach((e,i)=>{const a=Math.max(...[...s[i+1].children].map(x=>x.getBoundingClientRect().bottom)),b=Math.min(...[...e.children].map(x=>x.getBoundingClientRect().top));m=Math.max(m,b-a)});return m})()")
        ok(f'{w} x {h}: header is all there, no gap between sections over 260 px',on and gap<=260,f'largest gap {gap:.0f} px'); c.close()
    print('\n== 0b. Pages for Google'); seen_t=set()
    for path,word,n in [('','Your business, well placed',None),('spaces','6 examples',6),('offices','2 examples',2),('godowns','3 examples',3),('shops','1 example',1),('about','We go and see for ourselves',None),('guide','Ask before you sign',None),('list','Show us your space',None)]:
        c,g=ctx(); g.goto(U+path); g.wait_for_timeout(700); t=g.title(); d=g.get_attribute('meta[name=description]','content'); k=g.get_attribute('link[rel=canonical]','href'); vis=g.evaluate("[...document.querySelectorAll('h1')].filter(e=>e.offsetParent).map(e=>e.innerText.replace(/\\s+/g,' '))")
        ok(f'/{path}: own title, description, address and one heading',t not in seen_t and 30<=len(t)<=65 and 90<=len(d)<=160 and k=='https://halisi.vorainternational.com/'+path and len(vis)==1 and vis[0].startswith(word),f'{t} ({len(t)}, {len(d)}) {vis}'); seen_t.add(t); ok(f'/{path}: every picture has a description or is marked as decoration',g.evaluate("[...document.images].every(i=>i.hasAttribute('alt'))")); c.close()
    c,g=ctx()
    core=json.loads(__import__('subprocess').run(['node','-e',"const s=require('fs').readFileSync('public/sw.js','utf8');const BUILT=eval(s.match(/BUILT=(\\[.*?\\]);/)[1]);console.log(JSON.stringify(eval(s.match(/CORE=(\\[.*?\\]);/s)[1])))"],capture_output=True,text=True).stdout); bad=[f for f in core if core.count(f)>1 or not g.request.get(U+f).ok]; ok('offline list: every file is there, none twice',not bad,f'{len(core)} files {bad}')
    r=g.request.get(U+'sitemap.xml'); ok('sitemap lists the eleven public pages, not the portal',r.ok and r.text().count('<loc>')==11 and 'owner' not in r.text()); r=g.request.get(U+'robots.txt'); ok('robots.txt points to it','Sitemap: https://halisi.vorainternational.com/sitemap.xml' in r.text()); c.close()
    print('\n== 0c. An example never looks like a real space'); c,g=ctx(); g.goto(U+'spaces'); g.wait_for_timeout(700)
    ok('every card says Example',g.locator('#res .card').count()==g.locator('#res .chip.ex').count()==6); ok('no visit date and no free date on a card',not re.search(r'Seen \d|Free now|Free from',tx(g,'#res')))
    g.goto(U+'HS-0142'); g.wait_for_timeout(700); ok('its page says so at the top','This is an example' in tx(g,'.egbar')); ok('nobody can ask to visit it',g.locator('#view-form').count()==0 and g.locator('.days').count()==0 and g.locator('#eg-ask a').count()>=2); ok('no check has a made-up date',not re.search(r'\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)',g.inner_text('#view')))
    ok('Google is told to skip it','noindex' in g.request.get(U+'api/space?id=HS-0142').text() if g.request.get(U+'api/space?id=HS-0142').ok else 'noindex' in (g.get_attribute('meta[name=robots]','content') or '')); c.close()
    print('\n== 1. A business looks for a godown'); c,g=ctx(swap=True); g.goto(U); g.wait_for_timeout(1500)
    ok('home opens with headline','placed' in tx(g,'h1'),tx(g,'h1').replace('\n',' '))
    seek(g,'godown')
    ok('hero search for Godown',tx(g,'#cnt')=='3 godowns to let' and g.locator('#res .card').count()==3,tx(g,'#cnt'))
    g.click('#more'); g.click('[data-f=size][data-v=l]'); ok('filter over 6,000 sq ft',tx(g,'#cnt')=='2 godowns to let',tx(g,'#cnt'))
    g.click('[data-f=type][data-v=Shop]'); ok('impossible filter shows help, not a blank page','Nothing fits' in tx(g,'#res'),tx(g,'#res h2'))
    g.click('#clr'); ok('clear filters',tx(g,'#cnt')=='6 spaces to let',tx(g,'#cnt'))
    g.click('#more'); g.select_option('#f-sort','low'); f=tx(g,'#res .card'); ok('lowest cost first','108,000' in f,f.split('\n')[3] if len(f.split('\n'))>3 else f)
    g.select_option('#f-area','Ruiru'); ok('area filter',tx(g,'#cnt')=='1 space to let',tx(g,'#cnt')); g.select_option('#f-area','')
    g.click('[data-f=map][data-v=true]'); ok('map shows every space',g.locator('a.pin').count()==6,str(g.locator('a.pin').count())+' pins')
    g.locator('.maplist a',has_text='Westlands').click(); g.wait_for_timeout(300); ok('map list opens the space',tx(g,'#view h1')=='Office, Westlands',tx(g,'#view h1'))
    go(g,'space-HS-0142'); t=tx(g,'aside'); ok('all-in cost adds up (390,000 + 24,000)','414,000' in t); ok('deposit is left to the lease','In the lease' in t and '1,194,000' not in t)
    ids=g.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"); ok('no two things share a name',len(ids)==len(set(ids)))
    g.click('.shot'); g.wait_for_timeout(600); ok('photo opens large',g.is_visible('.viewer img') and tx(g,'.viewer .v-top span')=='1 of 2',tx(g,'.viewer .v-top span')); g.click('.viewer [data-go="1"]'); ok('next photo',tx(g,'.viewer .v-top span')=='2 of 2'); g.keyboard.press('ArrowRight'); ok('goes round to the first',tx(g,'.viewer .v-top span')=='1 of 2'); g.keyboard.press('Escape'); g.wait_for_timeout(200); ok('Escape closes it and returns to the photo',g.locator('.viewer').count()==0 and g.evaluate("document.activeElement.classList.contains('shot')"))
    g.click('[data-to="plan-h"]'); g.wait_for_timeout(900); ok('floor plan tile goes to the plan',g.evaluate("(()=>{const r=document.querySelector('#plan-h').getBoundingClientRect();return r.top>0&&r.top<innerHeight})()"))
    ok('days offered: 5, none is Sunday',g.locator('.days input[name=day]').count()==5 and 'Sun' not in tx(g,'.days'),tx(g,'.days').replace('\n',' ')); ok('three more spaces, not this one',g.locator('.near .card').count()==3 and g.locator('.near a[href="/HS-0142"]').count()==0)
    print('\n== 2. Request a viewing, badly then properly')
    g.click('#view-form .btn'); ok('empty form is stopped','name' in tx(g,'#v-err'),tx(g,'#v-err'))
    g.fill('#v-name','<img src=x onerror=alert(1)>'); g.fill('#v-co',"O'Brien & Sons \"Ltd\""); g.fill('#v-ph','12345'); g.click('#view-form .btn'); ok('bad phone is stopped','mobile number' in tx(g,'#v-err'),tx(g,'#v-err'))
    g.reload(); g.wait_for_timeout(900); ok('refresh keeps what I typed',g.input_value('#v-co').startswith("O'Brien"),g.input_value('#v-co'))
    g.fill('#v-ph','0712 345 678'); g.locator('.days input[name=day]').nth(2).check(); g.check('.days input[value=afternoon]'); pick=g.locator('.days input[name=day]:checked').get_attribute('value'); g.click('#view-form .btn'); h=g.get_attribute('#v-done a','href'); ok('goes to WhatsApp with details filled in','wa.me/254789979124' in h and 'HS-0142' in h,h[:72]); ok('with the day and time picked','afternoon' in h and pick.split(' ')[0] in h,pick)
    SEED=json.dumps(g.evaluate("import('/js/store.js').then(m=>JSON.stringify(m.state()))"))
    # a real request goes to the database; manage_test.py follows it there. The sample portals get the same one by hand
    adm(g,'viewings'); g.evaluate("()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]||SEED),now=new Date().toISOString(),n='<img src=x onerror=alert(1)>',d=new Date(Date.now()+2*864e5);s.requests.unshift({id:'r'+Date.now(),prop:'HS-0142',name:n,company:'OB',phone:'0712 345 678',day:DAY+', afternoon',by:'WhatsApp',at:now,status:'new'});s.feed.unshift({kind:'day',text:n+' asked to visit',prop:'HS-0142',at:Date.now()});localStorage[k]=JSON.stringify(s)}".replace('DAY',json.dumps(pick)).replace('SEED',SEED))
    adm(g,'viewings'); ok('admin sees the request; hostile name is only text','<img src=x' in tx(g,'#o') and g.locator('#o img').count()==0); ok('and it is in the live list','<img src=x' in (adm(g),tx(g,'.feed'))[1])
    adm(g,'viewings'); g.locator('[data-req]').first.click(); g.wait_for_timeout(300); act(g,'yes'); ok('admin confirms the day','Confirmed' in tx(g,'#o'),tx(g,'#toast')); g.locator('[data-req]:has-text("<img")').first.click(); g.wait_for_timeout(300); act(g,'give'); ok('nobody chosen: it asks who goes','Pick who' in tx(g,'#toast')); g.check('dialog input[value=s2]',force=True); act(g,'give'); crew(g); g.click('#who-am'); g.wait_for_timeout(300); act(g,'s2'); ok('the team member sees that viewing on the route','<img' in tx(g,'.stops'),tx(g,'#o h1'))
    g.locator('[data-host]').first.click(); g.wait_for_timeout(300); g.fill('#h-n','Liked it, wants a second look'); act(g,'done'); adm(g); ok('what they say reaches the admin','second look' in tx(g,'.feed')); g.goto(U); g.wait_for_timeout(500)
    print('\n== 3. Save and compare'); go(g,'find'); g.click('[data-f=map][data-v=false]')
    for i in range(3): g.locator('#res [data-save]').nth(i).click()
    g.click('#toast a'); g.wait_for_timeout(300); ok('compare table has 3 spaces',g.locator('.cmp thead [data-save]').count()==3); ok('best values marked',g.locator('.cmp .best').count()>=3,g.locator('.cmp .best').count())
    g.locator('.cmp [data-save]').first.click(); ok('remove one',g.locator('.cmp thead [data-save]').count()==2); g.reload(); g.wait_for_timeout(700); ok('saved spaces survive a refresh',g.locator('.cmp thead [data-save]').count()==2)
    print('\n== 4. Owner lists a space, team checks it, it goes live'); real(False); g.reload(); g.wait_for_timeout(500); go(g,'list'); nx=lambda: (g.click('#l-next'),g.wait_for_timeout(250)); g.select_option('#l-area','Another town'); nx(); ok('no town is stopped',g.is_visible('#l-err'),tx(g,'#l-err')); g.select_option('#l-area','Parklands'); nx(); ok('step 2: the plan has a size',g.locator('#l-plan svg text').count()>=2 and all(re.search(r'\d',x) for x in g.locator('#l-plan svg text').all_text_contents())); g.evaluate("(()=>{const r=document.querySelector('#l-slide');r.value=80;r.dispatchEvent(new Event('input',{bubbles:true}))})()"); ok('the slider writes the size',g.input_value('#l-size')!='3,000',g.input_value('#l-size')); nx(); ok('no rent is stopped',g.is_visible('#l-err') and 'rent' in tx(g,'#l-err'),tx(g,'#l-err'))
    seen=[]
    for v in ('150','300','900','8,000','40,000'): g.fill('#l-size',v); seen.append(g.inner_text('#l-is')+' '+g.get_attribute('#l-plan svg','aria-label').split('about ')[1])
    ok('the drawing changes with the size',len({x.split(' ')[0]+x.split(' ')[1] for x in seen})>=3 and all('NaN' not in x for x in seen),seen)
    g.fill('#l-size','300'); g.click('.szb label:has-text("sq m")'); a=g.input_value('#l-size'); g.click('.szb label:has-text("sq ft")'); ok('sq m and back loses nothing',a=='28' and g.input_value('#l-size')=='300',a+' sq m')
    g.click('#l-size'); g.wait_for_timeout(80); g.keyboard.type('12500'); ok('tap and type: the old number goes, commas come',g.input_value('#l-size')=='12,500' and tx(g,'#l-is')!='',g.input_value('#l-size')+', '+tx(g,'#l-is'))
    for k,v in {'l-size':'2,750','l-rent':'310,000','l-serv':'20000'}.items(): g.fill('#'+k,v)
    nx(); g.set_input_files('#l-pics',['public/img/office-b.webp',]); g.wait_for_timeout(700); ok('a photo can be added',g.locator('#l-shots img').count()==1); g.click('#l-shots [data-off]'); ok('and removed',g.locator('#l-shots img').count()==0); nx(); nx(); ok('no name is stopped','name' in tx(g,'#l-err')); g.fill('#l-name','Grace Njeri'); g.fill('#l-ph','+254 711 222 333'); g.click('#l-next'); g.wait_for_timeout(200); h=g.get_attribute('#l-done a.btn','href'); ok('listing goes to the team on WhatsApp','wa.me/254789979124' in h and 'Grace' in h and '310000' in h,h[:70]); own(g,'spaces'); ok('appears in owner portal','Office, Parklands' in tx(g,'#o'))
    g.goto(U+'spaces'); g.wait_for_timeout(500); ok('NOT public before checks','Parklands' not in tx(g,'#view')); go(g,'space-HS-0167'); ok('direct link before checks is refused','not available' in tx(g,'#view'),tx(g,'#view h1'))
    crew(g,'visit-HS-0167'); ok('visit cannot be opened early','No visit due' in tx(g,'#o'))
    adm(g,'checks'); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); act(g,'pass'); ok('papers cannot pass unticked','Tick all' in tx(g,'#toast') and g.locator('dialog').count()==1)
    for i in range(3): g.check(f'#d{i}')
    act(g,'pass'); ok('papers pass, waits for owner','Waiting for owner' in tx(g,'[data-l=search]')); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); ok('search cannot be passed before owner approves',g.locator('dialog [data-act=pass]').count()==0)
    own(g,'spaces'); g.click('[data-land="HS-0167"]'); g.wait_for_timeout(300); act(g,'ok'); adm(g,'checks'); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); act(g,'pass'); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); g.check('dialog input[value=s1]',force=True); act(g,'give'); crew(g); g.click('#who-am'); g.wait_for_timeout(300); act(g,'s1'); ok('the visit is on the team member\'s route','Parklands' in tx(g,'.stops')); g.click('a[href^="/team/visit-HS-0167"]'); g.wait_for_timeout(300)
    ok('stamp button locked',g.is_disabled('#sub'),tx(g,'#sub'))
    for i in range(5): g.check(f'#m{i}')
    ok('5 of 6 is still locked',g.is_disabled('#sub') and '1 still' in tx(g,'#sub'),tx(g,'#sub')); g.check('#m5'); ok('6 of 6 without photo is still locked',g.is_disabled('#sub'),tx(g,'#sub'))
    g.set_input_files('#fi',[{'name':'notes.txt','mimeType':'text/plain','buffer':b'hello'}]); g.wait_for_timeout(300); ok('a text file is not accepted as a photo',g.is_disabled('#sub'),tx(g,'#toast'))
    g.set_input_files('#fi',['public/img/office-c.webp']); g.wait_for_timeout(900); ok('real photo unlocks it',g.is_enabled('#sub'),tx(g,'#sub'))
    g.click('#sub'); g.wait_for_timeout(500); real(True); pub(g,'space-HS-0167'); ok('live with today\'s stamp',tx(g,'#view h1')=='Office, Parklands' and g.locator('.stamp').count()>0,g.get_attribute('.report .stamp','aria-label'))
    go(g,'find'); ok('now public',tx(g,'#cnt')=='7 spaces to let',tx(g,'#cnt'))
    adm(g,'checks'); g.click('.board [data-sp="HS-0161"]'); g.wait_for_timeout(300); g.click('dialog summary'); act(g,'fail'); ok('a fail needs a reason','Say what' in tx(g,'#toast')); g.fill('#why','The deed names another owner.'); act(g,'fail'); ok('failed space leaves the board','another owner' in tx(g,'#o') and g.locator('.board [data-sp="HS-0161"]').count()==0); pub(g,'space-HS-0161'); ok('failed space stays off the site','not available' in tx(g,'#view'))
    adm(g,'papers'); n=g.locator('[data-paper]').count(); g.click('[data-send]'); g.wait_for_timeout(300); ADM=tx(g,'dialog .lock'); g.select_option('#n-k','Lease'); g.select_option('#n-p','HS-0142'); act(g,'go'); ok('the terms are locked for the admin','lawyer' in ADM) ; ok('admin sends an agreement',g.locator('[data-paper]').count()==n+1); own(g,'papers'); ok('the owner gets it','Lease' in tx(g,'.sheets'))
    adm(g,'checks'); g.click('.board [data-sp="HS-0142"]'); g.wait_for_timeout(300); act(g,'offer'); g.wait_for_timeout(200); g.fill('#o-r','410,000'); act(g,'go'); own(g); ok('an offer passed on reaches the owner','410,000' in tx(g,'#o'))
    print('\n== 4b. Owner portal')
    for t in ('owner','admin','team'): g.goto(U+t); g.wait_for_timeout(300); ok(f'/{t} stays out of Google','noindex' in g.get_attribute('meta[name=robots]','content'))
    own(g); ok('Today lists what needs the owner',g.locator('.card-l .row').count()>=3,tx(g,'#o h2')); g.click('[data-offer]'); g.wait_for_timeout(300); act(g,'yes'); ok('accept an offer',g.locator('[data-offer]').count()==0); own(g,'spaces'); ok('it shows on the space, with no fee','Offer accepted' in tx(g,'#o') and 'fee' not in tx(g,'#o').lower()); g.click('[data-undo]'); g.click('[data-offer]'); g.wait_for_timeout(300); act(g,'no'); ok('undo, then decline','Offer declined' in tx(g,'#o'))
    g.evaluate("()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]);s.requests.find(r=>r.id==='r1').status='new';localStorage[k]=JSON.stringify(s)}"); own(g,'viewings'); n=g.locator('.st.new').count(); ok('sees who wants to visit and when',n>=1 and 'Achieng' in tx(g,'#o'),tx(g,'.row').replace('\n',', ')); g.click('[data-view="r1"]'); g.wait_for_timeout(300); act(g,'yes'); ok('confirm a viewing',g.locator('.st.new').count()==n-1); g.reload(); g.wait_for_timeout(500); ok('still confirmed after a refresh',g.locator('.st.new').count()==n-1)
    own(g,'papers'); m=g.locator('.pg:not(.done)').count(); g.click('.pg:not(.done) >> nth=0'); g.wait_for_timeout(600); D='dialog.deal '; go_=lambda: g.click(D+'form > .btn >> nth=0'); go_(); ok('cannot sign without a name','full name' in tx(g,'#s-err')); g.fill('#s-name','Grace Njeri'); go_(); ok('cannot sign an empty box','sign in the box' in tx(g,'#s-err'))
    g.locator(D+'canvas').scroll_into_view_if_needed(); q=g.locator(D+'canvas').bounding_box(); g.mouse.move(q['x']+30,q['y']+90); g.mouse.down(); [g.mouse.move(q['x']+30+i*12,q['y']+90+(-1)**i*30) for i in range(12)]; g.mouse.up(); go_(); ok('must say it was read','read it' in tx(g,'#s-err')); g.check('#s-ok'); go_(); g.wait_for_timeout(400); ok('signed',g.locator('.pg:not(.done)').count()==m-1 and 'You signed' in tx(g,'#o')); g.reload(); g.wait_for_timeout(500); g.click('.pg.done >> nth=0'); g.wait_for_timeout(500); ok('the signature is kept','Grace Njeri' in tx(g,D) and g.evaluate("document.querySelector('.d-sig img').naturalWidth>0")); g.keyboard.press('Escape')
    with g.expect_download() as dl: (g.click('.pg.done >> nth=0'),g.wait_for_timeout(500),g.click('dialog [data-act=pdf]'))
    f=open(dl.value.path(),'rb').read(); ok('a signed copy downloads as a real PDF',f[:5]==b'%PDF-' and f.rstrip().endswith(b'%%EOF') and b'DCTDecode' in f and len(f)>5000,f'{len(f)} bytes'); g.keyboard.press('Escape')
    rent=lambda: g.evaluate("JSON.parse(localStorage['halisi.spaces.v1']).props.find(p=>p.id==='HS-0157').rent"); own(g,'spaces'); g.click('[data-edit="HS-0157"]'); g.wait_for_timeout(300); ok('signed details are locked: it asks for an amendment','locked' in tx(g,'dialog')); g.click('#ed .btn'); ok('an amendment with no change is stopped','different' in tx(g,'#e-err')); g.fill('#e-r','599,000'); g.click('#ed .btn'); g.wait_for_timeout(300); ok('nothing changes yet',rent()==624000)
    own(g,'papers'); g.click('[data-read]:has-text("Amendment")'); g.wait_for_timeout(300); ok('the owner cannot sign before Halisi agrees',g.locator('dialog form').count()==0); adm(g,'papers'); g.click('[data-paper]:has-text("Amendment")'); g.wait_for_timeout(300); ok('the admin sees old and new','624,000' in tx(g,'.diff') and '599,000' in tx(g,'.diff')); act(g,'agree'); own(g,'papers'); g.click('[data-read]:has-text("Amendment")'); g.wait_for_timeout(500); g.fill('#s-name','Grace Njeri'); g.click('[data-act=load]'); g.set_input_files('#s-up',['public/img/app-icon.png']); g.wait_for_timeout(500); g.check('#s-ok'); go_(); g.wait_for_timeout(500); ok('signed with an uploaded signature: now the rent changes',rent()==599000,rent()); g.click('[data-read=a2]'); g.wait_for_timeout(300); ok('the first agreement keeps its own words','624,000' in tx(g,'dialog .agr') and '599,000' not in tx(g,'dialog .agr')); g.keyboard.press('Escape')
    own(g,'viewings'); ok('calendar: today is marked, viewings are on it',g.locator('.dg .td').count()==1 and g.locator('.dg u').count()>=2); d_=g.evaluate("(()=>{const d=new Date(Date.now()+864e5);if(!d.getDay())d.setDate(d.getDate()+1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`})()"); g.click(f'.dg [data-d="{d_}"]') if g.locator(f'.dg [data-d="{d_}"]').count() else None; g.click('[data-shut]'); g.wait_for_timeout(200); ok('a day can be closed',g.locator('.dg .shut').count()==1); pub(g,'space-HS-0142'); num=str(int(d_[8:])); ok('a closed day is not offered to visitors',num not in [x.strip() for x in g.locator('.days label b').all_inner_texts()],g.locator('.days label b').all_inner_texts()); own(g,'viewings'); g.click(f'.dg [data-d="{d_}"]'); g.click('[data-shut]')
    g.locator('.card-l [data-view=r2]').first.click(); g.wait_for_timeout(300)
    with g.expect_download() as dl: g.click('dialog [data-act=cal]')
    ok('a viewing goes to the phone calendar',b'BEGIN:VEVENT' in open(dl.value.path(),'rb').read()); g.click('dialog [data-act=move]'); g.select_option('#mv-t','15:00'); g.click('#mv .btn'); g.wait_for_timeout(400); ok('moved to 3 pm','3 pm' in tx(g,'.wkb') or '15:00' in g.evaluate("localStorage['halisi.spaces.v1']"))
    own(g); g.click('[data-me]'); g.wait_for_timeout(300); g.fill('#me-n','Grace Njeri'); g.fill('#me-p','12'); g.click('#mf .btn'); ok('a wrong phone is stopped',g.is_visible('#me-err')); g.fill('#me-p','0712345678'); g.click('#mf .btn'); g.wait_for_timeout(300); ok('the owner can change their details','Grace' in tx(g,'#o h1'))
    own(g,'spaces'); ok('two places: both are on the map',g.locator('.opin').count()>=2); own(g,'numbers'); ok('interest: people with how far they came',g.locator('.road').count()>=2)
    adm(g); ok('the admin sees it was signed','Grace Njeri signed' in g.evaluate("localStorage['halisi.spaces.v1']")); own(g,'papers'); L='[data-kind=Lease]'; g.set_input_files(L,[{'name':'lease.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 test'}]); g.wait_for_timeout(500); ok('a PDF can be added','lease.pdf' in tx(g,'.slots')); g.set_input_files(L,[{'name':'run.exe','mimeType':'application/x-msdownload','buffer':b'MZ'}]); g.wait_for_timeout(400); ok('other kinds of file are refused','run.exe' not in tx(g,'.slots') and 'not a PDF' in tx(g,'#toast'),tx(g,'#toast')); g.reload(); g.wait_for_timeout(500); g.click('[data-file]:has-text("lease.pdf")'); g.wait_for_timeout(300)
    with g.expect_download() as d: g.click('dialog [data-act=get]')
    ok('the same file opens again after a refresh',open(d.value.path(),'rb').read()==b'%PDF-1.4 test' and d.value.suggested_filename=='lease.pdf'); g.click('dialog [data-act=del]'); ok('one tap on Remove only asks','lease.pdf' in tx(g,'.slots')); act(g,'del'); ok('the second removes it','lease.pdf' not in tx(g,'.slots'))
    real(False); own(g,'numbers'); n=int(tx(g,'.big b')); g.goto(U+'HS-0142'); g.wait_for_timeout(500); own(g,'numbers'); real(True); ok('opening a space is counted',int(tx(g,'.big b'))==n+1,f'{n} then {tx(g,".big b")}'); g.goto(U+'#owner'); g.wait_for_timeout(900); ok('the old address goes to the portal',g.url.rstrip('/').endswith('/owner'),g.url); g.goto(U+'#team'); g.wait_for_timeout(900); ok('and the old team address to the admin','/admin' in g.url,g.url); g.goto(U+'spaces'); g.wait_for_timeout(500)
    print('\n== 5. Private shortlist'); go(g,'shortlist'); g.click('#sl .btn'); ok('empty is stopped',g.is_visible('#q-err'),tx(g,'#q-err')); g.fill('#q-name','Otieno, Lake Traders'); g.fill('#q-ph','0110123456'); g.fill('#q-size','4000'); g.click('#sl .btn'); ok('ready for WhatsApp','private%20shortlist' in g.get_attribute('#q-done a','href'))
    print('\n== 6. Empty')
    g.evaluate("()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]);s.props=[];s.requests=[];s.saved=[];s.deals=[];s.files=[];s.log={};localStorage[k]=JSON.stringify(s)}")
    for h in ['home','find','saved']:
        g.goto('about:blank'); g.goto(U+at(h)); g.wait_for_timeout(500); x=g.inner_text('main'); ok(f'zero data: #{h}',len(x)>40 and 'NaN' not in x and 'undefined' not in x,x.strip().split('\n')[0][:50])
    for h in ('today','spaces','viewings','papers','numbers'): own(g,h); x=g.inner_text('#o'); ok(f'zero data: portal {h}',len(x)>40 and 'NaN' not in x and 'undefined' not in x,x.split('\n')[1][:40] if '\n' in x else x[:40])
    for P_,hs in ((adm,('now','checks','viewings','papers','numbers')),(crew,('today','checks','viewings'))):
        for h in hs: P_(g,h); x=g.inner_text('#o'); ok(f'zero data: {P_.__name__} {h}',len(x)>40 and 'NaN' not in x and 'undefined' not in x)
    g.goto(U); g.wait_for_timeout(400)
    print('\n== 8. Try to break it')
    for bad in ['{not json','null','{"props":3}','[]','{"props":[]}']:
        g.evaluate("s=>localStorage.setItem('halisi.spaces.v1',s)",bad); g.goto('about:blank'); g.goto(U+'spaces'); g.wait_for_timeout(400); ok(f'damaged saved data {bad!r}',tx(g,'#cnt')=='6 spaces to let',tx(g,'#cnt'))
    keep=len(ERR)
    for h in ['nonsense','HS-9999','%3Cscript%3E','HS-0142x','admin2/x']: g.goto('about:blank'); r=g.goto(U+h); g.wait_for_timeout(400); ok(f'bad link /{h}',r.status==404 and g.locator('#view h1').count()==1 and ('not on the plan' in tx(g,'#view h1') or 'not available' in tx(g,'#view h1')),tx(g,'#view h1'))
    other=[e for e in ERR[keep:] if '404' not in e]; ok('a bad link breaks nothing else',not other,other); del ERR[keep:]; pub(g,'find')
    go(g,'find'); old=g.evaluate("""()=>{const s=JSON.parse(localStorage['halisi.spaces.v1']||'null');return !!s}"""); 
    go(g,'privacy'); g.click('#wipe'); go(g,'find'); g.locator('[data-save]').first.click(); g.evaluate("""()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]);const p=s.props.find(p=>p.id==='HS-0139');p.checks.visit='2026-06-01';p.type='Office with an extremely long name that an owner typed without thinking';const q=s.props.find(p=>p.id==='HS-0148');q.photos=[];localStorage[k]=JSON.stringify(s)}"""); g.goto('about:blank'); g.goto(U+'spaces'); g.wait_for_timeout(500); ok('a space not visited for 90 days hides itself',tx(g,'#cnt')=='5 spaces to let',tx(g,'#cnt')); ok('missing photo has its own state','after' in tx(g,'#res') ); adm(g,'checks'); ok('and returns to the visit column','Visit again' in tx(g,'[data-l=visit]') and g.locator('[data-l=visit] .bc').count()==2)
    pub(g,'find'); g.evaluate("()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}}"); go(g,'space-HS-0142'); g.fill('#v-name','A'); g.fill('#v-co','B'); g.fill('#v-ph','0712345678'); g.click('#view-form .btn'); ok('phone storage full: viewing request still works','wa.me' in g.get_attribute('#v-done a','href'))
    c.close(); c,g=ctx(); g.goto(U+'spaces'); g.wait_for_timeout(700)
    for _ in range(12): g.locator('#res [data-save]').first.click()
    ok('12 fast taps on Save end where they started',g.locator('#res [data-save]').first.get_attribute('aria-pressed')=='false')
    g.locator('#res .card h3 a').nth(3).click(); g.wait_for_timeout(300); g.go_back(); g.wait_for_timeout(400); ok('back button',g.url.endswith('/spaces') and g.locator('#res .card').count()==6)
    c,g=ctx(); g.goto(U+'spaces'); g.wait_for_timeout(3500); go(g,'home',2500); ok('start on another page, then go home: opening screen works',g.is_visible('#lead h1') and g.evaluate("document.querySelector('#bld').getBoundingClientRect().width>100&&[...document.querySelectorAll('#bld img')].length>15&&[...document.querySelectorAll('#bld img')].every(i=>i.naturalWidth>0)")); c.close(); c,g=ctx()
    print('\n== 9. Every link and every button, page by page')
    seen=0;dead=[]
    # the search: two small lists under the bar, and typing that forgives mistakes
    c2,g2=ctx(390,800); g2.goto(U); g2.wait_for_timeout(700); ask=lambda k:(g2.click(f'#seek [data-ask={k}]'),g2.wait_for_timeout(350))
    typ=lambda s:(g2.fill('#q-in',s),g2.wait_for_timeout(150))
    ask('type'); bx=g2.locator('#q').bounding_box(); pl=g2.locator('#seek').bounding_box()
    ok('search: the list drops under the bar, the page stays',bx['y']>=pl['y']+pl['height'] and bx['height']<400 and g2.is_visible('#lead h1'))
    g2.click('.q-types [data-type=Godown]'); g2.wait_for_timeout(300); ok('search: type is chosen in place','Godown' in tx(g2,'#seek [data-ask=type]') and not g2.is_visible('#q') and '#find' not in g2.url)
    ask('area'); n=g2.locator('.q-list [data-area]').count(); ok('search: places all over Kenya',n>70 and all(g2.locator(f'.q-list [data-area="{x}"]').count()==1 for x in ('Mombasa','Kisumu','Nakuru','Eldoret','Thika','Ruiru')),n)
    ok('search: places with nothing are not marked',not any(x in tx(g2,'.q-list') for x in ('0 open','None','not have')))
    first=lambda:g2.locator('.q-list [data-area]').first.get_attribute('data-area') if g2.locator('.q-list [data-area]').count() else None
    for w,want in (('wstlands','Westlands'),('mombsa','Mombasa'),('kisumo','Kisumu'),('industral area','Industrial Area'),('nakru','Nakuru'),('godwn in ruiruu','Ruiru'),('msa','Mombasa'),('cbd','City centre'),('ongata rongai','Rongai'),("murang'a",'Murang’a'),('zzqqxx',None)):
        typ(w); ok(f'search: "{w}" suggests {want}',first()==want and g2.locator('.q-ask').count()==1,first())
    typ('<img src=x onerror=alert(1)>'); ok('search: typed code stays text',g2.locator('.q-list img').count()==0)
    page=lambda:(tx(g2,'#cnt'),tx(g2,'#tell') if g2.is_visible('#tell') else '',g2.locator('#res .card').count())
    def look(w,press=False):
        g2.goto('about:blank'); g2.goto(U); g2.wait_for_timeout(500); ask('area'); typ(w); g2.click('.q-ask') if press else g2.press('#q-in','Enter'); g2.wait_for_timeout(700); return page()
    r=look('kisumu godown'); ok('results: nothing there, so it says so and shows others',r[0]=='No godown in Kisumu right now' and 'But we have these' in r[1] and r[2]>2 and g2.locator('#res .card h3').first.inner_text().startswith('Godown'),r)
    r=look('zzqqxx',True); ok('results: unknown place',r[0]=='We don’t have “zzqqxx” right now' and 'But we have these' in r[1] and r[2]>2,r)
    r=look('wstlands'); ok('results: did you mean, with the right spaces',r[0]=='1 example' and 'You typed “wstlands”. Did you mean Westlands?' in r[1] and 'But we' not in r[1],r)
    r=look('westlands'); ok('results: right spelling asks nothing',r[0]=='1 example' and r[1]=='',r)
    r=look('<b>x</b>zz'); ok('results: typed code stays text',g2.locator('#cnt b').count()==0,r[0])
    r=look('mombsa'); g2.click('[data-near="Mombasa Road"]'); g2.wait_for_timeout(500); r2=page(); ok('results: the other reading is one press away','Nothing in Mombasa' in r[0] and r2[0]=='1 example' and r2[1]=='',r2)
    g2.click('.ftabs [data-v=Office]'); g2.wait_for_timeout(500); ok('search: a tab still works after that','office' in tx(g2,'#cnt').lower())
    g2.click('#q-top'); g2.wait_for_timeout(300); g2.keyboard.press('Escape'); g2.wait_for_timeout(300); ok('search: Escape closes it',not g2.is_visible('#q'))
    g2.click('#q-top'); g2.wait_for_timeout(300); g2.mouse.click(12,780); g2.wait_for_timeout(300); ok('search: a press outside closes it',not g2.is_visible('#q')); c2.close()
    # the legal pages: each has its own address, and every delete button really deletes
    for h,t in (('privacy','Your details are yours.'),('terms','Fair to both sides.'),('cookies','We set no cookies.')):
        g.goto(U+h); g.wait_for_timeout(500)
        ok('/'+h+' opens on its own address',g.locator('.law h1').inner_text().replace('\n',' ')==t)
    ok('the site sets no cookies',g.evaluate("document.cookie")=='' and not g.context.cookies())
    go(g,'find'); g.locator('[data-save]').first.click(); g.evaluate("sessionStorage.setItem('halisi.draft.test','x')")
    go(g,'cookies'); g.wait_for_selector('[data-drop=drafts]')
    ok('cookies: shows what is stored',g.locator('[data-drop=main]').count()==1)
    g.click('[data-drop=drafts]'); g.wait_for_timeout(300)
    ok('cookies: one thing is deleted, the rest stays',g.evaluate("sessionStorage.getItem('halisi.draft.test')") is None and g.locator('[data-drop=drafts]').count()==0 and g.locator('[data-drop=main]').count()==1)
    g.click('#wipe'); g.wait_for_timeout(600)
    ok('cookies: delete everything empties the browser',g.evaluate("""async()=>!(JSON.parse(localStorage['halisi.spaces.v1']||'{"saved":[]}').saved.length)&&!Object.keys(sessionStorage).some(k=>k.startsWith('halisi.draft'))&&!localStorage['halisi.team.me']&&!(await caches.keys()).length&&!(await indexedDB.databases()).some(d=>d.name==='halisi.files')"""))
    ok('footer: phone, WhatsApp and the three legal links are there',g.locator('#foot a[href^="tel:+"]').count()==1 and g.locator('#talk[href*="wa.me"]').count()==1 and all(g.locator(f'#foot a[href="/{x}"]').count()==1 for x in ('privacy','terms','cookies')))
    g.evaluate("document.querySelector('.f-word').scrollIntoView()"); g.wait_for_selector('.sh.loop',timeout=8000); g.wait_for_selector('.sh.loop.rub',timeout=25000); g.wait_for_timeout(1500)
    ok('footer: the name is drawn again on a computer',0<g.evaluate("[...document.querySelectorAll('.f-word .d')].filter(d=>+d.style.strokeDashoffset===1).length"))
    for h in ['home','find','space-HS-0142','saved','shortlist','list','about','privacy','terms','cookies']:
        g.goto('about:blank'); g.goto(U+at(h)); g.wait_for_timeout(600)
        hr=g.evaluate("()=>[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')))]")
        for l in hr:
            if l.startswith('#'): dead.append(l+' has a #') if not re.match(r'#q\d$',l) else None
            elif l.startswith('/') and not l.startswith('//'): seen+=1; g.request.get(U+l[1:]).ok or dead.append(l)
        g.goto('about:blank'); g.goto(U+at(h)); g.wait_for_timeout(500); n=g.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled).length"); before=len(ERR); clicked=0
        for i in range(n):
            g.goto('about:blank'); g.evaluate("0"); g.goto(U+at(h)); g.wait_for_timeout(160); L=g.evaluate_handle("i=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled)[i]",i).as_element()
            if L: L.evaluate("e=>e.click()"); g.wait_for_timeout(60); clicked+=1
        ok(f'#{h}: {len(hr)} links, {clicked} buttons clicked',len(ERR)==before,'no errors' if len(ERR)==before else ERR[-1])
    for P_,hs in ((own,('today','spaces','viewings','papers','numbers')),(adm,('now','checks','viewings','papers','numbers')),(crew,('today','checks','viewings','visit-HS-0159'))):
        for h in hs:
            P_(g,h); Q='#o button:visible:not([disabled])'; n=g.locator(Q).count(); before=len(ERR)
            for i in range(n):
                P_(g,h); L=g.locator(Q).nth(i)
                if L.count(): L.evaluate('e=>e.click()'); g.wait_for_timeout(60)
            ok(f'{P_.__name__} portal {h}: {n} buttons clicked',len(ERR)==before,'' if len(ERR)==before else ERR[-1])
    ok('dead links',not dead,dead or f'0 of {seen} followed'); c.close()
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); ok('Vora credit',tx(g,'#vora')=='Made by Vora' and g.get_attribute('#vora','href')=='https://vorainternational.com',tx(g,'#vora')); ok('the email is in the footer',g.locator('footer a[href="mailto:halisi@vorainternational.com"]').inner_text()=='Email' and 'halisi@vorainternational.com' in g.request.get(U+'privacy').text()); ok('the front page answers the first questions',g.locator('#know details').count()==5 and g.locator('script[type="application/ld+json"]').evaluate_all("l=>l.filter(e=>e.textContent.includes('FAQPage')).length")==1); r=g.request.get(U+'about').text(); ok('and only it says so to search engines','What is Halisi Spaces?","acceptedAnswer' not in r and '"FAQPage"' not in r); 
    # what assistants and search engines read without running anything
    import json as J, re as X_
    P_=['','spaces','offices','godowns','shops','guide','about','list','privacy','terms','cookies']; H=[g.request.get(U+p).text() for p in P_]
    def ld(h): return [J.loads(x) for x in X_.findall(r'<script type="application/ld\+json">(.*?)</script>',h,X_.S)]
    for p_,h in zip(P_,H):
        d=ld(h); o=[x for x in d if x.get('@type')=='Organization']; w=[x for x in d if x.get('@type')=='WebPage']
        ok('/'+p_+' names the company, its logo and the page',len(o)==1 and o[0]['name']=='Halisi Spaces' and o[0]['logo'].startswith('https://') and len(w)==1 and w[0]['url'].rstrip('/').endswith(p_) and len(w[0]['description'])>50,(len(o),w))
    im=[i for h in H for i in X_.findall('<img[^>]*>',h)]; al=[i for i in im if X_.search('alt="[^"]+"',i)]; ok('photos are described',len(al)/len(im)>=.9,(len(al),len(im),[i[:90] for i in im if i not in al][:4]))
    ok('a page nobody should find says nothing about itself','"WebPage"' not in g.request.get(U+'nothing-here').text())
    ok('no link to Halisi Rent, as the owner asked',g.locator('a[href*="halisi-rent"]').count()==0); c.close()
    print('\n== 10. Phone, keyboard, slow phones, less motion')
    for w in (320,390,768,1280,1920):
        c,g=ctx(w,800); g.goto(U); g.wait_for_timeout(500); bad=[]
        for h in ['home','find','space-HS-0142','shortlist','list','about','privacy','terms','cookies']:
            go(g,h,130); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and bad.append((h,o))
        [(P_(g,t),(lambda o:o>0 and bad.append((P_.__name__+' '+t,o)))(g.evaluate("document.documentElement.scrollWidth-innerWidth"))) for P_,hs in ((own,('today','spaces','viewings','papers','numbers')),(adm,('now','checks','viewings','papers','numbers')),(crew,('today','checks','viewings','visit-HS-0159'))) for t in hs]; ok(f'{w}px wide: nothing runs off the screen',not bad,bad or '7 pages and 14 portal screens'); c.close()
    c,g=ctx(390,844,has_touch=True,is_mobile=True); g.goto(U); g.wait_for_timeout(600); g.tap('#menuB'); g.wait_for_timeout(700); ok('phone menu opens',g.locator('#menu.open').count()==1); g.keyboard.press('Escape'); ok('Escape closes it',g.locator('#menu.open').count()==0); g.tap('#menuB'); g.wait_for_timeout(700); g.tap('#menu nav a >> nth=0'); g.wait_for_timeout(400); ok('phone menu goes to spaces',tx(g,'#cnt')=='6 examples'); g.tap('#more'); ok('phone filters open',g.is_visible('#f-area')); c.close()
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); g.keyboard.press('Tab'); f=g.evaluate("document.activeElement.textContent"); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('keyboard: first Tab is a skip link that works',tx(g,'#cnt')=='6 examples',f); c.close()
    c,g=ctx(reduced_motion='reduce'); g.goto(U); g.wait_for_timeout(500); ok('less motion: full page, no scroll trap',g.evaluate("document.querySelector('#open').offsetHeight<innerHeight*1.2") and g.is_visible('#lead h1')); c.close()
    c,g=ctx(); g.add_init_script("const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}"); g.goto(U); g.wait_for_timeout(600); ok('phone that cannot draw 3D: building and search are there',g.is_visible('#bld') and g.is_visible('#seek')); q=g.evaluate("[document.querySelectorAll('canvas').length,performance.getEntriesByType('resource').filter(r=>/three|gate|block|yard/.test(r.name)).length]"); ok('no 3D left on the site',q==[0,0],q); c.close()
    c,g=ctx(); g.add_init_script("const o=window.requestAnimationFrame;window.requestAnimationFrame=f=>o(t=>{const e=performance.now()+130;while(performance.now()<e);f(t)})"); g.goto(U); g.wait_for_timeout(1500); g.evaluate("scrollTo(0,innerHeight*1.2)"); g.wait_for_timeout(5000); x=g.evaluate("(()=>{const r=document.querySelector('#ph1').getBoundingClientRect();return Math.abs(r.top+r.height/2-innerHeight/2)})()"); ok('very slow phone (7 frames a second): the opening still finishes',x<4,f'{x:.1f} px from its place'); c.close()
    print('\n== 11. Bad network, then none'); c,g=ctx(390,844); cd=c.new_cdp_session(g); cd.send('Network.enable'); cd.send('Network.emulateNetworkConditions',{'offline':False,'latency':400,'downloadThroughput':50000,'uploadThroughput':20000}); t=time.time(); g.goto(U,wait_until='commit'); g.wait_for_selector('#lead h1'); g.wait_for_selector('#bar a',state='attached'); ok('slow 3G (400 kbit/s): text and menu ready',time.time()-t<15,f'{time.time()-t:.1f} s'); seek(g,'office'); ok('slow 3G: search works before photos arrive',tx(g,'#cnt')=='2 examples',f'{time.time()-t:.1f} s'); c.close()
    c,g=ctx(390,844); g.goto(U); g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(2500); c.set_offline(True); g.reload(); g.wait_for_timeout(1500); ok('no internet, reload: site opens',g.is_visible('#lead h1')); go(g,'find'); ok('no internet: spaces and photos show',tx(g,'#cnt')=='6 examples' and g.evaluate("[...document.querySelectorAll('#res img')].slice(0,1).every(i=>i.naturalWidth>0)")); go(g,'list')
    g.click('#l-next'); g.fill('#l-size','900'); g.fill('#l-rent','90000'); g.click('#l-next'); g.click('#l-next'); g.fill('#l-name','Offline Owner'); g.fill('#l-ph','0712345678')
    g.click('#l-next'); g.wait_for_timeout(300); ok('no internet: owner can still list, saved on the phone','HS-0167' in tx(g,'#view')); c.close()
    b.close()
E1=[e for e in ERR if 'ERR_INTERNET' not in e and 'favicon' not in e]
print('\n== Browser errors during the whole run:',len(E1)); [print('  ',e[:200]) for e in dict.fromkeys(E1)]
print(f'\nRESULT  {sum(R)} passed, {len(R)-sum(R)} failed, of {len(R)}')
sys.exit(0 if all(R) and not E1 else 1)
