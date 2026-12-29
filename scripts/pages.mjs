// Makes the pages that stand on their own: /offices, /godowns, /shops, /guide, /about and the legal ones.
// Each is index.html with its own title, description, words and address. Run after every change: npm run pages
import { readFileSync, writeFileSync } from 'node:fs';
import { build, esc } from '../api/_page.js';
import { SITE } from './site.mjs';
import { GUIDE, TYPES } from '../public/js/answers.js';
const dir = new URL('../public/', import.meta.url),
  file = new URL('index.html', dir);
// the front page carries the address too
let home = readFileSync(file, 'utf8').replace(
  /https:\/\/(halisi-spaces\.vercel\.app|[a-z-]+\.vorainternational\.com)/g,
  SITE,
);
writeFileSync(file, home);
let group = 0;
// one answer open at a time in each list
const qa = (l, open, n = 'qa' + ++group) =>
    `<div class="qa">${l.map(([q, a], i) => `<details name="${n}"${open && !i ? ' open' : ''}><summary><h3>${esc(q)}</h3><i aria-hidden="true"></i></summary><p>${esc(a)}</p></details>`).join('')}</div>`,
  // a title on the left, its questions on the right
  part = (h, l, { text = '', more = '', open, id = '' } = {}) =>
    `<section class="faq"${id && ` id="${id}"`}><div><h2>${h}</h2>${text && `<p>${esc(text)}</p>`}${more}</div>${qa(l, open)}</section>`,
  faq = (l) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: l.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }),
  crumb = (name, path) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Halisi Spaces', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name, item: `${SITE}/${path}` },
    ],
  });
const PAGES = [
  ...[
    [
      'offices',
      'Office',
      'Offices to let in Nairobi',
      'Looking for an office in Nairobi? Halisi’s own team visits each space, checks the owner and searches the title before it goes up.',
    ],
    [
      'godowns',
      'Godown',
      'Godowns to let in Nairobi',
      'Looking for a godown or warehouse in Nairobi? See loading bays, power and height. Our team visits and searches the title of each one first.',
    ],
    [
      'shops',
      'Shop',
      'Shops to let in Nairobi',
      'Looking for a shop in Nairobi? Halisi’s own team visits each space, checks the owner and searches the title before it goes up.',
    ],
  ].map(([path, type, name, text]) => ({
    path,
    name,
    text,
    start: 'find-' + type,
    view: `<h1>${name}</h1><p>${text}</p>`,
    read: part(TYPES[type].title, TYPES[type].list, {
      text: TYPES[type].text,
      more: '<a class="btn q" href="/guide">All questions</a>',
      open: true,
    }),
    data: [faq(TYPES[type].list)],
  })),
  {
    path: 'guide',
    name: 'Questions about renting in Nairobi',
    text: 'Plain answers before you rent an office, godown or shop in Nairobi: how to check the owner and the title, what “all in” means, power, size and VAT.',
    read: `<div class="faq-top"><div><h1>Ask before you sign.</h1><p>Plain answers for anybody about to rent a business space.</p><nav aria-label="Questions">${GUIDE.map(([h], i) => `<a href="#q${i + 1}">${h}</a>`).join('')}</nav></div><div class="faq-pic" aria-hidden="true">${['plan', 'pin', 'deed'].map((k) => `<img src="/img/doc-${k}-m.webp" alt="">`).join('')}</div></div>${GUIDE.map(([h, l], i) => part(h, l, { open: !i, id: 'q' + (i + 1) })).join('')}`,
    data: [faq(GUIDE.flatMap((g) => g[1]))],
  },
  {
    path: 'about',
    name: 'How we choose spaces in Nairobi',
    text: 'How Halisi finds, visits and checks offices, godowns and shops in Nairobi before they go up, and how to ask for yours to be listed.',
    view: '<h1>We go and see for ourselves.</h1><p>Every space with our name on it has had our feet on its floor. You show us the space. We read the papers: ID, title deed and KRA PIN side by side, then an official land search. We go and see it, test the power and take our own photos. Then people come to see it, on a day that suits you. Halisi is Swahili for genuine, and it is made by Vora.</p>',
  },
  {
    path: 'privacy',
    name: 'Privacy',
    text: 'What Halisi Spaces does with your details, and your rights under Kenya’s Data Protection Act.',
  },
  { path: 'terms', name: 'Terms', text: 'The terms for using Halisi Spaces, in plain words.' },
  {
    path: 'cookies',
    name: 'Cookies',
    text: 'Halisi Spaces sets no cookies. See what it keeps in your browser, and delete it.',
  },
];
for (const { path, name, text, start = path, view, read, data = [] } of PAGES)
  writeFileSync(
    new URL(path + '.html', dir),
    build(home, {
      start,
      title: `Halisi Spaces | ${name}`,
      text,
      url: `${SITE}/${path}`,
      view: view ?? (read ? '' : `<h1>${name}</h1><p>${text}</p>`),
      read,
      data: [crumb(name, path), ...data],
    }),
  );
writeFileSync(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(PAGES.length + 1 + ' pages and robots.txt written for ' + SITE);
