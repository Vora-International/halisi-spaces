// Makes the pages that stand on their own: /offices, /godowns, /shops, /guide, /about and the legal ones.
// Each is index.html with its own title, description, words and address. Run after every change: npm run pages
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { build, esc } from '../api/_page.js';
import '../api/_browser.js';
import { LOST } from '../public/js/pages.js';
import { SITE } from './site.mjs';
import { EMAIL, WHATSAPP } from '../public/js/config.js';
import { GUIDE, TYPES } from '../public/js/answers.js';
const dir = new URL('../public/', import.meta.url),
  file = new URL('index.html', dir);
// the front page carries the address too
let home = readFileSync(file, 'utf8').replace(
  /https:\/\/(halisi-spaces\.vercel\.app|[a-z-]+\.vorainternational\.com)/g,
  SITE,
);
writeFileSync(file, home);
// what each page looks like when it is drawn: made by scripts/draw.py
const drawn = new URL('../pages/views.json', import.meta.url),
  VIEWS = existsSync(drawn) ? JSON.parse(readFileSync(drawn, 'utf8')) : {};
// these are filled in for each visitor by api/list.js, so they stay out of public/
const LISTS = ['spaces', 'offices', 'godowns', 'shops'];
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
// the front page answers the first questions itself
const FIRST = [
  ...GUIDE[0][1].filter(([q]) => !/look for a space for me/.test(q)),
  GUIDE[1][1].find(([q]) => /owner is real/.test(q)),
];
home = home
  .replace(
    /<!--faq-->.*?<!--\/faq-->/s,
    () =>
      `<!--faq-->${part('Good to know', FIRST, { more: '<a class="btn q" href="/guide">All questions</a>', open: true, text: 'Short answers to what people ask us first.' })}<!--/faq-->`,
  )
  .replace(
    /<!--qdata-->.*?<!--\/qdata-->/s,
    () =>
      `<!--qdata--><script type="application/ld+json">${JSON.stringify(faq(FIRST)).replaceAll('<', '\\u003c')}</script><!--/qdata-->`,
  );
writeFileSync(file, home);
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
    read: part(TYPES[type].title, TYPES[type].list, {
      text: TYPES[type].text,
      more: '<a class="btn q" href="/guide">All questions</a>',
      open: true,
    }),
    data: [faq(TYPES[type].list)],
  })),
  {
    path: 'spaces',
    start: 'find',
    name: 'Spaces to let in Nairobi',
    text: 'Every office, godown and shop Halisi has visited and checked in Nairobi, with the full monthly cost, size and power.',
  },
  {
    path: 'list',
    name: 'Ask to be listed',
    text: 'Have an office, godown or shop to let in Kenya? Ask Halisi to list it. We visit it, photograph it and bring people to see it.',
  },
  {
    path: 'shortlist',
    name: 'Tell us what you need',
    text: 'Tell Halisi what your business needs, and our team looks for an office, godown or shop that fits.',
  },
  {
    path: 'saved',
    name: 'Saved spaces',
    text: 'The spaces you saved, side by side.',
    view: '<div style="min-height:100svh"></div>', // only this browser knows what was saved
    hide: true,
  },
  {
    path: '404',
    start: 'lost',
    name: 'Not found',
    text: 'This page is not here.',
    view: LOST,
    hide: true,
  },
  {
    path: 'guide',
    name: 'Questions about renting in Nairobi',
    text: 'Plain answers before you rent an office, godown or shop in Nairobi: how to check the owner and the title, what “all in” means, power, size and VAT.',
    read: `<div class="faq-top"><div><h1>Ask before you sign.</h1><p>Plain answers for anybody about to rent a business space.</p><nav aria-label="Questions">${GUIDE.map(([h], i) => `<a href="#q${i + 1}">${h}</a>`).join('')}</nav></div><div class="faq-pic" aria-hidden="true">${[
      ['plan', 'deed plan'],
      ['pin', 'PIN certificate'],
      ['deed', 'title deed'],
    ]
      .map(([k, n]) => `<img src="/img/doc-${k}-m.webp" alt="Sample ${n}. Marked sample, not real.">`)
      .join(
        '',
      )}</div></div>${GUIDE.map(([h, l], i) => part(h, l, { open: !i, id: 'q' + (i + 1) })).join('')}`,
    data: [faq(GUIDE.flatMap((g) => g[1]))],
  },
  {
    path: 'about',
    name: 'How we choose spaces in Nairobi',
    text: 'How Halisi finds, visits and checks offices, godowns and shops in Nairobi before they go up, and how to ask for yours to be listed.',
  },
  {
    path: 'privacy',
    name: 'Privacy',
    text: 'What Halisi Spaces does with your details, and your rights under Kenya’s Data Protection Act.',
  },
  { path: 'terms', name: 'Terms', text: 'The terms for using Halisi Spaces, in plain words: who we are, what we check, and how listings and visits work.' },
  {
    path: 'cookies',
    name: 'Cookies',
    text: 'Halisi Spaces sets no cookies. See what it keeps in your browser, and delete it.',
  },
];
for (const { path, name, text, start = path, view, read, data = [], hide } of PAGES)
  writeFileSync(
    new URL(path + '.html', LISTS.includes(path) ? new URL('../pages/', import.meta.url) : dir),
    build(home, {
      start,
      title: `Halisi Spaces | ${name}`,
      text,
      url: `${SITE}/${path}`,
      view: view || VIEWS[path] || '',
      hide,
      read,
      data: [crumb(name, path), ...data],
    }),
  );
// a short guide to the site for AI assistants that look for one
writeFileSync(
  new URL('llms.txt', dir),
  `# Halisi Spaces\n\n> ${GUIDE[0][1][0][1]}\n\nContact: ${EMAIL}, +${WHATSAPP}. Until the first real space is live, the spaces shown are samples and are marked as samples.\n\n## Pages\n\n${PAGES.filter(
    (p) => !p.hide,
  )
    .map((p) => `- [${p.name}](${SITE}/${p.path}): ${p.text}`)
    .join('\n')}\n\n## Questions\n\n${GUIDE.flatMap((g) => g[1])
    .map(([q, a]) => `### ${q}\n\n${a}`)
    .join('\n\n')}\n`,
);
writeFileSync(new URL('robots.txt', dir), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(PAGES.length + 1 + ' pages and robots.txt written for ' + SITE);
