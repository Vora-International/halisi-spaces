// Local server. Sends the same security headers as vercel.json, so problems show up before a deploy.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import { extname, join, normalize } from 'node:path';

const root = new URL('../public/', import.meta.url).pathname;
const rules = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url))).headers;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
// /db goes to the database, or to the stand-in the tests use: DB=http://localhost:3099
const db = process.env.DB;
process.env.ROWS_MS ??= db ? '0' : '20000'; // tests change the spaces and look at once
const port = Number(process.env.PORT || 3000);

process.on('uncaughtException', (e) => console.error(e)).on('unhandledRejection', (e) => console.error(e));
createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.startsWith('/db/')) {
    if (!db) return (res.statusCode = 503), res.end('{}');
    const parts = [];
    for await (const c of req) parts.push(c);
    const r = await fetch(db + req.url.slice(3), {
      method: req.method,
      headers: Object.fromEntries(
        Object.entries(req.headers).filter(([k]) => !/^(host|connection|content-length)$/.test(k)),
      ),
      body: parts.length ? Buffer.concat(parts) : undefined,
    }).catch(() => null);
    if (!r) return (res.statusCode = 502), res.end('{}');
    res.statusCode = r.status;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  if (path === '/sitemap.xml') {
    const { sitemap } = await import('../api/sitemap.js');
    res.setHeader('Content-Type', 'application/xml');
    return res.end(await sitemap(db));
  }
  // one space on its own address: /HS-0201
  const one = /^\/(HS-\d{4,})$/.exec(path);
  if (one) {
    const { page } = await import('../api/space.js');
    const out = await page(one[1], await readFile(root + 'index.html', 'utf8'), db);
    for (const r of rules)
      if (new RegExp('^' + r.source + '$').test(path))
        for (const h of r.headers) res.setHeader(h.key, h.value);
    res.statusCode = out.status;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(out.html);
  }
  // the lists are drawn for each visitor
  const which = /^\/(spaces|offices|godowns|shops)$/.exec(path)?.[1];
  if (which) {
    const { list } = await import('../api/list.js');
    for (const r of rules)
      if (new RegExp('^' + r.source + '$').test(path))
        for (const h of r.headers) res.setHeader(h.key, h.value);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(await list(which, new URL(req.url, 'http://x').search, db));
  }
  // /admin/checks is a tab of /admin
  path = path.replace(/^\/(owner|admin|team)\/[^/]+$/, '/$1');
  // /about opens about.html, the same as on Vercel
  const file = normalize(
    join(root, path.endsWith('/') ? path + 'index.html' : extname(path) ? path : path + '.html'),
  );
  for (const r of rules)
    if (new RegExp('^' + r.source + '$').test(path)) for (const h of r.headers) res.setHeader(h.key, h.value);
  try {
    if (!file.startsWith(root)) throw 0;
    let body = await readFile(file);
    // text is sent small, the same as on Vercel
    if (/\.(html|js|css|svg|xml|txt)$/.test(file) && /\bbr\b/.test(req.headers['accept-encoding'] || '')) {
      body = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
      res.setHeader('Content-Encoding', 'br');
    }
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(extname(path) ? 'Not found' : await readFile(root + '404.html'));
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
