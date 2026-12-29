// What the three portals share: the frame, the rows, the sheets and the small charts.
import { state, prop, ago, parse, STAFF } from './store.js';
import { $, $$, esc, stacked, wa } from './ui.js';
import { pic, title } from './card.js';
import { go, plain } from './where.js';
// the address of a tab: /admin/checks. ?sample stays
export const to = (k) => `/${location.pathname.split('/')[1]}${k ? '/' + k : ''}${location.search}`;
export const I = (d) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

export const A = {
    home: 'M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z',
    build: 'M5 20V6l7-3 7 3v14M3 20h18M9 9h1.500M13.500 9H15M9 13h1.500M13.500 13H15M10 20v-3h4v3',
    day: 'M5 6h14v14H5zM5 10h14M9 3.500V7M15 3.500V7',
    paper: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
    bars: 'M5 20V11M12 20V4M19 20v-6',
    list: 'M4 6.500l1.500 1.500L8 5M4 13l1.500 1.500L8 11.500M4 19.500 5.500 21 8 18M12 7h8M12 13.500h8M12 20h8',
    pin: 'M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    offer: 'M4 8h16v11H4zM8 8V5h8v3M4 13h16',
    sign: 'M4 20h16M5 15c4-9 7-9 5-2s4-1 6-3 3 2 4 2',
    eye: 'M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    phone:
      'M6 3h4l1.500 5-2.500 1.500a12 12 0 0 0 5.500 5.500l1.500-2.500 5 1.500v4c0 1-1 2-2 2A17 17 0 0 1 4 5c0-1 1-2 2-2z',
    chat: 'M4 5h16v11H9l-5 4z',
    go: 'm9 5 7 7-7 7',
    plus: 'M12 5v14M5 12h14',
    people:
      'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500',
    tick: 'm5 12.500 4.500 4.500L19 7.500',
    land: 'M4 7l5-2 6 2 5-2v12l-5 2-6-2-5 2zM9 5v12M15 7v12',
  },
  part = () =>
    new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening';

// tabs: { key: [name, icon path, draw] }. dots(): which tabs have something waiting
export function portal({ name, tabs, dots = () => ({}), ask, sample, after = {} }) {
  $('#ohead').innerHTML =
    `<a href="/" aria-label="Halisi Spaces, home">${stacked(38)}</a>${name ? `<span class="who">${name}</span>` : ''}<nav aria-label="Portal">${Object.entries(
      tabs,
    )
      .map(
        ([k, [n, d]]) => `<a href="${to(k)}" data-tab="${k}" aria-label="${n}">${I(d)}<span>${n}</span></a>`,
      )
      .join('')}</nav>${ask}`;
  const first = Object.keys(tabs)[0];
  // addresses from before: /admin#checks is now /admin/checks
  const mend = () => {
    const h = location.hash.slice(1);
    if (h && !h.startsWith('join-')) history.replaceState(null, '', to(h === first ? '' : h));
  };
  mend();
  $(`#ohead [data-tab="${first}"]`).href = to('');
  let was;
  const show = (keep) => {
    const [h, arg] = (location.pathname.split('/')[2] || '').split(/-(.*)/),
      tab = tabs[h] ? h : after[h] ? h : Object.keys(tabs)[0],
      d = dots();
    $$('#ohead nav a').forEach((a) => {
      const k = a.dataset.tab;
      k === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
      a.classList.toggle('has', !!d[k]);
    });
    const o = $('#o');
    o.onclick = o.onchange = o.oninput = null;
    o.className = keep === true ? tab : tab + ' in';
    if (after[h]) after[h](o, arg);
    else {
      o.innerHTML = tabs[tab][2]() + `<p class="hint sample">${sample}</p>`;
      tabs[tab][3]?.(o);
    }
    document.title = `${tabs[tab]?.[0] || 'Visit'} | Halisi ${name ? name.toLowerCase() : 'owner'} portal`;
    if (keep !== true) scrollTo(0, 0);
    if (was && keep !== true) o.focus({ preventScroll: true });
    was = tab;
  };
  addEventListener('moved', () => show());
  addEventListener('popstate', () => {
    mend();
    show();
  });
  addEventListener('hashchange', () => {
    if (!location.hash) return;
    mend();
    show();
  });
  document.addEventListener('click', (e) => {
    const l = e.target.closest('a[href]');
    if (!l || l.target || l.origin !== location.origin || !plain(e)) return;
    if (l.pathname.split('/')[1] !== location.pathname.split('/')[1]) return;
    e.preventDefault();
    go(l.pathname + l.search, l.pathname === location.pathname);
  });
  return show;
}
export const help = (t) =>
  `<a class="help" aria-label="Ask Halisi on WhatsApp" target="_blank" rel="noopener" href="${wa(t)}">${I(A.chat)}<span>Ask Halisi</span></a>`;
export const nothing = (t) => `<p class="none">${t}</p>`,
  what = (id) => esc(prop(id) ? title(prop(id)) : id),
  thumb = (p, cls = 'th') =>
    `<span class="${cls}">${p?.photos[0] ? pic(p.photos[0], '120px') : I(A.build)}</span>`;
export const WORD = {
  new: 'Waiting',
  yes: 'Confirmed',
  no: 'Declined',
  done: 'Came',
  missed: 'Did not come',
};
// "Thu, 31 Dec, morning" becomes a page torn from a calendar
export const leaf = (r) => {
  const m = /^(\w{3})\w*,? (\d+) (\w{3})\w*/.exec(r.day);
  return m
    ? `<span class="leaf"><i>${m[1]}</i><b>${m[2]}</b></span>`
    : `<span class="leaf"><i>Any</i><b>day</b></span>`;
};
export const when = (r) => esc(r.day.replace(/^(\w{3}),? /, '$1 '));
export const row = (kind, id, pre, a, b, end = '') =>
  `<button class="row" data-${kind}="${esc(id)}">${pre}<span class="tx"><b>${a}</b><span>${b}</span></span>${end || I(A.go)}</button>`;
export const days = (n) => [...Array(n)].map((_, i) => ago(n - 1 - i)),
  perDay = (n, ids) => days(n).map((d) => ids.reduce((a, k) => a + (state().log[k]?.[d] || 0), 0)),
  sum = (l) => l.reduce((a, b) => a + b, 0);
// a smooth line through the days
export const curve = (l, W, H, pad = 6) => {
  const top = Math.max(1, ...l),
    P = l.map((n, i) => [(i / (l.length - 1)) * W, H - pad - (n / top) * (H - pad * 2)]);
  let d = `M${P[0].map((v) => v.toFixed(1))}`;
  for (let i = 1; i < P.length; i++) {
    const m = ((P[i - 1][0] + P[i][0]) / 2).toFixed(1);
    d += `C${m},${P[i - 1][1].toFixed(1)} ${m},${P[i][1].toFixed(1)} ${P[i].map((v) => v.toFixed(1))}`;
  }
  return { d, P };
};
export const spark = (l) =>
  `<svg class="spark" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path d="${curve(l, 120, 40).d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
export const ORDER = ['docs', 'search', 'visit', 'live'],
  STEP = ['Papers', 'Land search', 'Visit', 'Live'];
export const track = (p) => {
  const at = p.stage === 'live' ? 4 : ORDER.indexOf(p.stage);
  return `<ol class="track" aria-label="${at === 4 ? 'Live' : STEP[at] + ' in progress'}">${STEP.map((n, i) => `<li class="${i < at ? 'ok' : i === at ? 'now' : ''}">${n}</li>`).join('')}</ol>`;
};
// slide a finger along the line to read any day
export function plot(n) {
  const box = $('.plot'),
    d = days(14),
    c = curve(n, 700, 220, 26).P;
  let at = n.indexOf(Math.max(...n));
  const put = (i) => {
    at = Math.min(13, Math.max(0, i));
    const x = c[at][0] / 7;
    $('.dot', box).style.cssText = `left:${x}%;top:${c[at][1] / 2.2}%`;
    const o = $('output', box);
    o.style.left = Math.min(88, Math.max(12, x)) + '%';
    o.innerHTML = `${parse(d[at]).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}<b>${n[at]}</b>`;
  };
  box.onpointermove = box.onpointerdown = (e) => {
    const r = box.getBoundingClientRect();
    put(Math.round(((e.clientX - r.left) / r.width) * 13));
  };
  box.onkeydown = (e) => {
    if (e.key === 'ArrowRight') put(at + 1);
    if (e.key === 'ArrowLeft') put(at - 1);
  };
}
// a sheet: slides up on a phone, sits in the middle on a computer
export function sheet(html, acts = {}) {
  const from = document.activeElement,
    key = Object.entries(from?.dataset || {})[0],
    d = document.createElement('dialog');
  d.className = 'deal';
  d.setAttribute('aria-labelledby', 'dh');
  d.innerHTML = `<button class="close" data-x aria-label="Close">${I('M6 6l12 12M18 6 6 18')}</button>${html}`;
  document.body.append(d);
  d.showModal();
  d.onclick = (e) => {
    const x = e.target.closest('button')?.dataset;
    if (e.target === d || (x && 'x' in x)) return d.close();
    if (x?.act) {
      const r = acts[x.act](e.target.closest('button'), d);
      if (!('stay' in x) && r !== false) {
        d.close();
        d.dispatchEvent(new Event('acted'));
      }
    }
  };
  d.onclose = () => {
    d.remove();
    const back = from?.isConnected ? from : key && $(`[data-${key[0]}="${key[1]}"]`);
    back?.focus({ preventScroll: true });
  };
  return d;
}
export const act = (k, t, q) => `<button class="btn ${q ? 'q' : ''}" data-act="${k}">${t}</button>`;
export const kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');

// the dark card with a line you can slide along
export const chart = (n, label) => {
  const d = days(n.length),
    best = n.indexOf(Math.max(...n)),
    c = curve(n, 700, 220, 26);
  return `<figure class="big"><figcaption><b>${sum(n)}</b><span>${label}</span></figcaption><div class="plot" tabindex="0" role="img" aria-label="Each day for 14 days: ${n.join(', ')}"><svg viewBox="0 0 700 220" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="${c.d}L700,220L0,220Z"/><path class="line" d="${c.d}"/></svg><i class="dot" style="left:${(c.P[best][0] / 7).toFixed(1)}%;top:${(c.P[best][1] / 2.2).toFixed(1)}%"></i><output style="left:${Math.min(88, Math.max(12, c.P[best][0] / 7)).toFixed(1)}%">${dayName(d[best])}<b>${n[best]}</b></output></div><p><span>${dayName(d[0])}</span><span>Today</span></p></figure>`;
};
export const dayName = (x) =>
  parse(x).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const funnel = (l) =>
  `<div class="funnel">${l.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>`;
// who on the team has it
export const staffName = (id) => STAFF.find((s) => s[0] === id)?.[1] || (id ? 'Someone who left' : '');
export const face1 = (id) =>
  id
    ? `<span class="av" title="${esc(staffName(id))}">${esc(staffName(id)[0])}</span>`
    : '<span class="av none" title="Nobody yet">?</span>';
export const pickStaff = (now) =>
  `<fieldset class="pick"><legend>Who goes</legend>${STAFF.map(([k, n]) => `<label><input type="radio" name="staff" value="${k}" ${k === now ? 'checked' : ''}><span>${face1(k)}${esc(n)}</span></label>`).join('')}</fieldset>`;
export const since = (t) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 6e4));
  return m < 1
    ? 'Now'
    : m < 60
      ? m + ' min'
      : m < 1440
        ? Math.round(m / 60) + ' h'
        : Math.round(m / 1440) + ' d';
};
