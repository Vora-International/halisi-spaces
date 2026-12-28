// One search for the whole site. Type "godown embakasi", or tap a kind and an area. Results show as you go.
import { $, $$, esc } from './ui.js';
import { liveProps, AREAS, ksh, km } from './store.js';
import { pic, title, facts, all } from './card.js';
const ART = {
    Office: '<path d="M9 41V7h18v34M27 17h12v24M5 41h38M14 14h8M14 21h8M14 28h8M14 35h8M32 24h3M32 31h3"/>',
    Godown: '<path d="M5 41V19L24 9l19 10v22M3 41h42M14 41V25h20v16M14 30h20M14 35h20"/>',
    Shop: '<path d="M8 22v19h32V22M4 41h40M9 9h30l4 10H5zM5 19c0 5 8 5 8 0 0 5 7 5 7 0 0 5 8 5 8 0 0 5 7 5 7 0 0 5 8 5 8 0M14 41V29h9v12M28 29h7v6h-7z"/>',
  },
  SAME = {
    Office: 'office ofis desk',
    Godown: 'godown warehouse store storage yard',
    Shop: 'shop retail stall duka',
  };
export const glass =
  '<svg class="glass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
export function search({ pill, go }) {
  const q = $('#q');
  let type = '',
    area = '',
    on = false,
    from = null;
  q.innerHTML = `<div class="q-top">${glass}<input id="q-in" type="text" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Or type it: godown Embakasi" aria-label="What do you need, and where?"><button type="button" id="q-x" class="burger on" aria-label="Close search"><i></i><i></i></button></div><div class="q-body"><p class="q-h">Type</p><div class="q-types" role="group" aria-label="Kind of space"></div><p class="q-h" id="q-loc">Location</p><div class="q-areas" role="group" aria-label="Location"></div><div class="q-res"></div></div><button type="button" class="btn" id="q-go"></button>`;
  const box = $('#q-in'),
    fits = (p, t = type, a = area) => (!t || p.type === t) && (!a || p.area === a);
  const say = () => {
    const [t, a] = $$('small', pill);
    t.textContent = type ? type : 'Any type';
    a.textContent = area || 'Any area';
    t.parentNode.classList.toggle('set', !!type);
    a.parentNode.classList.toggle('set', !!area);
  };
  const draw = () => {
    const live = liveProps(),
      l = live.filter((p) => fits(p)),
      areas = [...new Set([...Object.keys(AREAS), ...live.map((p) => p.area)])].filter((a) =>
        live.some((p) => p.area === a && fits(p, type, '')),
      );
    if (area && !areas.includes(area)) areas.unshift(area);
    $('.q-types', q).innerHTML = Object.keys(ART)
      .map(
        (t) =>
          `<button type="button" data-type="${t}" aria-pressed="${t === type}"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ART[t]}</svg>${t}<small>${live.filter((p) => p.type === t).length}</small></button>`,
      )
      .join('');
    $('.q-areas', q).innerHTML = areas
      .map(
        (a) => `<button type="button" data-area="${esc(a)}" aria-pressed="${a === area}">${esc(a)}</button>`,
      )
      .join('');
    const row = (p) =>
        `<a href="#space-${p.id}">${pic(p.photos[0], '90px')}<span><b>${esc(title(p))}</b>${esc(facts(p))}</span><i>${ksh(all(p))}</i></a>`,
      close = (p) => (AREAS[area] && AREAS[p.area] ? km(AREAS[area], AREAS[p.area]) : 99),
      other = live.filter((p) => !type || p.type === type).sort((a, b) => close(a) - close(b));
    $('.q-res', q).innerHTML = l.length
      ? l.slice(0, 3).map(row).join('')
      : `<p>Nothing in ${esc(area || 'this area')} yet. ${other.length ? 'Closest to it:' : ''}</p>${other.slice(0, 2).map(row).join('')}<p><a class="link" href="#shortlist">Tell us what you need and we will look</a></p>`;
    const n = l.length,
      what = type ? type.toLowerCase() : 'space';
    $('#q-go').textContent = n ? `Show ${n} ${what}${n > 1 ? 's' : ''}` : 'Show every space';
    say();
  };
  const read = () => {
    const words = box.value
      .toLowerCase()
      .split(/[\s,]+/)
      .filter((w) => w.length > 1);
    type =
      Object.keys(SAME).find((t) =>
        words.some((w) => SAME[t].split(' ').some((s) => s.startsWith(w) || w === s + 's')),
      ) || '';
    area =
      Object.keys(AREAS).find((a) =>
        words.some((w) =>
          a
            .toLowerCase()
            .split(' ')
            .some((s) => s !== 'road' && s.startsWith(w)),
        ),
      ) || '';
    draw();
  };
  const place = () => {
    const r = from?.getBoundingClientRect(),
      wide = innerWidth > 700 && innerHeight > 520;
    q.classList.toggle('pop', wide);
    q.style.cssText = wide
      ? `left:${Math.max(20, Math.min(innerWidth - 640, pill.contains(from) ? pill.getBoundingClientRect().left - 8 : r.right - 620))}px;top:${pill.contains(from) ? Math.max(12, Math.min(r.top - 8, innerHeight - 600)) : 84}px`
      : '';
  };
  const open = (o, by) => {
    if (o === on) return;
    on = o;
    if (o) {
      from = by;
      draw();
      place();
    }
    q.classList.toggle('on', o);
    $('#veil').classList.toggle('on', o);
    document.body.style.overflow = o && !q.classList.contains('pop') ? 'hidden' : '';
    $('main').inert = $('#foot').inert = $('#bar').inert = o;
    if (o) (matchMedia('(pointer:fine)').matches ? box : $('#q-x')).focus({ preventScroll: true });
    else if (from?.offsetParent) from.focus({ preventScroll: true });
  };
  pill.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('.s-go')) return submit();
    open(true, b);
    // Location: straight to the areas
    if (b.dataset.ask === 'area')
      $('.q-body', q).scrollTop = $('#q-loc').offsetTop - $('.q-body', q).offsetTop;
    else $('.q-body', q).scrollTop = 0;
  };
  $('#q-x').onclick = $('#veil').onclick = () => open(false);
  box.oninput = read;
  const submit = () => {
    const none = !liveProps().some((p) => fits(p));
    from = null;
    open(false);
    go(none ? { type: '', area: '' } : { type, area });
  };
  $('#q-go').onclick = submit;
  q.onclick = (e) => {
    const b = e.target.closest('[data-type],[data-area]');
    if (b) {
      const k = b.dataset.type ? 'type' : 'area',
        v = b.dataset[k];
      if (k === 'type') type = type === v ? '' : v;
      else area = area === v ? '' : v;
      box.value = [type, area].filter(Boolean).join(' ');
      draw();
      $(`[data-${k}="${v}"]`, q)?.focus({ preventScroll: true });
    }
    if (e.target.closest('a')) {
      from = null;
      open(false);
    }
  };
  q.onkeydown = (e) => {
    if (e.key === 'Escape') open(false);
    if (e.key === 'Enter' && e.target === box) submit();
    if (e.key !== 'Tab') return;
    const f = $$('input,button,a', q);
    if (document.activeElement === (e.shiftKey ? f[0] : f.at(-1))) {
      e.preventDefault();
      (e.shiftKey ? f.at(-1) : f[0]).focus();
    }
  };
  addEventListener('resize', () => on && place());
  say();
  return { open: (by) => open(true, by), isOpen: () => on };
}
