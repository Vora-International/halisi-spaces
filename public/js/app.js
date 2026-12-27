import { reset, prop, liveProps, toggleSave, isSaved, AREAS, ksh } from './store.js';
import { $, $$, mark, lockup, toast, wa } from './ui.js';
import { card, title, stampOf } from './card.js';
import { G } from './logo.js';
import { VORA, RENT, WHATSAPP } from './config.js';
import { nav } from './nav.js';
import * as S from './pages.js';
const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
  home = $('#home'),
  view = $('#view'),
  bar = $('#bar'),
  menu = $('#menu');
// header, menu, footer
const { open: openMenu, isOpen } = nav({
  bar,
  menu,
  logo: { name: 'Halisi Spaces', svg: lockup('spaces', 30) },
  mark: mark(400, false),
  action: ['List your space', '#list'],
  rows: [
    [
      'Find a space',
      '#find',
      [
        { img: 'img/godown-a-m.jpg', title: 'Godowns', href: '#find-Godown' },
        { img: 'img/office-a-m.jpg', title: 'Offices', href: '#find-Office' },
        { img: 'img/shop-m.jpg', title: 'Shops', href: '#find-Shop' },
      ],
    ],
    ['How we check', '#checks'],
    [
      'For owners',
      '#own',
      [
        { img: 'img/office-c-m.jpg', title: 'List your space, free', href: '#list' },
        {
          links: [
            ['What it costs', '#own'],
            ['Owner portal', '#owner'],
            ['How we check', '#checks'],
          ],
        },
        { img: 'img/bays-m.jpg', title: 'Already have tenants? Halisi Rent', href: RENT },
      ],
    ],
    ['Saved', '#saved'],
  ],
  small: [
    ['Private shortlist', '#shortlist'],
    ['Halisi Rent', RENT],
    ['Privacy', '#privacy'],
  ],
  contact: {
    img: 'img/nairobi-m.jpg',
    title: 'Talk to us',
    text: 'Ask anything on WhatsApp',
    href: wa('Hello Halisi, I have a question.'),
  },
});
$$('[data-rent]').forEach((a) => (a.href = RENT));
const W = G.wordW,
  shot = (n, t) =>
    `<a class="tile photo" href="#find-${t}"><img src="img/${n}-m.jpg" srcset="img/${n}-m.jpg 720w, img/${n}.jpg 1290w" sizes="(max-width: 620px) 100vw, 33vw" alt="" loading="lazy"><b>${t}s</b></a>`;
$('#foot').innerHTML =
  `<div class="wrap go"><h2>Come and see it.</h2><div><a class="btn" href="#find">Find a space</a><a class="btn q" href="#shortlist">Ask for a private shortlist</a></div></div>
<div class="wrap pics">${shot('godown-b', 'Godown')}${shot('office-c', 'Office')}${shot('shop', 'Shop')}</div>
<div class="wrap cols"><div><p>Offices, godowns and shops in Nairobi. We visit each one before you see it.</p><p class="say"><a href="${wa('Hello Halisi, I have a question.')}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+${WHATSAPP}">Call</a></p></div><div><h3>Spaces</h3><a href="#find">Find a space</a><a href="#saved">Saved</a><a href="#shortlist">Private shortlist</a><a href="#checks">How we check</a></div><div><h3>Owners</h3><a href="#list">List your space</a><a href="#owner">Owner portal</a><a href="#team">Team checks</a><button id="rst">Reset samples</button></div><div><h3>Halisi</h3><a href="${RENT}">Halisi Rent</a><a href="#privacy">Privacy</a></div></div>
<svg id="giant" viewBox="0 -78 ${W + 86} 80" role="img" aria-label="Halisi"><defs><clipPath id="gc"><path transform="translate(86 0)" d="${G.word}"/><path transform="translate(-3.8 -77.4) scale(1.27)" d="${G.posts}"/></clipPath></defs><image id="gimg" href="img/jacaranda.jpg" x="-10" y="-190" width="${W + 110}" height="${(W + 110) * 0.665}" preserveAspectRatio="xMidYMid slice" clip-path="url(#gc)"/><path id="gb" fill="#fff" d="${G.beacon}" transform="translate(-3.8 -77.4) scale(1.27)"/></svg>
<div class="wrap end"><a href="${VORA}" target="_blank" rel="noopener" id="vora">Halisi is made by Vora</a><span>Preview. Listings, names and amounts are samples, with stock photos from Unsplash.</span></div>`;
// routes
const ROUTES = {
  find: S.find,
  saved: S.saved,
  shortlist: S.shortlist,
  list: S.list,
  owner: S.owner,
  team: S.team,
  privacy,
};
function privacy(v) {
  v.innerHTML = `<div class="narrow"><h1 style="font-size:clamp(40px,6vw,76px)">Privacy</h1><div class="fields" style="margin-top:30px"><p>This is a working preview. What you type is saved only in this browser. It reaches us only if you press send in WhatsApp.</p><p>We ask for your name, company and phone so we can arrange a viewing. We do not show an owner’s phone, ID or title on the site.</p><p>To delete everything saved here, press the button below.</p><button class="btn" id="wipe" style="justify-self:start">Delete my data</button><p class="mute">The full policy goes here once the company is registered with Kenya’s Data Commissioner.</p></div></div>`;
  $('#wipe').onclick = () => {
    reset();
    try {
      sessionStorage.clear();
    } catch {}
    toast('Deleted. The samples are back.');
  };
}
const NAMES = {
  find: 'Find a space',
  saved: 'Saved spaces',
  shortlist: 'Private shortlist',
  list: 'List your space',
  owner: 'Owner portal',
  team: 'Team checks',
  privacy: 'Privacy',
};
let cur = '',
  pos = {},
  from = null; // the card photo that was pressed
// Change page. The photo you pressed grows into the next page instead of vanishing.
const canMove = !still && 'startViewTransition' in document;
function route() {
  const id = /^space-(HS-\d+)$/,
    a = id.exec(location.hash.slice(1))?.[1],
    b = id.exec(cur)?.[1],
    pick = (n) => (n ? $$(`.card h3 a[href="#space-${n}"]`).find((x) => x.offsetParent) : null),
    start = a
      ? from?.isConnected
        ? from
        : pick(a)?.closest('.card').querySelector('.ph')
      : b && $('.gal figure');
  from = null;
  const seen = start?.getBoundingClientRect();
  if (!canMove || !cur || !seen || seen.bottom < 0 || seen.top > innerHeight) {
    // no photo to carry: the new page is there at once, then fades up
    const first = !cur;
    show();
    if (!first && !still) (home.hidden ? view : home).animate([{ opacity: 0.25 }, { opacity: 1 }], 200);
    return;
  }
  start.style.viewTransitionName = 'photo';
  let end;
  const t = document.startViewTransition(() => {
    start.style.viewTransitionName = '';
    show();
    end = a ? $('.gal figure') : pick(b)?.closest('.card').querySelector('.ph');
    const box = end?.getBoundingClientRect();
    if (box && box.bottom > 0 && box.top < innerHeight) end.style.viewTransitionName = 'photo';
  });
  t.ready.catch(() => {});
  t.finished.finally(() => end && (end.style.viewTransitionName = ''));
}
function show() {
  let h = location.hash.slice(1) || 'home';
  // a link such as #find-Office opens the list with that kind chosen
  const kind = /^find-(Office|Godown|Shop)$/.exec(h)?.[1];
  if (kind) {
    S.setFilter({ type: kind, area: '' });
    history.replaceState(null, '', '#find');
    h = 'find';
  }
  const a = /^(space|visit)-(HS-\d+)$/.exec(h),
    onHome = h === 'home' || (!ROUTES[h] && !a && home.querySelector('#' + CSS.escape(h)));
  pos[cur] = scrollY;
  const back = route.pop;
  route.pop = false;
  if (isOpen()) openMenu(false, false);
  view.onclick = view.onchange = null;
  home.hidden = !onHome;
  view.classList.remove('in');
  if (onHome) {
    view.innerHTML = '';
    feat();
    place();
    if (h !== 'home') $('#' + h).scrollIntoView();
    else scrollTo(0, back ? pos.home || 0 : 0);
    document.title = 'Halisi Spaces';
  } else {
    const same = cur === h;
    if (a) (a[1] === 'space' ? S.space : S.visit)(view, a[2]);
    else if (ROUTES[h]) ROUTES[h](view);
    else
      view.innerHTML = `<div class="empty"><h1 style="font-size:48px">That page is not here</h1><p style="margin-top:14px">The link may be old or mistyped.</p><a class="btn" href="#home">Go to the start</a></div>`;
    document.title =
      (a ? title(prop(a[2]) || { type: 'Space', area: 'not listed' }) : NAMES[h] || 'Not found') +
      ' | Halisi';
    if (!same) scrollTo(0, back ? pos[h] || 0 : 0);
    if (cur) view.focus({ preventScroll: true });
  }
  $$('#menu nav a').forEach((x) => x.toggleAttribute('aria-current', x.hash === '#' + h));
  cur = h;
  onScroll();
}
addEventListener('popstate', () => {
  route.pop = true;
});
addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const l = e.target.closest('a[href^="#"]');
  if (l) {
    route.pop = false;
    from = l.closest('.card')?.querySelector('.ph') || null;
    if (l.hash === location.hash) {
      e.preventDefault();
      route();
    } else setTimeout(() => (route.pop = false));
  }
  const s = e.target.closest('[data-save]');
  if (s) {
    const id = s.dataset.save;
    toggleSave(id);
    const on = isSaved(id);
    if (cur === 'saved') S.saved(view);
    else {
      $$(`[data-save="${id}"]`).forEach((b) => {
        b.setAttribute('aria-pressed', on);
        b.textContent = on ? 'Saved' : 'Save';
        b.classList.toggle('just', on);
      });
      toast(on ? 'Saved.' : 'Removed.', on ? ['Compare', '#saved'] : null);
    }
  }
  if (e.target.id === 'rst') {
    reset();
    route();
    toast('Sample data is back to the start.');
  }
});
// home
function feat() {
  const l = liveProps();
  $('#feat').innerHTML =
    l
      .slice(0, 3)
      .map((p, i) => card(p, i ? '(max-width:820px) 100vw,34vw' : '(max-width:820px) 100vw,64vw'))
      .join('') || '<p class="mute">No space has passed all three checks right now.</p>';
  const p = l.find((x) => x.photos[0] === 'godown-a');
  if (p) {
    $('#arr-cap').textContent = `${title(p)}, ${p.size.toLocaleString('en-KE')} sq ft`;
    $('#arr-stamp').innerHTML = stampOf(p.checks.visit, 220).replace('class="stamp"', 'class="stamp solid"');
  }
}
Object.keys(AREAS)
  .sort()
  .forEach((a) => $('#s-area').add(new Option(a, a)));
$('#seek').onsubmit = (e) => {
  e.preventDefault();
  S.setFilter({ type: $('#s-type').value, area: $('#s-area').value });
  location.hash = '#find';
};
const calc = () => {
  const f = $('#c-rent'),
    r = Math.min(99999999, +f.value.replace(/\D/g, '') || 0),
    k = +$('#c-seg [aria-pressed=true]').dataset.v;
  $('#c-out').textContent = ksh(r * k);
};
// commas appear while you type, and the cursor stays where it was
$('#c-rent').oninput = (e) => {
  const f = e.target,
    after = f.value.slice(f.selectionStart).replace(/\D/g, '').length,
    d = f.value.replace(/\D/g, '').slice(0, 8);
  f.value = d ? (+d).toLocaleString('en-KE') : '';
  let at = f.value.length;
  for (let n = after; n > 0 && at > 0; at--) if (/\d/.test(f.value[at - 1])) n--;
  f.setSelectionRange(at, at);
  calc();
};
$('#c-seg').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('#c-seg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  calc();
};
calc();
$$('[data-words]').forEach(
  (p) =>
    (p.innerHTML = p.textContent
      .split(' ')
      .map((w) => `<span>${w}</span>`)
      .join(' ')),
);
const words = $$('#say span'),
  cks = $$('.ck'),
  tapes = $$('.see [data-m]'),
  lead = $('#lead'),
  arr = $('#arrive'),
  stE = $('#arr-stamp'),
  cl = (v) => Math.min(1, Math.max(0, v));
let ly = 0;
function onScroll() {
  const y = scrollY,
    H = innerHeight;
  // the pinned opening is over, or we are on another page: the header is on white again
  if (home.hidden || $('#gate').getBoundingClientRect().bottom < 80) {
    bar.style.color = '';
    bar.classList.remove('on-dark');
  }
  bar.classList.toggle('solid', y > 60 && ((!!cur && cur !== 'home') || y > H * 2.8));
  bar.classList.toggle('away', y > ly && y > 220 && !isOpen());
  ly = y;
  const f = $('#giant').getBoundingClientRect();
  if (f.top < H + 60) {
    const p = still ? 1 : cl((H - f.top) / Math.max(1, f.height * 1.05)),
      e = 1 - (1 - p) ** 3;
    $('#gb').setAttribute(
      'transform',
      `translate(-3.8 ${-77.4 - (1 - e) * 70}) rotate(${(1 - e) * 180} ${32 * 1.27} ${32 * 1.27}) scale(1.27)`,
    );
    $('#gimg').setAttribute('y', -190 + (1 - p) * 60);
  }
  if (home.hidden || still) return;
  const b = $('#say p').getBoundingClientRect(),
    q = cl((H * 0.86 - b.top) / (b.height + H * 0.3)) * words.length;
  words.forEach((w, i) => w.style.setProperty('--o', cl(q - i)));
  cks.forEach((c, i) => {
    const t = c.parentElement.getBoundingClientRect().top + i * c.offsetHeight;
    const p = 1 - (1 - cl((H * 0.95 - t) / (H * 0.72))) ** 2;
    c.style.setProperty('--p', p);
    if (i < cks.length - 1)
      c.style.setProperty('--q', cl((H - t - c.offsetHeight) / Math.max(1, c.offsetHeight * 0.9)));
    if (i === 2) tapes.forEach((x) => (x.textContent = (x.dataset.m * p).toFixed(1) + x.dataset.w));
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
// a small sample building for the Halisi Rent section
const SAMPLE = {
  floors: 3,
  per: 6,
  mode: 'Sunny',
  words: false,
  calm: true,
  status: (u) => u.s,
  units: Array.from({ length: 18 }, (_, i) => ({
    id: 'ABC'[Math.floor(i / 6)] + ((i % 6) + 1),
    s: { 5: 'owing', 12: 'part', 10: 'empty', 19: 'empty', 22: 'owing' }[i] || 'paid',
  })),
};
// 3D only where the device can take it. The site is complete without it.
$('#still').innerHTML = mark(400, false);
// Where the logo may stand on the first screen: above the words on an upright window, beside them otherwise.
let spot, mark_; // where the dated stamp will land
function place() {
  const g = $('#gate .pin-v').getBoundingClientRect(),
    W = g.width,
    H = Math.min(g.height, innerHeight),
    old = lead.style.translate;
  lead.style.translate = 'none';
  const l = lead.getBoundingClientRect(),
    head = $('h1', lead).getBoundingClientRect(),
    side = parseFloat(getComputedStyle(lead).left),
    top = bar.offsetHeight + 6;
  lead.style.translate = old;
  const upright = H > W * 0.95,
    wordsTop = head.top - g.top,
    right = Math.max(l.right, $('#seek').getBoundingClientRect().right) - g.left;
  const box = upright ? [side, top, W - side, wordsTop - 18] : [right + 24, top, W - side, H - 24],
    w = box[2] - box[0],
    h = box[3] - box[1];
  spot = {
    x: (box[0] + box[2]) / 2,
    y: (box[1] + box[3]) / 2,
    size: Math.max(0, Math.min(w * 0.8, h * 0.86, H * 0.68)),
  };
  const t = stE.getBoundingClientRect(),
    size = parseFloat(getComputedStyle(stE.firstElementChild || stE).width) || t.width;
  mark_ = { x: t.left + t.width / 2 - g.left, y: t.top + t.height / 2 - g.top, size };
  const s = $('#still').style;
  s.left = spot.x + 'px';
  s.top = spot.y + 'px';
  s.width = spot.size + 'px';
}
addEventListener('resize', () => home.hidden || place());
document.fonts?.ready.then(() => home.hidden || place());
const slow = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || ''),
  gl = () => {
    try {
      const c = document.createElement('canvas'),
        x = c.getContext('webgl2');
      x?.getExtension('WEBGL_lose_context')?.loseContext();
      return !!x;
    } catch {
      return false;
    }
  };
if (still || slow || !gl()) document.documentElement.classList.add('nogl');
function onP(p) {
  lead.style.opacity = 1 - cl((p - 0.06) / 0.16);
  lead.style.visibility = p > 0.24 ? 'hidden' : 'visible';
  lead.style.translate = `0 ${-p * 160}px`;
  const a = cl((p - 0.78) / 0.1),
    s = cl((p - 0.88) / 0.035);
  arr.style.visibility = a > 0 ? 'visible' : 'hidden';
  arr.style.opacity = a;
  stE.style.transform = `scale(${1 + (1 - s) * 0.16})`;
  stE.style.opacity = s;
  const dark = p > 0.7 && !home.hidden && $('#gate').getBoundingClientRect().bottom > 80;
  bar.style.color = dark ? '#fff' : '';
  bar.classList.toggle('on-dark', dark);
}
route();
if (!document.documentElement.classList.contains('nogl')) {
  const go = () =>
    import('./gate.js')
      .then((m) =>
        m.gate(
          $('#gl'),
          $('#gate'),
          onP,
          () => {
            const c = document.documentElement.classList;
            c.remove('gl');
            c.add('nogl');
          },
          () => spot || (place(), spot),
          () => mark_ || (place(), mark_),
        ),
      )
      .catch(() => document.documentElement.classList.add('nogl'));
  const idle = self.requestIdleCallback || ((f) => setTimeout(f, 300)),
    later = () => idle(go, { timeout: 2500 });
  document.readyState === 'complete' ? later() : addEventListener('load', later);
  const bh = $('[data-block]'),
    ob = new IntersectionObserver(
      (e) => {
        if (e[0].isIntersecting) {
          ob.disconnect();
          import('./block.js')
            .then((m) => m.block(bh, { ...SAMPLE, spin: true, month: true }))
            .catch(() => {});
        }
      },
      { rootMargin: '400px' },
    );
  ob.observe(bh);
} else $('[data-block]').innerHTML = '';
// works offline after the first visit, when hosted on its own domain
if ('serviceWorker' in navigator && self === top && location.protocol.startsWith('http'))
  navigator.serviceWorker.register('sw.js').catch(() => {});
