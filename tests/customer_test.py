"""Customer test. Drives the real site in a real browser and prints PASS or FAIL for every step.
Needs: pip install playwright && playwright install chromium. Start the site first with: npm start
Run: python3 tests/customer_test.py [address]"""
import json, os,sys,time
from playwright.sync_api import sync_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
R=[];ERR=[]
def ok(name,cond,got=''):
    R.append(bool(cond)); print(('PASS ' if cond else 'FAIL ')+name+(f'   -> {got}' if got!='' else ''),flush=True)
A=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=A)
    def ctx(w=1280,h=800,**k):
        c=b.new_context(viewport={'width':w,'height':h},**k); g=c.new_page(); g.set_default_timeout(8000)
        g.on('pageerror',lambda e:ERR.append(str(e))); g.on('console',lambda m:m.type=='error' and ERR.append(m.text)); return c,g
    def go(g,h,t=250): g.evaluate(f"location.hash='#{h}'"); g.wait_for_timeout(t)
    tx=lambda g,s:g.locator(s).first.inner_text()
    def own(g,t='today'): g.goto('about:blank'); g.goto(U+'owner#'+t); g.wait_for_timeout(500)
    def adm(g,t='now'): g.goto('about:blank'); g.goto(U+'admin#'+t); g.wait_for_timeout(500)
    def crew(g,t='today'): g.goto('about:blank'); g.goto(U+'team#'+t); g.wait_for_timeout(500)
    def pub(g,h): g.goto('about:blank'); g.goto(U+'#'+h); g.wait_for_timeout(500)
    def act(g,k): g.click(f'dialog [data-act="{k}"]'); g.wait_for_timeout(350)
    def seek(g,t): g.click('#seek'); g.wait_for_timeout(500); g.fill('#q-in',t); g.click('#q-go'); g.wait_for_timeout(600)
    print('\n== 0. Menu, documents, wording'); c,g=ctx(); g.goto(U); g.wait_for_timeout(1200); g.click('[data-drop="0"]'); g.wait_for_timeout(500); ok('menu: panel shows a photo and three kinds of space',g.locator('#drop.on .d-pic:visible').count()==1 and g.locator('#drop .d-links:visible a').count()==3); g.click('#drop a:has-text("Offices")'); g.wait_for_timeout(700); ok('Offices link opens only offices',tx(g,'#cnt')=='2 spaces' and g.locator('#drop.on').count()==0,tx(g,'#cnt'))
    g.focus('[data-drop="0"]'); g.keyboard.press('Enter'); g.keyboard.press('Tab'); ok('keyboard: Tab goes into the panel',g.evaluate("document.activeElement.closest('#drop')!==null")); g.keyboard.press('Escape'); ok('Escape closes the panel and goes back to its button',g.locator('#drop.on').count()==0 and g.evaluate("document.activeElement.dataset.drop")=='0')
    go(g,'home',900); pos=lambda: g.evaluate("[document.querySelector('#slide').getBoundingClientRect().left,document.querySelector('#ph1').getBoundingClientRect().top]")
    a=pos(); g.evaluate("scrollTo(0,innerHeight*1.2)"); g.wait_for_timeout(1200); b1=pos(); ok('scrolling lifts the phone and slides the big words left',b1[0]<a[0]-400 and b1[1]<a[1]-200,f'{a} to {b1}'); g.evaluate("scrollTo(0,0)"); g.wait_for_timeout(1200); a2=pos(); ok('scrolling back puts them back',abs(a2[0]-a[0])<2 and abs(a2[1]-a[1])<2)
    g.evaluate("document.querySelector('#facts').scrollIntoView()"); g.wait_for_timeout(2400); n=g.evaluate("[...document.querySelectorAll('#facts dd')].map(e=>e.textContent).join()"); ok('numbers count up to the true figures',n=='3,90,6',n)
    g.evaluate("document.querySelector('#now').scrollIntoView()"); g.wait_for_timeout(900); ok('back arrow is off at the start',g.is_disabled('[data-row="-1"]')); g.click('[data-row="1"]'); g.wait_for_timeout(900); ok('arrow moves the row of spaces',g.evaluate("document.querySelector('#feat').scrollLeft")>200 and g.is_enabled('[data-row="-1"]'))
    ok('no zero, no rent cards on the front page',g.locator('#home .calc, #home [data-rent]').count()==0 and '0' not in g.evaluate("[...document.querySelectorAll('#facts dd')].map(e=>e.textContent)"))
    g.evaluate("document.querySelector('#facts').scrollIntoView()"); g.wait_for_timeout(900); old=tx(g,'#pick'); g.click('#town button >> nth=2'); g.wait_for_timeout(300); new=tx(g,'#pick'); ok('map phone: tapping a pin changes the card',old!=new,new.replace('\n',' ')); g.click('#pick'); g.wait_for_timeout(700); ok('map phone: the card opens that space','#space-HS-' in g.url,g.url[-14:]); go(g,'home',700)
    st=lambda y:(g.evaluate(f"scrollTo(0,innerHeight*{y})"),g.wait_for_timeout(1500),g.evaluate("getComputedStyle(document.querySelector('#ph1 .scr')).getPropertyValue('--t')"))[2]; q=[float(st(y)) for y in (.9,1.5,2.3)]; ok('phone goes through its three screens as you scroll',q==[0,1,2],q); ok('all three checks end ticked',g.locator('.s3 li.ok').count()==3)
    for h in ('home','about','list','find','privacy','shortlist'):
        go(g,h,500); t=g.inner_text('body').lower(); w=[x for x in ('fee','commission','one month','half for','per cent','no tenant','pay once') if __import__('re').search(r'\b'+x+r'\b',t)]; ok(f'#{h}: no fee, share or terms are stated',not w,w or '')
    ok('the site never links to the owner portal',g.evaluate("[...document.querySelectorAll('a')].every(a=>!/owner/.test(a.href))")); go(g,'home',700)
    ok('documents say they are samples',g.locator('#checks img[alt*="not real"]').count()==3)
    g.evaluate("document.querySelector('#now').scrollIntoView()"); g.wait_for_timeout(500); g.mouse.wheel(0,-150); g.wait_for_timeout(700); k=g.evaluate("getComputedStyle(document.querySelector('#bar nav a')).color"); ok('header words are dark on white after the opening',k=='rgb(20, 18, 26)',k); c.close()
    for w,h in ((360,740),(390,844),(980,1850),(1440,900)):
        c,g=ctx(w,h); g.goto(U); g.wait_for_timeout(900); on=g.evaluate("[...document.querySelectorAll('#bar > *')].filter(e=>getComputedStyle(e).display!=='none').every(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>20&&e.contains(x)||e.tagName==='NAV'})")
        gap=g.evaluate("(()=>{let m=0;const s=[...document.querySelectorAll('#home > section')];s.slice(2).forEach((e,i)=>{const a=Math.max(...[...s[i+1].children].map(x=>x.getBoundingClientRect().bottom)),b=Math.min(...[...e.children].map(x=>x.getBoundingClientRect().top));m=Math.max(m,b-a)});return m})()")
        ok(f'{w} x {h}: header is all there, no gap between sections over 260 px',on and gap<=260,f'largest gap {gap:.0f} px'); c.close()
    print('\n== 0b. Pages for Google'); seen_t=set()
    for path,word,n in [('','Move in sure',None),('offices','2 spaces',2),('godowns','3 spaces',3),('shops','1 space',1),('about','How we do it',None)]:
        c,g=ctx(); g.goto(U+path); g.wait_for_timeout(700); t=g.title(); d=g.get_attribute('meta[name=description]','content'); k=g.get_attribute('link[rel=canonical]','href'); vis=g.evaluate("[...document.querySelectorAll('h1')].filter(e=>e.offsetParent).map(e=>e.innerText.replace(/\\s+/g,' '))")
        ok(f'/{path}: own title, description, address and one heading',t not in seen_t and 30<=len(t)<=65 and 90<=len(d)<=160 and k=='https://halisi-spaces.vercel.app/'+path and len(vis)==1 and vis[0].startswith(word),f'{t} ({len(t)}, {len(d)}) {vis}'); seen_t.add(t); ok(f'/{path}: every picture has a description or is marked as decoration',g.evaluate("[...document.images].every(i=>i.hasAttribute('alt'))")); c.close()
    c,g=ctx()
    core=json.loads(__import__('subprocess').run(['node','-e',"const s=require('fs').readFileSync('public/sw.js','utf8');console.log(JSON.stringify(eval(s.match(/CORE=(\\[.*?\\]);/s)[1])))"],capture_output=True,text=True).stdout); bad=[f for f in core if core.count(f)>1 or not g.request.get(U+f).ok]; ok('offline list: every file is there, none twice',not bad,f'{len(core)} files {bad}')
    r=g.request.get(U+'sitemap.xml'); ok('sitemap lists the five public pages, not the portal',r.ok and r.text().count('<loc>')==5 and 'owner' not in r.text()); r=g.request.get(U+'robots.txt'); ok('robots.txt points to it','Sitemap: https://halisi-spaces.vercel.app/sitemap.xml' in r.text()); c.close()
    print('\n== 1. A business looks for a godown'); c,g=ctx(); g.goto(U); g.wait_for_timeout(1500)
    ok('home opens with headline','sure' in tx(g,'h1'),tx(g,'h1').replace('\n',' '))
    seek(g,'godown')
    ok('hero search for Godown',tx(g,'#cnt')=='3 spaces' and g.locator('#res .card').count()==3,tx(g,'#cnt'))
    g.click('#more'); g.click('[data-f=size][data-v=l]'); ok('filter over 6,000 sq ft',tx(g,'#cnt')=='2 spaces',tx(g,'#cnt'))
    g.click('[data-f=type][data-v=Shop]'); ok('impossible filter shows help, not a blank page','Nothing fits' in tx(g,'#res'),tx(g,'#res h2'))
    g.click('#clr'); ok('clear filters',tx(g,'#cnt')=='6 spaces',tx(g,'#cnt'))
    g.click('#more'); g.select_option('#f-sort','low'); f=tx(g,'#res .card'); ok('lowest cost first','108,000' in f,f.split('\n')[3] if len(f.split('\n'))>3 else f)
    g.select_option('#f-area','Ruiru'); ok('area filter',tx(g,'#cnt')=='1 space',tx(g,'#cnt')); g.select_option('#f-area','')
    g.click('[data-f=map][data-v=true]'); ok('map shows every space',g.locator('a.pin').count()==6,str(g.locator('a.pin').count())+' pins')
    g.locator('.maplist a',has_text='Westlands').click(); g.wait_for_timeout(300); ok('map list opens the space',tx(g,'#view h1')=='Office, Westlands',tx(g,'#view h1'))
    go(g,'space-HS-0142'); t=tx(g,'aside'); ok('all-in cost adds up (390,000 + 24,000)','414,000' in t); ok('deposit is left to the lease','Agreed in the lease' in t and '1,194,000' not in t)
    ids=g.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)"); ok('no two things share a name',len(ids)==len(set(ids)))
    g.click('.shot'); g.wait_for_timeout(600); ok('photo opens large',g.is_visible('.viewer img') and tx(g,'.viewer .v-top span')=='1 of 2',tx(g,'.viewer .v-top span')); g.click('.viewer [data-go="1"]'); ok('next photo',tx(g,'.viewer .v-top span')=='2 of 2'); g.keyboard.press('ArrowRight'); ok('goes round to the first',tx(g,'.viewer .v-top span')=='1 of 2'); g.keyboard.press('Escape'); g.wait_for_timeout(200); ok('Escape closes it and returns to the photo',g.locator('.viewer').count()==0 and g.evaluate("document.activeElement.classList.contains('shot')"))
    g.click('[data-to="plan-h"]'); g.wait_for_timeout(900); ok('floor plan tile goes to the plan',g.evaluate("(()=>{const r=document.querySelector('#plan-h').getBoundingClientRect();return r.top>0&&r.top<innerHeight})()"))
    ok('days offered: 5, none is Sunday',g.locator('.days input[name=day]').count()==5 and 'Sun' not in tx(g,'.days'),tx(g,'.days').replace('\n',' ')); ok('three more spaces, not this one',g.locator('.near .card').count()==3 and g.locator('.near a[href="#space-HS-0142"]').count()==0)
    print('\n== 2. Request a viewing, badly then properly')
    g.click('#view-form .btn'); ok('empty form is stopped','name' in tx(g,'#v-err'),tx(g,'#v-err'))
    g.fill('#v-name','<img src=x onerror=alert(1)>'); g.fill('#v-co',"O'Brien & Sons \"Ltd\""); g.fill('#v-ph','12345'); g.click('#view-form .btn'); ok('bad phone is stopped','mobile number' in tx(g,'#v-err'),tx(g,'#v-err'))
    g.reload(); g.wait_for_timeout(900); ok('refresh keeps what I typed',g.input_value('#v-co').startswith("O'Brien"),g.input_value('#v-co'))
    g.fill('#v-ph','0712 345 678'); g.locator('.days input[name=day]').nth(2).check(); g.check('.days input[value=afternoon]'); pick=g.locator('.days input[name=day]:checked').get_attribute('value'); g.click('#view-form .btn'); h=g.get_attribute('#v-done a','href'); ok('goes to WhatsApp with details filled in','wa.me/254789979124' in h and 'HS-0142' in h,h[:72]); ok('with the day and time picked','afternoon' in h and pick.split(' ')[0] in h,pick)
    adm(g,'viewings'); ok('admin sees the request; hostile name is only text','<img src=x' in tx(g,'#o') and g.locator('#o img').count()==0); ok('and it is in the live list','<img src=x' in (adm(g),tx(g,'.feed'))[1])
    adm(g,'viewings'); g.locator('[data-req]').first.click(); g.wait_for_timeout(300); act(g,'yes'); ok('admin confirms the day','Confirmed' in tx(g,'#o'),tx(g,'#toast')); g.locator('[data-req]:has-text("<img")').first.click(); g.wait_for_timeout(300); act(g,'give'); ok('nobody chosen: it asks who goes','Pick who' in tx(g,'#toast')); g.check('dialog input[value=s2]',force=True); act(g,'give'); crew(g); g.click('#who-am'); g.wait_for_timeout(300); act(g,'s2'); ok('the team member sees that viewing on the route','<img' in tx(g,'.stops'),tx(g,'#o h1'))
    g.locator('[data-host]').first.click(); g.wait_for_timeout(300); g.fill('#h-n','Liked it, wants a second look'); act(g,'done'); adm(g); ok('what they say reaches the admin','second look' in tx(g,'.feed')); g.goto(U); g.wait_for_timeout(500)
    print('\n== 3. Save and compare'); go(g,'find'); g.click('[data-f=map][data-v=false]')
    for i in range(3): g.locator('#res [data-save]').nth(i).click()
    g.click('#toast a'); g.wait_for_timeout(300); ok('compare table has 3 spaces',g.locator('.cmp thead [data-save]').count()==3); ok('best values marked',g.locator('.cmp .best').count()>=3,g.locator('.cmp .best').count())
    g.locator('.cmp [data-save]').first.click(); ok('remove one',g.locator('.cmp thead [data-save]').count()==2); g.reload(); g.wait_for_timeout(700); ok('saved spaces survive a refresh',g.locator('.cmp thead [data-save]').count()==2)
    print('\n== 4. Owner lists a space, team checks it, it goes live'); go(g,'list'); g.click('#ls .btn'); ok('empty listing is stopped',g.is_visible('#l-err'),tx(g,'#l-err'))
    for k,v in {'l-size':'2,750','l-rent':'310,000','l-serv':'20000','l-name':'Grace Njeri','l-ph':'+254 711 222 333'}.items(): g.fill('#'+k,v)
    g.select_option('#l-area','Parklands'); g.click('#ls .btn'); g.wait_for_timeout(200); h=g.get_attribute('#l-done a.btn','href'); ok('listing goes to the team on WhatsApp','wa.me/254789979124' in h and 'Grace' in h and '310000' in h,h[:70]); own(g,'spaces'); ok('appears in owner portal','Office, Parklands' in tx(g,'#o'))
    g.goto(U+'#find'); g.wait_for_timeout(500); ok('NOT public before checks','Parklands' not in tx(g,'#view')); go(g,'space-HS-0167'); ok('direct link before checks is refused','not listed' in tx(g,'#view'),tx(g,'#view h1'))
    crew(g,'visit-HS-0167'); ok('visit cannot be opened early','No visit due' in tx(g,'#o'))
    adm(g,'checks'); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); act(g,'pass'); ok('papers cannot pass unticked','Tick all' in tx(g,'#toast') and g.locator('dialog').count()==1)
    for i in range(3): g.check(f'#d{i}')
    act(g,'pass'); ok('papers pass, waits for owner','Waiting for owner' in tx(g,'[data-l=search]')); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); ok('search cannot be passed before owner approves',g.locator('dialog [data-act=pass]').count()==0)
    own(g,'spaces'); g.click('[data-land="HS-0167"]'); g.wait_for_timeout(300); act(g,'ok'); adm(g,'checks'); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); act(g,'pass'); g.click('.board [data-sp="HS-0167"]'); g.wait_for_timeout(300); g.check('dialog input[value=s1]',force=True); act(g,'give'); crew(g); g.click('#who-am'); g.wait_for_timeout(300); act(g,'s1'); ok('the visit is on the team member\'s route','Parklands' in tx(g,'.stops')); g.click('a[href="#visit-HS-0167"]'); g.wait_for_timeout(300)
    ok('stamp button locked',g.is_disabled('#sub'),tx(g,'#sub'))
    for i in range(5): g.check(f'#m{i}')
    ok('5 of 6 is still locked',g.is_disabled('#sub') and '1 still' in tx(g,'#sub'),tx(g,'#sub')); g.check('#m5'); ok('6 of 6 without photo is still locked',g.is_disabled('#sub'),tx(g,'#sub'))
    g.set_input_files('#fi',[{'name':'notes.txt','mimeType':'text/plain','buffer':b'hello'}]); g.wait_for_timeout(300); ok('a text file is not accepted as a photo',g.is_disabled('#sub'),tx(g,'#toast'))
    g.set_input_files('#fi',['public/img/office-c.webp']); g.wait_for_timeout(900); ok('real photo unlocks it',g.is_enabled('#sub'),tx(g,'#sub'))
    g.click('#sub'); g.wait_for_timeout(500); pub(g,'space-HS-0167'); ok('live with today\'s stamp',tx(g,'#view h1')=='Office, Parklands' and g.locator('.stamp').count()>0,g.get_attribute('.report .stamp','aria-label'))
    go(g,'find'); ok('now public',tx(g,'#cnt')=='7 spaces',tx(g,'#cnt'))
    adm(g,'checks'); g.click('.board [data-sp="HS-0161"]'); g.wait_for_timeout(300); g.click('dialog summary'); act(g,'fail'); ok('a fail needs a reason','Say what' in tx(g,'#toast')); g.fill('#why','The deed names another owner.'); act(g,'fail'); ok('failed space leaves the board','another owner' in tx(g,'#o') and g.locator('.board [data-sp="HS-0161"]').count()==0); pub(g,'space-HS-0161'); ok('failed space stays off the site','not listed' in tx(g,'#view'))
    adm(g,'papers'); n=g.locator('[data-paper]').count(); g.click('[data-send]'); g.wait_for_timeout(300); g.select_option('#n-k','Lease'); g.select_option('#n-p','HS-0142'); act(g,'go'); ok('admin sends an agreement',g.locator('[data-paper]').count()==n+1); own(g,'papers'); ok('the owner gets it','Lease' in tx(g,'.sheets'))
    adm(g,'checks'); g.click('.board [data-sp="HS-0142"]'); g.wait_for_timeout(300); act(g,'offer'); g.wait_for_timeout(200); g.fill('#o-r','410,000'); act(g,'go'); own(g); ok('an offer passed on reaches the owner','410,000' in tx(g,'#o'))
    print('\n== 4b. Owner portal')
    for t in ('owner','admin','team'): g.goto(U+t); g.wait_for_timeout(300); ok(f'/{t} stays out of Google','noindex' in g.get_attribute('meta[name=robots]','content'))
    own(g); ok('Today lists what needs the owner',g.locator('.card-l .row').count()>=3,tx(g,'#o h2')); g.click('[data-offer]'); g.wait_for_timeout(300); act(g,'yes'); ok('accept an offer',g.locator('[data-offer]').count()==0); own(g,'spaces'); ok('it shows on the space, with no fee','Offer accepted' in tx(g,'#o') and 'fee' not in tx(g,'#o').lower()); g.click('[data-undo]'); g.click('[data-offer]'); g.wait_for_timeout(300); act(g,'no'); ok('undo, then decline','Offer declined' in tx(g,'#o'))
    g.evaluate("()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]);s.requests.find(r=>r.id==='r1').status='new';localStorage[k]=JSON.stringify(s)}"); own(g,'viewings'); n=g.locator('.st.new').count(); ok('sees who wants to visit and when',n>=1 and 'Achieng' in tx(g,'#o'),tx(g,'.row').replace('\n',', ')); g.click('[data-view="r1"]'); g.wait_for_timeout(300); act(g,'yes'); ok('confirm a viewing',g.locator('.st.new').count()==n-1); g.reload(); g.wait_for_timeout(500); ok('still confirmed after a refresh',g.locator('.st.new').count()==n-1)
    own(g,'papers'); m=g.locator('.pg:not(.done)').count(); g.click('.pg:not(.done) >> nth=0'); g.wait_for_timeout(600); D='dialog.deal '; go_=lambda: g.click(D+'form > .btn'); go_(); ok('cannot sign without a name','full name' in tx(g,'#s-err')); g.fill('#s-name','Grace Njeri'); go_(); ok('cannot sign an empty box','sign in the box' in tx(g,'#s-err'))
    g.locator(D+'canvas').scroll_into_view_if_needed(); q=g.locator(D+'canvas').bounding_box(); g.mouse.move(q['x']+30,q['y']+90); g.mouse.down(); [g.mouse.move(q['x']+30+i*12,q['y']+90+(-1)**i*30) for i in range(12)]; g.mouse.up(); go_(); ok('must say it was read','read it' in tx(g,'#s-err')); g.check('#s-ok'); go_(); g.wait_for_timeout(400); ok('signed',g.locator('.pg:not(.done)').count()==m-1 and 'You signed' in tx(g,'#o')); g.reload(); g.wait_for_timeout(500); g.click('.pg.done >> nth=0'); g.wait_for_timeout(500); ok('the signature is kept','Grace Njeri' in tx(g,D) and g.evaluate("document.querySelector('.signed img').naturalWidth>0")); g.keyboard.press('Escape')
    adm(g); ok('the admin sees it was signed','Grace Njeri signed' in tx(g,'.feed')); own(g,'papers'); L='[data-kind=Lease]'; g.set_input_files(L,[{'name':'lease.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 test'}]); g.wait_for_timeout(500); ok('a PDF can be added','lease.pdf' in tx(g,'.slots')); g.set_input_files(L,[{'name':'run.exe','mimeType':'application/x-msdownload','buffer':b'MZ'}]); g.wait_for_timeout(400); ok('other kinds of file are refused','run.exe' not in tx(g,'.slots') and 'not a PDF' in tx(g,'#toast'),tx(g,'#toast')); g.reload(); g.wait_for_timeout(500); g.click('[data-file]:has-text("lease.pdf")'); g.wait_for_timeout(300)
    with g.expect_download() as d: g.click('dialog [data-act=get]')
    ok('the same file opens again after a refresh',open(d.value.path(),'rb').read()==b'%PDF-1.4 test' and d.value.suggested_filename=='lease.pdf'); g.click('dialog [data-act=del]'); ok('one tap on Remove only asks','lease.pdf' in tx(g,'.slots')); act(g,'del'); ok('the second removes it','lease.pdf' not in tx(g,'.slots'))
    own(g,'numbers'); n=int(tx(g,'.big b')); g.goto(U+'#space-HS-0142'); g.wait_for_timeout(500); own(g,'numbers'); ok('opening a space is counted',int(tx(g,'.big b'))==n+1,f'{n} then {tx(g,".big b")}'); g.goto(U+'#owner'); g.wait_for_timeout(900); ok('the old address goes to the portal',g.url.rstrip('/').endswith('/owner'),g.url); g.goto(U+'#team'); g.wait_for_timeout(900); ok('and the old team address to the admin','/admin' in g.url,g.url); g.goto(U+'#find'); g.wait_for_timeout(500)
    print('\n== 5. Private shortlist'); go(g,'shortlist'); g.click('#sl .btn'); ok('empty is stopped',g.is_visible('#q-err'),tx(g,'#q-err')); g.fill('#q-name','Otieno, Lake Traders'); g.fill('#q-ph','0110123456'); g.fill('#q-size','4000'); g.click('#sl .btn'); ok('ready for WhatsApp','private%20shortlist' in g.get_attribute('#q-done a','href'))
    print('\n== 6. Empty')
    g.evaluate("()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]);s.props=[];s.requests=[];s.saved=[];s.deals=[];s.files=[];s.log={};localStorage[k]=JSON.stringify(s)}")
    for h in ['home','find','saved']:
        g.goto('about:blank'); g.goto(U+'#'+h); g.wait_for_timeout(500); x=g.inner_text('main'); ok(f'zero data: #{h}',len(x)>40 and 'NaN' not in x and 'undefined' not in x,x.strip().split('\n')[0][:50])
    for h in ('today','spaces','viewings','papers','numbers'): own(g,h); x=g.inner_text('#o'); ok(f'zero data: portal {h}',len(x)>40 and 'NaN' not in x and 'undefined' not in x,x.split('\n')[1][:40] if '\n' in x else x[:40])
    for P_,hs in ((adm,('now','checks','viewings','papers','numbers')),(crew,('today','checks','viewings'))):
        for h in hs: P_(g,h); x=g.inner_text('#o'); ok(f'zero data: {P_.__name__} {h}',len(x)>40 and 'NaN' not in x and 'undefined' not in x)
    g.goto(U); g.wait_for_timeout(400)
    print('\n== 8. Try to break it')
    for bad in ['{not json','null','{"props":3}','[]','{"props":[]}']:
        g.evaluate("s=>localStorage.setItem('halisi.spaces.v1',s)",bad); g.goto('about:blank'); g.goto(U+'#find'); g.wait_for_timeout(400); ok(f'damaged saved data {bad!r}',tx(g,'#cnt')=='6 spaces',tx(g,'#cnt'))
    for h in ['nonsense','space-HS-9999','%3Cscript%3E','space-HS-0142x']: go(g,h); ok(f'bad link #{h}',g.locator('#view h1').count()==1,tx(g,'#view h1'))
    go(g,'find'); old=g.evaluate("""()=>{const s=JSON.parse(localStorage['halisi.spaces.v1']||'null');return !!s}"""); 
    go(g,'privacy'); g.click('#wipe'); go(g,'find'); g.locator('[data-save]').first.click(); g.evaluate("""()=>{const k='halisi.spaces.v1',s=JSON.parse(localStorage[k]);const p=s.props.find(p=>p.id==='HS-0139');p.checks.visit='2026-06-01';p.type='Office with an extremely long name that an owner typed without thinking';const q=s.props.find(p=>p.id==='HS-0148');q.photos=[];localStorage[k]=JSON.stringify(s)}"""); g.goto('about:blank'); g.goto(U+'#find'); g.wait_for_timeout(500); ok('a space not visited for 90 days hides itself',tx(g,'#cnt')=='5 spaces',tx(g,'#cnt')); ok('missing photo has its own state','after' in tx(g,'#res') ); adm(g,'checks'); ok('and returns to the visit column','Visit again' in tx(g,'[data-l=visit]') and g.locator('[data-l=visit] .bc').count()==2)
    pub(g,'find'); g.evaluate("()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}}"); go(g,'space-HS-0142'); g.fill('#v-name','A'); g.fill('#v-co','B'); g.fill('#v-ph','0712345678'); g.click('#view-form .btn'); ok('phone storage full: viewing request still works','wa.me' in g.get_attribute('#v-done a','href') and 'full' in tx(g,'#v-done'))
    c.close(); c,g=ctx(); g.goto(U+'#find'); g.wait_for_timeout(700)
    for _ in range(12): g.locator('#res [data-save]').first.click()
    ok('12 fast taps on Save end where they started',g.locator('#res [data-save]').first.get_attribute('aria-pressed')=='false')
    g.locator('#res .card h3 a').nth(3).click(); g.wait_for_timeout(300); g.go_back(); g.wait_for_timeout(400); ok('back button',g.url.endswith('#find') and g.locator('#res .card').count()==6)
    c,g=ctx(); g.goto(U+'#find'); g.wait_for_timeout(3500); go(g,'home',2500); ok('start on another page, then go home: opening screen works',g.is_visible('#lead h1') and g.evaluate("document.querySelector('#bld').getBoundingClientRect().width>100&&[...document.querySelectorAll('#bld img')].length>15&&[...document.querySelectorAll('#bld img')].every(i=>i.naturalWidth>0)")); c.close(); c,g=ctx()
    print('\n== 9. Every link and every button, page by page')
    seen=0;dead=[]
    for h in ['home','find','space-HS-0142','saved','shortlist','list','about','privacy']:
        g.goto('about:blank'); g.goto(U+'#'+h); g.wait_for_timeout(600)
        hr=g.evaluate("()=>[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')))]")
        for l in hr:
            if l.startswith('#'):
                go(g,l[1:],90); seen+=1
                if 'That page is not here' in g.inner_text('main'): dead.append(l)
        g.goto('about:blank'); g.goto(U+'#'+h); g.wait_for_timeout(500); n=g.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled).length"); before=len(ERR); clicked=0
        for i in range(n):
            g.goto('about:blank'); g.evaluate("0"); g.goto(U+'#'+h); g.wait_for_timeout(160); L=g.evaluate_handle("i=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled)[i]",i).as_element()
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
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); ok('Vora credit',tx(g,'#vora')=='Made by Vora' and g.get_attribute('#vora','href')=='https://vorainternational.com',tx(g,'#vora')); ok('links to Halisi Rent',g.locator('a[href^="https://halisi-rent"]').count()>=1); c.close()
    print('\n== 10. Phone, keyboard, slow phones, less motion')
    for w in (320,390,768,1280,1920):
        c,g=ctx(w,800); g.goto(U); g.wait_for_timeout(500); bad=[]
        for h in ['home','find','space-HS-0142','shortlist','list','about','privacy']:
            go(g,h,130); o=g.evaluate("document.documentElement.scrollWidth-innerWidth"); o>0 and bad.append((h,o))
        [(P_(g,t),(lambda o:o>0 and bad.append((P_.__name__+' '+t,o)))(g.evaluate("document.documentElement.scrollWidth-innerWidth"))) for P_,hs in ((own,('today','spaces','viewings','papers','numbers')),(adm,('now','checks','viewings','papers','numbers')),(crew,('today','checks','viewings','visit-HS-0159'))) for t in hs]; ok(f'{w}px wide: nothing runs off the screen',not bad,bad or '7 pages and 14 portal screens'); c.close()
    c,g=ctx(390,844,has_touch=True,is_mobile=True); g.goto(U); g.wait_for_timeout(600); g.tap('#menuB'); g.wait_for_timeout(700); ok('phone menu opens',g.locator('#menu.open').count()==1); g.keyboard.press('Escape'); ok('Escape closes it',g.locator('#menu.open').count()==0); g.tap('#menuB'); g.wait_for_timeout(700); g.tap('#menu nav a >> nth=0'); g.wait_for_timeout(400); ok('phone menu goes to spaces',tx(g,'#cnt')=='6 spaces'); g.tap('#more'); ok('phone filters open',g.is_visible('#f-area')); c.close()
    c,g=ctx(); g.goto(U); g.wait_for_timeout(500); g.keyboard.press('Tab'); f=g.evaluate("document.activeElement.textContent"); g.keyboard.press('Enter'); g.wait_for_timeout(300); ok('keyboard: first Tab is a skip link that works',tx(g,'#cnt')=='6 spaces',f); c.close()
    c,g=ctx(reduced_motion='reduce'); g.goto(U); g.wait_for_timeout(500); ok('less motion: full page, no scroll trap',g.evaluate("document.querySelector('#open').offsetHeight<innerHeight*1.2") and g.is_visible('#lead h1')); c.close()
    c,g=ctx(); g.add_init_script("const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}"); g.goto(U); g.wait_for_timeout(600); ok('phone that cannot draw 3D: building and search are there',g.is_visible('#bld') and g.is_visible('#seek')); q=g.evaluate("[document.querySelectorAll('canvas').length,performance.getEntriesByType('resource').filter(r=>/three|gate|block|yard/.test(r.name)).length]"); ok('no 3D left on the site',q==[0,0],q); c.close()
    c,g=ctx(); g.add_init_script("const o=window.requestAnimationFrame;window.requestAnimationFrame=f=>o(t=>{const e=performance.now()+130;while(performance.now()<e);f(t)})"); g.goto(U); g.wait_for_timeout(1500); g.evaluate("scrollTo(0,innerHeight*1.2)"); g.wait_for_timeout(5000); x=g.evaluate("(()=>{const r=document.querySelector('#ph1').getBoundingClientRect();return Math.abs(r.top+r.height/2-innerHeight/2)})()"); ok('very slow phone (7 frames a second): the opening still finishes',x<4,f'{x:.1f} px from its place'); c.close()
    print('\n== 11. Bad network, then none'); c,g=ctx(390,844); cd=c.new_cdp_session(g); cd.send('Network.enable'); cd.send('Network.emulateNetworkConditions',{'offline':False,'latency':400,'downloadThroughput':50000,'uploadThroughput':20000}); t=time.time(); g.goto(U,wait_until='commit'); g.wait_for_selector('#lead h1'); g.wait_for_selector('#bar a',state='attached'); ok('slow 3G (400 kbit/s): text and menu ready',time.time()-t<15,f'{time.time()-t:.1f} s'); seek(g,'office'); ok('slow 3G: search works before photos arrive',tx(g,'#cnt')=='2 spaces',f'{time.time()-t:.1f} s'); c.close()
    c,g=ctx(390,844); g.goto(U); g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(2500); c.set_offline(True); g.reload(); g.wait_for_timeout(1500); ok('no internet, reload: site opens',g.is_visible('#lead h1')); go(g,'find'); ok('no internet: spaces and photos show',tx(g,'#cnt')=='6 spaces' and g.evaluate("[...document.querySelectorAll('#res img')].slice(0,1).every(i=>i.naturalWidth>0)")); go(g,'list')
    for k,v in {'l-size':'900','l-rent':'90000','l-name':'Offline Owner','l-ph':'0712345678'}.items(): g.fill('#'+k,v)
    g.click('#ls .btn'); g.wait_for_timeout(300); ok('no internet: owner can still list, saved on the phone','HS-0167' in tx(g,'#view')); c.close()
    b.close()
E1=[e for e in ERR if 'ERR_INTERNET' not in e and 'favicon' not in e]
print('\n== Browser errors during the whole run:',len(E1)); [print('  ',e[:200]) for e in dict.fromkeys(E1)]
print(f'\nRESULT  {sum(R)} passed, {len(R)-sum(R)} failed, of {len(R)}')
sys.exit(0 if all(R) and not E1 else 1)
