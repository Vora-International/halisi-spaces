// Brings the real spaces from the database into the site.
import { liveRows, PHOTOS } from './db.js';
import { setReal } from './store.js';
const shape = (r) => ({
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
  stage: 'live',
  checks: { docs: r.docs_on, search: r.search_on, visit: r.visit_on },
  desc: r.about,
  use: r.allowed_use,
  tenure: r.tenure,
  views: 0,
});
// true when something is different from what this browser already had
export const real = () =>
  liveRows().then(
    (l) => (Array.isArray(l) ? setReal(l.map(shape)) : false),
    () => false,
  );
