// The spaces that are live right now, straight from the database. null when it does not answer.
import './_browser.js';
import { COLS } from '../public/js/db.js';
import { shape } from '../public/js/real.js';
import { setReal } from '../public/js/store.js';
export const DB = 'https://evzlzkhvandlfdlpkbmq.supabase.co',
  KEY = 'sb_publishable_YdhMMANBTeatWe7CmabhIQ_NotMb5zR'; // meant to be public, the same as in public/js/db.js
const ask = async (db) => {
  try {
    const q = await fetch(`${db}/rest/v1/spaces?select=${COLS}&status=eq.live&order=visit_on.desc,id.desc`, {
      headers: { apikey: KEY },
      signal: AbortSignal.timeout(4000),
    });
    const l = q.ok && (await q.json());
    return Array.isArray(l) ? l : null;
  } catch {
    return null;
  }
};
// One question to the database serves everybody for some seconds, however many addresses are opened.
// So a flood of made-up links does not become a flood on the database
const KEEP = +(process.env.ROWS_MS ?? 20000);
let at = 0,
  last = null;
export function rows(db = DB) {
  if (!last || Date.now() - at > KEEP) {
    at = Date.now();
    const now = ask(db);
    last = now;
    // no answer is not kept: the next visitor tries again
    now.then((l) => l || last !== now || (last = null));
  }
  return last;
}
// tells the drawing code which spaces there are. Call it right before drawing, with no waiting in between
export const use = (l) => setReal(l.map(shape));
// the same spaces, written into the page: the browser has no second question to ask
export const note = (l) =>
  `<script type="application/json" id="rows">${JSON.stringify(l).replaceAll('<', '\\u003c')}</script>`;
export const send = (res, status, html) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // everybody gets a kept copy at once, and a new one is made behind them
  res.setHeader(
    'Cache-Control',
    status === 503 ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400',
  );
  res.status(status).send(html);
};
