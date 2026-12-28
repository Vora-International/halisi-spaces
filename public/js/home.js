// Front page motion. Everything follows the scroll position, runs backwards too, and rests when you rest.
import { $, $$, calm } from './ui.js';
const cl = (v, a = 0, b = 1) => Math.min(1, Math.max(0, (v - a) / (b - a))),
  io = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2),
  out = (v) => 1 - (1 - v) ** 3;
export function motion(home) {
  const open = $('#open'),
    lead = $('#lead'),
    bld = $('#bld'),
    phone = $('#ph1'),
    long = $('#ph1 img'),
    words = $('#slide'),
    wave = $('#wave path'),
    notes = $$('.note'),
    say = $('#say p'),
    wide = $('#wide'),
    cks = $$('.ck'),
    tapes = $$('.see [data-m]'),
    ph2 = $('#ph2'),
    nums = $$('[data-n]'),
    row = $('#feat'),
    own = $('#own .calc'),
    still = calm();
  say.innerHTML = say.textContent
    .split(' ')
    .map((w) => `<span>${w}</span>`)
    .join(' ');
  const spans = $$('span', say);
  // numbers count up once, when you reach them
  const count = (el) => {
    const n = +el.dataset.n,
      t0 = performance.now(),
      tick = (t) => {
        const k = cl((t - t0) / 1100);
        el.textContent = Math.round(n * out(k));
        if (k < 1) requestAnimationFrame(tick);
      };
    requestAnimationFrame(tick);
  };
  if (!still) nums.forEach((n) => seen(n, count));
  function seen(el, f) {
    new IntersectionObserver(
      ([e], o) => {
        if (e.isIntersecting) {
          o.disconnect();
          f(el);
        }
      },
      { threshold: 0.6 },
    ).observe(el);
  }
  let H,
    W,
    ph,
    peek,
    len,
    now = null,
    raf = 0;
  const size = () => {
    H = $('#open .stage').offsetHeight || innerHeight;
    W = innerWidth;
    ph = phone.offsetHeight;
    peek = H < 520 ? 0 : Math.min(230, Math.max(110, H * 0.19));
    const X = (v) => ((v / 1440) * W).toFixed(1),
      Y = (v) => ((v / 900) * H).toFixed(1),
      at = (...a) => a.map((v, i) => (i % 2 ? Y(v) : X(v))).join(' ');
    wave.setAttribute(
      'd',
      `M${at(-20, 640)}C${at(180, 560, 260, 700, 420, 690)}S${at(650, 470, 800, 500)}S${at(950, 760, 1130, 740)}S${at(1320, 550, 1460, 570)}`,
    );
    len = wave.getTotalLength();
    wave.style.strokeDasharray = len;
  };
  const hero = (p) => {
    const a = io(cl(p, 0, 0.36)),
      rest = H / 2 + ph / 2 - peek;
    lead.style.transform = `translateY(${-a * H * 0.5}px)`;
    lead.style.opacity = 1 - cl(p, 0.03, 0.2);
    lead.style.visibility = p > 0.2 ? 'hidden' : '';
    bld.style.transform = `translateY(${-a * H * 0.34}px) scale(${1 + a * 0.05})`;
    bld.style.opacity = 1 - cl(p, 0.1, 0.32);
    phone.style.transform = `translate(-50%,-50%) translateY(${(1 - a) * rest}px)`;
    long.style.transform = `translateY(${-io(cl(p, 0.42, 0.92)) * Math.max(0, long.offsetHeight - long.parentElement.offsetHeight)}px)`;
    const x = cl(p, 0.16, 0.98);
    words.style.transform = `translate(${W * 1.02 - x * (W * 0.05 + words.offsetWidth)}px,-50%)`;
    const drawn = io(cl(p, 0.3, 1));
    wave.style.strokeDashoffset = len * (1 - drawn);
    wave.style.visibility = drawn > 0.001 ? 'visible' : 'hidden';
    notes.forEach((n, i) => {
      const k = out(cl(p, 0.32 + i * 0.05, 0.42 + i * 0.05));
      n.style.opacity = k;
      n.style.transform = `translate(${(i % 2 ? 1 : -1) * (1 - k) * -40}px,${(1 - k) * 16}px) scale(${0.9 + k * 0.1})`;
    });
  };
  const target = () => cl(scrollY - open.offsetTop, 0, Math.max(1, open.offsetHeight - H));
  const step = () => {
    raf = 0;
    if (home.hidden) return;
    const t = target();
    now = now === null || Math.abs(t - now) < 0.0004 ? t : now + (t - now) * 0.16;
    hero(now);
    if (now !== t) raf = requestAnimationFrame(step);
  };
  const scroll = () => {
    if (home.hidden || still) return;
    if (!raf) raf = requestAnimationFrame(step);
    const b = say.getBoundingClientRect(),
      q = cl((H * 0.86 - b.top) / (b.height + H * 0.3)) * spans.length;
    spans.forEach((w, i) => w.style.setProperty('--o', cl(q - i)));
    const w = wide.getBoundingClientRect();
    wide.style.setProperty('--w', out(cl((H - w.top) / (H * 0.85))));
    cks.forEach((c, i) => {
      const t = c.parentElement.getBoundingClientRect().top + i * (c.offsetHeight + 16),
        p = out(cl((H * 0.95 - t) / (H * 0.72)));
      c.style.setProperty('--p', p);
      if (i < cks.length - 1)
        c.style.setProperty('--q', cl((H - t - c.offsetHeight) / Math.max(1, c.offsetHeight * 0.9)));
      if (i === 2) tapes.forEach((x) => (x.textContent = (x.dataset.m * p).toFixed(1) + x.dataset.w));
    });
    const f = ph2.parentElement.getBoundingClientRect();
    ph2.style.setProperty('--k', cl((H - f.top) / (H + f.height)));
    row.style.setProperty('--k', out(cl((H - row.getBoundingClientRect().top) / (H * 0.6))));
    own.style.setProperty('--k', out(cl((H - own.getBoundingClientRect().top) / (H * 0.7))));
  };
  // arrows move the row by one card
  const arrows = $$('[data-row]'),
    ends = () => {
      const max = row.scrollWidth - row.clientWidth;
      arrows[0].disabled = row.scrollLeft < 4;
      arrows[1].disabled = row.scrollLeft > max - 4;
    };
  arrows.forEach(
    (b) =>
      (b.onclick = () =>
        row.scrollBy({
          left: +b.dataset.row * ((row.firstElementChild?.offsetWidth || 300) + 20),
          behavior: still ? 'auto' : 'smooth',
        })),
  );
  row.addEventListener('scroll', ends, { passive: true });
  const fresh = () => {
    if (home.hidden) return;
    size();
    now = null;
    if (!still) {
      hero(target());
      scroll();
    }
    ends();
  };
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', fresh);
  document.fonts?.ready.then(fresh);
  long.addEventListener('load', fresh);
  return fresh;
}
