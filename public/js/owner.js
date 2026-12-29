// The owner portal: today, spaces, viewings, papers (agreements and files) and numbers.
import { shown } from './gate.js';
import { enter, foot, onRefresh, sample } from './live.js';
import {
  state,
  change,
  prop,
  fresh,
  ksh,
  short,
  nice,
  iso,
  happened,
  AREAS,
  dateOf,
  offerOf,
  uid,
  isLive,
  hourOf,
  dayText,
} from './store.js';
import { calendar, calTap, clock, ics, showDay } from './calendar.js';
import { page, pdf, codeOf, make, freeze } from './paper.js';
import { spot, MAP, CREDIT, face } from './map.js';
import { $, $$, esc, toast, phoneOk } from './ui.js';
import { pic, none, title, freeText } from './card.js';
import { putFile, getFile, dropFile } from './files.js';
import {
  A,
  I,
  WORD,
  act,
  chart,
  funnel,
  help,
  kb,
  leaf,
  nothing,
  part,
  perDay,
  plot,
  portal,
  row,
  sheet as open,
  spark,
  sum,
  thumb,
  to,
  track,
  what,
  when,
} from './portal.js';
const KINDS = ['Title deed', 'Owner’s ID', 'KRA PIN', 'CR12', 'Lease', 'Other'];
const ids = () => mine().map((p) => p.id);
const sheet = (h, a) => {
  const d = open(h, a);
  d.addEventListener('acted', () => show(true));
  return d;
};
const mine = () =>
    state()
      .props.filter((p) => p.owner === 'mwangi')
      .reverse(),
  ours = (r) => prop(r.prop)?.owner === 'mwangi',
  asks = () => state().requests.filter(ours);
const give = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
// how far each person has come: asked, coming, visited, offer, deal
const ROAD = ['Asked', 'Coming', 'Visited', 'Offer', 'Deal'];
const stage = (r) => {
  const o = state().offers.find((x) => x.by === r.id && x.prop === r.prop);
  if (o) return o.status === 'accepted' ? 4 : 3;
  return { new: 0, yes: 1, done: 2 }[r.status] ?? -1;
};
const road = (n) =>
  `<span class="road" role="img" aria-label="${ROAD[n] || 'Not coming'}">${ROAD.map((_, i) => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</span>`;
const person = (r) => {
  const n = stage(r);
  return row(
    'view',
    r.id,
    `<span class="who1">${esc(r.name.trim()[0] || '?')}</span>`,
    esc(r.name),
    `${esc(r.company)}${r.said ? `. “${esc(r.said)}”` : ''}`,
    `<span class="stg"><b>${ROAD[n] || WORD[r.status]}</b>${n < 0 ? '' : road(n)}</span>`,
  );
};
// all the owner's places on one map, close enough to see the roads
const places = (L) => {
  const A1 = [...new Set(L.map((p) => p.area))].filter((a) => AREAS[a]);
  if (A1.length < 2) return '';
  const P = A1.map((a) => [L.find((p) => p.area === a), ...spot(AREAS[a])]),
    box = (i) => [Math.min(...P.map((p) => p[i])), Math.max(...P.map((p) => p[i]))],
    [x0, x1] = box(1),
    [y0, y1] = box(2),
    wide = innerWidth > 820,
    R = wide ? 2.6 : 1.25, // how wide the frame is for its height
    T = (1584 / 1400) * R, // height of the map for a frame one unit high
    z = Math.max(1, Math.min(3.4, 62 / Math.max(1, x1 - x0), 56 / Math.max(1, (y1 - y0) * T))),
    left = Math.min(0, Math.max(100 - z * 100, 50 - ((x0 + x1) / 2) * z)),
    top = Math.min(0, Math.max(100 - z * T * 100, 54 - ((y0 + y1) / 2) * z * T));
  return `<div class="omap" style="aspect-ratio:${R}" role="group" aria-label="Your spaces on the map"><div class="oin" style="width:${z * 100}%;left:${left}%;top:${top}%">${MAP}${P.map(([p, x, y]) => `<button class="opin" data-goto="${p.id}" style="left:${x}%;top:${y}%">${face(p)}<b>${esc(p.area)}</b></button>`).join('')}</div>${CREDIT}</div>`;
};
const viewing = (r) =>
  row(
    'view',
    r.id,
    leaf(r),
    esc(r.name),
    `${esc(r.company)}. ${when(r)}`,
    `<i class="st ${r.status}">${WORD[r.status]}</i>`,
  );
const jobs = () => {
  const s = state();
  return [
    ...s.offers
      .filter(
        (o) =>
          o.status === 'open' &&
          ours(o) &&
          prop(o.prop).stage === 'live' &&
          // once one is accepted, the others for that space stop asking
          !s.offers.some((x) => x.prop === o.prop && x.status === 'accepted'),
      )
      .map((o) => row('offer', o.id, thumb(prop(o.prop)), `Offer: ${ksh(o.rent)} a month`, what(o.prop))),
    ...s.deals
      .filter((a) => !a.sign && !a.wait)
      .map((a) =>
        row(
          'read',
          a.id,
          `<span class="th doc">${I(A.paper)}</span>`,
          `Sign the ${esc(a.name.toLowerCase())}`,
          what(a.prop),
        ),
      ),
    ...mine()
      .filter((p) => p.stage === 'search' && !p.approved)
      .map((p) =>
        row('land', p.id, `<span class="th doc">${I(A.land)}</span>`, 'Approve the land search', what(p.id)),
      ),
    ...asks()
      .filter((r) => r.status === 'new')
      .map((r) =>
        row(
          'view',
          r.id,
          leaf(r),
          `${esc(r.name)} wants to visit`,
          `${what(r.prop)}, ${when(r).split(', ').pop()}`,
        ),
      ),
  ].filter(Boolean);
};
const V = {
  today() {
    const L = mine(),
      p = L.find(fresh) || L[0],
      j = jobs(),
      w = perDay(7, ids());
    return `<div class="ohd"><h1>Good ${part()}${state().me.name ? ', ' + esc(state().me.name.split(' ')[0]) : ''}.</h1><button class="round q" data-me="1" aria-label="Your details">${state().me.name ? `<b>${esc(state().me.name.trim()[0].toUpperCase())}</b>` : I('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500')}</button></div>${
      p
        ? `<a class="hero" href="${to('numbers')}">${p.photos[0] ? pic(p.photos[0], '(max-width:820px) 100vw,1000px', true) : ''}<span class="over"><span><i>${fresh(p) ? 'Live now' : 'Being checked'}</i><b>${esc(title(p))}</b></span><span class="wk"><em>${sum(w)}</em>opened this week${spark(w)}</span></span></a>`
        : nothing('No spaces yet. Add your first one.')
    }<div class="tgrid"><section><h2>${j.length ? 'Next for you' : 'Nothing waits for you today'}${j.length ? `<small>${j.length}</small>` : ''}</h2>${j.length ? `<div class="card-l">${j.join('')}</div>` : nothing('New offers, papers and visits show here first.')}</section><section><h2>Coming up</h2><div class="card-l soon">${
      asks()
        .filter((r) => r.status === 'yes' && dateOf(r) >= iso())
        .sort((a, b) => dateOf(a).localeCompare(dateOf(b)))
        .slice(0, 3)
        .map((r) => row('view', r.id, leaf(r), `${clock(hourOf(r))}, ${esc(r.name)}`, what(r.prop)))
        .join('') || '<p class="none">No confirmed visits yet.</p>'
    }<a class="row more" href="${to('viewings')}"><span class="tx"><b>Open the calendar</b></span>${I(A.go)}</a></div></section></div>`;
  },
  spaces() {
    return `<div class="ohd"><h1>Spaces</h1><a class="round" href="/list" aria-label="Add a space">${I(A.plus)}</a></div>${places(mine())}<div class="sps">${mine()
      .map((p) => {
        const o = offerOf(p.id);
        return `<article class="sp" id="sp-${p.id}"><a class="im" ${fresh(p) ? `href="/${p.id}" aria-label="See ${esc(title(p))} as a tenant does"` : ''}>${p.photos[0] ? pic(p.photos[0], '(max-width:820px) 92vw,520px') : `<span class="nop">${none}</span>`}<i class="${p.stage}">${fresh(p) ? 'Live' : p.off ? 'Off the site' : p.stage === 'failed' ? 'Did not pass' : 'Being checked'}</i></a><div class="in"><h2>${esc(title(p))}</h2><p>${p.size.toLocaleString('en-KE')} sq ft, ${ksh(p.rent)} a month</p>${p.stage === 'live' ? `<p class="why">${esc(freeText(p))}</p>` : ''}${
          p.stage === 'failed'
            ? `<p class="why">${esc(p.note || '')}</p><button class="btn s" data-again="${p.id}">Send again</button>`
            : track(p)
        }${p.stage === 'search' && !p.approved ? `<button class="btn s" data-land="${p.id}">Approve the land search</button>` : ''}${
          o && p.stage === 'live'
            ? o.status === 'open'
              ? `<button class="btn s" data-offer="${o.id}">See the offer</button>`
              : o.status === 'counter'
                ? `<p class="why">You asked for ${ksh(o.want)}. We are waiting for their answer. <button class="link" data-undo="${o.id}">Undo</button></p>`
                : `<p class="why">${o.status === 'accepted' ? 'Offer accepted. The lease comes next.' : 'Offer declined. Open to others.'} <button class="link" data-undo="${o.id}">Undo</button></p>`
            : ''
        }<button class="btn s q" data-edit="${p.id}">${state().deals.some((a) => a.prop === p.id && a.sign && a.name === 'Listing agreement') ? 'Ask to amend' : 'Edit details'}</button></div></article>`;
      })
      .join('')}</div>`;
  },
  viewings() {
    const l = asks(),
      a = l.filter((r) => r.status === 'new'),
      b = l.filter((r) => r.status !== 'new');
    return `<h1>Calendar</h1>${calendar(l)}${a.length ? `<h2>Waiting for you<small>${a.length}</small></h2><div class="card-l">${a.map(viewing).join('')}</div>` : ''}${b.length ? `<h2>Answered</h2><div class="card-l">${b.map(viewing).join('')}</div>` : ''}${l.length ? '' : nothing('Nobody has asked yet. Requests show here with a name and a day.')}`;
  },
  papers() {
    const s = state(),
      kinds = KINDS.map((k) => [k, s.files.filter((f) => f.kind === k)]);
    return `<h1>Papers</h1><h2>Agreements</h2><div class="sheets">${
      s.deals
        .map(
          (a) =>
            `<button class="pg ${a.sign ? 'done' : ''}" data-read="${a.id}"><span class="mini" aria-hidden="true">${page(a)}</span><span class="ptx"><b>${esc(a.name)}</b><span>${what(a.prop)}</span><em>${a.sign ? 'You signed ' + short(a.sign.at) : a.wait ? 'Waiting for Halisi' : 'Read and sign'}</em></span></button>`,
        )
        .join('') || nothing('No agreements yet.')
    }</div><h2>Your files</h2><div class="slots">${kinds
      .map(
        ([k, l]) =>
          `<div class="slot ${l.length ? 'has' : ''}"><label><span class="ic">${I(l.length ? A.tick : A.paper)}</span><b>${k}</b><span class="ad">${l.length ? 'Add another' : 'Add'}</span><input type="file" data-kind="${esc(k)}" accept="application/pdf,image/*" multiple></label>${l.length ? `<div class="fl">${l.map((f) => `<button data-file="${f.id}">${I(A.paper)}<span>${esc(f.name)}</span></button>`).join('')}</div>` : ''}</div>`,
      )
      .join('')}</div><p class="hint">PDF or photo, up to 15 MB each.</p>`;
  },
  numbers() {
    const n = perDay(14, ids()),
      r = asks(),
      offers = state().offers.filter(ours).length,
      won = r.filter((x) => stage(x) >= 0).sort((a, b) => stage(b) - stage(a)),
      lost = r.filter((x) => stage(x) < 0),
      at = (k) => r.filter((x) => stage(x) >= k).length;
    return `<h1>Interest</h1>${chart(n, 'times opened in 14 days')}${funnel(
      [
        ['opened it', sum(n)],
        ['asked to visit', r.length],
        ['visited', at(2)],
        ['made an offer', offers || at(3)],
      ].filter((x) => x[1] || x[0] !== 'made an offer'),
    )}<h2>Who is interested</h2>${won.length ? `<div class="card-l">${won.map(person).join('')}</div>` : nothing('Nobody yet. People show here from their first question to the deal.')}${lost.length ? `<h2>Not going ahead</h2><div class="card-l">${lost.map(person).join('')}</div>` : ''}
<h2>Each space</h2><div class="card-l">${mine()
      .map((p) => {
        const l = perDay(14, [p.id]);
        return `<div class="row">${thumb(p)}<span class="tx"><b>${esc(title(p))}</b><span>${sum(l) ? sum(l) + ' opened' : 'Not opened yet'}${r.some((x) => x.prop === p.id) ? `, ${r.filter((x) => x.prop === p.id).length} asked to visit` : ''}</span></span>${sum(l) ? spark(l) : ''}</div>`;
      })
      .join('')}</div>`;
  },
};
const OPEN = {
  offer(id) {
    const o = state().offers.find((x) => x.id === id),
      p = prop(o.prop),
      set = (v, t) => () => {
        change((s) => {
          s.offers.find((x) => x.id === id).status = v;
          happened(s, 'offer', `Owner ${v} an offer`, o.prop);
        });
        toast(t);
      };
    sheet(
      `<div class="s-im">${p.photos[0] ? pic(p.photos[0], '600px') : ''}</div><h2 id="dh">${ksh(o.rent)} a month</h2><p class="lead">This is offered for ${what(p.id)}, for ${o.years} years.</p><p>Nothing is fixed until you both sign a lease. Have your advocate read it first.</p><div class="acts">${act('yes', 'Accept')}<button class="btn q" data-act="ask" data-stay>Ask for another rent</button>${act('no', 'Decline', 1)}</div><form class="fields" id="cf" hidden><div><label for="c-r">Rent you want a month, KSh</label><input id="c-r" inputmode="numeric" value="${p.rent.toLocaleString('en-KE')}"></div><button class="btn">Send it</button></form>`,
      {
        ask(b, d) {
          const f = $('#cf', d);
          b.closest('.acts').hidden = true;
          f.hidden = false;
          $('#c-r').select();
          f.onsubmit = (e) => {
            e.preventDefault();
            const n = Number($('#c-r').value.replace(/[^\d]/g, ''));
            if (n < 1000) return toast('Please write the rent in shillings.');
            change((s) => {
              Object.assign(
                s.offers.find((x) => x.id === id),
                { status: 'counter', want: n },
              );
              happened(s, 'offer', `Owner asked for ${ksh(n)} a month`, o.prop);
            });
            d.close();
            show(true);
            toast('Sent. We take it back to them.');
          };
        },
        yes: set('accepted', 'Offer accepted. The lease comes next.'),
        no: set('declined', 'Offer declined.'),
      },
    );
  },
  land(id) {
    sheet(
      `<h2 id="dh">Approve the land search</h2><p class="lead">For ${what(id)}.</p><ol class="how"><li>Open Ardhisasa and sign in.</li><li>Find our request and approve it.</li><li>Come back and tell us.</li></ol><div class="acts">${act('ok', 'I have approved it')}</div>`,
      {
        ok() {
          change((s) => {
            prop(id).approved = true;
            happened(s, 'land', 'Owner approved the land search', id);
          });
          toast('Thank you. Our team finishes the search now.');
        },
      },
    );
  },
  view(id) {
    const r = state().requests.find((x) => x.id === id),
      set = (v, t) => () => {
        change((s) => {
          s.requests.find((x) => x.id === id).status = v;
          happened(
            s,
            'day',
            v === 'yes'
              ? 'Owner confirmed a viewing'
              : v === 'no'
                ? 'Owner turned down a day'
                : 'Owner opened a viewing again',
            r.prop,
          );
        });
        toast(t);
      };
    const n = stage(r),
      ahead = dateOf(r) >= iso() && r.status !== 'done';
    showDay(dateOf(r));
    sheet(
      `<div class="s-top">${leaf(r)}<div><h2 id="dh">${esc(r.name)}</h2><p>${esc(r.company)}</p></div></div>${n < 0 ? '' : `<ol class="rd">${ROAD.map((t, i) => `<li class="${i < n ? 'ok' : i === n ? 'now' : ''}">${t}</li>`).join('')}</ol>`}<dl class="facts2"><div><dt>Space</dt><dd>${what(r.prop)}</dd></div><div><dt>When</dt><dd>${when(r).replace(/, (morning|afternoon)$/, '')}, ${clock(hourOf(r))}</dd></div><div><dt>Asked</dt><dd>${nice(r.at)}</dd></div><div><dt>Now</dt><dd>${WORD[r.status]}</dd></div></dl>${r.said ? `<p class="said">“${esc(r.said)}”</p>` : ''}<div class="acts">${
        r.status === 'new' ? act('yes', 'Confirm this day') : ''
      }${state().offers.some((x) => x.by === r.id && x.status === 'open') ? '<button class="btn" data-act="offer">See the offer</button>' : ''}${ahead && r.status === 'yes' ? '<button class="btn" data-act="cal" data-stay>Add to my phone calendar</button>' : ''}${ahead ? '<button class="btn q" data-act="move" data-stay>Another day or time</button>' : ''}${
        r.status === 'new'
          ? act('no', 'Not that day', 1)
          : r.status === 'done'
            ? ''
            : act('new', 'Change my answer', 1)
      }</div><form class="fields" id="mv" hidden><div class="two"><div><label for="mv-d">Day</label><input type="date" id="mv-d" min="${iso()}" value="${dateOf(r) < iso() ? iso() : dateOf(r)}"></div><div><label for="mv-t">Time</label><select id="mv-t">${[
        ...Array(9),
      ]
        .map((_, i) => {
          const t = String(8 + i).padStart(2, '0') + ':00';
          return `<option value="${t}" ${t === hourOf(r) ? 'selected' : ''}>${clock(t)}</option>`;
        })
        .join('')}</select></div></div><button class="btn">Confirm the new time</button></form>`,
      {
        yes: set('yes', 'Confirmed.'),
        no: set('no', 'Declined. We ask them for another day.'),
        new: set('new', 'Open again.'),
        offer() {
          const o = state().offers.find((x) => x.by === r.id && x.status === 'open');
          setTimeout(() => OPEN.offer(o.id));
        },
        cal: () => give(ics(r), `Visit ${r.name.replace(/[^\w ]/g, '').trim() || 'Halisi'}.ics`),
        move(b, d) {
          const f = $('#mv', d);
          b.closest('.acts').hidden = true;
          f.hidden = false;
          $('#mv-d').focus();
          f.onsubmit = (e) => {
            e.preventDefault();
            const v = $('#mv-d').value,
              t = $('#mv-t').value;
            if (!v || v < iso()) return toast('Please pick a day from today on.');
            change((s) => {
              const x = s.requests.find((y) => y.id === id);
              Object.assign(x, { day: dayText(v, t), time: t, status: 'yes' });
              s.shut = s.shut.filter((k) => k !== v);
              happened(s, 'day', `Owner moved the visit by ${r.name} to ${dayText(v, t)}`, r.prop);
            });
            showDay(v);
            d.close();
            show(true);
            toast('Moved and confirmed. We tell them.');
          };
        },
      },
    );
  },
  // the owner changes what a tenant reads. Size and place stay locked, because our team has checked them
  edit(id) {
    const p = prop(id),
      deal = state().deals.find((a) => a.prop === id && a.sign && a.name === 'Listing agreement'),
      asked = state().deals.find((a) => a.prop === id && !a.sign && a.body?.changes),
      num = (x) => Number(String(x).replace(/[^\d.]/g, '')) || 0,
      d = sheet(
        `<h2 id="dh">${deal ? 'Ask to amend' : 'Edit details'}</h2><p class="lead">${what(id)}</p>${deal ? `<p class="lock on">${I('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3')}<span>You signed the agreement on ${nice(deal.sign.at)}, so these details are locked. Write what should change. Halisi agrees, then you sign the change.${asked ? ' One change is already waiting in Papers.' : ''}</span></p>` : ''}<form class="fields" id="ed" novalidate><div class="two"><div><label for="e-r">Rent a month, KSh</label><input id="e-r" inputmode="numeric" value="${p.rent.toLocaleString('en-KE')}"></div><div><label for="e-s">Service charge, KSh</label><input id="e-s" inputmode="numeric" placeholder="If any" value="${p.service ? p.service.toLocaleString('en-KE') : ''}"></div></div><div class="two"><div><label for="e-f">Free from</label><input type="date" id="e-f" value="${p.free || iso()}"></div><div><label for="e-p">Parking</label><input id="e-p" inputmode="numeric" placeholder="None" value="${p.parking || ''}"></div></div><div><label for="e-d">What a tenant should know</label><textarea id="e-d" rows="4" maxlength="400">${esc(p.desc)}</textarea></div><p class="lock">${I('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3')}<span>${p.size.toLocaleString('en-KE')} sq ft, ${esc(p.area)}. Our team checked these, so only a new visit changes them.</span></p>${p.stage === 'live' ? `<label class="check" for="e-o"><input type="checkbox" id="e-o" ${p.off ? 'checked' : ''}>It is let. Take it off the site${deal ? ' now' : ''}</label>` : ''}<p id="e-err" role="alert" hidden></p><button class="btn">${deal ? 'Send the change' : 'Save'}</button></form>`,
      );
    $('#ed', d).onsubmit = (e) => {
      e.preventDefault();
      const rent = num($('#e-r').value);
      if (rent < 1000) {
        $('#e-err').textContent = 'Please add the monthly rent in shillings.';
        $('#e-err').hidden = false;
        return $('#e-r').focus();
      }
      const was = p.rent,
        off = !!$('#e-o')?.checked,
        free = $('#e-f').value,
        next = {
          rent,
          service: num($('#e-s').value),
          free: free > iso() ? free : '',
          parking: num($('#e-p').value),
          desc: $('#e-d').value.trim(),
        };
      if (deal) {
        const say = {
            rent: ['Rent asked', (v) => ksh(v) + ' a month'],
            service: ['Service charge', (v) => (v ? ksh(v) + ' a month' : 'None')],
            free: ['Free from', (v) => (v ? nice(v) : 'Now')],
            parking: ['Parking', (v) => String(v || 'None')],
            desc: ['What a tenant should know', (v) => v || 'Nothing written'],
          },
          diff = Object.keys(say).filter((k) => (next[k] || '') !== (p[k] || ''));
        if (!diff.length && off === !!p.off) {
          $('#e-err').textContent = 'Nothing is different yet. Change a detail first.';
          return ($('#e-err').hidden = false);
        }
        change((s) => {
          if (off !== !!p.off) {
            p.off = off;
            happened(
              s,
              'build',
              off ? 'Owner took a space off the site' : 'Owner put a space back on the site',
              id,
            );
          }
          if (!diff.length) return;
          s.deals = s.deals.filter((a) => a.sign || !(a.prop === id && a.body?.changes));
          const n = s.deals.filter((a) => a.prop === id && a.body?.changes).length + 1;
          s.deals.unshift({
            id: uid(),
            prop: id,
            name: `Amendment ${n}`,
            by: 'Owner',
            at: iso(),
            sign: null,
            wait: true,
            set: Object.fromEntries(diff.map((k) => [k, next[k]])),
            body: make('Amendment', id, {
              of: deal.id,
              changes: diff.map((k) => [say[k][0], say[k][1](p[k]), say[k][1](next[k])]),
            }),
          });
          happened(s, 'paper', 'Owner asked to amend the agreement', id);
        });
        d.close();
        show(true);
        return toast(diff.length ? 'Sent to Halisi. It waits in Papers.' : 'Saved.');
      }
      const ok = change((s) => {
        const wasOff = !!p.off;
        Object.assign(p, next, { off });
        // an agreement that waits for a signature follows the new details
        for (const a of s.deals)
          if (a.prop === id && !a.sign && a.body?.agreed)
            a.body.agreed = a.body.agreed.map(([k, v]) => [
              k,
              {
                'Rent asked': ksh(rent) + ' a month',
                'Service charge': next.service ? ksh(next.service) + ' a month' : 'None',
                'Free from': next.free ? nice(next.free) : 'Now',
              }[k] ?? v,
            ]);
        if (rent < was) p.was = was;
        else if (rent > was) delete p.was;
        happened(
          s,
          'build',
          off !== wasOff
            ? off
              ? 'Owner took a space off the site'
              : 'Owner put a space back on the site'
            : rent !== was
              ? `Owner changed the rent to ${ksh(rent)}`
              : 'Owner edited the details',
          p.id,
        );
      });
      d.close();
      show(true);
      toast(ok ? 'Saved.' : 'This browser is full, so it is not saved.');
    };
  },
  me() {
    const m = state().me,
      d = sheet(
        `<h2 id="dh">Your details</h2><p class="lead">Only Halisi sees these.</p><form class="fields" id="mf" novalidate><div><label for="me-n">Full name</label><input id="me-n" autocomplete="name" maxlength="80" value="${esc(m.name)}"></div><div><label for="me-p">Phone</label><input id="me-p" type="tel" autocomplete="tel" placeholder="07.." value="${esc(m.phone)}"></div><div><label for="me-e">${isLive() ? 'You sign in as' : 'Email'}</label><input id="me-e" type="${isLive() ? 'text' : 'email'}" autocomplete="email" maxlength="120" value="${esc(shown(m.email))}" ${isLive() ? 'readonly' : ''}></div><p id="me-err" role="alert" hidden></p><button class="btn">Save</button></form>`,
      );
    $('#mf', d).onsubmit = (e) => {
      e.preventDefault();
      const [name, phone, email] = ['n', 'p', 'e'].map((k) => $('#me-' + k).value.trim()),
        bad =
          name.length < 3
            ? 'Please write your full name.'
            : phone && !phoneOk(phone)
              ? 'Please add a Kenyan mobile number, like 0712 345 678.'
              : !isLive() && email && !/^\S+@\S+\.\S+$/.test(email)
                ? 'That email does not look right.'
                : '';
      $('#me-err').textContent = bad;
      $('#me-err').hidden = !bad;
      if (bad) return;
      change((s) => (s.me = { ...s.me, name, phone, email }));
      d.close();
      show(true);
      toast('Saved.');
    };
  },
  goto(id) {
    $('#sp-' + id).scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  file(id) {
    const f = state().files.find((x) => x.id === id),
      d = sheet(
        `<div class="peek" hidden></div><h2 id="dh">${esc(f.kind)}</h2><p class="lead">${esc(f.name)}</p><p>${f.sample ? 'A sample, so there is no file to open.' : kb(f.size) + ', added ' + nice(f.at)}</p><div class="acts">${f.sample ? '' : '<button class="btn" data-act="get" data-stay>Download</button>'}<button class="btn q" data-act="del" data-stay>Remove</button></div>`,
        {
          async get() {
            const b = await getFile(id).catch(() => null);
            if (!b)
              return toast(
                isLive()
                  ? 'We could not open that file. Try again.'
                  : 'That file is no longer on this device.',
              );
            give(b, f.name);
          },
          del(b) {
            if (!b.dataset.sure) {
              b.dataset.sure = 1;
              b.textContent = 'Remove for good?';
              return;
            }
            change((s) => (s.files = s.files.filter((x) => x.id !== id)));
            dropFile(id).catch(() => {});
            b.closest('dialog').close();
            show(true);
            toast('Removed.');
          },
        },
      );
    if (/\.(png|jpe?g|webp|gif|heic)$/i.test(f.name) && !f.sample)
      getFile(id)
        .then((b) => {
          const u = URL.createObjectURL(b),
            i = new Image();
          i.alt = f.kind;
          i.onload = () => {
            $('.peek', d).append(i);
            $('.peek', d).hidden = false;
          };
          i.src = u;
          d.addEventListener('close', () => URL.revokeObjectURL(u));
        })
        .catch(() => {});
  },
  read,
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('#o:not(.gate)')) return;
  const b = e.target.closest('button');
  if (!b) return;
  if (b.closest('.cal') && calTap(b)) {
    const k = Object.entries(b.dataset)[0];
    show(true);
    return $(`.cal [data-${k[0]}="${k[1]}"]`)?.focus({ preventScroll: true });
  }
  b.focus();
  for (const k of Object.keys(OPEN)) if (k in b.dataset) return OPEN[k](b.dataset[k]);
  if ('undo' in b.dataset) change((s) => (s.offers.find((x) => x.id === b.dataset.undo).status = 'open'));
  if (b.dataset.again)
    change(() =>
      Object.assign(prop(b.dataset.again), {
        stage: 'docs',
        checks: {},
        approved: false,
        note: 'Sent again by the owner.',
      }),
    );
  show(true);
});
document.addEventListener('change', async (e) => {
  const kind = e.target.dataset.kind;
  if (!kind) return;
  let ok = 0,
    bad = '';
  for (const f of e.target.files) {
    if (!/^(application\/pdf|image\/)/.test(f.type)) bad = `${f.name} is not a PDF or a photo.`;
    else if (f.size > 15e6) bad = `${f.name} is over 15 MB.`;
    else
      try {
        const id = uid();
        if (isLive()) toast('Sending ' + f.name.slice(0, 60));
        await putFile(id, f);
        change((s) => s.files.unshift({ id, kind, name: f.name.slice(0, 120), size: f.size, at: iso() }));
        ok++;
      } catch (x) {
        bad = isLive()
          ? `${f.name.slice(0, 60)} was not saved. ${x.message}`
          : 'This browser has no room for that file.';
      }
  }
  show(true);
  toast(bad || (ok > 1 ? ok + ' files added.' : 'File added.'));
});
// read an agreement, then sign it with a finger
function read(id) {
  const a = state().deals.find((x) => x.id === id),
    p = prop(a.prop),
    d = sheet(
      `<h2 id="dh" class="vh">${esc(a.name)}</h2><i class="rp" aria-hidden="true"></i>${page(a)}${
        a.sign
          ? `<div class="acts foot"><button class="btn" data-act="pdf" data-stay>Download the PDF</button><button class="btn q" data-act="print" data-stay>Print</button>${a.name === 'Listing agreement' ? '<button class="btn q" data-act="amend">Ask to amend</button>' : ''}</div>`
          : a.wait
            ? `<div class="acts foot"><p class="lead">Halisi reads this change first. Then you sign it here.</p>${act('drop', 'Take it back', 1)}</div>`
            : `<form class="fields sg" novalidate><h4>Sign here</h4><div class="two"><div><label for="s-name">Full name</label><input id="s-name" autocomplete="name" maxlength="80" value="${esc(state().me.name)}"></div><div><label for="s-role">You sign as</label><select id="s-role"><option>Owner</option><option>Director</option><option>Manager for the owner</option></select></div></div><div class="dt"><span>Date</span><b>${nice(iso())}</b></div><div><div class="how2" role="tablist" aria-label="How to sign"><button type="button" role="tab" aria-selected="true" data-act="draw" data-stay>Draw</button><button type="button" role="tab" aria-selected="false" data-act="load" data-stay>Upload</button></div><div class="pad"><canvas aria-label="Sign in this box" tabindex="0"></canvas><span class="ph3">Sign here with your finger or mouse</span><label class="up" hidden>${I('M12 16V5M7.500 9.500 12 5l4.500 4.500M5 19h14')}<b>Choose a picture of your signature</b><span>PNG or JPG, on white paper</span><input type="file" accept="image/png,image/jpeg" id="s-up"></label><button type="button" class="link" data-act="clear" data-stay hidden>Clear</button></div></div><label class="check" for="s-ok"><input type="checkbox" id="s-ok">I have read it all, I agree, and I may sign for this space</label><p id="s-err" role="alert" hidden></p><button class="btn">Sign</button><button type="button" class="btn q" data-act="pdf" data-stay>Download to read first</button></form><button type="button" class="jump" data-act="jump" data-stay>Go to the signature</button>`
      }`,
      {
        print: () => print(),
        async pdf() {
          give(await pdf(a), `${a.name} ${a.prop}${a.sign ? ' signed' : ''}.pdf`);
        },
        clear() {
          g.clearRect(0, 0, c.clientWidth, c.clientHeight);
          drawn = 0;
          mark();
        },
        draw: () => mode(0),
        load: () => mode(1),
        jump: () => $('.sg', d).scrollIntoView({ behavior: 'smooth', block: 'start' }),
        amend() {
          setTimeout(() => OPEN.edit(a.prop));
        },
        drop() {
          change((s) => (s.deals = s.deals.filter((x) => x.id !== id)));
          toast('Taken back.');
        },
      },
    );
  const c = $('canvas', d),
    bar = $('.rp', d),
    jump = $('.jump', d);
  // how far you have read, and a way down to the signature
  d.addEventListener(
    'scroll',
    () => {
      bar.style.scale = `${Math.min(1, d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight))} 1`;
      if (jump) jump.classList.toggle('off', $('.sg', d).getBoundingClientRect().top < innerHeight * 0.8);
    },
    { passive: true },
  );
  let up = 0;
  const mark = () => {
    $('.ph3', d).hidden = drawn > 0 || up;
    $('.pad .up', d).hidden = drawn > 0 || !up;
    $('.pad .link', d).hidden = !drawn;
    $('.pad', d).classList.toggle('ok', drawn > 40);
  };
  const mode = (n) => {
    up = n;
    $$('.how2 button', d).forEach((b, i) => b.setAttribute('aria-selected', i === n));
    g.clearRect(0, 0, c.clientWidth, c.clientHeight);
    drawn = 0;
    mark();
  };
  let drawn = 0,
    last = null,
    g;
  if (c) {
    const k = Math.min(devicePixelRatio, 2);
    c.width = c.clientWidth * k;
    c.height = c.clientHeight * k;
    g = c.getContext('2d');
    g.scale(k, k);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#14121a';
    c.onpointerdown = (e) => {
      if (up) return;
      c.setPointerCapture(e.pointerId);
      last = [e.offsetX, e.offsetY];
    };
    c.onpointermove = (e) => {
      if (!last) return;
      const q = [e.offsetX, e.offsetY],
        l = Math.hypot(q[0] - last[0], q[1] - last[1]);
      g.lineWidth = Math.max(1.4, 3.4 - l * 0.08);
      g.beginPath();
      g.moveTo(...last);
      g.lineTo(...q);
      g.stroke();
      drawn += l;
      if (drawn < 60) mark();
      last = q;
    };
    c.onpointerup = c.onpointercancel = () => (last = null);
    $('#s-up', d).onchange = (e) => {
      const i = new Image(),
        f = e.target.files[0];
      if (!f) return;
      i.onload = () => {
        const w = c.clientWidth,
          h = c.clientHeight,
          k = Math.min((w * 0.8) / i.width, (h * 0.8) / i.height);
        g.clearRect(0, 0, w, h);
        g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k);
        drawn = 999;
        mark();
        URL.revokeObjectURL(i.src);
      };
      i.onerror = () => toast('That is not a photo we can open.');
      i.src = URL.createObjectURL(f);
    };
  }
  const f = $('form', d);
  if (f)
    f.onsubmit = async (e) => {
      e.preventDefault();
      const name = $('#s-name', d).value.trim(),
        er = $('#s-err', d),
        t =
          name.length < 3
            ? 'Please write your full name.'
            : drawn < 40
              ? 'Please sign in the box.'
              : !$('#s-ok', d).checked
                ? 'Please tick that you have read it.'
                : '';
      er.textContent = t;
      er.hidden = !t;
      if (t) return;
      const img = c.toDataURL('image/png'),
        kept = a.body || make(a.name, a.prop),
        code = await codeOf({ ...a, body: kept });
      change((s) => {
        const x = s.deals.find((y) => y.id === id);
        x.body = kept;
        x.sign = { name, role: $('#s-role', d).value, at: iso(), img, code };
        // an amendment changes the details at the moment it is signed
        if (x.set && p) {
          if (x.set.rent) x.set.rent < p.rent ? (p.was = p.rent) : delete p.was;
          Object.assign(p, x.set);
        }
        happened(s, 'sign', `${name} signed the ${a.name.toLowerCase()}`, a.prop);
      });
      d.close();
      show(true);
      toast('Signed. A copy stays in Papers.');
    };
}
await enter('owner');
if (sample) freeze();
const show = portal({
  tabs: {
    today: ['Today', A.home, V.today],
    spaces: ['Spaces', A.build, V.spaces],
    viewings: ['Calendar', A.day, V.viewings],
    papers: ['Papers', A.paper, V.papers],
    numbers: ['Interest', A.bars, V.numbers, () => plot(perDay(14, ids()))],
  },
  dots: () => ({
    viewings: asks().some((r) => r.status === 'new'),
    papers: state().deals.some((a) => !a.sign && !a.wait),
  }),
  ask: help('Hello Halisi, I am an owner and I have a question.'),
  sample: foot('Sample portal with sample figures. Everything stays on this device.'),
});
show();
onRefresh(show);
