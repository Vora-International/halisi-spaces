import { older, real } from './real.js';
import { tell } from './db.js';
import { reset, prop, state, liveProps, toggleSave, isSaved, samples } from './store.js';
import { $, $$, stacked, toast, wa } from './ui.js';
import { card, title } from './card.js';
import { motion } from './home.js';
import { VORA, WHATSAPP, EMAIL } from './config.js';
import { nav } from './nav.js';
import { search } from './search.js';
import { sheets } from './sheet.js';
import { go, nameOf, pathOf, plain } from './where.js';
import * as S from './pages.js';
// addresses from before had a # in them. They still work, and turn into the plain ones
const mend = () => {
  const h = location.hash.slice(1);
  if (!h || /^q\d$/.test(h)) return;
  if (h === 'owner') return location.replace('/owner');
  if (h === 'team') return location.replace('/admin/checks');
  if (h.startsWith('visit-')) return location.replace('/team/' + h);
  const to = pathOf(h);
  if (nameOf(to.split('?')[0])) history.replaceState(null, '', to);
};
mend();
// the page this file was written for. Its words and its first picture are in the HTML already
const start = document.documentElement.dataset.start || 'home',
  view = $('#view');
// a page of its own keeps the front page folded up until somebody goes there
const late = $('#home-late');
if (late) late.replaceWith(late.content);
const home = $('#home'),
  here = () => nameOf(location.pathname) || (start.startsWith('lost') ? 'lost' : '');
if (here() !== 'home') home.hidden = true;
// On the front page the words are already in the HTML: let them show first, then wake everything else
else
  await new Promise((ok) => {
    requestAnimationFrame(() => setTimeout(ok));
    setTimeout(ok, 120); // a page opened in the background has no frames
  });
// the real spaces: written into the page when it shows spaces, or else asked for
const asked = real();
document.documentElement.dataset.ready = '';
const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
  bar = $('#bar'),
  menu = $('#menu');
// header, menu, footer
const { open: openMenu, isOpen } = nav({
  bar,
  menu,
  drop: $('#drop'),
  logo: stacked(38),
  action: ['Ask to be listed', '/list'],
  links: [
    {
      name: 'Find a space',
      href: '/spaces',
      panel: {
        img: '/img/office-c-m.webp',
        title: 'See every space',
        href: '/spaces',
        links: [
          ['Offices', 'Floors and small rooms', '/offices'],
          ['Godowns', 'With loading bays', '/godowns'],
          ['Shops', 'On the street or inside', '/shops'],
        ],
      },
    },
    { name: 'How we do it', href: '/about' },
    { name: 'Saved', href: '/saved' },
  ],
  tiles: [
    ['Offices', 'office-c-m', '/offices', 'Office'],
    ['Godowns', 'godown-a-m', '/godowns', 'Godown'],
    ['Shops', 'shop-m', '/shops', 'Shop'],
  ],
  count: (k) => liveProps().filter((p) => p.type === k).length,
  saved: () => state().saved.length,
  talk: [wa('Hello Halisi, I have a question.'), 'tel:+' + WHATSAPP],
});
// the footer is an architect's sheet: the name is the drawing, and the links sit in the title block
$('#foot').innerHTML =
  `<div class="f-sheet"><div class="f-go"><h2>Looking for a space, or have one?</h2><p><a class="btn" href="/spaces">Find a space</a><a class="btn q" href="/list">Ask to be listed</a></p></div>
<div class="f-word"><span class="sh word" data-sheet="word"></span></div>
<nav aria-label="Footer"><div><b>Spaces</b><a href="/offices">Offices</a><a href="/godowns">Godowns</a><a href="/shops">Shops</a></div><div><b>Halisi</b><a href="/about">How we do it</a><a href="/guide">Questions</a><a href="/list">List a space</a><a href="/login">Sign in</a></div><div><b>Talk to us</b><a id="talk" href="${wa('Hello Halisi, I have a question.')}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+${WHATSAPP}">0${WHATSAPP.slice(3, 6)} ${WHATSAPP.slice(6, 9)} ${WHATSAPP.slice(9)}</a>${EMAIL ? `<a href="mailto:${EMAIL}">Email</a>` : ''}</div><div><b>Legal</b><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/cookies">Cookies</a></div></nav>
<div class="f-end"><span>© ${new Date().getFullYear()} Halisi Spaces</span><a href="${VORA}" target="_blank" rel="noopener" id="vora">Made by Vora</a><small>Map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Photos: <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a>.</small></div></div>`;
// routes
// pages that few people open first are fetched after the front page is ready
const got = {},
  fetchPage = {
    list: () => import('./list.js'),
    legal: () => import('./legal.js'),
  },
  load = async (file) => (got[file] ||= await fetchPage[file]()),
  later = (file, name) => (v) => {
    if (got[file]) return got[file][name](v);
    const first = drawn;
    if (!first) v.innerHTML = '<div style="min-height:100svh" aria-busy="true"></div>';
    load(file).then(
      (m) => {
        if (cur !== name) return;
        drawn = first;
        keepPhotos(() => m[name](v));
        drawn = false;
      },
      () => {
        if (cur !== name) return;
        v.innerHTML =
          '<div class="empty"><h1 style="font-size:48px">No connection</h1><p style="margin-top:14px">This page did not load. Check your internet and try again.</p><button type="button" class="btn">Try again</button></div>';
        $('button', v).onclick = () => location.reload();
      },
    );
  };
const ROUTES = {
  // the guide is ordinary text in its own page, see scripts/pages.mjs
  guide: (v) => (start === 'guide' ? (v.innerHTML = '') : location.reload()),
  find: S.find,
  saved: S.saved,
  shortlist: S.shortlist,
  list: later('list', 'list'),
  about: S.about,
  privacy: later('legal', 'privacy'),
  terms: later('legal', 'terms'),
  cookies: later('legal', 'cookies'),
};
const NAMES = {
  'find-Office': 'Offices to let in Nairobi',
  'find-Godown': 'Godowns to let in Nairobi',
  'find-Shop': 'Shops to let in Nairobi',
  guide: 'Questions about renting in Nairobi',
  find: 'Find a space',
  saved: 'Saved spaces',
  shortlist: 'Private shortlist',
  list: 'Ask to be listed',
  about: 'How we do it',
  privacy: 'Privacy',
  terms: 'Terms',
  cookies: 'Cookies',
};
const HOME = 'Halisi Spaces | Offices, godowns and shops in Nairobi';
let cur = '',
  at = '', // the same, with the kind of list: find-Office
  drawn = !!view.childElementCount, // the page came with its picture: do not empty it first
  keepFilter = false,
  pos = {},
  from = null; // the card photo that was pressed
// what is on the screen already is moved into the new drawing: pictures never blink, and words typed early stay
function keepPhotos(draw) {
  const had = $$('img', view).filter((x) => x.complete && x.naturalWidth),
    typed = drawn
      ? $$('input[id],textarea[id],select[id]', view)
          .filter((x) => (x.matches('select') ? x.selectedIndex > 0 : x.value !== x.defaultValue))
          .map((x) => [x.id, x.value])
      : [],
    on = drawn && view.contains(document.activeElement) && document.activeElement.id;
  draw();
  if (had.length)
    $$('img', view).forEach((x) => {
      const i = had.findIndex((y) => y.outerHTML === x.outerHTML);
      if (i >= 0) x.replaceWith(had.splice(i, 1)[0]);
    });
  typed.forEach(([id, v]) => {
    const x = document.getElementById(id);
    if (!x || x.type === 'file') return;
    x.value = v;
    x.dispatchEvent(new Event('input', { bubbles: true }));
  });
  if (on) document.getElementById(on)?.focus({ preventScroll: true });
}
// Change page. The photo you pressed grows into the next page instead of vanishing.
const canMove = !still && 'startViewTransition' in document;
function route() {
  const id = /^space-(HS-\d+)$/,
    a = id.exec(here())?.[1],
    b = id.exec(cur)?.[1],
    pick = (n) => (n ? $$(`.card h3 a[href="/${n}"]`).find((x) => x.offsetParent) : null),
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
function show(again) {
  let h = here();
  const kind = /^find-(\w+)$/.exec(h)?.[1],
    name = h;
  // the choices of a list are in its address: /offices?upto=200000
  if (h.startsWith('find')) {
    if (again !== true && !keepFilter) S.readFilter(location.search, kind);
    keepFilter = false;
    h = 'find';
  }
  const a = /^(space)-(HS-\d+)$/.exec(h),
    onHome = h === 'home';
  pos[cur] = scrollY;
  const back = route.pop;
  route.pop = false;
  if (isOpen()) openMenu(false, false);
  view.onclick = view.onchange = null;
  home.hidden = !onHome;
  // the words under /offices and in /guide belong to that address only
  $('#read').hidden = name !== start || !$('#read').childElementCount;
  bar.classList.toggle('page', !onHome);
  view.classList.remove('in');
  if (onHome) {
    view.innerHTML = '';
    feat();
    fresh();
    if (cur) scrollTo(0, back ? pos.home || 0 : 0);
    document.title = HOME;
  } else {
    const same = cur === h && (again === true || at === name);
    if (a) keepPhotos(() => S.space(view, a[2]));
    else if (ROUTES[h]) keepPhotos(() => ROUTES[h](view));
    else S.lost(view);
    if (cur || name !== start)
      document.title =
        'Halisi Spaces | ' +
        (a ? title(prop(a[2]) || { type: 'Space', area: 'not listed' }) : NAMES[name] || 'Not found');
    sheets(view);
    if (cur && !same) scrollTo(0, back ? pos[h] || 0 : 0);
    if (cur) view.focus({ preventScroll: true });
  }
  $$('#menu nav a, #bar nav a').forEach((x) =>
    x.pathname === location.pathname
      ? x.setAttribute('aria-current', 'page')
      : x.removeAttribute('aria-current'),
  );
  cur = h;
  at = name;
  drawn = false;
  onScroll();
}
addEventListener('popstate', () => {
  const old = location.hash && !/^#q\d$/.test(location.hash);
  mend();
  route.pop = !old;
  route();
});
addEventListener('hashchange', () => {
  if (!location.hash || /^#q\d$/.test(location.hash)) return;
  mend();
  route();
});
addEventListener('moved', () => route());
addEventListener('load', () =>
  setTimeout(() => Object.keys(fetchPage).forEach((f) => load(f).catch(() => {})), 1500),
);
document.addEventListener('click', (e) => {
  const l = e.target.closest('a[href]');
  // the questions in the guide: go down to them, and leave the address alone
  if (l && /^#q\d$/.test(l.getAttribute('href'))) {
    e.preventDefault();
    $(l.hash).scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  } else if (l && l.origin === location.origin && !l.target && plain(e)) {
    const n = nameOf(l.pathname);
    // the guide is a page of its own, and so are the portals
    if (n && (n !== 'guide' || start === 'guide')) {
      e.preventDefault();
      route.pop = false;
      from = l.closest('.card')?.querySelector('.ph') || null;
      go(l.pathname + l.search, l.pathname === location.pathname);
    }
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
      toast(on ? 'Saved.' : 'Removed.', on ? ['Compare', '/saved'] : null);
    }
  }
});
// home
function feat() {
  $('#now-h').textContent = samples() ? 'What a listing looks like' : 'Ready for you to visit';
  $('#now-eg').hidden = !samples();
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
    if (f.type || f.area || f.ask) tell('searched', { type: f.type, area: f.area || f.ask });
    keepFilter = true;
    go(S.filterPath(), cur === 'find');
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
// the spaces changed since last time: show the new ones, but never under someone who is typing
const newer = (changed) => {
  if (!changed) return;
  if (!home.hidden) {
    feat();
    fresh();
  } else if (/^(find|saved|space-)/.test(cur) && !view.contains(document.activeElement)) show(true);
};
asked.then(newer);
if (older()) asked.then(() => real(true)).then(newer);
// works offline after the first visit, when hosted on its own domain
if ('serviceWorker' in navigator && self === top && location.protocol.startsWith('http'))
  navigator.serviceWorker.register('/sw.js').catch(() => {});
// awake now: do what somebody pressed while the scripts were still on their way
window.awake = true;
if (window.early) $(window.early)?.click();
