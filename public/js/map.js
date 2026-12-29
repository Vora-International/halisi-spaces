// The real map of Nairobi, kept as one picture. Data and picture: © OpenStreetMap contributors, ODbL.
// Turns a latitude and longitude into a place on that picture, in percent.
const W = 1400,
  H = 1584,
  PX = 5825.4; // pixels for one degree at this zoom
const inside = (v) => Math.min(98, Math.max(2, v));
export const spot = ([lat, lon]) => [
  inside(((721 + (lon - 36.86) * PX) / W) * 100),
  inside(((426 - (lat + 1.2) * PX) / H) * 100),
];
export const MAP = `<img src="/img/nairobi-map.webp" width="${W}" height="${H}" alt="" decoding="async" loading="lazy">`;
export const CREDIT =
  '<a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
// A pin is the space itself: its photo, with a small sign for what kind of place it is.
const SIGN = {
  Office: 'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3M8 17h3',
  Godown: 'M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10',
  Shop: 'M4 10h16l-1.500-5h-13zM5.500 10v10h13V10M9.500 20v-5h5v5',
};
export const face = (p, cls = '') =>
  `<span class="face ${cls}">${p.photos[0] ? `<img src="${p.photos[0].startsWith('data:') ? p.photos[0] : p.photos[0].startsWith('/') ? p.photos[0].replace(/(\.\w+)$/, '-m$1') : `/img/${p.photos[0]}-m.webp`}" alt="" loading="lazy" decoding="async" draggable="false">` : ''}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SIGN[p.type] || SIGN.Office}"/></svg></span>`;
