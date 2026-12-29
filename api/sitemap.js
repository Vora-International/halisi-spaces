// The list of pages for Google: the fixed ones, and every space that is live right now.
import { SITE } from '../scripts/site.mjs';
import { DB } from './space.js';
const KEY = 'sb_publishable_YdhMMANBTeatWe7CmabhIQ_NotMb5zR',
  FIXED = ['', 'offices', 'godowns', 'shops', 'guide', 'about', 'privacy', 'terms', 'cookies'];
export async function sitemap(db = DB) {
  let live = [];
  try {
    const q = await fetch(`${db}/rest/v1/spaces?status=eq.live&select=id,updated_at&order=id`, {
      headers: { apikey: KEY },
      signal: AbortSignal.timeout(4000),
    });
    if (q.ok) live = await q.json();
  } catch {}
  const one = (path, day) =>
    `  <url><loc>${SITE}/${path}</loc>${day ? `<lastmod>${day.slice(0, 10)}</lastmod>` : ''}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...FIXED.map((p) => one(p)), ...live.map((s) => one(s.id, s.updated_at))].join('\n')}\n</urlset>\n`;
}
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600');
  res.status(200).send(await sitemap());
}
