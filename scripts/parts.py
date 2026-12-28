# Turns the rendered parts in a folder into the small pictures the front page moves. See scripts/building/README.md
import cv2, math, numpy as np, os, re, sys
src, box = sys.argv[1], sys.argv[2]
X0, Y0, VW, VH = 1119.0279, 807.8286, 1676.2888, 1042.8286
out = 'public/img/build/'; os.makedirs(out, exist_ok=True)
ORDER = [('ground','ground'),('shade','shade')] + [('far',f'far{i}') for i in range(3)] + [('roof','roof'),('walls','walls')] + [('door',f'door{i}') for i in range(3)] + [('floor',f'floor{i}') for i in range(5,-1,-1)] + [('tower','tower'),('canopy','canopy')] + [('tree',f'tree{i}') for i in range(2)]
def save(name, im, small=True):
    cv2.imwrite(out + name + '.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 80])
    if small: cv2.imwrite(out + name + '-m.webp', cv2.resize(im, None, fx=.62, fy=.62, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 76])
rows = []; whole = None
for kind, f in ORDER:
    im = cv2.imread(f'{src}/{f}.png', -1); H, W = im.shape[:2]; k = W / VW
    if kind in ('ground', 'shade'):
        # the street melts into the page on every side
        x = (np.arange(W) / k - X0)[None, :]; y = (np.arange(H) / k - Y0)[:, None]
        far = np.where(y > 6, 2.4 * 1420 / np.maximum(y, 6), 600); wx = x * far / 1420; wy = far - 35; c, s = math.cos(math.radians(31)), math.sin(math.radians(31)); v = wx * s + wy * c
        st = lambda a, b, q: (lambda t: t * t * (3 - 2 * t))(np.clip((q - a) / (b - a), 0, 1))
        px = np.arange(W)[None, :] / W
        m = st(-12.6, -6.5, v) * st(46, 14, v) * st(0, .13, px) * st(1, .86, px)
        im[..., 3] = (im[..., 3] * m).astype(np.uint8)
    whole = im.astype(np.float32) if whole is None else whole
    a = im[..., 3:] / 255.
    if kind != 'ground':
        wa = whole[..., 3:] / 255.; oa = a + wa * (1 - a); whole = np.dstack([(im[..., :3] * a + whole[..., :3] * wa * (1 - a)) / np.maximum(oa, 1e-4), oa * 255]).astype(np.float32)
    ys, xs = np.where(im[..., 3] > 3); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    save(f, im[y0:y1, x0:x1]); rows.append(f"  ['{kind}', '{f}', {x0/k:.1f}, {y0/k:.1f}, {(x1-x0)/k:.1f}, {(y1-y0)/k:.1f}],")
cv2.imwrite('/tmp/bl/whole.png', whole.clip(0, 255).astype(np.uint8))
# people: 20 pictures of one full stride, side by side. a, b: the stretch of pavement. v: how far from the wall
PATH = dict(a=(-7, 40, -3.7, 4), b=(-6, 44, -3.1, 12), c=(19, 47, 0.2, 41), d=(-7, 46, -3.4, 27)); W = []
for l in open(box):
    p = l.split(); who = p[1]; x, y, w, h = map(float, p[2:6]); fx, fy = float(p[7]) - x, float(p[8]) - y; fr = [cv2.imread(f'{src}/w_{who}_{i:02d}.png', -1) for i in range(20)]
    for q in fr:
        # the ground shadow fades out before the picture ends
        n = int(q.shape[1] * .14); q[:, :n, 3] = (q[:, :n, 3] * np.linspace(0, 1, n)[None, :]).astype(np.uint8)
    save('w-' + who, np.hstack(fr), False); a, b, v, start = PATH[who]
    W.append(f"  {{ file: 'w-{who}', n: 20, w: {w:.2f}, h: {h:.2f}, fx: {fx:.2f}, fy: {fy:.2f}, speed: {p[10]}, stride: {p[12]}, way: {p[14]}, at: {p[16]}, v: {v}, a: {a}, b: {b}, from: {start} }},")
open('public/js/parts.js', 'w').write('// Written by scripts/parts.py. Where each picture of the building sits: kind, file, left, top, width, height.\nexport const VW = 1676.3,\n  VH = 1042.8;\nexport const PARTS = [\n' + '\n'.join(rows) + '\n];\n// People on the pavement: picture strip, size, foot point, walking speed in metres a second, seconds a stride.\nexport const WALKERS = [\n' + '\n'.join(W) + '\n];\n')
