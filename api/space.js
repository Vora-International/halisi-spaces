// One space on its own address, such as /HS-0201: the same site, with that space's name, words and photo
// written into the page, so WhatsApp shows a preview and Google can list it.
import { readFile } from 'node:fs/promises';
import { build, esc } from './_page.js';
import { SITE } from '../scripts/site.mjs';
export const DB = 'https://evzlzkhvandlfdlpkbmq.supabase.co',
  KEY = 'sb_publishable_YdhMMANBTeatWe7CmabhIQ_NotMb5zR'; // meant to be public, the same as in public/js/db.js
export async function page(id, home, db = DB) {
  let r = null;
  try {
    const q = await fetch(
      `${db}/rest/v1/spaces?id=eq.${id}&status=eq.live&select=id,type,area,size,rent,service,photos,about,power,ceiling,bays,parking,visit_on`,
      { headers: { apikey: KEY }, signal: AbortSignal.timeout(4000) },
    );
    [r] = await q.json();
  } catch {}
  const url = `${SITE}/${id}`;
  if (!r)
    return {
      status: 404,
      html: build(home, {
        start: 'space-' + id,
        title: 'Halisi Spaces | Not listed',
        text: 'This space is not listed now. It may have been let.',
        url,
        view: '<h1>This space is not listed</h1><p>It may have been let.</p>',
        hide: true,
      }),
    };
  const n = (v) => v.toLocaleString('en-KE'),
    name = `${r.type} to let, ${r.area}`,
    all = r.rent + r.service,
    text = `${n(r.size)} sq ft, KSh ${n(all)} a month, all in. Visited and checked by Halisi.`,
    image = r.photos[0] && `${SITE}/db/storage/v1/object/public/photos/${r.photos[0]}`,
    facts = [
      ['Size', `${n(r.size)} sq ft`],
      ['Rent', `KSh ${n(r.rent)} a month`],
      ['Service charge', r.service ? `KSh ${n(r.service)} a month` : 'None'],
      ['Power', r.power],
      ['Ceiling', `${+r.ceiling} m`],
      ['Loading bays', r.bays || 'None'],
      ['Parking', r.parking || 'None'],
      ['Last visit by our team', r.visit_on],
    ];
  return {
    status: 200,
    html: build(home, {
      start: 'space-' + id,
      title: `${name} | Halisi Spaces`,
      name,
      text,
      url,
      image,
      view: `<h1>${esc(name)}</h1><p>${esc(r.about)}</p><ul>${facts.map(([a, b]) => `<li>${a}: ${esc(b)}</li>`).join('')}</ul>`,
      data: [
        {
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name,
          url,
          description: r.about || text,
          ...(image ? { image } : {}),
          offers: {
            '@type': 'Offer',
            businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
            priceCurrency: 'KES',
            price: all,
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: all,
              priceCurrency: 'KES',
              unitCode: 'MON',
            },
          },
        },
      ],
    }),
  };
}
export default async function handler(req, res) {
  const id = /^HS-\d{4,}$/.exec(req.query.id || '')?.[0];
  if (!id) return res.status(404).send('Not found');
  const home = await readFile(new URL('../public/index.html', import.meta.url), 'utf8'),
    out = await page(id, home);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600');
  res.status(out.status).send(out.html);
}
