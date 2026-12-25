// Bluff Run: what this phone remembers between runs. Records, trophies, the outfits they open,
// stakes and the daily run. Plain functions over one localStorage entry.
import { STAKES } from './engine.js';

const KEY = 'bluff-run-records';
const BLANK = { runs: 0, wins: 0, best: 0, tables: 0, bluffs: 0, calls: 0, caught: 0, stake: 0, daily: {}, trophies: {}, cards: { played: 0, won: 0, streak: 0, best: 0 } };

export function records() {
  let o = {}; try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  return { ...BLANK, ...o, daily: { ...o.daily }, trophies: { ...o.trophies }, cards: { ...BLANK.cards, ...o.cards } };
}
function save(r) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch {} }

/** `opens`: the outfit piece a trophy unlocks in the character picker. */
export const TROPHIES = {
  firstTable: { icon: '🍺', name: 'First round',     desc: 'Win a table.' },
  firstBluff: { icon: '🤥', name: 'Straight face',   desc: 'Get away with a bluff.' },
  crack:      { icon: '👁️', name: 'Look me in the eye', desc: 'Make a bluffer crack with a stare, then call them.', opens: ['eyes', 'hearts'] },
  tell:       { icon: '📖', name: 'People watcher',  desc: 'Work out somebody’s tell.' },
  spot:       { icon: '🎯', name: 'Dead right',      desc: 'Win a SPOT ON.' },
  oath:       { icon: '🤞', name: 'False witness',   desc: 'Swear to a lie and get away with it.', opens: ['hat', 'fez'] },
  boss:       { icon: '☠️', name: 'Giant killer',    desc: 'Beat a boss.' },
  crook:      { icon: '🦊', name: 'Nobody trusts me', desc: 'Win a table with a Crooked reputation.' },
  saint:      { icon: '😇', name: 'Butter wouldn’t melt', desc: 'Win a table with an Honest reputation.' },
  clean:      { icon: '✨', name: 'Clean sweep',     desc: 'Win a table without losing a die.' },
  run:        { icon: '🏆', name: 'Last orders',     desc: 'Win a run.', opens: ['neck', 'medal'] },
  stake3:     { icon: '🔥', name: 'High stakes',     desc: 'Win a run at Dear Drinks or harder.', opens: ['hat', 'wizard'] },
  pepper:     { icon: '🌶️', name: 'Asbestos tongue', desc: 'Win the card table.' }
};
export function trophyFor(slot, key) { return Object.entries(TROPHIES).find(([, t]) => t.opens?.[0] === slot && t.opens[1] === key); }
export function locked(slot, key) { const t = trophyFor(slot, key); return !!t && !records().trophies[t[0]]; }

let onTrophy = () => {};
export function setTrophyListener(fn) { onTrophy = fn; }
export function award(key) {
  const r = records(); if (!TROPHIES[key] || r.trophies[key]) return false;
  r.trophies[key] = Date.now(); save(r); onTrophy(TROPHIES[key]); return true;
}
export function bump(key, n = 1) { if (!n) return; const r = records(); r[key] = (r[key] || 0) + n; save(r); }

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dailySeed = day => day.split('-').reduce((h, x) => Math.imul(h, 1000) + +x | 0, 7) >>> 0;

/** Record a finished run. Returns { score, best, opened } for the results screen. */
export function finishRun(run) {
  const r = records(), score = run.score(), won = run.status === 'won', out = { score, best: false, opened: null, counted: true };
  r.runs++; if (won) r.wins++;
  if (run.daily) {
    // Only your first go at a day counts, so everyone is on the same footing.
    if (r.daily[run.daily] == null) { r.daily[run.daily] = score; for (const d of Object.keys(r.daily).sort().slice(0, -60)) delete r.daily[d]; } else out.counted = false;
  }
  if (score > r.best) { r.best = score; out.best = true; }
  if (won && run.stake === r.stake && r.stake < STAKES.length - 1) { r.stake++; out.opened = STAKES[r.stake]; }
  save(r);
  if (won) { award('run'); if (run.stake >= 2) award('stake3'); }
  return out;
}
export function finishCards(won) {
  const r = records(), c = r.cards;
  c.played++; if (won) { c.won++; c.streak++; c.best = Math.max(c.best, c.streak); } else c.streak = 0;
  save(r); if (won) award('pepper');
  return c;
}
