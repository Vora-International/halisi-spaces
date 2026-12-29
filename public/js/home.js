// Front page motion. Everything follows the scroll position, runs backwards too, and rests when you rest.
import { $, $$, esc, calm } from './ui.js';
import { AREAS, liveProps, ksh, prop } from './store.js';
import { spot, MAP, face } from './map.js';
import { house } from './house.js';
import { pic, title, chip, all } from './card.js';
const cl = (v, a = 0, b = 1) => Math.min(1, Math.max(0, (v - a) / (b - a))),
  io = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2),
  out = (v) => 1 - (1 - v) ** 3;
export function motion(home) {
  const open = $('#open'),
    lead = $('#lead'),
    bld = $('#bld'),
    phone = $('#ph1'),
    app = $('#ph1 .scr'),
    ticks = $$('.s3 li'),
    area = $('.s2 .ct'),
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
    own = $('#own .band'),
    still = calm();
  // every word gets its own span; the small pictures and the pen stroke stay as they are
  const wrap = (n) => {
    for (const k of [...n.childNodes])
      if (k.nodeType === 3)
        k.replaceWith(
          ...k.textContent.split(/(\s+)/).map((w) => {
            if (!w.trim()) return document.createTextNode(w);
            const e = document.createElement('span');
            e.textContent = w;
            return e;
          }),
        );
      else if (k.matches('.ul')) wrap(k);
  };
  if (!$('span:not(.ul)', say)) wrap(say);
  const spans = $$('span:not(.ul)', say);
  // numbers count up once, when you reach them
  const count = (el) => {
    const n = +el.dataset.n,
      t0 = performance.now(),
      tick = (t) => {
        const k = cl((t - t0) / 700);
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
  let built = null;
  let H,
    W,
    ph,
    peek,
    len,
    now = null,
    raf = 0;
  const size = () => {
    // the drawing takes all the room that is left under the words
    open.style.setProperty('--lb', Math.round(lead.offsetTop + lead.offsetHeight) + 'px');
    H = $('#open .stage').offsetHeight || innerHeight;
    W = innerWidth;
    ph = phone.offsetHeight;
    peek =
      H < 520
        ? 0
        : W <= 960 || W <= H
          ? Math.min(120, Math.max(44, H * 0.09)) // the same as --peek in home.css
          : Math.min(300, Math.max(110, H * 0.17));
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
    // leans back while it waits, stands up as it rises, then turns a little as you read
    const lean = Math.sin(cl(p, 0.36, 1) * Math.PI * 2);
    phone.style.transform = `translate(-50%,-50%) translateY(${(1 - a) * rest}px) perspective(1500px) rotateX(${(1 - a) * 26 + (p > 0.36 ? 3 : 0) * Math.abs(lean)}deg) rotateY(${lean * 17}deg)`;
    phone.style.setProperty('--shine', (lean * 40 + 50).toFixed(1) + '%');
    // three screens: the space, its plan being measured, its checks being ticked
    app.style.setProperty('--t', io(cl(p, 0.42, 0.52)) + io(cl(p, 0.68, 0.77)));
    app.style.setProperty('--d', cl(p, 0.49, 0.65));
    const c = cl(p, 0.76, 0.9);
    app.style.setProperty('--c', c);
    ticks.forEach((l, i) => l.classList.toggle('ok', c > 0.2 + i * 0.27));
    area.textContent = (Math.round(600 * cl(p, 0.5, 0.65)) * 10).toLocaleString('en-KE');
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
  // Once per frame: first measure everything, then change everything. Never in between
  let last = 0,
    was = -1;
  const set = (el, k, v) => {
    const key = '_' + k;
    if (el[key] !== v) el.style.setProperty('--' + k, (el[key] = v));
  };
  const rest = () => {
    const near = (r) => r.bottom > -H && r.top < H * 2,
      b = say.getBoundingClientRect(),
      w = wide.getBoundingClientRect(),
      c = cks.map((x) => x.parentElement.getBoundingClientRect().top),
      ch = cks.map((x) => x.offsetHeight),
      f = ph2.parentElement.getBoundingClientRect(),
      r = row.getBoundingClientRect(),
      o = own.getBoundingClientRect(),
      r3 = (v) => +v.toFixed(3);
    if (near(b)) {
      const q = cl((H * 0.86 - b.top) / (b.height + H * 0.3)) * spans.length;
      spans.forEach((x, i) => set(x, 'o', r3(cl(q - i))));
    }
    if (near(w)) set(wide, 'w', r3(out(cl((H - w.top) / (H * 0.85)))));
    cks.forEach((x, i) => {
      const t = c[i] + i * (ch[i] + 16),
        p = r3(out(cl((H * 0.95 - t) / (H * 0.72))));
      set(x, 'p', p);
      if (i < cks.length - 1) set(x, 'q', r3(cl((H - t - ch[i]) / Math.max(1, ch[i] * 0.9))));
      if (i === 2 && x._m !== p) {
        x._m = p;
        tapes.forEach((y) => (y.textContent = (y.dataset.m * p).toFixed(1) + y.dataset.w));
      }
    });
    if (near(f)) set(ph2, 'k', r3(cl((H - f.top) / (H + f.height))));
    set(row, 'k', r3(out(cl((H - r.top) / (H * 0.6)))));
    set(own, 'k', r3(out(cl((H - o.top) / (H * 0.7)))));
  };
  const step = (at) => {
    raf = 0;
    if (home.hidden) return;
    // the same speed on a 60 and a 120 picture screen
    const dt = Math.min(50, at - last || 16.7),
      y = scrollY,
      t = target();
    last = at;
    if (y !== was) {
      was = y;
      rest();
    }
    const old = now;
    now = now === null || Math.abs(t - now) < 0.0004 ? t : now + (t - now) * (1 - 0.8 ** (dt / 16.7));
    if (now !== old) hero(now);
    if (now !== t) raf = requestAnimationFrame(step);
  };
  const scroll = () => {
    if (home.hidden || still || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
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
  // the map phone: real Nairobi. It travels from space to space until you tap a price or the arrow
  const land = $('#town .land'),
    pick = $('#pick');
  let stop = [],
    here = 0,
    tour = 0,
    mine = false;
  const visit = (i) => {
    if (!stop.length) return;
    here = (i + stop.length) % stop.length;
    const p = stop[here],
      [x, y] = spot(AREAS[p.area]);
    land.style.transform = `translate(${-x}%,${-y}%)`;
    $$('button', land).forEach((b, n) => b.setAttribute('aria-pressed', n === here));
    pick.href = '#space-' + p.id;
    pick.innerHTML = `${pic(p.photos[0], '200px')}<span><b>${esc(title(p))}</b>${p.size.toLocaleString('en-KE')} sq ft<i>${ksh(all(p))}</i></span>`;
  };
  const town = () => {
    const first = prop('HS-0142');
    if (first) $('.s1 .seen').textContent = chip(first).replace(/<[^>]*>/g, '');
    stop = [
      ...new Map(
        liveProps()
          .filter((p) => AREAS[p.area]) // the picture is of Nairobi only
          .map((p) => [p.area, p]),
      ).values(),
    ];
    pick.hidden = !stop.length;
    land.innerHTML =
      MAP +
      stop
        .map((p, i) => {
          const [x, y] = spot(AREAS[p.area]),
            c = all(p);
          return `<button type="button" data-i="${i}" style="left:${x}%;top:${y}%" aria-label="${esc(title(p))}, ${ksh(c)} a month">${face(p)}<b>${p.type}</b></button>`;
        })
        .join('');
    visit(0);
  };
  land.onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      mine = true;
      visit(+b.dataset.i);
    }
  };
  $('#next').onclick = () => {
    mine = true;
    visit(here + 1);
  };
  if (!still)
    new IntersectionObserver(([e]) => {
      clearInterval(tour);
      if (e.isIntersecting) tour = setInterval(() => !mine && !document.hidden && visit(here + 1), 3000);
    }).observe(ph2);
  // both phones have a body: a stack of thin slices behind the glass
  $$('.phone').forEach((p) =>
    p.insertAdjacentHTML(
      'afterbegin',
      Array.from({ length: 5 }, (_, i) => `<i class="slab" style="--z:${i + 1}"></i>`).join(''),
    ),
  );
  const fresh = () => {
    if (home.hidden) return;
    town();
    size();
    if (!built) built = house(bld, still).then((h) => ((window.halisiHouse = h), h.start()));
    now = null;
    if (!still) {
      hero((now = target()));
      was = -1;
      rest();
    }
    ends();
  };
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', fresh);
  document.fonts?.ready.then(fresh);
  return fresh;
}
