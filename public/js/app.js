import { real } from './real.js';
import { tell } from './db.js';
import { reset, prop, state, liveProps, toggleSave, isSaved, samples } from './store.js';
import { $, $$, stacked, toast, wa } from './ui.js';
import { card, title } from './card.js';
import { motion } from './home.js';
import { VORA, WHATSAPP, EMAIL } from './config.js';
import { nav } from './nav.js';
import { search } from './search.js';
import { sheets } from './sheet.js';
import * as S from './pages.js';
// a page of its own keeps the front page folded up until somebody goes there
const late = $('#home-late');
if (late) late.replaceWith(late.content);
// On the front page the words are already in the HTML: let them show first, then wake everything else
if (!location.hash && !document.documentElement.dataset.start)
  await new Promise((ok) => {
    requestAnimationFrame(() => setTimeout(ok));
    setTimeout(ok, 120); // a page opened in the background has no frames
  });
// ask for the real spaces at once. Someone who opens a list or a space for the first time waits a moment for them
const asked = real();
// a link to a list or a space must not show the front page while it waits
if (location.hash || document.documentElement.dataset.start) $('#home').hidden = true;
document.documentElement.dataset.ready = '';
if (samples() && (location.hash || document.documentElement.dataset.start))
  await Promise.race([asked, new Promise((ok) => setTimeout(ok, 1200))]);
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
// the footer is an architect's sheet: the name is the drawing, and the links sit in the title block
$('#foot').innerHTML =
  `<div class="f-sheet"><div class="f-go"><h2>Looking for a space, or have one?</h2><p><a class="btn" href="#find">Find a space</a><a class="btn q" href="#list">Ask to be listed</a></p></div>
<div class="f-word"><span class="sh word" data-sheet="word"></span></div>
<nav aria-label="Footer"><div><b>Spaces</b><a href="/offices">Offices</a><a href="/godowns">Godowns</a><a href="/shops">Shops</a></div><div><b>Halisi</b><a href="/about">How we do it</a><a href="/guide">Questions</a><a href="#list">List a space</a><a href="/login">Sign in</a></div><div><b>Talk to us</b><a id="talk" href="${wa('Hello Halisi, I have a question.')}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+${WHATSAPP}">0${WHATSAPP.slice(3, 6)} ${WHATSAPP.slice(6, 9)} ${WHATSAPP.slice(9)}</a>${EMAIL ? `<a href="mailto:${EMAIL}">${EMAIL}</a>` : ''}</div><div><b>Legal</b><a href="#privacy">Privacy</a><a href="#terms">Terms</a><a href="#cookies">Cookies</a></div></nav>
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
    v.innerHTML = '<div style="min-height:100svh" aria-busy="true"></div>';
    load(file).then(
      (m) => cur === name && m[name](v),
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
  guide: (v) =>
    document.documentElement.dataset.start === 'guide' ? (v.innerHTML = '') : location.replace('/guide'),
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
  let h = (!inGuide() && location.hash.slice(1)) || start || 'home';
  // a list with choices in its address: #find?type=Office
  if (h.startsWith('find?')) {
    S.readFilter(h.slice(5));
    h = 'find';
  }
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
  // the words under /offices and in /guide belong to that address only
  $('#read').hidden =
    !start || (!inGuide() && (location.hash.slice(1) || start) !== start) || !$('#read').childElementCount;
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
// #q1 and its sisters only scroll inside the guide
const inGuide = () => document.documentElement.dataset.start === 'guide' && /^#q\d$/.test(location.hash);
addEventListener('hashchange', () => inGuide() || route());
addEventListener('load', () =>
  setTimeout(() => Object.keys(fetchPage).forEach((f) => load(f).catch(() => {})), 1500),
);
document.addEventListener('click', (e) => {
  const l = e.target.closest('a[href^="#"]');
  if (l) {
    route.pop = false;
    from = l.closest('.card')?.querySelector('.ph') || null;
    if (/^#q\d$/.test(l.hash)) return;
    if (l.hash === location.hash || (l.hash === '#find' && cur === 'find')) {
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
  $('#now-h').textContent = samples() ? 'What a listing looks like' : 'Ready for you to visit';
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
    if (location.hash.startsWith('#find')) history.replaceState(null, '', '#find');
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
// the spaces changed since last time: show the new ones, but never under someone who is typing
asked.then((changed) => {
  if (!changed) return;
  if (!home.hidden) {
    feat();
    fresh();
  } else if (/^(find|saved|space-)/.test(cur) && !view.contains(document.activeElement)) show();
});
// works offline after the first visit, when hosted on its own domain
if ('serviceWorker' in navigator && self === top && location.protocol.startsWith('http'))
  navigator.serviceWorker.register('sw.js').catch(() => {});
