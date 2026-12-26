// The opening: the Halisi mark as a real gate. Scrolling opens the posts and takes you inside.
import * as T from '../vendor/three.module.min.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  seg = (p, a, b) => clamp((p - a) / (b - a)),
  io = (t) => t * t * (3 - 2 * t),
  out = (t) => 1 - (1 - t) ** 3;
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
export function gate(canvas, section, onP, slow, room) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
  r.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 0.1, 100);
  cam.position.z = 17;
  scene.environment = env(r, [
    [0xffffff, 9, -6, 7, 5, 7, 3],
    [0xffffff, 5, 8, 2, 4, 2, 9],
    [0xb9a8ff, 3, 0, -8, 3, 12, 3],
    [0xffffff, 2, 0, 2, 12, 5, 5],
  ]);
  const sun = new T.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-4, 6, 9);
  scene.add(sun);
  const root = new T.Group();
  scene.add(root);
  const k = 0.1,
    c = 32,
    RR = 17 + 3 * Math.SQRT2,
    xi = 23,
    reach = RR - (c - xi),
    tip = c - RR,
    D = 1.5;
  const shape = new T.Shape(
    [
      [3, 3],
      [xi, 3],
      [xi, c - reach],
      [tip, c],
      [xi, c + reach],
      [xi, 61],
      [3, 61],
    ].map(([x, y]) => new T.Vector2((x - c) * k, (y - c) * k)),
  );
  const geo = new T.ExtrudeGeometry(shape, {
    depth: D,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelOffset: -0.035,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -D / 2);
  const ink = new T.MeshStandardMaterial({
    color: 0x17141f,
    roughness: 0.34,
    metalness: 0.35,
    envMapIntensity: 0.85,
  });
  const L = new T.Mesh(geo, ink),
    R = new T.Mesh(geo, ink);
  R.rotation.z = Math.PI;
  root.add(L, R);
  const q = 17 * k,
    ds = new T.Shape(
      [
        [0, -q],
        [q, 0],
        [0, q],
        [-q, 0],
      ].map((a) => new T.Vector2(...a)),
    ),
    dg = new T.ExtrudeGeometry(ds, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelOffset: -0.05,
      bevelSegments: 4,
    });
  dg.translate(0, 0, -D / 2);
  const beacon = new T.Mesh(
    dg,
    new T.MeshPhysicalMaterial({
      color: 0x5a40c4,
      roughness: 0.24,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.55,
    }),
  );
  root.add(beacon);
  const mat = new T.MeshBasicMaterial({ transparent: true, toneMapped: false, opacity: 0 }),
    photo = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
  photo.position.z = -D / 2 - 0.04;
  root.add(photo);
  let img = 1.63,
    dirty = true,
    W = 1,
    H = 1,
    mx = 0,
    my = 0,
    tx = 0,
    ty = 0,
    t0 = performance.now(),
    vis = true,
    p = 0,
    dead = false;
  new T.TextureLoader().load(
    innerWidth < 700 && devicePixelRatio < 2.5 ? 'img/godown-a-m.jpg' : 'img/godown-a.jpg',
    (t) => {
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      img = t.image.width / t.image.height;
      mat.map = t;
      mat.needsUpdate = true;
      dirty = true;
      photo.userData.t = performance.now();
    },
  );
  const size = () => {
    const b = canvas.parentElement;
    W = b.clientWidth;
    H = b.clientHeight;
    r.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas.parentElement);
  size();
  const io2 = new IntersectionObserver((e) => {
    vis = e[0].isIntersecting;
    if (vis) loop();
  });
  io2.observe(section);
  if (matchMedia('(hover:hover)').matches)
    section.addEventListener('pointermove', (e) => {
      tx = e.clientX / W - 0.5;
      ty = e.clientY / H - 0.5;
      dirty = true;
    });
  function frame(now) {
    const b = section.getBoundingClientRect();
    if (!b.height) return; // home page not showing
    const np = clamp(-b.top / Math.max(1, b.height - innerHeight));
    if (np !== p) {
      p = np;
      dirty = true;
    }
    mx += (tx - mx) * 0.07;
    my += (ty - my) * 0.07;
    if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.002) dirty = true;
    const a = clamp((now - t0) / 1700),
      fade = photo.userData.t ? clamp((now - photo.userData.t) / 600) : 0;
    if (a < 1 || fade < 1) dirty = true;
    if (!dirty) return;
    dirty = false;
    const vh = 2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.z,
      vw = vh * cam.aspect,
      tall = H > W * 0.95,
      px = vh / H,
      spot = room();
    // The gate starts inside the free space beside the text, then grows to fill the window.
    const s0 = (spot.size * px) / 5.8,
      s1 = (vh / 5.7) * 1.3;
    const o = io(seg(p, 0.1, 0.72)),
      s = s0 + (s1 - s0) * io(seg(p, 0.16, 0.82));
    root.scale.setScalar(s);
    root.position.set((spot.x - W / 2) * px * (1 - o), (H / 2 - spot.y) * px * (1 - o), 0);
    const calm = 1 - seg(p, 0.05, 0.5);
    root.rotation.set(
      (my * 0.22 + 0.05) * calm,
      (mx * 0.5 - (tall ? 0.3 : 0.42) * out(a) - (1 - out(a)) * 1.1) * calm,
      0,
    );
    const half = vw / 2 / s1 + 0.6,
      open = o * half + (1 - out(seg(a, 0, 0.6))) * 0.0;
    L.position.x = -open;
    R.position.x = open;
    const e = out(seg(a, 0.25, 1));
    beacon.position.set(0, (1 - e) * 5 + seg(p, 0.3, 0.75) * 5.2, seg(p, 0.12, 0.6) * 2.4);
    beacon.rotation.y = (1 - e) * Math.PI * 1.5 + io(seg(p, 0.04, 0.6)) * Math.PI * 2;
    beacon.visible = p < 0.76;
    const pw = 2 * (2.35 + open),
      ph = 5.76;
    photo.scale.set(pw, ph, 1);
    mat.opacity = mat.map ? fade : 0;
    if (mat.map) {
      const ar = pw / ph;
      if (ar > img) {
        mat.map.repeat.set(1, img / ar);
        mat.map.offset.set(0, (1 - img / ar) * 0.45);
      } else {
        mat.map.repeat.set(ar / img, 1);
        mat.map.offset.set((1 - ar / img) / 2, 0);
      }
    }
    onP(p);
    r.render(scene, cam);
    if (!frame.on && (mat.map || now - t0 > 4000)) {
      frame.on = 1;
      t0 = now;
      document.documentElement.classList.add('gl');
    }
  }
  // A weak phone should get the light version, not a stutter. Judge the first frames, only before any scrolling.
  let last = 0,
    ms = [];
  const judge = (n) => {
    if (ms.done) return;
    if (p > 0) {
      ms.done = 1;
      return;
    }
    if (last && frame.on) ms.push(n - last);
    last = n;
    if (ms.length === 12) {
      ms.done = 1;
      if (ms.reduce((a, b) => a + b) / 12 > 110) {
        dead = true;
        ro.disconnect();
        io2.disconnect();
        r.dispose();
        r.forceContextLoss();
        slow();
      }
    }
  };
  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    const f = (n) => {
      if (!vis || dead) return;
      frame(n);
      judge(n);
      if (dead) return;
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    dead = true;
    document.documentElement.classList.add('nogl');
  });
  loop();
  return {
    redraw() {
      dirty = true;
    },
  };
}
