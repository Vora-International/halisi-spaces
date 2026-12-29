// A portal somebody signed in to: the door, their data, and every change sent to the database.
// Add ?sample to a portal's address to see it with sample data and no sign-in.
import { inPortal, isLive, setStaff, state, useRemote } from './store.js';
import {
  call,
  insert,
  join,
  patch,
  putPhoto,
  PHOTOS,
  remove,
  signedIn,
  signIn,
  signOut,
  smallOf,
  whoami,
} from './db.js';
import { shape } from './real.js';
import { shrink, sendPhoto } from './photo.js';
import { $, esc, stacked, toast, wa } from './ui.js';
export const sample = new URLSearchParams(location.search).has('sample');
export let me = null;
const PAGE = { owner: '/owner', admin: '/admin', team: '/team' };
let kind = '',
  redraw = () => {},
  chain = Promise.resolve(),
  waiting = 0;

// ---------- the door ----------
const frame = (html) => {
  $('#ohead').innerHTML = `<a href="/" aria-label="Halisi Spaces, home">${stacked(38)}</a>`;
  const o = $('#o');
  o.className = 'gate';
  o.innerHTML = html;
  return o;
};
const busy = (b, t) => {
  b.dataset.was ??= b.textContent;
  b.disabled = !!t;
  b.textContent = t || b.dataset.was;
};
const words = (x) =>
  /invalid login|invalid_credentials/i.test(x.message + x.code)
    ? 'That email and password do not match.'
    : x.status === 429
      ? 'Too many tries. Wait a minute, then try again.'
      : x.message;
const HELLO = {
  owner: ['Your spaces, in one place.', 'For owners listed with Halisi.'],
  admin: ['Halisi admin', 'For the people who run Halisi.'],
  team: ['Halisi team', 'For the people who visit the spaces.'],
};
const door = (why = '') =>
  new Promise((done) => {
    const [h, t] = HELLO[kind],
      o = frame(
        `<h1>${h}</h1><p class="lead">${t}</p><form class="fields" id="lg" novalidate><div><label for="l-e">Email</label><input id="l-e" type="email" autocomplete="username" autocapitalize="off"></div><div><label for="l-p">Password</label><input id="l-p" type="password" autocomplete="current-password"></div><p class="bad" role="alert" ${why ? '' : 'hidden'}>${esc(why)}</p><button class="btn">Sign in</button></form><p class="hint">First time, or forgot your password? <a class="link" target="_blank" rel="noopener" href="${wa('Hello Halisi, please send me my sign-in link.')}">Ask us for your link</a></p>`,
      );
    $('#lg').oninput = () => ($('.bad', o).hidden = true);
    $('#lg').onsubmit = async (e) => {
      e.preventDefault();
      const say = (x) => {
          $('.bad', o).textContent = x;
          $('.bad', o).hidden = !x;
        },
        b = $('.btn', o),
        mail = $('#l-e').value.trim(),
        pass = $('#l-p').value;
      if (!/^\S+@\S+\.\S+$/.test(mail)) return say('Please write your email.');
      if (!pass) return say('Please write your password.');
      say('');
      busy(b, 'Signing in');
      try {
        done(await signIn(mail, pass));
      } catch (x) {
        busy(b);
        say(words(x));
      }
    };
  });
// a private link: /owner#join-…  The person picks a password and is in
const welcome = (token) =>
  new Promise((done) => {
    const o = frame(
      `<h1>Welcome to Halisi.</h1><p class="lead">Choose a password. You use it with your email from now on.</p><form class="fields" id="jn" novalidate><div><label for="j-p">New password</label><input id="j-p" type="password" autocomplete="new-password" minlength="10"><p class="hint">10 letters or more. A short sentence is easy to remember.</p></div><label class="check" for="j-s"><input type="checkbox" id="j-s">Show it</label><p class="bad" role="alert" hidden></p><button class="btn">Save and open</button></form>`,
    );
    $('#j-s').onchange = (e) => ($('#j-p').type = e.target.checked ? 'text' : 'password');
    $('#jn').oninput = () => ($('.bad', o).hidden = true);
    $('#jn').onsubmit = async (e) => {
      e.preventDefault();
      const bad = $('.bad', o),
        b = $('.btn', o),
        pass = $('#j-p').value;
      bad.hidden = pass.length >= 10;
      if (pass.length < 10) return (bad.textContent = 'Please use 10 letters or more.');
      busy(b, 'Saving');
      try {
        const { email } = await join(token, pass);
        const who = await signIn(email, pass);
        history.replaceState(null, '', location.pathname);
        done(who);
      } catch (x) {
        busy(b);
        bad.textContent = words(x);
        bad.hidden = false;
      }
    };
  });

// ---------- from the database to the page ----------
const people = {};
const toState = (d) => {
  if (d.staff) setStaff(d.staff.map((s) => [s.email, s.name || s.email.split('@')[0]]));
  for (const k of Object.keys(people)) delete people[k];
  for (const w of d.owners || []) people[w.id] = w;
  const log = {};
  for (const x of d.opens || []) (log[x.space_id] ??= {})[x.day] = x.n;
  return {
    props: d.spaces.map((r) => ({
      ...shape(r),
      owner: kind === 'owner' ? 'mwangi' : r.owner_id || '',
      who: kind === 'owner' ? d.me.name : people[r.owner_id]?.name || r.owner_name || '',
      call: r.owner_phone || people[r.owner_id]?.phone || '',
      gate: r.gate || '',
      staff: r.staff || '',
      note: r.say || '',
      approved: !!r.land_ok,
      views: 0,
    })),
    requests: (d.requests || []).map((r) => ({
      id: r.id,
      kind: r.kind,
      prop: r.space_id || '',
      about: r.about || '',
      name: r.name,
      company: r.company,
      phone: r.phone || '',
      day: r.day,
      ...(r.time ? { time: r.time } : {}),
      at: r.at,
      status: r.status,
      staff: r.staff || '',
      said: r.said,
      more: r.more || {},
    })),
    deals: (d.papers || []).map((a) => ({
      id: a.id,
      prop: a.space_id,
      name: a.name,
      by: a.by,
      at: a.at,
      wait: a.wait,
      set: a.set,
      body: a.body,
      sign: a.sign,
    })),
    offers: (d.offers || []).map((o) => ({
      id: o.id,
      prop: o.space_id,
      by: o.request_id,
      rent: o.rent,
      years: o.years,
      status: o.status,
      want: o.want,
    })),
    files: (d.files || []).map((f) => ({
      id: f.id,
      owner: f.owner_id,
      kind: f.kind,
      name: f.name,
      size: f.size,
      at: f.at,
    })),
    feed: (d.feed || []).map((f) => ({ kind: f.kind, text: f.text, prop: f.space_id, at: Date.parse(f.at) })),
    log,
    me: d.me
      ? { id: d.me.id, name: d.me.name, phone: d.me.phone, email: d.me.email || '' }
      : { name: '', phone: '', email: '' },
    shut: d.me?.shut || [],
    saved: [],
    people: d.owners || [],
    crew: d.staff || [],
    searches: d.searches || [],
    seq: 0,
  };
};
const load = async () => useRemote(toState(await call(kind + '_home')), send);

// ---------- from the page to the database ----------
const J = JSON.stringify,
  blobOf = (url) => {
    const [head, data] = url.split(','),
      bin = atob(data);
    return new File([Uint8Array.from(bin, (c) => c.charCodeAt(0))], 'photo', {
      type: /:(.*?);/.exec(head)[1],
    });
  },
  byId = (l) => new Map(l.map((x) => [x.id, x])),
  changed = (a, b) => {
    const old = byId(a);
    return b.filter((x) => old.has(x.id) && J(old.get(x.id)) !== J(x)).map((x) => [old.get(x.id), x]);
  },
  added = (a, b) => {
    const old = byId(a);
    return b.filter((x) => !old.has(x.id));
  },
  // only the parts that are different: { database name: value }
  diff = (x, y, map) =>
    Object.fromEntries(
      Object.entries(map)
        .map(([k, get]) => [k, get(x), get(y)])
        .filter(([, p, q]) => J(p) !== J(q))
        .map(([k, , q]) => [k, q]),
    ),
  any = (o) => Object.keys(o).length;
const SPACE = {
    docs_on: (p) => p.checks.docs || null,
    search_on: (p) => p.checks.search || null,
    step: (p) => (p.stage === 'live' ? 'done' : p.stage),
  },
  WORK = {
    staff: (p) => p.staff || null,
    say: (p) => p.note || '',
    land_ok: (p) => !!p.approved,
  },
  ASK = { status: (r) => r.status, staff: (r) => r.staff || null, said: (r) => r.said || '' },
  EDIT = {
    rent: (p) => p.rent,
    service: (p) => p.service,
    free: (p) => p.free || '',
    parking: (p) => p.parking,
    desc: (p) => p.desc || '',
    off: (p) => !!p.off,
  },
  ANSWER = { status: (r) => r.status, day: (r) => r.day, time: (r) => r.time || null };
const JOBS = {
  admin(a, b) {
    const jobs = [];
    for (const [x, y] of changed(a.props, b.props)) {
      const s = diff(x, y, SPACE),
        w = diff(x, y, WORK);
      if (any(s)) jobs.push(() => patch('spaces', 'id', y.id, s));
      if (any(w)) jobs.push(() => patch('space_work', 'space_id', y.id, w));
    }
    for (const [x, y] of changed(a.requests, b.requests)) {
      const r = diff(x, y, ASK);
      if (any(r)) jobs.push(() => patch('requests', 'id', y.id, r));
    }
    for (const d of added(a.deals, b.deals))
      jobs.push(() => insert('papers', { id: d.id, space_id: d.prop, name: d.name, body: d.body }));
    for (const [, d] of changed(a.deals, b.deals))
      jobs.push(() => patch('papers', 'id', d.id, { wait: !!d.wait }));
    for (const d of added(b.deals, a.deals)) jobs.push(() => remove('papers', d.id));
    for (const o of added(a.offers, b.offers))
      jobs.push(() =>
        insert('offers', {
          id: o.id,
          space_id: o.prop,
          request_id: o.by || null,
          rent: o.rent,
          years: o.years,
        }),
      );
    for (const f of b.feed.slice(
      0,
      Math.max(
        0,
        b.feed.findIndex((f) => J(f) === J(a.feed[0])),
      ),
    ))
      jobs.push(() => insert('feed', { kind: f.kind, text: f.text, space_id: f.prop || null }));
    if (!a.feed.length && b.feed.length)
      jobs.push(() =>
        insert(
          'feed',
          b.feed.map((f) => ({ kind: f.kind, text: f.text, space_id: f.prop || null })),
        ),
      );
    return jobs;
  },
  owner(a, b) {
    const jobs = [],
      f = b.feed[0],
      say = f && J(f) !== J(a.feed[0]) ? { say: f.text, icon: f.kind } : {},
      go = (what, id, d = {}) => jobs.push(() => call('owner_do', { what, id, d: { ...d, ...say } })),
      signed = new Set();
    for (const [x, d] of changed(a.deals, b.deals))
      if (d.sign && !x.sign) {
        signed.add(d.prop);
        go('sign', d.id, d.sign);
      }
    const fresh = added(a.deals, b.deals);
    for (const d of fresh) go('amend', d.prop, { id: d.id, set: d.set, body: d.body });
    for (const d of added(b.deals, a.deals)) if (!fresh.some((x) => x.prop === d.prop)) go('drop', d.id);
    for (const [x, y] of changed(a.props, b.props)) {
      if (signed.has(y.id)) continue; // the signature itself changes the details
      if (x.stage === 'failed' && y.stage === 'docs') go('again', y.id);
      else if (y.approved && !x.approved) go('land', y.id);
      else {
        const d = diff(x, y, EDIT);
        if (any(d)) go('edit', y.id, d);
      }
    }
    for (const [x, y] of changed(a.requests, b.requests))
      if (any(diff(x, y, ANSWER)))
        go('answer', y.id, Object.fromEntries(Object.entries(ANSWER).map(([k, g]) => [k, g(y)])));
    for (const [, o] of changed(a.offers, b.offers))
      go('offer', o.id, { status: o.status, want: o.want || null });
    if (J(a.me) !== J(b.me)) go('me', null, { name: b.me.name, phone: b.me.phone });
    if (J(a.shut) !== J(b.shut)) go('shut', null, { shut: b.shut });
    for (const x of added(a.files, b.files)) go('file', x.id, { kind: x.kind, name: x.name, size: x.size });
    for (const x of added(b.files, a.files)) go('unfile', x.id);
    return jobs;
  },
  team(a, b) {
    const jobs = [],
      f = b.feed[0],
      say = f && J(f) !== J(a.feed[0]) ? { say: f.text, icon: f.kind } : {};
    for (const [, p] of changed(a.props, b.props))
      jobs.push(async () => {
        const photos = [];
        // new photos are sent one by one; the ones already there keep their name
        for (const k of p.photos)
          photos.push(
            k.startsWith(PHOTOS)
              ? k.slice(PHOTOS.length)
              : await sendPhoto(await shrink(blobOf(k)), putPhoto, smallOf),
          );
        await call('team_do', {
          what: 'stamp',
          id: p.id,
          d: {
            size: p.size,
            ceiling: p.ceiling,
            bays: p.bays,
            parking: p.parking,
            about: p.desc,
            photos,
            ...say,
          },
        });
      });
    for (const [, r] of changed(a.requests, b.requests))
      jobs.push(() =>
        call('team_do', { what: 'host', id: r.id, d: { status: r.status, said: r.said || '', ...say } }),
      );
    return jobs;
  },
};
// one after the other, in the order they were made. When one is refused, say so and show what is really there
function send(a, b) {
  const jobs = JOBS[kind](a, JSON.parse(J(b)));
  if (!jobs.length) return;
  waiting++;
  chain = chain.then(async () => {
    try {
      for (const j of jobs) await j();
    } catch (x) {
      if (x.status === 401) return location.reload();
      toast('Not saved. ' + x.message);
      await load().catch(() => {});
      redraw(true);
    } finally {
      waiting--;
    }
  });
}
// everything typed so far is safe in the database
export const settled = () => chain;
addEventListener('beforeunload', (e) => waiting && e.preventDefault());

// something changed elsewhere: another phone, the office, a visitor
export async function refresh(force) {
  if (!isLive() || (!force && (waiting || document.hidden || $('dialog, #vf')))) return;
  const was = J(state());
  try {
    const d = await call(kind + '_home');
    if (waiting || (!force && $('dialog, #vf'))) return;
    useRemote(toState(d), send);
    if (J(state()) !== was) redraw(true);
  } catch (x) {
    if (x.status === 401) location.reload();
  }
}
export const leave = async () => {
  await chain;
  await signOut();
  location.reload();
};
// what a portal says at the foot of each page
export const foot = (text) =>
  sample
    ? text
    : `Signed in as ${esc(me?.name || signedIn())}. <button type="button" class="link" data-leave>Sign out</button>`;

export async function enter(name) {
  kind = name;
  inPortal();
  if (sample) return;
  const token = /^#join-([0-9a-f]{64})$/.exec(location.hash)?.[1];
  let why = '';
  for (;;) {
    try {
      me = token && !me ? await welcome(token) : signedIn() ? await whoami() : await door(why);
      if (me.role !== kind && !(kind === 'team' && me.role === 'admin')) {
        if (me.role) return location.replace(PAGE[me.role]), new Promise(() => {});
        await signOut();
        why = 'This account is not on our list any more.';
        continue;
      }
      frame('<p class="lead" role="status">Opening</p>');
      await load();
      break;
    } catch (x) {
      if (x.status === 401) {
        why = 'Please sign in again.';
        await signOut();
        continue;
      }
      const o = frame(
        `<h1>We could not open it</h1><p class="lead" role="alert">${esc(x.message)}</p><button type="button" class="btn">Try again</button>`,
      );
      await new Promise((ok) => ($('.btn', o).onclick = ok));
    }
  }
  document.addEventListener('click', (e) => e.target.closest('[data-leave]') && leave());
  document.addEventListener('visibilitychange', () => refresh());
  addEventListener('hashchange', () => refresh());
  setInterval(refresh, 45000);
}
export const onRefresh = (f) => (redraw = f);
