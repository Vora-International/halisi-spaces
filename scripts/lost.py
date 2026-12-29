# Draws the "page not here" picture: a big 404 set out and shaded in pencil, the same way as the name in the footer.
# Uses the hand of scripts/sheet.py. python3 scripts/lost.py font.woff2   (Architects Daughter, SIL OFL)
import re
from shapely.geometry import Polygon
from shapely.ops import unary_union
src = open('scripts/sheet.py').read()
exec(src[:src.index('# --- 1. the hero')])  # the pencil: line, inside, text, Sheet
word = src[:src.index('s = Sheet(-40, 0, 1480, 560)')]
exec('\n'.join(l for l in word.splitlines() if re.match(r'from fontTools\S* import .*(instantiate|DecomposingRecordingPen)', l)))
exec(word[word.index('B = instantiateVariableFont'):])
R.seed(5)
EM = 800; k = EM / B['head'].unitsPerEm
base, x, BOX, out = 640, 60, [], []
def joined(C):
    """the font builds a 4 from pieces that lie over each other: join them into one outline and its hole"""
    P = [Polygon(c).buffer(0) for c in C if len(c) > 2]; sign = [Polygon(c).exterior.is_ccw for c in C if len(c) > 2]; big = sign[max(range(len(P)), key=lambda i: P[i].area)]
    u = unary_union([p for p, a in zip(P, sign) if a == big]); h = [p for p, a in zip(P, sign) if a != big]
    u = u.difference(unary_union(h)) if h else u
    return [list(r.coords)[:-1] for g in getattr(u, 'geoms', [u]) for r in (g.exterior, *g.interiors) if Polygon(r).area > 400]
for ch in '404':
    g = BC[ord(ch)]; C = joined(outline(g, x, base)); xs = [p[0] for P in C for p in P]; BOX.append((min(xs), max(xs))); out.append(C); x = max(xs) + 46
ys = [p[1] for P in out[0] for p in P]; top = min(ys); L0, L1 = BOX[0][0], BOX[-1][1]
bar = sorted({round(p[1]) for P in out[0] for p in P if top + 60 < p[1] < base - 20})
s = Sheet(L0 - 100, top - 80, L1 - L0 + 200, base - top + 210)
# 1. setting out: long faint lines, past every edge
s.pen(''.join(line(L0 - 90, y, L1 + 90, y, over=0, twice=False) for y in (base, top, (base + top) / 2, bar[-1])) + ''.join(line(v, top - 70, v, base + 84, over=0, twice=False) for b in BOX for v in (*b, (b[0] + b[1]) / 2)), 0, 1, LEAD, .5)
# 2. each number: its outline pressed hard, then shaded with quick strokes
for i, C in enumerate(out):
    d = lambda a, b: math.hypot(b[0] - a[0], b[1] - a[1])
    s.pen(''.join(line(*a, *b, over=0 if d(a, b) < 60 else 11, amp=.6, twice=d(a, b) > 60) for P in C for a, b in zip(P, P[1:] + P[:1]) if d(a, b) > .5), .08 + i * .2, 2.6, INK, .92)
    s.pen(inside(C, 7.6, -.72 + R.uniform(-.05, .05)), .14 + i * .2, 1.7, INK, .72)
    s.pen(inside(C, 17, -1.04 + R.uniform(-.08, .08)), .2 + i * .2, 1.4, INK, .55)
# 3. the Halisi diamond, in the middle of the nought
m, y, r = (BOX[1][0] + BOX[1][1]) / 2, (base + top) / 2, 62
D = [(m, y - r), (m + r, y), (m, y + r), (m - r, y)]
s.pen(poly(D, over=12), .8, 2.8, VIO, .95).pen(inside([D], 5.4, -.72), .84, 1.9, VIO, .9)
# 4. sizes, and a word about it
z = base + 52; q = lambda v, w: line(v - 8, w + 8, v + 8, w - 8, over=1, twice=False)
s.pen(''.join(line(a, z, b, z, over=9, twice=False) + q(a, z) + q(b, z) for a, b in BOX) + line(L0 - 46, top, L0 - 46, base, over=9, twice=False) + ''.join(q(L0 - 46, w) for w in (top, bar[-1], base)), .9, 1.4, INK, .75)
s.note(text('not on the plan', (BOX[2][0] + BOX[2][1]) / 2, base + 104, 44, 'm', -.02), .95)
s.save('lost'); print(s.v)
# --- the sign for a space that is not free now: a board on a nail, a little crooked
EM = 356; k = EM / B['head'].unitsPerEm; out = []
for row, wd in enumerate(('not', 'now')):
    x, L = 0, []
    for ch in wd: C = joined(outline(BC[ord(ch)], x, row * 240)); L.append(C); x = max(p[0] for P in C for p in P) + 19
    w = x - 19; out += [[[(u - w / 2 + 330, v) for u, v in P] for P in C] for C in L]
W_, top_ = 660, min(p[1] for C in out for P in C for p in P); a = math.radians(-3.2); c_, q_ = math.cos(a), math.sin(a)
T = lambda u, v: (560 + (u - W_ / 2) * c_ - (v - (top_ + 240) / 2) * q_, 590 + (u - W_ / 2) * q_ + (v - (top_ + 240) / 2) * c_)
out = [[[T(*p) for p in P] for P in C] for C in out]
s = Sheet(0, 0, 1120, 1010); X0, X1, Y0, Y1 = -56, W_ + 56, top_ - 100, 240 + 88
card = [T(X0, Y0), T(X1, Y0), T(X1, Y1), T(X0, Y1)]; nail = (572, 78); eyes = [T(X0 + 110, Y0 + 40), T(X1 - 110, Y0 + 40)]
far = lambda a, b, n: line(a[0] - (b[0] - a[0]) * n, a[1] - (b[1] - a[1]) * n, b[0] + (b[0] - a[0]) * n, b[1] + (b[1] - a[1]) * n, over=0, twice=False)
s.pen(''.join(far(p, q, .13 if i % 2 == 0 else .1) for i, (p, q) in enumerate(zip(card, card[1:] + card[:1]))) + far(T(X0, 0), T(X1, 0), .1) + far(T(X0, 240), T(X1, 240), .1) + line(nail[0], 6, nail[0], 1000, over=0, twice=False), 0, 1, LEAD, .5)
s.pen(poly(card, over=13) + poly([T(X0 + 16, Y0 + 16), T(X1 - 16, Y0 + 16), T(X1 - 16, Y1 - 16), T(X0 + 16, Y1 - 16)], over=5, twice=False), .1, 2.6, INK, .92)
s.pen(''.join(line(*nail, *e, over=4) for e in eyes) + ''.join(circ(*e, 9) for e in eyes) + circ(*nail, 13), .3, 2, INK, .88).pen(inside([[(nail[0] + 13 * math.cos(t), nail[1] + 13 * math.sin(t)) for t in np.linspace(0, 6.28, 14)[:-1]]], 3.4, -.7), .35, 1.5, INK, .85)
for i, C in enumerate(out):
    d = lambda a, b: math.hypot(b[0] - a[0], b[1] - a[1])
    s.pen(''.join(line(*a, *b, over=0 if d(a, b) < 34 else 7, amp=.45, twice=d(a, b) > 34) for P in C for a, b in zip(P, P[1:] + P[:1]) if d(a, b) > .5), .4 + i * .06, 2.1, INK, .92).pen(inside(C, 6, -.72 + R.uniform(-.05, .05)) + inside(C, 14, -1.04), .44 + i * .06, 1.5, INK, .72)
low = [T(X0 + 30, Y1), T(X1 + 26, Y1), T(X1 + 26, Y1 + 34), T(X0 + 30, Y1 + 30)]; side = [T(X1, Y0 + 26), T(X1 + 26, Y0 + 30), T(X1 + 26, Y1 + 34), T(X1, Y1)]
s.pen(inside([low], 6, -.72) + inside([side], 6, -.72), .85, 1.5, INK, .5)
v = (card[2][0] - 40, card[2][1] + 84); s.note(text('ask us, we go and look', v[0], v[1], 42, 'e', -.05), .95)
s.save('sign')
