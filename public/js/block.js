// Halisi Rent: the landlord's building in 3D. One box per unit, coloured by who has paid.
import * as T from '../vendor/three.module.min.js';
import { env } from './gate.js';
export const COL = { paid: '#fffdfb', part: '#e8a62c', owing: '#b8202f', empty: '#5b4a52' };
export function block(host, { units, floors, per, status, pick, selected, spin }) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping;
  host.append(r.domElement);
  r.domElement.setAttribute('aria-label', '3D view of the building. The same units are listed beside it.');
  r.domElement.setAttribute('role', 'img');
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 0.1, 200),
    g = new T.Group();
  sc.add(g);
  sc.environment = env(
    r,
    [
      [0xffffff, 5, -5, 8, 6, 8, 5],
      [0xffffff, 2, 8, 3, 3, 3, 8],
    ],
    0xd8cfc8,
  );
  const sun = new T.DirectionalLight(0xfff1e6, 2.6);
  sun.position.set(-7, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const q = sun.shadow.camera;
  q.left = q.bottom = -11;
  q.right = q.top = 11;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sc.add(sun);
  const w = 1.25,
    h = 1.15,
    d = 2,
    W = per * w,
    Hh = floors * h,
    box = (a, b, c, m) => {
      const x = new T.Mesh(new T.BoxGeometry(a, b, c), m);
      x.castShadow = x.receiveShadow = true;
      return x;
    },
    M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const wall = M('#e9cdbf'),
    dark = M('#201b26', { roughness: 0.35 }),
    glass = M('#4a4356', { roughness: 0.15, metalness: 0.4 }),
    tex = (t) => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const x = c.getContext('2d');
      x.font = '600 62px Schibsted,Arial';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = t[1];
      x.fillText(t[0], 64, 68);
      const k = new T.CanvasTexture(c);
      k.colorSpace = T.SRGBColorSpace;
      return k;
    };
  const cells = units.map((u, i) => {
    const f = Math.floor(i / per),
      n = i % per,
      st = status(u),
      m = M(COL[st], { roughness: 0.5 }),
      b = box(w - 0.1, h - 0.16, d - 0.1, m);
    b.position.set((n + 0.5) * w - W / 2, f * h + h / 2 - Hh / 2, 0);
    b.userData = { i, z: 0 };
    const lab = new T.Mesh(
      new T.PlaneGeometry(0.52, 0.52),
      new T.MeshBasicMaterial({
        map: tex([u.id, st === 'paid' || st === 'part' ? '#14121a' : '#ffffff']),
        transparent: true,
        toneMapped: false,
      }),
    );
    lab.position.set(-0.24, 0.05, d / 2 - 0.04);
    b.add(lab);
    const win = box(0.34, 0.5, 0.03, st === 'empty' ? M('#3a2f36') : glass);
    win.position.set(0.3, 0.04, d / 2 - 0.05);
    win.castShadow = false;
    b.add(win);
    g.add(b);
    return b;
  });
  for (let f = 0; f <= floors; f++) {
    const s = box(W + 0.36, 0.12, d + 0.62, wall);
    s.position.set(0, f * h - Hh / 2, 0.12);
    g.add(s);
  }
  for (const x of [-1, 1]) {
    const s = box(0.14, Hh, d + 0.3, wall);
    s.position.set(x * (W / 2 + 0.07), 0, 0);
    g.add(s);
  }
  // the black water tanks on every Nairobi roof
  [-0.3, -0.12, 0.34].forEach((x, i) => {
    const t = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.8, 28), dark);
    t.castShadow = true;
    t.position.set(x * W, Hh / 2 + 0.52, -0.25);
    g.add(t);
    const c = new T.Mesh(new T.CylinderGeometry(0.12, 0.4, 0.2, 28), dark);
    c.position.set(x * W, Hh / 2 + 1.0, -0.25);
    g.add(c);
  });
  const gr = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.17 }));
  gr.rotation.x = -Math.PI / 2;
  gr.position.y = -Hh / 2 - 0.07;
  gr.receiveShadow = true;
  sc.add(gr);
  let ry = -0.5,
    ty = -0.5,
    drag = null,
    vis = false,
    raf = 0,
    sel = selected ?? -1,
    hov = -1,
    alive = true;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const size = () => {
    const a = host.clientWidth,
      b = host.clientHeight;
    if (!a || !b) return;
    r.setSize(a, b, false);
    cam.aspect = a / b;
    const f = Math.tan((cam.fov * Math.PI) / 360),
      D = Math.max((W + 2.6) / 2 / (f * cam.aspect), (Hh + 3.6) / 2 / f);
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
  addEventListener('pointercancel', () => (drag = null));
  const draw = () => r.render(sc, cam);
  function f() {
    if (!alive) return;
    if (!host.isConnected) {
      dispose();
      return;
    }
    if (!vis) return;
    if (spin && !drag && !still) {
      const b = host.getBoundingClientRect();
      ty = -0.75 + 1.3 * Math.max(0, Math.min(1, 1 - (b.top + b.height) / (innerHeight + b.height)));
    }
    ry += (ty - ry) * 0.1;
    g.rotation.y = ry;
    let mvd = Math.abs(ty - ry) > 0.0005;
    cells.forEach((c, i) => {
      const z = i === sel ? 0.75 : i === hov && pick ? 0.25 : 0;
      if (Math.abs(c.userData.z - z) > 0.002) {
        c.userData.z += (z - c.userData.z) * (still ? 1 : 0.16);
        c.position.z = c.userData.z;
        mvd = true;
      }
    });
    if (mvd || f.n !== ry) {
      f.n = ry;
      draw();
    }
    raf = requestAnimationFrame(f);
  }
  const ro = new ResizeObserver(size);
  ro.observe(host);
  const ob = new IntersectionObserver((e) => {
    vis = e[0].isIntersecting;
    cancelAnimationFrame(raf);
    if (vis) raf = requestAnimationFrame(f);
  });
  ob.observe(host);
  function dispose() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    ob.disconnect();
    removeEventListener('pointermove', mv);
    removeEventListener('pointerup', up);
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
  return {
    select(i) {
      sel = i;
    },
    dispose,
  };
}
