// Halisi Spaces: search, space page, saved, shortlist, listing form, how we do it.
// The owner, admin and team portals are pages of their own: owner.html, admin.html, team.html.
import { pencil, grow } from './sheet.js';
import { spot, MAP, CREDIT, face } from './map.js';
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
  seenNow,
  happened,
} from './store.js';
import { $, $$, esc, toast, wa, phoneOk, draft, reflow, land, icon, viewer, calm } from './ui.js';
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
  const at = (c) => `left:clamp(30px,${spot(c)[0]}%,calc(100% - 38px));top:${spot(c)[1]}%`;
  // Two spaces in one area share one pin.
  const areas = [...new Set(l.map((p) => p.area))];
  return `<div class="mapview"><div class="maparea" role="group" aria-label="Spaces by area">${MAP}${CREDIT}${areas
    .map((a, i) => {
      const first = l.find((p) => p.area === a);
      return `<a class="pin" style="${at(AREAS[a])}" href="#space-${first.id}" aria-label="${esc(title(first))}">${face(first)}<b>${i + 1}</b></a>`;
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
const I = (d) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export function find(v) {
  const areas = [...new Set(liveProps().map((p) => p.area))].sort();
  v.innerHTML = `<div class="ftop"><h1 id="cnt"></h1><div class="ficons"><div class="seg two-i" role="group" aria-label="View"><button type="button" data-f="map" data-v="false" aria-label="Photos">${I('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z')}</button><button type="button" data-f="map" data-v="true" aria-label="Map">${I('M12 21s7-6.2 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z')}</button></div><button type="button" id="more" aria-label="Filters" aria-expanded="false" aria-controls="fx">${I('M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM8 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z')}</button></div>
 <div class="ftabs" role="group" aria-label="Type">${[
   ['', 'All'],
   ['Office', 'Offices'],
   ['Godown', 'Godowns'],
   ['Shop', 'Shops'],
 ]
   .map(([k, t]) => `<button type="button" data-f="type" data-v="${k}">${t}</button>`)
   .join('')}</div></div>
 <div class="filters" id="fx" hidden><div class="f"><span class="lab">Size, sq ft</span>${seg('size', [
   ['', 'Any'],
   ['s', 'Under 1,500'],
   ['m', '1,500 to 6,000'],
   ['l', 'Over 6,000'],
 ])}</div><div class="f"><span class="lab">Power</span>${seg('power', [
   ['', 'Any'],
   ['3', '3-phase'],
 ])}</div>
 <div class="f"><label for="f-area">Area</label><select id="f-area"><option value="">All areas</option>${areas.map((a) => `<option ${a === F.area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div><div class="f"><label for="f-sort">Order</label><select id="f-sort"><option value="new">Newest visit</option><option value="low">Lowest cost</option><option value="big">Largest</option></select></div></div>
 <p class="fnote"><span id="kind"></span><a class="link" href="#list">Ask to be listed</a></p><div id="res"></div><p class="fnote end"><span>Not here?</span><a class="link" href="#shortlist">Tell us what you need</a></p>`;
  $('#f-sort').value = F.sort;
  const draw = () => {
    const l = results();
    $('#cnt').textContent = l.length === 1 ? '1 space' : l.length + ' spaces';
    $('#kind').textContent = `${F.area || 'All areas'}. Samples for now.`;
    $('#more').classList.toggle('used', !!(F.size || F.power || F.area));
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
    const m = e.target.closest('#more');
    if (m) {
      const o = $('#fx').hidden;
      $('#fx').hidden = !o;
      m.setAttribute('aria-expanded', o);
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
  seenNow(p);
  const c = AREAS[p.area],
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
 <section class="report">${stampOf(p.checks.visit, 210)}<div><h2 id="checks-h" tabindex="-1">What we checked</h2><div class="rows"><div><span>Owner’s ID matches the title</span><b class="n">${short(p.checks.docs)}</b></div><div><span>Land search, no cautions</span><b class="n">${short(p.checks.search)}</b></div><div><span>Visited, measured, photographed</span><b class="n">${short(p.checks.visit)}</b></div></div><p class="mute" style="margin-top:12px">We go back by ${nice(iso(next))}. These checks help you decide. They are not legal advice or a guarantee.</p></div></section>
 <section style="margin-top:64px"><h2 class="sub" id="plan-h" tabindex="-1">Floor plan</h2>${plan(p)}<p class="mute">A simple outline from the measured size. Distances to the city and airport are straight lines.</p></section></div>
 <aside><p class="price">${ksh(all(p))}</p><p class="mute" style="margin:8px 0 18px">a month, all in${p.was > p.rent ? `. Rent cut from ${ksh(p.was)} to ${ksh(p.rent)}` : ''}</p><div class="rows"><div><span>Rent</span><b class="n">${ksh(p.rent)}</b></div><div><span>Service charge</span><b class="n">${ksh(p.service)}</b></div><div><span>Deposit and terms</span><b>Agreed in the lease</b></div></div>
 <div style="display:flex;gap:22px;margin:4px 0 22px"><button class="link" data-save="${p.id}" aria-pressed="${state().saved.includes(p.id)}">${state().saved.includes(p.id) ? 'Saved' : 'Save'}</button><a class="link" href="#saved">Compare saved</a></div>
 <form class="panel fields" id="view-form" novalidate><h2 style="font-size:26px">See it in person</h2><div><label for="v-name">Your name</label><input id="v-name" name="name" autocomplete="name" required maxlength="80"></div><div><label for="v-co">Company</label><input id="v-co" name="company" autocomplete="organization" required maxlength="100"></div><div><label for="v-ph">Phone</label><input id="v-ph" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="07.."></div><fieldset class="days"><legend>Pick a day</legend>${days.map((d, i) => `<label><input type="radio" name="day" value="${day(d)}" ${i ? '' : 'checked'}><span>${d.toLocaleDateString('en-GB', { weekday: 'short' })}<b>${d.getDate()}</b></span></label>`).join('')}</fieldset><fieldset class="days wide"><legend>Time</legend>${['Morning', 'Afternoon'].map((t, i) => `<label><input type="radio" name="time" value="${t.toLowerCase()}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</fieldset><p id="v-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><button class="btn">Request a viewing</button><p class="mute" style="font-size:15px">Someone from Halisi meets you there. Have your advocate read any lease before you sign.</p></form><div class="talk"><span>Rather talk first?</span><a class="link" target="_blank" rel="noopener" href="${wa(`Hello Halisi, I have a question about ${title(p)} (${p.id}).`)}">WhatsApp</a><a class="link" href="tel:+${WHATSAPP}">Call</a></div></aside></div>${near.length ? `<section class="near"><div class="top"><h2 class="sub" style="margin:0">More we have seen</h2><a class="link" href="#find">See every space</a></div><div class="grid">${near.map((x) => card(x)).join('')}</div></section>` : ''}<div id="buy"><span><b>${ksh(all(p))}</b>a month, all in</span><button class="btn s">Request a viewing</button></div>`;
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
    const ok = change((s) => {
      s.requests.unshift({
        id: 'r' + Date.now(),
        prop: p.id,
        ...d,
        day: `${d.day}, ${time}`,
        by: 'WhatsApp',
        at: iso(),
        status: 'new',
      });
      happened(s, 'day', `${d.name.slice(0, 40)} asked to visit`, p.id);
    });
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
  v.innerHTML = `<div class="duo"><div><h1 style="font-size:clamp(40px,5vw,72px)">Ask to be listed.</h1><p style="margin:20px 0 40px;font-size:19px" class="mute">It is free. We call you, look at the papers, then come and see it.</p>
 <form class="fields" id="ls" novalidate><div class="two"><div><label for="l-type">Type</label><select id="l-type" name="type"><option>Office</option><option>Godown</option><option>Shop</option></select></div><div><label for="l-area">Area</label><select id="l-area" name="area">${Object.keys(
   AREAS,
 )
   .map((a) => `<option>${a}</option>`)
   .join(
     '',
   )}</select></div></div><div class="two"><div><label for="l-size">Size, sq ft</label><input id="l-size" name="size" inputmode="numeric" required></div><div><label for="l-rent">Rent a month, KSh</label><input id="l-rent" name="rent" inputmode="numeric" required></div></div><div class="two"><div><label for="l-serv">Service charge, KSh</label><input id="l-serv" name="service" inputmode="numeric" placeholder="0"></div><div><label for="l-pow">Power</label><select id="l-pow" name="power"><option>Single phase</option><option>3-phase</option></select></div></div><div class="two"><div><label for="l-name">Your name</label><input id="l-name" name="name" autocomplete="name" required maxlength="80"></div><div><label for="l-ph">Phone</label><input id="l-ph" name="phone" type="tel" autocomplete="tel" required></div></div><p class="mute" style="font-size:15px">Nothing is fixed yet. We agree everything with you in writing first. Your phone number, ID and title are not shown on the site.</p><p id="l-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><button class="btn" style="justify-self:start">Ask to be listed</button></form></div><div class="side">${pic('godown-a', '50vw')}</div></div>`;
  const f = $('#ls'),
    clear = draft(f);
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
      happened(s, 'build', `${d.name.slice(0, 40)} asked to be listed`, id);
    });
    clear();
    const p = prop(id),
      t = `Hello Halisi, please check my space. ${d.type}, ${d.area}, ${p.size} sq ft, rent KSh ${p.rent} a month, service charge KSh ${p.service}, ${d.power}. ${d.name}, ${d.phone}.`;
    f.outerHTML = `<div class="panel" id="l-done" tabindex="-1"><h2 style="font-size:28px">One last step, ${esc(d.name.trim().split(' ')[0])}</h2><p style="margin:12px 0 20px">Send your space to our team on WhatsApp. The details are already filled in.</p><a class="btn" target="_blank" rel="noopener" href="${wa(t)}">Send on WhatsApp</a><p style="margin-top:16px">${ok ? `Saved on this device as ${id}. We call you next.` : 'This browser is full, so nothing was saved here. WhatsApp still works.'}</p></div>`;
    $('#l-done').focus();
  };
}

export function about(v) {
  const STEPS = [
    ['You ask', 'Tell us where the space is. It is free.'],
    ['We check the papers', 'ID, title deed and KRA PIN, then an official land search.'],
    ['We visit', 'We measure it, test the power and take our own photos.'],
    ['People come to see it', 'We bring them on a day that suits you. You choose who gets the space.'],
  ];
  v.innerHTML = `<div class="about"><h1>How we do it.</h1><p class="big">We meet every space in person before it carries our name.</p>
 <div class="draw"><div class="hold"><div class="sh plan" data-sheet="plan" data-steps="1"></div><button type="button" class="btn s q" id="pencil" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500 17.500 10"/></svg><span>Pick up the pencil</span></button></div><ol>${STEPS.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol></div>
 <div class="who"><div class="sh sun" data-sheet="sun"></div><div><h2>Who we are</h2><p>Halisi is Swahili for genuine. That is the whole idea. We are a small team, and Halisi is made by Vora. Our checks help you decide. They are not legal advice or a guarantee, so have your own advocate read any lease before you sign.</p><p><a class="btn" href="#list">Ask to be listed</a> <a class="btn q" href="#find">Find a space</a></p></div></div></div>`;
  const plan = $('.draw .plan', v),
    li = $$('.draw li', v);
  pencil(plan, $('#pencil'));
  // the plan is drawn a little further with each step you read
  const step = () => {
    if (!plan.isConnected) return removeEventListener('scroll', step);
    const line = innerHeight * (innerWidth > 820 ? 0.72 : 0.86),
      n = calm() ? 4 : li.filter((e) => e.getBoundingClientRect().top < line).length;
    grow(plan, n);
    li.forEach((e, i) => e.classList.toggle('on', i < n));
  };
  addEventListener('scroll', step, { passive: true });
  // once more when the drawing has arrived
  requestAnimationFrame(step);
  setTimeout(step, 700);
}
