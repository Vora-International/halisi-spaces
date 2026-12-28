import { WHATSAPP } from './config.js';
import { mark, lockup, stacked, stamp } from './logo.js';
export { mark, lockup, stacked, stamp };
export const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
let tt;
export function toast(msg, link) {
  const t = $('#toast');
  t.innerHTML = esc(msg) + (link ? ` <a href="${link[1]}">${esc(link[0])}</a>` : '');
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 5200);
}
export const phoneOk = (v) => /^(?:\+?254|0)[17]\d{8}$/.test(v.replace(/[\s-]/g, ''));
export const draft = (f) => {
  const k = 'halisi.draft.' + f.id;
  try {
    const d = JSON.parse(sessionStorage.getItem(k) || '{}');
    for (const [n, v] of Object.entries(d)) {
      const e = f.elements[n];
      if (e && e.type !== 'file') e.value = v;
    }
  } catch {}
  f.addEventListener('input', () => {
    try {
      sessionStorage.setItem(
        k,
        JSON.stringify(Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string'))),
      );
    } catch {}
  });
  return () => {
    try {
      sessionStorage.removeItem(k);
    } catch {}
  };
};

export const wa = (t) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

// Motion helpers. Each one explains a change, runs once and can be interrupted.
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const EASE = 'cubic-bezier(.16,1,.3,1)';
// Things that stay slide to their new place. New things open from their middle.
export function reflow(box, change) {
  if (calm() || !box.animate) return change();
  const key = (e) => e.querySelector('a')?.getAttribute('href'),
    was = new Map($$('.grid > *', box).map((e) => [key(e), e.getBoundingClientRect()]));
  change();
  if (!was.size) return;
  $$('.grid > *', box).forEach((e) => {
    const a = was.get(key(e)),
      b = e.getBoundingClientRect();
    if (b.top > innerHeight + 200) return;
    if (!a)
      e.animate(
        [
          { opacity: 0, clipPath: 'inset(8% 8% 8% 8%)' },
          { opacity: 1, clipPath: 'inset(0)' },
        ],
        {
          duration: 360,
          easing: EASE,
        },
      );
    else if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 1)
      e.animate(
        [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }],
        {
          duration: 460,
          easing: EASE,
        },
      );
  });
}
// The dated stamp comes down once, when you reach it.
export function land(el) {
  if (!el || calm() || !el.animate) return;
  el.style.opacity = 0;
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      el.style.opacity = '';
      el.animate(
        [
          { transform: 'scale(1.55) rotate(-90deg)', opacity: 0 },
          { opacity: 1, offset: 0.4 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 720, easing: EASE },
      );
    },
    { threshold: 0.35 },
  ).observe(el);
}

// One small set of line icons, drawn on the same 24 grid.
const I = {
  size: 'M4 4h16v16H4zM4 9h3M4 14h3M9 20v-3M14 20v-3',
  power: 'M13 3 5 14h6l-1 7 8-11h-6z',
  bays: 'M3 21V8l9-5 9 5v13M7 21V11h10v10M7 14.5h10M7 18h10',
  parking: 'M4 4h16v16H4zM10 17V8h3.2a2.7 2.7 0 0 1 0 5.4H10',
  height: 'M4 4h16M4 20h16M12 7.5v9M9.2 10 12 7.2l2.8 2.8M9.2 14l2.8 2.8 2.8-2.8',
};
export const icon = (k) =>
  `<svg class="ic" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="miter" aria-hidden="true"><path d="${I[k]}"/></svg>`;
// Photo viewer. The photo grows from where you pressed it. Arrow keys, swipe and Escape all work.
export function viewer(list, i, from) {
  const d = document.createElement('dialog');
  d.className = 'viewer';
  d.setAttribute('aria-label', 'Photos');
  const many = list.length > 1;
  d.innerHTML = `<div class="v-top"><span aria-live="polite"></span><button class="link" data-x>Close</button></div><div class="v-pic"></div>${many ? '<div class="v-nav"><button class="link" data-go="-1">Previous</button><button class="link" data-go="1">Next</button></div>' : '<div></div>'}`;
  document.body.append(d);
  const box = $('.v-pic', d),
    draw = (dir = 0) => {
      box.innerHTML = list[i];
      $('span', d).textContent = many ? `${i + 1} of ${list.length}` : '';
      if (dir && !calm())
        box.firstElementChild.animate(
          [
            { transform: `translateX(${dir * 40}px)`, opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 320, easing: EASE },
        );
    },
    go = (n) => {
      if (!many) return;
      i = (i + n + list.length) % list.length;
      draw(n);
    };
  draw();
  const over = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  d.showModal();
  const img = box.firstElementChild;
  if (from && !calm() && img) {
    const a = from.getBoundingClientRect(),
      b = box.getBoundingClientRect(),
      k = Math.max(a.width / b.width, a.height / b.height);
    d.animate([{ backgroundColor: 'rgba(20,18,26,0)' }, { backgroundColor: 'rgb(20,18,26)' }], 260);
    img.animate(
      [
        {
          transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${k})`,
        },
        { transform: 'none' },
      ],
      { duration: 460, easing: EASE },
    );
  }
  let x0 = null;
  d.onclick = (e) => {
    if (e.target.dataset.go) go(+e.target.dataset.go);
    else if ('x' in e.target.dataset || e.target === d || e.target === box) d.close();
  };
  d.onkeydown = (e) => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };
  box.onpointerdown = (e) => (x0 = e.clientX);
  box.onpointerup = (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 45) go(e.clientX < x0 ? 1 : -1);
    x0 = null;
  };
  const shut = () => d.close();
  addEventListener('hashchange', shut, { once: true });
  d.onclose = () => {
    removeEventListener('hashchange', shut);
    document.documentElement.style.overflow = over;
    d.remove();
  };
}
