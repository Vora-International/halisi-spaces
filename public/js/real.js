// Brings the real spaces from the database into the site.
import { MORE } from './facts.js';
import { liveRows, PHOTOS } from './db.js';
import { setReal } from './store.js';
export const shape = (r) => ({
  id: r.id,
  type: r.type,
  area: r.area,
  size: r.size,
  rent: r.rent,
  service: r.service,
  ...(r.was ? { was: r.was } : {}),
  power: r.power,
  bays: r.bays,
  parking: r.parking,
  ceiling: +r.ceiling,
  free: r.free || '',
  photos: r.photos.map((n) => PHOTOS + n),
  owner: 'real',
  // done and off the site means it is let, or was taken down
  stage: r.step === 'done' ? 'live' : r.step,
  off: r.step === 'done' && r.status !== 'live',
  checks: Object.fromEntries(
    [
      ['docs', r.docs_on],
      ['search', r.search_on],
      ['visit', r.visit_on],
    ].filter((x) => x[1]),
  ),
  closed: r.closed || [],
  more: Object.fromEntries(MORE.map(([k]) => [k, r[k]]).filter((x) => x[1])),
  desc: r.about,
  use: r.allowed_use,
  tenure: r.tenure,
  views: 0,
});
// true when something is different from what this browser already had
const inPage = () => {
  const el = document.getElementById('rows');
  return el ? Promise.resolve(JSON.parse(el.textContent)) : liveRows();
};
// the ones in the page may be some hours old, so ask again behind them
export const older = () => !!document.getElementById('rows');
export const real = (again) =>
  (again ? liveRows() : inPage()).then(
    (l) => (Array.isArray(l) ? setReal(l.map(shape)) : false),
    () => false,
  );
