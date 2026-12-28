// The owner portal: today, spaces, viewings, papers (agreements and files) and numbers.
import { state, change, prop, fresh, ksh, short, nice, iso, happened } from './store.js';
import { $, esc, toast } from './ui.js';
import { pic, none, title } from './card.js';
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
  const s = state(),
    o = prop(s.offer.prop);
  return [
    s.offer.status === 'open' && o?.stage === 'live'
      ? row('offer', 'open', thumb(o), `Offer: ${ksh(s.offer.rent)} a month`, what(o.id))
      : '',
    ...s.deals
      .filter((a) => !a.sign)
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
    return `<h1>Good ${part()}.</h1>${
      p
        ? `<a class="hero" href="#numbers">${p.photos[0] ? pic(p.photos[0], '(max-width:820px) 100vw,1000px', true) : ''}<span class="over"><span><i>${fresh(p) ? 'Live now' : 'Being checked'}</i><b>${esc(title(p))}</b></span><span class="wk"><em>${sum(w)}</em>opened this week${spark(w)}</span></span></a>`
        : nothing('No spaces yet. Add your first one.')
    }<h2>${j.length ? 'Next for you' : 'Nothing waits for you today'}${j.length ? `<small>${j.length}</small>` : ''}</h2>${j.length ? `<div class="card-l">${j.join('')}</div>` : ''}`;
  },
  spaces() {
    return `<div class="ohd"><h1>Spaces</h1><a class="round" href="/#list" aria-label="Add a space">${I(A.plus)}</a></div><div class="sps">${mine()
      .map((p) => {
        const o = state().offer;
        return `<article class="sp"><a class="im" ${fresh(p) ? `href="/#space-${p.id}" aria-label="See ${esc(title(p))} as a tenant does"` : ''}>${p.photos[0] ? pic(p.photos[0], '(max-width:820px) 92vw,520px') : `<span class="nop">${none}</span>`}<i class="${p.stage}">${fresh(p) ? 'Live' : p.stage === 'failed' ? 'Did not pass' : 'Being checked'}</i></a><div class="in"><h2>${esc(title(p))}</h2><p>${p.size.toLocaleString('en-KE')} sq ft, ${ksh(p.rent)} a month</p>${
          p.stage === 'failed'
            ? `<p class="why">${esc(p.note || '')}</p><button class="btn s" data-again="${p.id}">Send again</button>`
            : track(p)
        }${p.stage === 'search' && !p.approved ? `<button class="btn s" data-land="${p.id}">Approve the land search</button>` : ''}${
          o.prop === p.id && p.stage === 'live'
            ? o.status === 'open'
              ? `<button class="btn s" data-offer="open">See the offer</button>`
              : `<p class="why">${o.status === 'accepted' ? 'Offer accepted. The lease comes next.' : 'Offer declined. Open to others.'} <button class="link" data-undo>Undo</button></p>`
            : ''
        }</div></article>`;
      })
      .join('')}</div>`;
  },
  viewings() {
    const l = asks(),
      a = l.filter((r) => r.status === 'new'),
      b = l.filter((r) => r.status !== 'new');
    return `<h1>Viewings</h1>${a.length ? `<h2>Waiting for you<small>${a.length}</small></h2><div class="card-l">${a.map(viewing).join('')}</div>` : ''}${b.length ? `<h2>Answered</h2><div class="card-l">${b.map(viewing).join('')}</div>` : ''}${l.length ? '' : nothing('Nobody has asked yet. Requests show here with a name and a day.')}`;
  },
  papers() {
    const s = state(),
      kinds = KINDS.map((k) => [k, s.files.filter((f) => f.kind === k)]);
    return `<h1>Papers</h1><h2>Agreements</h2><div class="sheets">${
      s.deals
        .map(
          (a) =>
            `<button class="pg ${a.sign ? 'done' : ''}" data-read="${a.id}"><span class="mini" aria-hidden="true"><i></i><i></i><i></i><i></i>${a.sign ? '<svg viewBox="0 0 90 30"><path d="M4 21c9-17 15-17 12-3s8 2 13-6 6 12 13 5 8-9 14-2 14 3 26-6" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>' : '<u></u>'}</span><b>${esc(a.name)}</b><span>${what(a.prop)}</span><em>${a.sign ? 'You signed ' + short(a.sign.at) : 'Read and sign'}</em></button>`,
        )
        .join('') || nothing('No agreements yet.')
    }</div><h2>Your files</h2><div class="slots">${kinds
      .map(
        ([k, l]) =>
          `<div class="slot ${l.length ? 'has' : ''}"><label><span class="ic">${I(l.length ? A.tick : A.plus)}</span><b>${k}</b><span>${l.length ? 'Add another' : 'Add'}</span><input type="file" data-kind="${esc(k)}" accept="application/pdf,image/*" multiple></label>${l.map((f) => `<button data-file="${f.id}">${esc(f.name)}</button>`).join('')}</div>`,
      )
      .join('')}</div><p class="hint">PDF or photo, up to 15 MB each.</p>`;
  },
  numbers() {
    const n = perDay(14, ids()),
      r = asks();
    return `<h1>Numbers</h1>${chart(n, 'times opened in 14 days')}${funnel([
      ['opened it', sum(n)],
      ['asked to visit', r.length],
      ['visits confirmed', r.filter((x) => x.status === 'yes' || x.status === 'done').length],
    ])}
<h2>Each space</h2><div class="card-l">${mine()
      .map((p) => {
        const l = perDay(14, [p.id]);
        return `<div class="row">${thumb(p)}<span class="tx"><b>${esc(title(p))}</b><span>${sum(l)} opened, ${r.filter((x) => x.prop === p.id).length} asked to visit</span></span>${sum(l) ? spark(l) : ''}</div>`;
      })
      .join('')}</div>`;
  },
};
const OPEN = {
  offer() {
    const o = state().offer,
      p = prop(o.prop),
      set = (v, t) => () => {
        change((s) => {
          s.offer.status = v;
          happened(s, 'offer', `Owner ${v} an offer`, o.prop);
        });
        toast(t);
      };
    sheet(
      `<div class="s-im">${p.photos[0] ? pic(p.photos[0], '600px') : ''}</div><h2 id="dh">${ksh(o.rent)} a month</h2><p class="lead">A logistics company offers this for ${what(p.id)}, for ${o.years} years.</p><p>Nothing is fixed until you both sign a lease. Have your advocate read it first.</p><div class="acts">${act('yes', 'Accept')}${act('no', 'Decline', 1)}</div>`,
      {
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
    sheet(
      `<div class="s-top">${leaf(r)}<div><h2 id="dh">${esc(r.name)}</h2><p>${esc(r.company)}</p></div></div><dl class="facts2"><div><dt>Space</dt><dd>${what(r.prop)}</dd></div><div><dt>Day</dt><dd>${when(r)}</dd></div><div><dt>Asked</dt><dd>${nice(r.at)}</dd></div><div><dt>Now</dt><dd>${WORD[r.status]}</dd></div></dl><div class="acts">${
        r.status === 'new'
          ? act('yes', 'Confirm this day') + act('no', 'Not that day', 1)
          : r.status === 'done'
            ? ''
            : act('new', 'Change my answer', 1)
      }</div>`,
      {
        yes: set('yes', 'Confirmed.'),
        no: set('no', 'Declined. We ask them for another day.'),
        new: set('new', 'Open again.'),
      },
    );
  },
  file(id) {
    const f = state().files.find((x) => x.id === id);
    sheet(
      `<h2 id="dh">${esc(f.kind)}</h2><p class="lead">${esc(f.name)}</p><p>${f.sample ? 'A sample, so there is no file to open.' : kb(f.size) + ', added ' + nice(f.at)}</p><div class="acts">${f.sample ? '' : '<button class="btn" data-act="get" data-stay>Download</button>'}<button class="btn q" data-act="del" data-stay>Remove</button></div>`,
      {
        async get() {
          const b = await getFile(id).catch(() => null);
          if (!b) return toast('That file is no longer on this device.');
          const a = document.createElement('a');
          a.href = URL.createObjectURL(b);
          a.download = f.name;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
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
  },
  read,
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('#o')) return;
  const b = e.target.closest('button');
  if (!b) return;
  b.focus();
  for (const k of Object.keys(OPEN)) if (k in b.dataset) return OPEN[k](b.dataset[k]);
  if ('undo' in b.dataset) change((s) => (s.offer.status = 'open'));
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
        const id = 'f' + Date.now() + ok;
        await putFile(id, f);
        change((s) => s.files.unshift({ id, kind, name: f.name.slice(0, 120), size: f.size, at: iso() }));
        ok++;
      } catch {
        bad = 'This browser has no room for that file.';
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
      `<h2 id="dh">${esc(a.name)}</h2><p class="wm">Sample, not a contract</p><dl class="facts2"><div><dt>Space</dt><dd>${what(a.prop)}</dd></div><div><dt>Size</dt><dd>${p ? p.size.toLocaleString('en-KE') + ' sq ft' : '-'}</dd></div><div><dt>Between</dt><dd>You and Halisi</dd></div><div><dt>Sent</dt><dd>${nice(a.at)}</dd></div></dl><div class="terms"><p>The full agreement goes here: what each side does, how long it lasts, and how either side can end it. It holds only what you and Halisi have agreed.</p><p>Show it to your own advocate before you sign.</p></div>${
        a.sign
          ? `<div class="signed">${a.sign.img ? `<img src="${a.sign.img}" alt="Signature of ${esc(a.sign.name)}">` : ''}<b>${esc(a.sign.name)}</b><span>Signed ${nice(a.sign.at)}</span></div><div class="acts"><button class="btn" data-act="print" data-stay>Print or save as PDF</button></div>`
          : `<form class="fields" novalidate><div><label for="s-name">Your full name</label><input id="s-name" autocomplete="name" maxlength="80"></div><div><span class="lab" id="pl">Sign with your finger or mouse</span><div class="pad"><canvas aria-labelledby="pl" tabindex="0"></canvas><button type="button" class="link" data-act="clear" data-stay>Clear</button></div></div><label class="check" for="s-ok"><input type="checkbox" id="s-ok">I have read it and I agree to sign it here</label><p id="s-err" role="alert" hidden></p><button class="btn">Sign</button></form>`
      }`,
      {
        print: () => print(),
        clear() {
          g.clearRect(0, 0, c.clientWidth, c.clientHeight);
          drawn = 0;
        },
      },
    );
  const c = $('canvas', d);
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
      last = q;
    };
    c.onpointerup = c.onpointercancel = () => (last = null);
  }
  const f = $('form', d);
  if (f)
    f.onsubmit = (e) => {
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
      change((s) => {
        s.deals.find((x) => x.id === id).sign = { name, at: iso(), img: c.toDataURL('image/png') };
        happened(s, 'sign', `${name} signed the ${a.name.toLowerCase()}`, a.prop);
      });
      d.close();
      show(true);
      toast('Signed. A copy stays in Papers.');
    };
}
const show = portal({
  tabs: {
    today: ['Today', A.home, V.today],
    spaces: ['Spaces', A.build, V.spaces],
    viewings: ['Viewings', A.day, V.viewings],
    papers: ['Papers', A.paper, V.papers],
    numbers: ['Numbers', A.bars, V.numbers, () => plot(perDay(14, ids()))],
  },
  dots: () => ({
    viewings: asks().some((r) => r.status === 'new'),
    papers: state().deals.some((a) => !a.sign),
  }),
  ask: help('Hello Halisi, I am an owner and I have a question.'),
  sample:
    'Sample portal with sample figures. Everything stays on this device. Owners will sign in here once accounts are set up.',
});
show();
