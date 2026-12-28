"""Draws the front building the way an architect would: two-point perspective, ink lines, light wash.
Writes public/img/drawing.svg. Needs: pip install shapely. Run: python3 scripts/drawing.py"""
import math, random
from shapely.geometry import LineString, Polygon, MultiLineString
from shapely.ops import unary_union
random.seed(7)
TH = math.radians(31); D = 35.0; EYE = 2.4; F = 1420
INK, JAC = '#14121a', '#5a3fd0'
def P(u, v, z=0):  # metres to paper. u runs left along the front, v runs back
    X = u * math.cos(TH) - v * math.sin(TH); Y = u * math.sin(TH) + v * math.cos(TH)
    k = F / (D + Y); return (-X * k, -(z - EYE) * k)
fills = []; lines = []  # lines: [geometry, weight, colour, phase]
def cover(poly):
    g = Polygon(poly).buffer(0)
    for l in lines:
        if not l[0].is_empty and l[0].intersects(g): l[0] = l[0].difference(g.buffer(-.25))
def fill(poly, c='#fff', o=1): fills.append((poly, c, o))
def ln(a, b, w=1.1, c=INK, ph=2, over=0):
    if over:
        L = math.dist(a, b) or 1; dx, dy = (b[0]-a[0])/L*over, (b[1]-a[1])/L*over
        a = (a[0]-dx, a[1]-dy); b = (b[0]+dx, b[1]+dy)
    lines.append([LineString([a, b]), w, c, ph])
def pl(pts, w=1.1, c=INK, ph=2): lines.append([LineString(pts), w, c, ph])
def face(q, w=1.8, c='#fff', ph=1, over=5, solid=True, wash=None):
    p = [P(*x) for x in q]
    if solid: cover(p); fill(p, c)
    if wash: fill(p, *wash)
    for a, b in zip(p, p[1:] + p[:1]): ln(a, b, w, ph=ph, over=over)
    return p
def hatch(q, gap=7, ang=58, w=.55, c=INK, ph=4):
    g = Polygon([P(*x) for x in q]); x0, y0, x1, y1 = g.bounds; t = math.tan(math.radians(ang)); x = x0 - (y1-y0)/t
    while x < x1:
        s = LineString([(x, y1), (x + (y1-y0)/t, y0)]).intersection(g)
        if not s.is_empty and s.length > 5: lines.append([s, w, c, ph])
        x += gap * random.uniform(.8, 1.2)
front = lambda v: (lambda s, z: (s, v, z)); side = lambda u: (lambda s, z: (u, s, z))
def rect(m, a, b, z0, z1, **k): return face([m(a, z0), m(b, z0), m(b, z1), m(a, z1)], **k)
def seg(m, a, b, w=1.1, ph=2, c=INK, over=0): ln(P(*m(*a)), P(*m(*b)), w, c, ph, over)
GL = ('#5a3fd0', .10); GL2 = ('#14121a', .13)

def tree(u, v, h, r, ph=3, seed=0, wash=.17):
    R = random.Random(seed); bx, by = P(u, v, 0); tx, ty = P(u, v, h); k = abs(P(u, v, 1)[1]-P(u, v, 0)[1]); r *= k; hub = (bx, by-(by-ty)*.42)
    blobs = []
    for i in range(30): t = i*2.4; e = math.sqrt((i+.5)/30); blobs.append((tx+math.cos(t)*e*r*1.02, ty+math.sin(t)*e*r*.62+abs(math.cos(t))*e*r*.16, r*R.uniform(.17, .31)))
    puffs = [LineString([(x, y), (x+.1, y)]).buffer(q) for x, y, q in blobs]; shape = unary_union(puffs)
    if shape.geom_type != 'Polygon': shape = max(shape.geoms, key=lambda g: g.area)
    e = list(shape.simplify(1).exterior.coords); cover(e); fill(e)
    fill([(x+r*.07, y+r*.06) for x, y in e], JAC, wash); low = unary_union([p for p, q in zip(puffs, blobs) if q[1] > ty]).simplify(1)
    for g in (low.geoms if hasattr(low, 'geoms') else [low]): fill([(x+r*.07, y+r*.06) for x, y in g.exterior.coords], JAC, wash*.7)
    for m in (-.085, .085): pl([(bx+m*1.5*k, by), (bx+m*k, by-(by-hub[1])*.5), (hub[0]+m*k, hub[1])], 1.3, ph=ph)
    for a in (-.72, -.4, -.1, .28, .62): pl([hub, (bx+a*r*.45, hub[1]+(ty-hub[1])*.5), (bx+a*r*.8, ty+R.uniform(-.2, .2)*r)], .9, ph=ph)
    def scallop(ring, w, keep):  # leafy edge: small round loops, with gaps
        n = max(6, int(ring.length/(k*.5)))
        for i in range(n):
            if R.random() > keep: continue
            a, b = ring.interpolate(i/n, normalized=True), ring.interpolate((i+1)/n, normalized=True); dx, dy = b.x-a.x, b.y-a.y; q = R.uniform(.28, .6)
            sgn = 1 if not shape.contains(LineString([((a.x+b.x)/2+dy*.3, (a.y+b.y)/2-dx*.3), ((a.x+b.x)/2+dy*.31, (a.y+b.y)/2-dx*.3)])) else -1
            pl([(a.x+dx*t+dy*q*sgn*math.sin(t*math.pi), a.y+dy*t-dx*q*sgn*math.sin(t*math.pi)) for t in (0, .2, .4, .6, .8, 1)], w, ph=ph)
    scallop(shape.exterior, 1.0, .82)
    for i in R.sample(range(len(puffs)), 11): scallop(LineString(list(puffs[i].exterior.coords)[8:30]), .6, .75)
def person(u, v, flip=1, h=1.74, bag=False, c='#14121a'):
    x, y = P(u, v, 0); k = abs(P(u, v, 1)[1]-y)*h/1.74; q = lambda a, b: (x+a*k*flip, y-b*k)
    body = [q(-.17, 1.42), q(.15, 1.44), q(.21, .95), (q(.15, .8)), q(.27, .02), q(.13, .0), q(.0, .72), q(-.2, .0), q(-.33, .03), q(-.15, .82), q(-.24, .98)]
    head = [q(.02+.115*math.cos(t/8*6.283), 1.6+.135*math.sin(t/8*6.283)) for t in range(9)]
    for g in (body, head): cover(g); fill(g); fill(g, c, .82 if c == INK else .75); pl(g+g[:1], .9, ph=4)
    if bag: b = [q(.22, .95), q(.45, .95), q(.45, .62), q(.22, .62)]; cover(b); fill(b); pl(b+b[:1], .9, ph=4)
    s = [q(.0, .0), q(-1.5, -.1), q(-1.6, -.16), q(-.1, -.06)]; fill(s, INK, .12)

# ground
for v, w in ((-4.2, 1.5), (-4.75, .8), (-13, 1.0)): ln(P(-9, v), P(70, v), w, ph=1)
for u in range(-6, 62, 3): ln(P(u, -4.2), P(u, -.4 if u > 17 else -.0), .45, ph=4)
for u in range(-4, 62, 7): ln(P(u, -9), P(u+3, -9), 1.3, ph=4)
tree(57, 12, 10, 4.6, seed=2, wash=.13); tree(35, 34, 14, 6, seed=5, wash=.1); tree(-3, 24, 11, 4.6, seed=9, wash=.11)

# godown: 34 m long, low pitched roof, three loading bays
A, B, V0, V1, H, RG = 17, 51, 3, 27, 8.4, 11.6; vm = (V0+V1)/2
face([(A, V0, H), (B, V0, H), (B, vm, RG), (A, vm, RG)], w=1.7, wash=GL2[:1]+(.05,))
for i in range(1, 20): u = A+(B-A)*i/20; ln(P(u, V0, H), P(u, vm, RG), .5, ph=3)
for u in (25, 33, 41): face([(u, V0+2, H+.65), (u+3, V0+2, H+.65), (u+3, vm-2, RG-.55), (u, vm-2, RG-.55)], w=.9, ph=3, over=0, wash=GL)
f = front(V0); rect(f, A, B, 0, H, w=2.4)
for i in range(1, 52): u = A+(B-A)*i/52; seg(f, (u, 1.2), (u, H-.5), .38, 3)
seg(f, (A, 1.2), (B, 1.2), .9); seg(f, (A, H-.5), (B, H-.5), 1.2)
for i, u in enumerate((21, 30, 39)):
    rect(f, u, u+5.4, 0, 5.2, w=1.9, ph=2, over=3, wash=(INK, .07))
    for j in range(1, 17): seg(f, (u+.15, j*.3), (u+5.25, j*.3), .5, 3)
    c = [(u-.7, V0, 6.1), (u+6.1, V0, 6.1), (u+6.1, V0-2.2, 5.75), (u-.7, V0-2.2, 5.75)]; face(c, w=1.4, ph=2, over=3); face([(u-.7, V0-2.2, 5.75), (u+6.1, V0-2.2, 5.75), (u+6.1, V0-2.2, 5.4), (u-.7, V0-2.2, 5.4)], w=1.4, ph=2, over=2)
    hatch([(u, V0, 5.2), (u+5.4, V0, 5.2), (u+5.4, V0, 4.1), (u, V0, 4.1)], 5)
    for s in (u-.5, u+5.9): seg(f, (s, 0), (s, 1.1), 2.6, 3, JAC)
rect(f, 46.8, 48, 0, 2.3, w=1.2, ph=2, over=0, wash=GL2)
# office: five floors, open ground floor, long windows with fins
L, W, FL = 17, 13, 3.7; T = FL*5+1.1
sd = side(0); fr = front(0)
rect(sd, 0, W, 0, T, w=2.6, wash=(INK, .055)); rect(fr, 0, L, 0, T, w=2.8)
for m, S, dark in ((sd, W, True), (fr, L, False)):
    for n in range(5):
        z0 = n*FL; a, b = .9, S-.9
        if n == 0:
            rect(m, a, b, .15, 3.1, w=1.5, ph=2, over=2, wash=(INK, .2)); k = int((b-a)/2.1)
            for i in range(1, k): s = a+(b-a)*i/k; seg(m, (s, .15), (s, 3.1), 1.1, 3)
            seg(m, (a, 2.45), (b, 2.45), .9, 3)
        else:
            rect(m, a, b, z0+.95, z0+3.05, w=1.6, ph=2, over=3, wash=(JAC, .17) if dark else (JAC, .085)); k = round((b-a)/1.25)
            for i in range(1, k): s = a+(b-a)*i/k; seg(m, (s, z0+.95), (s, z0+3.05), 1.0, 3)
            seg(m, (a, z0+2.45), (b, z0+2.45), .55, 3)
            for i in range(k):
                if random.random() < .34: # blinds and reflections
                    s = a+(b-a)*i/k; e = a+(b-a)*(i+1)/k; d = random.uniform(.4, 1.2)
                    for q in range(int(d/.16)): seg(m, (s+.08, z0+3.0-q*.16), (e-.08, z0+3.0-q*.16), .4, 4)
        seg(m, (0, z0+FL), (S, z0+FL), .7, 3)
    seg(m, (0, T-.45), (S, T-.45), 1.0, 2)
hatch([(0, 0, 0), (0, W, 0), (0, W, T), (0, 0, T)], 8.5, 62, .5)
# stair tower in glass at the join, a little higher
u0, u1, TT = 11.6, 15.6, T+2.4; tw = front(-1.1)
face([(u0, -1.1, 0), (u0, 1, 0), (u0, 1, TT), (u0, -1.1, TT)], w=2, wash=(INK, .12)); rect(tw, u0, u1, 0, TT, w=2.6)
rect(tw, u0+.5, u1-.5, 0, TT-1, w=1.7, ph=2, over=3, wash=(JAC, .24))
for i in range(1, 22): seg(tw, (u0+.5, i*(TT-1)/22), (u1-.5, i*(TT-1)/22), .9, 3)
for s in (1.33, 2.66): seg(tw, (u0+s, 0), (u0+s, TT-1), 1.3, 3)
for n in range(5): z = n*FL; seg(tw, (u0+.6, z+.2), (u1-.7, z+1.9), .8, 4); seg(tw, (u1-.7, z+2.0), (u0+.6, z+3.6), .8, 4); seg(tw, (u0+.6, z+1.1), (u1-.7, z+2.8), .5, 4)
# entrance canopy
face([(3.2, 0, 3.45), (10.2, 0, 3.45), (10.2, -2.6, 3.45), (3.2, -2.6, 3.45)], w=1.5, over=3, wash=(INK, .1)); rect(front(-2.6), 3.2, 10.2, 3.45, 3.85, w=1.8, over=5)
for u in (3.6, 9.8): seg(front(-2.5), (u, 0), (u, 3.45), 2.2, 2)
# shadow on the ground, then people and near trees
fill([P(-0, 0), P(L, 0), P(L+3, -3.4), P(3.4, -3.4)], INK, .07)
person(6.6, -2.4); person(7.7, -2.2, -1, 1.66, c=JAC); person(12.8, -3.4, 1, bag=True); person(24.3, -2.4, -1); person(27.2, -5.6, 1, 1.68, c=JAC); person(1.2, -6.8, -1, 1.78, bag=True); person(43, -2.6, 1)
tree(19, -3.4, 5.2, 2.0, seed=3, wash=.2); tree(-5.4, 1.5, 7.4, 2.9, seed=12, wash=.2)

# setting-out lines and sizes, in violet
def far(a, b, t0, t1): lines_back.append([LineString([(a[0]+(b[0]-a[0])*t0, a[1]+(b[1]-a[1])*t0), (a[0]+(b[0]-a[0])*t1, a[1]+(b[1]-a[1])*t1)]), .8, JAC, 0])
lines_back = []
far(P(0, 0, T), P(L, 0, T), 1, 3.3); far(P(0, 0, T), P(L, 0, T), 0, -.32); far(P(0, 0, T), P(0, W, T), 1, 2.3); far(P(0, 0, T), P(0, W, T), 0, -.8)
far(P(A, V0, H), P(B, V0, H), 1, 1.28); far(P(u0, -1.1, TT), P(u1, -1.1, TT), -1.6, 5); far(P(0, 0, 0), P(0, 0, T), 1, 1.2); far(P(L, 0, 0), P(L, 0, T), 1, 1.13)
solid = unary_union([Polygon(p).buffer(0) for p, c, o in fills if o == 1])
for l in lines_back: l[0] = l[0].difference(solid); lines.append(l)
DIG = {'0': [[(.2,0),(0,.25),(0,.75),(.2,1),(.4,1),(.6,.75),(.6,.25),(.4,0),(.2,0)]], '1': [[(.1,.75),(.35,1),(.35,0)]], '2': [[(0,.8),(.15,1),(.5,1),(.6,.75),(0,0),(.6,0)]], '3': [[(0,1),(.6,1),(.25,.58),(.6,.35),(.45,0),(0,.05)]], '4': [[(.45,0),(.45,1),(0,.3),(.65,.3)]], '6': [[(.55,1),(.05,.5),(.05,.1),(.3,0),(.6,.15),(.55,.5),(.1,.5)]], '9': [[(.05,0),(.6,.6),(.55,.95),(.2,1),(0,.75),(.2,.5),(.6,.6)]], '.': [[(.1,0),(.16,.06)]], 'm': [[(0,0),(0,.6)],[(0,.45),(.25,.6),(.4,.45),(.4,0)],[(.4,.45),(.65,.6),(.8,.45),(.8,0)]], ' ': []}
def text(s, x, y, h, ex=(1, 0)):
    for ch in s:
        for st in DIG[ch]: pl([(x+(a*ex[0])*h, y-b*h+a*ex[1]*h) for a, b in st], 1.5, JAC, 4)
        d = {'.': .36, 'm': 1.1, ' ': .3}.get(ch, .88)*h; x += d*ex[0]; y += d*ex[1]
def tick(p): ln((p[0]-7, p[1]+7), (p[0]+7, p[1]-7), 1.8, JAC, 4)
a, b = P(-6.2, 0, 0), P(-6.2, 0, T); a = (a[0]+190, a[1]); b = (a[0], b[1]); ln(a, b, 1.1, JAC, 4, 14); tick(a); tick(b); text('19.6 m', a[0]+14, (a[1]+b[1])/2, 21)
a, b = P(A, -6.4), P(B, -6.4); ln(a, b, 1.1, JAC, 4, 14); tick(a); tick(b); L_ = math.dist(a, b); e = ((a[0]-b[0])/L_, (a[1]-b[1])/L_); mx, my = (a[0]*.42+b[0]*.58), (a[1]*.42+b[1]*.58); text('34 m', mx, my+34, 21, e)

# out: a slightly unsteady hand, lines joined by weight and turn
def wob(cs, w):
    o = []
    for (x0, y0), (x1, y1) in zip(cs, cs[1:]):
        n = max(1, int(math.dist((x0, y0), (x1, y1)) // 130)); amp = .5 if n > 1 else .15
        for i in range(n): t = i/n; o.append((x0+(x1-x0)*t+(random.uniform(-amp, amp) if i else 0), y0+(y1-y0)*t+(random.uniform(-amp, amp) if i else 0)))
    return o+[cs[-1]]
xs = [c[0] for p, _, _ in fills for c in p]; ys = [c[1] for p, _, _ in fills for c in p]
X0, Y0, X1, Y1 = min(xs)-90, min(ys)-110, a[0] if False else max(xs)+40, 235
X1 = max(X1, P(-6.2, 0, 0)[0]+190+130)
fmt = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def d(cs, z=False): return 'M'+' '.join(f'{fmt(x-X0)} {fmt(y-Y0)}' for x, y in cs)+('z' if z else '')
groups = {}
for g, w, c, ph in lines:
    if g.is_empty: continue
    parts = g.geoms if hasattr(g, 'geoms') else [g]
    for q in parts:
        if q.geom_type == 'LineString' and q.length > 1.2: groups.setdefault((ph, w, c), []).append(d(wob(list(q.coords), w)))
WW, HH = X1-X0, Y1-Y0
css = ''.join(f'.p{i}{{animation:k {t}s {s}s cubic-bezier(.5,.1,.2,1) backwards}}' for i, (t, s) in enumerate([(1.3, 0), (1.5, .1), (1.3, .5), (1.1, .9), (1, 1.3)]))
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(WW)} {fmt(HH)}" width="{round(WW)}" height="{round(HH)}"><style>@media(prefers-reduced-motion:no-preference){{path[class]{{stroke-dasharray:1700}}{css}.w{{animation:f 1.4s 1.1s ease-out backwards}}@keyframes k{{from{{stroke-dashoffset:1700}}}}@keyframes f{{from{{opacity:0}}}}}}</style>']
for p, c, o in fills: svg.append(f'<path d="{d(p, True)}" fill="{c}"'+(f' fill-opacity="{o}"' if o < 1 else '')+'/>')
svg.append('<g fill="none" stroke-linecap="round" stroke-linejoin="round">')
for (ph, w, c), ds in sorted(groups.items()): svg.append(f'<path class="p{ph}" stroke="{c}" stroke-width="{w}" d="{"".join(ds)}"/>')
svg.append('</g></svg>'); s = ''.join(svg)
open('public/img/drawing.svg', 'w').write(s); print(round(WW), round(HH), len(s)//1024, 'KB')
