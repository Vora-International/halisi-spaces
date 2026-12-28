import json,math,sys,os,numpy as np
MH='/tmp/bl/mh/makehuman/makehuman/data/'
def load():
    V=[];F=[];g=None;G=[]
    for l in open(MH+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v':V.append([float(x) for x in p[1:4]])
        elif p[0]=='g':g=p[1]
        elif p[0]=='f':F.append([int(x.split('/')[0])-1 for x in p[1:]]);G.append(g)
    return np.array(V),F,G
V0,FA,GR=load();SK=json.load(open(MH+'rigs/default.mhskel'));WT=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
def target(V,name,k=1.):
    for l in open(MH+'targets/'+name+'.target'):
        if l.strip() and l[0]!='#': p=l.split();V[int(p[0])]+=k*np.array([float(x) for x in p[1:4]])
def body(sex,build=None):
    V=V0.copy();target(V,f'macrodetails/african-{sex}-young');target(V,f'macrodetails/universal-{sex}-young-averagemuscle-averageweight')
    if build: target(V,f'macrodetails/universal-{sex}-young-averagemuscle-{build[0]}',build[1]);target(V,f'macrodetails/universal-{sex}-young-averagemuscle-averageweight',-build[1])
    return V/10
SEG={}
def seg(b):
    s='L' if b.endswith('.L') else 'R';n=b.split('.')[0]
    for k,v in(('upperleg','Thigh'),('lowerleg','Shin'),('foot','Foot'),('toe','Toe'),('upperarm','Arm'),('lowerarm','Fore'),('wrist','Hand'),('finger','Hand'),('metacarpal','Hand')):
        if n.startswith(k): return s+v
    if n.startswith('clavicle') or n.startswith('shoulder'): return s+'Clav'
    if n in('root','spine05','pelvis','special03') or n.startswith('pelvis') or n.startswith('special'): return 'Hips' if n not in('special01','special04','special05','special06') else 'Head'
    if n in('spine04',): return 'Low'
    if n in('spine03','spine02','spine01') or n.startswith('breast'): return 'Chest'
    if n.startswith('neck'): return 'Neck'
    return 'Head'
SEGS=['Hips','Low','Chest','Neck','Head']+[s+k for s in 'LR' for k in('Thigh','Shin','Foot','Toe','Clav','Arm','Fore','Hand')]
WM=np.zeros((len(V0),len(SEGS)))
for b,l in WT.items():
    j=SEGS.index(seg(b))
    for i,w in l: WM[i,j]+=w
WM/=np.maximum(WM.sum(1,keepdims=True),1e-9)
def joint(V,b,end='head'):
    return V[SK['joints'][SK['bones'][b][end]]].mean(0)
PAR={'Low':'Hips','Chest':'Low','Neck':'Chest','Head':'Neck'}
START={'Hips':'root','Low':'spine04','Chest':'spine03','Neck':'neck01','Head':'head'}
for s in 'LR':
    PAR.update({s+'Thigh':'Hips',s+'Shin':s+'Thigh',s+'Foot':s+'Shin',s+'Toe':s+'Foot',s+'Clav':'Chest',s+'Arm':s+'Clav',s+'Fore':s+'Arm',s+'Hand':s+'Fore'})
    START.update({s+'Thigh':f'upperleg01.{s}',s+'Shin':f'lowerleg01.{s}',s+'Foot':f'foot.{s}',s+'Toe':f'toe2-1.{s}',s+'Clav':f'clavicle.{s}',s+'Arm':f'upperarm01.{s}',s+'Fore':f'lowerarm01.{s}',s+'Hand':f'wrist.{s}'})
NEXT={'Hips':'Low','Low':'Chest','Chest':'Neck','Neck':'Head'}
for s in 'LR': NEXT.update({s+'Thigh':s+'Shin',s+'Shin':s+'Foot',s+'Foot':s+'Toe',s+'Clav':s+'Arm',s+'Arm':s+'Fore',s+'Fore':s+'Hand'})
CMU={'Hips':('Hips','LowerBack'),'Low':('LowerBack','Spine'),'Chest':('Spine1','Neck'),'Neck':('Neck1','Head'),'Head':('Head',None)}
for s,n in(('L','Left'),('R','Right')): CMU.update({s+'Thigh':(n+'UpLeg',n+'Leg'),s+'Shin':(n+'Leg',n+'Foot'),s+'Foot':(n+'Foot',n+'ToeBase'),s+'Toe':(n+'ToeBase',None),s+'Clav':(n+'Shoulder',n+'Arm'),s+'Arm':(n+'Arm',n+'ForeArm'),s+'Fore':(n+'ForeArm',n+'Hand'),s+'Hand':(n+'Hand',None)})
def bvh(f):
    J=[];st=[];mot=None
    for l in open(f):
        p=l.split()
        if not p: continue
        if p[0] in('ROOT','JOINT'):J.append(dict(n=p[1],par=st[-1] if st else None,end=False));st.append(len(J)-1)
        elif p[0]=='End':J.append(dict(n='end',par=st[-1],end=True));st.append(len(J)-1)
        elif p[0]=='}':st.pop()
        elif p[0]=='OFFSET':J[st[-1]]['o']=np.array([float(x) for x in p[1:]])
        elif p[0]=='CHANNELS':J[st[-1]]['c']=p[2:]
        elif p[0]=='Frame':mot=[]
        elif mot is not None:mot.append([float(x) for x in p])
    return J,np.array(mot)
def rot(ax,d):
    a=math.radians(d);c,s=math.cos(a),math.sin(a);return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def pose(J,m):
    i=0;R={};P={}
    for k,j in enumerate(J):
        if j['end']: P[k]=P[j['par']]+R[j['par']]@j['o'];continue
        r=np.eye(3);t=j['o'].copy()
        for c in j['c']:
            v=m[i];i+=1
            if c[1:]=='position':t['XYZ'.index(c[0])]=v
            else:r=r@rot(c[0],v)
        if j['par'] is None:R[k]=r;P[k]=t
        else:R[k]=R[j['par']]@r;P[k]=P[j['par']]+R[j['par']]@t
    N={j['n']:k for k,j in enumerate(J) if not j['end']};return N,R,P
def mini(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c+1e-9)
def walk(f,V,n=20,arms=1.):
    J,M=bvh(f);off={j['n']:j['o'] for j in J if not j['end']};fr=[pose(J,m) for m in M[1:]]
    # one full stride: left heel furthest ahead of the right, twice
    N=fr[0][0];hip=np.array([p[2][N['Hips']] for p in fr]);fd=hip[-30]-hip[30];fd[1]=0;fd/=np.linalg.norm(fd)
    g=np.array([(p[2][N['LeftFoot']]-p[2][N['RightFoot']])@fd for p in fr]);g=np.convolve(g,np.ones(5)/5,'same');pk=[i for i in range(6,len(g)-6) if g[i]==g[i-6:i+7].max() and g[i]>.6*g.max()];a,b=pk[0],pk[1]
    th=math.atan2(fd[0],fd[2]);RY=rot('Y',-math.degrees(th));rest={s:joint(V,START[s]) for s in SEGS};A={}
    for s in SEGS:
        c0,c1=CMU[s]
        if c1 and s in NEXT and s not in('Hips','Low','Chest','Neck','LFoot','RFoot'): A[s]=mini(rest[NEXT[s]]-rest[s],off[c1])
        else:A[s]=np.eye(3)
    out=[];leg=np.linalg.norm(rest['LShin']-rest['LThigh'])+np.linalg.norm(rest['LFoot']-rest['LShin']);cl=np.linalg.norm(off['LeftFoot'])+np.linalg.norm(off['LeftLeg'])
    def solve(p):
        N,R,P=p;Q={s:RY@R[N[CMU[s][0]]]@A[s] for s in SEGS}
        for h,sg in(('L',1),('R',-1)):
            # arms hang beside the body: they swing forward and back, never across the stomach
            for a,b,lo in((h+'Arm',h+'Fore',.20),(h+'Fore',h+'Hand',.03)):
                d=Q[a]@(rest[b]-rest[a]);d/=np.linalg.norm(d);e=d.copy();e[0]=sg*max(sg*d[0],lo) if sg*d[0]<lo else sg*min(sg*d[0],lo+.06)
                if a.endswith('Fore'): e[2]=min(e[2],.38)
                r=mini(d,e);Q[a]=r@Q[a]
                if a.endswith('Fore'):Q[h+'Hand']=r@Q[h+'Hand']
        X={'Hips':np.zeros(3)}
        for s in SEGS[1:]:X[s]=X[PAR[s]]+Q[PAR[s]]@(rest[s]-rest[PAR[s]])
        v=np.zeros_like(V)
        for k,s in enumerate(SEGS):
            w=WM[:,k:k+1];v+=w*((V-rest[s])@Q[s].T+X[s])
        return v
    for i in range(n):
        t=a+(b-a)*i/n;i0=int(t);v=solve(fr[i0]);
        # join the last frames softly to the first, so the walk loops without a jump
        k=max(0,(i-(n-4))/4)
        if k>0: v=v*(1-k)+solve(fr[max(0,a-(b-i0))])*k
        v[:,1]-=v[:13380,1].min();out.append(v)
    speed=np.linalg.norm((hip[b]-hip[a])[[0,2]])*leg/cl/((b-a)/120)
    return out,(b-a)/120,speed
if __name__=='__main__':
    V=body('male');print('height',V[:13380,1].max()-V[:13380,1].min())
    for f in('07_01','08_01','12_01','16_15','35_01','39_01'):
        try:o,T,s=walk(f'/tmp/bl/mc/{f}.bvh',V,4);print(f,'stride',round(T,2),'s speed',round(s,2),'m/s')
        except Exception as e:print(f,e)
