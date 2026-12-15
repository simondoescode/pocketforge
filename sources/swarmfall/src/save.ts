// Autosave in IndexedDB: the town (World) once, the game state often. One slot.
import type { World } from './world';

export interface SaveMeta { name: string; night: number; phase: 'day' | 'night'; savedAt: number; demo: boolean; hp: number }

const DB = 'swarmfall', STORE = 'save';
let dbp: Promise<IDBDatabase> | null = null;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
    const r = fn(s);
    t.oncomplete = () => res(r ? (r as IDBRequest<T>).result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}

export async function saveWorld(w: World) { try { await tx('readwrite', s => { s.put(w, 'world'); s.delete('game'); s.delete('meta'); }); } catch { /* storage full or blocked */ } }
export async function saveGame(state: unknown, meta: SaveMeta) { try { await tx('readwrite', s => { s.put(state, 'game'); s.put(meta, 'meta'); }); } catch { /* ignore */ } }
export async function loadMeta(): Promise<SaveMeta | undefined> { try { return await tx<SaveMeta>('readonly', s => s.get('meta')); } catch { return undefined; } }
export async function loadAll(): Promise<{ world: World; state: unknown } | undefined> {
  try {
    const world = await tx<World>('readonly', s => s.get('world'));
    const state = await tx<unknown>('readonly', s => s.get('game'));
    return world && state ? { world, state } : undefined;
  } catch { return undefined; }
}
export async function clearSave() { try { await tx('readwrite', s => { s.clear(); }); } catch { /* ignore */ } }
