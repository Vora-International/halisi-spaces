// Everything that shows a space: photos, card, chip and dated stamp.
import { stamp, esc } from './ui.js';
import { ksh, short, isSaved, fresh, parse, samples } from './store.js';
const ALT = {
  'godown-a': 'Empty godown with a steel frame, roof lights and roller-shutter doors',
  'godown-a2': 'The same godown, closer: roller-shutter doors along the left wall',
  'godown-b': 'Large empty godown with a polished floor and yellow column guards',
  'office-a': 'Empty white office floor with square columns',
  'office-b': 'Small office seen through a glass partition',
  'office-c': 'White double-height floor with round columns and tall windows',
  shop: 'White shop interior with full-height street windows',
  bays: 'Row of loading bays on a white godown',
};
// real photos have a small one beside them: a.webp and a-m.webp
const small = (k) => k.replace(/(\.\w+)$/, '-m$1');
export const pic = (k, sizes = '100vw', eager) =>
  !k
    ? ''
    : k.startsWith('data:')
      ? `<img src="${esc(k)}" alt="Photo from the site visit">`
      : k.startsWith('/')
        ? `<img src="${esc(k)}" srcset="${esc(small(k))} 720w, ${esc(k)} 1600w" sizes="${sizes}" alt="Photo of the space" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
        : `<img src="/img/${esc(k)}.webp" srcset="/img/${esc(k)}-m.webp 720w, /img/${esc(k)}.webp 1300w" sizes="${sizes}" alt="${ALT[k] || ''}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
export const none = `<div style="display:grid;place-items:center;height:100%;padding:20px;text-align:center" class="mute">Photos come after<br>our site visit</div>`;
export const title = (p) => `${p.type}, ${p.area}`;
export const freeText = (p) =>
  !p.free || parse(p.free) <= new Date() ? 'Free now' : 'Free ' + short(p.free);
export const all = (p) => p.rent + p.service;
// a sample never carries a date: nobody has been there
export const chip = (p) =>
  samples()
    ? `<span class="chip ex">Example</span>`
    : fresh(p)
      ? `<span class="chip">Seen ${short(p.checks.visit)}</span>`
      : `<span class="chip due">Check due</span>`;
export const facts = (p) =>
  [
    p.size.toLocaleString('en-KE') + ' sq ft',
    p.power,
    p.bays ? p.bays + (p.bays > 1 ? ' bays' : ' bay') : p.parking ? p.parking + ' parking' : '',
  ]
    .filter(Boolean)
    .join(' · ');
export const card = (p, sizes = '(max-width:620px) 100vw,(max-width:980px) 50vw,33vw') =>
  `<article class="card"><div class="ph">${p.photos[0] ? pic(p.photos[0], sizes) : none}${chip(p)}</div><h3><a href="/${p.id}">${esc(title(p))}</a></h3><p class="mute">${esc(facts(p))}</p><div class="row"><span>${ksh(all(p))} <span class="mute" style="font-weight:400">a month, all in</span></span><span class="mute" style="font-weight:400;white-space:nowrap">${samples() ? 'Not to let' : freeText(p)}</span></div>${!samples() && p.was > p.rent ? `<p class="mute">Was ${ksh(p.was + p.service)}</p>` : ''}<div class="acts"><button class="link" data-save="${p.id}" aria-pressed="${isSaved(p.id)}">${isSaved(p.id) ? 'Saved' : 'Save'}</button></div></article>`;
export const stampOf = (d, size) => {
  const x = parse(d);
  return stamp(x.getDate(), x.toLocaleDateString('en-GB', { month: 'short' }), x.getFullYear(), size);
};
