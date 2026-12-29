// The architect's sheet. When you reach a drawing, a real pen travels over the paper and draws it.
import { $, $$, calm } from './ui.js';
// where the point of each instrument sits in its picture, in percent
const PEN = { w: 15.6, h: 12.2, x: 7.69, y: 62.3 },
  COMPASS = { w: 16.4, h: 13.8, x: 13.41, y: 39.13, reach: 0.4268 };
// what lies on each drawing: name, left, top and width in percent, turn in degrees.
// ms: how long the pen takes. rest: where it stops, in percent
const DESK = {
  plan: {
    ms: 1500,
    pen: 24,
    rest: [63, 91],
    lie: [
      ['square', 62.5, -5, 37, 0],
      ['ruler', 4, 97, 80, -1.2],
      ['template', 85, 62, 20, 7],
    ],
  },
  word: { ms: 1700, pen: 14, rest: [67.4, 17.5], lie: [] },
  lost: { ms: 3200, pen: 11, rest: [55.6, 47], lie: [] },
  sign: { ms: 2600, pen: 14, rest: [80.5, 16], lie: [] },
  hero: { ms: 950, pen: 17, rest: [62.6, 13.6], lie: [] },
  sun: { ms: 2400, pen: 40, rest: [84, 82], lie: [], compass: [280, 260] },
};
const img = (n, css) =>
  `<img class="tool ${n}" src="/img/tools/${n}.webp" alt="" loading="lazy" draggable="false" style="${css}">`;
const wait = new WeakMap();
// draws these lines one after the other, with the point of the pen on the line
function ink(el, list, ms) {
  const conf = DESK[el.dataset.sheet],
    pen = $('.tool.pen', el),
    comp = $('.tool.compass', el),
    svg = $('svg', el),
    [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number),
    L = list.map((p) => p.getTotalLength()),
    W = L.map((l) => l ** 0.6),
    all = W.reduce((a, b) => a + b, 0) || 1;
  let at = 0;
  const part = W.map((w) => [at / all, (at += w) / all]);
  // the pen begins again from where it was left
  const now = (pen && wait.get(pen)) || [(conf.rest[0] / 100) * vw + vx, (conf.rest[1] / 100) * vh + vy];
  const put = (x, y, lift = 0) => {
    if (!pen) return;
    wait.set(pen, [x, y]);
    pen.style.transform = `translate(${((((x - vx) / vw) * 100 - (PEN.x * conf.pen) / 100) / conf.pen) * 100}%,${(((y - vy) / vw) * 100 - (((PEN.y * PEN.h) / PEN.w) * conf.pen) / 100) / (((conf.pen * PEN.h) / PEN.w) * 0.01) - lift}%)`;
  };
  return new Promise((done) => {
    let t0 = 0;
    const step = (t) => {
      t0 ||= t;
      if (!el.isConnected) return done();
      const p = Math.min(1, (t - t0) / ms),
        // starts gently and slows at the end, like a hand
        e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      let q = null;
      list.forEach((d, i) => {
        const [a, b] = part[i],
          k = Math.min(1, Math.max(0, (e - a) / (b - a)));
        d.style.strokeDashoffset = 1 - k;
        if (k > 0 && k < 1) q = [d, k * L[i], i];
      });
      if (q) {
        const z = q[0].getPointAtLength(q[1]);
        if (comp && q[0] === svg.firstElementChild) {
          const dx = z.x - conf.compass[0],
            dy = z.y - conf.compass[1],
            r = Math.hypot(dx, dy);
          if (Math.min(...[90, 150, 210].map((n) => Math.abs(n - r))) < 4)
            comp.style.transform = `rotate(${Math.atan2(dy, dx)}rad) scale(${r / 210})`;
        } else {
          // between two lines the pen lifts and crosses the paper instead of jumping
          const far = Math.hypot(z.x - now[0], z.y - now[1]);
          now[0] += (z.x - now[0]) * 0.42;
          now[1] += (z.y - now[1]) * 0.42;
          put(now[0], now[1], Math.min(4, far / 40));
        }
      }
      if (p < 1) return requestAnimationFrame(step);
      const x = (conf.rest[0] / 100) * vw + vx,
        y = (conf.rest[1] / 100) * vh + vy;
      if (pen) {
        pen.classList.add('glide');
        put(x, y);
        setTimeout(() => pen.classList.remove('glide'), 900);
      }
      done();
    };
    requestAnimationFrame(step);
  });
}
// draws the name, lets it rest, rubs it out and draws it again, but only while it is on the screen
async function again(el) {
  const rest = (ms) => new Promise((ok) => setTimeout(ok, ms)),
    list = $$('.d', el);
  let here = true;
  const eye = new IntersectionObserver(([e]) => (here = e.isIntersecting));
  eye.observe(el);
  el.classList.add('loop');
  while (el.isConnected) {
    await ink(el, list, 3400);
    do await rest(5000);
    while (!here || document.hidden);
    el.classList.add('rub');
    await rest(750);
    list.forEach((d) => (d.style.strokeDashoffset = 1));
    el.classList.remove('rub');
  }
  eye.disconnect();
}
const seen =
  'IntersectionObserver' in globalThis &&
  new IntersectionObserver(
    (l) =>
      l.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        seen.unobserve(el);
        el.classList.add('go');
        if (el.dataset.sheet === 'word' && matchMedia('(min-width: 1024px) and (hover: hover)').matches)
          return again(el);
        ink(el, $$('.d', el), DESK[el.dataset.sheet].ms);
      }),
    { rootMargin: '0px 0px -8% 0px' },
  );
// <div data-sheet="plan"> is filled with img/sheet/plan.svg and the instruments that belong to it
// A drawing further down is fetched when you come near it
const close = (el) =>
  new Promise((ok) => {
    if (!('IntersectionObserver' in window) || el.dataset.sheet === 'hero') return ok();
    new IntersectionObserver(
      ([e], o) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        ok();
      },
      { rootMargin: '900px 0px' },
    ).observe(el);
  });
export async function sheets(root) {
  await Promise.all(
    $$('[data-sheet]:not([data-in])', root).map(async (el) => {
      try {
        el.dataset.in = 1;
        await close(el);
        const conf = DESK[el.dataset.sheet],
          r = await fetch(`/img/sheet/${el.dataset.sheet}.svg`);
        if (!r.ok) return;
        el.insertAdjacentHTML(
          'afterbegin',
          (await r.text()) +
            conf.lie
              .map(([n, x, y, w, a]) => img(n, `left:${x}%;top:${y}%;width:${w}%;rotate:${a}deg`))
              .join('') +
            (conf.compass
              ? img(
                  'compass',
                  `left:${50 - COMPASS.x * (0.375 / COMPASS.reach)}%;top:${46.43 - ((COMPASS.y * COMPASS.h) / COMPASS.w) * (0.375 / COMPASS.reach)}%;width:${37.5 / COMPASS.reach}%;transform-origin:${COMPASS.x}% ${COMPASS.y}%;transform:rotate(-28deg)`,
                )
              : '') +
            img('pen', `width:${conf.pen}%;left:0;top:0`),
        );
        el.firstElementChild.setAttribute('aria-hidden', 'true');
        const [vx, vy, vw, vh] = $('svg', el).getAttribute('viewBox').split(' ').map(Number);
        // the pen waits at its resting place
        const pen = $('.tool.pen', el),
          x = conf.rest[0],
          y = (conf.rest[1] * vh) / vw;
        wait.set(pen, [(x / 100) * vw + vx, (conf.rest[1] / 100) * vh + vy]);
        pen.style.transform = `translate(${((x - (PEN.x * conf.pen) / 100) / conf.pen) * 100}%,${((y - (((PEN.y * PEN.h) / PEN.w) * conf.pen) / 100) / ((conf.pen * PEN.h) / PEN.w)) * 100}%)`;
        if (calm() || !seen) return el.classList.add('go', 'still');
        seen.observe(el);
      } catch {}
    }),
  );
}
// lets a visitor pick up the pencil and add a mark
export function pencil(box, button) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  let on = false,
    was = '',
    last = null;
  box.append(c);
  const fit = () => {
    const k = Math.min(devicePixelRatio, 2);
    c.width = box.clientWidth * k;
    c.height = box.clientHeight * k;
    g.scale(k, k);
    g.lineCap = 'round';
    g.strokeStyle = '#5a3fd0';
  };
  button.onclick = () => {
    on = !on;
    was ||= button.lastElementChild.textContent;
    if (on) fit();
    box.classList.toggle('pen', on);
    button.setAttribute('aria-pressed', on);
    button.lastElementChild.textContent = on ? 'Put the pencil down' : was;
  };
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    last = [e.offsetX, e.offsetY];
  };
  c.onpointermove = (e) => {
    if (!last) return;
    for (const p of e.getCoalescedEvents?.() || [e]) {
      const q = [p.offsetX, p.offsetY],
        l = Math.hypot(q[0] - last[0], q[1] - last[1]);
      // quick strokes are thin, slow ones press harder
      g.lineWidth = Math.max(1, 2.8 - l * 0.09);
      g.globalAlpha = 0.8;
      g.beginPath();
      g.moveTo(...last);
      g.lineTo(...q);
      g.stroke();
      last = q;
    }
  };
  c.onpointerup = c.onpointercancel = () => (last = null);
}
