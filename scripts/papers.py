import cv2,numpy as np,math
from playwright.sync_api import sync_playwright
W,H=1000,1300
def rosette(cx,cy,r,n,k,col,op,sw=.7):
    o=''
    for j in range(n):
        p=[]
        for t in range(0,361,2):
            a=math.radians(t);q=r*(.62+.38*math.cos(k*a+j*2*math.pi/n));p.append(f'{cx+q*math.cos(a):.1f},{cy+q*math.sin(a):.1f}')
        o+=f'<polyline points="{" ".join(p)}" fill="none" stroke="{col}" stroke-width="{sw}" opacity="{op}"/>'
    return o
def border(col,w=W,h=H,m=44,b=34):
    o=''
    for ph in range(5):
        for side in range(4):
            L=(w if side%2==0 else h)-2*m;p=[]
            for i in range(0,int(L)+1,4):
                y=b/2*(1+.9*math.sin(i/L*2*math.pi*round(L/46)+ph*2*math.pi/5));x=i
                p.append({0:(m+x,m+y),1:(w-m-y,m+x),2:(m+x,h-m-y),3:(m+y,m+x)}[side])
            o+=f'<polyline points="{" ".join(f"{a:.1f},{c:.1f}" for a,c in p)}" fill="none" stroke="{col}" stroke-width="1" opacity=".55"/>'
    return o+f'<rect x="{m}" y="{m}" width="{w-2*m}" height="{h-2*m}" fill="none" stroke="{col}" stroke-width="2"/><rect x="{m+b}" y="{m+b}" width="{w-2*m-2*b}" height="{h-2*m-2*b}" fill="none" stroke="{col}" stroke-width="1.4"/>'
css='''@font-face{font-family:G;src:url(eb-garamond-latin-400-normal.woff2)}@font-face{font-family:G;font-weight:600;src:url(eb-garamond-latin-600-normal.woff2)}@font-face{font-family:G;font-style:italic;src:url(eb-garamond-latin-400-italic.woff2)}@font-face{font-family:C;src:url(courier-prime-latin-400-normal.woff2)}@font-face{font-family:C;font-weight:700;src:url(courier-prime-latin-700-normal.woff2)}@font-face{font-family:S;src:url(../halisi/kitsite/fonts/schibsted.woff2);font-weight:400 900}
*{margin:0;box-sizing:border-box}body{width:%dpx;height:%dpx;position:relative;overflow:hidden;font-family:G;color:#23202a}svg{position:absolute;inset:0}.in{position:absolute;inset:118px 116px 110px;display:flex;flex-direction:column}h1{font-weight:600;font-size:74px;text-align:center;letter-spacing:.01em;line-height:1}.sub{font-style:italic;font-size:30px;text-align:center;margin:12px 0 40px}
.f{display:grid;grid-template-columns:270px 1fr;gap:0 24px;align-items:baseline;padding:17px 0 11px;border-bottom:1.4px dotted #6b6674}.f span{font-size:28px}.f b{font:400 32px C;color:#1c2740}.big b{font-weight:700;font-size:35px}
.wm{position:absolute;left:50%%;top:%s;transform:translate(-50%%,-50%%) rotate(-31deg);font:800 112px S;letter-spacing:.02em;color:#b3202d;opacity:.3;white-space:nowrap}.wm2{position:absolute;inset:0;font:600 19px S;color:#b3202d;opacity:.17;line-height:74px;word-spacing:38px;transform:rotate(-31deg) scale(1.7);overflow:hidden}
.no{position:absolute;left:0;right:0;bottom:%s;text-align:center;font:600 21px S;color:#a01c28}.sig{font:italic 400 42px G;color:#26407c;transform:rotate(-4deg)}'''
def doc(col,inner,h=H,wt='57%',nb='88px'):
    return f'<!DOCTYPE html><style>{css%(W,h,wt,nb)}</style><body><svg viewBox="0 0 {W} {h}">{rosette(W/2,h*.53,330,9,7,col,.20)}{rosette(W/2,h*.53,190,7,11,col,.20)}{border(col,W,h)}</svg><div class="in">{inner}</div><div class="wm">SAMPLE</div><div class="no">Sample for this website. Not a real document.</div>'
row=lambda a,b,c='':f'<div class="f {c}"><span>{a}</span><b>{b}</b></div>'
def seal(t,col,x,y,r=-14):return f'<svg viewBox="0 0 200 200" style="left:auto;top:auto;right:{x}px;bottom:{y}px;inset:auto {x}px {y}px auto;width:215px;transform:rotate({r}deg);opacity:.72"><defs><path id="p" d="M100 100m-72 0a72 72 0 1 1 144 0a72 72 0 1 1-144 0"/></defs><circle cx="100" cy="100" r="94" fill="none" stroke="{col}" stroke-width="4"/><circle cx="100" cy="100" r="54" fill="none" stroke="{col}" stroke-width="2"/><text font-family="S" font-size="19" font-weight="700" fill="{col}" letter-spacing="3.2"><textPath href="#p">{t}</textPath></text><text x="100" y="95" text-anchor="middle" font-family="S" font-weight="800" font-size="20" fill="{col}">12 DEC</text><text x="100" y="118" text-anchor="middle" font-family="S" font-weight="800" font-size="20" fill="{col}">2026</text></svg>'
D={
'deed':(H,doc('#4d7a5c','<h1>Title Deed</h1><p class="sub">Certificate of ownership of land</p>'+row('Title number','LR 209/0000','big')+row('Owner','Mwangi Holdings Ltd','big')+row('Land','Commercial plot')+row('Place','Mombasa Road, Nairobi')+row('Size','0.4120 hectares')+row('Term','99 years from 1998')+'<div style="margin-top:auto;padding-bottom:26px"><p class="sig">J. Example</p><p style="border-top:1.4px solid #23202a;width:300px;font-size:25px;padding-top:6px">Registrar</p></div>')+seal('SAMPLE SEAL · NOT REAL · SAMPLE · ','#b3202d',118,150)),
'cr12':(H,doc('#4a6796','<h1>CR12</h1><p class="sub">Who owns and runs the company</p>'+row('Company','Mwangi Holdings Ltd','big')+row('Number','CPR/0000/00000')+row('Status','Active')+'<p style="font-weight:600;font-size:32px;margin:44px 0 6px">Directors and shares</p><div style="font:400 28px C;color:#1c2740">'+''.join(f'<div style="display:flex;justify-content:space-between;padding:17px 0 11px;border-bottom:1.4px dotted #6b6674"><span>{a}</span><span>{b}</span></div>' for a,b in(('Example Mwangi','Director · 600'),('Sample Mwangi','Director · 400')))+'</div>')+seal('SAMPLE SEAL · NOT REAL · SAMPLE · ','#26407c',118,150,9)),
'pin':(H,doc('#8a4a52','<h1>PIN Certificate</h1><p class="sub">Who pays the tax</p>'+row('PIN','P000000000A','big')+row('Name','Mwangi Holdings Ltd','big')+row('Kind','Company')+row('Place','Nairobi')+row('Email','example@example.com')+'<p style="font-weight:600;font-size:32px;margin:44px 0 6px">Taxes</p><div style="font:400 28px C;color:#1c2740">'+''.join(f'<div style="display:flex;justify-content:space-between;padding:17px 0 11px;border-bottom:1.4px dotted #6b6674"><span>{a}</span><span>{b}</span></div>' for a,b in(('Income tax','Active'),('Rent income','Active')))+'</div>')+seal('SAMPLE SEAL · NOT REAL · SAMPLE · ','#8a2f3c',118,140,7)),
'plan':(H,doc('#4a6a72','<h1>Deed Plan</h1><p class="sub">Where the land begins and ends</p>'+row('Plan number','000000','big')+row('Land','LR 209/0000')+'<svg viewBox="0 0 768 560" style="position:static;width:768px;height:560px;margin-top:26px" fill="none" stroke="#1c2740" stroke-width="2.4"><path d="M190 92 590 60 622 372 158 412z" stroke-width="4"/><path d="M0 470C180 440 420 486 768 420M0 540C180 510 430 556 768 492" /><path d="M80 505h60M200 500h60M330 508h60M460 500h60M590 480h60" stroke-dasharray="none" stroke-width="1.6"/><g stroke-width="1.3" opacity=".65"><path d="M0 110 190 92M0 430l158-18M590 60 768 40M622 372l146-14M190 92 180 0M590 60 580 0"/></g>'+''.join(f'<circle cx="{x}" cy="{y}" r="9" fill="#fff"/><text x="{x+a}" y="{y+c}" font-family="C" font-size="25" fill="#1c2740" stroke="none">{t}</text>' for x,y,a,c,t in((190,92,-14,-20,'A1'),(590,60,12,-16,'A2'),(622,372,16,30,'A3'),(158,412,-46,-12,'A4')))+'<g font-family="C" font-size="26" fill="#1c2740" stroke="none"><text x="352" y="60">64.2</text><text x="620" y="220">64.0</text><text x="352" y="432" font-size="24">64.2</text><text x="96" y="262">64.0</text><text x="296" y="232" font-size="34" font-weight="700">209/0000</text><text x="300" y="268">0.4120 ha</text><text x="560" y="528" font-size="23">road</text></g><path d="M700 230V130M700 130l-14 34M700 130l14 34"/><text x="690" y="262" font-family="G" font-size="32" fill="#1c2740" stroke="none">N</text></svg>')+seal('SAMPLE SEAL · NOT REAL · SAMPLE · ','#26407c',118,140,-9)),
'search':(860,doc('#7a6a4d','<h1 style="font-size:62px">Official Search</h1><p class="sub" style="margin:8px 0 22px;font-size:27px">Title LR 209/0000</p>'+row('Owner on title','Mwangi Holdings Ltd','big')+row('Cautions','None')+row('Bank charge','None')+row('Use','Commercial'),860,'66%','88px')),
}
rng=np.random.default_rng(5)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    for k,(h,t) in D.items():
        open(k+'.html','w').write(t);g=b.new_page(viewport={'width':W,'height':h});g.goto(f'file:///home/claude/docs/{k}.html');g.wait_for_timeout(500);g.screenshot(path=k+'.png')
        i=cv2.imread(k+'.png').astype(np.float32)/255
        # ink on real paper: fibres, slight yellowing, two folds, worn edges
        n=lambda s,r=None:(lambda a:(a-a.mean())/a.std())(cv2.GaussianBlur(rng.normal(size=(h,W)).astype(np.float32),(0,0),sigmaX=s,sigmaY=r or s))
        ink=1-i;ink*=(1-.10*np.clip(n(.8),0,3))[...,None];i=1-ink;i=cv2.GaussianBlur(i,(0,0),.45)
        paper=np.array([225,238,245],np.float32)/255*(1+.010*n(1.2)+.008*n(2,.7)+.014*n(90))[...,None]
        fib=np.zeros((h,W),np.float32)
        for _ in range(420):
            x,y=rng.integers(0,W),rng.integers(0,h);a=rng.uniform(0,3.14);L=rng.uniform(5,20);cv2.line(fib,(x,y),(int(x+L*np.cos(a)),int(y+L*np.sin(a))),float(rng.uniform(.2,1)),1,cv2.LINE_AA)
        paper*=1-.07*fib[...,None]
        y,x=np.mgrid[0:h,0:W].astype(np.float32);sh=np.ones((h,W),np.float32)
        for f in((h/3,2*h/3) if h>1000 else (h/2,)):
            d=y-f+1.5*np.sin(x/140);sh+=.045*np.exp(-((d+5)/5)**2)-.075*np.exp(-((d-2)/3.2)**2)-.028*np.exp(-np.abs(d)/60)*np.sign(d)
        d=x-W/2;sh+=.03*np.exp(-((d+5)/5)**2)-.055*np.exp(-((d-2)/3)**2)
        e=np.minimum.reduce([x,W-x,y,h-y]);sh*=1-.07*np.exp(-e/26);sh*=1.03-.05*(x/W*.5+y/h*.5)
        o=np.clip(i*paper*sh[...,None]*1.02,0,1)
        # never a clean straight edge
        w=2.2+1.1*n(26)+.6*n(5);al=np.clip((e-w)/1.2,0,1)
        out=np.dstack([o,al]);out=(out*255).astype(np.uint8);out=cv2.resize(out,(820,round(820*h/W)),interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'/home/claude/halisi-spaces/public/img/doc-{k}.webp',out,[cv2.IMWRITE_WEBP_QUALITY,82]);cv2.imwrite(f'/home/claude/halisi-spaces/public/img/doc-{k}-m.webp',cv2.resize(out,(420,round(420*h/W)),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,80]);cv2.imwrite(f'v-{k}.png',cv2.resize(o*255,None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA))
