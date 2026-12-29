// The team portal, made for a phone in one hand: today's route, spaces to check, viewings to host.
import { shown } from './gate.js';
import { enter, foot, me as user, onRefresh, sample } from './live.js';
import { state, change, prop, fresh, happened, km, AREAS, REF, STAFF } from './store.js';
import { $, $$, esc, toast } from './ui.js';
import { title } from './card.js';
import { spot, MAP, CREDIT, face } from './map.js';
import { visit } from './visit.js';
import * as P from './portal.js';
const { A, I, row, act, what, thumb, leaf, when, nothing, face1, staffName } = P;
await enter('team');
const KEY = 'halisi.team.me';
let me = user?.email || STAFF[0][0];
if (sample)
  try {
    me = localStorage.getItem(KEY) || me;
  } catch {}
const checks = () =>
    state().props.filter(
      (p) => p.staff === me && (p.stage === 'visit' || (p.stage === 'live' && !p.off && !fresh(p))),
    ),
  hosts = () => state().requests.filter((r) => r.staff === me && r.status === 'yes'),
  asked = () => state().requests.filter((r) => r.staff === me && r.status === 'new'),
  past = () => state().requests.filter((r) => r.staff === me && ['done', 'missed'].includes(r.status));
// shortest next hop from the city centre, so nobody crosses town twice
const route = () => {
  // places we have no point for on the map come last
  const hop = (at, x) => (AREAS[x.p.area] ? km(at, AREAS[x.p.area]) : 999);
  const left = [
      ...checks().map((p) => ({ id: p.id, p, go: P.to(`visit-${p.id}`), t: 'Check the space', s: p.note })),
      ...hosts().map((r) => ({ id: r.id, p: prop(r.prop), r, t: `Show it to ${r.name}`, s: r.day })),
    ].filter((x) => x.p),
    out = [];
  let at = REF['City centre'];
  while (left.length) {
    left.sort((a, b) => hop(at, a) - hop(at, b));
    const n = left.shift();
    out.push(n);
    at = AREAS[n.p.area] || at;
  }
  return out;
};
const way = (p) =>
  `<a class="round q" target="_blank" rel="noopener" aria-label="Directions to ${esc(p.area)}" href="https://www.google.com/maps/dir/?api=1&destination=${AREAS[p.area]?.join(',') || encodeURIComponent(p.area + ', Kenya')}">${I('M4 11 20 4l-7 16-2.500-6.500z')}</a>`;
const V = {
  today() {
    const r = route(),
      on = r.filter((x) => AREAS[x.p.area]),
      xy = [REF['City centre'], ...on.map((x) => AREAS[x.p.area])].map(spot),
      box = xy.length > 1 ? xy : [spot(REF['City centre'])],
      cx = (Math.min(...box.map((b) => b[0])) + Math.max(...box.map((b) => b[0]))) / 2,
      cy = (Math.min(...box.map((b) => b[1])) + Math.max(...box.map((b) => b[1]))) / 2;
    return `<h1>Good ${P.part()}, ${esc(staffName(me).split(' ')[0])}.</h1><section class="mapc trip" aria-label="Your route"><div class="mapin" style="--x:${cx.toFixed(1)};--y:${cy.toFixed(1)}">${MAP}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M${xy.map((p) => p.map((v) => v.toFixed(2))).join('L')}"/></svg><i class="me" style="left:${xy[0][0]}%;top:${xy[0][1]}%"></i>${on
      .map(
        (x, i) =>
          `<span class="mp live" style="left:${xy[i + 1][0]}%;top:${xy[i + 1][1]}%;--k:${on.slice(0, i).filter((y) => y.p.area === x.p.area).length}">${face(x.p)}<b>${r.indexOf(x) + 1}</b></span>`,
      )
      .join('')}</div>${CREDIT}</section>${
      r.length
        ? `<h2>${r.length} ${r.length > 1 ? 'stops' : 'stop'}</h2><ol class="stops">${r
            .map(
              (x, i) =>
                `<li><span class="no">${i + 1}</span><div class="stop"><div class="row">${thumb(x.p)}<span class="tx"><b>${esc(x.t)}</b><span>${esc(title(x.p))}${x.r ? '. ' + when(x.r).split(', ').pop() : ''}</span></span>${way(x.p)}</div>${x.s && !x.r ? `<p>${esc(x.s)}</p>` : ''}${!x.r && x.p.gate ? `<p>${esc(x.p.gate)}</p>` : ''}${!x.r && x.p.call ? `<p><a class="link" href="tel:${esc(x.p.call.replace(/[^\d+]/g, ''))}">Call ${esc(x.p.who || 'the owner')}</a></p>` : ''}${x.r ? `<button class="btn s" data-host="${x.id}">How did it go?</button>` : `<a class="btn s" href="${x.go}">Start the check</a>`}</div></li>`,
            )
            .join('')}</ol>`
        : `<h2>Nothing for today</h2>${nothing('When the office gives you a space or a viewing, it shows here.')}`
    }`;
  },
  checks() {
    const l = checks();
    return `<h1>To check</h1>${l.length ? `<div class="card-l">${l.map((p) => `<a class="row" href="${P.to(`visit-${p.id}`)}">${thumb(p)}<span class="tx"><b>${esc(title(p))}</b><span>${esc(p.note || p.size.toLocaleString('en-KE') + ' sq ft')}</span></span>${I(A.go)}</a>`).join('')}</div>` : nothing('No spaces to check.')}<h2>Before you leave</h2><ol class="how lead-l"><li>Call the owner or caretaker.</li><li>Check that it is what the owner told us.</li><li>Go in daylight, for the photos.</li></ol>`;
  },
  viewings() {
    const one = (r) =>
        row(
          'host',
          r.id,
          leaf(r),
          `${esc(r.name)}, ${esc(r.company)}`,
          `${what(r.prop)}. ${when(r).split(', ').pop()}`,
          `<i class="st ${r.status}">${P.WORD[r.status]}</i>`,
        ),
      box = (t, l) => (l.length ? `<h2>${t}</h2><div class="card-l">${l.map(one).join('')}</div>` : '');
    return `<h1>Viewings</h1>${box('You host', hosts()) + box('Waiting for the owner', asked()) + box('Finished', past()) || nothing('No viewings yet.')}`;
  },
};
const sheet = (h, a) => P.sheet(h, a).addEventListener('acted', () => show(true));
const OPEN = {
  host(id) {
    const r = state().requests.find((x) => x.id === id),
      p = prop(r.prop),
      end = (v, t) => (b, d) => {
        const n = $('#h-n', d)?.value.trim() || '';
        change((s) => {
          r.status = v;
          r.said = n;
          happened(
            s,
            'day',
            `${r.name} ${v === 'done' ? 'came to see it' : 'did not come'}${n ? ': ' + n : ''}`,
            r.prop,
          );
        });
        toast(t);
      };
    sheet(
      `<div class="s-top">${leaf(r)}<div><h2 id="dh">${esc(r.name)}</h2><p>${esc(r.company)}</p></div></div><dl class="facts2"><div><dt>Space</dt><dd>${what(r.prop)}</dd></div><div><dt>Day</dt><dd>${when(r)}</dd></div></dl>${r.phone ? `<p class="two-l"><a class="link" href="tel:${esc(r.phone.replace(/[^\d+]/g, ''))}">Call ${esc(r.phone)}</a></p>` : ''}${
        r.status === 'yes'
          ? `<div class="fields" style="margin-top:22px"><div><label for="h-n">What did they say?</label><textarea id="h-n" rows="2" maxlength="160"></textarea></div></div><div class="acts">${act('done', 'They came')}${act('missed', 'They did not come', 1)}</div>`
          : r.status === 'new'
            ? '<p class="lead">The owner has not confirmed the day yet.</p>'
            : `<p class="lead">${esc(r.said || 'No note.')}</p><div class="acts">${act('back', 'Change', 1)}</div>`
      }${p ? '' : ''}`,
      {
        done: end('done', 'Noted. The office sees it.'),
        missed: end('missed', 'Noted.'),
        back: () => change(() => (r.status = 'yes')),
      },
    );
  },
};
document.addEventListener('click', (e) => {
  if (e.target.closest('#who-am') && !sample)
    return sheet(
      `<h2 id="dh">${esc(user.name || user.email)}</h2><p class="lead">${esc(shown(user.email))}</p><div class="acts"><button class="btn" data-leave>Sign out</button><button class="btn q" data-newpass>Change password</button></div>`,
    );
  if (e.target.closest('#who-am'))
    return sheet(
      `<h2 id="dh">Who are you?</h2><p class="lead">In this sample you can switch. With accounts, each person sees only their own work.</p><div class="acts">${STAFF.map(([k, n]) => `<button class="btn ${k === me ? '' : 'q'}" data-act="${k}">${esc(n)}</button>`).join('')}</div>`,
      Object.fromEntries(
        STAFF.map(([k]) => [
          k,
          () => {
            me = k;
            try {
              localStorage.setItem(KEY, k);
            } catch {}
            $('#who-am .av').textContent = staffName(k)[0];
          },
        ]),
      ),
    );
  const b = e.target.closest('#o button[data-host]');
  if (b) {
    b.focus({ preventScroll: true });
    OPEN.host(b.dataset.host);
  }
});
const show = P.portal({
  name: 'Team',
  tabs: {
    today: ['Today', A.pin, V.today],
    checks: ['To check', A.list, V.checks],
    viewings: ['Viewings', A.day, V.viewings],
  },
  after: { visit },
  ask: `<button class="help" id="who-am" type="button" aria-label="${sample ? 'Switch person' : 'Your account'}">${face1(me)}<span>${sample ? 'Switch person' : 'You'}</span></button>`,
  sample: foot('Sample data on this device only.'),
});
show();
onRefresh(show);
if (sample) addEventListener('storage', () => setTimeout(() => !$('dialog,#vf') && show(true), 60));
