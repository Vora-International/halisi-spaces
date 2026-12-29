// One space on its own address, such as /HS-0201: the same site, with that space's name, words and photo
// written into the page, so WhatsApp shows a preview and Google can list it.
import { readFile } from 'node:fs/promises';
const DB = 'https://evzlzkhvandlfdlpkbmq.supabase.co',
  KEY = 'sb_publishable_YdhMMANBTeatWe7CmabhIQ_NotMb5zR'; // meant to be public, the same as in public/js/db.js
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const swap = (s, a, b) => s.replace(a, () => b);
export async function page(id, home, db = DB, site = '') {
  let r = null;
  try {
    const q = await fetch(
      `${db}/rest/v1/spaces?id=eq.${id}&status=eq.live&select=id,type,area,size,rent,service,photos,about`,
      { headers: { apikey: KEY }, signal: AbortSignal.timeout(4000) },
    );
    [r] = await q.json();
  } catch {}
  let s = swap(home, '<html lang="en-KE">', `<html lang="en-KE" data-start="space-${id}">`);
  if (!r) return { status: 404, html: s };
  const name = `${r.type} to let, ${r.area}`,
    text = `${r.size.toLocaleString('en-KE')} sq ft, KSh ${(r.rent + r.service).toLocaleString('en-KE')} a month, all in. Visited and checked by Halisi.`,
    url = `${site}/${id}`,
    set = (re, v) => (s = s.replace(re, (_, a) => a + esc(v)));
  s = s.replace(/<title>.*?<\/title>/, () => `<title>${esc(name)} | Halisi Spaces</title>`);
  set(/(<meta name="description" content=")[^"]*/, text);
  set(/(<meta property="og:title" content=")[^"]*/, name);
  set(/(<meta property="og:description" content=")[^"]*/, text);
  set(/(<meta property="og:url" content=")[^"]*/, url);
  set(/(<link rel="canonical" href=")[^"]*/, url);
  if (r.photos[0])
    set(
      /(<meta property="og:image" content=")[^"]*/,
      `${site}/db/storage/v1/object/public/photos/${r.photos[0]}`,
    );
  return { status: 200, html: s };
}
export default async function handler(req, res) {
  const id = /^HS-\d{4,}$/.exec(req.query.id || '')?.[0];
  if (!id) return res.status(404).send('Not found');
  const home = await readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    host = process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host,
    out = await page(id, home, DB, 'https://' + host);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600');
  res.status(out.status).send(out.html);
}
