// Finger painting. A painting is one flat picture with a patch for each part of the body, looked at from the front, so the
// back gets a copy. It's kept as a small JPEG under a short code made from what's in it. A player's look carries only the
// code, and the picture itself is sent once to each phone.
import { BackSide, BufferAttribute, CanvasTexture, MeshBasicMaterial, SRGBColorSpace, Vector3 } from './vendor/three.js';
import { PLAYER } from './look.js';

const SIZE = 512, K = 340, KEY = 'wobble-tower-art', MOST = 120000;
// Where each part's patch is in the picture, the middle of the part, and how far away a point is from it (inside below 1).
const oval = (cx, cy, rx, ry) => (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry), pill = (top, low, r) => (x, y) => Math.hypot(x, y - Math.max(low, Math.min(top, y))) / r;
const PATCH = {
  head: { at: [4, 4, 250, 224], mid: [0, 0], far: oval(0, 0, 0.357, 0.32), deep: 0.32 }, armA: { at: [4, 236, 90, 190], mid: [0.006, -0.188], far: pill(0, -0.33, 0.112), deep: 0.09 }, armB: { at: [102, 236, 90, 190], mid: [0.006, -0.188], far: pill(0, -0.33, 0.112), deep: 0.09 },
  body: { at: [262, 4, 214, 238], mid: [0, 0.56], far: oval(0, 0.56, 0.3, 0.336), deep: 0.27 }, legA: { at: [200, 250, 92, 134], mid: [0, -0.127], far: pill(-0.02, -0.22, 0.12), deep: 0.1 }, legB: { at: [300, 250, 92, 134], mid: [0, -0.127], far: pill(-0.02, -0.22, 0.12), deep: 0.1 }
};
const spot = (k, x, y) => { const { at: [l, t, w, h], mid: [a, b] } = PATCH[k]; return [l + w / 2 + (x - a) * K, t + h / 2 - (y - b) * K]; };
// Gives a part its place in the picture.
export function lay(g, k) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const [x, y] = spot(k, p.getX(i), p.getY(i)); uv[i * 2] = x / SIZE; uv[i * 2 + 1] = 1 - y / SIZE; } g.setAttribute('uv', new BufferAttribute(uv, 2)); return g; }

const all = new Map(), told = new Set();
function blank(id) { const v = document.createElement('canvas'); v.width = v.height = SIZE; const c = v.getContext('2d', { willReadFrequently: id === 'live' }); c.fillStyle = '#fff'; c.fillRect(0, 0, SIZE, SIZE); const t = new CanvasTexture(v); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; const a = { v, c, t, data: '', ready: id === 'live' }; all.set(id, a); return a; }
const get = id => all.get(id) || blank(id), code = d => { let a = 5381, b = 52711; for (let i = 0; i < d.length; i++) { const n = d.charCodeAt(i); a = Math.imul(a, 33) ^ n; b = Math.imul(b, 31) + n | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
export const texture = id => get(String(id)).t, ready = id => get(String(id)).ready, data = id => all.get(id)?.data || '', whenReady = f => told.add(f);
// Takes a painting in, from this phone or another. Anything that isn't a small JPEG with the right code is ignored.
export function add(d, id = code(String(d))) {
  if (typeof d !== 'string' || d.length > MOST || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d) || id !== code(d)) return ''; const a = get(id); if (a.data) return id; a.data = d;
  const im = new Image(); im.onload = () => { a.c.drawImage(im, 0, 0, SIZE, SIZE); a.t.needsUpdate = true; a.ready = true; told.forEach(f => f(id)); }; im.src = d; return id;
}
export function store(ids) { try { localStorage.setItem(KEY, JSON.stringify([...new Set(ids)].map(data).filter(Boolean))); } catch { /* storage is off or full */ } }
try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(d => add(d)); } catch { /* none yet */ }

// A rim in the player's colour, so a painted worker still belongs to somebody.
const rims = new Map();
export function rim(c) { if (!rims.has(c)) { const m = new MeshBasicMaterial({ color: PLAYER[c].c, side: BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * 0.03;'); }; rims.set(c, m); } return rims.get(c); }

export const PAINTS = [['Red', '#f0463c'], ['Orange', '#ff9b2f'], ['Yellow', '#ffd23e'], ['Green', '#3fb55d'], ['Blue', '#3a7df0'], ['Purple', '#8f6be8'], ['Pink', '#ff7fb5'], ['Black', '#35204d'], ['White', '#ffffff']];
const ORDER = ['head', 'armA', 'armB', 'body', 'legA', 'legB'], RIM = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)])];
export class Easel {
  constructor(stage) { this.stage = stage; this.colour = PAINTS[0][1]; this.r = 0.075; this.fill = false; this.art = get('live'); this.past = []; this.parts = {}; this.last = null; this.touched = false; }
  open(id, worker) { const { c } = this.art, old = id && all.get(id); c.fillStyle = '#fff'; c.fillRect(0, 0, SIZE, SIZE); if (old) c.drawImage(old.v, 0, 0); this.touched = !!old; this.past = []; this.art.t.needsUpdate = true; this.use(worker); }
  use(worker) { this.parts = { head: worker.skull, body: worker.body, armA: worker.armA, armB: worker.armB, legA: worker.legA, legB: worker.legB }; }
  // The part under a point on the screen, and where on it. It aims again once it knows how far the part sticks out.
  under(px, py) { const v = new Vector3(); for (const k of ORDER) { const p = PATCH[k], look = z => { const [x, y] = this.stage.toWorld(px, py, z); this.parts[k].worldToLocal(v.set(x, y, z)); return p.far(v.x, v.y); }; let d = look(p.deep * 0.7); if (d > 1.15) continue; d = look(p.deep * Math.sqrt(Math.max(0, 1 - d * d))); if (d <= 1.02) return [k, v.x, v.y]; } return null; }
  place(k, px, py) { const v = new Vector3(), p = PATCH[k]; let z = p.deep * 0.7; for (let i = 0; i < 2; i++) { const [x, y] = this.stage.toWorld(px, py, z); this.parts[k].worldToLocal(v.set(x, y, z)); z = p.deep * Math.sqrt(Math.max(0, 1 - Math.min(1, p.far(v.x, v.y)) ** 2)); } return spot(k, v.x, v.y); }
  down(x, y) { if (!RIM.some(([a, b]) => this.under(x + a * 14, y + b * 14))) return false; this.past.push(this.art.c.getImageData(0, 0, SIZE, SIZE)); if (this.past.length > 12) this.past.shift(); this.last = [x, y]; this.touched = true; if (this.fill) { const k = this.under(x, y)?.[0]; if (k) this.flood(k); this.last = null; } else this.dab(x, y); return true; }
  move(x, y) { if (!this.last) return; const [a, b] = this.last, n = Math.ceil(Math.hypot(x - a, y - b) / Math.max(2, this.size() * 0.3)); for (let i = 1; i <= n; i++) this.dab(a + (x - a) * i / n, b + (y - b) * i / n); this.last = [x, y]; }
  up() { this.last = null; }
  size() { const [a] = this.stage.toScreen(0, 1), [b] = this.stage.toScreen(1, 1); return this.r * (b - a); }
  dab(x, y) { const s = this.size(), { c } = this.art, hit = new Set(RIM.map(([a, b]) => this.under(x + a * s, y + b * s)?.[0]).filter(Boolean)); c.fillStyle = this.colour; for (const k of hit) { const [u, v] = this.place(k, x, y), [l, t, w, h] = PATCH[k].at; c.save(); c.beginPath(); c.rect(l - 3, t - 3, w + 6, h + 6); c.clip(); c.beginPath(); c.arc(u, v, this.r * K, 0, 7); c.fill(); c.restore(); } if (hit.size) this.art.t.needsUpdate = true; }
  flood(k) { const [l, t, w, h] = PATCH[k].at, { c } = this.art; c.fillStyle = this.colour; c.fillRect(l - 3, t - 3, w + 6, h + 6); this.art.t.needsUpdate = true; }
  undo() { const p = this.past.pop(); if (p) { this.art.c.putImageData(p, 0, 0); this.art.t.needsUpdate = true; } return !!p; }
  // The code for what has been painted, or nothing if nobody touched it.
  done() { if (!this.touched || !this.past.length) return null; for (const q of [0.85, 0.6, 0.35]) { const id = add(this.art.v.toDataURL('image/jpeg', q)); if (id) return id; } return null; }
}
