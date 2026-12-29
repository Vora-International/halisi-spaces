// The database on this computer, for tests: the real rules from database/*.sql on a real Postgres, reached
// through a real PostgREST. Only signing in and keeping files are played by this script.
// Needs: postgres running, `psql` as the user postgres, and PostgREST at POSTGREST=/path/to/postgrest
import { createServer } from 'node:http';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
const SECRET = 'a-secret-only-for-tests-on-this-computer',
  REST = 3098,
  here = (f) => new URL('../' + f, import.meta.url),
  su = (args, input) =>
    execFileSync('su', ['postgres', '-c', args], { input, stdio: ['pipe', 'pipe', 'pipe'] })
      .toString()
      .trim(),
  sql = (q) => su('psql -qtAX -v ON_ERROR_STOP=1 halisi_test', q),
  lit = (s) => `'${String(s).replaceAll("'", "''")}'`;
su('dropdb --if-exists --force halisi_test');
su('psql -q', 'drop role if exists anon, authenticated, service_role, authenticator;');
su('createdb halisi_test');
for (const f of [
  'tests/local.sql',
  'database/1-spaces.sql',
  'database/2-close-setup-function.sql',
  'database/3-portals.sql',
])
  sql(readFileSync(here(f), 'utf8'));
const rest = spawn(process.env.POSTGREST || 'postgrest', [], {
  env: {
    ...process.env,
    PGRST_DB_URI: 'postgres://authenticator:x@localhost:5432/halisi_test',
    PGRST_DB_SCHEMAS: 'public',
    PGRST_DB_ANON_ROLE: 'anon',
    PGRST_JWT_SECRET: SECRET,
    PGRST_SERVER_PORT: REST,
    PGRST_LOG_LEVEL: 'crit',
  },
  stdio: 'inherit',
});
process.on('exit', () => rest.kill());
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit());
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'),
  jwt = (claims) => {
    const head = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(claims);
    return head + '.' + createHmac('sha256', SECRET).update(head).digest('base64url');
  };
let photos = {},
  papers = {},
  passes = new Map(), // refresh token to person
  dead = new Set();
const reset = () => {
  sql(`truncate auth.users, public.owners, public.spaces, private.invites, public.searches, public.feed, storage.objects cascade; delete from public.requests; delete from private.staff;
    alter sequence public.space_number restart 201;
    insert into private.staff (email, name, role) values ('team@halisi.test', 'Amina Boss', 'admin');
    insert into auth.users (email, email_confirmed_at, pass) values ('team@halisi.test', now(), 'right-one'), ('stranger@halisi.test', now(), 'right-one');`);
  photos = {};
  papers = {};
};
reset();
createServer(async (q, r) => {
  const c = [];
  for await (const x of q) c.push(x);
  const raw = Buffer.concat(c),
    u = new URL(q.url, 'http://x'),
    p = u.pathname,
    m = q.method,
    out = (s, b) => (
      r.writeHead(s, { 'Content-Type': 'application/json' }), r.end(b === undefined ? '' : JSON.stringify(b))
    ),
    json = () => JSON.parse(raw.toString() || '{}'),
    tok = (q.headers.authorization || '').slice(7),
    uid = tok && !dead.has(tok) ? JSON.parse(Buffer.from(tok.split('.')[1], 'base64url')).sub : '';
  try {
    if (p === '/test/reset') return reset(), out(200, {});
    if (p === '/test/expire') return passes.forEach((v) => dead.add(v.access)), out(200, {});
    if (p === '/test/sql')
      return out(200, JSON.parse(sql(`select coalesce(jsonb_agg(x), '[]') from (${raw}) x`)));
    if (p === '/test/do') return sql(raw.toString()), out(200, {});
    if (p === '/test/state')
      return out(200, {
        rows: JSON.parse(
          sql(`select coalesce(jsonb_agg(s order by created_at desc), '[]') from public.spaces s`),
        ),
        secret: JSON.parse(
          sql(`select coalesce(jsonb_object_agg(space_id, s), '{}') from public.space_private s`),
        ),
        photos: Object.keys(photos),
        papers: Object.keys(papers),
      });
    if (!q.headers.apikey && !p.includes('/object/public/'))
      return out(401, { message: 'No API key found in request' });
    if (tok && dead.has(tok) && !p.startsWith('/auth/'))
      return out(401, { code: 'PGRST301', message: 'JWT expired' });
    if (p === '/auth/v1/token') {
      const b = json(),
        id =
          u.searchParams.get('grant_type') === 'password'
            ? sql(
                `select id from auth.users where email = ${lit(b.email.toLowerCase())} and pass = ${lit(b.password)}`,
              )
            : passes.get(b.refresh_token)?.id;
      if (!id)
        return out(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      const access = jwt({
          sub: id,
          role: 'authenticated',
          exp: Math.floor(Date.now() / 1000) + 3600,
          n: randomUUID(),
        }),
        refresh = randomBytes(8).toString('hex');
      passes.set(refresh, { id, access });
      return out(200, {
        access_token: access,
        refresh_token: refresh,
        expires_in: 3600,
        user: { email: sql(`select email from auth.users where id = ${lit(id)}`) },
      });
    }
    if (p === '/auth/v1/logout') return dead.add(tok), out(204);
    if (p === '/auth/v1/user' && m === 'PUT') {
      if (!uid) return out(401, { message: 'JWT expired' });
      return sql(`update auth.users set pass = ${lit(json().password)} where id = ${lit(uid)}`), out(200, {});
    }
    // the same steps as supabase/functions/join
    if (p === '/functions/v1/join') {
      const { token, password } = json();
      if (!/^[0-9a-f]{64}$/.test(token))
        return out(400, { message: 'This link is not right. Ask Halisi for a new one.' });
      if (String(password).length < 10) return out(400, { message: 'Please use 10 to 72 letters.' });
      const who = JSON.parse(sql(`select public.claim_invite(${lit(token)})`) || 'null');
      if (!who)
        return out(410, { message: 'This link was used already, or is too old. Ask Halisi for a new one.' });
      const id = sql(
        `insert into auth.users (email, email_confirmed_at, pass) values (${lit(who.email)}, now(), ${lit(password)}) on conflict (email) do update set pass = excluded.pass returning id`,
      );
      sql(`select public.finish_invite(${lit(token)}, ${lit(id)})`);
      return out(200, { email: who.email });
    }
    if (p.startsWith('/rest/v1/')) {
      const a = await fetch(`http://localhost:${REST}${p.slice(8)}${u.search}`, {
        method: m,
        headers: Object.fromEntries(
          Object.entries(q.headers).filter(([k]) =>
            ['authorization', 'content-type', 'prefer', 'accept'].includes(k),
          ),
        ),
        body: raw.length ? raw : undefined,
      });
      r.writeHead(a.status, { 'Content-Type': a.headers.get('content-type') || 'application/json' });
      return r.end(Buffer.from(await a.arrayBuffer()));
    }
    // files: Postgres says who may, this script keeps the bytes
    const may = (q2) => {
        try {
          return sql(
            `begin; set local role ${uid ? 'authenticated' : 'anon'}; set local request.jwt.claims = ${lit(JSON.stringify({ sub: uid }))}; ${q2}; commit;`,
          );
        } catch {
          return null;
        }
      },
      pub = /^\/storage\/v1\/object\/public\/photos\/(.+)$/.exec(p),
      mine = /^\/storage\/v1\/object\/authenticated\/papers\/(.+)$/.exec(p),
      put = /^\/storage\/v1\/object\/(photos|papers)\/(.+)$/.exec(p),
      del = m === 'DELETE' && /^\/storage\/v1\/object\/(photos|papers)$/.exec(p),
      box = (n) => (n === 'photos' ? photos : papers),
      give = (f) => (f ? (r.writeHead(200, { 'Content-Type': f.type }), r.end(f.data)) : out(404, {}));
    if (pub) return give(photos[pub[1]]);
    if (mine)
      return may(`select id from storage.objects where bucket_id = 'papers' and name = ${lit(mine[1])}`)
        ? give(papers[mine[1]])
        : out(400, { message: 'Object not found' });
    if (del) {
      for (const k of json().prefixes)
        if (
          may(`delete from storage.objects where bucket_id = '${del[1]}' and name = ${lit(k)} returning id`)
        )
          delete box(del[1])[k];
      return out(200, []);
    }
    if (put && m === 'POST') {
      const [, b, k] = put,
        [max, types] = sql(
          `select file_size_limit || '|' || array_to_string(allowed_mime_types, ',') from storage.buckets where id = '${b}'`,
        ).split('|');
      if (raw.length > +max) return out(413, { message: 'The object exceeded the maximum allowed size' });
      if (!types.split(',').includes(q.headers['content-type']))
        return out(415, { message: `mime type ${q.headers['content-type']} is not supported` });
      if (may(`insert into storage.objects (bucket_id, name) values ('${b}', ${lit(k)})`) === null)
        return out(403, { message: 'new row violates row-level security policy' });
      return (box(b)[k] = { type: q.headers['content-type'], data: raw }), out(200, { Key: p });
    }
    out(404, { message: 'not found ' + p });
  } catch (x) {
    console.error(p, String(x.stderr || x));
    out(500, { message: String(x.stderr || x) });
  }
}).listen(process.env.PORT || 3099, () => console.log('local database ready'));
