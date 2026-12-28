// The header: a name, a few links, one button. Two links open a panel with a photo and choices.
// On a phone the same links fill one plain sheet.
import { $, $$ } from './ui.js';
import { glass } from './search.js';
const down =
  '<svg width="10" height="7" viewBox="0 0 10 7" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m1 1 4 4 4-4"/></svg>';
export function nav({ bar, drop, menu, logo, links, action, tiles, count, saved, talk }) {
  bar.innerHTML = `<a href="#home" aria-label="Halisi Spaces, home">${logo}</a><nav aria-label="Main">${links
    .map((l, i) =>
      l.panel
        ? `<button type="button" data-drop="${i}" aria-expanded="false" aria-controls="drop">${l.name}${down}</button>`
        : `<a href="${l.href}">${l.name}</a>`,
    )
    .join(
      '',
    )}</nav><div class="tools"><button id="q-top" type="button" aria-label="Search spaces">${glass}</button><a class="btn act" href="${action[1]}">${action[0]}</a><button id="menuB" class="burger" type="button" aria-label="Menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="menu"><i></i><i></i></button></div>`;
  drop.innerHTML = links
    .map((l, i) =>
      l.panel
        ? `<div data-set="${i}" role="group" aria-label="${l.name}" hidden><a class="d-pic" href="${l.panel.href}"><img src="${l.panel.img}" alt="" loading="lazy" decoding="async"><b>${l.panel.title}</b></a><div class="d-links">${l.panel.links.map((x) => `<a href="${x[2]}">${x[0]}<span>${x[1]}</span></a>`).join('')}</div></div>`
        : '',
    )
    .join('');
  const go =
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    fill = () => {
      menu.innerHTML = `<div class="m-top"><a href="#home" aria-label="Halisi Spaces, home">${logo}</a><button id="menuX" class="burger" type="button" aria-label="Close menu"><i></i><i></i></button></div>
<button type="button" class="m-find">${glass}<span>Find a space</span></button>
<div class="m-tiles">${tiles.map(([n, img, h, k]) => `<a href="${h}"><img src="img/${img}.webp" alt="" decoding="async"><b>${n}</b><small>${count(k)} open</small></a>`).join('')}</div>
<nav aria-label="Menu"><a href="#find"><span>All spaces</span>${go}</a><a href="#about"><span>How we do it</span>${go}</a><a href="#saved"><span>Saved${saved() ? ` <em>${saved()}</em>` : ''}</span>${go}</a></nav>
<div class="m-end"><a class="btn" href="${action[1]}">${action[0]}</a><a class="m-ic" href="${talk[0]}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.300-4A8.200 8.200 0 1 1 8.400 19zM9 8.500c0 3.500 3 6.500 6.500 6.500l1-1.800-2.200-1.200-1 .9a5 5 0 0 1-2.200-2.200l.9-1L10.800 7.500z"/></svg></a><a class="m-ic" href="${talk[1]}" aria-label="Call"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500l1.500-2.500 5 1.500v4c0 1-1 2-2 2A17 17 0 0 1 4 5c0-1 1-2 2-2z"/></svg></a></div>`;
    };
  fill();
  // the panel
  let set = -1,
    hovered = 0;
  const btn = (i) => $(`[data-drop="${i}"]`, bar);
  const show = (i, focus) => {
    const was = set;
    set = i;
    $$('[data-drop]', bar).forEach((b) => b.setAttribute('aria-expanded', +b.dataset.drop === i));
    drop.classList.toggle('on', i >= 0);
    if (i >= 0) $$('[data-set]', drop).forEach((s) => (s.hidden = +s.dataset.set !== i));
    else if (focus && was >= 0) btn(was).focus();
  };
  let wait;
  $$('[data-drop]', bar).forEach((b) => {
    b.onclick = () =>
      show(set === +b.dataset.drop && performance.now() - hovered > 400 ? -1 : +b.dataset.drop);
    b.onpointerenter = (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(wait);
      if (set !== +b.dataset.drop) {
        hovered = performance.now();
        show(+b.dataset.drop);
      }
    };
    b.onpointerleave = (e) => e.pointerType === 'mouse' && later();
  });
  const later = () => {
    clearTimeout(wait);
    wait = setTimeout(() => !drop.contains(document.activeElement) && show(-1), 260);
  };
  drop.onpointerenter = () => clearTimeout(wait);
  drop.onpointerleave = (e) => e.pointerType === 'mouse' && later();
  document.addEventListener('click', (e) => {
    if (set < 0) return;
    if (e.target.closest('#drop a') || !e.target.closest('#drop,[data-drop]')) show(-1);
  });
  // the panel sits later in the page, so Tab is led into it and back out
  bar.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-drop]');
    if (e.key === 'Escape') show(-1, true);
    if (b && set === +b.dataset.drop && e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      $('[data-set]:not([hidden]) a', drop).focus();
    }
  });
  drop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return show(-1, true);
    if (e.key !== 'Tab') return;
    const f = $$('[data-set]:not([hidden]) a', drop);
    if (document.activeElement !== (e.shiftKey ? f[0] : f.at(-1))) return;
    e.preventDefault();
    const b = btn(set);
    show(-1);
    (e.shiftKey ? b : b.nextElementSibling || $('#q-top', bar)).focus();
  });
  // the sheet
  let on = false;
  const open = (o, focus = true) => {
    if (!o) show(-1);
    if (o === on) return;
    on = o;
    if (o) fill();
    document.body.style.overflow = o ? 'hidden' : '';
    $('main').inert = $('#foot').inert = bar.inert = o;
    $('#menuB').setAttribute('aria-expanded', o);
    menu.classList.toggle('open', o);
    if (focus) $(o ? '#menuX' : '#menuB').focus();
  };
  $('#menuB').onclick = () => open(true);
  menu.onclick = (e) => {
    if (e.target.closest('#menuX')) open(false);
    else if (e.target.closest('.m-find')) {
      open(false, false);
      $('#q-top').click();
    } else if (e.target.closest('a')) open(false, false);
  };
  menu.onkeydown = (e) => {
    if (e.key === 'Escape') open(false);
    if (e.key !== 'Tab') return;
    const f = $$('a,button', menu),
      a = e.shiftKey ? f[0] : f.at(-1);
    if (document.activeElement === a) {
      e.preventDefault();
      (e.shiftKey ? f.at(-1) : f[0]).focus();
    }
  };
  addEventListener('resize', () => innerWidth > 960 && on && open(false, false));
  return { open, isOpen: () => on || set >= 0 };
}
