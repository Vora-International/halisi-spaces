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
    """flat marker pen strokes, side by side, ends not lined up"""
    d = ''; y = y0 + w / 2
    while y < y1: d += f'M{n1(x0 + R.uniform(-9, 5))} {n1(y)}L{n1(x1 + R.uniform(-5, 9))} {n1(y + R.uniform(-2, 2))}'; y += w * .8
    return d
def dim(x0, y0, x1, y1, s, off=-7, size=17):
    a = math.atan2(y1 - y0, x1 - x0); d = line(x0, y0, x1, y1, over=9, twice=False)
    for x, y in ((x0, y0), (x1, y1)): d += line(x - 6, y + 6, x + 6, y - 6, over=1, twice=False)
    r = a if abs(a) < 1.6 else a - math.pi; return d, text(s, (x0 + x1) / 2 - math.sin(r) * -off * -1 * -1, (y0 + y1) / 2 + math.cos(r) * off, size, 'm', r)
class Sheet:
    def __init__(s, x, y, w, h): s.v = (x, y, w, h); s.o = []
    def pen(s, d, t=0, w=1.2, c=LEAD, op=.75): s.o.append(f'<path class="d" style="--t:{t:g}" pathLength="1" stroke="{c}" stroke-width="{w}" opacity="{op}" d="{d}"/>'); return s
    def mark(s, d, t=0, w=15, c='#b9adf3', op=.5): s.o.append(f'<path class="m" style="--t:{t:g}" stroke="{c}" stroke-width="{w}" opacity="{op}" stroke-linecap="butt" d="{d}"/>'); return s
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
c = ''.join(rect(X(u) - 5, Y(v) - 5, X(u) + 5, Y(v) + 5, over=2) for u in (25.5, 34, 42.5) for v in (11, 19)) + ''.join(rect(X(u) - 4, Y(v) - 4, X(u) + 4, Y(v) + 4, over=2) for u in (4.2, 8.5) for v in (4.3, 8.7))
s.pen(c, .55, 1.6, INK, .85)
st = ''.join(line(X(12 + i * .33), Y(3.2), X(12 + i * .33), Y(1.4), over=1, twice=False) for i in range(10)) + line(X(15.2), Y(2.3), X(12.3), Y(2.3), twice=False)
dr = line(X(4.5), Y(0), X(4.5), Y(1.9)) + arc(X(4.5), Y(0), 38, -1.57, -3.14) + line(X(8.3), Y(0), X(8.3), Y(1.9)) + arc(X(8.3), Y(0), 38, -1.57, 0)
dk = ''.join(line(X(a), Y(3), X(b), Y(3), over=2) + line(X(a), Y(2.6), X(b), Y(2.6), over=2, twice=False) for a, b in ((21,26.4),(30,35.4),(39,44.4)))
s.pen(st + dr + dk, .6, 1.3, INK, .8)
def truck(u, v): x, y = X(u), Y(v); return rect(x - 25, y, x + 25, y + 118, over=4) + rect(x - 23, y + 122, x + 23, y + 154, over=3) + line(x - 18, y + 142, x + 18, y + 142, over=0, twice=False)
s.pen(truck(32.7, 2.3) + truck(41.7, 1.6), .7, 1.2, LEAD, .75).pen(bush(1190, 300, 38) + bush(1200, 420, 30) + bush(130, 735, 34) + bush(X(19), Y(-2.4), 26), .7, 1.1, VIO, .7)
fr = ''.join(rect(X(u) - 26, Y(v) - 11, X(u) + 26, Y(v) + 11, over=3, twice=False) + arc(X(u), Y(v) + 20, 9, 0, 6.3) for u in (2.4, 6.3, 10.2) for v in (6.8, 10.8))
s.pen(fr, .75, 1, LEAD, .7)
dims(s, [(X(51), 792, X(17), 792, '34.0 m'), (X(17), 792, X(0), 792, '17.0 m'), (1242, Y(13), 1242, Y(0), '13.0 m'), (X(51) - 34, Y(27), X(51) - 34, Y(3), '24.0 m')], .7)
s.note(text('godown', X(34), Y(16.6), 34, 'm') + text('816 sq m', X(34), Y(15), 20, 'm') + text('offices', X(8.4), Y(9.4), 24, 'm') + text('stair', X(13.6), Y(4), 16, 'm') + text('loading', X(47.8), Y(.9), 20, 'm') + text('measured on site', X(29.8), Y(23.6), 21), .95)
s.pen(arc(X(29), Y(22), 60, -1.9, -3.5, 30) + line(X(30.9), Y(21.4), X(31.6), Y(20.6), over=0, twice=False), 1, 1.1, VIO, .8)
s.save('plan')
# --- 3. front elevation. 18 units a metre
K = 18; X = lambda u: 1010 - u * K; Y = lambda z: 500 - z * K; s = Sheet(0, 0, 1240, 620)
s.pen(line(20, Y(0), 1220, Y(0), over=0) + ''.join(line(60, Y(z), 1130, Y(z), over=0, twice=False) for z in (3.7, 7.4, 11.1, 14.8, 18.5)), 0, 1, LEAD, .5)
s.mark(''.join(marker(X(11.4), Y(n * 3.7 + 3.05), X(.9), Y(n * 3.7 + .95), 13) for n in range(1, 5)) + marker(X(15.2), Y(20.6), X(12), Y(.3), 13), .35, 13, '#a89af0', .5).mark(marker(X(51), Y(8.4), X(17), Y(5.3), 16), .5, 16, '#d9d4e6', .5)
o = rect(X(17), Y(T), X(0), Y(0), over=16) + rect(X(15.6), Y(T + 2.4), X(11.6), Y(0), over=16) + poly([(X(51), Y(0)), (X(51), Y(8.4)), (X(34), Y(9.8)), (X(17), Y(9.8))], False, over=14)
s.pen(o, .2, 2, INK, .85)
w = ''.join(rect(X(11.4), Y(n * 3.7 + 3.05), X(.9), Y(n * 3.7 + .95), over=4) + ''.join(line(X(u), Y(n * 3.7 + 3.05), X(u), Y(n * 3.7 + .95), over=2, twice=False) for u in np.arange(2.1, 11.2, 1.2)) for n in range(1, 5)) + ''.join(line(X(15.2), Y(z), X(12), Y(z), over=2, twice=False) for z in np.arange(1.8, 20.6, 1.88)) + ''.join(line(X(u), Y(20.6), X(u), Y(.2), over=2, twice=False) for u in (12, 13.05, 14.1, 15.2)) + rect(X(10.8), Y(3.1), X(.9), Y(0), over=4)
s.pen(w, .45, 1.2, INK, .75)
d = ''.join(rect(X(b), Y(5.2), X(a), Y(0), over=4) + ''.join(line(X(b), Y(z), X(a), Y(z), over=1, twice=False) for z in np.arange(.5, 5.1, .5)) for a, b in ((21,26.4),(30,35.4),(39,44.4))) + ''.join(line(X(u), Y(8.3), X(u), Y(5.6), over=1, twice=False) for u in np.arange(17.6, 51, .8))
s.pen(d, .6, 1.1, LEAD, .75).pen(hatch(20, Y(0) + 4, 1220, Y(0) + 26, 13), .7, 1, LEAD, .5)
s.pen(person(X(28.2), Y(0), 32) + person(X(37), Y(0), 31) + person(X(6), Y(0) + 4, 32) + person(X(-2.6), Y(0) + 5, 33), .8, 1.3, INK, .85).pen(bush(1120, 380, 56) + line(1118, 430, 1122, 500, over=0) + bush(52, 440, 34) + line(52, 470, 53, 500, over=0), .75, 1.1, VIO, .7)
dims(s, [(X(51), 566, X(17), 566, '34.0 m'), (X(17), 566, X(0), 566, '17.0 m'), (28, Y(8.4), 28, Y(0), '8.4 m')], .8)
s.note(''.join(text(f'+{z:.2f}', 1140, Y(z) + 6, 17) for z in (3.7, 7.4, 11.1, 14.8, 18.5)) + text('front', 60, 60, 34) + text('clear height, checked', 180, Y(11.6), 21), .95)
s.save('front')
# --- 4. a corner detail: the sun over Nairobi and the roller door
s = Sheet(0, 0, 560, 560); c = (280, 260)
s.pen(''.join(circ(*c, r) for r in (210, 150, 90)) + line(280, 20, 280, 510) + line(40, 260, 520, 260), 0, 1, LEAD, .6)
s.mark(arc(280, 260, 180, -2.6, -.5), .2, 26, '#cfc7f7', .7).pen(''.join(line(280 + r0 * math.cos(a), 260 + r0 * math.sin(a), 280 + 210 * math.cos(a), 260 + 210 * math.sin(a), over=2, twice=False) for a, r0 in ((i * math.pi / 18, 196 if i % 3 else 186) for i in range(36))), .3, 1.1, INK, .7)
s.pen(arc(280, 260, 206, -3.0, -.14, 150) + arc(280, 260, 206, .14, 3.0, 40) + rect(222, 236, 338, 284, over=14) + hatch(222, 236, 338, 284, 9) + circ(280 + 146, 260 - 106, 15) + ''.join(line(426 + 22 * math.cos(a), 154 + 22 * math.sin(a), 426 + 34 * math.cos(a), 154 + 34 * math.sin(a), over=0, twice=False) for a in np.arange(0, 6.2, .7)), .5, 1.6, INK, .8)
s.note(text('N', 280, 14 + 22, 26, 'm') + text('morning sun', 330, 112, 21) + text('shade the glass this side', 104, 506, 21), .8).pen(line(300, 480, 300, 300, over=0, twice=False), .9, 1.1, VIO, .8)
s.save('sun')
# --- 5. the paper: fibres and a few soft folds, and it repeats without a seam
n = 720; rng = np.random.default_rng(3); f = np.fft.fftfreq(n); fy, fx = np.meshgrid(f, f, indexing='ij'); r = np.hypot(fx, fy)
def noise(sig, ax=1., ay=1.): z = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * np.exp(-((fx * ax) ** 2 + (fy * ay) ** 2) * sig ** 2 * 20)).real; return z / z.std()
p = noise(1.) * .8 + noise(3, 1, 7) * .7 + noise(3, 7, 1) * .7 + noise(40) * 1.5
fold = np.zeros((n, n)); y, x = np.mgrid[0:n, 0:n]
for (kx, ky, ph, a) in ((1, 2, .3, 1.6), (2, -1, .71, 1.3), (1, -3, .12, 1.)): t = (kx * x / n + ky * y / n + ph + .012 * noise(60)) % 1 - .5; fold += a * (np.exp(-(t / .006) ** 2) * 1.6 - np.exp(-((t - .012) / .012) ** 2) * 1.8) * np.clip(noise(50) * .5 + .5, 0, 1)
v = (p * 1.05 + fold * 1.5); im = np.stack([236 + v * 1.06, 240 + v, 242 + v * .98], -1).clip(0, 255).astype(np.uint8)
cv2.imwrite(OUT + 'paper.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 60]); print('paper', os.path.getsize(OUT + 'paper.webp') // 1024, 'KB', im.mean((0, 1)))
