// All data lives here. Today it is saved in this browser only.
// To move to a server, replace the localStorage read and change(); the pages do not need to know.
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
const live = (d, s, v) => ({ docs: ago(d), search: ago(s), visit: ago(v) });
const seed = () => ({
  props: [
    P('HS-0142', 'Godown', 'Mombasa Road', 6000, 390000, 24000, {
      was: 420000,
      bays: 3,
      parking: 6,
      ceiling: 6.5,
      free: ago(-36),
      photos: ['godown-a', 'bays'],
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
      prop: 'HS-0142',
      name: 'Achieng O.',
      company: 'Sample Logistics',
      phone: '',
      by: 'WhatsApp',
      day: 'Weekday morning',
      at: ago(3),
      status: 'new',
    },
  ],
  saved: [],
  offer: { prop: 'HS-0142', rent: 375000, years: 3, status: 'open' },
  seq: 166,
});
let S;
const subs = new Set();
try {
  S = JSON.parse(localStorage.getItem(KEY));
} catch {}
if (!S || !Array.isArray(S.props) || !Array.isArray(S.requests) || !Array.isArray(S.saved) || !S.offer)
  S = seed();
export const state = () => S;
export let savedOk = true;
export function change(fn) {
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
  if (e.key === KEY && e.newValue) {
    try {
      S = JSON.parse(e.newValue);
      subs.forEach((f) => f());
    } catch {}
  }
});
export const prop = (id) => S.props.find((p) => p.id === id);
export const fresh = (p) => p.stage === 'live' && daysSince(p.checks.visit) <= 90;
export const liveProps = () => S.props.filter(fresh);
export const isSaved = (id) => S.saved.includes(id);
export const toggleSave = (id) =>
  change((s) => {
    s.saved = s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id];
  });
export const ksh = (n) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
