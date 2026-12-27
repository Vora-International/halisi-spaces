// The landlord's building in 3D. One door per unit, coloured by who has paid.
// When a payment comes in, that unit slides out, turns its new colour and slides home.
import * as T from '../vendor/three.module.min.js';
function env(r) {
  const s = new T.Scene();
  s.background = new T.Color(0xd9d2cd);
  for (const [i, x, y, z, w, h] of [
    [5, -5, 8, 6, 8, 5],
    [2, 8, 3, 3, 3, 8],
    [1.4, 0, 1, 12, 9, 4],
  ]) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }),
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
export const COL = { paid: '#fffdfb', part: '#e8a62c', owing: '#b8202f', empty: '#5b4a52', due: '#cdb6aa' };
const light = (s) => s === 'paid' || s === 'part' || s === 'due',
  settle = (t) => 1 - (1 - t) ** 4,
  smooth = (t) => t * t * (3 - 2 * t),
  clamp = (v) => Math.min(1, Math.max(0, v));
// A box with softened edges. Real plaster never has a razor edge, and the light shows it.
function slab(w, h, d, b = 0.022) {
  const x = w / 2 - b,
    y = h / 2 - b,
    g = new T.ExtrudeGeometry(
      new T.Shape(
        [
          [-x, -y],
          [x, -y],
          [x, y],
          [-x, y],
        ].map((a) => new T.Vector2(...a)),
      ),
      { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3 },
    );
  g.translate(0, 0, -d / 2 + b);
  return g;
}
// opts.from: the colours before the last change. opts.month: play a month of payments once. opts.onPaid(n): doors settled so far.
export function block(host, { units, floors, per, status, pick, selected, spin, from, month, onPaid }) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
    r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping;
  host.append(r.domElement);
  r.domElement.setAttribute('aria-label', '3D view of the building. The same units are listed beside it.');
  r.domElement.setAttribute('role', 'img');
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 0.1, 300),
    g = new T.Group();
  sc.add(g);
  sc.environment = env(r);
  const w = 1.25,
    h = 1.15,
    d = 2,
    W = per * w,
    Hh = floors * h,
    span = Math.hypot(W, Hh + 3) / 2 + 2.4,
    sun = new T.DirectionalLight(0xfff1e6, 2.5);
  sun.position.set(-7, 12, 9).multiplyScalar(Math.max(1, span / 9));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const q = sun.shadow.camera;
  q.left = q.bottom = -span;
  q.right = q.top = span;
  q.far = 80;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sc.add(sun);
  const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }),
    wall = mat('#ecd2c5'),
    dark = mat('#201b26', { roughness: 0.42 }),
    steel = mat('#2b2530', { roughness: 0.4, metalness: 0.6 }),
    frame = mat('#f7f1ed', { roughness: 0.6 }),
    glass = mat('#39324a', { roughness: 0.08, metalness: 0.55 }),
    shut = mat('#3a2f36', { roughness: 0.9 }),
    mesh = (geo, m, shadow = true) => {
      const x = new T.Mesh(geo, m);
      x.castShadow = shadow;
      x.receiveShadow = true;
      return x;
    };
  const tag = (t, ink) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.font = '600 62px Schibsted,Arial';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = ink;
    x.fillText(t, 64, 68);
    const k = new T.CanvasTexture(c);
    k.colorSpace = T.SRGBColorSpace;
    k.anisotropy = 4;
    return k;
  };
  const G = {
    cell: slab(w - 0.1, h - 0.16, d - 0.1),
    lab: new T.PlaneGeometry(0.52, 0.52),
    fr: slab(0.42, 0.58, 0.06, 0.012),
    gl: new T.PlaneGeometry(0.33, 0.49),
    bar: new T.BoxGeometry(0.018, 0.49, 0.018),
    sill: slab(0.5, 0.045, 0.12, 0.01),
  };
  const label = (id, st) =>
    new T.MeshBasicMaterial({
      map: tag(id, light(st) ? '#14121a' : '#ffffff'),
      transparent: true,
      toneMapped: false,
    });
  // the order in which people pay: everyone is due on the 1st, then the money comes in
  const start = units.map((u, i) => {
      const s = status(u);
      return still ? s : month ? (s === 'empty' ? s : 'due') : (from?.[i] ?? s);
    }),
    order = units
      .map((_, i) => [Math.abs(Math.sin((i + 1) * 78.233) * 43758.5) % 1, i])
      .sort((a, b) => a[0] - b[0])
      .map((a) => a[1])
      .filter((i) => start[i] !== status(units[i]));
  const cells = units.map((u, i) => {
    const f = Math.floor(i / per),
      n = i % per,
      st = start[i],
      b = mesh(G.cell, mat(COL[st], { roughness: 0.55 }));
    b.position.set((n + 0.5) * w - W / 2, f * h + h / 2 - Hh / 2, 0);
    const lab = new T.Mesh(G.lab, label(u.id, st));
    lab.position.set(-0.25, 0.04, d / 2 - 0.044);
    const fr = mesh(G.fr, frame, false),
      gl = mesh(G.gl, st === 'empty' ? shut : glass, false),
      bar = mesh(G.bar, frame, false),
      sill = mesh(G.sill, frame, false);
    fr.position.set(0.3, 0.05, d / 2 - 0.045);
    gl.position.set(0.3, 0.05, d / 2 - 0.013);
    bar.position.set(0.3, 0.05, d / 2 - 0.006);
    sill.position.set(0.3, -0.255, d / 2 - 0.01);
    b.add(lab, fr, gl, bar, sill);
    b.userData = { i, z: 0, push: 0, lab, gl, st, turn: null };
    g.add(b);
    return b;
  });
  const deck = slab(W + 0.4, 0.13, d + 0.72, 0.02);
  for (let f = 0; f <= floors; f++) {
    const s = mesh(deck, wall);
    s.position.set(0, f * h - Hh / 2, 0.16);
    g.add(s);
  }
  const end = slab(0.15, Hh, d + 0.34, 0.02);
  for (const x of [-1, 1]) {
    const s = mesh(end, wall);
    s.position.set(x * (W / 2 + 0.075), 0, 0);
    g.add(s);
  }
  // steel balcony rails, drawn together so they cost almost nothing
  const posts = per * 6 + 1,
    rail = new T.InstancedMesh(new T.BoxGeometry(0.016, 0.3, 0.016), steel, posts * floors),
    top = new T.InstancedMesh(new T.BoxGeometry(W + 0.3, 0.026, 0.03), steel, floors),
    M = new T.Matrix4();
  for (let f = 0; f < floors; f++) {
    const y = f * h - Hh / 2 + 0.065;
    for (let k = 0; k < posts; k++)
      rail.setMatrixAt(
        f * posts + k,
        M.makeTranslation((k / (posts - 1) - 0.5) * (W + 0.28), y + 0.15, d / 2 + 0.47),
      );
    top.setMatrixAt(f, M.makeTranslation(0, y + 0.31, d / 2 + 0.47));
  }
  rail.castShadow = top.castShadow = true;
  g.add(rail, top);
  // parapet, and the black water tanks on every Nairobi roof
  const para = mesh(slab(W + 0.4, 0.26, 0.1, 0.02), wall);
  para.position.set(0, Hh / 2 + 0.18, d / 2 + 0.42);
  g.add(para);
  const tank = new T.LatheGeometry(
      [
        [0, 0],
        [0.4, 0],
        [0.42, 0.04],
        [0.42, 0.24],
        [0.405, 0.27],
        [0.42, 0.3],
        [0.42, 0.52],
        [0.405, 0.55],
        [0.42, 0.58],
        [0.42, 0.74],
        [0.38, 0.84],
        [0.17, 0.95],
        [0.16, 1.02],
        [0, 1.03],
      ].map((a) => new T.Vector2(...a)),
      40,
    ),
    legs = new T.BoxGeometry(0.9, 0.22, 0.9);
  for (const x of per > 3 ? [-0.3, -0.12, 0.34] : [-0.2]) {
    const s = mesh(legs, wall),
      t = mesh(tank, dark);
    s.position.set(x * W, Hh / 2 + 0.17, -0.3);
    t.position.set(x * W, Hh / 2 + 0.28, -0.3);
    g.add(s, t);
  }
  const gr = new T.Mesh(
    new T.PlaneGeometry(160, 160),
    new T.ShadowMaterial({ opacity: 0.2, color: 0x4a2a1c }),
  );
  gr.rotation.x = -Math.PI / 2;
  gr.position.y = -Hh / 2 - 0.066;
  gr.receiveShadow = true;
  sc.add(gr);
  let ry = -0.62,
    ty = -0.5,
    drag = null,
    vis = false,
    raf = 0,
    sel = selected ?? -1,
    hov = -1,
    alive = true,
    t0 = 0;
  const count = () => onPaid?.(cells.filter((c) => c.userData.st === 'paid').length);
  // schedule each change once the building is on screen
  const begin = (now) => {
    t0 = now;
    const gap = Math.min(110, 2400 / Math.max(1, order.length));
    order.forEach((i, n) => {
      cells[i].userData.turn = { at: now + (month ? 700 : 260) + n * gap, to: status(units[i]), swap: false };
    });
  };
  const A = new T.Color(),
    Z = new T.Color();
  const advance = (c, now) => {
    const u = c.userData,
      k = u.turn;
    if (!k) return false;
    const t = clamp((now - k.at) / 760);
    if (t <= 0) return true;
    // out quickly, home slowly
    u.push = t < 0.3 ? settle(t / 0.3) * 0.42 : 0.42 * (1 - smooth((t - 0.3) / 0.7));
    c.material.color.copy(A.set(COL[u.st])).lerp(Z.set(COL[k.to]), smooth(clamp((t - 0.12) / 0.34)));
    if (!k.swap && t > 0.28) {
      k.swap = true;
      u.lab.material.map.dispose();
      u.lab.material.dispose();
      u.lab.material = label(units[u.i].id, k.to);
      u.gl.material = k.to === 'empty' ? shut : glass;
      const n = cells.filter(
        (x) => (x.userData.turn?.swap ? x.userData.turn.to : x.userData.st) === 'paid',
      ).length;
      onPaid?.(n);
    }
    if (t >= 1) {
      u.st = k.to;
      u.turn = null;
      u.push = 0;
    }
    return true;
  };
  const size = () => {
    const a = host.clientWidth,
      b = host.clientHeight;
    if (!a || !b) return;
    r.setSize(a, b, false);
    cam.aspect = a / b;
    const f = Math.tan((cam.fov * Math.PI) / 360),
      D = Math.max((W + (cam.aspect < 1.5 ? 1.3 : 2.6)) / 2 / (f * cam.aspect), (Hh + 3.6) / 2 / f);
    cam.position.set(0, D * 0.2, D * 1.04);
    cam.lookAt(0, 0.2, 0);
    cam.updateProjectionMatrix();
    draw();
  };
  const ray = new T.Raycaster(),
    hit = (e) => {
      const b = r.domElement.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, (-(e.clientY - b.top) / b.height) * 2 + 1),
        cam,
      );
      const x = ray.intersectObjects(cells, false)[0];
      return x ? x.object.userData.i : -1;
    };
  const el = r.domElement;
  el.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, r: ty, m: 0 };
  });
  const mv = (e) => {
    if (drag) {
      drag.m = Math.max(drag.m, Math.abs(e.clientX - drag.x));
      ty = Math.max(-1.1, Math.min(1.1, drag.r + (e.clientX - drag.x) * 0.006));
    } else if (e.target === el && e.pointerType === 'mouse') {
      hov = hit(e);
      el.style.cursor = hov >= 0 && pick ? 'pointer' : 'grab';
    }
  };
  const up = (e) => {
    if (drag && drag.m < 7 && e.target === el && pick) {
      const i = hit(e);
      if (i >= 0) pick(i);
    }
    drag = null;
  };
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up);
  const cancel = () => (drag = null);
  addEventListener('pointercancel', cancel);
  const leave = () => (hov = -1);
  el.addEventListener('pointerleave', leave);
  const draw = () => r.render(sc, cam);
  let last = 0;
  function f(now) {
    if (!alive) return;
    if (!host.isConnected) {
      dispose();
      return;
    }
    if (!vis) return;
    const dt = Math.min(3, last ? (now - last) / 16.7 : 1); // same speed on a 60 or 120 Hz screen
    last = now;
    if (!t0) begin(now);
    if (spin && !drag && !still) {
      const b = host.getBoundingClientRect();
      ty = -0.75 + 1.3 * clamp(1 - (b.top + b.height) / (innerHeight + b.height));
    }
    ry += (ty - ry) * (1 - 0.9 ** dt);
    g.rotation.y = ry;
    let mvd = Math.abs(ty - ry) > 0.0005;
    cells.forEach((c, i) => {
      if (advance(c, now)) mvd = true;
      const u = c.userData,
        z = i === sel ? 0.42 : i === hov && pick ? 0.2 : 0;
      if (Math.abs(u.z - z) > 0.002) {
        u.z += (z - u.z) * (still ? 1 : 1 - 0.82 ** dt);
        mvd = true;
      }
      if (c.position.z !== u.z + u.push) c.position.z = Math.min(0.42, u.z + u.push);
    });
    if (mvd || f.n !== ry) {
      f.n = ry;
      draw();
    }
    raf = requestAnimationFrame(f);
  }
  const ro = new ResizeObserver(size);
  ro.observe(host);
  const ob = new IntersectionObserver(
    (e) => {
      vis = e[0].isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      if (vis) raf = requestAnimationFrame(f);
    },
    { threshold: 0.12 },
  );
  ob.observe(host);
  function dispose() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    ob.disconnect();
    removeEventListener('pointermove', mv);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', cancel);
    sc.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    r.dispose();
    r.forceContextLoss();
    el.remove();
  }
  size();
  count();
  return {
    select(i) {
      sel = i;
    },
    dispose,
  };
}
