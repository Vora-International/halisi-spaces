// Small shapes and pictures the building is made from.
import * as T from '../vendor/three.module.min.js';
export const clamp = (v) => Math.min(1, Math.max(0, v)),
  smooth = (t) => t * t * (3 - 2 * t),
  rnd = (i) => Math.abs(Math.sin(i * 91.7 + 2.3) * 4371.31) % 1,
  rect = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
  path = (p) => p.map((a) => new T.Vector2(...a)),
  shape = (p) => new T.Shape(path(p));
// A box with softened edges. A real edge is never razor sharp, and the light shows it.
export function slab(w, h, d, b = 0.012) {
  const g = new T.ExtrudeGeometry(shape(rect(-w / 2 + b, -h / 2 + b, w / 2 - b, h / 2 - b)), {
    depth: d - 2 * b,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
  });
  g.translate(0, 0, -d / 2 + b);
  return g;
}
export const move = (g, x, y, z) => (g.translate(x, y, z), g);
// textures lie flat on every side at the same scale
export function boxMap(g) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i));
    if (x > 0.6) u.setXY(i, p.getZ(i), p.getY(i));
    else if (y > 0.6) u.setXY(i, p.getX(i), p.getZ(i));
    else u.setXY(i, p.getX(i), p.getY(i));
  }
  return g;
}
// many shapes into one, so the phone draws them in one go
export function join(list) {
  const P = [],
    N = [],
    U = [],
    I = [];
  for (const g of list) {
    const o = P.length / 3,
      n = g.attributes.position.count;
    for (const v of g.attributes.position.array) P.push(v);
    for (const v of g.attributes.normal.array) N.push(v);
    for (const v of g.attributes.uv.array) U.push(v);
    if (g.index) for (const v of g.index.array) I.push(v + o);
    else for (let i = 0; i < n; i++) I.push(i + o);
    g.dispose();
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
export function picture(w, h, draw, colour = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (colour) t.colorSpace = T.SRGBColorSpace;
  return t;
}
// One room, lit by a single hanging lamp. The light is worked out once and painted into the corners.
export function room(x0, x1, y0, y1, z0, z1, lived) {
  const P = [],
    C = [],
    I = [],
    lamp = [(x0 + x1) / 2 - 0.12, y1 - 0.2, (z0 + z1) / 2 - 0.1],
    quad = (o, a, b, col, n = 7, nrm) => {
      const s = P.length / 3;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n; j++) {
          const p = [0, 1, 2].map((k) => o[k] + (a[k] * i) / n + (b[k] * j) / n),
            v = lamp.map((q, k) => q - p[k]),
            d = Math.hypot(...v),
            f = Math.max(0.12, (v[0] * nrm[0] + v[1] * nrm[1] + v[2] * nrm[2]) / d),
            // corners are darker
            e = Math.min(i, n - i, j, n - j) === 0 ? 0.72 : 1,
            l = lived
              ? (0.07 + (0.26 * f) / (d * d + 0.1)) * e
              : 0.3 * e * (1 - 0.45 * clamp((z0 - p[2]) / (z0 - z1)));
          P.push(...p);
          C.push(col[0] * l, col[1] * l, col[2] * l);
        }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const k = s + i * (n + 1) + j;
          I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
    },
    box = (x, y, z, w, h, d, col) => {
      quad([x, y, z + d], [w, 0, 0], [0, h, 0], col, 2, [0, 0, 1]);
      quad([x, y + h, z], [w, 0, 0], [0, 0, d], col, 2, [0, 1, 0]);
      quad([x + w, y, z], [0, 0, d], [0, h, 0], col, 2, [1, 0, 0]);
      quad([x, y, z], [0, 0, d], [0, h, 0], col, 2, [-1, 0, 0]);
    },
    W = x1 - x0,
    H = y1 - y0,
    D = z0 - z1,
    wall = lived ? [1.25, 1.02, 0.72] : [0.62, 0.66, 0.72],
    floor = lived ? [0.72, 0.42, 0.26] : [0.4, 0.4, 0.42];
  quad([x0, y0, z1], [W, 0, 0], [0, H, 0], wall, 8, [0, 0, 1]);
  quad([x0, y0, z1], [W, 0, 0], [0, 0, D], floor, 8, [0, 1, 0]);
  quad([x0, y1, z1], [W, 0, 0], [0, 0, D], [1.3, 1.1, 0.85], 8, [0, -1, 0]);
  quad([x0, y0, z1], [0, 0, D], [0, H, 0], wall, 8, [1, 0, 0]);
  quad([x1, y0, z1], [0, 0, D], [0, H, 0], wall, 8, [-1, 0, 0]);
  if (lived) {
    // a sofa, a low table, a cupboard and a picture
    box(x0 + 0.03, y0, z1 + 0.04, 0.62, 0.17, 0.3, [0.42, 0.22, 0.2]);
    box(x0 + 0.03, y0 + 0.17, z1 + 0.04, 0.62, 0.16, 0.09, [0.48, 0.25, 0.22]);
    box(x0 + 0.18, y0, z1 + 0.5, 0.34, 0.12, 0.2, [0.5, 0.32, 0.18]);
    box(x1 - 0.32, y0, z1 + 0.03, 0.27, 0.62, 0.2, [0.55, 0.36, 0.2]);
    box(x0 + 0.2, y0 + 0.5, z1 + 0.005, 0.24, 0.17, 0.012, [0.3, 0.42, 0.45]);
    // the lamp itself
    const s = P.length / 3;
    box(lamp[0] - 0.035, lamp[1] - 0.03, lamp[2] - 0.035, 0.07, 0.06, 0.07, [1, 1, 1]);
    for (let i = s; i < P.length / 3; i++) C.splice(i * 3, 3, 3, 2.3, 1.3);
    box(lamp[0] - 0.004, lamp[1] + 0.03, lamp[2] - 0.004, 0.008, 0.17, 0.008, [0.2, 0.2, 0.2]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
