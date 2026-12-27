// Where notes live. LocalStore keeps them on this device (IndexedDB). RemoteStore shows the notes on a
// connected phone: it holds them in memory only, and sends every change to the phone to be saved there.
//
// A note: { id, text, pinned, created, updated, deleted (time it went in the bin, or null), rev, by }
// remind, repeat and rang are its reminder (see remind.js).
// `rev` goes up with every change. `by` is who last changed the words, so two devices can't quietly overwrite each other.

export const newId = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
const BIN_DAYS = 30;

export class Emitter {
  #h = new Map();
  on(ev, fn) { if (!this.#h.has(ev)) this.#h.set(ev, new Set()); this.#h.get(ev).add(fn); return () => this.#h.get(ev).delete(fn); }
  emit(ev, ...a) { for (const fn of [...(this.#h.get(ev) || [])]) fn(...a); }
}

const REPEATS = ['', 'day', 'week', 'month'];
const num = (v, d) => (Number.isFinite(v) ? v : d);

/** Make sure anything read from a file or another device is a well-formed note. */
export function clean(n) {
  if (!n || typeof n.id !== 'string' || !/^[\w-]{1,64}$/.test(n.id) || typeof n.text !== 'string') return null;
  const now = Date.now();
  return {
    id: n.id, text: n.text, pinned: !!n.pinned, created: num(n.created, now), updated: num(n.updated, now),
    deleted: Number.isFinite(n.deleted) ? n.deleted : null, rev: num(n.rev, 1),
    remind: num(n.remind, null), repeat: REPEATS.includes(n.repeat) ? n.repeat : '', rang: num(n.rang, null), by: typeof n.by === 'string' ? n.by : 'phone'
  };
}

export class LocalStore extends Emitter {
  notes = new Map();
  remote = false;
  #db; #bc;

  async open() {
    this.#db = await new Promise((res, rej) => {
      const r = indexedDB.open('pocket-notes', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('blocked'));
    });
    for (const n of await this.#read(s => s.getAll())) this.notes.set(n.id, n);
    const old = Date.now() - BIN_DAYS * 864e5;
    for (const n of this.notes.values()) if (n.deleted && n.deleted < old) await this.apply({ id: n.id, purge: true });
    // The app open twice on one device: keep both copies up to date.
    if ('BroadcastChannel' in globalThis) {
      this.#bc = new BroadcastChannel('pocket-notes');
      this.#bc.onmessage = async e => {
        const n = await this.#read(s => s.get(e.data));
        if (n) this.notes.set(n.id, n); else this.notes.delete(e.data);
        this.emit('change', e.data);
      };
    }
    return this;
  }
  #read(ask) {
    return new Promise((res, rej) => {
      const r = ask(this.#db.transaction('notes').objectStore('notes'));
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  #write(put, gone = []) {
    return new Promise((res, rej) => {
      const t = this.#db.transaction('notes', 'readwrite'), s = t.objectStore('notes');
      put.forEach(n => s.put(n)); gone.forEach(id => s.delete(id));
      t.oncomplete = () => { for (const id of [...put.map(n => n.id), ...gone]) this.#bc?.postMessage(id); res(); };
      t.onerror = t.onabort = () => rej(t.error || new Error('Not saved'));
    });
  }

  /** Change a note from this device. */
  edit(id, set) { return this.#guard(this.apply({ id, set, base: this.notes.get(id)?.rev })); }
  purge(id) { return this.#guard(this.apply({ id, purge: true })); }
  #guard(p) { return p.catch(e => { console.error(e); this.emit('trouble'); }); }

  /** Apply a change from here or a connected computer. Resolves once it is safely on disk. */
  async apply({ id, set = {}, base, purge }, by = 'phone') {
    if (purge) {
      this.notes.delete(id); this.emit('change', id);
      await this.#write([], [id]);
      return null;
    }
    const cur = this.notes.get(id), now = Date.now(), put = [];
    const words = typeof set.text === 'string' && set.text !== cur?.text;
    // Both sides changed the words since they last agreed: keep this device's version as its own note.
    if (cur && words && cur.rev !== base && cur.by !== by && cur.text.trim()) {
      const copy = { ...cur, id: newId(), text: cur.text.replace(/^[^\n]*/, t => t + ' (other version)'), pinned: false, rev: 1 };
      this.notes.set(copy.id, copy); put.push(copy);
    }
    const n = { ...(cur || { id, text: '', pinned: false, created: now, updated: now, deleted: null, rev: 0, by }) };
    if (words) { n.text = set.text; n.updated = now; n.by = by; if (by !== 'phone') n.deleted = null; }
    if ('pinned' in set) n.pinned = !!set.pinned;
    if ('deleted' in set) n.deleted = Number.isFinite(set.deleted) ? set.deleted : null;
    if ('remind' in set) { n.remind = num(set.remind, null); n.repeat = n.remind && REPEATS.includes(set.repeat) ? set.repeat : ''; n.rang = null; }
    n.rev++;
    this.notes.set(id, n); put.push(n);
    for (const p of put) this.emit('change', p.id);
    await this.#write(put);
    return n;
  }

  /** Add notes from a backup. The newer version of a note wins, and nothing is removed. */
  async restore(list) {
    const put = [];
    for (const raw of list) {
      const n = clean(raw); if (!n) continue;
      const cur = this.notes.get(n.id);
      if (cur && cur.updated >= n.updated) continue;
      n.rev = (cur?.rev || 0) + 1; n.by = 'phone';
      if (n.remind && n.remind < Date.now()) n.rang = n.remind;   // don't ring for the past
      put.push(n);
    }
    await this.#write(put);
    for (const n of put) { this.notes.set(n.id, n); this.emit('change', n.id); }
    return put.length;
  }
}

export class RemoteStore extends Emitter {
  notes = new Map();
  remote = true;
  loaded = false;
  #link; #wait = new Map(); #sent = new Map(); #timer = 0;

  constructor(link) {
    super();
    this.#link = link;
    link.on('up', () => {
      // Anything the phone never confirmed goes again.
      for (const [id, op] of this.#sent) this.#wait.set(id, this.#merge(op, this.#wait.get(id)));
      this.#sent.clear();
      this.incoming = new Map();
    });
    link.on('msg', m => this.#got(m));
  }
  get unsaved() { return this.#wait.size + this.#sent.size; }
  #busy(id) { return this.#wait.has(id) || this.#sent.has(id); }
  #merge(a, b) { return b ? (b.purge ? b : { ...b, purge: false, set: { ...a.set, ...b.set }, base: a.base }) : a; }

  edit(id, set) {
    const cur = this.notes.get(id), now = Date.now();
    const n = { ...(cur || { id, text: '', pinned: false, created: now, updated: now, deleted: null, rev: 0, by: 'computer' }), ...set };
    if ('text' in set) n.updated = now;
    this.notes.set(id, n);
    this.#queue({ id, set, base: cur?.rev });
  }
  purge(id) { const base = this.notes.get(id)?.rev; this.notes.delete(id); this.#queue({ id, purge: true, base }); }
  #queue(op) {
    const had = this.#wait.get(op.id);
    this.#wait.set(op.id, had ? this.#merge(had, op) : op);
    this.emit('change', op.id); this.emit('unsaved');
    clearTimeout(this.#timer); this.#timer = setTimeout(() => this.flush(), 300);
  }
  flush() {
    if (!this.#link.up || !this.loaded) return;
    for (const [id, op] of this.#wait) {
      if (this.#sent.has(id)) continue;   // one at a time per note, so `base` is always right
      this.#wait.delete(id); this.#sent.set(id, op);
      this.#link.send({ t: 'op', op });
    }
  }
  #got(m) {
    if (m.t === 'notes') {
      for (const raw of m.list) { const n = clean(raw); if (n) this.incoming.set(n.id, n); }
      if (!m.done) return;
      for (const id of this.notes.keys()) if (!this.incoming.has(id) && !this.#busy(id)) this.notes.delete(id);
      for (const [id, n] of this.incoming) if (!this.#busy(id)) this.notes.set(id, n);
      this.loaded = true;
      this.emit('change', null); this.flush();
    } else if (m.t === 'note') {
      if (this.#busy(m.id)) return;       // the phone compares versions when ours arrives
      const n = clean(m.note);
      if (n) this.notes.set(m.id, n); else this.notes.delete(m.id);
      this.emit('change', m.id);
    } else if (m.t === 'ack') {
      this.#sent.delete(m.id);
      const n = clean(m.note), next = this.#wait.get(m.id);
      if (next) { next.base = n?.rev; if (n && this.notes.has(m.id)) this.notes.get(m.id).rev = n.rev; this.flush(); }
      else { if (n) this.notes.set(m.id, n); else this.notes.delete(m.id); this.emit('change', m.id); }
      this.emit('unsaved');
    } else if (m.t === 'nack') {
      const op = this.#sent.get(m.id); this.#sent.delete(m.id);
      if (op) this.#wait.set(m.id, this.#merge(op, this.#wait.get(m.id)));
      this.emit('unsaved'); this.emit('trouble');
      setTimeout(() => this.flush(), 5000);
    }
  }
}
