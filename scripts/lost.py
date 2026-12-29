# Draws the two pages that say no, the way an architect would:
#   lost  the 404 as a floor plan. Each number is a building with walls, doors, stairs and desks. In the court of the
#         nought, dashed, stands what was taken down: on a drawing, dashed lines are what is no longer there
#   sign  the front of a shop with its shutter down, and a board that says "not now"
# Uses the hand of scripts/sheet.py. python3 scripts/lost.py font.woff2   (Architects Daughter, SIL OFL)
import re
from shapely.geometry import Polygon, box, LineString
from shapely.ops import unary_union
src = open('scripts/sheet.py').read()
exec(src[:src.index('# --- 1. the hero')])  # the pencil: line, inside, text, Sheet
word = src[:src.index('s = Sheet(-40, 0, 1480, 560)')]
exec('\n'.join(l for l in word.splitlines() if re.match(r'from fontTools\S* import .*(instantiate|DecomposingRecordingPen)', l)))
exec(word[word.index('B = instantiateVariableFont'):])
R.seed(5)
def rings(g): return [list(r.coords)[:-1] for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 1 for r in (q.exterior, *q.interiors)]
def edges(g, over=9, twice=True, amp=.6): return ''.join(poly(r, over=over, twice=twice, amp=amp) for r in rings(g))
def dash(P, on=15, off=10):
    d = ''; L = LineString(P + P[:1]); t = 0
    while t < L.length: a, b = L.interpolate(t), L.interpolate(min(L.length, t + on)); d += line(a.x, a.y, b.x, b.y, over=1, amp=.4, twice=False); t += on + off
    return d
seg = lambda *p, **k: line(*p, **{'over': 3, 'twice': False, 'amp': .4, **k})
# ---------- the plan ----------
T = 170; H = 800; W = 520; w = 15   # a wing is 170 wide, a number 800 by 520, an outer wall 15
def four(x): return unary_union([box(x, 0, x + T, 520), box(x, 520 - T, x + W, 520), box(x + 290, 0, x + 290 + T, H)])
def zero(x): return box(x, 0, x + W, H).difference(box(x + T, T, x + W - T, H - T))
X = (0, 610, 1220); B4 = [four(X[0]), zero(X[1]), four(X[2])]
# openings in the outer walls: doors and windows. (x0, y0, x1, y1)
a, z, c = X
DOORS = [box(a + 345, H - 20, a + 405, H + 5), box(z + 226, H - 20, z + 294, H + 5), box(z + 226, H - T - 5, z + 294, H - T + 20), box(c + 345, H - 20, c + 405, H + 5), box(z + 226, T - 20, z + 294, T + 5)]
WIN = [box(a - 5, y, a + 20, y + 84) for y in (60, 190, 390)] + [box(a + T - 20, y, a + T + 5, y + 84) for y in (60, 190)] + [box(a + 285, y, a + 310, y + 84) for y in (50, 190, 600)] + [box(a + 290 + T - 20, y, a + 290 + T + 5, y + 84) for y in (50, 200, 620)] + \
      [box(z - 5, y, z + 20, y + 100) for y in (90, 250, 410, 570)] + [box(z + W - 20, y, z + W + 5, y + 100) for y in (90, 250, 410, 570)] + [box(z + T - 20, y, z + T + 5, y + 110) for y in (230, 430)] + [box(z + W - T - 5, y, z + W - T + 20, y + 110) for y in (230, 430)] + [box(z + x, -5, z + x + 100, 20) for x in (60, 210, 360)]
WIN += [box(*[v + (c if i % 2 == 0 else 0) for i, v in enumerate(q.bounds)]) for q in WIN[:11]]
walls = [g.difference(g.buffer(-w, join_style=2)).difference(unary_union(DOORS + WIN)) for g in B4]
# inner walls, 8 thick, with the gaps where people walk through
def inner(x0, y0, x1, y1, gap=None):
    q = box(min(x0, x1) - (4 if x0 == x1 else 0), min(y0, y1) - (4 if y0 == y1 else 0), max(x0, x1) + (4 if x0 == x1 else 0), max(y0, y1) + (4 if y0 == y1 else 0))
    if gap: g0, g1 = gap; q = q.difference(box(g0, y0 - 9, g1, y1 + 9) if y0 == y1 else box(x0 - 9, g0, x1 + 9, g1))
    return q
IN = []
for x in (a, c): IN += [inner(x, 170, x + T, 170, (x + 100, x + 146)), inner(x, 350, x + T, 350, (x + 24, x + 70)), inner(x + 290, 170, x + 460, 170, (x + 390, x + 436)), inner(x + 290, 520, x + 460, 520, (x + 314, x + 360)), inner(x + 170, 350, x + 170, 520, (400, 452))]
IN += [inner(z, T, z + T, T, (z + 100, z + 146)), inner(z + W - T, T, z + W, T, (z + W - 146, z + W - 100)), inner(z, H - T, z + T, H - T, (z + 100, z + 146)), inner(z + W - T, H - T, z + W, H - T, (z + W - 146, z + W - 100)), inner(z, 400, z + T, 400, (z + 24, z + 70)), inner(z + 200, 0, z + 200, T, (60, 112)), inner(z + W - T, 330, z + W, 330, (z + W - 70, z + W - 24))]
IN = [q.intersection(unary_union(B4)) for q in IN]
s = Sheet(-150, -140, 2040, 1100)
# 1. the grid of the building: long thin lines, a number at each end
gx = [a + T / 2, a + 375, z + T / 2, z + W - T / 2, c + T / 2, c + 375]; gy = [T / 2, 435, H - T / 2]
s.pen(''.join(seg(x, -76, x, H + 62, over=0) for x in gx) + ''.join(seg(-84, y, X[2] + W + 70, y, over=0) for y in gy), 0, .9, LEAD, .42)
s.pen(''.join(circ(x, -100, 23) for x in gx) + ''.join(circ(-108, y, 23) for y in gy), .04, 1.4, INK, .75)
s.note(''.join(text(str(i + 1), x, -90, 28, 'm') for i, x in enumerate(gx)) + ''.join(text(t, -108, y + 10, 28, 'm') for t, y in zip('ABC', gy)), .3)
# 2. a wash of colour on the floors, so the numbers can be read from across the room
s.o.append(''.join(f'<path class="m" style="--t:{.1 + i * .2:g}" stroke="none" fill="#c9c0f6" fill-rule="evenodd" opacity=".5" d="{"".join("M" + "L".join(f"{n1(u + R.uniform(-1.5, 1.5))} {n1(v + R.uniform(-1.5, 1.5))}" for u, v in r) + "Z" for r in rings(g))}"/>' for i, g in enumerate(B4)))
# 3. the walls: pressed hard, filled in black the way a cut wall is drawn
for i, g in enumerate(walls):
    s.pen(edges(g, over=6), .08 + i * .2, 2.1, INK, .95); s.pen(''.join(inside([r], 3.6, -.78) for r in rings(g)), .14 + i * .2, 2.1, INK, .85)
s.pen(''.join(edges(q, over=3, twice=False) for q in IN) + ''.join(inside([r], 3.4, -.78) for q in IN for r in rings(q)), .5, 1.6, INK, .85)
# windows: three thin lines in the wall
d = ''
for q in WIN:
    x0, y0, x1, y1 = q.bounds
    if x1 - x0 < y1 - y0: x0, x1 = x0 + 5, x1 - 5; d += ''.join(seg(x, y0, x, y1, over=1) for x in (x0, (x0 + x1) / 2, x1))
    else: y0, y1 = y0 + 5, y1 - 5; d += ''.join(seg(x0, y, x1, y, over=1) for y in (y0, (y0 + y1) / 2, y1))
s.pen(d, .55, 1.1, INK, .8)
# doors: a leaf, and the quarter circle it swings
def leaf(x, y, r, a0, a1): return seg(x, y, x + r * math.cos(a0), y + r * math.sin(a0), over=1, twice=True) + arc(x, y, r, a0, a1)
P2 = math.pi / 2; d = ''
for x in (a, c): d += leaf(x + 345, H, 58, -P2, 0) + leaf(x + 100, 170, 46, P2, 0) + leaf(x + 70, 350, 46, P2, math.pi) + leaf(x + 390, 170, 46, P2, 0) + leaf(x + 360, 520, 46, -P2, -math.pi) + leaf(x + 170, 400, 50, 0, P2)
d += leaf(z + 226, H, 34, -P2, 0) + leaf(z + 294, H, 34, -P2, -math.pi) + leaf(z + 226, H - T, 34, P2, 0) + leaf(z + 294, H - T, 34, P2, math.pi) + leaf(z + 100, T, 46, P2, 0) + leaf(z + W - 100, T, 46, P2, math.pi) + leaf(z + 100, H - T, 46, -P2, 0) + leaf(z + W - 100, H - T, 46, -P2, -math.pi) + leaf(z + 70, 400, 46, P2, math.pi) + leaf(z + 200, 60, 50, 0, P2)
s.pen(d, .6, 1.2, INK, .75)
# 4. what stands in the rooms
def desk(x, y, h=1): return rect(x, y, x + 58, y + 26, over=2, twice=False) + chair(x + 29, y + (38 if h > 0 else -12), 8)
def stairs(x0, y0, x1, y1, n, up=True):
    d = rect(x0, y0, x1, y1, over=2, twice=False) + ''.join(seg(x0, y0 + (y1 - y0) * i / n, x1, y0 + (y1 - y0) * i / n, over=0) for i in range(1, n)); m = (x0 + x1) / 2
    return d + seg(m, y1 - 6, m, y0 + 10) + seg(m, y0 + 10, m - 7, y0 + 22) + seg(m, y0 + 10, m + 7, y0 + 22)
def racks(x0, y0, x1, n, gap=34): return ''.join(rect(x0, y0 + i * gap, x1, y0 + i * gap + 15, over=2, twice=False) + seg(x0, y0 + i * gap, x1, y0 + i * gap + 15, over=0) + seg(x1, y0 + i * gap, x0, y0 + i * gap + 15, over=0) for i in range(n))
def meet(x, y): return oval(x, y, 40, 22) + ''.join(chair(x + 54 * math.cos(t), y + 36 * math.sin(t), 8) for t in np.linspace(0, 6.28, 7)[:-1])
def tree(x, y, r): return bush(x, y, r) + circ(x, y, 4) + ''.join(seg(x, y, x + r * .8 * math.cos(t), y + r * .8 * math.sin(t), over=0) for t in np.linspace(.3, 6.4, 8)[:-1])
d = ''
d += desk(a + 34, 40) + desk(a + 34, 104) + desk(a + 34, 206) + desk(a + 34, 276) + meet(a + 235, 435) + stairs(a + 372, 34, a + 436, 148, 9) + wc(a + 326, 22, 1.5) + basin(a + 326, 104, 1.6) + racks(a + 320, 208, a + 432, 4) + desk(a + 346, 560) + desk(a + 346, 640) + rect(a + 318, 716, a + 366, 736, over=2, twice=False)
d += desk(z + 34, 206) + desk(z + 34, 300) + racks(z + 30, 434, z + 138, 5) + stairs(z + 28, 652, z + 92, 772, 9) + meet(z + 100, 78) + desk(z + 246, 40) + desk(z + 340, 40) + desk(z + 430, 40) + desk(z + W - 92, 212) + desk(z + W - 92, 272) + meet(z + W - 84, 420) + racks(z + W - 138, 500, z + W - 30, 3) + wc(z + W - 60, 652, 1.5) + basin(z + W - 118, 654, 1.6)
d += racks(c + 30, 34, c + 138, 3) + meet(c + 84, 262) + desk(c + 214, 382) + desk(c + 214, 470, -1) + desk(c + 340, 40) + desk(c + 340, 104) + desk(c + 340, 220) + desk(c + 340, 290) + stairs(c + 376, 560, c + 440, 690, 10) + basin(c + 328, 566, 1.6)
s.pen(d, .68, 1.2, INK, .72)
# 5. the court of the nought: paving, two trees, and in dashes what was taken down
C = (z + W / 2, H / 2); s.pen(tree(z + 214, 226, 32) + tree(z + 308, 574, 32) + tree(z + 306, 222, 21), .8, 1.3, VIO, .7)
r = 88; D = [(C[0], C[1] - r), (C[0] + r, C[1]), (C[0], C[1] + r), (C[0] - r, C[1])]
s.pen(dash(D), .84, 2.6, VIO, .95)
s.note(text('your page', C[0], C[1] - 2, 23, 'm') + text('was here', C[0], C[1] + 21, 23, 'm'), .95, VIO, .95)
# 6. sizes, north, and the corner of the sheet where a drawing says its name
y = H + 78; q = lambda u, v: seg(u - 8, v + 8, u + 8, v - 8, over=1)
s.pen(''.join(seg(u, y, v, y, over=10) + q(u, y) + q(v, y) for u, v in ((a, a + W), (z, z + W), (c, c + W))), .88, 1.3, INK, .75)
s.note(''.join(text(t, u + W / 2, y - 9, 25, 'm') for t, u in (('5.20', a), ('5.20', z), ('5.20', c))) + text('sheet 404: not built', c + W, y + 62, 40, 'e', -.015) + text('N', X[2] + W + 62, 96, 34, 'm'), .92)
nx, ny = X[2] + W + 62, 168; s.pen(circ(nx, ny, 40) + seg(nx, ny + 52, nx, ny - 56) + seg(nx, ny - 56, nx - 14, ny - 26) + seg(nx, ny - 56, nx + 14, ny - 26) + inside([[(nx, ny - 56), (nx + 14, ny - 26), (nx, ny - 26)]], 3, -.7), .9, 1.6, INK, .85)
s.save('lost'); print(s.v)
# ---------- the shop with its shutter down ----------
def joined(C):
    P = [Polygon(c).buffer(0) for c in C if len(c) > 2]; sign = [Polygon(c).exterior.is_ccw for c in C if len(c) > 2]; big = sign[max(range(len(P)), key=lambda i: P[i].area)]
    u = unary_union([p for p, a in zip(P, sign) if a == big]); h = [p for p, a in zip(P, sign) if a != big]; u = u.difference(unary_union(h)) if h else u
    return [r for r in rings(u) if Polygon(r).area > 60]
R.seed(9); s = Sheet(-40, -30, 1280, 1050); G = 880   # G: the ground
FR = (110, 170, 1010, G); SH = (430, 372, 940, G); DR = (176, 400, 356, G)
# setting out
s.pen(''.join(seg(-20, y, 1220, y, over=0) for y in (G, FR[1], 330)) + ''.join(seg(x, 60, x, G + 90, over=0) for x in (FR[0], FR[2], SH[0], SH[2])), 0, .9, LEAD, .45)
# the front: parapet, fascia, opening, door
s.pen(rect(*FR, over=14, amp=.8) + rect(FR[0] - 26, FR[1] - 26, FR[2] + 26, FR[1], over=9) + rect(SH[0], SH[1], SH[2], SH[3], over=10) + rect(DR[0], DR[1], DR[2], DR[3], over=8), .1, 2.7, INK, .94)
s.pen(rect(FR[0] + 34, 212, FR[2] - 34, 326, over=6) + rect(DR[0] + 18, DR[1] + 18, DR[2] - 18, DR[3], over=4) + seg((DR[0] + DR[2]) / 2, DR[1] + 18, (DR[0] + DR[2]) / 2, G) + rect(DR[0] + 34, DR[1] + 60, 254, G - 110, over=3, twice=False) + rect(278, DR[1] + 60, DR[2] - 34, G - 110, over=3, twice=False) + circ(262, 660, 5) + circ(270, 660, 5), .25, 1.8, INK, .88)
# the shutter: a box, then slats all the way down, and the padlock
s.pen(rect(SH[0] - 12, SH[1] - 2, SH[2] + 12, SH[1] + 44, over=6), .3, 2, INK, .9)
slat = ''.join(line(SH[0] + 4, y, SH[2] - 4, y, over=2, amp=.8, twice=i % 3 == 0) for i, y in enumerate(np.arange(SH[1] + 62, G - 14, 17.5))); s.pen(slat, .34, 1.3, INK, .7)
s.pen(rect(SH[0] + 2, G - 16, SH[2] - 2, G - 2, over=3) + rect(672, G - 30, 700, G - 6, over=2) + arc(686, G - 30, 10, math.pi, 2 * math.pi), .4, 1.9, INK, .9)
# shade: under the parapet, inside the door, down one side of the shutter
s.pen(tone([(FR[0], FR[1]), (FR[2], FR[1]), (FR[2], FR[1] + 24), (FR[0], FR[1] + 24)], step=6) + tone([(SH[0], SH[1] + 44), (SH[2], SH[1] + 44), (SH[2], SH[1] + 86), (SH[0], SH[1] + 62)], step=5) + tone([(SH[0], SH[1] + 44), (SH[0] + 34, SH[1] + 62), (SH[0] + 34, G), (SH[0], G)], step=6, ang=-1.1), .45, 1.4, INK, .6)
s.pen(tone([(210, 460), (254, 460), (254, 770), (210, 770)], [(278, 460), (322, 460), (322, 770), (278, 770)], step=5.4, ang=-.9), .48, 1.5, INK, .66)
# a small diamond on the fascia
D = [(560, 233), (596, 269), (560, 305), (524, 269)]; s.pen(poly(D, over=8), .5, 2.3, VIO, .95).pen(inside([D], 4.6, -.72), .53, 1.7, VIO, .9)
s.pen(seg(180, 269, 490, 269, over=0) + seg(630, 269, 940, 269, over=0), .5, 1, LEAD, .6)
# the board, hung a little crooked on the shutter, with paper behind it so the slats do not run through the words
EM = 172; k = EM / B['head'].unitsPerEm; ang = math.radians(-4); cc, qq = math.cos(ang), math.sin(ang); O = (686, 650)
TT = lambda u, v: (O[0] + u * cc - v * qq, O[1] + u * qq + v * cc)
L = []
for row, wd in enumerate(('not', 'now')):
    x, l = 0, []
    for ch in wd: q_ = joined(outline(BC[ord(ch)], x, 0)); l.append(q_); x = max(p[0] for P in q_ for p in P) + 9
    m = (x - 9) / 2; L += [[[TT(u - m, v + (-2 if row == 0 else 114)) for u, v in P] for P in C_] for C_ in l]
card = [TT(-206, -160), TT(206, -160), TT(206, 164), TT(-206, 164)]; nail = (688, 402)
s.o.append(f'<path class="n" style="--t:.5" fill="#f4f2ee" stroke="none" d="M{"L".join(f"{n1(u)} {n1(v)}" for u, v in card)}Z"/>')
s.pen(poly(card, over=11) + poly([TT(-194, -148), TT(194, -148), TT(194, 152), TT(-194, 152)], over=4, twice=False), .58, 2.5, INK, .94)
e = [TT(-150, -130), TT(150, -130)]; s.pen(''.join(line(*nail, *p, over=3) for p in e) + ''.join(circ(*p, 6) for p in e) + circ(*nail, 8), .62, 1.8, INK, .9)
s.pen(tone([card[3], card[2], (card[2][0] + 14, card[2][1] + 18), (card[3][0] + 14, card[3][1] + 18)], [card[1], (card[1][0] + 14, card[1][1] + 14), (card[2][0] + 14, card[2][1] + 18), card[2]], step=4.4), .66, 1.5, INK, .7)
for i, C_ in enumerate(L):
    dd = lambda a, b: math.hypot(b[0] - a[0], b[1] - a[1])
    s.pen(''.join(line(*a, *b, over=0 if dd(a, b) < 24 else 5, amp=.35, twice=dd(a, b) > 24) for P in C_ for a, b in zip(P, P[1:] + P[:1]) if dd(a, b) > .5), .68 + i * .03, 1.9, INK, .94).pen(inside(C_, 4.6, -.72) + inside(C_, 11, -1.04), .7 + i * .03, 1.4, INK, .8)
# the street: kerb, paving, a jacaranda, a lamp, and somebody walking past
s.pen(line(-30, G, 1230, G, over=0) + line(-30, G + 30, 1230, G + 30, over=0) + ''.join(seg(x, G + 1, x - 22, G + 30, over=0) for x in range(10, 1230, 76)), .2, 1.8, INK, .85)
s.pen(tone([(-20, G + 31), (1220, G + 31), (1160, G + 62), (30, G + 62)], step=9, ang=-.35), .78, 1.2, INK, .4)
s.pen(''.join(smooth([(1108 + o, G), (1104 + o * .8, 760), (1112 + o * .6, 660), (1122 + o * .5, 560)], False, 1) for o in (-9, 9)) + smooth([(1110, 690), (1070, 610), (1048, 560)], False) + smooth([(1116, 650), (1158, 590), (1182, 540)], False), .8, 2, INK, .88)
s.pen(''.join(bush(x, y, r) for x, y, r in ((1050, 520, 58), (1124, 450, 74), (1186, 520, 54), (1110, 548, 50))), .84, 1.5, VIO, .75)
s.pen(''.join(tone([(x + r * .8 * math.cos(t), y + r * .8 * math.sin(t)) for t in np.linspace(0, 6.28, 12)[:-1]], step=7) for x, y, r in ((1050, 520, 58), (1124, 450, 74), (1186, 520, 54))), .87, 1.3, VIO, .5)
s.pen(human(56, G + 22, 212, WALK), .9, 1.8, INK, .92); s.pen(inside([[(56 + u * 2.12, G + 22 + v * 2.12) for u, v in WALK[4:22]]], 5.6, -.7), .92, 1.2, INK, .55)
# how high, and a word
for y, t in ((FR[1], '+ 4.60'), (SH[1], '+ 3.20'), (G, '+ 0.00')): s.pen(seg(1024, y, 1070, y) + seg(1036, y, 1028, y - 12, over=0) + seg(1036, y, 1044, y - 12, over=0), .9, 1.2, INK, .75); s.note(text(t, 1076, y - 8, 24), .93)
s.note(text('ask us, we go and look', 700, G + 104, 36, 'm', -.02), .95)
s.save('sign'); print(s.v)
