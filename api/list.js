// /spaces, /offices, /godowns and /shops: the list as it is this minute, already drawn when it arrives.
import { readFile } from 'node:fs/promises';
import { note, rows, send, use } from './_rows.js';
import { listed, readFilter } from '../public/js/pages.js';
const at = (n) => readFile(new URL(n, import.meta.url), 'utf8'),
  PAGE = {
    spaces: ['', () => at('../pages/spaces.html')],
    offices: ['Office', () => at('../pages/offices.html')],
    godowns: ['Godown', () => at('../pages/godowns.html')],
    shops: ['Shop', () => at('../pages/shops.html')],
  };
const put = (s, re, v) => {
  if (!re.test(s)) throw new Error('The list page changed, not found: ' + re);
  return s.replace(re, (_, a, b) => a + v + b);
};
const plain = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export async function list(name, query = '', db) {
  const [type, page] = PAGE[name],
    [html, l] = await Promise.all([page(), rows(db)]);
  if (!l || !html.includes('id="cnt"')) return html;
  use(l);
  readFilter(query, type);
  const r = listed(),
    map = new URLSearchParams(query).get('view') === 'map';
  let s = put(html, /(<h1 id="cnt"[^>]*>)[^<]*(<\/h1>)/, plain(r.count));
  s = put(s, /(<span id="kind">)[^<]*(<\/span>)/, plain(r.kind));
  s = put(s, /(<div id="res">)[\s\S]*?(<\/div><p class="fnote end">)/, map || !r.l.length ? '' : r.grid);
  return put(s, /()(<section id="read")/, note(l));
}
export default async function handler(req, res) {
  const { name, ...rest } = req.query;
  if (typeof name !== 'string' || !Object.hasOwn(PAGE, name)) return res.status(404).send('Not found');
  let html;
  try {
    html = await list(name, String(new URLSearchParams(rest)));
  } catch (e) {
    // the page still opens, and the browser fills it in
    console.error(e);
    html = await PAGE[name][1]();
  }
  send(res, 200, html);
}
