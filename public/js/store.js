// The data a page works with. The site and the sample portals keep it in this browser.
// A portal somebody signed in to gets it from the database instead: see live.js, which calls useRemote().
const KEY = 'halisi.spaces.v1',
  DAY = 864e5;
export const iso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const ago = (n) => iso(new Date(Date.now() - n * DAY));
export const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const nice = (s) =>
  parse(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const short = (s) => parse(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const daysSince = (s) => Math.round((parse(iso()) - parse(s)) / DAY);
export const AREAS = {
  Westlands: [-1.2676, 36.8108],
  'Upper Hill': [-1.299, 36.815],
  Kilimani: [-1.289, 36.787],
  'Ngong Road': [-1.3003, 36.766],
  'Industrial Area': [-1.306, 36.85],
  'Mombasa Road': [-1.331, 36.883],
  Embakasi: [-1.322, 36.9],
  Ruiru: [-1.149, 36.96],
  Parklands: [-1.262, 36.821],
  'Thika Road': [-1.219, 36.888],
  'Athi River': [-1.456, 36.978],
};
export const REF = { 'City centre': [-1.2864, 36.8172], JKIA: [-1.3192, 36.9278] };
export const km = (a, b) => {
  const k = Math.PI / 180,
    x = (b[1] - a[1]) * k * Math.cos(((a[0] + b[0]) / 2) * k),
    y = (b[0] - a[0]) * k;
  return Math.max(1, Math.round(Math.hypot(x, y) * 6371));
};
const P = (id, type, area, size, rent, service, o) => ({
  id,
  type,
  area,
  size,
  rent,
  service,
  power: '3-phase',
  bays: 0,
  parking: 0,
  ceiling: 2.9,
  free: '',
  photos: [],
  owner: 'other',
  stage: 'live',
  checks: {},
  desc: '',
  use: 'Commercial',
  tenure: 'Leasehold',
  views: 0,
  ...o,
});
// the next open day from n days ahead, written the way the viewing form writes it
const soon = (n, part) => {
  const d = new Date(Date.now() + n * DAY);
  if (!d.getDay()) d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + part;
};
const live = (d, s, v) => ({ docs: ago(d), search: ago(s), visit: ago(v) });
// people on the team. Sample names until accounts are set up
export const STAFF = [
  ['s1', 'Alex M.'],
  ['s2', 'Sam N.'],
];
export const setStaff = (l) => STAFF.splice(0, STAFF.length, ...l);
// a name nothing else has
export const uid = () => crypto.randomUUID();
// one line in the admin's list of what is happening. Call it inside change()
export const happened = (s, kind, text, id) => {
  s.feed.unshift({ kind, text, prop: id, at: Date.now() });
  s.feed.length = Math.min(s.feed.length, 60);
};
const hours = (n) => Date.now() - n * 36e5;
const fortnight = (l) => Object.fromEntries(l.map((n, i) => [ago(l.length - 1 - i), n]));
const seed = () => ({
  feed: [
    { kind: 'eye', text: 'Someone opened a space', prop: 'HS-0142', at: hours(0.4) },
    { kind: 'list', text: 'Land search came back clean', prop: 'HS-0159', at: hours(47) },
    { kind: 'paper', text: 'Listing agreement sent to the owner', prop: 'HS-0142', at: hours(49) },
    { kind: 'day', text: 'Achieng O. asked to visit', prop: 'HS-0142', at: hours(72) },
    { kind: 'offer', text: 'An offer came in', prop: 'HS-0142', at: hours(76) },
    { kind: 'day', text: 'Brian K. asked to visit', prop: 'HS-0142', at: hours(144) },
  ],
  props: [
    P('HS-0142', 'Godown', 'Mombasa Road', 6000, 390000, 24000, {
      was: 420000,
      bays: 3,
      parking: 6,
      ceiling: 6.5,
      free: ago(-36),
      photos: ['godown-a', 'godown-a2'],
      owner: 'mwangi',
      checks: live(21, 17, 14),
      views: 318,
      use: 'Light industrial',
      desc: 'Ground floor in a gated yard off Mombasa Road. Concrete floor, roof lights along the whole length and three roller-shutter doors on one side.',
    }),
    P('HS-0139', 'Office', 'Westlands', 3200, 384000, 48000, {
      parking: 6,
      photos: ['office-a'],
      checks: live(24, 20, 17),
      views: 204,
      desc: 'Open floor with square columns, finished ceiling and lighting in place. Move desks in and start.',
    }),
    P('HS-0148', 'Shop', 'Ngong Road', 1400, 168000, 14000, {
      power: 'Single phase',
      parking: 3,
      ceiling: 4.2,
      free: ago(-20),
      photos: ['shop'],
      checks: live(19, 15, 11),
      views: 96,
      desc: 'Corner shop with full-height glass on the street side and a polished floor.',
    }),
    P('HS-0131', 'Godown', 'Industrial Area', 18000, 1080000, 90000, {
      bays: 4,
      parking: 12,
      ceiling: 8.2,
      photos: ['godown-b'],
      checks: live(31, 27, 22),
      views: 141,
      use: 'Light industrial',
      desc: 'Large clear floor with sealed concrete, few columns and sprinklers. Suits storage or assembly.',
    }),
    P('HS-0144', 'Office', 'Kilimani', 900, 99000, 9000, {
      power: 'Single phase',
      parking: 2,
      free: ago(-36),
      photos: ['office-b'],
      checks: live(22, 18, 15),
      views: 77,
      desc: 'Two rooms behind a glass partition, with opening windows and carpet. Desks can stay if you want them.',
    }),
    P('HS-0127', 'Godown', 'Ruiru', 8000, 400000, 32000, {
      bays: 4,
      parking: 10,
      ceiling: 7,
      free: ago(-65),
      photos: ['bays'],
      checks: live(34, 29, 25),
      views: 58,
      use: 'Light industrial',
      desc: 'Dock-height doors on a wide apron, ten minutes from the bypass. Trucks can turn without reversing onto the road.',
    }),
    P('HS-0157', 'Office', 'Upper Hill', 5200, 624000, 78000, {
      owner: 'mwangi',
      stage: 'search',
      parking: 14,
      photos: ['office-c'],
      checks: { docs: ago(8) },
      desc: 'Double-height ground floor with glazing on two sides.',
    }),
    P('HS-0161', 'Shop', 'Thika Road', 650, 72000, 5000, {
      stage: 'docs',
      owner: 'other',
      note: 'KRA PIN is missing.',
    }),
    P('HS-0163', 'Office', 'Parklands', 1100, 121000, 11000, {
      stage: 'docs',
      note: 'Listed by a manager. Letter of authority received.',
    }),
    P('HS-0159', 'Godown', 'Embakasi', 3600, 216000, 18000, {
      stage: 'visit',
      staff: 's1',
      bays: 2,
      parking: 4,
      ceiling: 7,
      approved: true,
      checks: { docs: ago(9), search: ago(2) },
      note: 'Meet the caretaker at the gate.',
      use: 'Light industrial',
      desc: 'Mid-size godown close to the airport cargo area.',
    }),
  ],
  requests: [
    {
      id: 'r1',
      staff: 's1',
      prop: 'HS-0142',
      name: 'Achieng O.',
      company: 'Sample Logistics',
      phone: '',
      by: 'WhatsApp',
      day: soon(3, 'morning'),
      at: ago(3),
      status: 'new',
    },
    {
      id: 'r2',
      staff: 's2',
      prop: 'HS-0142',
      name: 'Brian K.',
      company: 'Sample Traders',
      phone: '',
      by: 'WhatsApp',
      day: soon(5, 'afternoon'),
      at: ago(6),
      status: 'yes',
    },
    {
      id: 'r3',
      staff: 's2',
      prop: 'HS-0142',
      name: 'Wanjiru M.',
      company: 'Sample Foods',
      phone: '',
      by: 'WhatsApp',
      day: soon(-5, 'morning'),
      at: ago(9),
      status: 'done',
      said: 'Liked the roof lights and the three doors.',
    },
  ],
  // the owner's own details, and days they cannot open the space
  me: { name: '', phone: '', email: '' },
  shut: [],
  saved: [],
  // the owner portal: papers, agreements and how often each space was opened, day by day
  files: [
    { id: 'f1', kind: 'Title deed', name: 'Title deed, HS-0142.pdf', size: 0, at: ago(21), sample: true },
    { id: 'f2', kind: 'KRA PIN', name: 'KRA PIN certificate.pdf', size: 0, at: ago(21), sample: true },
  ],
  deals: [
    { id: 'a1', prop: 'HS-0142', name: 'Listing agreement', by: 'Halisi', at: ago(2), sign: null },
    {
      id: 'a2',
      prop: 'HS-0157',
      name: 'Listing agreement',
      by: 'Halisi',
      at: ago(9),
      sign: { name: 'Sample owner', at: ago(8), img: '' },
    },
  ],
  log: {
    'HS-0142': fortnight([9, 12, 8, 6, 14, 11, 17, 13, 10, 19, 22, 16, 21, 18]),
    'HS-0139': fortnight([7, 5, 9, 4, 6, 10, 8, 12, 7, 9, 13, 8, 11, 10]),
    'HS-0131': fortnight([3, 6, 4, 2, 5, 7, 4, 6, 8, 5, 9, 6, 7, 5]),
    'HS-0148': fortnight([2, 3, 5, 4, 2, 3, 6, 4, 5, 3, 4, 7, 5, 6]),
    'HS-0144': fortnight([1, 2, 2, 4, 3, 2, 1, 5, 3, 4, 2, 3, 4, 3]),
  },
  offers: [{ id: 'o1', prop: 'HS-0142', rent: 375000, years: 3, status: 'open', by: 'r3' }],
  seq: 166,
});
let S;
// the made-up spaces the site shows until the first real one is live
export const examples = () => seed().props.filter((p) => p.stage === 'live' && fresh(p));
const subs = new Set();
try {
  S = JSON.parse(localStorage.getItem(KEY));
} catch {}
if (!S || !Array.isArray(S.props) || !Array.isArray(S.requests) || !Array.isArray(S.saved)) S = seed();
// an older version kept one offer only
if (S.offer) {
  S.offers ??= [{ id: 'o1', ...S.offer }];
  delete S.offer;
}
// data saved by an older version gets the newer parts
for (const [k, v] of Object.entries(seed())) S[k] ??= v;
export const state = () => S;
export let savedOk = true;
let remote = null,
  portal = false;
// from now on this page shows its own spaces, not the public list
export const inPortal = () => (portal = true);
export const isLive = () => !!remote;
// data from the database. send(before, after) is told about every change
export const useRemote = (data, send) => {
  S = data;
  remote = send;
  subs.forEach((f) => f());
};
export function change(fn) {
  if (remote) {
    const was = JSON.parse(JSON.stringify(S));
    fn(S);
    remote(was, S);
    subs.forEach((f) => f());
    return true;
  }
  fn(S);
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    savedOk = true;
  } catch {
    savedOk = false;
  }
  subs.forEach((f) => f());
  return savedOk;
}
export const onChange = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
export function reset() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  S = seed();
  subs.forEach((f) => f());
}
addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue && !remote) {
    try {
      S = JSON.parse(e.newValue);
      subs.forEach((f) => f());
    } catch {}
  }
});
// Real spaces come from the database. While there are none, the site shows the samples and says so.
const REAL = 'halisi.real';
let real = [];
try {
  real = JSON.parse(localStorage.getItem(REAL)) || [];
} catch {}
export const samples = () => !real.length;
export const setReal = (l) => {
  const now = JSON.stringify(l);
  if (now === JSON.stringify(real)) return false;
  real = l;
  try {
    l.length ? localStorage.setItem(REAL, now) : localStorage.removeItem(REAL);
  } catch {}
  return true;
};
const here = () => (real.length && !portal ? real : S.props);
export const prop = (id) => here().find((p) => p.id === id);
// the newest offer for a space
export const offerOf = (id) => S.offers.find((o) => o.prop === id);
export const fresh = (p) => p.stage === 'live' && !p.off && daysSince(p.checks.visit) <= 90;
export const liveProps = () => here().filter(fresh);
export const isSaved = (id) => S.saved.includes(id);
export const toggleSave = (id) =>
  change((s) => {
    s.saved = s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id];
  });
export const ksh = (n) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
// someone opened this space
// the day somebody asked for, as a date, and the hour it starts
export const dateOf = (r) => {
  const m = /(\d{1,2}) ([A-Z][a-z]{2})/.exec(r.day || '');
  if (!m) return '';
  const now = new Date(),
    all = [-1, 0, 1].map((k) => new Date(`${m[2]} ${m[1]} ${now.getFullYear() + k}`)),
    near = all.sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
  return isNaN(near) ? '' : iso(near);
};
export const hourOf = (r) => r.time || (/afternoon/.test(r.day) ? '14:00' : '10:00');
// writes a date the way the viewing form does
export const dayText = (d, time) =>
  parse(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) +
  (+time.slice(0, 2) < 12 ? ', morning' : ', afternoon');
export const seenNow = (p) =>
  change((s) => {
    p.views = (p.views || 0) + 1;
    const log = (s.log[p.id] ??= {});
    log[iso()] = (log[iso()] || 0) + 1;
    happened(s, 'eye', 'Someone opened a space', p.id);
  });
