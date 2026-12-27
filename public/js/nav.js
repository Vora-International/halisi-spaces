// The menu. One panel grows out of the Menu button; a second grows out of the row you press.
// Used by Halisi Spaces and Halisi Rent.
import { $, $$ } from './ui.js';
const EASE = 'cubic-bezier(.16,1,.3,1)',
  still = () => matchMedia('(prefers-reduced-motion:reduce)').matches,
  wide = () => innerWidth > 900;
// rows: [label, href, {tiles}] where tiles are {img, alt, title, links:[[label, href]], href}
export function nav({ bar, menu, logo, mark, action, rows, small, contact }) {
  bar.innerHTML = `<a href="#home" aria-label="${logo.name}, home">${logo.svg}</a><a class="act" href="${action[1]}">${action[0]}</a><button id="menuB" aria-haspopup="dialog" aria-expanded="false" aria-controls="menu"><span>Menu</span><i class="dia" aria-hidden="true"></i></button>`;
  const tile = (t) =>
    t.links
      ? `<div class="tile words">${t.title ? `<h3>${t.title}</h3>` : ''}${t.links.map((l) => `<a href="${l[1]}">${l[0]}</a>`).join('')}</div>`
      : `<a class="tile photo" href="${t.href}"><img src="${t.img}" alt="" loading="lazy" decoding="async"><b>${t.title}</b></a>`;
  menu.innerHTML = `<div class="m-dim" data-shut></div><a class="m-mark" href="#home" tabindex="-1" aria-hidden="true">${mark}</a>
<div class="m-two" id="m-two">${rows.map((r, i) => (r[2] ? `<div class="m-set" data-set="${i}" role="group" aria-label="${r[0]}" hidden><button class="link m-back" type="button">Back</button>${r[2].map(tile).join('')}</div>` : '')).join('')}</div>
<div class="m-one"><button id="menuX" type="button"><span>Close</span><i class="dia" aria-hidden="true"></i></button>
<nav aria-label="Main">${rows.map((r, i) => `<div class="m-row"><a href="${r[1]}">${r[0]}</a>${r[2] ? `<button type="button" data-more="${i}" aria-expanded="false" aria-controls="m-two" aria-label="More in ${r[0]}"><i class="dia" aria-hidden="true"></i></button>` : ''}</div>`).join('')}</nav>
<div class="m-small">${small.map((l) => `<a href="${l[1]}">${l[0]}</a>`).join('')}</div>
<a class="m-card" href="${contact.href}" ${contact.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><img src="${contact.img}" alt=""><b>${contact.title}</b><span>${contact.text}</span></a></div>`;
  const one = $('.m-one', menu),
    two = $('.m-two', menu),
    grow = (el, from, ms, out) => {
      // the shape starts exactly where the button or the dot is
      const b = el.getBoundingClientRect(),
        a = from.getBoundingClientRect(),
        dot = `inset(${a.top - b.top}px ${b.right - a.right}px ${b.bottom - a.bottom}px ${a.left - b.left}px)`,
        all = 'inset(0px 0px 0px 0px)';
      el.getAnimations().forEach((x) => x.cancel());
      return el.animate([{ clipPath: out ? all : dot }, { clipPath: out ? dot : all }], {
        duration: still() ? 0 : ms,
        easing: out ? 'cubic-bezier(.6,0,.4,1)' : EASE,
        fill: 'both',
      });
    },
    come = (list, start, gap) => {
      if (still()) return;
      [...list].forEach((e, i) =>
        e.animate(
          [
            { opacity: 0, translate: '0 26px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 520, delay: start + i * gap, easing: EASE, fill: 'backwards' },
        ),
      );
    };
  let on = false,
    set = -1;
  const more = (i, from) => {
    if (i === set) i = -1;
    $$('[data-more]', menu).forEach((b) => b.setAttribute('aria-expanded', +b.dataset.more === i));
    $$('.m-row', menu).forEach((r, k) => r.classList.toggle('cur', k === i));
    const was = set;
    set = i;
    menu.classList.toggle('two', i >= 0);
    if (i < 0) {
      const b = $(`[data-more="${was}"]`, menu);
      if (was >= 0 && b) {
        const a = grow(two, b, 260, true);
        a.finished.then(() => set < 0 && (two.style.visibility = 'hidden')).catch(() => {});
        if (!wide()) b.focus();
      }
      return;
    }
    $$('.m-set', menu).forEach((s) => (s.hidden = +s.dataset.set !== i));
    two.style.visibility = 'visible';
    grow(two, from, 560);
    const s = $('.m-set:not([hidden])', menu);
    come($$('.tile', s), 120, 80);
    if (!wide()) $('.m-back', s).focus();
  };
  const open = (o, focus = true) => {
    if (o === on) return;
    on = o;
    document.body.style.overflow = o ? 'hidden' : '';
    $('main').inert = $('#foot').inert = bar.inert = o;
    $('#menuB').setAttribute('aria-expanded', o);
    if (o) {
      menu.classList.remove('shut');
      menu.classList.add('open');
      two.style.visibility = 'hidden';
      grow(one, $('#menuB'), 620);
      come([...$$('.m-row', menu), $('.m-small', menu), $('.m-card', menu)], 170, 55);
      if (focus) $('#menuX').focus();
    } else {
      if (set >= 0) more(-1);
      const a = grow(one, $('#menuB'), 360, true);
      menu.classList.remove('open');
      menu.classList.add('shut');
      const end = () => {
        menu.classList.remove('shut');
      };
      a.finished.then(end).catch(() => menu.classList.remove('shut'));
      if (still()) end();
      if (focus) $('#menuB').focus();
    }
  };
  $('#menuB').onclick = () => open(true);
  menu.addEventListener('click', (e) => {
    if (e.target.closest('#menuX') || e.target.closest('[data-shut]')) return open(false);
    if (e.target.closest('.m-back')) return more(-1);
    const b = e.target.closest('[data-more]');
    if (b) return more(+b.dataset.more, b);
    // on a wide screen the row opens its panel; on a phone it goes straight to the page
    const l = e.target.closest('.m-row > a'),
      dot = l?.parentElement.querySelector('[data-more]');
    if (dot && wide()) {
      e.preventDefault();
      e.stopPropagation();
      return more(+dot.dataset.more, dot);
    }
    if (e.target.closest('a')) open(false, false);
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      set >= 0 ? more(-1) : open(false);
    }
    if (e.key !== 'Tab') return;
    const f = $$('a,button', menu).filter(
        (x) => x.offsetParent && x.tabIndex >= 0 && getComputedStyle(x).visibility !== 'hidden',
      ),
      a = e.shiftKey ? f[0] : f.at(-1);
    if (document.activeElement === a) {
      e.preventDefault();
      (e.shiftKey ? f.at(-1) : f[0]).focus();
    }
  });
  return { open, isOpen: () => on };
}
