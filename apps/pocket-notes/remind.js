// Reminders. A plain script, because the page and the service worker (which handles the notification's buttons) both load it.
//
// There is no server, and a web app can't set an alarm for later by itself. So these ring while the app is open (or
// still alive in the background), and the reminder is also handed to the phone's calendar, which rings regardless.
//
// On a note: `remind` is when it next rings, `repeat` is '', 'day', 'week' or 'month', and `rang` is the last time that rang.
(() => {
  const MIN = 60e3;
  const open = (name, store, key) => new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(store, key);
    r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => rej(r.error);
  });
  /** Run `fn(store)` in one transaction, and give back what it returns once that is safely done. */
  async function within([name, store, key], mode, fn) {
    const db = await open(name, store, key);
    try {
      return await new Promise((res, rej) => { const t = db.transaction(store, mode); let out; t.oncomplete = () => res(out?.result ?? out); t.onabort = t.onerror = () => rej(t.error); out = fn(t.objectStore(store)); });
    } finally { db.close(); }
  }
  const NOTES = ['pocket-notes', 'notes', { keyPath: 'id' }];
  const told = id => { if (!('BroadcastChannel' in self)) return; const b = new BroadcastChannel('pocket-notes'); b.postMessage(id); b.close(); };

  /** The next turn of a repeating reminder, by the clock on the wall, so 9:00 stays 9:00 when the clocks change. */
  function next(at, repeat, after = at) {
    const d = new Date(at), day = d.getDate();
    for (let i = 1; i < 4000; i++) {
      const n = new Date(at);
      if (repeat === 'day') n.setDate(day + i); else if (repeat === 'week') n.setDate(day + 7 * i);
      else if (repeat === 'month') { n.setDate(1); n.setMonth(d.getMonth() + i); n.setDate(Math.min(day, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate())); }
      else return null;
      if (+n > after) return +n;
    }
    return null;
  }
  const plain = md => md.replace(/```[^\n]*\n?/g, '').split('\n').map(l => l.replace(/^\s*(?:>\s*|#{1,6}\s+|[-*+]\s+(?:\[[ xX]\]\s*)?|\d+[.)]\s+)*/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(^|[^\\])(\*\*|~~|[*`])/g, '$1').replace(/\\([^\w\s])/g, '$1').trim()).filter(Boolean);

  /** Ring everything that is due. Each reminder is claimed in a single step, so the page and the worker can't both ring it. */
  async function ring(reg) {
    const now = Date.now(), due = [];
    await within(NOTES, 'readwrite', s => {
      s.getAll().onsuccess = e => {
        for (const n of e.target.result) {
          if (!n.remind || n.deleted || n.remind > now || n.rang === n.remind) continue;
          n.rang = n.remind; n.rev = (n.rev || 0) + 1;
          if (n.repeat) n.remind = next(n.remind, n.repeat, now) ?? n.remind;
          s.put(n); due.push(n);
        }
      };
    });
    for (const n of due) { told(n.id); await show(reg, n).catch(console.error); }
    return due;
  }
  function show(reg, n) {
    const [title = 'Reminder', ...rest] = plain(n.text.slice(0, 2000));
    return reg.showNotification(title.slice(0, 120), {
      body: rest.join('\n').slice(0, 300), tag: 'note-' + n.id, renotify: true, data: { id: n.id },
      icon: 'icons/icon-192.png', badge: 'icons/badge.png', timestamp: n.rang, requireInteraction: true,
      actions: n.repeat ? [] : [{ action: 'done', title: 'Done' }, { action: 'later', title: 'In 1 hour' }]
    });
  }
  /** Change a note's reminder from a notification button, when the app may be closed. */
  async function act(id, what) {
    await within(NOTES, 'readwrite', s => {
      s.get(id).onsuccess = e => {
        const n = e.target.result; if (!n) return;
        n.remind = what === 'later' ? Date.now() + 60 * MIN : null; n.rang = null; n.rev = (n.rev || 0) + 1; s.put(n);
      };
    });
    told(id);
  }

  self.pfRemind = { next, ring, act };
})();
