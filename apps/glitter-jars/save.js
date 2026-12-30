// Progress lives on this device only, under one key, and is written after every move.
import { FULL, PACES, styles } from './looks.js';
const KEY = 'glitter-jars', VERSION = 1;
export const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const fresh = () => ({
  v: VERSION, learn: 0, learnt: false,
  set: { sound: true, music: false, buzz: true, tilt: false, bold: false, calm: null, pace: 'normal' },
  endless: { seed: Math.floor(Math.random() * 2 ** 31), n: 0, streak: 0, best: 0, far: 0, last: 0, next: {} },
  play: {},          // boards under way: { code, moves, seen, order } for learn, endless and daily
  stamps: [], late: [], taught: [], vault: '', sealed: [], style: 0
});
export const BOARD = /^[3-5](?:[=!][a-j]|~)?[a-jA-J]{0,5}(,[3-5](?:[=!][a-j]|~)?[a-jA-J]{0,5}){1,11}$/;
const num = (v, d = 0) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
// Takes whatever was stored, or typed in as a code, and keeps only what makes sense.
function tidy(o) {
  const f = fresh(); if (!o || typeof o !== 'object' || !(o.v >= 1)) return null;
  const s = { ...f, learn: Math.min(20, num(o.learn)), learnt: !!o.learnt, style: num(o.style), set: { ...f.set }, play: {} };
  for (const k in f.set) if (typeof o.set?.[k] === 'boolean') s.set[k] = o.set[k];
  if (Object.hasOwn(PACES, o.set?.pace)) s.set.pace = o.set.pace;
  for (const k of ['seed', 'n', 'streak', 'best', 'far', 'last']) s.endless[k] = num(o.endless?.[k], f.endless[k]);
  if (o.endless?.next && typeof o.endless.next === 'object') s.endless.next = o.endless.next;
  s.stamps = [...new Set((Array.isArray(o.stamps) ? o.stamps : []).filter(d => d > 20260000 && d < 21000000))];
  s.late = [...new Set((Array.isArray(o.late) ? o.late : []).filter(d => d > 20260000 && d < 21000000))]; s.taught = ['=', '!', '~'].filter(t => o.taught?.includes?.(t));
  const layers = v => typeof v === 'string' && /^\d*$/.test(v) ? v.slice(0, 120) : '';
  // The first vaults held 120 jars and had no picture, which is -1.
  s.sealed = (Array.isArray(o.sealed) ? o.sealed : []).map(v => ({ layers: layers(v?.layers), style: num(v?.style) % 7, on: num(v?.on), pic: Number.isInteger(v?.pic) ? v.pic : -1 })).filter(v => v.layers.length === FULL || v.layers.length === 120);
  s.vault = layers(o.vault); s.style = s.style < styles(s.sealed) ? s.style : 0;
  if (s.vault.length >= FULL) seal(s);
  const okay = BOARD;
  for (const k of ['learn', 'endless', 'daily', 'late', 'lesson', 'shared']) { const p = o.play?.[k]; if (p && okay.test(p.code) && Array.isArray(p.moves)) s.play[k] = p; }
  for (const k in s.endless.next) if (!okay.test(s.endless.next[k])) delete s.endless.next[k];
  return s;
}
// Takes a full vault's worth of jars off the pile and puts it on the shelf.
export const nextPic = s => s.sealed.filter(v => v.pic >= 0).length % 12;
export function seal(s) { const v = { layers: s.vault.slice(0, FULL), style: s.style, on: today(), pic: nextPic(s) }; s.vault = s.vault.slice(FULL); s.sealed.push(v); return v; }
export function load() {
  try { const s = tidy(JSON.parse(localStorage.getItem(KEY))); if (s) return s; } catch (e) {}
  return fresh();
}
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }

// A code to copy somewhere safe. It leaves out the boards under way to stay short.
const squash = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
const to64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export async function toCode(s) {
  const { play, ...rest } = s, small = { ...rest, endless: { ...s.endless, next: {} } }, bytes = new TextEncoder().encode(JSON.stringify(small));
  try { return 'GJ1z' + to64(await squash(bytes, CompressionStream)); } catch (e) { return 'GJ1p' + to64(bytes); }
}
export async function fromCode(code) {
  const t = code.replace(/\s+/g, ''); if (!/^GJ1[zp]/.test(t)) return null;
  try { let b = from64(t.slice(4)); if (t[3] === 'z') b = await squash(b, DecompressionStream); return tidy(JSON.parse(new TextDecoder().decode(b))); } catch (e) { return null; }
}
