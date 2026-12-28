// The admin portal: everything that is happening, in one place.
// Now (map and live list), checks, viewings, papers, numbers.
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
} from './store.js';
import { $, $$, esc, toast, wa } from './ui.js';
import { pic, title } from './card.js';
import { spot, MAP, CREDIT, face } from './map.js';
import { page, pdf, make, freeze } from './paper.js';
import { VERSION } from './terms.js';
import * as P from './portal.js';
const { A, I, row, act, what, thumb, leaf, when, nothing, face1, staffName } = P;
const ids = () => state().props.map((p) => p.id),
  col = (k) => state().props.filter((p) => p.stage === k),
  due = () => state().props.filter((p) => p.stage === 'live' && !p.off && !fresh(p)),
  waiting = () => state().requests.filter((r) => r.status === 'new');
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
  ...waiting().map((r) => row('req', r.id, leaf(r), `${esc(r.name)} wants to visit`, what(r.prop))),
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
let lane = 'docs';
const V = {
  now() {
    const s = state(),
      t = todo(),
      seen = {};
    return `<div class="nowg"><section class="mapc" aria-label="Every space on the map"><div class="mapin">${MAP}${s.props
      .map((p) => {
        // spaces in the same area stand side by side
        const k = (seen[p.area] = (seen[p.area] || 0) + 1),
          [x, y] = spot(AREAS[p.area]);
        return `<button class="mp ${p.stage === 'live' && fresh(p) ? 'live' : p.stage}" data-sp="${p.id}" style="left:${x}%;top:${y}%;--k:${k - 1}" aria-label="${what(p.id)}, ${p.stage === 'live' ? 'live' : 'being checked'}">${face(p)}</button>`;
      })
      .join(
        '',
      )}</div>${CREDIT}<dl class="glassc"><div><dd>${COLS[3][2]().length}</dd><dt>live</dt></div><div><dd>${s.props.filter((p) => ['docs', 'search', 'visit'].includes(p.stage)).length}</dd><dt>being checked</dt></div><div><dd>${waiting().length}</dd><dt>to answer</dt></div></dl></section>
<aside><h2>For you${t.length ? `<small>${t.length}</small>` : ''}</h2>${t.length ? `<div class="card-l">${t.join('')}</div>` : nothing('Nothing waits for you.')}<h2>Happening now</h2><ol class="feed card-l">${feed() || '<li>Quiet so far.</li>'}</ol></aside></div>`;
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
    const l = state().requests,
      a = waiting(),
      b = l.filter((r) => r.status !== 'new'),
      one = (r) =>
        row(
          'req',
          r.id,
          leaf(r),
          `${esc(r.name)}, ${esc(r.company)}`,
          `${what(r.prop)}. ${when(r).split(', ').pop()}`,
          `${face1(r.staff)}<i class="st ${r.status}">${P.WORD[r.status]}</i>`,
        );
    return `<h1>Viewings</h1>${a.length ? `<h2>To answer<small>${a.length}</small></h2><div class="card-l">${a.map(one).join('')}</div>` : ''}${b.length ? `<h2>Answered</h2><div class="card-l">${b.map(one).join('')}</div>` : ''}${l.length ? '' : nothing('Nobody has asked yet.')}`;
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
      r = state().requests,
      l = state()
        .props.map((p) => [p, P.sum(P.perDay(14, [p.id]))])
        .filter((x) => x[1])
        .sort((a, b) => b[1] - a[1]),
      top = l[0]?.[1] || 1;
    return `<h1>Numbers</h1>${P.chart(n, 'spaces opened in 14 days')}${P.funnel([
      ['opened', P.sum(n)],
      ['asked to visit', r.length],
      ['came', r.filter((x) => x.status === 'done').length],
    ])}<h2>Most opened</h2><div class="card-l rank">${l.map(([p, k]) => `<button class="row" data-sp="${p.id}">${thumb(p)}<span class="tx"><b>${what(p.id)}</b><i style="--w:${((k / top) * 100).toFixed(0)}%"></i></span><b>${k}</b></button>`).join('')}</div><h2>The team</h2><div class="card-l">${STAFF.map(([k, m]) => `<div class="row">${face1(k)}<span class="tx"><b>${esc(m)}</b><span>${state().props.filter((p) => p.staff === k && (p.stage === 'visit' || (p.stage === 'live' && !p.off && !fresh(p)))).length} spaces to check, ${r.filter((x) => x.staff === k && ['new', 'yes'].includes(x.status)).length} viewings to host</span></span></div>`).join('')}</div>`;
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
  sp(id) {
    const p = prop(id),
      k = p.stage === 'live' && !p.off && !fresh(p) ? 'visit' : p.stage,
      fail = `<details class="fail"><summary>It did not pass</summary><div class="fields"><label for="why">What was wrong</label><textarea id="why" rows="2" maxlength="200"></textarea>${act('fail', 'Take it off', 1)}</div></details>`,
      body = {
        docs: () =>
          `<h3>Do these match?</h3>${['The ID and the title deed', 'The KRA PIN', 'The company record, if there is one'].map((t, i) => `<label class="check" for="d${i}"><input type="checkbox" id="d${i}">${t}</label>`).join('')}<div class="acts">${act('pass', 'Papers match')}</div>${fail}`,
        search: () =>
          p.approved
            ? `<p class="lead">The owner approved it. Read the result on Ardhisasa.</p><div class="acts">${act('pass', 'Title is clean')}</div>${fail}`
            : `<p class="lead">Waiting for the owner to approve the search on Ardhisasa.</p>`,
        visit: () =>
          `${P.pickStaff(p.staff)}<div class="acts">${act('give', p.staff ? 'Save' : 'Send them')}</div>${fail}`,
        live: () =>
          `${p.checks.visit ? `<p class="lead">Seen ${nice(p.checks.visit)}. Next visit in ${90 - daysSince(p.checks.visit)} days.</p>` : ''}<div class="acts"><a class="btn" href="/#space-${p.id}">See it as a tenant does</a>${act('offer', 'Pass on an offer', 1)}</div>`,
        failed: () =>
          `<p class="lead">${esc(p.note || '')}</p><p>The owner can fix it and send it again.</p>`,
      }[k];
    sheet(
      `${p.photos[0] ? `<div class="s-im">${pic(p.photos[0], '600px')}</div>` : ''}<h2 id="dh">${esc(title(p))}</h2>${k === 'failed' ? '' : P.track(k === 'visit' ? { ...p, stage: 'visit' } : p)}${line(
        [
          ['Size', p.size.toLocaleString('en-KE') + ' sq ft'],
          ['Rent a month', ksh(p.rent)],
          ['Opened, 14 days', P.sum(P.perDay(14, [p.id]))],
          ['Number', p.id],
        ],
      )}${p.note && k !== 'failed' ? `<p class="lead">${esc(p.note)}</p>` : ''}${body()}`,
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
        give: (b, d) => assign(d, () => p, id, 'goes to check'),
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
          r.status = v;
          happened(s, 'day', `${r.name}: ${P.WORD[v].toLowerCase()}`, r.prop);
        });
        toast(t);
      };
    sheet(
      `<div class="s-top">${leaf(r)}<div><h2 id="dh">${esc(r.name)}</h2><p>${esc(r.company)}</p></div></div>${line(
        [
          ['Space', what(r.prop)],
          ['Day', when(r)],
          ['Asked', nice(r.at)],
          ['Now', P.WORD[r.status]],
        ],
      )}${r.phone ? `<p class="two-l"><a class="link" href="tel:${esc(r.phone.replace(/[^\d+]/g, ''))}">Call ${esc(r.phone)}</a></p>` : ''}${['new', 'yes'].includes(r.status) ? P.pickStaff(r.staff) : ''}<div class="acts">${['new', 'yes'].includes(r.status) ? act('give', 'Save who goes') : ''}${r.status === 'new' ? act('yes', 'Confirm the day', 1) : ''}${r.status === 'yes' ? act('done', 'They came', 1) : ''}${['done', 'no', 'missed'].includes(r.status) ? act('new', 'Open again', 1) : ''}</div>`,
      {
        give: (b, d) => assign(d, () => r, r.prop, 'hosts a viewing'),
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
          id: 'a' + Date.now(),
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
    `<h2 id="dh">Pass on an offer</h2><p class="lead">For ${what(p.id)}. The owner says yes or no in their portal.</p><div class="two" style="margin-top:20px"><div><label for="o-r">Rent a month, KSh</label><input id="o-r" inputmode="numeric" value="${p.rent}"></div><div><label for="o-y">Years</label><input id="o-y" inputmode="numeric" value="3"></div></div><div class="acts">${act('go', 'Send to the owner')}</div>`,
    {
      go(b, d) {
        const r = +$('#o-r', d).value.replace(/\D/g, ''),
          y = +$('#o-y', d).value.replace(/\D/g, '');
        if (r < 1000 || y < 1 || y > 30) {
          toast('Check the rent and the years.');
          return false;
        }
        change((s) => {
          s.offer = { prop: p.id, rent: r, years: y, status: 'open' };
          happened(s, 'offer', 'An offer went to the owner', p.id);
        });
        toast('Sent to the owner.');
      },
    },
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('#o button');
  if (!b) return;
  if (b.dataset.lane) {
    lane = b.dataset.lane;
    show(true);
    return $(`[data-lane="${lane}"]`).focus();
  }
  b.focus({ preventScroll: true });
  for (const k of Object.keys(OPEN)) if (k in b.dataset) return OPEN[k](b.dataset[k]);
});
freeze();
const show = P.portal({
  name: 'Admin',
  tabs: {
    now: ['Now', A.pin, V.now],
    checks: ['Checks', A.list, V.checks],
    viewings: ['Viewings', A.day, V.viewings],
    papers: ['Papers', A.paper, V.papers],
    numbers: ['Numbers', A.bars, V.numbers, () => P.plot(P.perDay(14, ids()))],
  },
  dots: () => ({
    papers: state().deals.some((a) => a.wait),
    checks: col('docs').length,
    viewings: waiting().length,
  }),
  ask: `<a class="help" href="/team" aria-label="Open the team portal">${I('M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.800 3 5.500')}<span>Team portal</span></a>`,
  sample:
    'Sample data on this device only. When accounts are set up, admins will sign in here and see every device.',
});
show();
// what happens in another tab shows here by itself
addEventListener('storage', () => setTimeout(() => !$('dialog') && show(true), 60));
