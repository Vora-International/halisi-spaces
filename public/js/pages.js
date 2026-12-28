// Halisi Spaces: search, space page, saved, shortlist, listing form, owner portal, team queue, site visit.
import { WHATSAPP } from './config.js';
import {
  state,
  change,
  prop,
  liveProps,
  fresh,
  AREAS,
  REF,
  km,
  ksh,
  nice,
  short,
  iso,
  daysSince,
  parse,
} from './store.js';
import { $, $$, esc, toast, wa, phoneOk, draft, reflow, land, icon, viewer } from './ui.js';
import { pic, none, title, freeText, all, card, stampOf } from './card.js';
const F = { type: '', area: '', size: '', power: '', sort: 'new', map: false };
export const setFilter = (o) => Object.assign(F, { type: '', area: '', size: '', power: '', map: false }, o);
const seg = (k, opts) =>
  `<div class="seg" role="group">${opts.map(([v, t]) => `<button type="button" data-f="${k}" data-v="${v}" aria-pressed="${String(F[k]) === String(v)}">${t}</button>`).join('')}</div>`;
const inSize = (p, s) =>
  !s || (s === 's' ? p.size < 1500 : s === 'm' ? p.size >= 1500 && p.size <= 6000 : p.size > 6000);
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function results() {
  let l = liveProps().filter(
    (p) =>
      (!F.type || p.type === F.type) &&
      (!F.area || p.area === F.area) &&
      inSize(p, F.size) &&
      (!F.power || p.power === '3-phase'),
  );
  return l.sort(
    F.sort === 'low'
      ? (a, b) => all(a) - all(b)
      : F.sort === 'big'
        ? (a, b) => b.size - a.size
        : (a, b) => b.checks.visit.localeCompare(a.checks.visit),
  );
}
function map(l) {
  const pts = [...Object.values(REF), ...l.map((p) => AREAS[p.area])],
    la = pts.map((c) => c[0]),
    lo = pts.map((c) => c[1]),
    [a0, a1, o0, o1] = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)],
    at = (c) =>
      `left:${9 + (82 * (c[1] - o0)) / (o1 - o0 || 1)}%;top:${92 - (84 * (c[0] - a0)) / (a1 - a0 || 1)}%`;
  // Two spaces in one area share one pin.
  const areas = [...new Set(l.map((p) => p.area))];
  return `<div class="mapview"><div class="maparea" role="group" aria-label="Spaces by area">${Object.entries(
    REF,
  )
    .map(([n, c]) => `<span class="ref" style="${at(c)}">${n}</span>`)
    .join('')}${areas
    .map((a, i) => {
      const first = l.find((p) => p.area === a);
      return `<a class="pin" style="${at(AREAS[a])}" href="#space-${first.id}" aria-label="${esc(title(first))}"><b>${i + 1}</b></a>`;
    })
    .join('')}</div><ol class="maplist">${l
    .map(
      (p) =>
        `<li><a href="#space-${p.id}"><b>${areas.indexOf(p.area) + 1}</b><span>${esc(title(p))}<small>${p.size.toLocaleString('en-KE')} sq ft</small></span><i>${ksh(all(p))}</i></a></li>`,
    )
    .join(
      '',
    )}</ol></div><p class="mute" style="margin-top:14px">Pins show the area only. You get the exact address when your viewing is confirmed.</p>`;
}
export function find(v) {
  const areas = [...new Set(liveProps().map((p) => p.area))].sort();
  v.innerHTML = `<div class="top"><div><h1 id="cnt"></h1><p class="mute"><span id="kind"></span> These are samples while we prepare our first visits. Real spaces replace them one by one.</p></div><a class="link" href="#shortlist">Ask for a private shortlist</a></div>
 <div class="filters"><div class="f"><span class="lab">Type</span>${seg('type', [
   ['', 'All'],
   ['Office', 'Office'],
   ['Godown', 'Godown'],
   ['Shop', 'Shop'],
 ])}</div><button type="button" class="btn s q" id="more" aria-expanded="false">More filters</button><div class="f x"><span class="lab">Size, sq ft</span>${seg(
   'size',
   [
     ['', 'Any'],
     ['s', 'Under 1,500'],
     ['m', '1,500 to 6,000'],
     ['l', 'Over 6,000'],
   ],
 )}</div><div class="f x"><span class="lab">Power</span>${seg('power', [
   ['', 'Any'],
   ['3', '3-phase'],
 ])}</div>
 <div class="f x"><label for="f-area">Area</label><select id="f-area"><option value="">All Nairobi</option>${areas.map((a) => `<option ${a === F.area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div><div class="f x"><label for="f-sort">Order</label><select id="f-sort"><option value="new">Newest visit</option><option value="low">Lowest cost</option><option value="big">Largest</option></select></div><div class="f"><span class="lab">View</span>${seg(
   'map',
   [
     [false, 'Photos'],
     [true, 'Map'],
   ],
 )}</div></div><div id="res"></div>`;
  $('#f-sort').value = F.sort;
  const draw = () => {
    const l = results();
    $('#cnt').textContent = l.length === 1 ? '1 space' : l.length + ' spaces';
    $('#kind').textContent =
      `${F.type ? F.type + 's' : 'Offices, godowns and shops'} to let in ${F.area || 'Nairobi'}.`;
    reflow(
      $('#res'),
      () =>
        ($('#res').innerHTML = !l.length
          ? `<div class="empty"><h2>Nothing fits that yet</h2><p>We only list what we have checked, so the list is short. Clear the filters, or tell us what you need and we will look for it.</p><button class="btn" id="clr">Clear filters</button> <a class="btn q" href="#shortlist">Tell us what you need</a></div>`
          : F.map
            ? map(l)
            : `<h2 class="vh">Results</h2><div class="grid">${l.map((p) => card(p)).join('')}</div>`),
    );
    $$('[data-f]', v).forEach((b) => b.setAttribute('aria-pressed', String(F[b.dataset.f]) === b.dataset.v));
  };
  v.onclick = (e) => {
    const b = e.target.closest('[data-f]');
    if (b) {
      F[b.dataset.f] = b.dataset.f === 'map' ? b.dataset.v === 'true' : b.dataset.v;
      draw();
    }
    if (e.target.id === 'more') {
      const o = e.target.getAttribute('aria-expanded') !== 'true';
      e.target.setAttribute('aria-expanded', o);
      e.target.textContent = o ? 'Fewer filters' : 'More filters';
      e.target.parentElement.classList.toggle('all', o);
    }
    if (e.target.id === 'clr') {
      setFilter({});
      find(v);
    }
  };
  v.onchange = (e) => {
    if (e.target.id === 'f-area') {
      F.area = e.target.value;
      draw();
    }
    if (e.target.id === 'f-sort') {
      F.sort = e.target.value;
      draw();
    }
  };
  draw();
}

function plan(p, small) {
  const m2 = p.size * 0.0929,
    w = Math.sqrt(m2 * 1.6),
    d = m2 / w,
    W = 640,
    H = W / 1.6,
    n = Math.min(p.bays, 4);
  const bays = n
    ? [...Array(n)]
        .map((_, i) => {
          const bw = W / (n * 2 + 1),
            x = bw * (i * 2 + 1);
          return `<line x1="${x}" x2="${x + bw}" y1="${H}" y2="${H}" stroke="#fff" stroke-width="13"/><path d="M${x} ${H - 5}h${bw}M${x} ${H + 5}h${bw}" stroke="var(--jac)" stroke-width="2.5"/>`;
        })
        .join('')
    : `<line x1="${W * 0.44}" x2="${W * 0.56}" y1="${H}" y2="${H}" stroke="#fff" stroke-width="13"/><path d="M${W * 0.44} ${H}V${H - W * 0.12}A${W * 0.12} ${W * 0.12} 0 0 1 ${W * 0.56} ${H}" fill="none" stroke="var(--jac)" stroke-width="2.5"/>`;
  return `<svg class="plan" viewBox="${small ? `-8 -8 ${W + 16} ${H + 20}` : `-8 -52 ${W + 156} ${H + 82}`}" style="width:100%;height:auto" ${small ? 'aria-hidden="true"' : `role="img" aria-label="Floor plan, ${w.toFixed(1)} by ${d.toFixed(1)} metres"`}><rect width="${W}" height="${H}" fill="#fff" stroke="var(--ink)" stroke-width="9"/>${bays}<g ${small ? 'display="none"' : ''} font-family="var(--font)" font-size="21" font-weight="600" fill="var(--ink)"><text x="${W / 2}" y="-24" text-anchor="middle">${w.toFixed(1)} m</text><text x="${W + 20}" y="${H / 2 + 7}">${d.toFixed(1)} m</text><text x="${W / 2}" y="${H / 2 + 7}" text-anchor="middle" font-size="26">${p.size.toLocaleString('en-KE')} sq ft</text></g></svg>`;
}
export function space(v, id) {
  const p = prop(id);
  if (!p || !fresh(p)) {
    v.innerHTML = `<div class="empty"><h1 style="font-size:48px">This space is not listed</h1><p style="margin-top:14px">${p ? 'It has not passed all three checks, or its 90 days are up. It comes back after our next visit.' : 'We could not find that listing. It may have been let.'}</p><a class="btn" href="#find">See spaces open now</a></div>`;
    return;
  }
  const c = AREAS[p.area],
    dep = p.rent * 2,
    next = new Date(parse(p.checks.visit).getTime() + 90 * 864e5);
  const shots = p.photos.map((k) => pic(k, '100vw', true)),
    source = (k) => (k.startsWith('data:') ? 'Taken ' + nice(p.checks.visit) : 'Sample listing, stock photo'),
    photo = (k, i, more) =>
      `<figure><button class="shot" data-shot="${i}" aria-label="Open photo ${i + 1} of ${shots.length}">${pic(k, i ? '33vw' : '70vw', !i)}${more ? `<span class="more">${more} more</span>` : ''}</button>${i ? '' : `<figcaption>${source(k)}</figcaption>`}</figure>`,
    tiles = p.photos.slice(0, 3).map((k, i) => photo(k, i, i === 2 ? p.photos.length - 3 : 0));
  if (!tiles.length) tiles.push(`<figure>${none}</figure>`);
  if (tiles.length < 3)
    tiles.push(
      `<figure class="tile"><button data-to="plan-h"><span>Floor plan</span>${plan(p, true)}</button></figure>`,
    );
  if (tiles.length < 3)
    tiles.push(
      `<figure class="tile seen"><button data-to="checks-h"><span>What we checked</span>${stampOf(p.checks.visit, 150)}</button></figure>`,
    );
  const near = liveProps()
      .filter((x) => x.id !== p.id)
      .sort(
        (x, y) =>
          (y.type === p.type) - (x.type === p.type) || Math.abs(x.size - p.size) - Math.abs(y.size - p.size),
      )
      .slice(0, 3),
    days = [...Array(7)]
      .map((_, i) => new Date(Date.now() + (i + 1) * 864e5))
      .filter((d) => d.getDay())
      .slice(0, 5),
    day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    key = [
      ['size', p.size.toLocaleString('en-KE') + ' sq ft', 'Size'],
      ['power', p.power, 'Power'],
      p.bays
        ? ['bays', p.bays, p.bays > 1 ? 'Loading bays' : 'Loading bay']
        : ['parking', p.parking || 'None', 'Parking'],
      ['height', p.ceiling + ' m', 'Ceiling'],
    ],
    more = [
      ['Available', freeText(p).replace('Free now', 'Now').replace('Free ', 'From ')],
      ['Allowed use', p.use],
      ['Title', p.tenure],
      p.bays ? ['Parking', p.parking || 'None'] : null,
      ['To the city centre', `${km(c, REF['City centre'])} km`],
      ['To the airport, JKIA', `${km(c, REF.JKIA)} km`],
      ['Listing', p.id],
    ].filter(Boolean);
  v.innerHTML = `<div class="gal">${tiles.join('')}</div>
 <div class="split"><div><h1>${esc(title(p))}</h1><p style="margin-top:18px;max-width:56ch;font-size:19px">${esc(p.desc || '')}</p>
 <dl class="keyf">${key.map(([k, a, b]) => `<div><dt>${icon(k)}<span>${b}</span></dt><dd>${esc(a)}</dd></div>`).join('')}</dl>
 <section style="margin-bottom:64px"><h2 class="sub">Details</h2><div class="rows">${more.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('')}</div></section>
 <section class="report">${stampOf(p.checks.visit, 210)}<div><h2 id="checks-h" tabindex="-1">What we checked</h2><div class="rows"><div><span>Owner’s ID matches the title</span><b class="n">${short(p.checks.docs)}</b></div><div><span>Land search, no cautions</span><b class="n">${short(p.checks.search)}</b></div><div><span>Visited, measured, photographed</span><b class="n">${short(p.checks.visit)}</b></div></div><p class="mute" style="margin-top:12px">We go back by ${nice(iso(next))}.</p></div></section>
 <section style="margin-top:64px"><h2 class="sub" id="plan-h" tabindex="-1">Floor plan</h2>${plan(p)}<p class="mute">A simple outline from the measured size. Distances to the city and airport are straight lines.</p></section></div>
 <aside><p class="price">${ksh(all(p))}</p><p class="mute" style="margin:8px 0 18px">a month, all in${p.was > p.rent ? `. Rent cut from ${ksh(p.was)} to ${ksh(p.rent)}` : ''}</p><div class="rows"><div><span>Rent</span><b class="n">${ksh(p.rent)}</b></div><div><span>Service charge</span><b class="n">${ksh(p.service)}</b></div><div><span>Deposit, 2 months’ rent</span><b class="n">${ksh(dep)}</b></div><div><span>To move in</span><b class="n">${ksh(dep + all(p))}</b></div></div>
 <div style="display:flex;gap:22px;margin:4px 0 22px"><button class="link" data-save="${p.id}" aria-pressed="${state().saved.includes(p.id)}">${state().saved.includes(p.id) ? 'Saved' : 'Save'}</button><a class="link" href="#saved">Compare saved</a></div>
 <form class="panel fields" id="view-form" novalidate><h2 style="font-size:26px">See it in person</h2><div><label for="v-name">Your name</label><input id="v-name" name="name" autocomplete="name" required maxlength="80"></div><div><label for="v-co">Company</label><input id="v-co" name="company" autocomplete="organization" required maxlength="100"></div><div><label for="v-ph">Phone</label><input id="v-ph" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="07.."></div><fieldset class="days"><legend>Pick a day</legend>${days.map((d, i) => `<label><input type="radio" name="day" value="${day(d)}" ${i ? '' : 'checked'}><span>${d.toLocaleDateString('en-GB', { weekday: 'short' })}<b>${d.getDate()}</b></span></label>`).join('')}</fieldset><fieldset class="days wide"><legend>Time</legend>${['Morning', 'Afternoon'].map((t, i) => `<label><input type="radio" name="time" value="${t.toLowerCase()}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</fieldset><p id="v-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><button class="btn">Request a viewing</button><p class="mute" style="font-size:15px">Free. Someone from Halisi meets you there. We never take rent or deposits.</p></form><div class="talk"><span>Rather talk first?</span><a class="link" target="_blank" rel="noopener" href="${wa(`Hello Halisi, I have a question about ${title(p)} (${p.id}).`)}">WhatsApp</a><a class="link" href="tel:+${WHATSAPP}">Call</a></div></aside></div>${near.length ? `<section class="near"><div class="top"><h2 class="sub" style="margin:0">More we have seen</h2><a class="link" href="#find">See every space</a></div><div class="grid">${near.map((x) => card(x)).join('')}</div></section>` : ''}<div id="buy"><span><b>${ksh(all(p))}</b>a month, all in</span><button class="btn s">Request a viewing</button></div>`;
  v.onclick = (e) => {
    const s = e.target.closest('[data-shot]'),
      t = e.target.closest('[data-to]');
    if (s) viewer(shots, +s.dataset.shot, s);
    if (t) {
      const h = $('#' + t.dataset.to);
      h.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' });
      h.focus({ preventScroll: true });
    }
  };
  land($('.report .stamp', v));
  const f = $('#view-form'),
    clear = draft(f);
  const buy = $('#buy');
  buy.querySelector('button').onclick = () => {
    f.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
    $('#v-name').focus({ preventScroll: true });
  };
  new IntersectionObserver(([e], o) => {
    if (!buy.isConnected) return o.disconnect();
    buy.classList.toggle('off', e.isIntersecting || e.boundingClientRect.top < 0);
  }).observe($('aside', v));
  f.onsubmit = (e) => {
    e.preventDefault();
    const { time, ...d } = Object.fromEntries(new FormData(f)),
      er = $('#v-err'),
      bad = !d.name.trim()
        ? ['v-name', 'Please add your name.']
        : !d.company.trim()
          ? ['v-co', 'Please add your company.']
          : !phoneOk(d.phone)
            ? ['v-ph', 'Please add a Kenyan mobile number, like 0712 345 678.']
            : null;
    if (bad) {
      er.textContent = bad[1];
      er.hidden = false;
      $('#' + bad[0]).focus();
      return;
    }
    const ok = change((s) =>
      s.requests.unshift({
        id: 'r' + Date.now(),
        prop: p.id,
        ...d,
        day: `${d.day}, ${time}`,
        by: 'WhatsApp',
        at: iso(),
        status: 'new',
      }),
    );
    clear();
    const t = `Hello Halisi, I would like to view ${title(p)} (${p.id}). ${d.name}, ${d.company}, ${d.phone}. Best time: ${d.day}, ${time}.`;
    f.outerHTML = `<div class="panel" id="v-done" tabindex="-1"><h2 style="font-size:26px">One last step, ${esc(d.name.split(' ')[0])}</h2><p style="margin:12px 0 20px">Send the request to our team on WhatsApp. Your details are already filled in.</p><a class="btn" target="_blank" rel="noopener" href="${wa(t)}">Send on WhatsApp</a>${ok ? '' : '<p style="margin-top:14px">This browser is full, so the request is not saved here. WhatsApp still works.</p>'}</div>`;
    $('#v-done').focus();
  };
}

export function saved(v) {
  const l = state()
    .saved.map(prop)
    .filter((p) => p && fresh(p));
  if (!l.length) {
    v.innerHTML = `<div class="empty"><h1 style="font-size:48px">Nothing saved yet</h1><p style="margin-top:14px">Save two or three spaces and compare them here, side by side.</p><a class="btn" href="#find">Find a space</a></div>`;
    return;
  }
  const best = (f, lo) => (l.length > 1 ? (lo ? Math.min : Math.max)(...l.map(f)) : NaN),
    R = [
      ['All in, a month', (p) => ksh(all(p)), all, 1],
      ['Per sq ft', (p) => 'KSh ' + Math.round(all(p) / p.size), (p) => Math.round(all(p) / p.size), 1],
      ['To move in', (p) => ksh(p.rent * 2 + all(p)), (p) => p.rent * 2 + all(p), 1],
      ['Size', (p) => p.size.toLocaleString('en-KE') + ' sq ft', (p) => p.size, 0],
      ['Power', (p) => p.power],
      ['Loading bays', (p) => p.bays || 'None'],
      ['Parking', (p) => p.parking || 'None'],
      ['Ceiling', (p) => p.ceiling + ' m'],
      ['Available', freeText],
      ['Last visit', (p) => short(p.checks.visit)],
    ];
  v.innerHTML = `<div class="top"><h1>${l.length > 1 ? 'Side by side' : 'Saved'}</h1><p class="mute">The best figure in each row is in violet.</p></div>${l.length > 3 ? `<p class="mute swipe">Swipe the table to see all ${l.length}.</p>` : ''}<div class="cmpbox"><table class="cmp" style="--n:${l.length};--k:${l.length > 3 ? 2.35 : l.length}"><thead><tr><th scope="col"></th>${l.map((p) => `<th scope="col"><a href="#space-${p.id}">${pic(p.photos[0], '30vw') || none}<span>${esc(title(p))}</span></a><button class="link" data-save="${p.id}" aria-pressed="true">Remove</button></th>`).join('')}</tr></thead><tbody>${R.map(([n, t, val, lo]) => `<tr><th scope="row">${n}</th>${l.map((p) => `<td class="${val && val(p) === best(val, lo) ? 'best' : ''}">${esc(t(p))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function shortlist(v) {
  v.innerHTML = `<div class="duo"><div><h1 style="font-size:clamp(40px,5vw,72px)">Tell us once. We send only what fits.</h1><p style="margin:20px 0 40px;font-size:19px" class="mute">Some owners do not want their space online. We check those too, and show them privately to businesses that match.</p>
 <form class="fields" id="sl" novalidate><div class="two"><div><label for="q-type">Space</label><select id="q-type" name="type"><option>Office</option><option>Godown</option><option>Shop</option></select></div><div><label for="q-size">Size, sq ft</label><input id="q-size" name="size" inputmode="numeric" placeholder="3,000"></div></div><div class="two"><div><label for="q-area">Area</label><select id="q-area" name="area"><option>Any area</option>${Object.keys(
   AREAS,
 )
   .map((a) => `<option>${a}</option>`)
   .join(
     '',
   )}</select></div><div><label for="q-max">Most you will pay a month</label><input id="q-max" name="max" inputmode="numeric" placeholder="KSh"></div></div><div><label for="q-need">Anything it must have</label><textarea id="q-need" name="need" rows="3" maxlength="400"></textarea></div><div class="two"><div><label for="q-name">Your name and company</label><input id="q-name" name="name" required maxlength="120"></div><div><label for="q-ph">Phone</label><input id="q-ph" name="phone" type="tel" required></div></div><p id="q-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><button class="btn" style="justify-self:start">Continue on WhatsApp</button></form></div><div class="side">${pic('office-c', '50vw')}</div></div>`;
  const f = $('#sl'),
    clear = draft(f);
  f.onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)),
      er = $('#q-err'),
      b = !d.name.trim()
        ? ['q-name', 'Please add your name.']
        : !phoneOk(d.phone)
          ? ['q-ph', 'Please add a Kenyan mobile number, like 0712 345 678.']
          : null;
    if (b) {
      er.textContent = b[1];
      er.hidden = false;
      $('#' + b[0]).focus();
      return;
    }
    change((s) =>
      s.requests.unshift({
        id: 'r' + Date.now(),
        prop: '',
        company: 'Private shortlist',
        name: d.name,
        phone: d.phone,
        by: 'WhatsApp',
        day: [d.type, d.size && d.size + ' sq ft', d.area, d.max && 'up to KSh ' + d.max]
          .filter(Boolean)
          .join(', '),
        at: iso(),
        status: 'new',
      }),
    );
    clear();
    f.outerHTML = `<div class="panel" id="q-done" tabindex="-1"><h2 style="font-size:28px">Your request is ready</h2><p style="margin:12px 0 20px">Send it on WhatsApp and our team starts looking.</p><a class="btn" target="_blank" rel="noopener" href="${wa(`Hello Halisi, I need a private shortlist. ${d.type}${d.size ? ', ' + d.size + ' sq ft' : ''}, ${d.area}${d.max ? ', up to KSh ' + d.max + ' a month' : ''}. ${d.need} ${d.name}, ${d.phone}`)}">Send on WhatsApp</a></div>`;
    $('#q-done').focus();
  };
}

const num = (s) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
export function list(v) {
  v.innerHTML = `<div class="duo"><div><h1 style="font-size:clamp(40px,5vw,72px)">Put your space through the checks.</h1><p style="margin:20px 0 40px;font-size:19px" class="mute">Free to list. We call you, check the papers, then visit. Not every space gets in.</p>
 <form class="fields" id="ls" novalidate><div class="two"><div><label for="l-type">Type</label><select id="l-type" name="type"><option>Office</option><option>Godown</option><option>Shop</option></select></div><div><label for="l-area">Area</label><select id="l-area" name="area">${Object.keys(
   AREAS,
 )
   .map((a) => `<option>${a}</option>`)
   .join(
     '',
   )}</select></div></div><div class="two"><div><label for="l-size">Size, sq ft</label><input id="l-size" name="size" inputmode="numeric" required></div><div><label for="l-rent">Rent a month, KSh</label><input id="l-rent" name="rent" inputmode="numeric" required></div></div><div class="two"><div><label for="l-serv">Service charge, KSh</label><input id="l-serv" name="service" inputmode="numeric" placeholder="0"></div><div><label for="l-pow">Power</label><select id="l-pow" name="power"><option>Single phase</option><option>3-phase</option></select></div></div><div class="two"><div><label for="l-name">Your name</label><input id="l-name" name="name" autocomplete="name" required maxlength="80"></div><div><label for="l-ph">Phone</label><input id="l-ph" name="phone" type="tel" autocomplete="tel" required></div></div><p id="l-fee" aria-live="polite">Free to list. You pay Halisi once, when a tenant signs.</p><p class="mute" style="font-size:15px">Your phone number, ID and title are never shown on the site.</p><p id="l-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><button class="btn" style="justify-self:start">Send for checking</button></form></div><div class="side">${pic('godown-a', '50vw')}</div></div>`;
  const f = $('#ls'),
    clear = draft(f),
    fee = () => {
      const r = Math.min(99999999, num($('#l-rent').value) || 0);
      $('#l-fee').innerHTML =
        r < 1000
          ? 'Free to list. You pay Halisi once, when a tenant signs.'
          : `When a tenant signs, you pay Halisi once: <b>${ksh(r)}</b> for a lease of 3 years or more, <b>${ksh(r / 2)}</b> for 1 to 2 years.`;
    };
  $('#l-rent').addEventListener('input', fee);
  fee();
  f.onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)),
      er = $('#l-err'),
      b =
        num(d.size) < 50 || num(d.size) > 1e6
          ? ['l-size', 'Please add the size in square feet, 50 or more.']
          : num(d.rent) < 1000
            ? ['l-rent', 'Please add the monthly rent in shillings.']
            : !d.name.trim()
              ? ['l-name', 'Please add your name.']
              : !phoneOk(d.phone)
                ? ['l-ph', 'Please add a Kenyan mobile number, like 0712 345 678.']
                : null;
    if (b) {
      er.textContent = b[1];
      er.hidden = false;
      $('#' + b[0]).focus();
      return;
    }
    let id;
    const ok = change((s) => {
      id = 'HS-0' + ++s.seq;
      s.props.push({
        id,
        type: d.type,
        area: d.area,
        size: num(d.size),
        rent: num(d.rent),
        service: num(d.service),
        power: d.power,
        bays: 0,
        parking: 0,
        ceiling: 3,
        free: '',
        photos: [],
        owner: 'mwangi',
        stage: 'docs',
        checks: {},
        desc: '',
        use: 'Commercial',
        tenure: 'To confirm',
        views: 0,
        note: `From ${d.name}, ${d.phone}. Papers to collect.`,
        mine: true,
      });
    });
    clear();
    const p = prop(id),
      t = `Hello Halisi, please check my space. ${d.type}, ${d.area}, ${p.size} sq ft, rent KSh ${p.rent} a month, service charge KSh ${p.service}, ${d.power}. ${d.name}, ${d.phone}.`;
    f.outerHTML = `<div class="panel" id="l-done" tabindex="-1"><h2 style="font-size:28px">One last step, ${esc(d.name.trim().split(' ')[0])}</h2><p style="margin:12px 0 20px">Send your space to our team on WhatsApp. The details are already filled in.</p><a class="btn" target="_blank" rel="noopener" href="${wa(t)}">Send on WhatsApp</a><p style="margin-top:16px">${ok ? `Saved on this device as ${id}. <a class="link" href="#owner">See it in your portal</a>` : 'This browser is full, so nothing was saved here. WhatsApp still works.'}</p></div>`;
    $('#l-done').focus();
  };
}

export function owner(v) {
  const s = state(),
    L = s.props.filter((p) => p.owner === 'mwangi').reverse(),
    ids = L.map((p) => p.id),
    rq = s.requests.filter((r) => ids.includes(r.prop)),
    o = s.offer,
    op = prop(o.prop),
    order = ['docs', 'search', 'visit', 'live'];
  v.innerHTML = `<div class="top"><h1>Your spaces</h1><a class="btn" href="#list">Add a space</a></div><div class="stats"><div><b>${L.reduce((a, p) => a + (p.views || 0), 0)}</b><span>views this month</span></div><div><b>${rq.length}</b><span>viewing ${rq.length === 1 ? 'request' : 'requests'}</span></div><div><b>${L.filter(fresh).length}</b><span>live now</span></div></div>
 ${L.map((p) => {
   const at = order.indexOf(p.stage),
     t = [
       ['Documents', p.checks.docs],
       ['Land search', p.checks.search],
       ['Site visit', p.checks.visit],
       ['Live', p.stage === 'live' ? p.checks.visit : ''],
     ];
   return `<article class="prop">${p.photos[0] ? pic(p.photos[0], '220px') : `<div style="aspect-ratio:4/3;background:var(--mist)">${none}</div>`}<div><h2 style="font-size:28px">${esc(title(p))}</h2><p class="mute" style="margin-top:6px">${p.id} · ${p.size.toLocaleString('en-KE')} sq ft · ${ksh(p.rent)} a month</p>
 ${p.stage === 'failed' ? `<div class="ask" style="margin-top:20px"><p><b>This space did not pass.</b> ${esc(p.note || '')} Fix it and send it again.</p><button class="btn s" data-again="${p.id}">Send again</button></div>` : `<ol class="steps">${t.map(([n, d], i) => `<li class="${d ? 'ok' : i === at ? 'now' : ''}">${n}<small>${d ? short(d) : i === at ? 'In progress' : 'Waiting'}</small></li>`).join('')}</ol>`}
 ${p.stage === 'search' && !p.approved ? `<div class="ask"><p><b>One step is yours.</b> Approve our search request on Ardhisasa, then tell us here.</p><button class="btn s" data-appr="${p.id}">I have approved it</button></div>` : ''}
 ${o.prop === p.id && p.stage === 'live' ? (o.status === 'open' ? `<div class="ask"><p><b>You have an offer.</b> A logistics company offers ${ksh(o.rent)} a month for ${o.years} years. Our fee would be ${ksh(o.rent)}, once, after their first rent clears.</p><span style="display:flex;gap:10px"><button class="btn s" data-offer="accepted">Accept</button><button class="btn s q" data-offer="declined">Decline</button></span></div>` : `<div class="ask"><p>${o.status === 'accepted' ? `<b>Offer accepted.</b> We are preparing the lease. Fee due: ${ksh(o.rent)}, after the first rent clears.` : '<b>Offer declined.</b> Your space stays open to others.'}</p><button class="link" data-offer="open">Undo</button></div>`) : ''}</div></article>`;
 }).join('')}`;
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.appr) {
      change((s) => {
        prop(b.dataset.appr).approved = true;
      });
      toast('Thank you. Our team finishes the search now.');
      owner(v);
    }
    if (b.dataset.offer) {
      change((s) => {
        s.offer.status = b.dataset.offer;
      });
      owner(v);
    }
    if (b.dataset.again) {
      change(() => {
        const p = prop(b.dataset.again);
        p.stage = 'docs';
        p.checks = {};
        p.approved = false;
        p.note = 'Sent again by the owner.';
      });
      owner(v);
    }
  };
}

let stage = 0;
export function team(v) {
  const s = state(),
    col = (k) => s.props.filter((p) => p.stage === k),
    due = s.props.filter((p) => p.stage === 'live' && !fresh(p)),
    rq = s.requests;
  const job = (p, body) =>
      `<article class="job"><h3>${esc(title(p))}</h3><p class="mute">${p.id} · ${p.size.toLocaleString('en-KE')} sq ft</p>${p.note && p.stage !== 'live' ? `<p>${esc(p.note)}</p>` : ''}<div class="do">${body}</div></article>`,
    nil = '<p class="mute" style="padding:12px 0">Nothing here.</p>',
    stages = [
      ['Papers', col('docs')],
      ['Search', col('search')],
      ['Visit', col('visit').concat(due)],
      ['Live', col('live').filter(fresh)],
    ],
    C = (n, l, f) =>
      `<section aria-label="${n}"><h2>${n}<span>${l.length}</span></h2>${l.map(f).join('') || nil}</section>`;
  v.innerHTML = `<div class="top"><div><h1>Checks</h1><p class="mute">A space moves right only when it passes. Nothing skips a column.</p></div></div><div class="seg stages" role="group" aria-label="Stage">${stages.map(([n, l], i) => `<button type="button" data-st="${i}" aria-pressed="${i === stage}">${n} ${l.length}</button>`).join('')}</div><div class="board" data-stage="${stage}">
 ${C('Documents', col('docs'), (p) => job(p, `<button class="btn s" data-go="${p.id}">Papers match</button><button class="link" data-fail="${p.id}">Fail</button>`))}
 ${C('Land search', col('search'), (p) => job(p, p.approved ? `<button class="btn s" data-go="${p.id}">Title is clean</button><button class="link" data-fail="${p.id}">Fail</button>` : '<span class="mute">Waiting for the owner to approve</span>'))}
 ${C('Site visit', col('visit').concat(due), (p) => job(p, `<a class="btn s" href="#visit-${p.id}">Start visit</a><button class="link" data-fail="${p.id}">Fail</button>`))}
 ${C('Live', col('live').filter(fresh), (p) => job(p, `<span class="mute">Visit again in ${90 - daysSince(p.checks.visit)} days</span><a class="link" href="#space-${p.id}">Open</a>`))}</div>
 <h2 class="sub" style="margin-top:60px">Viewing requests</h2><div class="rows">${rq.length ? rq.map((r) => `<div style="align-items:center;flex-wrap:wrap"><span><b>${esc(r.name)}</b>, ${esc(r.company)}<br><span class="mute">${r.prop ? `<a href="#space-${esc(r.prop)}">${esc(r.prop)}</a>, ` : ''}${esc(r.day)}, asked ${short(r.at)}${r.phone ? ', ' + esc(r.phone) : ''}</span></span><button class="btn s ${r.status === 'done' ? 'q' : ''}" data-req="${esc(r.id)}">${r.status === 'done' ? 'Done, reopen' : 'Mark as done'}</button></div>`).join('') : nil}</div>
 ${
   col('failed').length
     ? `<h2 class="sub" style="margin-top:60px">Did not pass</h2><div class="rows">${col('failed')
         .map(
           (p) =>
             `<div><span>${esc(title(p))}, ${p.id}</span><span class="mute">${esc(p.note || '')}</span></div>`,
         )
         .join('')}</div>`
     : ''
 }`;
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = b.dataset;
    if (x.st) {
      stage = +x.st;
      team(v);
      $(`[data-st="${stage}"]`).focus();
    }
    if (x.go) {
      change(() => {
        const p = prop(x.go),
          k = p.stage;
        p.checks[k] = iso();
        p.stage = k === 'docs' ? 'search' : 'visit';
        p.note = k === 'docs' ? 'Search request sent to the owner.' : 'Ready for a visit.';
      });
      team(v);
    }
    if (x.fail) {
      change(() => {
        const p = prop(x.fail);
        p.note =
          { docs: 'The papers did not match.', search: 'The land search showed a problem.' }[p.stage] ||
          'The site visit did not match the listing.';
        p.stage = 'failed';
      });
      toast('Taken off the board. The owner sees why.');
      team(v);
    }
    if (x.req) {
      change((s) => {
        const r = s.requests.find((r) => r.id === x.req);
        r.status = r.status === 'done' ? 'new' : 'done';
      });
      team(v);
    }
  };
}

const MUST = [
  'Met the owner or caretaker',
  'Space matches the listing',
  'Empty, or free date confirmed',
  'Power and meter tested',
  'A neighbour confirms the owner',
  'No visible structural damage',
];
const shrink = (f) =>
  new Promise((ok, no) => {
    const u = URL.createObjectURL(f),
      i = new Image();
    i.onload = () => {
      const k = Math.min(1, 900 / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * k;
      c.height = i.height * k;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      ok(c.toDataURL('image/jpeg', 0.72));
    };
    i.onerror = () => {
      URL.revokeObjectURL(u);
      no();
    };
    i.src = u;
  });
export function visit(v, id) {
  const p = prop(id);
  if (!p || !(p.stage === 'visit' || (p.stage === 'live' && !fresh(p)))) {
    v.innerHTML = `<div class="empty"><h1 style="font-size:48px">No visit due here</h1><p style="margin-top:14px">This space is not waiting for a site visit.</p><a class="btn" href="#team">Back to checks</a></div>`;
    return;
  }
  let ph = [...p.photos];
  v.innerHTML = `<div class="narrow"><a class="link" href="#team">Back to checks</a><h1 style="font-size:clamp(38px,6vw,68px);margin:14px 0 10px">${esc(title(p))}</h1><p class="mute">${p.id}. Every line must pass before it can go live.</p><form id="vf" style="margin-top:34px" novalidate><h2 class="sub" id="mc"></h2>${MUST.map((m, i) => `<label class="check" for="m${i}"><input type="checkbox" id="m${i}">${m}</label>`).join('')}
 <h2 class="sub" style="margin-top:44px">Measure</h2><div class="two"><div><label for="m-size">Size, sq ft</label><input id="m-size" inputmode="numeric" value="${p.size}"></div><div><label for="m-ceil">Ceiling, m</label><input id="m-ceil" inputmode="decimal" value="${p.ceiling}"></div><div><label for="m-bays">Loading bays</label><input id="m-bays" inputmode="numeric" value="${p.bays}"></div><div><label for="m-park">Parking</label><input id="m-park" inputmode="numeric" value="${p.parking}"></div></div>
 <div style="margin-top:22px"><label for="m-desc">What a tenant should know</label><textarea id="m-desc" rows="3" maxlength="400">${esc(p.desc)}</textarea></div>
 <h2 class="sub" style="margin-top:44px">Photos</h2><div class="thumbs" id="th"></div><p class="mute" style="font-size:15px">Wide, level, in daylight. The space, not people. Add 1 to 6.</p><p style="margin:8px 0 26px"><button type="button" class="link" id="smp">Use a stock photo for now</button></p><button class="btn" id="sub" style="width:100%" disabled></button></form></div>`;
  const f = $('#vf'),
    ref = () => {
      const n = $$('.check input', f).filter((c) => c.checked).length;
      $('#mc').textContent = `Must pass, ${n} of 6`;
      const b = $('#sub');
      b.disabled = n < 6 || !ph.length;
      b.textContent =
        n < 6 ? `${6 - n} still to pass` : !ph.length ? 'Add at least one photo' : 'Stamp it and go live';
    },
    th = () => {
      $('#th').innerHTML =
        ph
          .map(
            (k, i) =>
              `<button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}" style="border:0;padding:0;background:none">${pic(k, '25vw')}</button>`,
          )
          .join('') +
        (ph.length < 6
          ? '<label for="fi">Add photo<input type="file" id="fi" accept="image/*" multiple></label>'
          : '');
      ref();
    };
  th();
  f.onclick = (e) => {
    const b = e.target.closest('[data-rm]');
    if (b) {
      ph.splice(+b.dataset.rm, 1);
      th();
    }
    if (e.target.id === 'smp') {
      const k = { Office: 'office-c', Shop: 'shop', Godown: 'godown-b' }[p.type];
      if (!ph.includes(k) && ph.length < 6) ph.push(k);
      th();
    }
  };
  f.onchange = async (e) => {
    if (e.target.id === 'fi') {
      let bad = 0;
      for (const x of [...e.target.files].slice(0, 6 - ph.length)) {
        try {
          ph.push(await shrink(x));
        } catch {
          bad++;
        }
      }
      th();
      if (bad) toast('One file was not a photo we can read.');
    } else ref();
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    if ($('#sub').disabled) return;
    if (num($('#m-size').value) < 50) {
      toast('Please add the measured size.');
      $('#m-size').focus();
      return;
    }
    const old = JSON.stringify(p);
    const ok = change(() => {
      Object.assign(p, {
        size: num($('#m-size').value),
        ceiling: num($('#m-ceil').value) || p.ceiling,
        bays: num($('#m-bays').value),
        parking: num($('#m-park').value),
        desc: $('#m-desc').value.trim(),
        photos: ph,
        stage: 'live',
        note: '',
        tenure: p.tenure === 'To confirm' ? 'Leasehold' : p.tenure,
      });
      p.checks.visit = iso();
      p.checks.docs ??= iso();
      p.checks.search ??= iso();
    });
    if (!ok) {
      change(() => Object.assign(p, JSON.parse(old)));
      toast('Those photos are too big for this browser. Remove one and try again.');
      return;
    }
    toast('Stamped. It is live now.', ['Open it', '#space-' + p.id]);
    location.hash = '#space-' + p.id;
  };
}
