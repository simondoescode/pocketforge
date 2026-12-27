// The notes database. A plain script, because the page and the service worker both load it, and both must agree on its version.
//   notes     the notes themselves
//   pictures  { id, blob, thumb, created }: a picture and a small copy of it. Notes point at them with ![caption](pn:id)
//             Voice notes are kept there too, with ids that start au.
//   words     { id, text }: what was read in each picture, for searching
//   inbox     things shared from other apps, until the page turns them into notes, and pieces of a recording until it is saved
(() => {
  const open = () => new Promise((res, rej) => {
    const r = indexedDB.open('pocket-notes', 3);
    r.onupgradeneeded = () => {
      const have = r.result.objectStoreNames;
      if (!have.contains('notes')) r.result.createObjectStore('notes', { keyPath: 'id' });
      if (!have.contains('pictures')) r.result.createObjectStore('pictures', { keyPath: 'id' });
      if (!have.contains('words')) r.result.createObjectStore('words', { keyPath: 'id' });
      if (!have.contains('inbox')) r.result.createObjectStore('inbox', { autoIncrement: true });
    };
    // An older copy of the app, open in another tab, can make this wait for as long as it stays open.
    r.onblocked = () => self.pfDb.blocked?.();
    // A newer version may take over from this one. This page can't save after that, so it loads the newer version.
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); if (self.document) setTimeout(() => location.reload(), 200); }; res(r.result); };
    r.onerror = () => rej(r.error);
  });
  /** Run `fn(store)` in one transaction, and give back what it returns once that is safely done. */
  async function within(store, mode, fn) {
    const db = await open();
    try {
      return await new Promise((res, rej) => { const t = db.transaction(store, mode); let out; t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out); t.onabort = t.onerror = () => rej(t.error); out = fn(t.objectStore(store)); });
    } finally { db.close(); }
  }
  self.pfDb = { open, within };
})();
