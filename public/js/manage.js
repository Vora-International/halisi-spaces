// Manage: the Halisi team signs in here and puts real spaces on the site, from a phone or a computer.
import {
  signedIn,
  signIn,
  signOut,
  allRows,
  saveRow,
  dropRow,
  putPhoto,
  dropPhotos,
  smallOf,
  PHOTOS,
} from './db.js';
import { GROUPS } from './places.js';
import { ksh, iso, nice, daysSince } from './store.js';
import { $, $$, esc, toast, phoneOk, stacked } from './ui.js';
const o = $('#mg'),
  head = $('#mhead');
let rows = [];
const old = (r) => r.status === 'live' && daysSince(r.visit_on) > 90,
  num = (v) => Math.round(Number(String(v).replace(/[^\d.]/g, ''))) || 0,
  name = (r) => `${r.type}, ${r.area}`;
const bar = () => {
  head.innerHTML = `<a href="/" aria-label="Halisi Spaces, home">${stacked(38)}</a>${signedIn() ? '<button type="button" class="link" id="out">Sign out</button>' : ''}`;
  if ($('#out'))
    $('#out').onclick = async () => {
      await signOut();
      login();
    };
};
// a pass that ran out sends you back to sign in; everything else is said in words
const trouble = (e) => {
  if (e.status === 401) {
    login('Please sign in again.');
    return '';
  }
  if (e.code === '42501' || e.status === 403) return 'This account may not change spaces.';
  if (e.code === '23514') return 'One of the numbers is not possible. Check the size, rent and ceiling.';
  if (e.status === 413) return 'That photo is too big.';
  return e.message;
};
function login(why = '') {
  bar();
  o.className = 'mg-in';
  o.innerHTML = `<h1>Your spaces</h1><p class="lead">For the Halisi team.</p><form class="fields" id="lg" novalidate><div><label for="l-e">Email</label><input id="l-e" type="email" autocomplete="username" autocapitalize="off" required></div><div><label for="l-p">Password</label><input id="l-p" type="password" autocomplete="current-password" required></div><p class="bad" role="alert" ${why ? '' : 'hidden'}>${esc(why)}</p><button class="btn">Sign in</button></form>`;
  $('#lg').onsubmit = async (e) => {
    e.preventDefault();
    const say = (t) => {
        $('.bad', o).textContent = t;
        $('.bad', o).hidden = !t;
      },
      b = $('.btn', o),
      mail = $('#l-e').value.trim(),
      pass = $('#l-p').value;
    if (!/^\S+@\S+\.\S+$/.test(mail)) return say('Please write your email.');
    if (!pass) return say('Please write your password.');
    say('');
    b.disabled = true;
    b.textContent = 'Signing in';
    try {
      await signIn(mail, pass);
      await list();
    } catch (x) {
      b.disabled = false;
      b.textContent = 'Sign in';
      say(
        /invalid login|invalid_credentials/i.test(x.message + x.code)
          ? 'That email and password do not match.'
          : x.status === 429
            ? 'Too many tries. Wait a minute, then try again.'
            : x.message,
      );
    }
  };
}
async function list() {
  bar();
  o.className = '';
  o.innerHTML = '<p class="lead" role="status">Getting your spaces</p>';
  try {
    rows = await allRows();
  } catch (e) {
    const t = trouble(e);
    if (t) {
      o.innerHTML = `<h1>Your spaces</h1><p class="bad" role="alert">${esc(t)}</p><button type="button" class="btn">Try again</button>`;
      $('.btn', o).onclick = list;
    }
    return;
  }
  const one = (r) =>
      `<li><button type="button" data-id="${r.id}">${r.photos[0] ? `<img src="${PHOTOS + esc(smallOf(r.photos[0]))}" alt="" loading="lazy">` : '<i></i>'}<span><b>${esc(name(r))}</b>${r.size.toLocaleString('en-KE')} sq ft, ${ksh(r.rent)}${old(r) ? '<em>Hidden. The last visit is over 90 days old</em>' : ''}</span></button></li>`,
    group = (t, l) => (l.length ? `<h2>${t}</h2><ul class="mg-l">${l.map(one).join('')}</ul>` : '');
  o.innerHTML = `<div class="mg-top"><h1>Your spaces</h1><button type="button" class="btn" id="add">Add a space</button></div>${
    rows.length
      ? group(
          'On the site',
          rows.filter((r) => r.status === 'live'),
        ) +
        group(
          'Not finished',
          rows.filter((r) => r.status === 'draft'),
        ) +
        group(
          'Let',
          rows.filter((r) => r.status === 'let'),
        )
      : '<p class="lead">No real spaces yet, so the site shows the samples. When you put the first one live, the samples go away.</p>'
  }`;
  $('#add').onclick = () => edit();
  o.onclick = (e) => {
    const b = e.target.closest('[data-id]');
    if (b) edit(rows.find((r) => r.id === b.dataset.id));
  };
  scrollTo(0, 0);
}
// one photo becomes two smaller ones. Drawing it again also removes the place and phone details hidden in it
async function shrink(file) {
  let img;
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name} could not be opened. Use a JPG, PNG or WebP photo.`);
  }
  const make = (max, q) =>
    new Promise((ok, no) => {
      const k = Math.min(1, max / Math.max(img.width, img.height)),
        c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const done = (b) => (b ? ok(b) : no(new Error('This phone could not prepare the photo.')));
      // Safari cannot write WebP, and hands back a PNG instead
      c.toBlob((b) => (b?.type === 'image/webp' ? ok(b) : c.toBlob(done, 'image/jpeg', q)), 'image/webp', q);
    });
  if (img.width < 600 && img.height < 600)
    throw new Error(`${file.name} is too small. Use the photo from the camera, not a screenshot.`);
  const r = { big: await make(1600, 0.82), small: await make(720, 0.78) };
  img.close?.();
  return r;
}
function edit(r) {
  const s = r || {
      type: 'Office',
      area: '',
      power: '3-phase',
      status: 'draft',
      photos: [],
      service: 0,
      tenure: 'Leasehold',
      allowed_use: 'Commercial',
    },
    sec = r?.space_private || {},
    val = (v) => esc(v || ''),
    cash = (v) => (v ? v.toLocaleString('en-KE') : ''),
    pick = (n, l, on) =>
      `<div class="pick">${l.map((t) => `<label><input type="radio" name="${n}" value="${t}" ${t === on ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  // names already kept, or new photos that wait for Save
  let shots = s.photos.map((n) => ({ name: n, url: PHOTOS + smallOf(n) })),
    busy = false,
    touched = false;
  const gone = [];
  o.className = 'mg-e';
  o.innerHTML = `<button type="button" class="link" id="back">All spaces</button><h1>${r ? esc(name(r)) : 'Add a space'}</h1>${r ? `<p class="lead">${r.id}. ${old(r) ? 'Hidden until you visit again' : { live: 'On the site now', draft: 'Not finished, so nobody sees it', let: 'Let, so it is off the site' }[r.status]}.</p>` : ''}
<form class="fields" id="ef" novalidate>
<fieldset><legend>Photos</legend><div class="shots" id="shots"></div><p class="hint">The first one is the cover. Up to 12.</p></fieldset>
<fieldset><legend>The space</legend>${pick('type', ['Office', 'Godown', 'Shop'], s.type)}
<div><label for="f-area">Where is it</label><input id="f-area" list="places" autocomplete="off" maxlength="60" value="${val(s.area)}"><datalist id="places">${GROUPS.flatMap(
    ([, l]) => l,
  )
    .map((p) => `<option value="${esc(p)}">`)
    .join('')}</datalist></div>
<div class="two"><div><label for="f-size">Size, sq ft</label><input id="f-size" inputmode="numeric" value="${cash(s.size)}"></div><div><label for="f-ceil">Ceiling, metres</label><input id="f-ceil" inputmode="decimal" placeholder="2.9" value="${val(s.ceiling)}"></div></div>
<div class="two"><div><label for="f-rent">Rent a month, KSh</label><input id="f-rent" inputmode="numeric" value="${cash(s.rent)}"></div><div><label for="f-serv">Service charge, KSh</label><input id="f-serv" inputmode="numeric" placeholder="None" value="${cash(s.service)}"></div></div>
<div class="two"><div><label for="f-park">Parking</label><input id="f-park" inputmode="numeric" placeholder="None" value="${val(s.parking)}"></div><div><label for="f-bays">Loading bays</label><input id="f-bays" inputmode="numeric" placeholder="None" value="${val(s.bays)}"></div></div>
<div><span class="lab">Power</span>${pick('power', ['3-phase', 'Single phase'], s.power)}</div>
<div><span class="lab">Title</span>${pick('tenure', ['Leasehold', 'Freehold'], s.tenure)}</div>
<div class="two"><div><label for="f-free">Free from</label><input id="f-free" type="date" value="${val(s.free)}"></div><div><label for="f-use">Allowed use</label><input id="f-use" maxlength="60" value="${val(s.allowed_use)}"></div></div>
<div><label for="f-about">What a tenant should know</label><textarea id="f-about" rows="4" maxlength="600">${val(s.about)}</textarea></div></fieldset>
<fieldset><legend>Checks</legend><p class="hint">Tenants see these dates. Fill in only what your team has really done. A space needs all three to go live.</p>
<div class="three"><div><label for="f-docs">ID matches the title</label><input id="f-docs" type="date" max="${iso()}" value="${val(s.docs_on)}"></div><div><label for="f-search">Land search is clean</label><input id="f-search" type="date" max="${iso()}" value="${val(s.search_on)}"></div><div><label for="f-visit">We visited</label><input id="f-visit" type="date" max="${iso()}" value="${val(s.visit_on)}"></div></div></fieldset>
<fieldset class="priv"><legend>Only for the team</legend><p class="hint">Never shown on the site.</p><div class="two"><div><label for="f-on">Owner</label><input id="f-on" maxlength="120" value="${val(sec.owner_name)}"></div><div><label for="f-op">Owner’s phone</label><input id="f-op" type="tel" placeholder="07.." maxlength="30" value="${val(sec.owner_phone)}"></div></div><div><label for="f-note">Note</label><textarea id="f-note" rows="2" maxlength="1000">${val(sec.note)}</textarea></div></fieldset>
<p class="bad" role="alert" hidden></p>
<div class="acts"><button class="btn" data-to="live">${s.status === 'live' ? 'Save' : 'Put it on the site'}</button>${s.status === 'live' ? '<button class="btn q" data-to="let">It is let</button><button class="btn q" data-to="draft">Take it off</button>' : `<button class="btn q" data-to="${s.status}">Save, do not show it</button>`}${r ? '<button type="button" class="link del">Delete</button>' : ''}</div></form>`;
  const f = $('#ef'),
    say = (t, id) => {
      const b = $('.bad', f);
      b.textContent = t;
      b.hidden = !t;
      if (t) (id && $('#' + id) ? $('#' + id) : b).scrollIntoView({ block: 'center' });
      if (id) $('#' + id)?.focus({ preventScroll: true });
    };
  const paint = () => {
    $('#shots').innerHTML =
      shots
        .map(
          (x, i) =>
            `<div class="shot1"><img src="${esc(x.url)}" alt="Photo ${i + 1}">${i ? `<button type="button" data-first="${i}">Make cover</button>` : '<b>Cover</b>'}<button type="button" data-off="${i}" aria-label="Remove photo ${i + 1}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`,
        )
        .join('') +
      (shots.length < 12
        ? '<label class="addp"><input type="file" id="f-ph" accept="image/*" multiple><span>Add photos</span></label>'
        : '');
  };
  paint();
  f.oninput = () => (touched = true);
  f.onclick = (e) => {
    const b = e.target.closest('[data-first],[data-off]');
    if (!b || busy) return;
    touched = true;
    const [x] = shots.splice(+(b.dataset.first ?? b.dataset.off), 1);
    if (b.dataset.first) shots.unshift(x);
    else if (x.name) gone.push(x.name);
    else URL.revokeObjectURL(x.url);
    paint();
  };
  f.addEventListener('change', async (e) => {
    if (e.target.id !== 'f-ph') return;
    touched = true;
    say('');
    const files = [...e.target.files].slice(0, 12 - shots.length),
      tag = $('.addp span', f);
    for (const [i, file] of files.entries()) {
      if (tag) tag.textContent = `Preparing ${i + 1} of ${files.length}`;
      try {
        const x = await shrink(file);
        shots.push({ ...x, url: URL.createObjectURL(x.small) });
      } catch (x) {
        say(x.message);
      }
    }
    paint();
  });
  const leave = () => !touched || confirm('Leave without saving?');
  $('#back').onclick = () => !busy && leave() && list();
  if ($('.del', f))
    $('.del', f).onclick = async (e) => {
      if (busy) return;
      if (!e.target.dataset.sure) {
        e.target.dataset.sure = 1;
        e.target.textContent = 'Delete for good?';
        return;
      }
      busy = true;
      try {
        await dropRow(r.id);
        await dropPhotos(r.photos.flatMap((n) => [n, smallOf(n)]))?.catch(() => {});
        toast('Deleted.');
        await list();
      } catch (x) {
        busy = false;
        const t = trouble(x);
        if (t) say(t);
      }
    };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const to = e.submitter?.dataset.to || 'draft',
      v = (id) => $('#' + id).value.trim(),
      on = (n) => $(`[name=${n}]:checked`, f).value,
      row = {
        type: on('type'),
        area: v('f-area').replace(/\s+/g, ' '),
        size: num(v('f-size')),
        ceiling: Number(v('f-ceil').replace(',', '.')) || 2.9,
        rent: num(v('f-rent')),
        service: num(v('f-serv')),
        parking: num(v('f-park')),
        bays: num(v('f-bays')),
        power: on('power'),
        tenure: on('tenure'),
        free: v('f-free') || null,
        allowed_use: v('f-use') || 'Commercial',
        about: v('f-about'),
        docs_on: v('f-docs') || null,
        search_on: v('f-search') || null,
        visit_on: v('f-visit') || null,
        status: to,
      },
      phone = v('f-op'),
      late = ['docs_on', 'search_on', 'visit_on'].find((k) => row[k] > iso());
    // a lower rent shows as a cut, a higher one does not
    row.was = r && row.rent < r.rent ? r.rent : r && row.rent === r.rent ? r.was : null;
    const bad =
      row.area.length < 2
        ? ['Where is it? Pick a place or type it.', 'f-area']
        : row.size < 20
          ? ['Please add the size in square feet.', 'f-size']
          : row.rent < 1000
            ? ['Please add the monthly rent in shillings.', 'f-rent']
            : row.ceiling < 1.5 || row.ceiling > 60
              ? ['Check the ceiling. It is in metres.', 'f-ceil']
              : phone && !phoneOk(phone)
                ? ['The owner’s phone should look like 0712 345 678.', 'f-op']
                : late
                  ? ['A check cannot be in the future.', 'f-' + late.split('_')[0]]
                  : to !== 'live'
                    ? null
                    : !shots.length
                      ? ['Add at least one photo before it goes on the site.', 'shots']
                      : !row.docs_on || !row.search_on || !row.visit_on
                        ? [
                            'All three checks need a date before it goes on the site.',
                            !row.docs_on ? 'f-docs' : !row.search_on ? 'f-search' : 'f-visit',
                          ]
                        : daysSince(row.visit_on) > 90
                          ? [
                              `The last visit was ${nice(row.visit_on)}, over 90 days ago. Visit again first.`,
                              'f-visit',
                            ]
                          : null;
    if (bad) return say(...bad);
    say('');
    busy = true;
    const b = e.submitter || $('.acts .btn', f),
      was = b.textContent;
    $$('.acts button', f).forEach((x) => (x.disabled = true));
    try {
      const wait = shots.filter((x) => !x.name);
      for (const [i, x] of wait.entries()) {
        b.textContent = `Sending photo ${i + 1} of ${wait.length}`;
        const n = crypto.randomUUID() + (x.big.type === 'image/webp' ? '.webp' : '.jpg');
        await putPhoto(smallOf(n), x.small);
        await putPhoto(n, x.big);
        x.name = n;
      }
      b.textContent = 'Saving';
      row.photos = shots.map((x) => x.name);
      await saveRow(r?.id, row, { owner_name: v('f-on'), owner_phone: phone, note: v('f-note') });
      // photos taken out are deleted only after the space no longer uses them
      await dropPhotos(gone.flatMap((n) => [n, smallOf(n)]))?.catch(() => {});
      shots.forEach((x) => x.big && URL.revokeObjectURL(x.url));
      toast(
        to === 'live'
          ? r?.status === 'live'
            ? 'Saved.'
            : 'It is on the site.'
          : to === 'let'
            ? 'Marked as let.'
            : 'Saved. Nobody sees it yet.',
      );
      touched = false;
      await list();
    } catch (x) {
      busy = false;
      b.textContent = was;
      $$('.acts button', f).forEach((y) => (y.disabled = false));
      // losing the sign-in must not lose what was typed
      say(
        x.status === 401
          ? 'You were signed out. Open this page in another tab, sign in, then press Save here again.'
          : trouble(x),
      );
    }
  };
  onbeforeunload = (e) => {
    if (touched && f.isConnected) e.preventDefault();
  };
  scrollTo(0, 0);
}
signedIn() ? list() : login();
