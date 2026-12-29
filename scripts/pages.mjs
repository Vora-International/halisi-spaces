// Makes the pages Google can list on their own: /offices, /godowns and /shops, plus the sitemap.
// Each is index.html with its own title, description, first words and address. Run after editing index.html.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../public/', import.meta.url),
  site = 'https://halisi-spaces.vercel.app',
  home = readFileSync(new URL('index.html', dir), 'utf8');
const PAGES = [
  [
    'offices',
    'Office',
    'Offices to let in Nairobi',
    'Office space to let in Nairobi, from small rooms to whole floors. Our own team visits and searches the title of each one before you see it.',
  ],
  [
    'godowns',
    'Godown',
    'Godowns to let in Nairobi',
    'Godowns and warehouses to let in Nairobi, with loading bays, power and ceiling height listed. Our team visits and searches the title of each one first.',
  ],
  [
    'shops',
    'Shop',
    'Shops to let in Nairobi',
    'Shops and retail space to let in Nairobi. Our own team visits and searches the title of each one before you see it.',
  ],
  [
    'about',
    '',
    'How we choose spaces in Nairobi',
    'How Halisi finds, visits and checks offices, godowns and shops in Nairobi before they go up, and how to ask for yours to be listed.',
  ],
  [
    'privacy',
    '',
    'Privacy',
    'What Halisi Spaces does with your details, and your rights under Kenya’s Data Protection Act.',
  ],
  ['terms', '', 'Terms', 'The terms for using Halisi Spaces, in plain words.'],
  [
    'cookies',
    '',
    'Cookies',
    'Halisi Spaces sets no cookies. See what it keeps in your browser, and delete it.',
  ],
];
const swap = (s, a, b) => {
  if (!a.test(s)) throw new Error('index.html changed, not found: ' + a);
  return s.replace(a, b);
};
for (const [path, type, name, text] of PAGES) {
  let s = home;
  s = swap(s, /<html lang="en-KE">/, `<html lang="en-KE" data-start="${type ? 'find-' + type : path}">`);
  s = swap(s, /<title>.*?<\/title>/, `<title>Halisi Spaces | ${name}</title>`);
  s = swap(s, /(<meta name="description" content=")[^"]*/, `$1${text}`);
  s = swap(s, /(<meta property="og:title" content=")[^"]*/, `$1Halisi Spaces | ${name}`);
  s = swap(s, /(<meta property="og:description" content=")[^"]*/, `$1${text}`);
  s = swap(s, /(<meta property="og:url" content=")[^"]*/, `$1${site}/${path}`);
  s = swap(s, /(<link rel="canonical" href=")[^"]*/, `$1${site}/${path}`);
  writeFileSync(new URL(path + '.html', dir), s);
}
const urls = ['', ...PAGES.map((p) => p[0])];
writeFileSync(
  new URL('sitemap.xml', dir),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${site}/${u}</loc></url>`).join('\n')}\n</urlset>\n`,
);
writeFileSync(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
console.log(urls.length + ' pages, sitemap and robots.txt written');
