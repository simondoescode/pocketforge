// What the screens show. core.js and routes.js change it with set(); the React components read it with useUi().
import { useSyncExternalStore } from 'react';

export const ui = {
  view: '', ready: false, wide: false, low: false,           // view: 'app', 'pair' (a computer waiting for a phone) or nothing yet
  spot: 'notes', find: '', only: [], cards: false,           // which list, the words searched for, the chips that are on, and how it looks
  rows: [], empty: '', welcome: false, near: '', chips: [], picks: null, stuck: '',
  open: null, note: null, tools: {}, more: false, ideas: [], link: null, finder: null, saved: { text: '', bad: false },
  layers: [],                                                // open menus and dialogs, the newest last: [{ id, kind, up, ... }]
  toast: null, alarm: '', bar: null, recording: null, pairing: { code: '', state: '' }, lock: { shut: false, pin: false, note: '' }, beat: 0
};
const ears = new Set(), hear = f => { ears.add(f); return () => ears.delete(f); };
export function set(patch) {
  let news = false; for (const k in patch) if (ui[k] !== patch[k]) { ui[k] = patch[k]; news = true; }
  if (news) for (const f of [...ears]) f();
}
export const watch = hear;
/** Part of the state, by a function that gives back something that only changes when it has to. */
export const useUi = pick => useSyncExternalStore(hear, () => pick(ui));
/** Draw anything that shows facts kept elsewhere again, such as when the last backup was. */
export const beat = () => set({ beat: ui.beat + 1 });

/* ---- menus and dialogs, one on top of another ---- */

let last = 0;
export function layer(kind, props = {}) { const l = { ...props, kind, id: ++last, up: true }; set({ layers: [...ui.layers, l] }); return l.id; }
/** Close one. It stays in the list until it has finished moving away. */
export function dismiss(id) { const l = ui.layers.find(x => x.id === id); if (!l?.up) return; set({ layers: ui.layers.map(x => (x === l ? { ...x, up: false } : x)) }); l.closed?.(); }
export const cleared = id => set({ layers: ui.layers.filter(l => l.id !== id) });
export const topLayer = () => ui.layers.findLast(l => l.up);
