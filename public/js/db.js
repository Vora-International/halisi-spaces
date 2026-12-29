// The database, reached through our own address (/db, see vercel.json), so the page talks to no other site.
// The key below is meant to be public. What anyone may read or change is decided inside the database.
const KEY = 'sb_publishable_YdhMMANBTeatWe7CmabhIQ_NotMb5zR',
  ME = 'halisi.staff';
export const PHOTOS = '/db/storage/v1/object/public/photos/';
let me = null;
try {
  me = JSON.parse(localStorage.getItem(ME));
} catch {}
// signing in or out in another tab counts here too
addEventListener('storage', (e) => {
  if (e.key !== ME) return;
  try {
    me = JSON.parse(e.newValue);
  } catch {}
});
const keep = (s) => {
  me = s && {
    access: s.access_token,
    refresh: s.refresh_token,
    until: Date.now() + s.expires_in * 1000,
    email: s.user?.email || me?.email || '',
  };
  try {
    me ? localStorage.setItem(ME, JSON.stringify(me)) : localStorage.removeItem(ME);
  } catch {}
};
export const signedIn = () => me?.email || '';
export class DbError extends Error {
  constructor(message, status = 0, code = '') {
    super(message);
    this.status = status;
    this.code = code;
  }
}
async function send(path, { method = 'GET', body, headers = {}, open, file } = {}) {
  let r;
  try {
    r = await fetch('/db' + path, {
      method,
      headers: {
        apikey: KEY,
        ...(!open && me ? { Authorization: 'Bearer ' + me.access } : {}),
        ...(body && !(body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body instanceof Blob ? body : body && JSON.stringify(body),
      signal: AbortSignal.timeout?.(body instanceof Blob ? 90000 : 20000),
    });
  } catch {
    throw new DbError('No connection. Check your internet and try again.');
  }
  if (file && r.ok) return r.blob();
  const text = await r.text();
  let d = null;
  try {
    d = text ? JSON.parse(text) : null;
  } catch {
    if (r.ok) throw new DbError('The database did not answer. Try again.', r.status);
  }
  if (!r.ok)
    throw new DbError(
      d?.message || d?.msg || d?.error_description || 'Something went wrong.',
      r.status,
      d?.code || d?.error_code || '',
    );
  return d;
}
// signed-in calls: a pass that is about to run out is renewed first
let renewing = null;
async function mine(path, o) {
  if (!me) throw new DbError('Please sign in.', 401);
  if (me.until - Date.now() < 60000) {
    renewing ||= send('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: me.refresh },
      open: true,
    })
      .then(keep, (e) => {
        if (e.status) keep(null);
        throw e.status ? new DbError('Please sign in again.', 401) : e;
      })
      .finally(() => (renewing = null));
    await renewing;
  }
  return send(path, o);
}
export async function signIn(email, password) {
  keep(
    await send('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email, password },
      open: true,
    }),
  );
  const who = await whoami();
  if (!who.role) {
    await signOut();
    throw new DbError('This account is not on our list yet. Ask Halisi for your link.', 403);
  }
  return who;
}
// a question or an order to one of the database's own functions
export const call = (name, body = {}) => mine('/rest/v1/rpc/' + name, { method: 'POST', body });
// your own password, changed while you are signed in
export const setPassword = (password) => mine('/auth/v1/user', { method: 'PUT', body: { password } });
export const whoami = () => call('whoami');
// what a visitor may do without signing in: ask us, and be counted
export const ask = (d) => send('/rest/v1/rpc/ask', { method: 'POST', body: d, open: true });
export const tell = (name, body) =>
  send('/rest/v1/rpc/' + name, { method: 'POST', body, open: true }).catch(() => {});
// opens a private link: the person picks a password, and that makes their sign-in
export const join = (token, password) =>
  send('/functions/v1/join', { method: 'POST', body: { token, password }, open: true });
// admins write to the tables. The database checks that they are admins
export const patch = (table, key, id, body) =>
  mine(`/rest/v1/${table}?${key}=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body });
export const insert = (table, body) =>
  mine('/rest/v1/' + table, { method: 'POST', body, headers: { Prefer: 'return=minimal' } });
export const remove = (table, id) =>
  mine(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
// an owner's own papers: a closed box, one folder for each owner
export const putPaper = (path, blob) =>
  mine('/storage/v1/object/papers/' + path, {
    method: 'POST',
    body: blob,
    headers: { 'Content-Type': blob.type },
  });
export const getPaper = (path) => mine('/storage/v1/object/authenticated/papers/' + path, { file: true });
export const dropPaper = (path) =>
  mine('/storage/v1/object/papers', { method: 'DELETE', body: { prefixes: [path] } });
export async function signOut() {
  try {
    await send('/auth/v1/logout?scope=local', { method: 'POST' });
  } catch {}
  keep(null);
}
export const COLS =
  'id,type,area,size,rent,service,was,power,bays,parking,ceiling,free,allowed_use,tenure,about,photos,docs_on,search_on,visit_on,status,step,closed,backup,water,internet,security,trucks,floor_load,lease,deposit,rise,vat';
export const liveRows = () =>
  send(`/rest/v1/spaces?select=${COLS}&status=eq.live&order=visit_on.desc,id.desc`, { open: true });
export const allRows = () =>
  mine(`/rest/v1/spaces?select=${COLS},space_private(owner_name,owner_phone,note)&order=updated_at.desc`);
const back = { Prefer: 'return=representation' };
export async function saveRow(id, row, secret) {
  const [r] = id
    ? await mine(`/rest/v1/spaces?id=eq.${id}&select=${COLS}`, { method: 'PATCH', body: row, headers: back })
    : await mine(`/rest/v1/spaces?select=${COLS}`, { method: 'POST', body: row, headers: back });
  if (!r) throw new DbError('That space is gone, or you may not change it.', 404);
  await mine('/rest/v1/space_private?on_conflict=space_id', {
    method: 'POST',
    body: { space_id: r.id, ...secret },
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
  });
  return r;
}
export const dropRow = (id) => mine(`/rest/v1/spaces?id=eq.${id}`, { method: 'DELETE' });
export const putPhoto = (name, blob) =>
  mine('/storage/v1/object/photos/' + name, {
    method: 'POST',
    body: blob,
    headers: { 'Content-Type': blob.type, 'Cache-Control': 'max-age=31536000' },
  });
export const dropPhotos = (names) =>
  names.length ? mine('/storage/v1/object/photos', { method: 'DELETE', body: { prefixes: names } }) : null;
// "abc.webp" also has a small one, "abc-m.webp"
export const smallOf = (n) => n.replace(/(\.\w+)$/, '-m$1');
