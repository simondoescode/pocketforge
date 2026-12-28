// Draws glowing lines and flat shapes on black, seen through the screen as if it were a window.
// The screen is the plane z = 0 and the scene is behind it (z below 0). Everything is sent afresh each frame:
// it is only a few hundred lines, and it keeps the levels simple.
const LINE_V = `#version 300 es
uniform mat4 M; uniform vec2 half_; uniform float px; uniform float ez;
in vec2 q; in vec3 a; in vec3 b; in vec4 c; in float w;
out vec4 vc; out vec2 vp; flat out vec2 va; flat out vec2 vb; flat out float vr;
void main() {
  vec4 A = M * vec4(a, 1.), B = M * vec4(b, 1.);
  vec2 sa = A.xy / A.w * half_, sb = B.xy / B.w * half_;
  float r = max(w * px * ez * .5 * (1. / A.w + 1. / B.w), .7), R = r * 5. + 1.;
  vec2 d = sb - sa; float l = length(d); d = l > .001 ? d / l : vec2(1., 0.);
  vec2 n = vec2(-d.y, d.x), p = mix(sa, sb, q.x) + d * (q.x * 2. - 1.) * R + n * q.y * R;
  float z = mix(A.z / A.w, B.z / B.w, q.x);
  gl_Position = vec4(p / half_, z - .0006, 1.);
  vc = c; vp = p; va = sa; vb = sb; vr = r;
}`;
const LINE_F = `#version 300 es
precision highp float;
in vec4 vc; in vec2 vp; flat in vec2 va; flat in vec2 vb; flat in float vr; out vec4 o;
void main() {
  vec2 d = vb - va, p = vp - va; float t = clamp(dot(p, d) / max(dot(d, d), .001), 0., 1.), s = length(p - d * t);
  float core = 1. - smoothstep(vr - .6, vr + .6, s), g = clamp(1. - s / (vr * 5.), 0., 1.);
  o = vec4((vc.rgb * max(core, g * g * g * .6) + vec3(core * .08)) * vc.a, 1.);
}`;
const FILL_V = `#version 300 es
uniform mat4 M; in vec3 a; in vec4 c; out vec4 vc; void main() { gl_Position = M * vec4(a, 1.); vc = c; }`;
const FILL_F = `#version 300 es
precision mediump float; in vec4 vc; out vec4 o; void main() { o = vc; }`;

export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const C = { red: rgb('#ff2d55'), yellow: rgb('#ffd400'), cyan: rgb('#00e5ff'), green: rgb('#39ff6a'), pink: rgb('#ff3df2'), orange: rgb('#ff7a00'), white: [1, 1, 1], grid: rgb('#4b2bff'), black: [0, 0, 0] };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export class Glow {
  constructor(canvas) {
    this.canvas = canvas;
    this.lines = new Float32Array(11 * 4000); this.fills = new Float32Array(7 * 6000);
    this.scale = Math.min(2, devicePixelRatio || 1);
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => this.setup());
    this.setup(); this.resize();
  }
  setup() {
    const g = this.g = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!g) throw new Error('This browser can’t draw 3D');
    const make = (v, f, names) => {
      const p = g.createProgram();
      for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x); }
      names.forEach((n, i) => g.bindAttribLocation(p, i, n));
      g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p));
      return { p, u: n => g.getUniformLocation(p, n) };
    };
    const L = this.L = make(LINE_V, LINE_F, ['q', 'a', 'b', 'c', 'w']), F = this.F = make(FILL_V, FILL_F, ['a', 'c']);
    const buf = (d, mode) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, mode); return b; };
    const at = (i, n, stride, off, div) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, stride * 4, off * 4); g.vertexAttribDivisor(i, div); };
    L.vao = g.createVertexArray(); g.bindVertexArray(L.vao);
    buf(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), g.STATIC_DRAW); at(0, 2, 2, 0, 0);
    L.buf = buf(this.lines, g.DYNAMIC_DRAW); at(1, 3, 11, 0, 1); at(2, 3, 11, 3, 1); at(3, 4, 11, 6, 1); at(4, 1, 11, 10, 1);
    F.vao = g.createVertexArray(); g.bindVertexArray(F.vao);
    F.buf = buf(this.fills, g.DYNAMIC_DRAW); at(0, 3, 7, 0, 0); at(1, 4, 7, 3, 0);
    L.M = L.u('M'); L.half = L.u('half_'); L.px = L.u('px'); L.ez = L.u('ez'); F.M = F.u('M');
  }
  // The window's size in scene units. The middle 7.4 by 10.4 always fits, whatever the screen's shape.
  resize() {
    const c = this.canvas, w = innerWidth, h = innerHeight;
    c.width = Math.max(1, Math.round(w * this.scale)); c.height = Math.max(1, Math.round(h * this.scale));
    this.unit = Math.min(w / 7.4, h / 10.4);      // CSS pixels to a scene unit
    this.W = w / this.unit; this.H = h / this.unit;
  }
  // dz slides everything towards the player and fade dims it, for flying between levels.
  begin() { this.nl = this.nf = 0; this.dz = 0; this.fade = 1; this.ox = this.oy = 0; }
  at(x, y) { this.ox = x; this.oy = y; return this; }   // moves the lines that follow; at(0, 0) puts it back
  line(a, b, col, w = 0.03, alpha = 1) {
    const z = this.dz;
    if (this.nl >= 4000 || Math.max(a[2], b[2]) + z > 14 || this.fade <= 0) return;
    const o = this.nl++ * 11, L = this.lines;
    L[o] = a[0] + this.ox; L[o + 1] = a[1] + this.oy; L[o + 2] = a[2] + z; L[o + 3] = b[0] + this.ox; L[o + 4] = b[1] + this.oy; L[o + 5] = b[2] + z;
    L[o + 6] = col[0]; L[o + 7] = col[1]; L[o + 8] = col[2]; L[o + 9] = alpha * this.fade; L[o + 10] = w;
  }
  path(p, col, w, alpha, close = true) { for (let i = close ? 0 : 1; i < p.length; i++) this.line(p[(i || p.length) - 1], p[i], col, w, alpha); }
  // A shape given as a strip: pairs of points down its two sides.
  strip(p, col) {
    const z = this.dz, k = this.fade;
    if (k <= 0 || p.some(q => q[2] + z > 14)) return;
    const v = q => { if (this.nf >= 6000) return; const o = this.nf++ * 7, F = this.fills; F[o] = q[0]; F[o + 1] = q[1]; F[o + 2] = q[2] + z; F[o + 3] = col[0] * k; F[o + 4] = col[1] * k; F[o + 5] = col[2] * k; F[o + 6] = 1; };
    for (let i = 2; i < p.length; i++) { v(p[i - 2]); v(p[i - 1]); v(p[i]); }
  }
  fan(p, col) { for (let i = 2; i < p.length; i++) this.strip([p[0], p[i - 1], p[i]], col); }
  // Where a point behind the glass shows on the glass.
  static on(p, e) { const s = e.z / (e.z - p[2]); return [e.x + (p[0] - e.x) * s, e.y + (p[1] - e.y) * s]; }
  // The point at that depth which shows at (x, y) on the glass from e.
  static behind(x, y, depth, e) { const s = e.z / (e.z + depth); return [e.x + (x - e.x) / s, e.y + (y - e.y) / s, -depth]; }
  end(e) {
    const g = this.g, n = 1, f = 260, k = n / e.z, l = (-this.W / 2 - e.x) * k, r = (this.W / 2 - e.x) * k, b = (-this.H / 2 - e.y) * k, t = (this.H / 2 - e.y) * k;
    // An off-centre camera at the eye, with the edges of its view on the edges of the screen.
    const a = 2 * n / (r - l), d = 2 * n / (t - b), A = (r + l) / (r - l), B = (t + b) / (t - b), P = -(f + n) / (f - n), Q = -2 * f * n / (f - n);
    const M = new Float32Array([a, 0, 0, 0, 0, d, 0, 0, A, B, P, -1, -a * e.x - A * e.z, -d * e.y - B * e.z, -P * e.z + Q, e.z]);
    g.viewport(0, 0, this.canvas.width, this.canvas.height);
    g.clearColor(0, 0, 0, 1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND);
    if (this.nf) {
      g.useProgram(this.F.p); g.uniformMatrix4fv(this.F.M, false, M); g.bindVertexArray(this.F.vao);
      g.bindBuffer(g.ARRAY_BUFFER, this.F.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.fills, 0, this.nf * 7);
      g.drawArrays(g.TRIANGLES, 0, this.nf);
    }
    g.depthMask(false); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    g.useProgram(this.L.p); g.uniformMatrix4fv(this.L.M, false, M); g.uniform2f(this.L.half, this.canvas.width / 2, this.canvas.height / 2);
    g.uniform1f(this.L.px, this.unit * this.scale / 2); g.uniform1f(this.L.ez, e.z);
    g.bindVertexArray(this.L.vao); g.bindBuffer(g.ARRAY_BUFFER, this.L.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.lines, 0, this.nl * 11);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.nl);
  }
}
