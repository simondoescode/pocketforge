// Her own voice: a giggle and a name, recorded by the child, for each unicorn. A grown-up turns it on.
// The sound goes from the microphone to this device's storage and nowhere else. The microphone is only open while recording.
import { voices } from './keep.js';
import * as sound from './sound.js';
const { S } = sound, $ = id => document.getElementById(id), LONG = { giggle: 2.6, name: 2.0 }, RATE = { giggle: 1.2, name: 1.12 };
// Cuts the quiet off both ends and evens out the loudness. Gives nothing back if nobody made a sound.
export function tidy(d, rate) { let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); if (top < 0.02) return null; const n = Math.round(rate * 0.01), loud = i => { let m = 0; for (let k = i; k < Math.min(d.length, i + n); k++) m = Math.max(m, Math.abs(d[k])); return m > top * 0.09; }; let a = 0, b = d.length; while (a < b && !loud(a)) a += n; while (b > a && !loud(b - n)) b -= n; a = Math.max(0, a - n * 3); b = Math.min(d.length, b + n * 8); const o = new Int16Array(b - a), edge = n; for (let i = 0; i < o.length; i++) o[i] = d[a + i] / top * 0.85 * Math.min(1, i / edge, (o.length - i) / edge) * 32767; return o.length > rate * 0.08 ? o : null; }
export class Voice {
  constructor(w) {
    this.w = w; this.has = {}; this.made = {}; for (const k of ['giggle', 'name']) { $('rec-' + k).addEventListener('click', () => this.now === k ? this.end?.() : this.record(k)); $('hear-' + k).addEventListener('click', () => { sound.unlock(); this.play(k, this.id); }); } $('micBtn').addEventListener('click', () => { S.tap(); $('book').hidden = true; this.open(); });
    voices.keys().then(async l => { for (const k of l) this.has[k] = await voices.get(k); this.show(); }).catch(() => {});
  }
  get id() { return this.w.save.now; }
  // kind for friend id, ready to play, or nothing.
  of(kind, id) { const v = this.w.save.voice && this.has[kind + ':' + id], c = sound.context(); if (!v || !c) return null; const m = this.made[kind + ':' + id]; if (m) return m; const b = c.createBuffer(1, v.data.length, v.rate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = v.data[i] / 32768; return this.made[kind + ':' + id] = b; }
  play(kind, id) { const b = this.of(kind, id); if (!b) return false; sound.playBack(b, RATE[kind]); return true; }
  // She giggles with it, but not so often that it wears thin.
  giggle(id) { const c = sound.context(); if (!c || c.currentTime < (this.rest || 0)) return false; if (!this.play('giggle', id)) return false; this.rest = c.currentTime + 6; return true; }
  open() { $('voicePic').replaceChildren(this.w.portrait(this.id, this.w.mine.wear, 200)); $('voiceName').textContent = this.w.mine.name; this.show(); $('voice').hidden = false; }
  show() { $('micBtn').hidden = !this.w.save.voice; for (const k of ['giggle', 'name']) { $('hear-' + k).disabled = !this.has[k + ':' + this.id]; $('rec-' + k).classList.toggle('live', this.now === k); } }
  async ask() { const m = await navigator.mediaDevices.getUserMedia({ audio: true }); m.getTracks().forEach(t => t.stop()); }
  async record(kind) {
    if (this.now) return; sound.unlock(); const id = this.id, b = $('rec-' + kind), no = () => { S.no(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }; this.now = kind; let mic; try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); sound.hold(true); const r = new MediaRecorder(mic), bits = []; r.ondataavailable = e => bits.push(e.data); b.style.setProperty('--long', LONG[kind] + 's'); this.show(); const over = new Promise(f => { r.onstop = f; }); r.start(); const t = setTimeout(() => this.end?.(), LONG[kind] * 1000); this.end = () => { clearTimeout(t); this.end = null; if (r.state !== 'inactive') r.stop(); }; await over;
      mic.getTracks().forEach(t => t.stop()); const a = await sound.context().decodeAudioData(await new Blob(bits, { type: r.mimeType }).arrayBuffer()), data = tidy(a.getChannelData(0), a.sampleRate); this.now = null; sound.hold(false); if (!data) no(); else { const v = { rate: a.sampleRate, data }; await voices.put(kind + ':' + id, v); this.has[kind + ':' + id] = v; delete this.made[kind + ':' + id]; this.play(kind, id); navigator.storage?.persist?.().catch(() => {}); }
    } catch { mic?.getTracks().forEach(t => t.stop()); sound.hold(false); no(); } this.now = null; this.end = null; this.show();
  }
  async clear() { await voices.clear().catch(() => {}); this.has = {}; this.made = {}; this.show(); }
}
