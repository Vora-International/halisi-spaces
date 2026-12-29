// A stand-in for the database with the same answers and the same locks, so tests never touch real data.
import { createServer } from 'node:http';
let rows = [],
  secret = {},
  photos = {},
  n = 201,
  pass = 1,
  good = new Set();
const day = (k) => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10);
createServer(async (q, r) => {
  const c = [];
  for await (const x of q) c.push(x);
  const raw = Buffer.concat(c),
    u = new URL(q.url, 'http://x'),
    p = u.pathname,
    m = q.method,
    out = (s, b) => (r.writeHead(s, { 'Content-Type': 'application/json' }), r.end(b === undefined ? '' : JSON.stringify(b))),
    json = () => JSON.parse(raw.toString() || '{}'),
    tok = (q.headers.authorization || '').slice(7),
    staff = good.has(tok);
  if (p === '/test/reset') return (rows = []), (secret = {}), (photos = {}), (n = 201), out(200, {});
  if (p === '/test/expire') return good.clear(), out(200, {});
  if (p === '/test/state') return out(200, { rows, secret, photos: Object.keys(photos) });
  if (!q.headers.apikey && !p.includes('/object/public/')) return out(401, { message: 'No API key found in request' });
  if (tok && !staff && !p.startsWith('/auth/')) return out(401, { code: 'PGRST301', message: 'JWT expired' });
  if (p === '/auth/v1/token') {
    const b = json();
    if (u.searchParams.get('grant_type') === 'password' ? b.email !== 'team@halisi.test' || b.password !== 'right-one' : !String(b.refresh_token).startsWith('r'))
      return out(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    const t = 'a' + pass++;
    good.add(t);
    return out(200, { access_token: t, refresh_token: 'r' + pass, expires_in: 3600, user: { email: 'team@halisi.test' } });
  }
  if (p === '/auth/v1/logout') return good.delete(tok), out(204);
  if (p === '/rest/v1/rpc/am_staff') return staff ? out(200, true) : out(401, { message: 'no' });
  const id = (u.searchParams.get('id') || '').replace('eq.', '');
  if (p === '/rest/v1/spaces') {
    const ok = (x) => x.status !== 'live' || (x.docs_on && x.search_on && x.visit_on && x.photos.length);
    if (m === 'GET')
      return out(200, staff ? rows.map((x) => ({ ...x, space_private: secret[x.id] || null })) : rows.filter((x) => x.status === 'live' && x.visit_on >= day(90)));
    if (!staff) return out(401, { code: '42501', message: 'permission denied for table spaces' });
    if (m === 'DELETE') return (rows = rows.filter((x) => x.id !== id)), delete secret[id], out(204);
    const b = json(),
      was = rows.find((x) => x.id === id),
      x = m === 'POST' ? { id: 'HS-' + String(n++).padStart(4, '0'), ...b } : { ...was, ...b };
    if (!ok(x) || x.size > 5e6) return out(400, { code: '23514', message: 'violates check constraint' });
    rows = [x, ...rows.filter((y) => y.id !== x.id)];
    return out(m === 'POST' ? 201 : 200, [x]);
  }
  if (p === '/rest/v1/space_private') {
    if (!staff) return out(401, { code: '42501', message: 'permission denied' });
    const { space_id, ...b } = json();
    return (secret[space_id] = b), out(201);
  }
  if (p.startsWith('/storage/v1/object/public/photos/')) {
    const f = photos[p.split('/').pop()];
    return f ? (r.writeHead(200, { 'Content-Type': f.type }), r.end(f.data)) : out(404, {});
  }
  if (p.startsWith('/storage/v1/object/photos')) {
    if (!staff) return out(403, { message: 'new row violates row-level security policy' });
    if (m === 'DELETE') return json().prefixes.forEach((k) => delete photos[k]), out(200, []);
    if (raw.length > 3145728) return out(413, { message: 'too large' });
    if (!/^image\/(webp|jpeg)$/.test(q.headers['content-type'])) return out(415, { message: 'mime type not supported' });
    return (photos[p.split('/').pop()] = { type: q.headers['content-type'], data: raw }), out(200, { Key: p });
  }
  out(404, { message: 'not found ' + p });
}).listen(process.env.PORT || 3099, () => console.log('stand-in database ready'));
