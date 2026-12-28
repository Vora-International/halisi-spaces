// Ask to be listed: four short steps. The floor plan is drawn to the size you give, and the card fills in as you type.
import { AREAS, change, happened, iso, ksh, prop } from './store.js';
import { $, $$, esc, wa, phoneOk, draft, toast } from './ui.js';
import { pic } from './card.js';
const num = (s) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
const STOCK = { Office: 'office-c', Godown: 'godown-a', Shop: 'shop' };
// the slider moves in even steps from 100 to 50,000 sq ft
const toSize = (v) => {
    const n = 100 * 500 ** (v / 100);
    return n < 1000
      ? Math.round(n / 50) * 50
      : n < 10000
        ? Math.round(n / 100) * 100
        : Math.round(n / 500) * 500;
  },
  toPos = (n) => Math.max(0, Math.min(100, (Math.log(Math.max(100, n) / 100) / Math.log(500)) * 100));
// a floor of this size, with things in it at their real scale
export function floor(size, type) {
  const m2 = size * 0.0929,
    w = Math.sqrt(m2 * 1.5),
    d = m2 / w,
    k = 300 / w, // one metre on the paper
    H = 300 / 1.5,
    r = (x, y, a, b) => `M${x} ${y}h${a}v${b}h${-a}z`;
  let f = '';
  const fill = (gx, gy, x0, y0, x1, y1, cell, draw, max = 60) => {
    const nx = Math.floor((x1 - x0) / (gx * k)),
      ny = Math.floor((y1 - y0) / (gy * k));
    let c = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx && c < max; i++, c++) f += draw(x0 + i * gx * k + cell, y0 + j * gy * k + cell);
  };
  const top = Math.min(H * 0.42, 2.6 * k);
  // a toilet and a basin, where there is room
  if (d > 5) {
    const a = 1.7 * k,
      b = Math.min(2.2 * k, H * 0.4),
      u = 0.2 * k;
    f += `M${a} 0v${b}M0 ${b}h${a * 0.35}M${a * 0.35} ${b}a${a * 0.5} ${a * 0.5} 0 0 1 ${a * 0.5} ${-a * 0.5}`;
    f += r(u, u, 0.45 * k, 0.18 * k) + `M${u + 0.225 * k} ${u + 0.18 * k}a${0.2 * k} ${0.3 * k} 0 1 0 .01 0`;
    f += r(a - 0.65 * k, u, 0.45 * k, 0.35 * k);
  }
  if (type === 'Godown')
    fill(3.2, 3.4, 6, top + 6, 296, H - 2.2 * k, 0.4 * k, (x, y) => {
      const a = 2.7 * k,
        b = 1.1 * k;
      return r(x, y, a, b) + `M${x + a / 3} ${y}v${b}M${x + (a / 3) * 2} ${y}v${b}`;
    });
  else if (type === 'Shop')
    fill(3, 2.6, 8, top + 4, 294, H - 2 * k, 0.4 * k, (x, y) => r(x, y, 2 * k, 0.7 * k), 30);
  else
    fill(2.6, 3, 8, top + 4, 294, H - 1.6 * k, 0.35 * k, (x, y) => {
      const s = 0.28 * k;
      return (
        r(x, y, 1.6 * k, 0.8 * k) +
        `M${x + 0.8 * k - s} ${y + 1.2 * k}a${s} ${s} 0 1 0 ${2 * s} 0a${s} ${s} 0 1 0 ${-2 * s} 0`
      );
    });
  const door = type === 'Godown' ? Math.min(4 * k, 90) : Math.min(1.8 * k, 60),
    x = 150 - door / 2;
  return `<svg class="live" viewBox="-14 -34 374 260" role="img" aria-label="Floor plan, about ${w.toFixed(1)} by ${d.toFixed(1)} metres"><path class="wa" d="M0 0H300V${H}H${x + door}M${x} ${H}H0V0"/><path class="fu" d="${f}"/><path class="dr" d="${type === 'Godown' ? `M${x} ${H - 3}h${door}M${x} ${H + 3}h${door}` : `M${x} ${H}v${-door / 2}a${door / 2} ${door / 2} 0 0 1 ${door / 2} ${door / 2}M${x + door} ${H}v${-door / 2}a${door / 2} ${door / 2} 0 0 0 ${-door / 2} ${door / 2}`}"/><path class="di" d="M0-14H300M-4-10l8-8M296-10l8-8M314 0V${H}M310 4l8-8M310 ${H + 4}l8-8"/><text x="150" y="-20" text-anchor="middle">${w.toFixed(1)} m</text><text x="322" y="${H / 2 + 5}">${d.toFixed(1)}</text></svg>`;
}
const shrink = (file) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => {
      const k = Math.min(1, 1100 / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * k;
      c.height = i.height * k;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(i.src);
      ok(c.toDataURL('image/jpeg', 0.72));
    };
    i.onerror = no;
    i.src = URL.createObjectURL(file);
  });
const OTHER = 'Another town';
export function list(v) {
  const radio = (n, l, on) =>
    l
      .map(
        ([k, t]) =>
          `<label><input type="radio" name="${n}" value="${k}" ${k === on ? 'checked' : ''}><span>${t}</span></label>`,
      )
      .join('');
  v.innerHTML = `<div class="offer-in"><div class="offer-in-l"><h1>Show us your space.</h1><p class="mute">Two minutes, and it is free to list.</p>
<ol class="stps" aria-label="Steps">${['Space', 'Size', 'Photos', 'You'].map((n, i) => `<li><button type="button" data-step="${i}">${n}</button></li>`).join('')}</ol>
<form id="ls" novalidate>
<fieldset class="st0"><legend>What do you have?</legend><div class="kinds">${Object.keys(STOCK)
    .map(
      (k, i) =>
        `<label><input type="radio" name="type" value="${k}" ${i ? '' : 'checked'}><span>${pic(STOCK[k], '33vw', true)}<b>${k}</b></span></label>`,
    )
    .join('')}</div><label for="l-area" class="big-l">Where is it?</label><select id="l-area" name="area">${[
    ...Object.keys(AREAS),
    OTHER,
  ]
    .map((a) => `<option>${a}</option>`)
    .join(
      '',
    )}</select><div id="town-b" hidden><label for="l-town">Which town?</label><input id="l-town" name="town" maxlength="40" placeholder="Mombasa, Kisumu, Nakuru"></div></fieldset>
<fieldset class="st1" hidden><legend>How big is it?</legend><div class="paper2" id="l-plan"></div><div class="szr"><input id="l-size" name="size" inputmode="numeric" aria-label="Size in square feet" value="3,000"><span>sq ft</span></div><input type="range" id="l-slide" min="0" max="100" step="0.5" aria-label="Slide to set the size"><div class="two"><div><label for="l-rent">Rent a month, KSh</label><input id="l-rent" name="rent" inputmode="numeric"></div><div><label for="l-serv">Service charge, KSh</label><input id="l-serv" name="service" inputmode="numeric" placeholder="If any"></div></div><span class="lab" id="pw">Power</span><div class="pick2" role="radiogroup" aria-labelledby="pw">${radio(
    'power',
    [
      ['Single phase', 'Single phase'],
      ['3-phase', '3-phase'],
    ],
    'Single phase',
  )}</div></fieldset>
<fieldset class="st2" hidden><legend>Got photos?</legend><p class="mute">Phone photos are fine. We take our own when we visit.</p><div class="shots" id="l-shots"></div></fieldset>
<fieldset class="st3" hidden><legend>Who do we call?</legend><label for="l-name">Your name</label><input id="l-name" name="name" autocomplete="name" maxlength="80"><label for="l-ph">Phone</label><input id="l-ph" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="07.."><p class="mute small">Your phone, ID and title never show on the site. We agree everything with you in writing first.</p></fieldset>
<p id="l-err" role="alert" hidden></p><div class="offer-in-b"><button type="button" class="btn q" id="l-back" hidden>Back</button><button class="btn" id="l-next">Next</button></div></form></div>
<aside class="offer-in-r" aria-label="Your listing so far"><div id="l-card"></div></aside></div>`;
  const f = $('#ls'),
    clear = draft(f),
    sets = $$('fieldset', f),
    er = $('#l-err');
  let at = 0,
    photos = [],
    done = 0;
  const val = (n) => f.elements[n].value,
    place = () => (val('area') === OTHER ? val('town').trim() || 'Your town' : val('area')),
    size = () => Math.min(1e6, num(val('size')));
  const draw = () => {
    $('#town-b').hidden = val('area') !== OTHER;
    const n = size() || 100,
      t = val('type');
    $('#l-plan').innerHTML = floor(Math.max(60, n), t);
    $('#l-slide').value = toPos(n);
    $('#l-slide').style.setProperty('--p', toPos(n) + '%');
    $('#l-card').innerHTML =
      `<div class="im">${photos[0] ? `<img src="${photos[0]}" alt="">` : pic(STOCK[t], '460px', true)}<i>${photos[0] ? 'Your photo' : 'Sample photo'}</i></div><div class="in"><b>${esc(t)}, ${esc(place())}</b><span>${n.toLocaleString('en-KE')} sq ft, ${val('power')}</span>${num(val('rent')) ? `<em>${ksh(num(val('rent')) + num(val('service')))} <small>a month, all in</small></em>` : ''}</div><div class="paper2">${floor(Math.max(60, n), t)}</div>`;
  };
  const shots = () => {
    $('#l-shots').innerHTML =
      photos
        .map(
          (p, i) =>
            `<div><img src="${p}" alt="Your photo ${i + 1}"><button type="button" data-off="${i}" aria-label="Remove photo ${i + 1}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`,
        )
        .join('') +
      (photos.length < 4
        ? `<label class="add"><input type="file" id="l-pics" accept="image/*" multiple><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z"/></svg><b>${photos.length ? 'Add more' : 'Add photos'}</b><span>Up to 4</span></label>`
        : '');
  };
  const show = (n, focus = true) => {
    at = n;
    done = Math.max(done, n);
    sets.forEach((s, i) => (s.hidden = i !== n));
    $$('.stps li').forEach((l, i) => {
      l.className = i === n ? 'now' : i < n ? 'ok' : '';
      $('button', l).disabled = i > done;
      i === n
        ? $('button', l).setAttribute('aria-current', 'step')
        : $('button', l).removeAttribute('aria-current');
    });
    $('#l-back').hidden = !n;
    $('#l-next').textContent =
      n === 3 ? 'Ask to be listed' : n === 2 && !photos.length ? 'Skip for now' : 'Next';
    er.hidden = true;
    if (focus) {
      const top = $('.stps').getBoundingClientRect().top;
      if (top < 70 || top > innerHeight * 0.6) scrollBy({ top: top - 90, behavior: 'instant' });
      $('legend', sets[n]).tabIndex = -1;
      $('legend', sets[n]).focus({ preventScroll: true });
    }
  };
  // what is wrong on this step, if anything
  const wrong = (n) =>
    n === 0
      ? val('area') === OTHER && val('town').trim().length < 3 && ['l-town', 'Please tell us which town.']
      : n === 1
        ? num(val('size')) < 50 || num(val('size')) > 1e6
          ? ['l-size', 'Please add the size in square feet, 50 or more.']
          : num(val('rent')) < 1000 && ['l-rent', 'Please add the monthly rent in shillings.']
        : n === 3
          ? !val('name').trim()
            ? ['l-name', 'Please add your name.']
            : !phoneOk(val('phone')) && ['l-ph', 'Please add a Kenyan mobile number, like 0712 345 678.']
          : null;
  const stop = (n) => {
    const b = wrong(n);
    if (!b) return false;
    if (n !== at) show(n, false);
    er.textContent = b[1];
    er.hidden = false;
    $('#' + b[0]).focus();
    return true;
  };
  v.onclick = (e) => {
    const s = e.target.closest('[data-step]'),
      o = e.target.closest('[data-off]');
    if (s && !s.disabled) show(+s.dataset.step);
    if (e.target.closest('#l-back')) show(at - 1);
    if (o) {
      photos.splice(+o.dataset.off, 1);
      shots();
      draw();
      show(2, false);
      $('#l-pics')?.focus({ preventScroll: true });
    }
  };
  f.oninput = (e) => {
    if (e.target.id === 'l-slide') {
      $('#l-size').value = toSize(+e.target.value).toLocaleString('en-KE');
    }
    er.hidden = true;
    draw();
  };
  v.onchange = async (e) => {
    if (/^l-(size|rent|serv)$/.test(e.target.id) && num(e.target.value))
      e.target.value = num(e.target.value).toLocaleString('en-KE');
    if (e.target.id !== 'l-pics') return;
    let bad = 0;
    for (const x of [...e.target.files].slice(0, 4 - photos.length))
      try {
        if (!x.type.startsWith('image/')) throw 0;
        photos.push(await shrink(x));
      } catch {
        bad++;
      }
    shots();
    draw();
    show(2, false);
    if (bad) toast('One file is not a photo we can open.');
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    if (stop(at)) return;
    if (at < 3) return show(at + 1);
    for (let i = 0; i < 4; i++) if (stop(i)) return;
    const d = Object.fromEntries(new FormData(f)),
      where = place();
    let id;
    const add = (pics) =>
      change((s) => {
        id = 'HS-0' + ++s.seq;
        s.props.push({
          id,
          type: d.type,
          area: where,
          size: num(d.size),
          rent: num(d.rent),
          service: num(d.service),
          power: d.power,
          bays: 0,
          parking: 0,
          ceiling: 3,
          free: '',
          photos: pics,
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
    let ok = add(photos);
    if (!ok && photos.length) {
      // the photos did not fit in this browser: keep the space without them
      change((s) => {
        s.props.pop();
        s.feed.shift();
        s.seq--;
      });
      ok = add([]);
    }
    clear();
    const p = prop(id),
      t = `Hello Halisi, please check my space. ${d.type}, ${where}, ${p.size} sq ft, rent KSh ${p.rent} a month${p.service ? `, service charge KSh ${p.service}` : ''}, ${d.power}.${photos.length ? ` I have ${photos.length} photo${photos.length > 1 ? 's' : ''} to send.` : ''} ${d.name}, ${d.phone}.`;
    $('.offer-in-l', v).innerHTML =
      `<div id="l-done" tabindex="-1"><h1>One last step, ${esc(d.name.trim().split(' ')[0])}.</h1><p class="big">Send it to our team on WhatsApp. The details are already filled in.</p><a class="btn" target="_blank" rel="noopener" href="${wa(t)}">Send on WhatsApp</a><ol class="then"><li><b>We call you</b>and agree a day.</li><li><b>We check</b>the papers and visit.</li><li><b>It goes live</b>with our photos.</li></ol><p class="mute">${ok ? `Saved on this device as ${id}.` : 'This browser is full, so nothing was saved here. WhatsApp still works.'}</p></div>`;
    scrollTo(0, 0);
    $('#l-done').focus({ preventScroll: true });
  };
  shots();
  draw();
  show(0, false);
}
