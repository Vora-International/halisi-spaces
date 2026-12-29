// Papers an owner adds. Signed in, they go to a closed box in the database that only the owner and Halisi can open.
// In the sample portal they stay in this browser.
import { isLive, state } from './store.js';
import { putPaper, getPaper, dropPaper } from './db.js';
const open = () =>
  new Promise((ok, no) => {
    const r = indexedDB.open('halisi.files', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
const run = async (mode, fn) => {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction('f', mode),
      q = fn(t.objectStore('f'));
    t.oncomplete = () => (db.close(), ok(q.result));
    t.onerror = t.onabort = () => (db.close(), no(t.error));
  });
};
const path = (id, owner = state().me.id) => `${owner}/${id}`;
export const putFile = (id, blob) =>
  isLive() ? putPaper(path(id), blob) : run('readwrite', (s) => s.put(blob, id));
export const getFile = (id, owner) =>
  isLive() ? getPaper(path(id, owner)) : run('readonly', (s) => s.get(id));
export const dropFile = (id) => (isLive() ? dropPaper(path(id)) : run('readwrite', (s) => s.delete(id)));
