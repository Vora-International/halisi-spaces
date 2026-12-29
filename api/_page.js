// Turns the front page into any other page: its own title, words and address, readable without running anything.
// Used by scripts/pages.mjs for the fixed pages and by api/space.js for one space.
export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const swap = (s, a, b) => {
  if (!a.test(s)) throw new Error('index.html changed, not found: ' + a);
  return s.replace(a, b);
};
export function build(
  home,
  { start, title, name = title, text, url, image, view = '', read = '', rows = '', data = [], hide },
) {
  home = home.replace(/<!--qdata-->.*?<!--\/qdata-->\n?/s, ''); // the questions on the front page belong to it alone
  // every page says what it is. A page that search engines may not list says nothing
  const page = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': url + '#page',
    url,
    name: title,
    description: text,
    inLanguage: 'en-KE',
    isPartOf: { '@type': 'WebSite', name: 'Halisi Spaces', url: new URL('/', url).href },
  };
  home = swap(home, /<!--page-->.*?<!--\/page-->\n?/s, () => '');
  if (!hide) data = [page, ...data];
  const set = (re, v) => (s = swap(s, re, (_, a) => a + esc(v)));
  let s = swap(home, /<html lang="en-KE">/, `<html lang="en-KE" data-start="${start}">`);
  s = swap(s, /<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`);
  set(/(<meta name="description" content=")[^"]*/, text);
  set(/(<meta property="og:title" content=")[^"]*/, name);
  set(/(<meta property="og:description" content=")[^"]*/, text);
  set(/(<meta property="og:url" content=")[^"]*/, url);
  set(/(<link rel="canonical" href=")[^"]*/, url);
  if (image) set(/(<meta property="og:image" content=")[^"]*/, image);
  if (hide) s = swap(s, /<title>/, '<meta name="robots" content="noindex">\n<title>');
  // the front page waits folded up, and app.js unfolds it when somebody goes there
  s = swap(
    s,
    /<div id="home">([\s\S]*?)\n<\/div>\n<div id="view"([^>]*)>/,
    (_, a, b) =>
      `<template id="home-late"><div id="home">${a}\n</div></template>\n<div id="view"${b}>${view}`,
  );
  s = swap(s, /<header id="bar"[^>]*>/, () => '<header id="bar" class="page">');
  if (rows) s = swap(s, /<section id="read"/, () => rows + '<section id="read"');
  if (read)
    s = swap(
      s,
      /<section id="read" hidden><\/section>/,
      () => `<section id="read" class="wrap">${read}</section>`,
    );
  const more = data
    .map((d) => `<script type="application/ld+json">${JSON.stringify(d).replaceAll('<', '\\u003c')}</script>`)
    .join('');
  return swap(s, /<!--built-->/, () => more + '<!--built-->');
}
