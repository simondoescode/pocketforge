// Backups that happen by themselves, into a folder the person picks once. Nothing leaves the device: it is the app writing files.
//
// In the picked folder, each device has a folder of its own ("Pocket Notes", then "Pocket Notes 2" and so on):
//   notes-monday.json …   every note, one file for each day of the week. A phone can be cut off half way through writing a
//                         file, so yesterday's is never touched while today's is written.
//   pictures/             each picture and recording, written once
import { ENDINGS } from './pics.js';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], HOUR = 36e5, NAME = 'Pocket Notes';
const TYPES = Object.fromEntries(Object.entries(ENDINGS).map(([type, end]) => [end, type]));
/** The picture that a file name stands for, or '' if it isn't one of ours. */
const idOf = name => { const m = /^([\w-]{1,64})\.(\w{2,5})$/.exec(name); return m && TYPES[m[2]] ? m[1] : ''; };

// The folder is remembered in a small database of its own, so that the notes database needs no new version for it.
async function shelf(mode, fn) {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('pocket-notes-folder', 1); r.onupgradeneeded = () => r.result.createObjectStore('folder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  try { return await new Promise((res, rej) => { const t = db.transaction('folder', mode), r = fn(t.objectStore('folder')); t.oncomplete = () => res(r.result); t.onerror = t.onabort = () => rej(t.error); }); } finally { db.close(); }
}
const missing = e => { if (e.name === 'NotFoundError') return null; throw e; };
async function write(dir, name, data) {
  const f = await dir.getFileHandle(name, { create: true }), w = await f.createWritable();
  try { await w.write(data); await w.close(); } catch (e) { w.abort?.().catch(() => {}); throw e; }
  // Some storage apps report a size late or not at all, so read the file before calling it wrong.
  const back = await f.getFile(); if (back.size !== data.size && (await back.arrayBuffer()).byteLength !== data.size) throw new Error('The file came out the wrong size');
}
async function read(dir, name) {
  const f = await dir.getFileHandle(name).catch(missing); if (!f) return null;
  try { const d = JSON.parse(await (await f.getFile()).text()); return d.app === 'pocket-notes' && Array.isArray(d.notes) ? d : { broken: true }; } catch { return { broken: true }; }
}
/** The newest whole backup in one device's folder, or null. */
async function newest(dir) {
  const all = await Promise.all(DAYS.map(d => read(dir, `notes-${d}.json`)));
  return all.filter(d => d && !d.broken).sort((a, b) => b.saved - a.saved)[0] || null;
}

export const canPick = () => 'showDirectoryPicker' in globalThis && 'indexedDB' in globalThis;
const pick = mode => showDirectoryPicker({ id: 'pocket-notes', mode, startIn: 'documents' }).catch(e => { if (e.name === 'AbortError') return null; throw e; });

export class Backup {
  root = null; state = 'off';   // 'off', 'on', 'ask' (the browser wants to be asked again) or 'failed'
  #busy = null; #memo; #gather; #tell;
  /** gather() gives { mark, json(), pictures: Map of id to a function that gets its blob }. tell() is called when the state changes. */
  constructor({ memo, gather, tell }) { this.#memo = memo; this.#gather = gather; this.#tell = tell; }

  get last() { return +this.#memo('folder-last') || 0; }
  get name() { return this.root?.name || ''; }
  #set(s) { if (this.state !== s) { this.state = s; this.#tell(s); } }

  async open() {
    if (!canPick()) return;
    this.root = await shelf('readonly', s => s.get('root')) || null; if (!this.root) return;
    this.#set(await this.#may() ? 'on' : 'ask');
  }
  async #may() { return !this.root.queryPermission || await this.root.queryPermission({ mode: 'readwrite' }) === 'granted'; }

  /** Pick the folder. Gives back the folder's other backups, or null if the person changed their mind. */
  async choose() {
    const root = await pick('readwrite'); if (!root) return null;
    await this.#busy?.catch(() => {});
    const old = await backupsIn(root), me = this.#me();
    await shelf('readwrite', s => s.put(root, 'root')); this.root = root; this.#memo('folder-mark', null); this.#memo('folder-last', null); this.#set('on');
    return old.filter(b => b.data.device !== me);
  }
  /** Ask the browser again. It only allows that straight after a tap. */
  async allow() {
    if (this.root.requestPermission && await this.root.requestPermission({ mode: 'readwrite' }) !== 'granted') return false;
    this.#set('on'); return true;
  }
  async stop() { await this.#busy?.catch(() => {}); await shelf('readwrite', s => s.delete('root')); this.root = null; this.#memo('folder-mark', null); this.#memo('folder-last', null); this.#set('off'); }

  #me() { let id = this.#memo('device'); if (!id) this.#memo('device', id = crypto.randomUUID()); return id; }

  /** Back up if anything has changed and the last one is old enough. */
  async due(age = HOUR) {
    if (!this.root || this.#busy || Date.now() - this.last < age) return;
    if (!await this.#may()) return this.#set('ask');
    const g = this.#gather(); if (!g || g.mark === this.#memo('folder-mark')) return;
    await this.now(g).catch(() => {});
  }
  now(g = this.#gather()) {
    return this.#busy ||= (async () => {
      try {
        // Only one open copy of the app writes at a time.
        const run = () => this.#run(g); await (navigator.locks ? navigator.locks.request('pocket-notes-backup', run) : run());
        this.#memo('folder-mark', g.mark); this.#memo('folder-last', Date.now()); this.#set('on');
      } catch (e) { globalThis.pfFault?.note(e); console.error(e); this.#set(e.name === 'NotAllowedError' ? 'ask' : 'failed'); throw e; }
      finally { this.#busy = null; }
    })();
  }

  async #run(g) {
    const dir = await this.#mine(), pics = await dir.getDirectoryHandle('pictures', { create: true }), have = new Map();
    for await (const name of pics.keys()) if (idOf(name)) have.set(idOf(name), name);
    // If the last run was cut off while writing a picture, that one can't be trusted.
    const half = this.#memo('folder-half'); if (half) have.delete(idOf(half));
    for (const [id, get] of g.pictures) {
      if (have.has(id)) continue;
      const b = await get(); if (!b) continue;
      const name = `${id}.${ENDINGS[b.type] || 'jpg'}`; this.#memo('folder-half', name); await write(pics, name, b); this.#memo('folder-half', null);
    }
    await write(dir, `notes-${DAYS[new Date().getDay()]}.json`, new Blob([g.json(this.#me())], { type: 'application/json' }));
    await this.#sweep(dir, pics, have, g.pictures);
  }
  /** This device's own folder, so that two devices, or a new phone with no notes yet, never write over each other's backups. */
  async #mine() {
    const me = this.#me();
    for (let i = 1; i < 50; i++) {
      const name = i > 1 ? `${NAME} ${i}` : NAME, dir = await this.root.getDirectoryHandle(name).catch(missing);
      if (!dir) return this.root.getDirectoryHandle(name, { create: true });
      const n = await newest(dir); if (n ? n.device === me : await empty(dir)) return dir;
    }
    throw new Error('Too many backups in that folder');
  }
  /** Take away pictures that none of the week's backups use any more. */
  async #sweep(dir, pics, have, used) {
    const spare = [...have].filter(([id]) => !used.has(id)); if (!spare.length) return;
    const week = await Promise.all(DAYS.map(d => read(dir, `notes-${d}.json`))); if (week.some(d => d?.broken)) return;
    const text = week.filter(Boolean).map(d => JSON.stringify(d.pictures || []) + d.notes.map(n => n.text).join('\n')).join('\n');
    for (const [id, name] of spare) if (!text.includes(id)) await pics.removeEntry(name).catch(() => {});
  }
}
async function empty(dir) { for await (const k of dir.keys()) if (k !== 'pictures') return false; return true; }

/** Every device's newest backup in a folder, oldest first: [{ data, ids, picture(id) }]. The folder may also be one device's own. */
async function backupsIn(root) {
  const dirs = [root], out = []; for await (const [name, h] of root.entries()) if (h.kind === 'directory' && /^Pocket Notes( \d+)?$/.test(name)) dirs.push(h);
  for (const dir of dirs) {
    const data = await newest(dir); if (!data) continue;
    const files = new Map(), pics = await dir.getDirectoryHandle('pictures').catch(missing);
    if (pics) for await (const [name, h] of pics.entries()) if (h.kind === 'file' && idOf(name)) files.set(idOf(name), h);
    out.push({ data, ids: [...files.keys()], picture: async id => { const h = files.get(id); return new Blob([await (await h.getFile()).arrayBuffer()], { type: TYPES[h.name.split('.').pop()] }); } });
  }
  return out.sort((a, b) => a.data.saved - b.data.saved);
}
/** Ask for a folder and read what's in it. Null if the person changed their mind. */
export async function fromFolder() { const root = await pick('read'); return root && backupsIn(root); }
