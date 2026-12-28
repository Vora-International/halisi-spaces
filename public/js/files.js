// Papers an owner adds are kept on this device only, in the browser's own file store.
// Swap these three functions for calls to a server when there is one; the portal does not need to change.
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
export const putFile = (id, blob) => run('readwrite', (s) => s.put(blob, id));
export const getFile = (id) => run('readonly', (s) => s.get(id));
export const dropFile = (id) => run('readwrite', (s) => s.delete(id));
