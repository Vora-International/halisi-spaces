import bpy,bmesh,math,random,sys,os
from mathutils import Vector
random.seed(4)
TH=math.radians(31);D=35.;EYE=2.4;F=1420.;X0,Y0,WW,HH=[float(v) for v in os.environ['BOX'].split(',')]
SC=float(os.environ.get('SC','.5'));SPP=int(os.environ.get('SPP','32'))
def W(u,v,z=0):return(-(u*math.cos(TH)-v*math.sin(TH)),u*math.sin(TH)+v*math.cos(TH),z)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SPP;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.045;S.cycles.use_denoising=True;S.cycles.max_bounces=7;S.cycles.transparent_max_bounces=24;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False
S.render.film_transparent=True;S.render.resolution_x=round(WW*SC);S.render.resolution_y=round(HH*SC);S.render.image_settings.color_mode='RGBA';S.render.use_persistent_data=True
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=float(os.environ.get('EXPO','0'))
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;co.location=(0,-D,EYE);co.rotation_euler=(math.pi/2,0,0)
cam.sensor_width=36;cam.lens=36*F/WW;cx,cy=-X0,-Y0;cam.shift_x=.5-cx/WW;cam.shift_y=(cy-HH/2)/WW;cam.clip_end=500
# light: Nairobi morning sun from the front right, open sky
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
sky=nt.nodes.new('ShaderNodeTexSky')
for t in('MULTIPLE_SCATTERING','NISHITA','HOSEK_WILKIE'):
    try: sky.sky_type=t;break
    except Exception: pass
try: sky.sun_disc=False;sky.sun_elevation=math.radians(42);sky.sun_rotation=math.radians(150)
except Exception as e: print(e)
nt.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=float(os.environ.get('SKY','.11'))
if not any(n.type=='OUTPUT_WORLD' for n in nt.nodes): nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(bg.outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_WORLD'][0].inputs[0])
sun=bpy.data.lights.new('s','SUN');sun.energy=float(os.environ.get('SUN','3.4'));sun.angle=math.radians(1.2);sun.color=(1,.93,.83);so=bpy.data.objects.new('s',sun);S.collection.objects.link(so)
d=Vector((-.52,.62,-.62));so.rotation_euler=d.to_track_quat('-Z','Y').to_euler()

def mat(name,col,rough=.6,metal=0,noise=0,scale=2.,bump=0,emit=None,streak=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if noise or bump:
        g=t.nodes.new('ShaderNodeNewGeometry');mp=t.nodes.new('ShaderNodeMapping');t.links.new(g.outputs['Position'],mp.inputs[0])
        if streak: mp.inputs['Scale'].default_value=(1,1,.12)
        n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=8;n.inputs['Roughness'].default_value=.62;t.links.new(mp.outputs[0],n.inputs['Vector'])
        r=t.nodes.new('ShaderNodeMix');r.data_type='RGBA';r.inputs[6].default_value=(*[c*(1-noise) for c in col],1);r.inputs[7].default_value=(*[min(1,c*(1+noise*.35)) for c in col],1);cr=t.nodes.new('ShaderNodeMapRange');cr.inputs[1].default_value=.32;cr.inputs[2].default_value=.68;t.links.new(n.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],r.inputs[0]);t.links.new(r.outputs[2],b.inputs['Base Color'])
        if bump:
            n2=t.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=scale*14;n2.inputs['Detail'].default_value=5;t.links.new(g.outputs['Position'],n2.inputs['Vector']);bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.02;t.links.new(n2.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value=(*emit[0],1);b.inputs['Emission Strength'].default_value=emit[1]
    return m
def glass():
    m=bpy.data.materials.new('glass');m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');mx=t.nodes.new('ShaderNodeMixShader');tr=t.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.72,.78,.82,1);gl=t.nodes.new('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.015;gl.inputs[0].default_value=(.93,.96,1,1);fr=t.nodes.new('ShaderNodeFresnel');fr.inputs[0].default_value=1.9
    g=t.nodes.new('ShaderNodeNewGeometry');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.5;t.links.new(g.outputs['Position'],n.inputs['Vector']);bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.05;bp.inputs['Distance'].default_value=.2;t.links.new(n.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],gl.inputs['Normal'])
    ad=t.nodes.new('ShaderNodeMath');ad.operation='ADD';ad.inputs[1].default_value=.07;t.links.new(fr.outputs[0],ad.inputs[0]);t.links.new(ad.outputs[0],mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(gl.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0]);return m
M=dict(plaster=mat('plaster',(.80,.785,.755),.82,0,.10,.7,.35,streak=True),conc=mat('conc',(.40,.395,.385),.75,0,.28,1.1,.6,streak=True),dark=mat('dark',(.035,.037,.045),.38,.6),frame=mat('frame',(.05,.052,.06),.35,.7),sheet=mat('sheet',(.60,.615,.64),.42,.55,.12,.8,streak=True),shutter=mat('shutter',(.42,.44,.48),.45,.5,.14,1.2,streak=True),roof=mat('roof',(.24,.25,.28),.4,.6,.2,1),
 slab=mat('slab',(.55,.55,.54),.8),inwall=mat('inwall',(.72,.66,.58),.8),wood=mat('wood',(.42,.25,.13),.5,0,.3,3),white=mat('white',(.85,.85,.84),.6),lamp=mat('lamp',(1,1,1),.5,emit=((1,.84,.62),16)),blind=mat('blind',(.78,.77,.74),.7),desk=mat('desk',(.62,.47,.32),.5),chair=mat('chair',(.06,.06,.08),.6),yellow=mat('yellow',(.72,.47,.03),.5),violet=mat('violet',(.10,.045,.42),.45),pave=mat('pave',(.50,.485,.46),.85,0,.18,1.6,.5),road=mat('road',(.085,.085,.09),.8,0,.25,3,.9),line=mat('line',(.8,.8,.78),.7),kerb=mat('kerb',(.6,.59,.57),.8,0,.15,2,.4),bark=mat('bark',(.16,.115,.085),.9,0,.4,6,.9),green=mat('green',(.07,.16,.03),.6),glass=glass())
pieces={}
class Piece:
    def __init__(s,name):s.name=name;s.g={};pieces[name]=s
    def poly(s,pts,m):
        v,f=s.g.setdefault(m,([],[]));i=len(v);v+= [W(*p) for p in pts];f.append(tuple(range(i,i+len(pts))))
    def box(s,u0,u1,v0,v1,z0,z1,m):
        v,f=s.g.setdefault(m,([],[]));i=len(v)
        v+=[W(u0,v0,z0),W(u1,v0,z0),W(u1,v1,z0),W(u0,v1,z0),W(u0,v0,z1),W(u1,v0,z1),W(u1,v1,z1),W(u0,v1,z1)]
        f+=[tuple(i+k for k in q) for q in((0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0))]
    def raw(s,vs,fs,m):
        v,f=s.g.setdefault(m,([],[]));i=len(v);v+=vs;f+=[tuple(i+k for k in q) for q in fs]
    def done(s):
        s.ob=[]
        for m,(v,f) in s.g.items():
            me=bpy.data.meshes.new(s.name+m);me.from_pydata(v,[],f);bm=bmesh.new();bm.from_mesh(me)
            if m not in('leafv','leafg','glass'): bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
            bm.to_mesh(me);bm.free();me.materials.append(M[m]);o=bpy.data.objects.new(s.name+m,me);S.collection.objects.link(o);s.ob.append(o)
L,WD,FL=17,13,3.7;T=FL*5+1.1
def side(p,ax,S_,z0,b0,b1,mull,m='plaster',ends=.9):
    """one outside wall with a long window. ax 0: front (along u), 1: side (along v)"""
    def B(a0,a1,t0,t1,y0,y1,mm):
        p.box(a0,a1,t0,t1,y0,y1,mm) if ax==0 else p.box(t0,t1,a0,a1,y0,y1,mm)
    B(0,S_,0,.34,z0,b0,m);B(0,S_,0,.34,b1,z0+FL,m);B(0,ends,0,.34,b0,b1,m);B(S_-ends,S_,0,.34,b0,b1,m)
    B(ends,S_-ends,.2,.21,b0,b1,'glass');B(ends-.02,S_-ends+.02,-.09,.3,b0-.05,b0,'frame')
    B(ends,S_-ends,.12,.27,b1-.07,b1,'frame');B(ends,S_-ends,.12,.27,b0,b0+.07,'frame')
    k=round((S_-2*ends)/mull)
    for i in range(k+1):
        c=ends+(S_-2*ends)*i/k;B(c-.035,c+.035,.08,.27,b0,b1,'frame')
    if b1-b0<2.5: B(ends,S_-ends,.13,.25,b1-.62,b1-.57,'frame')
    return k
def room(p,z0,lobby=False):
    p.box(.36,L-.36,.36,WD-.36,z0,z0+.16,'wood' if lobby else 'slab');p.box(.36,L-.36,.36,WD-.36,z0+FL-.42,z0+FL-.3,'white')
    p.box(4.6,4.8,5.6,WD-.4,z0,z0+FL-.3,'inwall');p.box(4.6,L-.4,5.6,5.8,z0,z0+FL-.3,'inwall')
    for u in range(1,17,3):
        for v in (1.6,3.8): p.box(u,u+1.7,v,v+.18,z0+FL-.47,z0+FL-.43,'lamp')
    for v in (7,9.6): p.box(1.2,1.4,v,v+1.7,z0+FL-.47,z0+FL-.43,'lamp')
    if not lobby:
        for u in [x*2.3+1.3 for x in range(7)]:
            if random.random()<.8:
                p.box(u,u+1.5,1.1,1.8,z0+.86,z0+.92,'desk');p.box(u+.45,u+1.05,1.3,1.36,z0+1.0,z0+1.42,'chair');p.box(u+.5,u+1,2.1,2.5,z0+.5,z0+1.28,'chair')
    else:
        p.box(6,9,3.4,4.1,z0,z0+1.15,'wood');p.box(1.4,3.2,2,2.8,z0+.2,z0+.62,'violet');p.box(1.4,3.2,2.7,2.95,z0+.2,z0+1.05,'violet')
for n in range(6):
    p=Piece(f'floor{n}');z0=n*FL
    if n==5:
        p.box(0,L,0,.34,z0,T,'plaster');p.box(0,.34,0,WD,z0,T,'plaster');p.box(-.06,L,-.06,.42,T,T+.07,'dark');p.box(-.06,.42,-.06,WD+.06,T,T+.07,'dark');p.box(.3,L,.3,WD,z0,z0+.2,'slab');continue
    if n==0:
        side(p,0,L,0,.15,3.1,2.1,ends=.9);side(p,1,WD,0,.15,3.1,2.1,ends=.9)
        p.box(5.3,8,-.0,.12,.1,2.5,'frame')if 0 else None
    else:
        for ax,s in((0,L),(1,WD)):
            k=side(p,ax,s,z0,z0+.95,z0+3.05,1.25)
            for i in range(k):
                if random.random()<.36:
                    a=.9+(s-1.8)*i/k+.05;b=.9+(s-1.8)*(i+1)/k-.05;h=random.uniform(.45,1.5)
                    for j in range(int(h/.075)):
                        zz=z0+3.0-j*.075;(p.box(a,b,.3,.345,zz-.045,zz-.035,'blind') if ax==0 else p.box(.3,.345,a,b,zz-.045,zz-.035,'blind'))
    room(p,z0,n==0)
    p.box(0,L,-.012,.0,z0+FL-.035,z0+FL,'dark') if n<5 else None;p.box(-.012,0,0,WD,z0+FL-.035,z0+FL,'dark')
# stair tower
p=Piece('tower');a,b=11.6,15.6;v0,v1=-1.1,1;TT=T+2.4
p.box(a,a+.5,v0,v1,0,TT,'conc');p.box(b-.5,b,v0,v1,0,TT,'conc');p.box(a+.5,b-.5,v0,v1,TT-1,TT,'conc');p.box(a+.5,b-.5,v1-.2,v1,0,TT-1,'inwall');p.box(a-.05,b+.05,v0-.05,v1,TT,TT+.07,'dark')
for i in range(1,8): p.box(a-.008,a,v0,v1,i*3-.02,i*3+.02,'dark');p.box(a,a+.5,v0-.008,v0,i*3-.02,i*3+.02,'dark');p.box(b-.5,b,v0-.008,v0,i*3-.02,i*3+.02,'dark')
p.box(a+.5,b-.5,v0+.12,v0+.13,0,TT-1,'glass')
for i in range(12): z=(TT-1)*i/11;p.box(a+.5,b-.5,v0+.02,v0+.18,z-.035,z+.035,'frame')
for s in(.5,1.5,2.5,3.5): p.box(a+s-.035,a+s+.035,v0,v0+.18,0,TT-1,'frame')
for n in range(6):
    z=n*FL;p.box(a+.5,a+1.1,v0+.4,v1-.2,z-.1,z+.06,'white');p.box(b-1.1,b-.5,v0+.4,v1-.2,z+1.75,z+1.91,'white');p.box(a+1.2,b-1.2,v1-.32,v1-.28,z+FL-.5,z+FL-.42,'lamp')
    for j in range(10):
        u=a+1.1+j*.18
        if n<5: p.box(u,u+.2,v0+.45,-.1,z+.1+j*.17,z+.2+j*.17,'white');p.box(b-1.1-j*.18-.2,b-1.1-j*.18,.05,v1-.25,z+1.9+j*.17,z+2.0+j*.17,'white')
# canopy
p=Piece('canopy');p.box(3.2,10.2,-2.6,0,3.45,3.8,'plaster');p.box(3.15,10.25,-2.65,-2.6,3.42,3.84,'dark');p.box(3.15,3.2,-2.6,0,3.42,3.84,'dark');p.box(3.6,9.8,-2.2,-.4,3.43,3.45,'wood')
for u in(3.6,9.7): p.box(u,u+.14,-2.5,-2.36,0,3.45,'dark')
for u in(4.6,6.4,8.2): p.box(u,u+.5,-1.5,-1.3,3.41,3.43,'lamp')
# godown
A_,B_,V0,V1,H,RG=17,51,3,27,8.4,11.6;vm=(V0+V1)/2;DU=[(21,26.4),(30,35.4),(39,44.4)]
def ribs(p,u0,u1,v,z0,z1,m,step=.24,dep=.05):
    n=max(1,int((u1-u0)/step));pts=[]
    for i in range(n):
        x=u0+(u1-u0)*i/n;s=(u1-u0)/n;pts+=[(x,v),(x+s*.3,v),(x+s*.42,v-dep),(x+s*.88,v-dep)]
    pts.append((u1,v));vs=[W(a,b,z) for z in(z0,z1) for a,b in pts];k=len(pts);p.raw(vs,[(i,i+1,k+i+1,k+i) for i in range(k-1)],m)
p=Piece('walls');u=A_
for a,b in DU+[(B_,B_)]: p.box(u,a,V0+.02,V0+.3,0,1.2,'conc');ribs(p,u,a,V0,1.2,5.2,'sheet');u=b
ribs(p,A_,B_,V0,5.2,H-.35,'sheet');p.box(A_-.05,B_+.1,V0-.12,V0+.2,H-.38,H+.05,'dark');p.box(B_-.02,B_,V0,V1,0,H,'sheet')
for a,b in DU:
    p.box(a-.16,a,V0-.08,V0+.3,0,5.36,'dark');p.box(b,b+.16,V0-.08,V0+.3,0,5.36,'dark');p.box(a-.16,b+.16,V0-.08,V0+.3,5.2,5.36,'dark');p.box(a-.7,b+.7,V0-2.2,V0,5.75,5.87,'dark')
    for q in(a-.5,b+.42): p.box(q,q+.08,V0-2.1,V0,5.6,5.75,'dark')
    for q in(a-.75,b+.55): p.box(q,q+.2,V0-1.0,V0-.8,0,1.1,'yellow')
    p.box((a+b)/2-.35,(a+b)/2+.35,V0-.25,V0-.02,6.5,6.62,'lamp')
p.box(46.8,48,V0-.05,V0+.05,0,2.3,'dark');p.box(A_,B_,V0+.35,V0+.4,1.2,H-.3,'dark')
p.box(A_+.2,A_+.33,V0-.2,V0-.07,0,H,'dark')
for i,(a,b) in enumerate(DU):
    p=Piece(f'door{i}');n=26
    for j in range(n): z=j*5.2/n;h=5.2/n;p.poly([(a,V0+.12,z),(b,V0+.12,z),(b,V0+.05,z+h*.5),(a,V0+.05,z+h*.5)],'shutter');p.poly([(a,V0+.05,z+h*.5),(b,V0+.05,z+h*.5),(b,V0+.12,z+h),(a,V0+.12,z+h)],'shutter')
    p.box(a,b,V0-.0,V0+.1,0,.16,'dark')
p=Piece('roof');n=84
for i in range(n):
    u=A_+(B_-A_)*i/n;s=(B_-A_)/n;p.poly([(u,V0-.15,H),(u+s,V0-.15,H),(u+s,vm,RG),(u,vm,RG)],'roof');p.poly([(u,V0-.15,H+.12),(u+.05,V0-.15,H+.12),(u+.05,vm,RG+.12),(u,vm,RG+.12)],'roof');p.poly([(u,V0-.15,H),(u,vm,RG),(u,vm,RG+.12),(u,V0-.15,H+.12)],'roof')
p.poly([(B_,V0,H),(B_,V1,H),(B_,vm,RG)],'sheet')
# ground
p=Piece('ground');p.box(-30,90,-4.2,60,-.3,-.001,'pave');p.box(-30,90,-4.45,-4.2,-.3,.0,'kerb');p.box(-30,90,-13,-4.45,-.35,-.15,'road')
for u in range(-26,90,2): p.box(u-.012,u+.012,-4.2,V0,-.001,.002,'kerb') if 0 else None
for u in range(-24,90,6): p.box(u,u+2.6,-8.9,-8.75,-.15,-.146,'line')
for u in range(-28,90,2):p.box(u,u+.025,-4.2,3,-.001,.0015,'conc')
for v in(-3,-1.8,-.6,.6,1.8):p.box(-30,90,v,v+.025,-.001,.0015,'conc')
# trees: jacaranda in flower, thousands of leaves
def leafmat(n,cols):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];g=t.nodes.new('ShaderNodeNewGeometry');r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].color=(*cols[0],1);e[1].color=(*cols[-1],1)
    for i,c in enumerate(cols[1:-1]): q=e.new((i+1)/(len(cols)-1));q.color=(*c,1)
    t.links.new(g.outputs['Random Per Island'],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6
    tr=t.nodes.new('ShaderNodeBsdfTranslucent');t.links.new(r.outputs[0],tr.inputs[0]);mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.35;o=[x for x in t.nodes if x.type=='OUTPUT_MATERIAL'][0];t.links.new(b.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0]);M[n]=m
leafmat('leafv',[(.30,.12,.50),(.46,.24,.68),(.38,.17,.58),(.60,.38,.76)]);leafmat('leafg',[(.05,.12,.02),(.10,.20,.04),(.07,.15,.03),(.15,.25,.06)])
def tree(name,u,v,h,r,seed,flower=.75,leaves=26000):
    p=Piece(name);R=random.Random(seed);base=Vector(W(u,v,0));tips=[]
    def limb(a,dr,ln,rad,dep):
        b=a.copy();seg=5;d_=dr.copy()
        for i in range(seg):
            nd=(d_+Vector((R.uniform(-.2,.2),R.uniform(-.2,.2),R.uniform(-.08,.16)))).normalized();c=b+nd*ln/seg;r0=rad*(1-.45*i/seg);r1=rad*(1-.45*(i+1)/seg);x=nd.orthogonal().normalized();y=nd.cross(x);vs=[q+(x*math.cos(k*math.pi/4)+y*math.sin(k*math.pi/4))*rr for q,rr in((b,r0),(c,r1)) for k in range(8)];p.raw([tuple(q) for q in vs],[(k,(k+1)%8,8+(k+1)%8,8+k) for k in range(8)],'bark');b=c;d_=nd
        if dep==0: tips.append(b);return
        for k in range(R.choice((3,3,4)) if dep>1 else 3):
            an=R.uniform(0,6.28);sp=R.uniform(.55,.95);x=d_.orthogonal().normalized();y=d_.cross(x);nd=(d_*(1-sp*.45)+(x*math.cos(an)+y*math.sin(an))*sp+Vector((0,0,.12))).normalized();limb(b,nd,ln*R.uniform(.62,.82),rad*.58,dep-1)
    limb(base,Vector((R.uniform(-.06,.06),0,1)),h*.36,h*.022,3)
    cz=h*.93;cl=[]
    for q in tips:
        o=q-base;s=min(1,1.05*r/max(.1,math.hypot(o.x,o.y)));cl.append(base+Vector((o.x*s,o.y*s,o.z)))
    for i in range(38):
        t=R.uniform(0,6.28);e=math.sqrt(R.random());cl.append(base+Vector((math.cos(t)*e*r,math.sin(t)*e*r,cz-r*.25+r*.62*math.sqrt(max(0,1-e*e))*R.uniform(.25,1))))
    cw=[R.uniform(.5,1.) for _ in cl];fl=[R.random()<flower for _ in cl]
    for i in range(leaves):
        j=R.randrange(len(cl));c=cl[j];g=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,.72)));g=g.normalized()*(R.random()**.5)*r*.27*cw[j];q=c+g;s=R.uniform(.045,.10)*(h/8)**.5;x=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized();y=x.orthogonal().normalized();y=(y*math.cos(1)+x.cross(y)*math.sin(1));m='leafv' if (fl[j] and R.random()<.9) or R.random()<.12 else 'leafg';p.raw([tuple(q-x*s),tuple(q+y*s*.55),tuple(q+x*s),tuple(q-y*s*.55)],[(0,1,2,3)],m)
tree('far0',57,12,10,4.6,2);tree('far1',35,34,14,6,5,.5);tree('far2',-3,24,11,4.6,9,.6);tree('tree0',19,-3.0,5.6,2.1,3,.85,20000);tree('tree1',-5.4,1.5,7.8,3.,12,.85,32000)
for p in pieces.values(): p.done()
cat=bpy.data.meshes.new('cat');cat.from_pydata([W(-30,-13,0),W(90,-13,0),W(90,60,0),W(-30,60,0)],[],[(0,1,2,3)]);cato=bpy.data.objects.new('cat',cat);S.collection.objects.link(cato);cato.is_shadow_catcher=True
def shoot(name,vis,hide=()):
    for q in pieces.values():
        for o in q.ob: o.visible_camera=q.name in vis or (name=='tower' and q.name[:5]=='floor');o.is_holdout=name=='tower' and q.name[:5]=='floor';o.hide_render=q.name in hide
    cato.hide_render=name!='shade'
    if name!='test' and name!='shade':
        ps=[(o.matrix_world@v.co) for q in vis for o in pieces[q].ob for v in o.data.vertices];ps=[p for p in ps if p.y>-D+1];xs=[p.x*F/(p.y+D)-X0 for p in ps];ys=[-(p.z-EYE)*F/(p.y+D)-Y0 for p in ps]
        S.render.use_border=True;S.render.use_crop_to_border=False;S.render.border_min_x=max(0,min(xs)/WW-.004);S.render.border_max_x=min(1,max(xs)/WW+.004);S.render.border_min_y=max(0,1-max(ys)/HH-.004);S.render.border_max_y=min(1,1-min(ys)/HH+.004)
    S.render.filepath=f'/tmp/bl/out/{name}.png';bpy.ops.render.render(write_still=True);print('DONE',name,flush=True)
job=sys.argv[-1]
allp=[k for k in pieces if k!='ground']
if job=='test': shoot('test',list(pieces))
else:
    for n in job.split(','):
        if n=='ground': shoot(n,['ground'],allp)
        elif n=='shade': shoot(n,[],['ground'])
        else: shoot(n,[n],[])
