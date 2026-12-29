// The speed readout, switched on in Settings: how many pictures a second, the slowest one, and how long the phone's processor and graphics chip take.
export class Meter {
  constructor(gl, el) { this.gl = gl; this.el = el; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.on = false; this.asked = []; this.clear(); }
  clear() { this.n = this.sum = this.worst = this.cpu = this.gpu = this.gpuN = 0; }
  set(on) { this.on = on; this.el.hidden = !on; this.clear(); this.asked = []; this.live = null; }
  start(raw) { if (!this.on) return; if (raw < 0.5) { this.n++; this.sum += raw; this.worst = Math.max(this.worst, raw); } this.t = performance.now(); if (this.live) { this.gl.endQuery(this.x.TIME_ELAPSED_EXT); this.gl.deleteQuery(this.live); this.live = null; } if (this.x && this.asked.length < 4) { this.live = this.gl.createQuery(); this.gl.beginQuery(this.x.TIME_ELAPSED_EXT, this.live); } }
  stop(about) {
    if (!this.on) return; const gl = this.gl; this.cpu += performance.now() - this.t; if (this.live) { gl.endQuery(this.x.TIME_ELAPSED_EXT); this.asked.push(this.live); this.live = null; }
    while (this.asked.length && gl.getQueryParameter(this.asked[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.asked.shift(); if (!gl.getParameter(this.x.GPU_DISJOINT_EXT)) { this.gpu += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.gpuN++; } gl.deleteQuery(q); }
    if (this.sum < 1 || !this.n) return; const f = v => v.toFixed(1); this.el.textContent = `${Math.round(this.n / this.sum)} a second, slowest ${Math.round(this.worst * 1000)} ms\nprocessor ${f(this.cpu / this.n)} ms${this.gpuN ? `, graphics ${f(this.gpu / this.gpuN)} ms` : ''}\n${about()}`; this.clear();
  }
}
