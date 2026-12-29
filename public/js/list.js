// Ask to be listed: four short steps. The building is drawn to the size you give, and the card fills in as you type.
import { AREAS, change, happened, iso, ksh, prop, samples } from './store.js';
import { $, $$, esc, wa, phoneOk, draft, toast } from './ui.js';
import { pic } from './card.js';
import { post } from './pages.js';
import { built, kind } from './built.js';
const num = (s) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
const STOCK = { Office: 'office-a', Godown: 'godown-a', Shop: 'shop' };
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
<fieldset class="st1" hidden><legend>How big is it?</legend><div class="paper2" id="l-plan"></div><p class="is" id="l-is" aria-live="polite"></p><div class="szr"><label for="l-size">Type the size, or slide</label><div class="szb"><input id="l-size" name="size" inputmode="numeric" autocomplete="off" maxlength="9" value="3,000"><div class="pick2" role="radiogroup" aria-label="Measured in">${radio(
    'unit',
    [
      ['ft', 'sq ft'],
      ['m', 'sq m'],
    ],
    'ft',
  )}</div></div></div><input type="range" id="l-slide" min="0" max="100" step="0.5" aria-label="Slide to set the size"><div class="two"><div><label for="l-rent">Rent a month, KSh</label><input id="l-rent" name="rent" inputmode="numeric"></div><div><label for="l-serv">Service charge, KSh</label><input id="l-serv" name="service" inputmode="numeric" placeholder="If any"></div></div><span class="lab" id="pw">Power</span><div class="pick2" role="radiogroup" aria-labelledby="pw">${radio(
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
    was = '',
    last = 3000, // in square feet, so changing the unit back and forth loses nothing
    done = 0;
  const val = (n) => f.elements[n].value,
    place = () => (val('area') === OTHER ? val('town').trim() || 'Your town' : val('area')),
    // whatever it is typed in, we keep square feet
    per = () => (val('unit') === 'm' ? 10.764 : 1),
    typed = () => Math.round(num(val('size')) * per()),
    size = () => Math.min(1e6, typed()),
    write = (ft) => ($('#l-size').value = Math.round(ft / per()).toLocaleString('en-KE'));
  const draw = () => {
    $('#town-b').hidden = val('area') !== OTHER;
    const n = size() || 100,
      t = val('type');
    const what = kind(Math.max(60, n), t)[1],
      pic1 = built(Math.max(60, n), t, what !== was);
    was = what;
    $('#l-size').classList.toggle('long', val('size').length > 6);
    $('#l-plan').innerHTML = pic1;
    if ($('#l-is').textContent !== what) $('#l-is').textContent = what;
    $('#l-slide').value = toPos(n);
    $('#l-slide').style.setProperty('--p', toPos(n) + '%');
    $('#l-card').innerHTML =
      `<div class="im">${photos[0] ? `<img src="${photos[0]}" alt="">` : pic(STOCK[t], '460px', true)}<i>${photos[0] ? 'Your photo' : 'Sample photo'}</i></div><div class="in"><b>${esc(t)}, ${esc(place())}</b><span>${n.toLocaleString('en-KE')} sq ft, ${val('power')}</span>${num(val('rent')) ? `<em>${ksh(num(val('rent')) + num(val('service')))} <small>a month, all in</small></em>` : ''}</div><div class="paper2">${pic1}</div>`;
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
        ? typed() < 50 || typed() > 1e6
          ? ['l-size', 'Please type the size. The smallest is 50 sq ft, about 5 sq m.']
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
      write(toSize(+e.target.value));
    }
    // commas go in while you type, and the cursor stays where it was
    if (e.target.id === 'l-size') {
      const b = e.target,
        left = b.value.slice(0, b.selectionStart).replace(/\D/g, '').length,
        n = b.value.replace(/\D/g, '').replace(/^0+/, '');
      b.value = n && Number(n).toLocaleString('en-KE');
      let i = 0;
      for (let k = left; k > 0 && i < b.value.length; i++) if (b.value[i] !== ',') k--;
      b.setSelectionRange(i, i);
      last = typed() || last;
    }
    if (e.target.name === 'unit') write(last);
    else if (e.target.id === 'l-slide') last = typed();
    er.hidden = true;
    draw();
  };
  // a tap on the number selects it, so typing replaces it
  $('#l-size').onfocus = (e) => setTimeout(() => e.target.select());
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
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (stop(at)) return;
    if (at < 3) return show(at + 1);
    for (let i = 0; i < 4; i++) if (stop(i)) return;
    const d = Object.fromEntries(new FormData(f)),
      where = place();
    const sent = await post(f, {
      kind: 'list',
      name: d.name,
      phone: d.phone,
      more: {
        type: d.type,
        area: where,
        size: size(),
        rent: num(d.rent),
        service: num(d.service),
        power: d.power,
        photos: photos.length || undefined,
      },
    });
    let id;
    const add = (pics) =>
      change((s) => {
        id = 'HS-0' + ++s.seq;
        s.props.push({
          id,
          type: d.type,
          area: where,
          size: size(),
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
    let ok = !samples() || add(photos);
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
    const p = { size: size(), rent: num(d.rent), service: num(d.service) },
      t = `Hello Halisi, please check my space. ${d.type}, ${where}, ${p.size} sq ft, rent KSh ${p.rent} a month${p.service ? `, service charge KSh ${p.service}` : ''}, ${d.power}.${photos.length ? ` I have ${photos.length} photo${photos.length > 1 ? 's' : ''} to send.` : ''} ${d.name}, ${d.phone}.`;
    $('.offer-in-l', v).innerHTML =
      `<div id="l-done" tabindex="-1"><h1>${sent ? 'We have it' : 'One last step'}, ${esc(d.name.trim().split(' ')[0])}.</h1><p class="big">${sent ? (photos.length ? 'Now send us your photos on WhatsApp.' : 'We call you to agree a day. You can send it on WhatsApp too.') : 'Send it to our team on WhatsApp. The details are already filled in.'}</p><a class="btn ${sent && !photos.length ? 'q' : ''}" target="_blank" rel="noopener" href="${wa(t)}">Send on WhatsApp</a><ol class="then"><li><b>We call you</b>and agree a day.</li><li><b>We check</b>the papers and visit.</li><li><b>It goes live</b>with our photos.</li></ol><p class="mute">${sent ? 'Our team has your request.' : ok ? (id ? `Saved on this device as ${id}.` : '') : 'This browser is full, so nothing was saved here. WhatsApp still works.'}</p></div>`;
    scrollTo(0, 0);
    $('#l-done').focus({ preventScroll: true });
  };
  last = typed() || last;
  shots();
  draw();
  show(0, false);
}
