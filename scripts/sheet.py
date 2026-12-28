# Draws the architect's sheet: tracing paper, pencil lines, plans and notes. Our own drawings of our own building.
# Needs numpy, opencv, fonttools and the open font Architects Daughter (SIL OFL). python3 scripts/sheet.py font.woff2
import math, random, sys, os, numpy as np, cv2
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R = random.Random(7); OUT = 'public/img/sheet/'; os.makedirs(OUT, exist_ok=True)
F = TTFont(sys.argv[1]); GS = F.getGlyphSet(); CM = F.getBestCmap(); UPM = F['head'].unitsPerEm
INK, LEAD, VIO = '#2b2933', '#55525f', '#5a3fd0'
n1 = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def text(s, x, y, size, anchor='s', rot=0):
    k = size / UPM; w = sum(GS[CM.get(ord(c), 'space')].width for c in s) * k; x0 = {'s': 0, 'm': -w / 2, 'e': -w}[anchor]; c, q = math.cos(rot), math.sin(rot); d = ''
    for ch in s:
        g = CM.get(ord(ch), 'space'); p = SVGPathPen(GS, ntos=lambda v: str(round(v, 1)).rstrip('0').rstrip('.') if '.' in str(round(v,1)) else str(v)); j = R.uniform(-.6, .6)
        GS[g].draw(TransformPen(p, (k * c, k * q, k * q, -k * c, x + x0 * c - j * q, y + x0 * q + j * c))); d += p.getCommands(); x0 += GS[g].width * k
    return d
def line(x0, y0, x1, y1, over=8, amp=.7, twice=True):
    """a pencil line: a hair past each corner, never quite straight, often drawn twice"""
    L = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / L, (y1 - y0) / L; d = ''
    for t in range(2 if twice else 1):
        a, b = R.uniform(.2, 1) * over, R.uniform(.2, 1) * over; ax, ay, bx, by = x0 - ux * a, y0 - uy * a, x1 + ux * b, y1 + uy * b; o = R.uniform(-.8, .8) * t; k = max(1, round(L / 120)); P = []
        for i in range(k + 1): e = R.uniform(-amp, amp) + o; P.append((ax + (bx - ax) * i / k - uy * e, ay + (by - ay) * i / k + ux * e))
        d += f'M{n1(P[0][0])} {n1(P[0][1])}'
        for i in range(1, len(P)):
            mx, my = (P[i-1][0] + P[i][0]) / 2 - uy * R.uniform(-amp, amp), (P[i-1][1] + P[i][1]) / 2 + ux * R.uniform(-amp, amp); d += f'Q{n1(mx)} {n1(my)} {n1(P[i][0])} {n1(P[i][1])}'
    return d
def poly(pts, close=True, **k): return ''.join(line(*pts[i], *pts[(i + 1) % len(pts)], **k) for i in range(len(pts) - (0 if close else 1)))
def rect(x0, y0, x1, y1, **k): return poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], **k)
def arc(cx, cy, r, a0, a1, ry=None):
    m = max(3, int(abs(a1 - a0) / .35)); P = [(cx + r * (1 + R.uniform(-.008, .008)) * math.cos(a0 + (a1 - a0) * i / m), cy + (ry or r) * (1 + R.uniform(-.008, .008)) * math.sin(a0 + (a1 - a0) * i / m)) for i in range(m + 1)]; d = f'M{n1(P[0][0])} {n1(P[0][1])}'
    for i in range(1, m): d += f'Q{n1(P[i][0])} {n1(P[i][1])} {n1((P[i][0] + P[i+1][0]) / 2)} {n1((P[i][1] + P[i+1][1]) / 2)}'
    return d + f'L{n1(P[-1][0])} {n1(P[-1][1])}'
def circ(cx, cy, r): return arc(cx, cy, r, -.4, 6.4) + arc(cx + .6, cy - .4, r * 1.01, 1.2, 7.7)
def hatch(x0, y0, x1, y1, step=7):
    d = ''; s = x0 - (y1 - y0)
    while s < x1:
        ax, ay, bx, by = s, y1, s + (y1 - y0), y0
        if ax < x0: ay -= x0 - ax; ax = x0
        if bx > x1: by += bx - x1; bx = x1
        if bx > ax + 2: d += line(ax, ay, bx, by, over=1.5, amp=.4, twice=False)
        s += step * R.uniform(.7, 1.3)
    return d
def marker(x0, y0, x1, y1, w=15):
    """a wash of colour with a slightly uneven edge, laid down twice in places"""
    def blob(x0, y0, x1, y1):
        P = []; n = lambda a, b: max(2, int(abs(b - a) / 60)); e = lambda: R.uniform(-1.6, 1.6)
        for (ax, ay), (bx, by) in (((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))):
            m = n(ax + ay, bx + by); P += [(ax + (bx - ax) * i / m + e(), ay + (by - ay) * i / m + e()) for i in range(m)]
        return 'M' + 'L'.join(f'{n1(x)} {n1(y)}' for x, y in P) + 'Z'
    k = R.uniform(.35, .6); return 'W' + blob(x0, y0, x1, y1) + blob(x0 + 3, y0 + (y1 - y0) * k, x1 - 3, y1 - 2)
def dim(x0, y0, x1, y1, s, off=-7, size=17):
    a = math.atan2(y1 - y0, x1 - x0); d = line(x0, y0, x1, y1, over=9, twice=False)
    for x, y in ((x0, y0), (x1, y1)): d += line(x - 6, y + 6, x + 6, y - 6, over=1, twice=False)
    r = a if abs(a) < 1.6 else a - math.pi; return d, text(s, (x0 + x1) / 2 - math.sin(r) * -off * -1 * -1, (y0 + y1) / 2 + math.cos(r) * off, size, 'm', r)
class Sheet:
    def __init__(s, x, y, w, h): s.v = (x, y, w, h); s.o = []
    def pen(s, d, t=0, w=1.2, c=LEAD, op=.75): s.o.append(f'<path class="d" style="--t:{t:g}" pathLength="1" stroke="{c}" stroke-width="{w}" opacity="{op}" d="{d}"/>'); return s
    def mark(s, d, t=0, w=15, c='#b9adf3', op=.5):
        if d[0] == 'W': s.o.append(f'<path class="m" style="--t:{t:g}" stroke="none" fill="{c}" opacity="{op}" d="{d.replace("W", "")}"/>'); return s
        s.o.append(f'<path class="m" style="--t:{t:g}" stroke="{c}" stroke-width="{w}" opacity="{op}" stroke-linecap="butt" d="{d}"/>'); return s
    def note(s, d, t=0, c=INK, op=.85): s.o.append(f'<path class="n" style="--t:{t:g}" fill="{c}" stroke="none" opacity="{op}" d="{d}"/>'); return s
    def save(s, name): open(OUT + name + '.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(n1(v) for v in s.v)}" fill="none" stroke-linecap="round" stroke-linejoin="round">' + ''.join(s.o) + '</svg>'); print(name, os.path.getsize(OUT + name + '.svg') // 1024, 'KB')
def dims(sh, l, t):
    a, b = '', ''
    for q in l: d, x = dim(*q); a += d; b += x
    sh.pen(a, t, 1, INK, .7).note(b, t + .5)
def person(x, y, h):
    s = h / 100; d = circ(x, y - 92 * s, 7 * s)
    for P in ([(-9,-80),(-12,-46),(-8,-44),(-6,0)], [(9,-80),(13,-46),(8,-44),(7,0)], [(0,-46),(1,-2)], [(-9,-81),(9,-81)]): d += ''.join(line(x + a[0] * s, y + a[1] * s, x + b[0] * s, y + b[1] * s, over=1, amp=.5, twice=False) for a, b in zip(P, P[1:]))
    return d
def bush(x, y, r):
    d = '';
    for k in range(3):
        m = 13; a0 = R.uniform(0, 6); P = [(x + r * R.uniform(.82, 1.08) * math.cos(a0 + 6.6 * i / m), y + r * R.uniform(.82, 1.08) * math.sin(a0 + 6.6 * i / m)) for i in range(m)]
        d += f'M{n1(P[0][0])} {n1(P[0][1])}' + ''.join(f'A{n1(r*.3)} {n1(r*.3)} 0 0 1 {n1(q[0])} {n1(q[1])}' for q in P[1:])
    return d
def smooth(P, close=True, times=2):
    d = ''
    for _ in range(times):
        Q = [(x + R.uniform(-.9, .9), y + R.uniform(-.9, .9)) for x, y in P]; n = len(Q); g = lambda i: Q[i % n] if close else Q[max(0, min(n - 1, i))]
        d += f'M{n1(Q[0][0])} {n1(Q[0][1])}'
        for i in range(n if close else n - 1):
            a, b, c, e = g(i - 1), g(i), g(i + 1), g(i + 2); d += f'C{n1(b[0]+(c[0]-a[0])/6)} {n1(b[1]+(c[1]-a[1])/6)} {n1(c[0]-(e[0]-b[0])/6)} {n1(c[1]-(e[1]-b[1])/6)} {n1(c[0])} {n1(c[1])}'
    return d
MAN = [(0,-100),(5,-97),(6,-91),(3.500,-86),(4,-83),(12,-80),(15,-66),(16,-50),(14,-46),(12,-50),(10.500,-66),(10,-46),(9,-24),(9,-3),(13,0),(4,0),(3,-22),(0,-42),(-3,-22),(-4,0),(-13,0),(-9,-3),(-9,-24),(-10,-46),(-10.500,-66),(-12,-50),(-14,-46),(-16,-50),(-15,-66),(-12,-80),(-4,-83),(-3.500,-86),(-6,-91),(-5,-97)]
WALK = [(1,-100),(6,-97),(7,-91),(4,-86),(5,-82),(10,-76),(13,-62),(19,-52),(17,-49),(10,-56),(9,-46),(13,-26),(19,-6),(24,-3),(15,0),(7,-22),(1,-40),(-6,-20),(-15,-4),(-14,0),(-22,-4),(-14,-24),(-9,-46),(-9,-62),(-15,-50),(-18,-52),(-13,-70),(-8,-80),(-3,-84),(-4,-90),(-3,-97)]
def inside(C, step, ang):
    """close strokes that stop at the edge of the shape, a hair over or short, like a hand does"""
    c, q = math.cos(ang), math.sin(ang); T = [[(x * c + y * q, -x * q + y * c) for x, y in P] for P in C]; ys = [y for P in T for _, y in P]; d = ''; y = min(ys) + step / 2
    while y < max(ys):
        X = sorted(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]) for P in T for a, b in zip(P, P[1:] + P[:1]) if (a[1] <= y) != (b[1] <= y))
        for a, b in zip(X[::2], X[1::2]):
            if b - a > 3:
                e, f, g = R.uniform(-3, 2), R.uniform(-2, 3), R.uniform(-1.6, 1.6); a -= e; b += f
                d += f'M{n1(a*c-y*q)} {n1(a*q+y*c)}L{n1(b*c-(y+g)*q)} {n1(b*q+(y+g)*c)}'
        y += step * R.uniform(.7, 1.35)
    return d
def tone(*Q, step=6, ang=-.7): return ''.join(inside([list(q)], step, ang + R.uniform(-.06, .06)) for q in Q)
def human(x, y, h, w=MAN, f=1): return smooth([(x + a * h / 100 * f, y + b * h / 100) for a, b in w])
def scrib(x0, y, x1, amp=2.4): return smooth([(x0 + (x1 - x0) * i / 14, y + R.uniform(-amp, amp)) for i in range(15)], False, 1)
def oval(x, y, a, b): return arc(x, y, a, -.3, 6.3, b)
def wc(x, y, k=1, f=1):
    """a toilet from above: the cistern on the wall, the seat in front. f=-1 turns it round"""
    return rect(x - 9*k, y, x + 9*k, y + 6*k*f, over=1, twice=False) + oval(x, y + 15*k*f, 7*k, 9*k) + oval(x, y + 15.5*k*f, 4.6*k, 6.2*k)
def basin(x, y, k=1): return rect(x - 9*k, y, x + 9*k, y + 11*k, over=1, twice=False) + oval(x, y + 6*k, 6*k, 3.6*k) + circ(x, y + 2*k, .8*k)
def chair(x, y, r=4.5): return arc(x, y, r, 0, 6.3)
def table(x0, y0, x1, y1): return rect(x0, y0, x1, y1, over=2, twice=False)
# --- 1. the hero: how the picture was set out, in the camera of the real building
TH = math.radians(31)
def P(u, v, z): f = 35 + u * math.sin(TH) + v * math.cos(TH); return (-(u * math.cos(TH) - v * math.sin(TH)) * 1420 / f + 1119.03, -(z - 2.4) * 1420 / f + 807.83)
L = lambda a, b, **k: line(*P(*a), *P(*b), **k)
T = 19.6; s = Sheet(-120, -60, 1920, 1160)
g = ''.join(L((-9, 0, z), (58, 0, z), over=0, twice=False) for z in (0, 3.7, 7.4, 11.1, 14.8, 18.5, T)) + ''.join(L((0, -6, z), (0, 34, z), over=0, twice=False) for z in (0, 7.4, 14.8, T)) + ''.join(L((u, 0, -1.6), (u, 0, T + 4), over=0, twice=False) for u in (0, 11.6, 15.6, 17, 51)) + L((0, 13, -.5), (0, 13, T + 3), over=0, twice=False)
s.pen(g, 0, .9, LEAD, .5)
o = poly([P(0,0,0),P(17,0,0),P(17,0,T),P(0,0,T)], over=22) + poly([P(0,0,0),P(0,13,0),P(0,13,T),P(0,0,T)], over=22) + poly([P(11.6,-1.1,0),P(15.6,-1.1,0),P(15.6,-1.1,T+2.4),P(11.6,-1.1,T+2.4)], over=18) + L((11.6,-1.1,T+2.4),(11.6,1,T+2.4))
s.pen(o, .15, 2, INK, .8)
w = ''
for n in range(1, 5):
    z = n * 3.7; w += poly([P(.9,0,z+.95),P(11.6,0,z+.95),P(11.6,0,z+3.05),P(.9,0,z+3.05)], twice=False) + poly([P(0,.9,z+.95),P(0,12.1,z+.95),P(0,12.1,z+3.05),P(0,.9,z+3.05)], twice=False)
    w += ''.join(L((u, 0, z + .95), (u, 0, z + 3.05), over=2, twice=False) for u in np.arange(2.2, 11.5, 1.3)) + ''.join(L((0, v, z + .95), (0, v, z + 3.05), over=2, twice=False) for v in np.arange(2.2, 12, 1.25))
s.pen(w, .4, 1.3, INK, .7)
sh = [[P(0,0,0),P(0,13,0),P(0,13,T),P(0,0,T)]]
s.pen(tone(*sh, step=11, ang=-1.0), .45, 1, INK, .4).pen(''.join(tone([P(.9,0,n*3.7+.95),P(11.6,0,n*3.7+.95),P(11.6,0,n*3.7+3.05),P(.9,0,n*3.7+3.05)], [P(0,.9,n*3.7+.95),P(0,12.1,n*3.7+.95),P(0,12.1,n*3.7+3.05),P(0,.9,n*3.7+3.05)], step=5, ang=-.85) for n in range(1, 5)) + tone([P(15.6,-1.1,0),P(17,0,0),P(17,0,T),P(15.6,-1.1,T)], step=5, ang=-1.2), .5, 1.1, INK, .55)
gd = poly([P(17,3,0),P(51,3,0),P(51,3,8.4),P(17,3,8.4)], over=20) + L((17,3,8.4),(17,15,11.6)) + L((51,3,8.4),(51,15,11.6)) + L((17,15,11.6),(51,15,11.6))
for a, b in ((21,26.4),(30,35.4),(39,44.4)): gd += poly([P(a,3,0),P(b,3,0),P(b,3,5.2),P(a,3,5.2)], twice=False) + ''.join(L((a,3,z),(b,3,z), over=1, twice=False) for z in np.arange(.6, 5.2, .75))
s.pen(gd, .55, 1.6, INK, .7)
def N(u, v, z, t, dx=0, dy=0, size=23, a='s'): x, y = P(u, v, z); return text(t, x + dx, y + dy, size, a)
s.note(''.join(N(0, 13, n * 3.7, f'+{n*3.7:.2f}', 86, 6, 21) for n in range(1, 6)) + N(-6.4, 0, 15.6, 'north light', 0, 0, 27), .9)
x, y = P(33, 3, 17); q = P(33, -1, 5.6); s.pen(''.join(line(*P(0, 13, n * 3.7), P(0, 13, n * 3.7)[0] + 78, P(0, 13, n * 3.7)[1], over=3, twice=False) for n in range(1, 6)), .8, 1.1, INK, .7)
s.save('hero')
# --- 2. ground floor plan of the same building. 20 units a metre
K = 20; X = lambda u: 1105 - u * K; Y = lambda v: 640 - v * K
s = Sheet(0, 0, 1260, 830)
def wall(u0, v0, u1, v1, t=.35):
    a = rect(X(max(u0,u1) + (t/2 if u0 == u1 else 0)), Y(max(v0,v1) + (t/2 if v0 == v1 else 0)), X(min(u0,u1) - (t/2 if u0 == u1 else 0)), Y(min(v0,v1) - (t/2 if v0 == v1 else 0)), over=5); return a
grid = ''; bub = ''; lab = ''
for i, u in enumerate((0, 8.5, 17, 25.5, 34, 42.5, 51)): grid += line(X(u), 62, X(u), 760, over=0, twice=False); bub += circ(X(u), 44, 17); lab += text(str(7 - i), X(u), 51, 20, 'm')
for v, t in ((0, 'A'), (13, 'B'), (27, 'C')): grid += line(52, Y(v), 1230, Y(v), over=0, twice=False); bub += circ(33, Y(v), 17); lab += text(t, 33, Y(v) + 7, 20, 'm')
s.pen(grid, 0, .8, LEAD, .45).pen(bub, .1, 1.1, INK, .7).note(lab, .2)
s.mark(marker(X(16.6), Y(12.6), X(.4), Y(.4)), .3).mark(marker(X(50.5), Y(3), X(17.5), Y(-1.4)), .45, 15, '#d9d4e6', .55)
W = ''.join(wall(*q) for q in ((0,0,0,13),(0,13,17,13),(17,3,17,27),(17,27,51,27),(51,3,51,27),(0,0,4.5,0),(8.3,0,11.6,0),(15.6,0,17,0),(17,0,17,3),(11.6,-1.1,11.6,3.4),(15.6,-1.1,15.6,3.4),(11.6,3.4,15.6,3.4),(17,3,21,3),(26.4,3,30,3),(35.4,3,39,3),(44.4,3,51,3)))
s.pen(W, .25, 1.9, INK, .85)
s.pen(hatch(X(51.2), Y(27.2), X(16.8), Y(26.8), 5) + hatch(X(17.2), Y(27), X(16.8), Y(3), 5) + hatch(X(51.2), Y(27), X(50.8), Y(3), 5) + hatch(X(17), Y(13.2), X(0), Y(12.8), 5) + hatch(X(.2), Y(13), X(-.2), Y(0), 5), .5, 1, INK, .7)
c = ''.join(rect(X(u) - 5, Y(v) - 5, X(u) + 5, Y(v) + 5, over=2) for u in (25.5, 34, 42.5) for v in (11, 19))
s.pen(c, .4, 1.6, INK, .85)
# inner walls: toilets, kitchen, meeting room, and a small room in the godown
iw = rect(767, 382, 866, 490, over=3) + line(816, 382, 816, 490, over=2) + poly([(866, 490), (866, 566)], False, over=2) + rect(1004, 382, 1103, 490, over=3) + rect(87, 484, 204, 578, over=3) + line(140, 484, 140, 578, over=2)
sw = arc(806, 490, 26, 3.14, 4.71) + line(806, 490, 806, 464, over=0) + arc(856, 490, 26, 3.14, 4.71) + line(856, 490, 856, 464, over=0) + arc(1014, 490, 28, 0, 1.57) + line(1014, 490, 1014, 518, over=0) + arc(130, 484, 24, 3.14, 4.71) + line(130, 484, 130, 460, over=0) + arc(194, 484, 26, 3.14, 4.71) + line(194, 484, 194, 458, over=0)
s.pen(iw, .45, 1.5, INK, .85).pen(sw, .5, 1, INK, .7)
wet = wc(781, 383) + basin(803, 384) + wc(831, 383) + basin(853, 384) + wc(102, 577, 1, -1) + basin(126, 563) + rect(768, 552, 852, 566, over=1, twice=False) + rect(778, 555, 794, 563, over=0, twice=False) + ''.join(circ(812 + a, 556 + b, 2) for a in (0, 9) for b in (0, 6)) + oval(808, 526, 14, 9) + ''.join(chair(808 + 21 * math.cos(q), 526 + 16 * math.sin(q), 4) for q in (0, 1.57, 3.14))
s.pen(wet, .6, 1, INK, .8)
fu = table(1026, 408, 1082, 462) + ''.join(chair(x, y) for x in (1038, 1054, 1070) for y in (400, 470)) + chair(1018, 435) + chair(1090, 435) + ''.join(table(x, y, x + 46, y + 17) + table(x, y + 17, x + 46, y + 34) + rect(x + 16, y + 4, x + 30, y + 8, over=0, twice=False) + rect(x + 16, y + 26, x + 30, y + 30, over=0, twice=False) + chair(x + 23, y - 7) + chair(x + 23, y + 41) for x in (881, 944) for y in (402, 468)) + arc(1000, 596, 32, 3.3, 5.9, 22) + arc(1000, 596, 22, 3.3, 5.9, 14) + chair(1000, 594) + rect(1050, 612, 1094, 630, over=2, twice=False) + rect(1052, 625, 1092, 632, over=1, twice=False) + rect(150, 520, 188, 538, over=1, twice=False) + chair(169, 548)
s.pen(fu, .65, 1, LEAD, .85)
rk = ''
for y in (112, 176, 306, 340):
    rk += rect(122, y, 716, y + 26, over=3, twice=False) + ''.join(line(122 + 594 * i / 11, y, 122 + 594 * i / 11, y + 26, over=0, twice=False) for i in range(1, 11))
    for i in range(11):
        if R.random() < .72: x = 122 + 54 * i; rk += rect(x + 7, y + 5, x + 46, y + 21, over=0, twice=False) + line(x + 7, y + 5, x + 46, y + 21, over=0, twice=False)
rk += ''.join(rect(x, y, x + 24, y + 20, over=1, twice=False) + line(x + 8, y, x + 8, y + 20, over=0, twice=False) + line(x + 16, y, x + 16, y + 20, over=0, twice=False) for x, y in ((268, 540), (298, 540), (298, 514), (640, 540), (670, 540), (700, 540), (686, 514)))
fk = rect(520, 508, 556, 532, over=1) + line(556, 513, 580, 513, over=0) + line(556, 527, 580, 527, over=0) + circ(536, 520, 6) + rect(526, 511, 548, 529, over=0, twice=False)
s.pen(rk, .7, .9, LEAD, .75).pen(fk, .75, 1.3, VIO, .9)
st = ''.join(line(X(12 + i * .33), Y(3.2), X(12 + i * .33), Y(1.4), over=1, twice=False) for i in range(10)) + line(X(15.2), Y(2.3), X(12.3), Y(2.3), twice=False)
dr = line(X(4.5), Y(0), X(4.5), Y(1.9)) + arc(X(4.5), Y(0), 38, -1.57, -3.14) + line(X(8.3), Y(0), X(8.3), Y(1.9)) + arc(X(8.3), Y(0), 38, -1.57, 0)
dk = ''.join(line(X(a), Y(3), X(b), Y(3), over=2) + line(X(a), Y(2.6), X(b), Y(2.6), over=2, twice=False) for a, b in ((21,26.4),(30,35.4),(39,44.4)))
s.pen(st + dr + dk, .6, 1.3, INK, .8)
def truck(u, v): x, y = X(u), Y(v); return rect(x - 25, y, x + 25, y + 118, over=4) + rect(x - 23, y + 122, x + 23, y + 154, over=3) + line(x - 18, y + 142, x + 18, y + 142, over=0, twice=False)
s.pen(truck(32.7, 2.3) + truck(41.7, 1.6), .7, 1.2, LEAD, .75).pen(bush(1190, 300, 38) + bush(1200, 420, 30) + bush(130, 735, 34) + bush(X(19), Y(-2.4), 26), .7, 1.1, VIO, .7)
# the toilet, drawn again larger
s.pen(circ(900, 214, 104) + line(835, 296, 800, 372, over=0, twice=False), .8, 1.2, VIO, .85).pen(rect(832, 142, 968, 290, over=9) + wc(864, 144, 2.1) + basin(930, 146, 2.1) + arc(958, 290, 58, 3.14, 4.71) + line(958, 290, 958, 232, over=0) + line(842, 214, 842, 262, over=1), .85, 1.4, INK, .85)
dims(s, [(X(51), 792, X(17), 792, '34.0 m'), (X(17), 792, X(0), 792, '17.0 m'), (1242, Y(13), 1242, Y(0), '13.0 m'), (X(51) - 24, Y(27), X(51) - 24, Y(3), ' ')], .7)
s.note(text('godown, 816 sq m', 425, 452, 30, 'm') + text('24.0 m', 78, 322, 17, 'm', -math.pi / 2) + text('racks', 340, 266, 21, 'm') + text('open floor', 935, 552, 18, 'm') + text('meeting', 1054, 440, 15, 'm') + text('kitchen', 806, 505, 13, 'm') + text('up', 833, 682, 15, 'm') + text('loading', 162, 616, 20, 'm') + text('toilets, clean', 1018, 170, 23) + text('water running', 1018, 200, 23), .9)
s.save('plan')
# --- 4. a corner detail: the sun over Nairobi and the roller door
s = Sheet(0, 0, 560, 560); c = (280, 260)
s.pen(''.join(circ(*c, r) for r in (210, 150, 90)) + line(280, 20, 280, 510) + line(40, 260, 520, 260), 0, 1, LEAD, .6)
s.mark(arc(280, 260, 180, -2.6, -.5), .2, 26, '#cfc7f7', .7).pen(''.join(line(280 + r0 * math.cos(a), 260 + r0 * math.sin(a), 280 + 210 * math.cos(a), 260 + 210 * math.sin(a), over=2, twice=False) for a, r0 in ((i * math.pi / 18, 196 if i % 3 else 186) for i in range(36))), .3, 1.1, INK, .7)
s.pen(arc(280, 260, 206, -3.0, -.14, 150) + arc(280, 260, 206, .14, 3.0, 40) + rect(222, 236, 338, 284, over=14) + hatch(222, 236, 338, 284, 9) + circ(280 + 146, 260 - 106, 15) + ''.join(line(426 + 22 * math.cos(a), 154 + 22 * math.sin(a), 426 + 34 * math.cos(a), 154 + 34 * math.sin(a), over=0, twice=False) for a in np.arange(0, 6.2, .7)), .5, 1.6, INK, .8)
s.note(text('N', 280, 14 + 22, 26, 'm') + text('morning sun', 330, 112, 21) + text('shade the glass this side', 104, 506, 21), .8).pen(line(300, 480, 300, 300, over=0, twice=False), .9, 1.1, VIO, .8)
s.save('sun')
# --- 5 to 8. small sheets for "How we do it"
# --- 9. the name, lettered the way an architect letters a sheet: guide lines, outlines, close hatching, sizes
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
B = instantiateVariableFont(TTFont('public/fonts/schibsted.woff2'), {'wght': 700}); BG = B.getGlyphSet(); BC = B.getBestCmap(); k = 520 / B['head'].unitsPerEm
def outline(g, x, y):
    """the letter as closed runs of points"""
    p = DecomposingRecordingPen(BG); BG[g].draw(p); C, cur = [], None; at = lambda q: (x + q[0] * k, y - q[1] * k)
    for op, a in p.value:
        if op == 'moveTo': cur = [at(a[0])]; C.append(cur)
        elif op == 'lineTo': cur.append(at(a[0]))
        elif op in ('curveTo', 'qCurveTo'):
            P = [cur[-1]] + [at(q) for q in a]
            if op == 'qCurveTo':
                Q = [P[0]]
                for i in range(1, len(P) - 2): Q += [P[i], ((P[i][0] + P[i+1][0]) / 2, (P[i][1] + P[i+1][1]) / 2)]
                Q += P[-2:]; seg = [Q[i:i+3] for i in range(0, len(Q) - 1, 2)]
            else: seg = [P]
            for S in seg:
                for t in np.linspace(0, 1, 9)[1:]:
                    W = S
                    while len(W) > 1: W = [((1-t)*u[0] + t*v[0], (1-t)*u[1] + t*v[1]) for u, v in zip(W, W[1:])]
                    cur.append(W[0])
    return C
s = Sheet(-40, 0, 1480, 560); base, x = 440, 30; BOX = []; out = []; dots = []
for ch in 'halisi':
    g = BC[ord('ı' if ch == 'i' else ch)]; C = outline(g, x, base); xs = [p[0] for P in C for p in P]; BOX.append((min(xs), max(xs))); out.append(C)
    if ch == 'i': m = (min(xs) + max(xs)) / 2; dots.append([(m, base - 398), (m + 50, base - 348), (m, base - 298), (m - 50, base - 348)])
    x += BG[g].width * k + 14
xh = base - 278; asc = base - 384; L0, L1 = BOX[0][0], BOX[-1][1]
s.pen(''.join(line(-30, y, 1430, y, over=0, twice=False) for y in (base, xh, asc)) + ''.join(line(v, 24, v, 520, over=0, twice=False) for b in BOX for v in b), 0, .9, LEAD, .5)
for i, C in enumerate(out):
    s.pen(''.join(''.join(line(*a, *b, over=0 if math.hypot(b[0]-a[0], b[1]-a[1]) < 40 else 7, amp=.5, twice=math.hypot(b[0]-a[0], b[1]-a[1]) > 40) for a, b in zip(P, P[1:] + P[:1]) if math.hypot(b[0]-a[0], b[1]-a[1]) > .5) for P in C), .1 + i * .1, 2, INK, .9)
    s.pen(inside(C, 6.6, -.72 + R.uniform(-.05, .05)), .15 + i * .1, 1.5, INK, .75)
    s.pen(inside(C, 15, -1.02 + R.uniform(-.08, .08)), .3 + i * .1, 1.2, INK, .55)
s.pen(''.join(poly(D, over=9) for D in dots), .7, 2.2, VIO, .95).pen(''.join(inside([D], 5, -.72) for D in dots), .75, 1.7, VIO, .9)
sz = ''; nb = ''
for (a, b), t, y in ((BOX[0], '1 : 1', base + 48), (BOX[1], '', base + 48), ((BOX[3][0], BOX[5][1]), '', base + 48)):
    sz += line(a, y, b, y, over=8, twice=False) + ''.join(line(v - 7, y + 7, v + 7, y - 7, over=1, twice=False) for v in (a, b))
sz += line(L0 - 34, asc, L0 - 34, base, over=8, twice=False) + ''.join(line(L0 - 41, y + 7, L0 - 27, y - 7, over=1, twice=False) for y in (asc, xh, base)) + arc(BOX[0][0] + 100, base - 120, 62, -1.57, 0) + arc(BOX[4][0], xh, 46, 3.14, 4.71)
s.pen(sz, .85, 1.2, INK, .75); s.note(text('genuine, in Swahili', (BOX[3][0] + BOX[5][1]) / 2, base + 88, 34, 'm'), .95); s.save('word')
# --- the paper: fibres, fine grain and a few soft folds. The grain keeps the picture from breaking into squares
n = 640; rng = np.random.default_rng(3); f = np.fft.fftfreq(n); fy, fx = np.meshgrid(f, f, indexing='ij')
def noise(sig, ax=1., ay=1.): z = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * np.exp(-((fx * ax) ** 2 + (fy * ay) ** 2) * sig ** 2 * 20)).real; return z / z.std()
p = noise(.35) * 1.5 + noise(1.2, 1, 6) * .9 + noise(1.2, 6, 1) * .9 + noise(46) * .55
v = p.clip(-6, 6); im = np.stack([236 + v * 1.05, 240 + v, 242 + v * .98], -1).clip(0, 255).astype(np.uint8)
cv2.imwrite(OUT + 'paper.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 88]); print('paper', os.path.getsize(OUT + 'paper.webp') // 1024, 'KB')
