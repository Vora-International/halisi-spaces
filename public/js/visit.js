// The visit form a team member fills in at the space. Every line must pass before it can go live.
import { change, prop, fresh, iso, happened, isLive } from './store.js';
import { settled } from './live.js';
import { $, $$, esc, toast } from './ui.js';
import { pic, title } from './card.js';
import { I, staffName, to } from './portal.js';
import { go } from './where.js';
const num = (s) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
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
      const k = Math.min(1, (isLive() ? 1600 : 900) / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * k;
      c.height = i.height * k;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      ok(c.toDataURL('image/jpeg', isLive() ? 0.9 : 0.72));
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
    v.innerHTML = `<h1>No visit due here</h1><p>This space is not waiting for a site visit.</p><p style="margin-top:20px"><a class="btn" href="${to('')}">Back to today</a></p>`;
    return;
  }
  let ph = [...p.photos];
  v.innerHTML = `<div class="vt"><a class="round q" href="${to('')}" aria-label="Back to today">${I('M15 5l-7 7 7 7')}</a><div><h1>${esc(title(p))}</h1><p>${p.id}. ${p.size.toLocaleString('en-KE')} sq ft, says the owner</p></div></div><form id="vf" novalidate><h2 id="mc"></h2><div class="card-l">${MUST.map((m, i) => `<label class="tickrow" for="m${i}"><input type="checkbox" id="m${i}"><span>${m}</span><i>${I('m5 12.500 4.500 4.500L19 7.500')}</i></label>`).join('')}</div>
 <h2>Details</h2><div class="meas">${[
   ['m-size', 'Size', 'sq ft', p.size, 'numeric'],
   ['m-ceil', 'Ceiling', 'm', p.ceiling, 'decimal'],
   ['m-bays', 'Bays', '', p.bays, 'numeric'],
   ['m-park', 'Parking', '', p.parking, 'numeric'],
 ]
   .map(
     ([k, n, u, x, m]) =>
       `<label for="${k}"><span>${n}</span><input id="${k}" inputmode="${m}" value="${x}"><em>${u}</em></label>`,
   )
   .join('')}</div>
 <h2>Photos</h2><div class="thumbs" id="th"></div><p class="hint">Wide, level, in daylight. The space, not people. 1 to 6 photos.${isLive() ? '' : ' <button type="button" class="link" id="smp">Use a stock photo for now</button>'}</p>
 <h2>A tenant should know</h2><textarea id="m-desc" rows="3" maxlength="400" aria-label="What a tenant should know">${esc(p.desc)}</textarea>
 <div class="stick"><span class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="v" cx="18" cy="18" r="15" pathLength="6"/></svg></span><button class="btn" id="sub" disabled></button></div></form>`;
  const f = $('#vf'),
    ref = () => {
      const n = $$('.tickrow input', f).filter((c) => c.checked).length;
      $('#mc').innerHTML = `Must pass<small>${n} of 6</small>`;
      $('.ring .v').style.strokeDasharray = `${n} 6`;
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
              `<button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}" >${pic(k, '25vw')}</button>`,
          )
          .join('') +
        (ph.length < 6
          ? `<label for="fi">${I('M12 5v14M5 12h14')}<b>Add photo</b><input type="file" id="fi" accept="image/*" multiple></label>`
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
  f.onsubmit = async (e) => {
    e.preventDefault();
    if ($('#sub').disabled) return;
    if (num($('#m-size').value) < 50) {
      toast('Please add the size.');
      $('#m-size').focus();
      return;
    }
    const old = JSON.stringify(p);
    const ok = change((s) => {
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
      // in the sample only: a real space gets here with both checks already dated
      if (!isLive()) {
        p.checks.docs ??= iso();
        p.checks.search ??= iso();
      }
      happened(s, 'pin', `${staffName(p.staff) || 'The team'} visited and it went live`, p.id);
    });
    if (!ok) {
      change(() => Object.assign(p, JSON.parse(old)));
      toast('Those photos are too big for this browser. Remove one and try again.');
      return;
    }
    if (isLive()) {
      $('#sub').disabled = true;
      $('#sub').textContent = 'Sending. Keep this open';
      await settled();
      if (prop(p.id)?.stage !== 'live') return; // it was refused, and the reason is on screen
    }
    toast('Stamped. It is live now.', ['Open it', '/' + p.id]);
    go(to(''));
  };
}
