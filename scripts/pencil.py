"""Turns a picture into a pencil drawing: close strokes laid over each other where it is dark, edges gone over twice, setting-out lines that run past the corners, and paper grain that breaks every stroke.
python3 scripts/pencil.py   reads /tmp/v/*.png (scripts/building/views.py), the office photo and the walking people"""
import cv2, json, math, numpy as np, os
rng = np.random.default_rng(11); OUT = 'public/img/sheet/'
def strokes(h, w, ang, gap, thick, length=70, wob=.05):
    """a field of short pencil strokes, all leaning one way, none of them alike"""
    m = np.zeros((h, w), np.uint8); d = math.hypot(h, w); c, s = math.cos(ang), math.sin(ang); y = -d / 2
    while y < d / 2:
        x = -d / 2 + rng.uniform(0, length)
        while x < d / 2:
            L = length * rng.uniform(.5, 1.5); a = ang + rng.normal(0, wob); px, py = w / 2 + x * c - y * s, h / 2 + x * s + y * c
            if -L < px < w + L and -L < py < h + L:
                q = px + L * math.cos(a), py + L * math.sin(a); k = rng.uniform(.55, 1)
                cv2.line(m, (int(px * 16), int(py * 16)), (int(q[0] * 16), int(q[1] * 16)), int(255 * k), max(1, round(thick * rng.uniform(.7, 1.3))), cv2.LINE_AA, 4)
            x += L * rng.uniform(.82, 1.02)
        y += gap * rng.uniform(.6, 1.4)
    return m
def grain(h, w):
    n = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), .8); n2 = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), 2.2); g = n / n.std() * .6 + n2 / n2.std() * .5; return g
ST = {}
def fields(h, w):
    if (h, w) not in ST: ST[h, w] = [strokes(h, w, a, g, t, l) for a, g, t, l in ((-.80, 5.2, 1.2, 80), (-.92, 4.2, 1.3, 60), (-.42, 4.4, 1.3, 46), (.35, 4.6, 1.3, 36), (-1.15, 3.2, 1.5, 30))] + [grain(h, w)]
    return ST[h, w]
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 1.0
def draw(img, alpha, gamma=1., edge=1., dark=1.):
    """returns the graphite (0..1) and how violet each point is"""
    h, w = img.shape[:2]; F = fields(h, w); f = img.astype(np.float32) / 255
    L = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY); L = cv2.bilateralFilter(L, 7, .09, 5); a = alpha.astype(np.float32) / 255
    lo, hi = np.percentile(L[a > .5], (2, 97)); D = np.clip(1 - (L - lo) / (hi - lo), 0, 1) ** gamma * a
    # tone: each field of strokes starts where the shade is deep enough, and is pressed harder as it deepens
    T = np.zeros((h, w), np.float32)
    for m, (s0, s1, k) in zip(F[:5], ((.12, .5, .50), (.32, .66, .55), (.5, .8, .55), (.66, .92, .5), (.8, 1., .7))):
        T = 1 - (1 - T) * (1 - m.astype(np.float32) / 255 * sm(D, s0, s1) * k * dark)
    T = np.maximum(T, sm(D, .45, 1) * .22)
    # edges, found at two sizes, slightly moved by a slow wobble, drawn twice
    def lines(sig, t):
        g1, g2 = cv2.GaussianBlur(L, (0, 0), sig), cv2.GaussianBlur(L, (0, 0), sig * 1.6); e = np.clip((g2 - g1) * t, 0, 1); return e
    E = np.maximum(lines(1., 16), lines(2.2, 9) * .8) * (a > .02)
    ed = np.abs(cv2.Laplacian(cv2.GaussianBlur(a, (0, 0), 1.2), cv2.CV_32F)); E = np.maximum(E, np.clip(ed * 7, 0, 1) * .55)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = [cv2.resize(cv2.GaussianBlur(rng.standard_normal((h // 8 + 1, w // 8 + 1)).astype(np.float32), (0, 0), 5), (w, h)) for _ in range(4)]; n = [q / q.std() for q in n]
    E = np.maximum(cv2.remap(E, xx + n[0] * 1.1, yy + n[1] * 1.1, cv2.INTER_LINEAR), cv2.remap(E, xx + n[2] * 1.7 + .8, yy + n[3] * 1.7 - .6, cv2.INTER_LINEAR) * .55)
    G = 1 - (1 - T) * (1 - np.clip(E * edge, 0, 1) * .85)
    # the pencil skips over the low points of the paper
    G = np.clip(G * (1.02 + F[5] * .34) - .035, 0, 1)
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); V = ((hsv[..., 0] > 245) & (hsv[..., 0] < 310) & (hsv[..., 1] > .16)).astype(np.float32); V = cv2.GaussianBlur(V, (0, 0), 1.6)
    return G, np.clip(V * 1.5, 0, 1)
def rules(h, w, E, over=.16):
    """setting-out lines from the real corners, run on past them"""
    m = np.zeros((h, w), np.uint8)
    for (x0, y0, z0), (x1, y1, z1) in E:
        if z0 < .2 or z1 < .2: continue
        dx, dy = x1 - x0, y1 - y0; n = math.hypot(dx, dy)
        if n < 30: continue
        for k, (o, v) in enumerate(((over * n + 26, 70), (10, 150))):
            j = rng.uniform(-1.2, 1.2, 4); p = (x0 - dx / n * o + j[0], y0 - dy / n * o + j[1]); q = (x1 + dx / n * o + j[2], y1 + dy / n * o + j[3]); c = [(int(np.clip(v_, -9e3, 9e3) * 16)) for v_ in (*p, *q)]
            cv2.line(m, c[:2], c[2:], v, 1, cv2.LINE_AA, 4)
    return m.astype(np.float32) / 255
def fade(h, w, r=.16, seed=0):
    """the drawing dies out in loose strokes towards the edges of the sheet"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); e = np.minimum.reduce([x / w, 1 - x / w, y / h, 1 - y / h]); return np.clip((e - .01) / r + fields(h, w)[1].astype(np.float32) / 255 * .5 - .5, 0, 1)
INK, VIO = np.array([48, 38, 40], np.float32), np.array([196, 62, 92], np.float32)
def pil(im, name, aq):
    from PIL import Image
    Image.fromarray(im[..., [2, 1, 0, 3]]).save(OUT + name + '.webp', quality=40, alpha_quality=aq, method=6)
def save(name, G, V, q=70):
    c = INK * (1 - V[..., None]) + VIO * V[..., None]; im = np.dstack([np.broadcast_to(c, (*G.shape, 3)), G * 255]).clip(0, 255).astype(np.uint8)
    im = cv2.resize(im, (1100, round(1100 * im.shape[0] / im.shape[1])), interpolation=cv2.INTER_AREA); pil(im, name, 34); print(name, im.shape, os.path.getsize(OUT + name + '.webp') // 1024, 'KB'); return im
for k in ('air', 'door'):
    r = cv2.imread(f'/tmp/v/{k}.png', cv2.IMREAD_UNCHANGED); h, w = r.shape[:2]; a = r[..., 3:].astype(np.float32) / 255; im = (r[..., :3] * a + 250 * (1 - a)).astype(np.uint8)
    G, V = draw(im, r[..., 3], *((.9, 1.1, .95) if k == 'air' else (1.05, 1, .95))); G *= fade(h, w, .2 if k == 'air' else .14); G = np.maximum(G, rules(h, w, json.load(open(f'/tmp/v/{k}.json'))) * .8); save(k, G, V)
r = cv2.imread('public/img/office-c.webp'); r = cv2.resize(r, None, fx=1200 / r.shape[1], fy=1200 / r.shape[1], interpolation=cv2.INTER_CUBIC); r = r[:880]; h, w = r.shape[:2]; print(r.shape)
r = cv2.convertScaleAbs(r, alpha=1.25, beta=-62); G, V = draw(r, np.full((h, w), 255, np.uint8), .62, 1.5, 1.1); save('hall', G * fade(h, w, .16), V * 0)
# the people, one drawing for each moment of the step
for k in 'ab':
    s = cv2.imread(f'public/img/build/w-{k}.webp', cv2.IMREAD_UNCHANGED); H, W = s.shape[:2]; n = 20; w = W // n; out = []; PAPER = np.array([237, 240, 242], np.float32)
    for i in range(n):
        ST.clear(); f = s[:, i * w:(i + 1) * w]; a = f[..., 3].astype(np.float32) / 255; body = sm(cv2.GaussianBlur(a, (0, 0), .8), .86, .97); g = cv2.cvtColor(f[..., :3], cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        F = [strokes(H, w, q, gp, 1, l).astype(np.float32) / 255 for q, gp, l in ((-.8, 2.6, 24), (-.95, 2.2, 18), (-.4, 2.6, 16), (-1.1, 1.9, 14))]; gr = grain(H, w)
        lo, hi = np.percentile(g[body > .5], (3, 96)); D = np.clip(1 - (g - lo) / (hi - lo), 0, 1); T = np.zeros((H, w), np.float32)
        for m, (s0, s1, kk) in zip(F, ((.1, .45, .7), (.35, .7, .6), (.55, .85, .5), (.72, 1, .75))): T = 1 - (1 - T) * (1 - m * sm(D, s0, s1) * kk)
        T = np.maximum(T, sm(D, .4, 1) * .4); gb = cv2.GaussianBlur(g, (0, 0), .8); E = np.clip((cv2.GaussianBlur(gb, (0, 0), 1.6) - gb) * 14, 0, 1)
        rim = np.clip(cv2.dilate(body, np.ones((3, 3))) - cv2.erode(body, np.ones((3, 3))), 0, 1); G = np.clip((1 - (1 - T * body) * (1 - E * body * .8) * (1 - rim * .8)) * (1 + gr * .22), 0, 1)
        shade = a * (1 - body) * F[0] * 1.1; A = np.clip(np.maximum(body, np.maximum(rim * .85, shade)), 0, 1); c = PAPER * (1 - np.maximum(G, 1 - body)[..., None]) + INK * np.maximum(G, 1 - body)[..., None]; out.append(np.dstack([c, A * 255]))
    im = np.hstack(out).clip(0, 255).astype(np.uint8); pil(im, f'walk-{k}', 60); print('walk', k, im.shape, os.path.getsize(OUT + f'walk-{k}.webp') // 1024, 'KB')
# where feet go in the door picture: place along the kerb, x, y and pixels a metre, all as parts of the picture
TH = math.radians(31); W3 = lambda u, v, z=0: np.array([-(u * math.cos(TH) - v * math.sin(TH)), u * math.sin(TH) + v * math.cos(TH), z])
c, t = W3(3.4, -12.5, 1.65), W3(7.6, 0, 3.); fw = (t - c) / np.linalg.norm(t - c); rt = np.cross(fw, [0, 0, 1.]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f_ = 25 / 36 * 1200; L_ = []
for u in range(-4, 23, 2):
    p = W3(u, -3.35) - c; z = p @ fw
    if z > 3: L_.append([round((600 + f_ * (p @ rt) / z) / 1200, 4), round((440 - f_ * (p @ up) / z + .06 * 1200) / 880, 4), round(f_ / z / 1200, 5)])
print(json.dumps(L_))
