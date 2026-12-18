// Local storage: recent courses + best scores (same keys as v1), and an IndexedDB cache of built courses.
import type { Feature, TreePt } from './map';
import type { Geo } from './geo';
import type { Poi } from './poi';

export interface Recent { pc: string; name: string; best?: number }
export const recents = (): Recent[] => { try { return JSON.parse(localStorage.getItem('pp-recent') || '[]'); } catch { return []; } };
export function saveRecent(pc: string, name: string, extra?: Partial<Recent>) {
  const prev = recents().find(r => r.pc === pc) || ({} as Partial<Recent>);
  const list = recents().filter(r => r.pc !== pc);
  list.unshift(Object.assign({ pc, name, best: prev.best }, extra || {}));
  try { localStorage.setItem('pp-recent', JSON.stringify(list.slice(0, 6))); } catch { /* full */ }
}
/** Saves the round; returns true if it beat a previous best. */
export function saveBest(pc: string, name: string, d: number) {
  const prev = recents().find(r => r.pc === pc) || ({} as Partial<Recent>);
  const isBest = prev.best == null || d < prev.best;
  saveRecent(pc, name, { best: isBest ? d : prev.best });
  return isBest && prev.best != null;
}
/** Best stars (0-3) per hole for each postcode: { "TE1 1ST": [3, 2, ...] }. */
const starsAll = (): Record<string, number[]> => { try { return JSON.parse(localStorage.getItem('pp-stars') || '{}'); } catch { return {}; } };
export const bestStars = (pc: string): number[] => starsAll()[pc] || [];
/** Keeps the better of the old and new stars for a hole; returns the previous best (0 if none). */
export function saveStars(pc: string, hole: number, n: number) {
  const all = starsAll(), list = all[pc] || [], prev = list[hole] || 0;
  if (n > prev) { list[hole] = n; for (let i = 0; i < list.length; i++) list[i] = list[i] || 0; all[pc] = list; try { localStorage.setItem('pp-stars', JSON.stringify(all)); } catch { /* full */ } }
  return prev;
}
export const getPref = (k: string, def: string) => { try { return localStorage.getItem(k) ?? def; } catch { return def; } };
export const setPref = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

// ---------- course cache ----------
// v2: hedges, walls, fences and railways were added to the map query, so older cached courses are fetched again
export const CACHE_VER = 2;
export interface CachedCourse { v: number; key: string; g: Geo; F: Feature[]; trees: TreePt[]; saved: number; elev?: number[] | null; pois?: Poi[] | null }
const DB = 'postcode-par', STORE = 'courses';
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'key' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function loadCourse(key: string): Promise<CachedCourse | null> {
  try {
    const db = await open();
    return await new Promise(res => {
      const q = db.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess = () => { const v = q.result as CachedCourse | undefined; res(v && v.v === CACHE_VER ? v : null); };
      q.onerror = () => res(null);
    });
  } catch { return null; }
}
export async function saveCourse(c: CachedCourse) {
  try {
    const db = await open();
    const tx = db.transaction(STORE, 'readwrite'), st = tx.objectStore(STORE);
    st.put(c);
    // keep the 12 most recent courses
    const all = st.getAll();
    all.onsuccess = () => { const list = (all.result as CachedCourse[]).sort((a, b) => b.saved - a.saved); for (const old of list.slice(12)) st.delete(old.key); };
  } catch { /* private mode etc. */ }
}
