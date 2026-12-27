// The Halisi mark as a real object: two stone posts, a lacquered beacon, daylight and a floor.
// Spaces, the brand kit and the logo films all use this one drawing.
import * as T from '../vendor/three.module.min.js';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  seg = (p, a, b) => clamp((p - a) / (b - a)),
  smooth = (t) => t * t * (3 - 2 * t),
  // quick to leave, slow to settle. Nothing bounces.
  settle = (t) => 1 - (1 - t) ** 4,
  mix = (a, b, t) => a + (b - a) * t;
export const JAC = 0x5a40c4,
  MUR = 0xb8421c;
// Soft studio light, drawn once and used for every reflection.
export function env(r, lights, bg = 0x8f86b8) {
  const s = new T.Scene();
  s.background = new T.Color(bg);
  for (const [c, i, x, y, z, w, h] of lights) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new T.PMREMGenerator(r),
    t = g.fromScene(s, 0.03).texture;
  g.dispose();
  return t;
}
export const STUDIO = [
  [0xffffff, 9, -6, 7, 5, 7, 3],
  [0xffffff, 5, 8, 2, 4, 2, 9],
  [0xc9bcff, 2.4, 0, -8, 3, 12, 3],
  [0xffffff, 2, 0, 2, 12, 5, 5],
];
// Fine grain for honed stone. Seeded, so it looks the same on every visit.
function grain(size, dots) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d'),
    d = x.createImageData(size, size);
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.data.length; i += 4) {
    const v = dots ? (rnd() > 0.985 ? 190 + rnd() * 65 : 118 + rnd() * 22) : 108 + rnd() * 40;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(0.55, 0.55);
  t.anisotropy = 4;
  return t;
}
const K = 0.1,
  C = 32,
  R0 = 17 + 3 * Math.SQRT2;
export const DEPTH = 1.5,
  HALF = 2.9; // half the height of a post
export function buildMark(color = JAC) {
  const root = new T.Group(),
    reach = R0 - (C - 23),
    pts = [
      [3, 3],
      [23, 3],
      [23, C - reach],
      [C - R0, C],
      [23, C + reach],
      [23, 61],
      [3, 61],
    ].map(([x, y]) => new T.Vector2((x - C) * K, (y - C) * K)),
    geo = new T.ExtrudeGeometry(new T.Shape(pts), {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelOffset: -0.04,
      bevelSegments: 4,
    });
  geo.translate(0, 0, -DEPTH / 2);
  const stone = new T.MeshStandardMaterial({
      color: 0x201e27,
      roughness: 0.5,
      metalness: 0.08,
      envMapIntensity: 1.25,
      bumpMap: grain(256),
      bumpScale: 0.5,
      roughnessMap: grain(256, true),
    }),
    L = new T.Mesh(geo, stone),
    R = new T.Mesh(geo, stone);
  R.rotation.z = Math.PI;
  const q = 17 * K,
    dg = new T.ExtrudeGeometry(
      new T.Shape(
        [
          [0, -q],
          [q, 0],
          [0, q],
          [-q, 0],
        ].map((a) => new T.Vector2(...a)),
      ),
      {
        depth: DEPTH,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelOffset: -0.06,
        bevelSegments: 5,
      },
    );
  dg.translate(0, 0, -DEPTH / 2);
  const beacon = new T.Mesh(
    dg,
    new T.MeshPhysicalMaterial({
      color,
      roughness: 0.3,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.6,
    }),
  );
  for (const m of [L, R, beacon]) m.castShadow = m.receiveShadow = true;
  root.add(L, R, beacon);
  return { root, L, R, beacon, stone };
}
export function sunlight(scene, span = 9) {
  const sun = new T.DirectionalLight(0xfff4e8, 2.1);
  sun.position.set(-5, 8, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const c = sun.shadow.camera;
  c.left = c.bottom = -span;
  c.right = c.top = span;
  c.far = 40;
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  return sun;
}
export function floor(opacity = 0.26, color = 0x2a1f66) {
  const f = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity, color }));
  f.rotation.x = -Math.PI / 2;
  f.position.y = -HALF - 0.01;
  f.receiveShadow = true;
  return f;
}
// A soft dark line where stone meets ground. Without it things float.
export function contact(w, d, o = 0.42, color = '20,14,34') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, `rgba(${color},${o})`);
  g.addColorStop(0.55, `rgba(${color},${o * 0.38})`);
  g.addColorStop(1, `rgba(${color},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = -HALF + 0.004;
  return m;
}
// The three moves, each a plain function of time so a page, a slider and a film all match.
export const MOVES = {
  // The beacon drops, turns and locks. The posts close on it.
  lock: {
    ms: 1500,
    pose(m, t) {
      const e = settle(seg(t, 0, 0.8)),
        c = smooth(seg(t, 0.42, 0.82));
      m.L.position.x = -(1 - c) * 0.62;
      m.R.position.x = (1 - c) * 0.62;
      m.beacon.position.set(0, (1 - e) * 6.4, 0);
      m.beacon.rotation.set(0, (1 - e) * Math.PI * 1.5, 0);
      m.beacon.scale.setScalar(1);
    },
  },
  // A quarter turn, like a key. Then the posts slide apart.
  open: {
    ms: 1900,
    pose(m, t) {
      const k = smooth(seg(t, 0, 0.36)),
        o = smooth(seg(t, 0.3, 1));
      m.beacon.position.set(0, 0, smooth(seg(t, 0.02, 0.3)) * 0.9);
      m.beacon.rotation.set(0, 0, (k * Math.PI) / 2);
      m.beacon.scale.setScalar(1);
      m.L.position.x = -o * 1.9;
      m.R.position.x = o * 1.9;
    },
  },
  // The beacon comes forward, turns once and lands flat with a date.
  stamp: {
    ms: 1300,
    pose(m, t) {
      const e = settle(seg(t, 0.05, 0.86));
      m.L.position.x = -1.9 - e * 8.5;
      m.R.position.x = 1.9 + e * 8.5;
      m.beacon.position.set(0, Math.sin(Math.PI * e) * 0.5, mix(0.9, 0.2, e) + Math.sin(Math.PI * e) * 3);
      m.beacon.rotation.set(0, e * Math.PI * 2, Math.PI / 2);
      m.beacon.scale.set(1, 1, mix(1, 0.06, seg(e, 0.6, 1)));
    },
  },
};
