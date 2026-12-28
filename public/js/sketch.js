// Graphite drawings of our own building. A pen shades them in with quick strokes, then people walk through the finished drawing.
// The pen has weight: it swings behind the hand, and drops and settles when the hand lets go.
import { $$, calm } from './ui.js';
const TIP = [7.69, 62.3], // where the point sits in the picture of the pen, in percent
  // where feet go in the door drawing: x, y and size of one metre, as parts of the picture. From scripts/pencil.py
  KERB = [
    [1.3265, 0.9115, 0.10289],
    [1.0773, 0.8915, 0.09406],
    [0.8674, 0.8747, 0.08662],
    [0.6883, 0.8603, 0.08028],
    [0.5336, 0.8479, 0.0748],
    [0.3987, 0.8371, 0.07002],
    [0.28, 0.8276, 0.06581],
    [0.1748, 0.8192, 0.06209],
    [0.0808, 0.8117, 0.05876],
    [-0.0035, 0.8049, 0.05577],
    [-0.0798, 0.7988, 0.05307],
  ],
  FLOOR = [...Array(11)].map((_, i) => [-0.1 + i * 0.12, 0.93, 0.125]);
// n moments in a step, feet inside one frame, metres a second, seconds a step. They were recorded from real people
const MAN = { f: 'walk-a', n: 20, w: 328, h: 240, fx: 260, fy: 222, tall: 201, speed: 1.321, stride: 1.15 },
  WOMAN = { f: 'walk-b', n: 20, w: 319, h: 229, fx: 235, fy: 210, tall: 190, speed: 1.044, stride: 1.15 };
const SET = {
  air: { r: [1100, 807], rest: [0.1, 0.2] },
  door: {
    r: [1100, 807],
    rest: [0.9, 0.3],
    path: KERB,
    who: [
      [MAN, 1, 7],
      [WOMAN, -1, 15],
    ],
  },
  hall: { r: [1100, 585], rest: [0.86, 0.2], path: FLOOR, who: [[WOMAN, 1, 3]] },
};
const load = (s) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = `/img/sheet/${s}.webp`;
  });
export async function sketch(el) {
  const S = SET[el.dataset.draw],
    [w, h] = S.r,
    still = calm(),
    c = document.createElement('canvas'),
    pen = new Image();
  c.setAttribute('aria-hidden', 'true');
  pen.src = '/img/tools/pen.webp';
  pen.className = 'tool pen';
  pen.alt = '';
  el.style.aspectRatio = `${w}/${h}`;
  el.append(c);
  const art = await load(el.dataset.draw).catch(() => null);
  if (!art) return;
  const crowd = still
    ? []
    : await Promise.all((S.who || []).map(async (p) => [...p, await load(p[0].f).catch(() => null)]));
  const k = Math.min(1, (el.clientWidth * Math.min(devicePixelRatio, 2)) / w) || 1,
    W = (c.width = Math.round(w * k)),
    H = (c.height = Math.round(h * k)),
    g = c.getContext('2d'),
    paper = document.createElement('canvas'),
    m = document.createElement('canvas');
  // the mask is what the pen has covered so far; it can be small
  m.width = 300;
  m.height = Math.round((300 * h) / w);
  const q = m.getContext('2d');
  paper.width = W;
  paper.height = H;
  const pg = paper.getContext('2d');
  if (still) return g.drawImage(art, 0, 0, W, H);
  el.append(pen);
  // the hand goes to and fro across the sheet, each stroke a little off the last
  const P = [],
    n = 15,
    mw = m.width,
    mh = m.height,
    lean = mh * 0.42;
  for (let i = 0; i <= n; i++) {
    const x = ((mw + lean) * i) / n,
      j = () => (Math.random() - 0.5) * 12,
      a = [x - lean + j(), mh + 8 + j()],
      b = [x + j(), -8 + j()];
    P.push(...(i % 2 ? [a, b] : [b, a]));
  }
  const D = [0];
  for (let i = 1; i < P.length; i++)
    D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const all = D.at(-1);
  q.lineCap = q.lineJoin = 'round';
  q.lineWidth = ((mw + lean) / n) * 1.55;
  let at = 0,
    i = 1,
    last = 0,
    t = 0,
    seen = false,
    raf = 0,
    done = false,
    street = 0;
  // the pen: place, speed, swing
  const o = { x: P[0][0] / mw, y: P[0][1] / mh, vx: 0, vy: 0, r: 0, vr: 0, z: 0, vz: 0 };
  const PW = 0.2; // pen width as a part of the drawing
  const put = () =>
    (pen.style.transform = `translate(${((o.x - (TIP[0] / 100) * PW) / PW) * 100}%, ${(o.y * el.clientHeight - (TIP[1] / 100) * pen.offsetHeight - o.z).toFixed(1)}px) rotate(${o.r.toFixed(2)}deg)`);
  const follow = (tx, ty, dt, stiff, drag) => {
    const ax = (tx - o.x) * stiff - o.vx * drag,
      ay = (ty - o.y) * stiff - o.vy * drag;
    o.vx += ax * dt;
    o.vy += ay * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    // the back of the pen lags behind the point
    o.vr += (-ax * 0.55 - o.r * 90 - o.vr * 9) * dt;
    o.r = Math.max(-16, Math.min(16, o.r + o.vr * dt));
  };
  const people = (ctx) => {
    for (const [p, way, from, im] of crowd) {
      if (!im) continue;
      const L = S.path,
        span = (L.length - 1) * 2, // metres
        u = (((from + street * p.speed * way) % span) + span) % span,
        a = Math.min(L.length - 2, Math.floor(u / 2)),
        f = u / 2 - a,
        [x, y, s] = L[a].map((v, j) => v + (L[a + 1][j] - v) * f),
        z = (s * 1.72 * W) / p.tall,
        fr = Math.floor((street / p.stride) * p.n) % p.n,
        flip = (el.dataset.draw === 'door' ? 1 : -1) * way * (p === MAN ? 1 : -1) < 0;
      ctx.save();
      ctx.globalAlpha = Math.min(1, street * 1.6, u / 1.2, (span - u) / 1.2);
      ctx.translate(x * W, y * H);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(im, fr * p.w, 0, p.w, p.h, -p.fx * z, -p.fy * z, p.w * z, p.h * z);
      ctx.restore();
    }
  };
  const frame = (now) => {
    raf = 0;
    if (!el.isConnected) return;
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    t += dt;
    if (at < all) {
      // quick in the middle of a stroke, slower where it turns, all of it in about a second and a half
      const to = Math.min(all, at + (all / 1.45) * dt);
      q.beginPath();
      q.moveTo(...point(at));
      while (i < P.length && D[i] <= to) q.lineTo(...P[i++]);
      q.lineTo(...point(to));
      q.stroke();
      at = to;
      const [x, y] = point(at);
      follow(x / mw, Math.max(0, Math.min(1, y / mh)), dt, 900, 46);
      pg.globalCompositeOperation = 'copy';
      pg.drawImage(m, 0, 0, W, H);
      pg.globalCompositeOperation = 'source-in';
      pg.drawImage(art, 0, 0, W, H);
      g.clearRect(0, 0, W, H);
      g.globalAlpha = 0.16;
      g.drawImage(art, 0, 0, W, H);
      g.globalAlpha = 1;
      g.drawImage(paper, 0, 0);
      if (at >= all) o.z = 26; // the hand lets go
    } else {
      street += dt;
      follow(S.rest[0], S.rest[1], dt, 60, 13);
      o.vz -= 900 * dt;
      o.z += o.vz * dt;
      if (o.z < 0) {
        o.z = 0;
        if (o.vz < -40) o.vr += 60 * Math.sign(o.r || 1);
        o.vz *= -0.38;
      }
      if (crowd.length || !done) {
        g.clearRect(0, 0, W, H);
        g.drawImage(art, 0, 0, W, H);
        people(g);
      }
      done = Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(o.vr) + Math.abs(o.vz) < 0.4 && o.z < 0.5;
    }
    put();
    if (seen && (!done || crowd.length)) raf = requestAnimationFrame(frame);
  };
  const point = (d) => {
    let j = 1;
    while (j < D.length - 1 && D[j] < d) j++;
    const f = (d - D[j - 1]) / (D[j] - D[j - 1] || 1);
    return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f];
  };
  g.globalAlpha = 0.16;
  g.drawImage(art, 0, 0, W, H);
  g.globalAlpha = 1;
  put();
  new IntersectionObserver(
    ([e], ob) => {
      if (!el.isConnected) return ob.disconnect();
      seen = e.isIntersecting;
      if (seen && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  ).observe(el);
}
export const sketches = (root) => $$('[data-draw]', root).forEach(sketch);
