# Drawing instruments seen from straight above, on nothing, with their own soft shadow. Units: centimetres.
import bpy, math, sys, os
from mathutils import Vector, Matrix
which=sys.argv[-1].split(',');SPP=int(os.environ.get('SPP','96'));PX=float(os.environ.get('PX','44'))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=SPP;S.cycles.use_denoising=True;S.cycles.use_adaptive_sampling=True;S.cycles.transparent_max_bounces=24;S.render.film_transparent=True;S.render.image_settings.color_mode='RGBA';S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.35
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground');o=[n for n in nt.nodes if n.type=='OUTPUT_WORLD'];o=o[0] if o else nt.nodes.new('ShaderNodeOutputWorld');nt.links.new(bg.outputs[0],o.inputs[0])
    # a bright window to one side, darker elsewhere, so metal has something to show
    tc=nt.nodes.new('ShaderNodeTexCoord');gr=nt.nodes.new('ShaderNodeTexGradient');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,.5,.7);cr=nt.nodes.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.0;e[0].color=(.18,.18,.21,1);e[1].position=.75;e[1].color=(1,.98,.95,1);nt.links.new(tc.outputs['Generated'],mp.inputs[0]);nt.links.new(mp.outputs[0],gr.inputs[0]);nt.links.new(gr.outputs[0],cr.inputs[0]);nt.links.new(cr.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.9
    l=bpy.data.lights.new('k','AREA');l.energy=26000;l.size=22;l.color=(1,.95,.88);k=bpy.data.objects.new('k',l);k.location=(-26,24,48);k.rotation_euler=(-Vector(k.location)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(k)
    bpy.ops.mesh.primitive_plane_add(size=400);p=bpy.context.object;p.is_shadow_catcher=True;return S
def mat(n,c,rough=.4,metal=0,coat=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.08
    return m
def acrylic(n,tint,body=.16,dye=None,k=.2):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;o=N('ShaderNodeOutputMaterial');tr=N('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(*tint,1);gl=N('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.04;lw=N('ShaderNodeLayerWeight');pw=N('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=3.5;ad=N('ShaderNodeMath');ad.operation='ADD';ad.inputs[1].default_value=body;ad.use_clamp=True;mx=N('ShaderNodeMixShader')
    t.links.new(lw.outputs['Facing'],pw.inputs[0]);t.links.new(pw.outputs[0],ad.inputs[0]);t.links.new(ad.outputs[0],mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(gl.outputs[0],mx.inputs[2])
    if dye:
        df=N('ShaderNodeBsdfDiffuse');df.inputs[0].default_value=(*dye,1);m2=N('ShaderNodeMixShader');m2.inputs[0].default_value=k;t.links.new(mx.outputs[0],m2.inputs[1]);t.links.new(df.outputs[0],m2.inputs[2]);t.links.new(m2.outputs[0],o.inputs[0])
    else: t.links.new(mx.outputs[0],o.inputs[0])
    return m
def ob(me,m,bev=0,seg=3):
    o=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(o);me.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE'
    return o
def lathe(prof,m,n=64,smooth=True,mt=None):
    """prof: (distance along x, radius)"""
    vs=[];fs=[]
    for x,r in prof:
        for k in range(n):a=2*math.pi*k/n;vs.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(len(prof)-1):
        for k in range(n):fs.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    fs+=[tuple(range(n)),tuple(range((len(prof)-1)*n,len(prof)*n))[::-1]]
    me=bpy.data.meshes.new('l');me.from_pydata(vs,[],fs);me.update()
    if smooth:
        for p in me.polygons:p.use_smooth=len(p.vertices)==4
    o=ob(me,m)
    if smooth: e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=math.radians(35)
    if mt: o.matrix_world=mt
    return o
def flat(outer,holes,h,m,z=0,bev=0):
    """a sheet with holes: a filled curve pushed up"""
    c=bpy.data.curves.new('c','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=h/2;c.bevel_depth=bev;c.bevel_resolution=3
    for L in [outer]+holes:
        s=c.splines.new('POLY');s.use_smooth=False;s.points.add(len(L)-1);s.use_cyclic_u=True
        for i,p in enumerate(L):s.points[i].co=(p[0],p[1],0,1)
    o=bpy.data.objects.new('f',c);o.location.z=z+h/2+bev;bpy.context.scene.collection.objects.link(o);c.materials.append(m);return o
def box(x0,x1,y0,y1,z0,z1,m,mt=None):
    me=bpy.data.meshes.new('b');me.from_pydata([(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);o=ob(me,m)
    if mt:o.matrix_world=mt
    return o
def ticks(L,m,mt=None):
    vs=[];fs=[]
    for x0,x1,y0,y1,z in L:i=len(vs);vs+=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)];fs.append((i,i+1,i+2,i+3))
    me=bpy.data.meshes.new('t');me.from_pydata(vs,[],fs);o=ob(me,m)
    if mt:o.matrix_world=mt
    return o
def word(s,x,y,z,size,m,mt=None,rot=0):
    c=bpy.data.curves.new('w','FONT');c.body=s;c.size=size;c.align_x='CENTER';c.align_y='CENTER';o=bpy.data.objects.new('w',c);c.materials.append(m);M=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z');o.matrix_world=(mt@M) if mt else M;bpy.context.scene.collection.objects.link(o)
circle=lambda x,y,r,n=72:[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n)) for i in range(n)]
def shoot(S,name,x0,y0,x1,y1,pts={}):
    c=bpy.data.cameras.new('c');c.type='ORTHO';o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=((x0+x1)/2,(y0+y1)/2,80);c.ortho_scale=max(x1-x0,y1-y0);c.clip_end=200;S.render.resolution_x=round((x1-x0)*PX);S.render.resolution_y=round((y1-y0)*PX);S.render.filepath=f'/tmp/bl/tools/{name}.png';bpy.ops.render.render(write_still=True)
    print('TOOL',name,f'{x1-x0:.2f}x{y1-y0:.2f}',{k:(round((p[0]-x0)/(x1-x0)*100,2),round((y1-p[1])/(y1-y0)*100,2)) for k,p in pts.items()},flush=True)
if 'pen' in which:
    S=reset();blk=mat('blk',(.012,.012,.016),.32,0,.6);st=mat('st',(.72,.72,.74),.22,1);vio=mat('vio',(.12,.045,.62),.3,0,.7);wh=mat('wh',(.85,.85,.83),.5)
    # held the way a hand holds it: point down on the paper, back end up and to the right
    M=Matrix.Rotation(math.radians(34),4,'Z')@Matrix.Rotation(math.radians(-38),4,'Y')
    lathe([(0,.022),(.35,.024),(.36,.055),(.8,.075),(.81,.13),(1.5,.17)],st,48,mt=M);lathe([(1.5,.2),(1.9,.29),(2.6,.40),(4.6,.46)],blk,mt=M);[lathe([(2.75+i*.2,.415+i*.008),(2.8+i*.2,.445+i*.008),(2.86+i*.2,.415+i*.008)],blk,mt=M) for i in range(8)]
    lathe([(4.6,.47),(4.62,.50),(4.98,.50),(5,.47)],vio,mt=M);lathe([(5,.48),(12.2,.46),(12.25,.40)],blk,mt=M);lathe([(12.25,.40),(12.3,.43),(13.1,.40),(13.3,.3),(13.35,.0)],st,mt=M);box(9.2,12.6,-.09,.09,.46,.54,st,M)
    shoot(S,'pen',-1.2,-4.6,14.4,7.6,{'tip':(0,0)})
if 'pencil' in which:
    S=reset();vio=mat('vio',(.105,.04,.55),.28,0,.8);wood=mat('wood',(.62,.40,.21),.7);lead=mat('lead',(.03,.03,.035),.35,.3);br=mat('br',(.80,.58,.24),.25,1);er=mat('er',(.72,.36,.36),.8);gold=mat('g',(.85,.68,.32),.3,1);M=Matrix.Translation((0,0,.37))@Matrix.Rotation(math.radians(-16),4,'Z')@Matrix.Rotation(math.radians(30),4,'X')
    lathe([(0,.02),(.55,.09)],lead,32,mt=M);lathe([(.55,.09),(2.0,.345)],wood,32,mt=M);lathe([(1.75,.36),(1.95,.37),(15.4,.37)],vio,6,False,M);lathe([(15.4,.36),(15.5,.385),(15.8,.36),(15.9,.385),(16.2,.36),(16.3,.385),(16.7,.37)],br,48,mt=M);lathe([(16.7,.34),(17.3,.34),(17.5,.26)],er,48,mt=M);word('HALISI  2B',12.4,0,.323,.34,gold,M)
    shoot(S,'pencil',-.8,-6.4,18,1.4,{'tip':(0,0)})
if 'square' in which:
    S=reset();ac=acrylic('ac',(.985,.985,1),.03,(.80,.80,.95),.16);ink=mat('ink',(.03,.025,.08),.5);A=(0,0);W_,H_=20,11.55
    flat([(0,0),(W_,0),(0,H_)],[[(3,2.6),(3,H_*.62),(W_*.665,2.6)][::1]],.18,ac);T=[]
    for i in range(1,170):
        x=.9+i*.1;L=.62 if i%10==0 else .42 if i%5==0 else .26;T.append((x-.011,x+.011,.12,.12+L,.27))
    ticks(T,ink);[word(str(i),.9+i,1.0,.275,.42,ink) for i in range(1,17)];T=[]
    for i in range(1,86):
        y=.9+i*.1;L=.62 if i%10==0 else .42 if i%5==0 else .26;T.append((.12,.12+L,y-.011,y+.011,.27))
    ticks(T,ink);word('30°',15.4,1.75,.275,.5,ink);word('60°',1.1,9.3,.275,.5,ink)
    shoot(S,'square',-.8,-1.8,21.6,12.4)
if 'ruler' in which:
    S=reset();al=mat('al',(.86,.86,.86),.42,.0,.3);ink=mat('ink',(.03,.03,.04),.5);vio=mat('vio',(.12,.045,.62),.4);red=mat('r',(.62,.05,.05),.4);L=31.5;h=2.05
    # a three-sided scale, one ridge up
    me=bpy.data.meshes.new('r');P=[(-1.35,0),(-1.35,.12),(-.72,.55),(-.62,.95),(-.16,h),(.16,h),(.62,.95),(.72,.55),(1.35,.12),(1.35,0)];n=len(P);me.from_pydata([(x,y,z) for x in(0,L) for y,z in P],[],[tuple(range(n)),tuple(range(n,2*n))[::-1]]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]);ob(me,al,.03)
    def side(s):
        T=[];sl=(.55-.12)/(1.35-.72)
        for i in range(0,301):
            x=.75+i*.1;q=.40 if i%10==0 else .28 if i%5==0 else .17;i0=len(T);T.append((x,q))
        vs=[];fs=[]
        for x,q in T:
            k=len(vs)
            for (a,b) in((x-.011,0),(x+.011,0),(x+.011,q),(x-.011,q)):y=1.33-b;vs.append((a,s*y,.12+(1.35-y)*sl+.012))
            fs.append((k,k+1,k+2,k+3))
        m=bpy.data.meshes.new('t');m.from_pydata(vs,[],fs);ob(m,ink)
        for i in range(0,31,2):
            y=1.33-.56;w=Matrix.Translation((.75+i,s*y,.12+(1.35-y)*sl+.02))@Matrix.Rotation(-s*math.atan(sl),4,'X');word(str(i*(1 if s<0 else 2)),0,0,0,.27,ink,w,0 if s<0 else math.pi)
    side(-1);side(1);box(0,L,-.60,-.56,1.0,1.03,vio) if 0 else None
    for s,c in((-1,vio),(1,red)):
        m=bpy.data.meshes.new('g');m.from_pydata([(0,s*.60,1.02),(L,s*.60,1.02),(L,s*.46,1.36),(0,s*.46,1.36)],[],[(0,1,2,3)]);ob(m,c)
    word('1:100',1.7,-.36,1.62,.3,ink,Matrix.Identity(4)) if 0 else None
    shoot(S,'ruler',-.8,-3.4,34.2,2.2)
if 'template' in which:
    S=reset();ac=acrylic('ac',(.97,.96,1),.03,(.30,.18,.86),.42);ink=mat('ink',(.05,.03,.16),.5);R=[.2,.3,.4,.5,.6,.7,.8,.9,1.0,1.2,1.4,1.6];pos=[(1.3,7.4),(2.3,7.4),(3.5,7.4),(4.9,7.4),(6.5,7.4),(8.3,7.4),(1.6,5.2),(3.7,5.2),(6.0,5.2),(8.6,4.9),(2.0,2.2),(5.6,2.1)]
    flat([(0,.3),(.3,0),(10.4,0),(10.7,.3),(10.7,8.5),(10.4,8.8),(.3,8.8),(0,8.5)],[circle(x,y,r) for (x,y),r in zip(pos,R)]+[[(8.2,1.0),(9.6,1.0),(9.6,2.4),(8.2,2.4)]],.16,ac)
    T=[]
    for (x,y),r in zip(pos,R):
        T+=[(x-.012,x+.012,y+r+.08,y+r+.24,.25),(x-.012,x+.012,y-r-.24,y-r-.08,.25),(x+r+.08,x+r+.24,y-.012,y+.012,.25),(x-r-.24,x-r-.08,y-.012,y+.012,.25)];word(str(int(r*20)),x+r*.72+.24,y+r*.72+.2,.25,.26,ink)
    ticks(T,ink);shoot(S,'template',-.8,-1.8,12.2,9.6)
if 'compass' in which:
    S=reset();st=mat('st',(.52,.52,.55),.24,1);dk=mat('dk',(.03,.03,.035),.35,.2,.5);br=mat('br',(.78,.58,.26),.24,1);lead=mat('lead',(.02,.02,.025),.4);R=7.;H=13.;lean=2.6;top=Vector((R/2,lean,H))
    def leg(a,b,r0,r1,m,n=24):
        a,b=Vector(a),Vector(b);d=b-a;q=Vector((1,0,0)).rotation_difference(d).to_matrix().to_4x4();lathe([(0,r0),(d.length,r1)],m,n,mt=Matrix.Translation(a)@q)
    N=Vector((0,0,0));P=Vector((R,0,0));kn=N.lerp(top,.12);kp=P.lerp(top,.16)
    leg(N,kn,.02,.07,st);leg(kn,N.lerp(top,.3),.2,.2,st,32);leg(N.lerp(top,.3),N.lerp(top,.95),.23,.34,st,6);leg(P,kp,.05,.12,lead);leg(kp,P.lerp(top,.34),.24,.24,st,32);leg(P.lerp(top,.34),P.lerp(top,.95),.23,.34,st,6)
    for q in(N,P):lathe([(-.16,.3),(-.14,.36),(.14,.36),(.16,.3)],br,40,mt=Matrix.Translation(q.lerp(top,.34)))
    a,b=N.lerp(top,.52),P.lerp(top,.52);leg(a,b,.075,.075,br,20);mid=a.lerp(b,.5);d=(b-a);lathe([(-.17,.42),(-.15,.5),(.15,.5),(.17,.42)],br,48,mt=Matrix.Translation(mid))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.72,location=top,segments=48,ring_count=24);bpy.context.object.data.materials.append(st);bpy.ops.object.shade_smooth();leg(top,top+Vector((0,.55,2.6)),.2,.2,dk,40);[leg(top+Vector((0,.12+i*.055,.6+i*.26)),top+Vector((0,.14+i*.055,.7+i*.26)),.235,.235,dk,40) for i in range(7)]
    shoot(S,'compass',-2.2,-8.4,14.2,5.4,{'needle':(0,0),'lead':(R,0)})
