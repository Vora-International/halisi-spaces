// One space on its own address, such as /HS-0201: the whole page, already drawn, with that space's name, words and
// photo, so WhatsApp shows a preview and Google can list it.
import { readFile } from 'node:fs/promises';
import { DB, note, rows, send, use } from './_rows.js';
import { build } from './_page.js';
import { SITE } from '../scripts/site.mjs';
import { GONE, spaceHtml } from '../public/js/pages.js';
import { fresh, prop, samples } from '../public/js/store.js';
export async function page(id, home, db = DB) {
  const l = await rows(db),
    url = `${SITE}/${id}`,
    start = 'space-' + id;
  if (l) use(l);
  const p = l && prop(id);
  if (!p || !fresh(p))
    return {
      status: l ? 404 : 503,
      html: build(home, {
        start,
        title: 'Halisi Spaces | Not listed',
        text: 'This space is not listed now. It may have been let.',
        url,
        view: l ? GONE() : '',
        read: '',
        rows: l ? note(l) : '',
        hide: true,
      }),
    };
  const n = (v) => v.toLocaleString('en-KE'),
    eg = samples(),
    name = eg ? `Example: ${p.type}, ${p.area}` : `${p.type} to let, ${p.area}`,
    all = p.rent + p.service,
    text = eg
      ? 'An example of a listing on Halisi Spaces. This space is not real and cannot be rented.'
      : `${n(p.size)} sq ft, KSh ${n(all)} a month, all in. Visited and checked by Halisi.`,
    image = p.photos[0] && SITE + (p.photos[0].startsWith('/') ? p.photos[0] : `/img/${p.photos[0]}.webp`);
  return {
    status: 200,
    html: build(home, {
      start,
      title: `${name} | Halisi Spaces`,
      name,
      text,
      url,
      image,
      // the form cannot be sent before the scripts are there: it would put a name and a phone in the address
      view: spaceHtml(p)
        .replace('<form ', '<form method="dialog" ')
        .replace('<button class="btn">Request', '<button type="button" class="btn">Request'),
      rows: note(l),
      hide: eg, // an example must not be found in Google
      data: eg
        ? []
        : [
            {
              '@context': 'https://schema.org',
              '@type': 'RealEstateListing',
              name,
              url,
              description: p.desc || text,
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
  const out = await page(id, await readFile(new URL('../public/index.html', import.meta.url), 'utf8'));
  send(res, out.status, out.html);
}
