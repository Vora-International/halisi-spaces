# real walking people: free (CC0) body shapes, moved by recorded human walks, dressed and lit like the street
import sys,os,math
sys.argv=[sys.argv[0]]+sys.argv[1:]
src=open('/tmp/bl/scene.py').read()
A,rest=src.split("L,WD,FL=17,13,3.7",1)
exec(A)
from people import *
who=sys.argv[-1].split(':')[0];only=[int(x) for x in sys.argv[-1].split(':')[1].split(',')] if ':' in sys.argv[-1] else None
P=dict(
 a=dict(sex='male',f='35_01',way=1,skin=(.075,.036,.020),top=(.028,.055,.13),leg=(.10,.075,.045),shoe=(.03,.02,.015),hair='short',style='shirt',at=9),
 b=dict(sex='female',f='16_15',way=-1,skin=(.11,.052,.028),top=(.42,.36,.27),leg=(.045,.010,.022),shoe=(.02,.02,.02),hair='bun',style='skirt',at=9),
 c=dict(sex='male',f='07_01',way=-1,skin=(.055,.027,.016),top=(.62,.17,.008),leg=(.014,.020,.045),shoe=(.05,.035,.02),hair='helmet',style='vest',at=26),
 d=dict(sex='female',f='39_01',way=1,skin=(.085,.040,.022),top=(.010,.011,.018),leg=(.15,.12,.085),shoe=(.03,.03,.03),hair='puff',style='blazer',at=9),
)[who]
sk=mat('skin',P['skin'],.48);tp=mat('top',P['top'],.85,0,.12,30,.5);lg=mat('leg',P['leg'],.85,0,.12,30,.5);sh=mat('shoe',P['shoe'],.4);hr=mat('hairm',(.012,.010,.010),.9,0,.3,90,1);tape=mat('tape',(.75,.76,.74),.3);hat=mat('hat',(.86,.84,.80),.3);bag=mat('bag',(.12,.055,.025),.45);inner=mat('inner',(.80,.79,.77),.8)
V=body(P['sex']);gi={}
for i,g in enumerate(GR): gi.setdefault(g,[]).append(i)
seg_=WM.argmax(1);feet=V[:13380,1].min();N_,T_,_spd=None,None,None
# ankles hidden bones: cloth is the body's own surface pushed out and smoothed
def normals(V,faces):
    n=np.zeros_like(V)
    for f in faces:
        a,b,c=V[f[0]],V[f[1]],V[f[2]];k=np.cross(b-a,c-a)
        for i in f:n[i]+=k
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def smooth(V,faces,ids,k):
    nb={}
    for f in faces:
        for a,b in zip(f,f[1:]+f[:1]):nb.setdefault(a,set()).add(b);nb.setdefault(b,set()).add(a)
    ids=[i for i in ids if i in nb]
    for _ in range(k):
        W_=V.copy()
        for i in ids:W_[i]=V[list(nb[i])].mean(0)*.6+V[i]*.4
        V=W_
    return V
bf=[FA[i] for i in gi['body']];tf=[FA[i] for i in gi['helper-tights']];sf=[FA[i] for i in gi['helper-skirt']]
nm=normals(V,bf);nt_=normals(V,tf);ns=normals(V,sf)
J=lambda s:joint(V,START[s])
waist=J('Low')[1]-.02;neck=J('Neck')[1];hip=J('LThigh')[1];knee=J('LShin')[1];ank=J('LFoot')[1];wrist=np.linalg.norm(J('LHand')-J('LArm'))
B0=V.copy()
def arm(i):  # 0 at the shoulder, 1 at the wrist
    s='L' if V[i][0]>0 else 'R';a,b=J(s+'Arm'),J(s+'Hand');return (V[i]-a)@(b-a)/((b-a)@(b-a))
isarm=np.array([SEGS[k][1:] in('Arm','Fore','Hand') for k in seg_])
cen=lambda f:B0[f].mean(0)
sleeve={'shirt':.52,'skirt':.35,'vest':1.02,'blazer':1.0}[P['style']]
top=[];legs=[];feetf=[];skin=[];hairf=[]
for f in tf:
    c=cen(f);k=SEGS[np.bincount(seg_[f]).argmax()];ar=k[1:] in('Arm','Fore','Hand')
    if ar:
        if arm(f[0])<sleeve: top.append(f)
    elif c[1]>waist-(.10 if P['style']!='skirt' else -.0) and c[1]<neck+.02: top.append(f)
    if not ar and c[1]<waist+.03 and c[1]>ank-.02 and P['style']!='skirt': legs.append(f)
hd=J('Head');hy=B0[:13380,1].max()
for f in bf:
    c=cen(f);k=SEGS[np.bincount(seg_[f]).argmax()]
    if k[1:] in('Foot','Toe') and c[1]<ank-.005: feetf.append(f)
    elif k in('Head','Neck') or k[1:] in('Fore','Hand') or (P['style']=='skirt' and k[1:]=='Shin') or c[1]>neck-.06 or (k[1:]=='Arm'): skin.append(f)
    if k=='Head':
        up=(c[1]-hd[1])/(hy-hd[1]);fr=c[2]-hd[2]
        if up>.82 or (up>.18 and fr<.02) or (up>.62 and fr<.075 and abs(c[0])>.05): hairf.append(f)
D=V.copy();ti=sorted({i for f in tf for i in f});ed=np.zeros(len(V))
for i in ti:
    y=B0[i][1]
    if isarm[i]: ed[i]=.004+.012*min(1,max(0,arm(i)*1.4))+(.006 if P['style'] in('blazer','vest') else 0)
    elif y>waist-.10: ed[i]=.014+(.010 if P['style'] in('blazer','vest') else 0)+.012*max(0,1-abs(y-waist)/.12)
    else:
        q=(hip-y)/(hip-ank);ed[i]=.010+.022*min(1,max(0,q*1.5)) if P['sex']=='male' else .008+.020*min(1,max(0,q*1.4))
D+=nt_*ed[:,None];D=smooth(D,tf,ti,5);D+=nt_*.006*(ed>0)[:,None]
Lg=D.copy();Lg-=nt_*np.where((B0[:,1]>waist-.12),.012,0)[:,None]
if P['style']=='skirt':
    D+=ns*.012;Sk=D.copy();legs=[f for f in sf if cen(f)[1]>knee-.10]
    Lg=Sk
Sh=V.copy();Sh+=nm*.012;fi=sorted({i for f in feetf for i in f});Sh=smooth(Sh,feetf,fi,14);Sh+=nm*.012
Hr=V.copy();hi=sorted({i for f in hairf for i in f});th={'short':.011,'bun':.016,'puff':.016,'helmet':.008}[P['hair']];Hr+=nm*th
# everything together: one point set, moved by the same bones
sets=[(V,skin,sk),(D,top,tp),(Lg,legs,lg),(Sh,feetf,sh),(Hr,hairf,hr)]
extra=[]
def ball(c,r,s,m,cut=None,n=20):
    vs=[];fs=[]
    for i in range(n+1):
        for j in range(n):
            a=math.pi*i/n;b=2*math.pi*j/n;vs.append([c[0]+r*s[0]*math.sin(a)*math.cos(b),c[1]+r*s[1]*math.cos(a),c[2]+r*s[2]*math.sin(a)*math.sin(b)])
    for i in range(n):
        if cut is not None and i>=n*cut: break
        for j in range(n):fs.append([i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j])
    return np.array(vs),fs,m
hc=B0[[i for f in hairf for i in f]].mean(0);top_y=hy
if P['hair']=='bun': extra.append((*ball((0,top_y-.035,hd[2]-.095),.052,(1,.95,1),hr),'Head'))
if P['hair']=='puff': extra.append((*ball((0,top_y+.015,hd[2]-.045),.088,(1.05,.85,1),hr),'Head'))
if P['hair']=='helmet':
    extra.append((*ball((0,top_y-.075,hd[2]+.015),.128,(.92,.95,1.12),hat,.52),'Head'));extra.append((*ball((0,top_y-.082,hd[2]+.04),.142,(.98,.07,1.18),hat),'Head'))
if 0:
    # a shoulder bag resting on the hip
    c=np.array([-.235 if who=='a' else .225,hip-.02,-.02]);vs=[];w_,h_,d_=.045,.13,.17
    for x in(-w_,w_):
        for y in(-h_,h_):
            for z in(-d_,d_):vs.append(c+[x,y,z])
    extra.append((np.array(vs),[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],bag,'Hips'))
# clothes details painted by place on the body
def tapes(f):
    c=cen(f)
    return P['style']=='vest' and not isarm[f[0]] and (abs(c[1]-(waist+.03))<.022 or abs(c[1]-(waist+.17))<.022 or (abs(abs(c[0])-.095)<.02 and c[1]>waist+.17))
def front(f):
    c=cen(f);return P['style']=='blazer' and c[2]>.05 and not isarm[f[0]] and abs(c[0])<.012+max(0,(c[1]-waist-.04))*.22
FRN=20;w8=WM
mats=[sk,tp,lg,sh,hr,tape,hat,bag,inner];objs=[]
import people
def deform(X,wm):
    # same bones for the body and for each set of clothes
    old=people.WM;people.WM=wm;o=walk(f"/tmp/bl/mc/{P['f']}.bvh",X,FRN);people.WM=old;return o
def frames():
    out=[];off0=None;res=[]
    base=np.concatenate([s[0] for s in sets]+[e[0] for e in extra]);wm=np.concatenate([WM]*len(sets)+[np.eye(len(SEGS))[[SEGS.index(e[3])]*len(e[0])] for e in extra])
    # the skeleton is read from the first body in the list, so its points come first
    return base,wm
base,wm=frames();fr,T,spd=deform(base,wm);print('stride',T,'speed',spd)
F_=[];Mi=[];o=0
for X,fs,m in sets:
    for f in fs:
        F_.append([i+o for i in f]);mm=m
        if m is tp and tapes(f):mm=tape
        if m is tp and front(f):mm=inner
        if m is tp and P['style']=='vest' and isarm[f[0]]:mm=lg
        Mi.append(mats.index(mm))
    o+=len(X)
for vs,fs,m,_ in extra:
    for f in fs:F_.append([i+o for i in f]);Mi.append(mats.index(m))
    o+=len(vs)
used=np.zeros(o,bool)
for f in F_:used[f]=True
mp=np.cumsum(used)-1;F_=[[int(mp[i]) for i in f] for f in F_]
way=P['way'];fw=np.array([-math.cos(TH),math.sin(TH),0])*way;up=np.array([0,0,1.]);lf=np.cross(up,fw);pos=np.array(W(P['at'],-3.,0))
me=bpy.data.meshes.new('p');me.from_pydata(np.zeros((used.sum(),3)).tolist(),[],F_)
for m in mats:me.materials.append(m)
me.polygons.foreach_set('material_index',Mi);me.polygons.foreach_set('use_smooth',[True]*len(F_))
ob=bpy.data.objects.new('p',me);S.collection.objects.link(ob);sb=ob.modifiers.new('s','SUBSURF');sb.render_levels=1;sb.levels=0
cat=bpy.data.meshes.new('cat');cat.from_pydata([W(-30,-13,0),W(90,-13,0),W(90,60,0),W(-30,60,0)],[],[(0,1,2,3)]);cato=bpy.data.objects.new('cat',cat);S.collection.objects.link(cato);cato.is_shadow_catcher=True
def scr(p):
    q=np.array(p);dep=q[1]+D_;return np.array([q[0]*F/dep-X0,-(q[2]-EYE)*F/dep-Y0])
D_=35.
PXS=float(os.environ.get('PX','3'))
allw=[]
for v in fr: allw.append((pos+v[used][:,:1]*lf+v[used][:,1:2]*up+v[used][:,2:3]*fw))
c0=np.array([[scr(p) for p in a[::7]] for a in allw]);lo=c0.min((0,1))-[9,5];hi=c0.max((0,1))+[9,5]
lo[0]-=58;foot=scr(pos);print('BOX',who,*lo.round(2),*(hi-lo).round(2),'foot',*foot.round(2),'speed',round(spd,3),'stride',round(T,3),'way',way,'at',P['at'])
S.render.resolution_x=round(WW*PXS);S.render.resolution_y=round(HH*PXS);S.render.use_border=True;S.render.use_crop_to_border=True
S.render.border_min_x=lo[0]/WW;S.render.border_max_x=hi[0]/WW;S.render.border_min_y=1-hi[1]/HH;S.render.border_max_y=1-lo[1]/HH
for i,a in enumerate(allw):
    if only and i not in only:continue
    me.vertices.foreach_set('co',a.ravel());me.update();S.render.filepath=f'/tmp/bl/out/w_{who}_{i:02d}.png';bpy.ops.render.render(write_still=True)
