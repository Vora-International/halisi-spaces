// One search for the whole site. Type and Location open small lists under the bar. Nobody leaves the page
// until they press Search. The location can be typed, and a wrong spelling is understood.
import { $, $$, esc } from './ui.js';
import { liveProps } from './store.js';
import { GROUPS, understand } from './places.js';
const ART = {
  Office: '<path d="M9 41V7h18v34M27 17h12v24M5 41h38M14 14h8M14 21h8M14 28h8M14 35h8M32 24h3M32 31h3"/>',
  Godown: '<path d="M5 41V19L24 9l19 10v22M3 41h42M14 41V25h20v16M14 30h20M14 35h20"/>',
  Shop: '<path d="M8 22v19h32V22M4 41h40M9 9h30l4 10H5zM5 19c0 5 8 5 8 0 0 5 7 5 7 0 0 5 8 5 8 0 0 5 7 5 7 0 0 5 8 5 8 0M14 41V29h9v12M28 29h7v6h-7z"/>',
};
export const glass =
  '<svg class="glass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
export function search({ pill, go }) {
  const q = $('#q');
  let type = '',
    area = '',
    mode = '', // type, area, or both: the search button in the menu bar shows the two lists together
    from = null;
  q.tabIndex = -1;
  q.innerHTML = `<div class="q-types" role="group" aria-label="Type"></div><label class="q-top">${glass}<input id="q-in" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type a town or area" aria-label="Type a town or area"></label><div class="q-list" role="group" aria-label="Location"></div><button type="button" class="btn" id="q-go"></button>`;
  const box = $('#q-in'),
    list = $('.q-list', q),
    count = (t, a) => liveProps().filter((p) => (!t || p.type === t) && (!a || p.area === a)).length,
    many = (n) => (n ? `<small>${n} open</small>` : '');
  const say = () => {
    const [t, a] = $$('small', pill);
    t.textContent = type || 'Any type';
    a.textContent = area || 'Any area';
    t.parentNode.classList.toggle('set', !!type);
    a.parentNode.classList.toggle('set', !!area);
    const n = count(type, area);
    $('#q-go').textContent = n
      ? `Show ${n} ${type ? type.toLowerCase() : 'space'}${n > 1 ? 's' : ''}`
      : 'Show what we have';
  };
  const read = (t) =>
      understand(
        t,
        liveProps().map((p) => p.area),
      ),
    spot = (a, t = type, kind = '') =>
      `<button type="button" data-area="${esc(a)}" aria-pressed="${a === area}"><span>${kind ? kind + ' in ' : ''}${esc(a)}</span>${many(count(t, a))}</button>`,
    head = (t) => `<p class="q-h">${t}</p>`;
  const places = () => {
    const live = liveProps(),
      text = box.value.trim();
    if (!text) {
      const open = [...new Set(live.filter((p) => !type || p.type === type).map((p) => p.area))].sort();
      list.innerHTML =
        `<button type="button" data-area="" aria-pressed="${!area}"><span>Any area</span></button>` +
        (open.length ? head('Open now') + open.map((a) => spot(a)).join('') : '') +
        GROUPS.map(
          ([h, l]) =>
            head(h) +
            l
              .filter((a) => !open.includes(a))
              .map((a) => spot(a))
              .join(''),
        ).join('');
      return;
    }
    const u = read(text),
      kind = u.type || type;
    list.innerHTML =
      u.places
        .slice(0, 6)
        .map((a) => spot(a, kind, u.type))
        .join('') +
      (u.type && !u.rest
        ? `<button type="button" data-type="${u.type}"><span>${u.type}</span>${many(count(u.type, ''))}</button>`
        : '') +
      `<button type="button" class="q-ask">${glass}<span>Search “${esc(text)}”</span></button>`;
  };
  const draw = () => {
    $('.q-types', q).innerHTML = ['', ...Object.keys(ART)]
      .map(
        (t) =>
          `<button type="button" data-type="${t}" aria-pressed="${t === type}">${t ? `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ART[t]}</svg>` : ''}<span>${t || (mode === 'both' ? 'Any' : 'Any type')}</span>${t ? many(count(t, '')) : ''}</button>`,
      )
      .join('');
    places();
    say();
  };
  // under the bar when there is room, over it when there is not. A phone keyboard makes the room smaller
  const place = () => {
    if (!mode) return;
    const inPill = pill.contains(from),
      a = (inPill ? pill : from).getBoundingClientRect(),
      b = from.getBoundingClientRect(),
      v = window.visualViewport || { height: innerHeight, offsetTop: 0 },
      typing = document.activeElement === box;
    if (!typing && (a.bottom < 0 || a.top > innerHeight)) return open('');
    const edge = Math.min(24, innerWidth * 0.04),
      w = Math.min(innerWidth - edge * 2, mode === 'type' ? 300 : 440),
      left = Math.max(
        edge,
        Math.min(innerWidth - w - edge, inPill ? (mode === 'type' ? a.left : b.left - 8) : b.right - w),
      ),
      end = v.offsetTop + v.height,
      under = end - a.bottom - 24,
      over = a.top - v.offsetTop - 24,
      need = 190;
    q.style.width = w + 'px';
    q.style.left = left + 'px';
    if (under >= need) {
      q.style.top = a.bottom + 14 + 'px';
      q.style.maxHeight = Math.min(480, under) + 'px';
    } else if (over >= need && !typing) {
      q.style.maxHeight = Math.min(480, over) + 'px';
      q.style.top = a.top - 14 - q.offsetHeight + 'px';
    } else {
      q.style.maxHeight = v.height - 16 + 'px';
      q.style.top = v.offsetTop + Math.max(8, Math.min(a.bottom + 14, v.height - 8 - q.offsetHeight)) + 'px';
    }
  };
  const open = (m, by) => {
    const was = from;
    mode = m;
    if (m) {
      from = by;
      box.value = '';
      q.dataset.mode = m;
      q.setAttribute('aria-label', m === 'type' ? 'Type' : m === 'area' ? 'Location' : 'Search spaces');
      draw();
      list.scrollTop = 0;
      place();
    }
    q.classList.toggle('on', !!m);
    $$('[data-ask]', pill).forEach((b) => b.setAttribute('aria-expanded', b.dataset.ask === m));
    if (m)
      // on a phone the keyboard stays down until the box is pressed
      (m !== 'type' && matchMedia('(pointer:fine)').matches ? box : q).focus({ preventScroll: true });
    else if (was?.offsetParent && q.contains(document.activeElement)) was.focus({ preventScroll: true });
  };
  // takes what was typed, if anything, and shows the spaces
  const submit = () => {
    let ask = '',
      typed = '',
      near = [];
    const text = mode ? box.value.trim() : '';
    if (text) {
      const u = read(text);
      if (u.type) type = u.type;
      area = u.places[0] || '';
      if (u.rest && !area) ask = u.rest;
      // we had to guess, so the results page asks "Did you mean"
      if (u.guess && !ask) {
        typed = text;
        near = u.places.slice(1);
      }
    }
    say();
    from = null;
    open('');
    go({ type, area, ask, typed, near });
  };
  pill.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('.s-go')) return submit();
    open(mode === b.dataset.ask ? '' : b.dataset.ask, b);
  };
  box.oninput = () => {
    places();
    list.scrollTop = 0;
    place();
  };
  $('#q-go').onclick = submit;
  q.onclick = (e) => {
    if (e.target.closest('.q-ask')) return submit();
    const b = e.target.closest('[data-type],[data-area]');
    if (b) {
      const typed = box.value.trim() && read(box.value).type;
      if ('type' in b.dataset) type = b.dataset.type;
      else {
        area = b.dataset.area;
        if (typed) type = typed;
      }
      box.value = '';
      if (mode === 'both') {
        const key = 'type' in b.dataset ? `[data-type="${type}"]` : `[data-area="${CSS.escape(area)}"]`;
        draw();
        const again = $(key, q);
        again?.scrollIntoView({ block: 'nearest' });
        again?.focus({ preventScroll: true });
      } else {
        say();
        open('');
      }
    }
  };
  q.onkeydown = (e) => {
    if (e.key === 'Escape') open('');
    if (e.key === 'Enter' && e.target === box) {
      e.preventDefault();
      submit();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const f = $$('input,button,a', q).filter((x) => x.offsetParent),
        i = f.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
      e.preventDefault();
      f[Math.max(0, Math.min(f.length - 1, i))].focus();
    }
  };
  // a press or a Tab outside closes it
  document.addEventListener('pointerdown', (e) => {
    if (mode && !q.contains(e.target) && !pill.contains(e.target) && !from?.contains(e.target)) open('');
  });
  q.addEventListener('focusout', (e) => {
    if (mode && e.relatedTarget && !q.contains(e.relatedTarget) && !pill.contains(e.relatedTarget)) open('');
  });
  for (const [t, n] of [
    [window, 'resize'],
    [window, 'scroll'],
    [window.visualViewport, 'resize'],
    [window.visualViewport, 'scroll'],
  ])
    t?.addEventListener(n, place, { passive: true });
  say();
  return { open: (by) => open(mode ? '' : 'both', by), isOpen: () => !!mode };
}
