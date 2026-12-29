"""Tries to break into the database, the way a stranger with our public key would. Uses the local database.
POSTGREST=... node tests/local_db.mjs &   python3 tests/rules_test.py"""
import json,os,sys,urllib.request
F=os.environ.get('LOCAL_DB','http://localhost:3099'); R=[]
def ok(n,c,g=''): R.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n+(f'   -> {str(g)[:200]}' if g!='' and not c else ''),flush=True)
def http(m,p,b=None,t=None,raw=None,ct='application/json',**h):
    q=urllib.request.Request(F+p,method=m,data=raw if raw is not None else (json.dumps(b).encode() if b is not None else None),headers={'apikey':'x','Content-Type':ct,**({'Authorization':'Bearer '+t} if t else {}),**h})
    try: r=urllib.request.urlopen(q); s=r.status; d=r.read()
    except urllib.error.HTTPError as e: s=e.code; d=e.read()
    try: return s,json.loads(d) if d else None
    except Exception: return s,d
do=lambda q: http('POST','/test/do',raw=q.encode()); sel=lambda q: http('POST','/test/sql',raw=q.encode())[1]
login=lambda e,p='right-one': http('POST','/auth/v1/token?grant_type=password',{'email':e,'password':p})[1].get('access_token')
rpc=lambda f,b=None,t=None: http('POST','/rest/v1/rpc/'+f,b or {},t)
http('GET','/test/reset'); boss=login('team@halisi.test'); stranger=login('stranger@halisi.test')
def person(kind,mail,name):
    s,tok=rpc('invite',{'kind':kind,'email':mail,'name':name},boss); assert s==200,(s,tok); http('POST','/functions/v1/join',{'token':tok,'password':'a long password'}); return login(mail,'a long password'),tok
a,ta=person('owner','a@o.test','Owner A'); b,_=person('owner','b@o.test','Owner B'); team,_=person('team','t@h.test','Team T'); team2,_=person('team','u@h.test','Team U')
ok('an invited owner can sign in',a); ok('and is an owner',rpc('whoami',{},a)[1]['role']=='owner'); ok('a link works once',http('POST','/functions/v1/join',{'token':ta,'password':'another password'})[0]==410)
oid={x['email']:x['id'] for x in sel('select id,email from public.owners')}
D="current_date"
do(f"""insert into public.spaces (type,area,size,rent,docs_on,search_on,visit_on,photos,status) values ('Office','Alpha',1000,100000,{D},{D},{D},'{{x.webp}}','live'),('Shop','Beta',500,50000,{D},{D},{D},'{{y.webp}}','live'),('Godown','Gamma',5000,200000,null,null,null,'{{}}','draft');
update public.space_work set owner_id='{oid['a@o.test']}' where space_id in ('HS-0201','HS-0203'); update public.space_work set owner_id='{oid['b@o.test']}', say='private note' where space_id='HS-0202';
insert into public.space_private (space_id,owner_name,owner_phone,note) values ('HS-0201','Owner A','0711000111','gate 4411'),('HS-0202','B','0722','x');
insert into public.papers (id,space_id,name,body) values ('pa1','HS-0201','Listing agreement','{{"agreed":[["Rent asked","KSh 100,000 a month"]],"space":[],"terms":[]}}'),('pb1','HS-0202','Listing agreement','{{"agreed":[]}}');
insert into public.offers (id,space_id,rent,years) values ('oa1','HS-0201',90000,3),('ob1','HS-0202',40000,2);""")
# visitors
ask=lambda **k: rpc('ask',{'kind':'visit','space':'HS-0201','name':'Vee','company':'Co','phone':'0712345678','day':'Thu, 31 Dec, morning','more':{},**k})
ok('a visitor can ask to visit',ask()==(200,True),ask()); ok('a wrong phone is refused',ask(phone='123')[0]==400); ok('an unknown kind is refused',ask(kind='admin')[0]==400); ok('a huge note is refused',ask(more={'need':'x'*9000})[0]==400)
for i in range(6): last=ask()
ok('the same phone cannot flood us',last[0]!=200,last); r1=sel("select id,space_id,phone from public.requests order by created_at limit 1")[0]; ok('the phone is kept in one form',r1['phone']=='+254712345678',r1)
ok('a space that is not live is not named',(ask(space='HS-0203',phone='0711111111'),sel("select space_id from public.requests where phone='+254711111111'"))[1][0]['space_id'] is None)
rpc('seen',{'space':'HS-0201'}); rpc('seen',{'space':'HS-0201'}); rpc('seen',{'space':'HS-0203'}); ok('opening a live space is counted, a hidden one is not',sel('select space_id,n from public.opens')==[{'space_id':'HS-0201','n':2}])
T=('owners','space_work','requests','papers','offers','files','feed','opens','searches','space_private')
for who,t in (('visitor',None),('signed-in stranger',stranger),('owner',a),('team',team)):
    bad=[]
    for x in T:
        s,d=http('GET',f'/rest/v1/{x}?select=*',t=t)
        if s==200 and d: bad.append(x)
        for m,body in (('POST',{'id':'zz'}),('PATCH',{'at':'2020-01-01'}),('DELETE',None)):
            s,d=http(m,f'/rest/v1/{x}'+('' if m=='POST' else '?'+('space_id=eq.HS-0201' if x!='owners' else 'name=neq.zzz')),body,t,Prefer='return=representation')
            if s<300 and d: bad.append((x,m,d))
    ok(f'{who}: reads and changes nothing in {len(T)} tables',not bad,bad)
    s,d=http('PATCH','/rest/v1/spaces?id=eq.HS-0201',{'rent':1000},t,Prefer='return=representation'); ok(f'{who}: cannot change a space directly',s>=400 or not d,(s,d))
    s,d=http('GET','/rest/v1/spaces?select=id',t=t); ok(f'{who}: sees only live spaces',{x['id'] for x in d}=={'HS-0201','HS-0202'},d)
    for f in ('admin_home','claim_invite','finish_invite','uid_of','remove_staff','take_listing','invite'):
        s,d=rpc(f,{'invite':{'kind':'admin','email':'evil@x.test','name':'E'},'remove_staff':{'email':'team@halisi.test'},'take_listing':{'req':'x'},'claim_invite':{'token':'x'},'finish_invite':{'token':'x','uid':None},'uid_of':{'mail':'team@halisi.test'}}.get(f,{}),t)
        if s<300: ok(f'{who}: may not call {f}',False,d)
    ok(f'{who}: none of the admin orders work',True)
for who,t,f in (('visitor',None,'owner_home'),('stranger',stranger,'owner_home'),('team',team,'owner_home'),('stranger',stranger,'team_home'),('owner',a,'team_home')): ok(f'{who} cannot open {f}',rpc(f,{},t)[0]>=400)
# owner
h=rpc('owner_home',{},a)[1]; ok('owner A sees their two spaces',{x['id'] for x in h['spaces']}=={'HS-0201','HS-0203'}); w=json.dumps(h); ok('and nothing of owner B','HS-0202' not in w and 'pb1' not in w and 'ob1' not in w); ok('no visitor phone, no team note reaches an owner','254712345678' not in w and 'gate 4411' not in w and 'phone' not in json.dumps(h['requests']),w[:300])
od=lambda what,id,d,t=a: rpc('owner_do',{'what':what,'id':id,'d':d},t)
for what,i,d in (('edit','HS-0202',{'rent':1000}),('land','HS-0202',{}),('offer','ob1',{'status':'accepted'}),('sign','pb1',{'name':'Evil','img':'data:image/png;base64,xx','role':'Owner'}),('amend','HS-0202',{'id':'z1','set':{},'body':{}}),('drop','pb1',{})): ok(f"owner A cannot {what} what belongs to B",od(what,i,d)[0]>=400)
ok('edit before signing works',od('edit','HS-0201',{'rent':95000,'say':'x'})[0] in (200,204)); s=sel("select rent,was from public.spaces where id='HS-0201'")[0]; ok('and marks the cut',s=={'rent':95000,'was':100000},s); ok('the waiting agreement follows','95,000' in json.dumps(sel("select body from public.papers where id='pa1'")))
od('edit','HS-0201',{'status':'live','docs_on':'2020-01-01','size':9}); ok('size and checks cannot be slipped in',sel("select size,docs_on=current_date d from public.spaces where id='HS-0201'")==[{'size':1000,'d':True}])
ok('an empty signature is refused',od('sign','pa1',{'name':'Owner A','img':'','role':'Owner'})[0]>=400); ok('signing works',od('sign','pa1',{'name':'Owner A','img':'data:image/png;base64,AAAA','role':'Owner','code':'AB'})[0] in (200,204))
ok('it cannot be signed twice',od('sign','pa1',{'name':'Other','img':'data:image/png;base64,BBBB','role':'Owner'})[0]>=400); ok('after signing, a direct edit is refused',od('edit','HS-0201',{'rent':10000})[0]>=400); ok('but letting it is allowed',od('edit','HS-0201',{'off':True})[0] in (200,204) and sel("select status from public.spaces where id='HS-0201'")[0]['status']=='let'); od('edit','HS-0201',{'off':False})
s,d=http('PATCH','/rest/v1/papers?id=eq.pa1',{'body':{'x':1}},boss,Prefer='return=representation'); ok('not even the admin can change a signed paper',s>=400,(s,d)); s,d=http('DELETE','/rest/v1/papers?id=eq.pa1',None,boss,Prefer='return=representation'); ok('or delete it',s>=400,(s,d)); s,d=http('PATCH','/rest/v1/papers?id=eq.pb1',{'sign':{'name':'forged'}},boss,Prefer='return=representation'); ok('or sign for an owner',s>=400,(s,d))
od('amend','HS-0201',{'id':'am1','set':{'rent':80000,'status':'draft'},'body':{'changes':[['Rent asked','95','80']]}}); ok('an amendment waits for us',sel("select wait from public.papers where id='am1'")==[{'wait':True}]); ok('the owner cannot sign it yet',od('sign','am1',{'name':'Owner A','img':'data:image/png;base64,AAAA','role':'Owner'})[0]>=400)
http('PATCH','/rest/v1/papers?id=eq.am1',{'wait':False},boss); od('sign','am1',{'name':'Owner A','img':'data:image/png;base64,AAAA','role':'Owner'}); s=sel("select rent,status from public.spaces where id='HS-0201'")[0]; ok('signed: the rent changes, nothing else',s=={'rent':80000,'status':'live'},s)
ok('answer a visit',od('answer',r1['id'],{'status':'yes'})[0] in (200,204)); ok('an owner cannot say they came',od('answer',r1['id'],{'status':'done'})[0]>=400); ok('B cannot answer for A',od('answer',r1['id'],{'status':'no'},b)[0]>=400)
od('shut',None,{'shut':['2026-12-31','2027-01-02']}); ok('closed days reach the site',len(http('GET','/rest/v1/spaces?id=eq.HS-0201&select=closed')[1][0]['closed'])>=1)
# files
f='11111111-1111-4111-8111-111111111111'; A,B=oid['a@o.test'],oid['b@o.test']; up=lambda p,t,ct='application/pdf',n=b'%PDF secret': http('POST','/storage/v1/object/papers/'+p,raw=n,ct=ct,t=t)[0]; dn=lambda p,t: http('GET','/storage/v1/object/authenticated/papers/'+p,t=t)
ok('an owner stores a paper',up(f'{A}/{f}',a)==200); ok('not in somebody else\'s folder',up(f'{B}/{f}',a)>=400); ok('a program is refused',up(f'{A}/{f[:-1]}2',a,'application/x-msdownload')>=400); ok('they open it again',dn(f'{A}/{f}',a)[0]==200); ok('the admin opens it',dn(f'{A}/{f}',boss)[0]==200)
for who,t in (('another owner',b),('the team',team),('a stranger',stranger),('a visitor',None)): ok(f'{who} cannot open it',dn(f'{A}/{f}',t)[0]>=400)
http('DELETE','/storage/v1/object/papers',{'prefixes':[f'{A}/{f}']},b); ok('or delete it',dn(f'{A}/{f}',a)[0]==200)
# team
ok('the team starts with nothing',rpc('team_home',{},team)[1]['spaces']==[]); do("update public.spaces set docs_on=current_date, search_on=current_date where id='HS-0203'; update public.space_work set staff='t@h.test' where space_id='HS-0203'"); h=rpc('team_home',{},team)[1]; ok('then sees only what they were given',[x['id'] for x in h['spaces']]==['HS-0203'] and h['spaces'][0]['step']=='visit')
st={'size':5100,'ceiling':6,'bays':2,'parking':3,'about':'ok','photos':['n.webp']}; td=lambda i,d,t,w='stamp': rpc('team_do',{'what':w,'id':i,'d':d},t)[0]; ok('someone else cannot stamp it',td('HS-0203',st,team2)>=400); ok('no photo, no stamp',td('HS-0203',{**st,'photos':[]},team)>=400); ok('they stamp it and it is live',td('HS-0203',st,team) in (200,204) and sel("select status,step from public.spaces where id='HS-0203'")==[{'status':'live','step':'done'}])
do("update public.spaces set docs_on=null, status='draft', step='docs' where id='HS-0203'"); ok('no stamp before the papers are checked',td('HS-0203',st,team)>=400)
do(f"update public.requests set staff='t@h.test' where id='{r1['id']}'"); ok('a host notes that they came',td(r1['id'],{'status':'done','said':'Liked it'},team,'host') in (200,204)); ok('only the host may',td(r1['id'],{'status':'missed'},team2,'host')>=400)
# people
rpc('remove_staff',{'email':'t@h.test'},boss); ok('someone taken off is locked out at once',rpc('team_home',{},team)[0]>=400); ok('an admin cannot remove themselves',rpc('remove_staff',{'email':'team@halisi.test'},boss)[0]>=400); ok('an owner cannot be made staff by mistake',rpc('invite',{'kind':'team','email':'a@o.test','name':'x'},boss)[0]>=400)
s,tok=rpc('invite',{'kind':'owner','email':'new@a.test','name':'Owner A','owner':A},boss); ok('a new email stops the old sign-in',rpc('owner_home',{},a)[0]>=400)
do("update private.invites set expires_at = now() - interval '1 minute'"); ok('an old link stops working',http('POST','/functions/v1/join',{'token':tok,'password':'a long password'})[0]==410)
rpc('ask',{'kind':'list','space':None,'name':'Lister','company':'','phone':'0733000111','day':'','more':{'type':'Shop','area':'Kisumu','size':700,'rent':60000,'service':5000,'power':'3-phase'}}); q=sel("select id from public.requests where kind='list'")[0]['id']; s,sid=rpc('take_listing',{'req':q},boss); ok('a listing request becomes a space with its owner',s==200 and sel(f"select o.name from public.space_work w join public.owners o on o.id=w.owner_id where space_id='{sid}'")==[{'name':'Lister'}],(s,sid)); ok('only once',rpc('take_listing',{'req':q},boss)[0]>=400)
print(f'RESULT  {sum(R)} passed, {len(R)-sum(R)} failed, of {len(R)}')
