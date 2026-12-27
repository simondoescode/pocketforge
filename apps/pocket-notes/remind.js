// Reminders. A plain script, because the page and the service worker (which runs while the app is closed) both load it.
//
// A web app can't set an alarm for later by itself. So the phone gives the reminder server (sources/pocket-notes/push)
// a list of times and nothing else, and it sends an empty push at each one. The words come from the notes on the phone.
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
  const NOTES = ['pocket-notes', 'notes', { keyPath: 'id' }], META = ['pocket-notes-reminders', 'meta'];
  const get = k => within(META, 'readonly', s => s.get(k)).then(v => (v instanceof IDBRequest ? undefined : v));
  const set = (k, v) => within(META, 'readwrite', s => { v === undefined ? s.delete(k) : s.put(v, k); });
  const all = () => within(NOTES, 'readonly', s => s.getAll());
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
  async function ring(reg, early = 0) {
    const now = Date.now() + early, due = [];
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
  function show(reg, n, quiet) {
    const [title = 'Reminder', ...rest] = plain(n.text.slice(0, 2000));
    return reg.showNotification(title.slice(0, 120), {
      body: rest.join('\n').slice(0, 300), tag: 'note-' + n.id, renotify: !quiet, silent: !!quiet, data: { id: n.id },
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
    told(id); await sync();
  }

  /** Give the server the times it should wake this phone. Resolves true if they are up to date there. */
  let queue = Promise.resolve();
  function sync(extra = {}) {
    return queue = queue.catch(() => {}).then(async () => {
      const server = await get('server'), sub = await get('sub'), dev = await get('dev');
      if (!server || !sub || !dev) return false;
      const now = Date.now(), times = new Set();
      for (const n of await all()) {
        if (!n.remind || n.deleted || (n.rang === n.remind)) continue;
        // A few turns ahead for repeats, in case the phone can't reach the server after one of them.
        for (let t = n.remind, i = 0; t && i < (n.repeat ? 5 : 1); t = next(t, n.repeat), i++) if (t > now) times.add(t);
      }
      const list = [...times].sort((a, b) => a - b).slice(0, 200), same = JSON.stringify([server, sub, list]);
      if (!extra.test && await get('sent') === same) return true;
      try {
        const r = await fetch(server + '/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dev, endpoint: sub, times: list, ...extra }) });
        if (!r.ok) throw new Error('server ' + r.status);
        await set('sent', same); return true;
      } catch (e) { console.warn('[reminders]', e.message); await set('sent'); return false; }
    });
  }

  /** A push arrived: ring what is due. Browsers insist that every push shows something. */
  async function pushed(reg) {
    const due = await ring(reg, 30e3);
    const test = await get('test');
    if (test && Date.now() - test < 5 * MIN) { await set('test'); await reg.showNotification('Reminders are working', { body: 'This came from your reminder server.', tag: 'test', icon: 'icons/icon-192.png', badge: 'icons/badge.png' }); }
    else if (!due.length) {
      const last = (await all()).filter(n => n.rang && !n.deleted).sort((a, b) => b.rang - a.rang)[0];
      if (last && Date.now() - last.rang < 10 * MIN) await show(reg, last, true);
      else await reg.showNotification('Pocket Notes', { body: 'You have a reminder. Tap to look.', tag: 'other', icon: 'icons/icon-192.png', badge: 'icons/badge.png' });
    }
    await sync();
  }
  self.pfRemind = { get, set, next, ring, act, sync, pushed };
})();
