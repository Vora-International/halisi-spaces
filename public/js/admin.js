// The admin portal: everything that is happening, in one place.
// Now (map and live list), checks, viewings, papers, numbers, people.
import { enter, foot, me, onRefresh, refresh, sample, settled } from './live.js';
import { call, join, patch } from './db.js';
import { getFile } from './files.js';
import { shown, toMail, wrongName } from './gate.js';
import {
  state,
  change,
  prop,
  fresh,
  daysSince,
  ksh,
  short,
  nice,
  iso,
  happened,
  AREAS,
  STAFF,
  uid,
  isLive,
  examples,
} from './store.js';
import { $, $$, esc, toast, wa, phoneOk } from './ui.js';
import { pic, title } from './card.js';
import { spot, MAP, CREDIT, face } from './map.js';
import { page, pdf, make, freeze } from './paper.js';
import { VERSION } from './terms.js';
import * as P from './portal.js';
const { A, I, row, act, what, thumb, leaf, when, nothing, face1, staffName } = P;
const ids = () => state().props.map((p) => p.id),
  col = (k) => state().props.filter((p) => p.stage === k),
  due = () => state().props.filter((p) => p.stage === 'live' && !p.off && !fresh(p)),
  asks = (kind) => state().requests.filter((r) => (r.kind || 'visit') === kind),
  waiting = () => asks('visit').filter((r) => r.status === 'new'),
  // a visitor's words for what they asked
  about = (r) => {
    const m = r.more || {};
    return (
      [
        m.type,
        m.size && `${Number(m.size).toLocaleString('en-KE')} sq ft`,
        m.area,
        (m.max || m.rent) && ksh(m.max || m.rent),
      ]
        .filter(Boolean)
        .join(', ') || r.day
    );
  };
const sheet = (h, a) => {
  const d = P.sheet(h, a);
  d.addEventListener('acted', () => show(true));
  return d;
};
const COLS = [
  ['docs', 'Papers', () => col('docs')],
  ['search', 'Land search', () => col('search')],
  ['visit', 'Visit', () => col('visit').concat(due())],
  ['live', 'Live', () => col('live').filter(fresh)],
];
const NEXT = {
  docs: 'Check the papers',
  search: 'Finish the land search',
  visit: 'Send someone to visit',
  live: 'Visit again',
};
const todo = () => [
  ...state()
    .deals.filter((a) => a.wait)
    .map((a) =>
      row(
        'paper',
        a.id,
        `<span class="th doc">${I(A.paper)}</span>`,
        'The owner asks to amend',
        what(a.prop),
      ),
    ),
  ...waiting().map((r) =>
    row(
      'req',
      r.id,
      leaf(r),
      `${esc(r.name)} wants to visit`,
      r.prop ? what(r.prop) : esc(r.about || r.company),
    ),
  ),
  ...['list', 'need'].flatMap((k) =>
    asks(k)
      .filter((r) => r.status === 'new')
      .map((r) =>
        row(
          'req',
          r.id,
          `<span class="th doc">${I(k === 'list' ? A.build : A.eye)}</span>`,
          `${esc(r.name)} ${k === 'list' ? 'has a space to list' : 'is looking for a space'}`,
          esc(about(r)),
        ),
      ),
  ),
  ...col('docs').map((p) => row('sp', p.id, thumb(p), NEXT.docs, what(p.id))),
  ...col('search')
    .filter((p) => p.approved)
    .map((p) => row('sp', p.id, thumb(p), NEXT.search, what(p.id))),
  ...col('visit')
    .concat(due())
    .filter((p) => !p.staff)
    .map((p) => row('sp', p.id, thumb(p), p.stage === 'live' ? NEXT.live : NEXT.visit, what(p.id))),
];
const feed = () =>
  state()
    .feed.slice(0, 14)
    .map(
      (f) =>
        `<li><span class="fi ${f.kind}">${I(A[f.kind] || A.eye)}</span><span><b>${esc(f.text)}</b>${prop(f.prop) ? `<button class="plain" data-sp="${esc(f.prop)}">${what(f.prop)}</button>` : ''}</span><time>${P.since(f.at)}</time></li>`,
    )
    .join('');
const card = (p) =>
  `<button class="bc" data-sp="${p.id}">${p.photos[0] ? thumb(p, 'bt') : '<span class="bt"><img class="pl" src="/img/sheet/plan.svg" alt=""></span>'}<span class="bi"><b>${what(p.id)}</b><span>${p.size.toLocaleString('en-KE')} sq ft</span></span><span class="bf"><span>${
    p.stage === 'live'
      ? fresh(p)
        ? `${90 - daysSince(p.checks.visit)} days left`
        : 'Visit again'
      : p.stage === 'search' && !p.approved
        ? 'Waiting for owner'
        : p.stage === 'visit'
          ? staffName(p.staff) || 'Nobody yet'
          : 'Ready to check'
  }</span>${p.stage === 'visit' ? face1(p.staff) : ''}</span></button>`;
let lane = 'docs',
  sort = '';
// Until the first real space is in, the admin sees the examples that visitors see. They are only shown here, never
// written to the database, so nothing has to be deleted later
const HIDE = 'halisi.noexamples';
let hidden = false;
try {
  hidden = !!localStorage.getItem(HIDE);
} catch {}
const EX = examples(),
  shown_ = () => (isLive() && !state().props.some((p) => p.stage === 'live') && !hidden ? EX : []),
  isEx = (p) => EX.includes(p),
  // where every space stands. Spaces in the same area stand side by side
  mapOf = (list) => {
    const seen = {};
    return `<div class="mapin">${MAP}${list
      .filter((p) => AREAS[p.area])
      .map((p) => {
        const k = (seen[p.area] = (seen[p.area] || 0) + 1),
          [x, y] = spot(AREAS[p.area]);
        return `<button class="mp ${p.stage === 'live' && fresh(p) ? 'live' : p.stage}" data-${isEx(p) ? 'ex' : 'sp'}="${p.id}" style="left:${x}%;top:${y}%;--k:${k - 1}" aria-label="${esc(title(p))}, ${isEx(p) ? 'example' : p.stage === 'live' ? 'live' : 'being checked'}">${face(p)}</button>`;
      })
      .join('')}</div>${CREDIT}`;
  },
  WHERE = { docs: 'Papers', search: 'Land search', visit: 'Visit', live: 'Live', failed: 'Did not pass' },
  tile = (p) =>
    `<button class="bc" data-${isEx(p) ? 'ex' : 'sp'}="${p.id}">${p.photos[0] ? `<span class="bt">${pic(p.photos[0], '320px')}</span>` : '<span class="bt"><img class="pl" src="/img/sheet/plan.svg" alt=""></span>'}<span class="bi"><b>${esc(title(p))}</b><span>${p.size.toLocaleString('en-KE')} sq ft, ${ksh(p.rent + p.service)} a month</span></span><span class="bf"><span>${p.id}</span><i class="st ${isEx(p) ? 'ex' : p.stage === 'live' ? (p.off ? 'no' : 'yes') : 'new'}">${isEx(p) ? 'Example' : p.off ? 'Off the site' : WHERE[p.stage]}</i></span></button>`;
const V = {
  now() {
    const s = state(),
      t = todo();
    return `<div class="nowg"><section class="mapc" aria-label="Every space on the map">${mapOf(s.props.concat(shown_()))}<dl class="glassc">${[
      [COLS[3][2]().length, 'live'],
      [s.props.filter((p) => ['docs', 'search', 'visit'].includes(p.stage)).length, 'being checked'],
      [waiting().length, 'to answer'],
    ]
      .filter(([n]) => n)
      .map(([n, t]) => `<div><dd>${n}</dd><dt>${t}</dt></div>`)
      .join('')}</dl></section>
<aside><h2>For you${t.length ? `<small>${t.length}</small>` : ''}</h2>${t.length ? `<div class="card-l">${t.join('')}</div>` : nothing('Nothing waits for you.')}<h2>Happening now</h2><ol class="feed card-l">${feed() || '<li>Quiet so far.</li>'}</ol></aside></div>`;
  },
  spaces() {
    const mine = state().props,
      all = mine.concat(shown_()),
      l = all.filter((p) => !sort || p.type === sort),
      ex = all.some(isEx);
    return `<div class="ohd"><h1>Spaces</h1><a class="round" href="/manage" aria-label="Add a space">${I(A.plus)}</a></div>${ex ? `<p class="exn"><span><b>These are examples.</b> Visitors see the same ones. They leave the site and this page by themselves when your first real space is live.</span><button class="link" data-hide="1">Hide them here</button></p>` : ''}<div class="kinds" role="group" aria-label="Kind">${[
      ['', 'All'],
      ['Office', 'Offices'],
      ['Godown', 'Godowns'],
      ['Shop', 'Shops'],
    ]
      .map(
        ([k, n]) =>
          `<button data-kind="${k}" aria-pressed="${k === sort}">${n}<small>${all.filter((p) => !k || p.type === k).length || ''}</small></button>`,
      )
      .join(
        '',
      )}</div>${l.length ? `<div class="spw"><div class="spg">${l.map(tile).join('')}</div><section class="mapc" aria-label="Where they are">${mapOf(l)}</section></div>` : `${nothing(sort ? 'None of this kind yet.' : 'No spaces yet.')}<p style="margin-top:18px"><a class="btn" href="/manage">Add a space</a>${hidden && !mine.length ? ' <button class="link" data-hide="">Show the examples</button>' : ''}</p>`}`;
  },
  checks() {
    const bad = col('failed');
    return `<h1>Checks</h1><div class="lanes" role="group" aria-label="Step">${COLS.map(([k, n, f]) => `<button data-lane="${k}" aria-pressed="${k === lane}">${n}<small>${f().length}</small></button>`).join('')}</div><div class="board" data-lane-on="${lane}">${COLS.map(
      ([k, n, f]) =>
        `<section data-l="${k}" aria-label="${n}"><h2>${n}<small>${f().length}</small></h2>${f().map(card).join('') || nothing('Nothing here.')}</section>`,
    ).join(
      '',
    )}</div>${bad.length ? `<h2>Did not pass</h2><div class="card-l">${bad.map((p) => row('sp', p.id, thumb(p), what(p.id), esc(p.note || ''))).join('')}</div>` : ''}`;
  },
  viewings() {
    const l = asks('visit'),
      other = [...asks('list'), ...asks('need')],
      a = waiting(),
      b = l.filter((r) => r.status !== 'new'),
      one = (r) =>
        row(
          'req',
          r.id,
          leaf(r),
          `${esc(r.name)}, ${esc(r.company)}`,
          `${r.prop ? what(r.prop) : esc(r.about)}. ${when(r).split(', ').pop()}`,
          `${face1(r.staff)}<i class="st ${r.status}">${P.WORD[r.status]}</i>`,
        );
    return `<h1>Viewings</h1>${a.length ? `<h2>To answer<small>${a.length}</small></h2><div class="card-l">${a.map(one).join('')}</div>` : ''}${b.length ? `<h2>Answered</h2><div class="card-l">${b.map(one).join('')}</div>` : ''}${l.length ? '' : nothing('Nobody has asked yet.')}${other.length ? `<h2>Other requests</h2><div class="card-l">${other.map((r) => row('req', r.id, `<span class="th doc">${I(r.kind === 'list' ? A.build : A.eye)}</span>`, `${esc(r.name)}, ${r.kind === 'list' ? 'has a space' : 'needs a space'}`, esc(about(r)), `<i class="st ${r.status}">${r.status === 'new' ? 'To answer' : 'Answered'}</i>`)).join('')}</div>` : ''}`;
  },
  papers() {
    return `<h1>Papers</h1><h2>Agreements</h2><div class="sheets"><button class="pg new" data-send><span class="mini">${I(A.plus)}</span><span class="ptx"><b>Send an agreement</b><span>Fill in what you agreed. The terms are already set.</span></span></button>${state()
      .deals.map(
        (a) =>
          `<button class="pg ${a.sign ? 'done' : ''}" data-paper="${a.id}"><span class="mini" aria-hidden="true">${page(a)}</span><span class="ptx"><b>${esc(a.name)}</b><span>${what(a.prop)}</span><em>${a.sign ? 'Signed ' + short(a.sign.at) : a.wait ? 'Needs your answer' : 'Waiting since ' + short(a.at)}</em></span></button>`,
      )
      .join('')}</div>`;
  },
  numbers() {
    const n = P.perDay(14, ids()),
      r = asks('visit'),
      find = state().searches || [],
      l = state()
        .props.map((p) => [p, P.sum(P.perDay(14, [p.id]))])
        .filter((x) => x[1])
        .sort((a, b) => b[1] - a[1]),
      top = l[0]?.[1] || 1;
    return `<h1>Numbers</h1>${P.chart(n, 'spaces opened in 14 days')}${P.funnel([
      ['opened', P.sum(n)],
      ['asked to visit', r.length],
      ['came', r.filter((x) => x.status === 'done').length],
    ])}<h2>Most opened</h2><div class="card-l rank">${l.map(([p, k]) => `<button class="row" data-sp="${p.id}">${thumb(p)}<span class="tx"><b>${what(p.id)}</b><i style="--w:${((k / top) * 100).toFixed(0)}%"></i></span><b>${k}</b></button>`).join('')}</div>${find.length ? `<h2>What people search for, 30 days</h2><div class="card-l rank">${find.map((x) => `<div class="row"><span class="tx"><b>${esc([{ Office: 'Offices', Godown: 'Godowns', Shop: 'Shops' }[x.type] || (x.area ? 'Any space' : 'Everything'), x.area].filter(Boolean).join(', '))}</b><i style="--w:${((x.n / find[0].n) * 100).toFixed(0)}%"></i></span><b>${x.n}</b></div>`).join('')}</div>` : ''}<h2>The team</h2><div class="card-l">${STAFF.map(([k, m]) => `<div class="row">${face1(k)}<span class="tx"><b>${esc(m)}</b><span>${state().props.filter((p) => p.staff === k && (p.stage === 'visit' || (p.stage === 'live' && !p.off && !fresh(p)))).length} spaces to check, ${r.filter((x) => x.staff === k && ['new', 'yes'].includes(x.status)).length} viewings to host</span></span></div>`).join('')}</div>`;
  },
};
const line = (l) =>
  `<dl class="facts2">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const assign = (d, x, id, t) => {
  const k = $('input[name=staff]:checked', d)?.value;
  if (!k) {
    toast('Pick who goes first.');
    return false;
  }
  change((s) => {
    x().staff = k;
    happened(s, 'pin', `${staffName(k)} ${t}`, id);
  });
  toast(`${staffName(k)} has it.`);
};
const OPEN = {
  hide(on) {
    hidden = !!on;
    try {
      on ? localStorage.setItem(HIDE, 1) : localStorage.removeItem(HIDE);
    } catch {}
    show(true);
  },
  kind(k) {
    sort = k;
    show(true);
    $(`[data-kind="${k}"]`).focus({ preventScroll: true });
  },
  ex(id) {
    const p = EX.find((x) => x.id === id);
    P.sheet(
      `<div class="s-im">${pic(p.photos[0], '600px')}</div><h2 id="dh">${esc(title(p))}</h2><p class="lead">An example, with a stock photo. Nobody can rent it.</p>${line(
        [
          ['Where', esc(p.area)],
          ['Size', p.size.toLocaleString('en-KE') + ' sq ft'],
          ['Rent a month', ksh(p.rent)],
          ['Service charge', ksh(p.service)],
          ['Power', p.power],
          ['Number', p.id],
        ],
      )}<div class="acts"><a class="btn" href="/${p.id}">See it as a visitor does</a><a class="btn q" href="/manage">Add a real space</a></div>`,
    );
  },
  sp(id) {
    const p = prop(id),
      k = p.stage === 'live' && !p.off && !fresh(p) ? 'visit' : p.stage,
      fail = `<details class="fail"><summary>It did not pass</summary><div class="fields"><label for="why">What was wrong</label><textarea id="why" rows="2" maxlength="200"></textarea>${act('fail', 'Take it off', 1)}</div></details>`,
      body = {
        docs: () =>
          `${papersOf(p)}<h3>Do these match?</h3>${['The ID and the title deed', 'The KRA PIN', 'The company record, if there is one'].map((t, i) => `<label class="check" for="d${i}"><input type="checkbox" id="d${i}">${t}</label>`).join('')}<div class="acts">${act('pass', 'Papers match')}</div>${fail}`,
        search: () =>
          p.approved
            ? `<p class="lead">The owner approved it. Read the result on Ardhisasa.</p><div class="acts">${act('pass', 'Title is clean')}</div>${fail}`
            : `<p class="lead">Waiting for the owner to approve the search on Ardhisasa.</p>`,
        visit: () =>
          `${P.pickStaff(p.staff)}<div class="acts">${act('give', p.staff ? 'Save' : 'Send them')}</div>${fail}`,
        live: () =>
          `${p.checks.visit ? `<p class="lead">Seen ${nice(p.checks.visit)}. Next visit in ${90 - daysSince(p.checks.visit)} days.</p>` : ''}<div class="acts"><a class="btn" href="/${p.id}">See it as a tenant does</a>${act('offer', 'Pass on an offer', 1)}</div>`,
        failed: () =>
          `<p class="lead">${esc(p.note || '')}</p><p>The owner can fix it and send it again.</p>`,
      }[k];
    sheet(
      `${p.photos[0] ? `<div class="s-im">${pic(p.photos[0], '600px')}</div>` : ''}<h2 id="dh">${esc(title(p))}</h2>${k === 'failed' ? '' : P.track(k === 'visit' ? { ...p, stage: 'visit' } : p)}${line(
        [
          ['Size', p.size.toLocaleString('en-KE') + ' sq ft'],
          ['Rent a month', ksh(p.rent)],
          ...(P.sum(P.perDay(14, [p.id])) ? [['Opened, 14 days', P.sum(P.perDay(14, [p.id]))]] : []),
          ['Number', p.id],
          ...(isLive() ? [['Owner', esc(p.who || 'Nobody yet')]] : []),
        ],
      )}${isLive() ? `<p class="two-l">${p.call ? `<a class="link" href="tel:${esc(p.call.replace(/[^\d+]/g, ''))}">Call the owner</a>` : ''}<button class="link" data-act="own" data-stay>${p.owner ? 'Change the owner' : 'Set the owner'}</button><a class="link" href="/manage?space=${p.id}">Edit details and photos</a></p><div id="own" class="fields" hidden></div>` : ''}${p.note && k !== 'failed' ? `<p class="lead">${esc(p.note)}</p>` : ''}${body()}`,
      {
        pass(b, d) {
          if (k === 'docs' && $$('.check input', d).some((c) => !c.checked)) {
            toast('Tick all three first.');
            return false;
          }
          change((s) => {
            p.checks[k] = iso();
            p.stage = k === 'docs' ? 'search' : 'visit';
            p.note = k === 'docs' ? 'Search request sent to the owner.' : 'Ready for a visit.';
            happened(s, 'list', k === 'docs' ? 'Papers match' : 'Land search came back clean', id);
          });
          lane = p.stage;
          toast(k === 'docs' ? 'Next: the land search.' : 'Next: the visit.');
        },
        fail(b, d) {
          const t = $('#why', d).value.trim();
          if (t.length < 4) {
            toast('Say what was wrong. The owner reads this.');
            return false;
          }
          change((s) => {
            p.note = t;
            p.stage = 'failed';
            happened(s, 'list', 'Did not pass', id);
          });
          toast('Taken off. The owner sees why.');
        },
        give: (b, d) => assign(d, () => prop(id), id, 'goes to check'),
        own(b, d) {
          pickOwner(d, id);
        },
        file: (b) => openPaper(b),
        offer(b, d) {
          d.close();
          offerFor(p);
          return false;
        },
      },
    );
  },
  req(id) {
    const r = state().requests.find((x) => x.id === id),
      set = (v, t) => () => {
        change((s) => {
          s.requests.find((x) => x.id === id).status = v;
          happened(s, 'day', `${r.name}: ${P.WORD[v].toLowerCase()}`, r.prop);
        });
        toast(t);
      };
    if (r.kind === 'list' || r.kind === 'need') return other(r, set);
    sheet(
      `<div class="s-top">${leaf(r)}<div><h2 id="dh">${esc(r.name)}</h2><p>${esc(r.company)}</p></div></div>${line(
        [
          ['Space', r.prop ? what(r.prop) : esc(r.about || 'Not one of ours')],
          ['Day', when(r)],
          ['Asked', nice(r.at)],
          ['Now', P.WORD[r.status]],
        ],
      )}${r.phone ? `<p class="two-l"><a class="link" href="tel:${esc(r.phone.replace(/[^\d+]/g, ''))}">Call ${esc(r.phone)}</a></p>` : ''}${['new', 'yes'].includes(r.status) ? P.pickStaff(r.staff) : ''}<div class="acts">${['new', 'yes'].includes(r.status) ? act('give', 'Save who goes') : ''}${r.status === 'new' ? act('yes', 'Confirm the day', 1) : ''}${r.status === 'yes' ? act('done', 'They came', 1) : ''}${['done', 'no', 'missed'].includes(r.status) ? act('new', 'Open again', 1) : ''}</div>`,
      {
        give: (b, d) => assign(d, () => state().requests.find((x) => x.id === id), r.prop, 'hosts a viewing'),
        yes: set('yes', 'Confirmed.'),
        done: set('done', 'Noted.'),
        new: set('new', 'Open again.'),
      },
    );
  },
  paper(id) {
    const a = state().deals.find((x) => x.id === id);
    sheet(
      `<h2 id="dh" class="vh">${esc(a.name)}</h2>${page(a)}<div class="acts foot">${
        a.sign
          ? '<button class="btn" data-act="pdf" data-stay>Download the PDF</button>'
          : a.wait
            ? `${act('agree', 'Agree and send to sign')}${act('undo', 'Say no', 1)}`
            : `<a class="btn" target="_blank" rel="noopener" href="${wa(`A reminder to the owner: the ${a.name.toLowerCase()} for ${prop(a.prop) ? title(prop(a.prop)) : a.prop} is ready to read and sign in your portal.`)}">Remind on WhatsApp</a><button class="btn q" data-act="pdf" data-stay>Download the PDF</button>${act('undo', 'Take it back', 1)}`
      }</div>`,
      {
        async pdf() {
          const l = document.createElement('a');
          l.href = URL.createObjectURL(await pdf(a));
          l.download = `${a.name} ${a.prop}${a.sign ? ' signed' : ''}.pdf`;
          l.click();
          setTimeout(() => URL.revokeObjectURL(l.href), 4000);
        },
        agree() {
          change((s) => {
            s.deals.find((x) => x.id === id).wait = false;
            happened(s, 'paper', 'Halisi agreed to the amendment', a.prop);
          });
          toast('Agreed. The owner signs it now.');
        },
        undo() {
          change((s) => {
            s.deals = s.deals.filter((x) => x.id !== id);
            happened(s, 'paper', `${a.name} ${a.wait ? 'turned down' : 'taken back'}`, a.prop);
          });
          toast(a.wait ? 'Turned down.' : 'Taken back.');
        },
      },
    );
  },
  // the admin fills in what was agreed. The terms are the lawyer's and cannot be touched here
  send() {
    const P0 = state().props.filter((p) => p.stage !== 'failed'),
      start = (id) => make('Listing agreement', id).agreed,
      line = ([k, v] = ['', '']) =>
        `<div class="ln"><input aria-label="What" placeholder="Such as Viewings" maxlength="40" value="${esc(k)}"><input aria-label="Agreed" placeholder="Such as Tuesdays only" maxlength="160" value="${esc(v)}"><button type="button" data-act="off" data-stay aria-label="Remove this line">${I('M6 6l12 12M18 6 6 18')}</button></div>`,
      d = sheet(
        `<h2 id="dh">Send an agreement</h2><div class="fields" style="margin-top:20px"><div class="two"><div><label for="n-k">Paper</label><select id="n-k"><option>Listing agreement</option><option>Lease</option></select></div><div><label for="n-d">Starts</label><input type="date" id="n-d" value="${iso()}"></div></div><div><label for="n-p">Space</label><select id="n-p">${P0.map((p) => `<option value="${p.id}">${esc(title(p))}, ${p.id}</option>`).join('')}</select></div><div><span class="lab">What you agreed</span><div id="n-l">${P0[0] ? start(P0[0].id).map(line).join('') : ''}</div><button type="button" class="link" data-act="more" data-stay>Add a line</button></div><p class="lock">${I('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3')}<span>The terms are the same every time. The lawyer sets them. Now: ${VERSION}.</span></p></div><div class="acts">${act('go', 'Send to the owner')}<button class="btn q" data-act="see" data-stay>See it first</button></div>`,
        {
          more() {
            $('#n-l', d).insertAdjacentHTML('beforeend', line());
            $('#n-l .ln:last-child input', d).focus();
          },
          off: (b) => b.closest('.ln').remove(),
          see() {
            const v = P.sheet(`<h2 id="dh" class="vh">Preview</h2>${page(read())}`);
            v.classList.add('seeit');
          },
          go() {
            const a = read();
            if (!a.prop) {
              toast('There is no space to send it for yet.');
              return false;
            }
            change((s) => {
              s.deals.unshift(a);
              happened(s, 'paper', `${a.name} sent to the owner`, a.prop);
            });
            toast('Sent. It waits in the owner’s portal.');
          },
        },
      ),
      read = () => {
        const name = $('#n-k', d).value,
          id = $('#n-p', d).value;
        return {
          id: uid(),
          prop: id,
          name,
          by: 'Halisi',
          at: iso(),
          sign: null,
          body: make(name, id, {
            from: $('#n-d', d).value,
            agreed: $$('.ln', d)
              .map((l) => $$('input', l).map((x) => x.value.trim()))
              .filter(([k, v]) => k && v),
          }),
        };
      };
    $('#n-p', d).onchange = (e) => ($('#n-l', d).innerHTML = start(e.target.value).map(line).join(''));
  },
};
function offerFor(p) {
  sheet(
    `<h2 id="dh">Pass on an offer</h2><p class="lead">For ${what(p.id)}. The owner says yes or no in their portal.</p><div class="two" style="margin-top:20px"><div><label for="o-r">Rent a month, KSh</label><input id="o-r" inputmode="numeric" value="${p.rent}"></div><div><label for="o-y">Years</label><input id="o-y" inputmode="numeric" value="3"></div></div><div style="margin-top:16px"><label for="o-w">Who offers it</label><select id="o-w"><option value="">Someone else</option>${asks(
      'visit',
    )
      .filter((r) => r.prop === p.id)
      .map((r) => `<option value="${r.id}">${esc(r.name)}, ${esc(r.company)}</option>`)
      .join('')}</select></div><div class="acts">${act('go', 'Send to the owner')}</div>`,
    {
      go(b, d) {
        const r = +$('#o-r', d).value.replace(/\D/g, ''),
          y = +$('#o-y', d).value.replace(/\D/g, '');
        if (r < 1000 || y < 1 || y > 30) {
          toast('Check the rent and the years.');
          return false;
        }
        change((s) => {
          s.offers.unshift({
            id: uid(),
            prop: p.id,
            rent: r,
            years: y,
            status: 'open',
            by: $('#o-w', d).value || null,
          });
          happened(s, 'offer', 'An offer went to the owner', p.id);
        });
        toast('Sent to the owner.');
      },
    },
  );
}
// the papers an owner sent, ready to open beside the three questions
const papersOf = (p) => {
  if (!isLive()) return '';
  const l = state().files.filter((f) => f.owner === p.owner);
  return l.length
    ? `<h3>What the owner sent</h3><div class="card-l">${l.map((f) => `<button class="row" data-act="file" data-stay data-id="${f.id}" data-of="${f.owner}"><span class="th doc">${I(A.paper)}</span><span class="tx"><b>${esc(f.kind)}</b><span>${esc(f.name)}, ${short(f.at)}</span></span>${I(A.go)}</button>`).join('')}</div>`
    : `<p class="lead">${p.owner ? 'The owner has not added any papers yet.' : 'Set the owner first, so they can send their papers.'}</p>`;
};
async function openPaper(b) {
  const f = state().files.find((x) => x.id === b.dataset.id);
  b.disabled = true;
  try {
    const l = document.createElement('a');
    l.href = URL.createObjectURL(await getFile(f.id, f.owner));
    l.download = f.name;
    l.click();
    setTimeout(() => URL.revokeObjectURL(l.href), 60000);
  } catch (x) {
    toast('We could not open it. ' + x.message);
  }
  b.disabled = false;
}
function pickOwner(d, id) {
  const box = $('#own', d),
    p = prop(id);
  box.hidden = false;
  box.innerHTML = `<div><label for="ow">Owner</label><select id="ow"><option value="">Nobody</option>${state()
    .people.map(
      (o) =>
        `<option value="${o.id}" ${o.id === p.owner ? 'selected' : ''}>${esc(o.name || o.email || o.phone)}</option>`,
    )
    .join('')}</select></div><p class="hint">Not in the list? Add them under People first.</p>`;
  $('#ow', box).focus();
  $('#ow', box).onchange = async (e) => {
    try {
      await patch('space_work', 'space_id', id, { owner_id: e.target.value || null });
      toast('Saved.');
      d.close();
      refresh(true);
    } catch (x) {
      toast('Not saved. ' + x.message);
    }
  };
}
// somebody wants to list a space, or is looking for one
function other(r, set) {
  const m = r.more || {},
    list = r.kind === 'list';
  sheet(
    `<h2 id="dh">${esc(r.name)}</h2><p class="lead">${list ? 'Has a space to list.' : 'Is looking for a space.'}</p>${line(
      [
        ['Kind', m.type],
        [list ? 'Where' : 'Where they want it', m.area],
        ['Size', m.size && Number(m.size).toLocaleString('en-KE') + ' sq ft'],
        ['Rent a month', m.rent && ksh(m.rent)],
        ['Most they pay', m.max && ksh(m.max)],
        ['Power', m.power],
        ['Must have', m.need],
        ['Photos to send', m.photos],
        ['Asked', nice(r.at)],
      ]
        .filter((x) => x[1])
        .map(([a, b]) => [a, esc(b)]),
    )}<p class="two-l"><a class="link" href="tel:${esc(r.phone.replace(/[^\d+]/g, ''))}">Call ${esc(r.phone)}</a><a class="link" target="_blank" rel="noopener" href="https://wa.me/${esc(r.phone.replace(/\D/g, ''))}">WhatsApp</a></p><div class="acts">${list && !r.prop ? '<button class="btn" data-act="take" data-stay>Add this space</button>' : ''}${r.status === 'new' ? act('done', 'Answered', list && !r.prop) : act('new', 'Open again', 1)}</div>`,
    {
      done: set('done', 'Noted.'),
      new: set('new', 'Open again.'),
      async take(b, d) {
        b.disabled = true;
        try {
          await settled();
          await call('take_listing', { req: r.id });
          d.close();
          lane = 'docs';
          await refresh(true);
          toast('Added. It waits under Checks, Papers. Now send the owner their link under People.');
        } catch (x) {
          b.disabled = false;
          toast('Not added. ' + x.message);
        }
      },
    },
  );
}
// ---------- people: owners and the team, and the private link each one gets ----------
const PAGE = { owner: '/owner', admin: '/admin', team: '/team' };
V.people = () => {
  const s = state(),
    one = (kind, x, id) =>
      row(
        'who',
        `${kind}:${id}`,
        `<span class="who1">${esc((x.name || x.email || '?').trim()[0].toUpperCase())}</span>`,
        esc(x.name || x.email || x.phone),
        esc([x.name && shown(x.email), x.phone].filter(Boolean).join(', ') || 'No name to sign in with yet'),
        `<i class="st ${x.in ? 'yes' : 'new'}">${x.in ? 'Can sign in' : 'No sign-in yet'}</i>`,
      );
  return `<h1>People</h1><h2>Owners</h2>${s.people?.length ? `<div class="card-l">${s.people.map((o) => one('owner', o, o.id)).join('')}</div>` : nothing('No owners yet.')}<button class="btn s" data-who="owner:">Add an owner</button><h2>The team</h2><div class="card-l">${(s.crew?.length ? s.crew : STAFF.map(([, n]) => ({ name: n, in: true }))).map((x) => one(x.role || 'team', x, x.email)).join('')}</div><button class="btn s" data-who="team:">Add someone</button>`;
};
// a password that is easy to read out on the phone and hard to guess
const WORDS =
  'acacia amber anchor apple baobab basket beacon bridge candle canvas cedar cinema clover cobalt copper coral cotton desert dhow drum eagle ember engine falcon fern ferry fossil galaxy garden ginger granite guitar hammer harbour harvest hazel hibiscus honey indigo island ivory jacaranda jasmine jungle kettle kite ladder lagoon lantern lemon lion maple marble market matatu meadow mango mirror monsoon mosaic mountain nutmeg oasis ocean olive orange orchid palm papaya pebble pepper pilot planet pocket prairie quartz rhino ribbon river rocket saffron sail savanna silver simba spice station summer sunset tamarind teal temple thunder timber tulip turtle valley velvet violet volcano walnut willow window winter zebra zenith'.split(
    ' ',
  );
const pick1 = (n) => {
  // every number is as likely as the next
  const top = 2 ** 32 - (2 ** 32 % n),
    a = new Uint32Array(1);
  do crypto.getRandomValues(a);
  while (a[0] >= top);
  return a[0] % n;
};
const easy = () => [...Array(4)].map(() => WORDS[pick1(WORDS.length)]).join('-') + '-' + (10 + pick1(90));
OPEN.who = (key) => {
  if (!isLive()) return toast('In the sample there are no real people to add.');
  const [kind, id] = key.split(/:(.*)/),
    owner = kind === 'owner',
    x = (owner ? state().people.find((o) => o.id === id) : state().crew.find((c) => c.email === id)) || {},
    self = !owner && x.email === me.email,
    d = sheet(
      `<h2 id="dh">${esc(x.name || shown(x.email) || (owner ? 'Add an owner' : 'Add someone to the team'))}</h2><form class="fields" id="wf" novalidate><div><label for="w-n">Name</label><input id="w-n" autocomplete="off" maxlength="80" value="${esc(x.name || '')}"></div><div><label for="w-e">Email or username</label><input id="w-e" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="grace.njeri" value="${esc(shown(x.email))}" ${!owner && id ? 'readonly' : ''}></div>${
        owner
          ? `<div><label for="w-p">Phone</label><input id="w-p" type="tel" autocomplete="off" placeholder="07.." maxlength="30" value="${esc(x.phone || '')}" ${id && x.phone ? 'readonly' : ''}></div>`
          : self
            ? ''
            : `<div><label for="w-r">What they do</label><select id="w-r"><option value="team">Visits spaces</option><option value="admin" ${x.role === 'admin' ? 'selected' : ''}>Runs everything, like you</option></select></div>`
      }${
        self
          ? '<p class="hint">Change your own password at the foot of any page.</p>'
          : `<div><span class="lab" id="w-h">${x.in ? 'A new way in' : 'How they get in'}</span><div class="ways" role="radiogroup" aria-labelledby="w-h"><label><input type="radio" name="way" value="pass" checked>You set a password<span>You give it to them. They can change it.</span></label><label><input type="radio" name="way" value="link">They choose their own<span>You send a private link that works once.</span></label></div></div><div id="w-pb"><label for="w-pw">Password</label><input id="w-pw" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="72" value="${easy()}"></div><p class="bad" role="alert" hidden></p><button class="btn">${id ? 'Save' : 'Add them'}</button>`
      }${id && !owner && !self ? '<button type="button" class="link" id="w-x">Take them off the team</button>' : ''}</form><div id="w-l" hidden></div>`,
    ),
    say = (t) => {
      $('.bad', d).textContent = t;
      $('.bad', d).hidden = !t;
    },
    way = () => $('[name=way]:checked', d).value;
  $('#wf', d).onchange = (e) => {
    if (e.target.name === 'way') $('#w-pb', d).hidden = way() === 'link';
  };
  // a new person's username is offered from their name, until you write your own
  if (!x.email && !self) {
    let own = false;
    $('#w-e', d).oninput = () => (own = true);
    $('#w-n', d).oninput = (e) => {
      if (!own)
        $('#w-e', d).value = e.target.value
          .toLowerCase()
          .normalize('NFD')
          .replace(/[^a-z0-9 ]/g, '')
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .join('.');
    };
  }
  if ($('#w-x', d))
    $('#w-x', d).onclick = async (e) => {
      if (!e.target.dataset.sure) {
        e.target.dataset.sure = 1;
        return (e.target.textContent = 'Take them off for good?');
      }
      try {
        await call('remove_staff', { email: x.email });
        d.close();
        await refresh(true);
        toast('Taken off. They cannot open anything now.');
      } catch (y) {
        say(y.message);
      }
    };
  $('#wf', d).onsubmit = async (e) => {
    e.preventDefault();
    if (self) return;
    const typed = $('#w-e', d).value,
      email = toMail(typed),
      name = $('#w-n', d).value.trim(),
      phone = $('#w-p', d)?.value.trim() || '',
      role = owner ? 'owner' : $('#w-r', d).value,
      pass = way() === 'pass' ? $('#w-pw', d).value.trim() : '',
      b = $('#wf > .btn', d),
      taken =
        email !== x.email && [...state().people, ...state().crew].some((o) => o.email === email)
          ? 'Somebody already has that name. Pick another.'
          : '',
      bad =
        name.length < 2
          ? 'Please write their name.'
          : wrongName(typed) ||
            taken ||
            (phone && !x.phone && !phoneOk(phone)
              ? 'The phone should look like 0712 345 678.'
              : way() === 'pass' && pass.length < 10
                ? 'The password needs 10 letters or more.'
                : '');
    say(bad);
    if (bad) return;
    b.disabled = true;
    try {
      const token = await call('invite', { kind: role, email, name, phone, owner: owner && id ? id : null }),
        link = pass ? `${location.origin}/login` : `${location.origin}${PAGE[role]}#join-${token}`,
        user = shown(email),
        tel = (x.phone || phone).replace(/\D/g, '').replace(/^0/, '254'),
        first = name.split(' ')[0];
      if (pass) await join(token, pass);
      const text = pass
        ? `Hello ${first}, you can now sign in to Halisi.\n\n${link}\nUsername: ${user}\nPassword: ${pass}\n\nPlease change the password after you sign in.`
        : `Hello ${first}, this is your private link to Halisi. Open it and choose a password. It works once, for 7 days: ${link}`;
      $('#wf', d).hidden = true;
      $('#w-l', d).hidden = false;
      $('#dh', d).textContent = pass ? `${first} can sign in now` : `A link for ${first}`;
      $('#w-l', d).innerHTML = pass
        ? `<dl class="pass"><div><dt>Where</dt><dd id="w-u">${esc(link.replace('https://', ''))}</dd></div><div><dt>Username</dt><dd>${esc(user)}</dd></div><div><dt>Password</dt><dd id="w-ps">${esc(pass)}</dd></div></dl><p class="hint">Send it now. For safety we do not keep the password where anybody can read it, so it is not shown again.</p><div class="acts"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(text)}">Send on WhatsApp</a><button class="btn q" id="w-c">Copy</button></div>`
        : `<p class="lead">Only for ${esc(name)}. It works once, for 7 days.</p><div class="fields"><input id="w-u" readonly aria-label="The link" value="${esc(link)}"></div><div class="acts"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(text)}">Send on WhatsApp</a><button class="btn q" id="w-c">Copy the link</button></div>`;
      $('#w-c', d).onclick = async () => {
        try {
          await navigator.clipboard.writeText(pass ? text : link);
          toast('Copied.');
        } catch {
          toast('Press and hold to copy it.');
        }
      };
      // the list behind the sheet is renewed once the sheet is closed
      d.addEventListener('close', () => refresh(true));
    } catch (y) {
      b.disabled = false;
      say(y.message);
    }
  };
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('#o:not(.gate) button');
  if (!b) return;
  if (b.dataset.lane) {
    lane = b.dataset.lane;
    show(true);
    return $(`[data-lane="${lane}"]`).focus();
  }
  b.focus({ preventScroll: true });
  for (const k of Object.keys(OPEN)) if (k in b.dataset) return OPEN[k](b.dataset[k]);
});
await enter('admin');
if (sample) freeze();
const show = P.portal({
  name: 'Admin',
  tabs: {
    now: ['Now', A.pin, V.now],
    spaces: ['Spaces', A.build, V.spaces],
    checks: ['Checks', A.list, V.checks],
    viewings: ['Viewings', A.day, V.viewings],
    papers: ['Papers', A.paper, V.papers],
    numbers: ['Numbers', A.bars, V.numbers, () => P.plot(P.perDay(14, ids()))],
    people: ['People', A.people, V.people],
  },
  dots: () => ({
    now: asks('list')
      .concat(asks('need'))
      .some((r) => r.status === 'new'),
    papers: state().deals.some((a) => a.wait),
    checks: col('docs').length,
    viewings: waiting().length,
  }),
  ask: `<a class="help" href="/team${sample ? '?sample' : ''}" aria-label="Open the team portal">${I('M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500')}<span>Team portal</span></a>`,
  sample: foot('Sample data on this device only.'),
});
show();
onRefresh(show);
// what happens in another tab shows here by itself
if (sample) addEventListener('storage', () => setTimeout(() => !$('dialog') && show(true), 60));
