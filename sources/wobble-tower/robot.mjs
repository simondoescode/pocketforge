// Repeatable random numbers and a robot that puts one thing on at a time, for the other scripts.
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const norm = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
// Put one item on and wait. Returns 'stands', 'slip' or 'collapse'.
export function place(T, kind, x, a) { T.release(kind, x, T.top() + 1.5, a); let v; while ((v = T.verdict()) === 'falling') T.step(); if (v !== 'collapse') T.settle(); return v; }
