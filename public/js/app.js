import { reset, prop, state, liveProps, toggleSave, isSaved } from './store.js';
import { $, $$, stacked, toast, wa } from './ui.js';
import { card, title } from './card.js';
import { motion } from './home.js';
import { VORA, RENT, WHATSAPP } from './config.js';
import { nav } from './nav.js';
import { search } from './search.js';
import { sheets } from './sheet.js';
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
  drop: $('#drop'),
  logo: stacked(38),
  action: ['Ask to be listed', '#list'],
  links: [
    {
      name: 'Find a space',
      href: '#find',
      panel: {
        img: 'img/office-c-m.webp',
        title: 'See every space',
        href: '#find',
        links: [
          ['Offices', 'Floors and small rooms', '#find-Office'],
          ['Godowns', 'With loading bays', '#find-Godown'],
          ['Shops', 'On the street or inside', '#find-Shop'],
        ],
      },
    },
    { name: 'How we do it', href: '#about' },
    { name: 'Saved', href: '#saved' },
  ],
  tiles: [
    ['Offices', 'office-c-m', '#find-Office', 'Office'],
    ['Godowns', 'godown-a-m', '#find-Godown', 'Godown'],
    ['Shops', 'shop-m', '#find-Shop', 'Shop'],
  ],
  count: (k) => liveProps().filter((p) => p.type === k).length,
  saved: () => state().saved.length,
  talk: [wa('Hello Halisi, I have a question.'), 'tel:+' + WHATSAPP],
});
$$('[data-rent]').forEach((a) => (a.href = RENT));
$('#foot').innerHTML =
  `<div class="wrap"><div class="f-go"><h2>Looking for a space, or have one?</h2><p><a class="btn" href="#find">Find a space</a> <a class="btn q" href="#list">Ask to be listed</a></p></div>
<nav aria-label="Footer"><div><a href="/offices">Offices</a><a href="/godowns">Godowns</a><a href="/shops">Shops</a></div><div><a href="/about">How we do it</a><a href="${RENT}">Halisi Rent</a><a href="#privacy">Privacy</a></div><div><a id="talk" href="${wa('Hello Halisi, I have a question.')}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+${WHATSAPP}">0${WHATSAPP.slice(3, 6)} ${WHATSAPP.slice(6, 9)} ${WHATSAPP.slice(9)}</a></div></nav></div>
<a class="f-word" href="#home" aria-label="Halisi Spaces, home"><span class="sh word" data-sheet="word"></span></a>
<div class="wrap end"><span>© ${new Date().getFullYear()} Halisi</span><a href="${VORA}" target="_blank" rel="noopener" id="vora">Made by Vora</a><small>Listings shown now are samples with stock photos from Unsplash. Map © OpenStreetMap.</small></div>`;
// routes
const ROUTES = {
  find: S.find,
  saved: S.saved,
  shortlist: S.shortlist,
  list: S.list,
  about: S.about,
  privacy,
};
function privacy(v) {
  v.innerHTML = `<div class="narrow"><h1 style="font-size:clamp(40px,6vw,76px)">Privacy</h1><div class="fields" style="margin-top:30px"><p>This is a working preview. What you type is saved only in this browser. It reaches us only if you press send in WhatsApp.</p><p>We ask for your name, company and phone so we can arrange a viewing. We do not show an owner’s phone, ID or title on the site.</p><p>To delete everything saved here, press the button below.</p><button class="btn" id="wipe" style="justify-self:start">Delete my data and start again</button><p class="mute">The full policy goes here once the company is registered with Kenya’s Data Commissioner.</p></div></div>`;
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
  list: 'Ask to be listed',
  about: 'How we do it',
  privacy: 'Privacy',
};
const HOME = 'Halisi Spaces | Offices, godowns and shops in Nairobi';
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
  const carry = seen && seen.bottom > 0 && seen.top < innerHeight;
  if (!canMove || !cur) return show();
  if (!carry) {
    document.startViewTransition(show).ready.catch(() => {});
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
  // /offices, /godowns and /shops are real addresses that open straight on that list
  const start = document.documentElement.dataset.start;
  let h = location.hash.slice(1) || start || 'home';
  // the owner portal has its own page
  if (h === 'owner') return location.replace('/owner');
  if (h === 'team') return location.replace('/admin#checks');
  if (h.startsWith('visit-')) return location.replace('/team#' + h);
  // a link such as #find-Office opens the list with that kind chosen
  const kind = /^find-(Office|Godown|Shop)$/.exec(h)?.[1];
  if (kind) {
    S.setFilter({ type: kind, area: '' });
    if (location.hash) history.replaceState(null, '', '#find');
    h = 'find';
  }
  const a = /^(space)-(HS-\d+)$/.exec(h),
    onHome = h === 'home' || (!ROUTES[h] && !a && home.querySelector('#' + CSS.escape(h)));
  pos[cur] = scrollY;
  const back = route.pop;
  route.pop = false;
  if (isOpen()) openMenu(false, false);
  view.onclick = view.onchange = null;
  home.hidden = !onHome;
  bar.classList.toggle('page', !onHome);
  view.classList.remove('in');
  if (onHome) {
    view.innerHTML = '';
    feat();
    fresh();
    bar.classList.toggle('inner', h !== 'home');
    if (h !== 'home') $('#' + h).scrollIntoView();
    else scrollTo(0, back ? pos.home || 0 : 0);
    document.title = HOME;
  } else {
    const same = cur === h;
    if (a) S.space(view, a[2]);
    else if (ROUTES[h]) ROUTES[h](view);
    else
      view.innerHTML = `<div class="empty"><h1 style="font-size:48px">That page is not here</h1><p style="margin-top:14px">The link may be old or mistyped.</p><a class="btn" href="#home">Go to the start</a></div>`;
    if (location.hash || !start)
      document.title =
        'Halisi Spaces | ' +
        (a ? title(prop(a[2]) || { type: 'Space', area: 'not listed' }) : NAMES[h] || 'Not found');
    sheets(view);
    if (!same) scrollTo(0, back ? pos[h] || 0 : 0);
    if (cur) view.focus({ preventScroll: true });
  }
  $$('#menu nav a, #bar nav a').forEach((x) =>
    x.hash === '#' + h ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'),
  );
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
});
// home
function feat() {
  $('#feat').innerHTML =
    liveProps()
      .slice(0, 8)
      .map((p) => card(p, '(max-width:620px) 84vw,440px'))
      .join('') || '<p class="mute">No space has passed all three checks right now.</p>';
}
const finder = search({
  pill: $('#seek'),
  go(f) {
    S.setFilter(f);
    if (location.hash === '#find') route();
    else location.hash = '#find';
  },
});
$('#q-top').onclick = () => finder.open($('#q-top'));
let ly = 0;
function onScroll() {
  const y = scrollY;
  bar.classList.toggle('solid', y > 40);
  bar.classList.toggle('away', y > ly && y > 220 && !isOpen() && !finder.isOpen());
  ly = y;
}
addEventListener('scroll', onScroll, { passive: true });
const fresh = motion(home);
sheets(document);
route();
// works offline after the first visit, when hosted on its own domain
if ('serviceWorker' in navigator && self === top && location.protocol.startsWith('http'))
  navigator.serviceWorker.register('sw.js').catch(() => {});
