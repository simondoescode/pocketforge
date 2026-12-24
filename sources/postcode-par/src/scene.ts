// The model village: board, ground, houses, trees, water, flags, ball, sunlight corridor and tilt-shift.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SIZE, WATER_LEVEL, Building, RoofPart, roofPlanes, Tree, Ground, Pt, mulberry, terrainAt, groundAt, BarrierSeg, HEDGE, WALL, BARRIER_H } from './map';
import { BAND, Hole } from './course';
import type { Weather } from './weather';
import type { Extras, Landmark, PoiKind } from './poi';
import type { Gardens } from './garden';

export const HALF = SIZE / 2;
/** Ball size in the model: ~6x a real ball so it reads, but small next to an 8 m house. It grows on screen only when far away. */
export const BALL_R = 0.3;
/** How the cup looks: a real hole cut in the green (radius, depth). Capture is still CUP_R in physics. */
export const CUP_VIS_R = 0.56, CUP_DEPTH = 0.82;
/** The current hole's cup, cut out of the ground mesh: world x, z and radius (0 = no hole). */
const holeU = { uHole: { value: new THREE.Vector3(0, 0, 0) } };
/** map (x,y,height) -> world vector */
export const W = (x: number, y: number, h = 0) => new THREE.Vector3(x - HALF, h, y - HALF);

// ---------- sunlit corridor shading ----------
export const zoneU = {
  uZoneA: { value: null as THREE.Texture | null },
  uZoneB: { value: null as THREE.Texture | null },
  uMix: { value: 1 }, uSpan: { value: 600 }, uFrom: { value: new THREE.Vector2() }, uAll: { value: 1 },
  uWin: { value: 1 }, uNight: { value: 0 }, uWet: { value: 0 },
  /** 0 by day, ~0.8 at dusk, 1 at night: how many windows are lit and how bright */
  uGlow: { value: 0 },
};
const ZONE_VERT_HEAD = 'varying vec2 vZw;\n';
const ZONE_VERT = `
  vec4 zwp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  zwp = instanceMatrix * zwp;
  #endif
  zwp = modelMatrix * zwp; vZw = zwp.xz;`;
const ZONE_FRAG_HEAD = `varying vec2 vZw;
uniform sampler2D uZoneA; uniform sampler2D uZoneB; uniform float uMix; uniform float uSpan; uniform vec2 uFrom; uniform float uAll; uniform float uNight; uniform float uWet; uniform float uGlow;
float winLit = 0.0; vec3 winCol = vec3(1.0, 0.7, 0.36);
float zoneLight() {
  vec2 uv = vZw / ${SIZE.toFixed(1)} + 0.5;
  float inb = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float a = texture2D(uZoneA, uv).r, b = texture2D(uZoneB, uv).r;
  float w = clamp((uMix * (uSpan + 160.0) - distance(vZw, uFrom)) / 160.0, 0.0, 1.0);
  return max(mix(a, b, w) * inb, uAll);
}
`;
const ZONE_FRAG = `
  { float zl = zoneLight();
    vec3 shade = outgoingLight * vec3(0.42, 0.5, 0.73) + vec3(0.012, 0.02, 0.045);
    vec3 sun = outgoingLight * vec3(1.1, 1.02, 0.9);
    outgoingLight = mix(shade, sun, smoothstep(0.0, 1.0, zl)) * (1.0 - 0.12 * uWet);
    outgoingLight += winLit * uGlow * winCol * 0.65; }
  #include <opaque_fragment>`;

export function zoneShade<T extends THREE.Material>(m: T, windows = false): T {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, zoneU);
    sh.vertexShader = ZONE_VERT_HEAD + (windows ? 'attribute vec2 aWin; varying vec2 vWin;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + ZONE_VERT + (windows ? '\n vWin = aWin;' : ''));
    let fs = ZONE_FRAG_HEAD + sh.fragmentShader.replace('#include <opaque_fragment>', ZONE_FRAG);
    if (windows) fs = 'varying vec2 vWin; uniform float uWin;\n' + fs.replace('#include <color_fragment>', `#include <color_fragment>
      // ambient occlusion: walls darken softly towards the ground they stand in
      if (vWin.y > -40.0) diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(-0.4, 3.0, vWin.y));
      if (vWin.y > 0.7 && uWin > 0.5) {
        float fl = mod(vWin.y, 2.9), cu = mod(vWin.x, 3.3);
        float win = step(1.0, fl) * step(fl, 2.15) * step(1.0, cu) * step(cu, 2.25);
        // panes catch a little sky towards the top
        vec3 pane = mix(vec3(0.25, 0.3, 0.38), vec3(0.4, 0.47, 0.56), smoothstep(1.2, 2.15, fl) * (1.0 - uGlow));
        diffuseColor.rgb = mix(diffuseColor.rgb, pane, win * 0.9);
        float sill = step(0.92, fl) * step(fl, 1.0) * step(0.9, cu) * step(cu, 2.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97), sill * 0.8);
        // windows light up as it gets dark: more of them the darker it is, mostly warm, the odd blue telly
        float id = floor(vWin.x / 3.3) * 7.13 + floor(vWin.y / 2.9) * 3.71;
        float r1 = fract(sin(id) * 43758.5), r2 = fract(sin(id * 1.7 + 1.3) * 24634.6);
        float lit = step(0.72 - 0.3 * uGlow, r1);
        winCol = r2 > 0.92 ? vec3(0.45, 0.62, 1.0) : mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.66, 0.32), r2);
        // brightest in the middle of the pane, as if the curtains are half drawn
        vec2 wc = vec2((cu - 1.625) / 0.625, (fl - 1.575) / 0.575);
        float core = 1.0 - 0.5 * clamp(wc.x * wc.x * 0.8 + wc.y * wc.y * 0.3, 0.0, 1.0);
        // and a soft pool of light on the brickwork around it
        float ex = max(abs(cu - 1.625) - 0.625, 0.0), ey = max(abs(fl - 1.575) - 0.575, 0.0);
        float sd = clamp(1.0 - length(vec2(ex, ey * 1.2)) / 0.55, 0.0, 1.0), spill = (1.0 - win) * sd * sd * 0.16;
        winLit = lit * (win * core + spill);
      }`);
    sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'zone' + (windows ? 'w' : '');
  return m;
}

/** Light level texture (2 m texels) from a 1 m zone grid. */
export function zoneTexture(Z: Uint8Array | null): THREE.DataTexture {
  const n = SIZE / 2, d = new Uint8Array(n * n);
  if (!Z) d.fill(255);
  else {
    const L = (z: number) => z === 0 ? 1 : z <= BAND ? 0.8 - 0.32 * z / BAND : z === 255 ? 0 : Math.max(0, 0.42 - Math.max(0, z - 16 - BAND) / 7 * 0.42);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = (j * 2) * SIZE + i * 2;
      d[j * n + i] = Math.round((L(Z[a]) + L(Z[a + 1]) + L(Z[a + SIZE]) + L(Z[a + SIZE + 1])) / 4 * 255);
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

// ---------- tilt shift ----------
const tiltShader = (horizontal: boolean) => ({
  uniforms: { tDiffuse: { value: null }, d: { value: 1 / 512 }, focus: { value: 0.4 }, band: { value: 0.24 }, amount: { value: 0.7 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float d, focus, band, amount; varying vec2 vUv;
    void main(){
      float k = max(0.0, abs(vUv.y - focus) - band) * amount * 2.4;
      vec2 o = ${horizontal ? 'vec2(d * k, 0.0)' : 'vec2(0.0, d * k)'};
      vec4 s = texture2D(tDiffuse, vUv) * 0.1633;
      s += (texture2D(tDiffuse, vUv - o) + texture2D(tDiffuse, vUv + o)) * 0.1531;
      s += (texture2D(tDiffuse, vUv - 2.0*o) + texture2D(tDiffuse, vUv + 2.0*o)) * 0.12245;
      s += (texture2D(tDiffuse, vUv - 3.0*o) + texture2D(tDiffuse, vUv + 3.0*o)) * 0.0918;
      s += (texture2D(tDiffuse, vUv - 4.0*o) + texture2D(tDiffuse, vUv + 4.0*o)) * 0.051;
      gl_FragColor = s;
    }`,
});

// ---------- building geometry ----------
class GeoBuf {
  p: number[] = []; n: number[] = []; c: number[] = []; w: number[] = [];
  /** lifts everything that follows (the building's ground level on a hill) */
  yOff = 0;
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, col: THREE.Color, wa?: number[], wb?: number[], wc?: number[], nrm?: THREE.Vector3) {
    const nn = nrm || new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const v of [a, b, c]) { this.p.push(v.x, v.y + this.yOff, v.z); this.n.push(nn.x, nn.y, nn.z); this.c.push(col.r, col.g, col.b); }
    this.w.push(...(wa || [0, -50]), ...(wb || [0, -50]), ...(wc || [0, -50]));
  }
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, col: THREE.Color, wa?: number[], wb?: number[], wc?: number[], wd?: number[]) {
    this.tri(a, b, c, col, wa, wb, wc); this.tri(a, c, d, col, wa, wc, wd);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aWin', new THREE.Float32BufferAttribute(this.w, 2));
    g.computeBoundingSphere();
    return g;
  }
}

function pipR(r: Pt[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Make sure two triangles point the way we want (outwards / upwards). */
function orient(buf: GeoBuf, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3 | null, col: THREE.Color, want: THREE.Vector3, wins?: number[][]) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  const flip = n.dot(want) < 0;
  if (d) { if (flip) buf.quad(a, d, c, b, col, wins?.[0], wins?.[3], wins?.[2], wins?.[1]); else buf.quad(a, b, c, d, col, wins?.[0], wins?.[1], wins?.[2], wins?.[3]); }
  else { if (flip) buf.tri(a, c, b, col, wins?.[0], wins?.[2], wins?.[1]); else buf.tri(a, b, c, col, wins?.[0], wins?.[1], wins?.[2]); }
}

function walls(buf: GeoBuf, b: Building, top: number, col: THREE.Color, win: boolean) {
  b.rings.forEach(r => {
    let u = 0;
    for (let i = 0; i < r.length - 1; i++) {
      const p = r[i], q = r[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue;
      let nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L;
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      // outward = the side that's outside the footprint
      const inOuter = pipR(b.rings[0], mx + nx * 0.15, my + ny * 0.15);
      let inside = inOuter; for (let k = 1; k < b.rings.length; k++) if (pipR(b.rings[k], mx + nx * 0.15, my + ny * 0.15)) inside = !inside;
      if (inside) { nx = -nx; ny = -ny; }
      const bot = b.foot - b.base - 0.3;
      const a = W(p[0], p[1], bot), bb = W(q[0], q[1], bot), c = W(q[0], q[1], top), d = W(p[0], p[1], top);
      const wa = win ? [u, bot] : undefined, wb = win ? [u + L, bot] : undefined, wc = win ? [u + L, top] : undefined, wd = win ? [u, top] : undefined;
      orient(buf, a, bb, c, d, col, new THREE.Vector3(nx, 0, ny), [wa!, wb!, wc!, wd!].map(x => x || [0, -50]));
      u += L;
    }
  });
}

function flatTop(buf: GeoBuf, rings: Pt[][], h: number, col: THREE.Color) {
  const contour = rings[0].slice(0, -1).map(p => new THREE.Vector2(p[0], p[1]));
  const holes = rings.slice(1).map(r => r.slice(0, -1).map(p => new THREE.Vector2(p[0], p[1])));
  let tris: number[][];
  try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch { return; }
  const all = contour.concat(...holes);
  const up = new THREE.Vector3(0, 1, 0);
  for (const t of tris) {
    const [a, b, c] = t.map(i => W(all[i].x, all[i].y, h));
    orient(buf, a, b, c, null, col, up);
  }
}

const brick = new THREE.Color(0x9a5a45), cap = new THREE.Color(0x6e6a64), pot = new THREE.Color(0xb0603c);
function box(buf: GeoBuf, x: number, y: number, ux: number, uy: number, hx: number, hy: number, z0: number, z1: number, col: THREE.Color) {
  const vx = -uy, vy = ux;
  const P = (a: number, b: number, z: number) => W(x + ux * a + vx * b, y + uy * a + vy * b, z);
  const c = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]];
  for (let i = 0; i < 4; i++) {
    const p = c[i], q = c[(i + 1) % 4];
    const mid = new THREE.Vector3((p[0] + q[0]) / 2 * ux + (p[1] + q[1]) / 2 * vx, 0, (p[0] + q[0]) / 2 * uy + (p[1] + q[1]) / 2 * vy);
    orient(buf, P(p[0], p[1], z0), P(q[0], q[1], z0), P(q[0], q[1], z1), P(p[0], p[1], z1), col, mid);
  }
  orient(buf, P(-hx, -hy, z1), P(hx, -hy, z1), P(hx, hy, z1), P(-hx, hy, z1), col, new THREE.Vector3(0, 1, 0));
}

/** Clip a convex polygon (in the roof's u,v frame) to the side where a + bu*u + bv*v <= 0. */
function clipPoly(poly: number[][], a: number, bu: number, bv: number) {
  const out: number[][] = [], f = (p: number[]) => a + bu * p[0] + bv * p[1];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
/** Roof profile along a straight line in the roof frame: the breakpoints of min(planes), as [t, k] pairs. */
function profile(planes: [number, number, number][], p0: number[], p1: number[]) {
  const ts = [0, 1], at = (t: number) => { const u = p0[0] + (p1[0] - p0[0]) * t, v = p0[1] + (p1[1] - p0[1]) * t; return planes.map(([a, bu, bv]) => a + bu * u + bv * v); };
  const f0 = at(0), f1 = at(1);
  for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
    const d0 = f0[i] - f0[j], d1 = f1[i] - f1[j];
    if ((d0 < 0 && d1 > 0) || (d0 > 0 && d1 < 0)) ts.push(d0 / (d0 - d1));
  }
  ts.sort((a, b) => a - b);
  return ts.map(t => [t, Math.min(...at(t))]);
}
const UP = new THREE.Vector3(0, 1, 0);
/**
 * Any pitched roof: each plane's facet is the box clipped to where that plane is the lowest, so gables, hips, half-hips,
 * pyramids, lean-tos, gambrels and mansards all come out of the same few lines. Gable ends get wall-coloured triangles,
 * long ridges a row of ridge tiles.
 */
function pitchedRoof(buf: GeoBuf, p: RoofPart, wallCol: THREE.Color, roofCol: THREE.Color, fine = true) {
  const ov = 0.35, { cx, cy, ux, uy, hl, hw, eave, roofH } = p, vx = -uy, vy = ux;
  const planes = roofPlanes(p);
  const P = (u: number, v: number, k: number) => W(cx + ux * u + vx * v, cy + uy * u + vy * v, eave + roofH * k);
  const outline = [[-hl - ov, -hw - ov], [hl + ov, -hw - ov], [hl + ov, hw + ov], [-hl - ov, hw + ov]];
  planes.forEach(([a, bu, bv], i) => {
    let poly = outline;
    for (let j = 0; j < planes.length && poly.length > 2; j++) if (j !== i) poly = clipPoly(poly, a - planes[j][0], bu - planes[j][1], bv - planes[j][2]);
    if (poly.length < 3) return;
    let ar = 0; for (let k = 0; k < poly.length; k++) { const q = poly[k], r = poly[(k + 1) % poly.length]; ar += q[0] * r[1] - r[0] * q[1]; }
    if (Math.abs(ar) < 0.02) return;
    // slopes facing one way a touch darker than the other, hips in between (the model-village look)
    const col = bv > 1e-6 ? roofCol.clone().multiplyScalar(0.86) : Math.abs(bu) > 1e-6 ? roofCol.clone().multiplyScalar(0.93) : roofCol;
    const v0 = P(poly[0][0], poly[0][1], a + bu * poly[0][0] + bv * poly[0][1]);
    for (let k = 1; k < poly.length - 1; k++) {
      const q = poly[k], r = poly[k + 1];
      orient(buf, v0, P(q[0], q[1], a + bu * q[0] + bv * q[1]), P(r[0], r[1], a + bu * r[0] + bv * r[1]), null, col, UP);
    }
  });
  // the walls up into the roof on each side of the box (gable ends, lean-to sides), and the dark barge edge under the overhang
  const sides: [number[], number[], number[], number][] = [[[-hl, -hw], [-hl, hw], [-1, 0], 0], [[hl, -hw], [hl, hw], [1, 0], 0], [[-hl, -hw], [hl, -hw], [0, -1], 0], [[-hl, hw], [hl, hw], [0, 1], 0]];
  for (const [a, b, n] of sides) {
    const want = new THREE.Vector3(ux * n[0] + vx * n[1], 0, uy * n[0] + vy * n[1]);
    for (const [d, col, base] of [[0, wallCol, true], [ov, roofCol.clone().multiplyScalar(0.7), false]] as [number, THREE.Color, boolean][]) {
      const a2 = [a[0] + n[0] * d - (n[1] ? ov : 0) * (d ? 1 : 0), a[1] + n[1] * d - (n[0] ? ov : 0) * (d ? 1 : 0)];
      const b2 = [b[0] + n[0] * d + (n[1] ? ov : 0) * (d ? 1 : 0), b[1] + n[1] * d + (n[0] ? ov : 0) * (d ? 1 : 0)];
      const pr = profile(planes, a2, b2), at = (t: number) => [a2[0] + (b2[0] - a2[0]) * t, a2[1] + (b2[1] - a2[1]) * t];
      if (Math.max(...pr.map(q => q[1])) < 0.04) continue;
      const pts = pr.map(([t, k]) => { const q = at(t); return P(q[0], q[1], base ? Math.max(0, k) : k); });
      const s0 = base ? P(a2[0], a2[1], 0) : pts[0], s1 = base ? P(b2[0], b2[1], 0) : pts[pts.length - 1];
      const ring = base ? [s0, ...pts, s1] : pts;
      for (let k = 1; k < ring.length - 1; k++) {
        const e1 = new THREE.Vector3().subVectors(ring[k], ring[0]), e2 = new THREE.Vector3().subVectors(ring[k + 1], ring[0]);
        if (e1.cross(e2).lengthSq() < 1e-6) continue;
        orient(buf, ring[0], ring[k], ring[k + 1], null, col, want);
      }
    }
  }
  // ridge tiles along any level ridge
  const pr = profile(planes, [-hl - ov, 0], [hl + ov, 0]), top = pr.filter(q => q[1] > 0.995);
  if (fine && top.length >= 2 && roofH > 0.8) {
    const u0 = -hl - ov + top[0][0] * 2 * (hl + ov), u1 = -hl - ov + top[top.length - 1][0] * 2 * (hl + ov);
    if (u1 - u0 > 1) {
      // a raised strip with sloping sides (no ends: you never see them)
      const rc = roofCol.clone().multiplyScalar(0.72), z = 1 + 0.09 / roofH, zs = 1 - 0.1 / roofH;
      orient(buf, P(u0, -0.1, z), P(u1, -0.1, z), P(u1, 0.1, z), P(u0, 0.1, z), rc, UP);
      for (const s of [-1, 1]) orient(buf, P(u0, s * 0.1, z), P(u1, s * 0.1, z), P(u1, s * 0.16, zs), P(u0, s * 0.16, zs), rc, new THREE.Vector3(vx * s, 0.5, vy * s));
    }
  }
}

let flakeTex: THREE.Texture | null = null;
function flake() {
  if (flakeTex) return flakeTex;
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return (flakeTex = new THREE.CanvasTexture(c));
}

/** A soft round spot, bright in the middle: lamp pools and landing rings share it. */
let discTex: THREE.Texture | null = null;
function glowDisc() {
  if (discTex) return discTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (discTex = new THREE.CanvasTexture(c));
}

// ---------- landmarks: church towers, shopfronts, name signs, street furniture ----------
function pyramid(buf: GeoBuf, x: number, y: number, ux: number, uy: number, hs: number, z0: number, z1: number, col: THREE.Color) {
  const vx = -uy, vy = ux, apex = W(x, y, z1);
  const c = [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]].map(([a, b]) => W(x + ux * a + vx * b, y + uy * a + vy * b, z0));
  for (let i = 0; i < 4; i++) {
    const p = c[i], q = c[(i + 1) % 4], mid = new THREE.Vector3((p.x + q.x) / 2 - apex.x, 0.4 * Math.sign(z1 - z0), (p.z + q.z) / 2 - apex.z);
    orient(buf, p, q, apex, null, i % 2 ? col.clone().multiplyScalar(0.88) : col, mid);
  }
}
function churchTower(buf: GeoBuf, b: Building, t: NonNullable<Landmark['tower']>, col: THREE.Color) {
  const bot = b.foot - b.base - 0.3;
  box(buf, t.x, t.y, b.ux, b.uy, t.hs, t.hs, bot, t.h, col);
  if (t.spire) pyramid(buf, t.x, t.y, b.ux, b.uy, t.hs * 0.92, t.h, t.h + t.hs * 3.4, new THREE.Color(0x5d636b));
  else for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    // battlements: a little pinnacle on each corner
    const px = t.x + (b.ux * a - b.uy * c) * (t.hs - 0.35), py = t.y + (b.uy * a + b.ux * c) * (t.hs - 0.35);
    box(buf, px, py, b.ux, b.uy, 0.35, 0.35, t.h, t.h + 1.2, col);
  }
}

/** All the name boards share one texture: 512 x 80 cells, four to a row. */
class SignAtlas {
  cv = document.createElement('canvas'); c: CanvasRenderingContext2D; n = 0;
  static CW = 512; static CH = 80; static COLS = 4; static ROWS = 25;
  constructor() { this.cv.width = SignAtlas.CW * SignAtlas.COLS; this.cv.height = SignAtlas.CH * SignAtlas.ROWS; this.c = this.cv.getContext('2d')!; }
  get full() { return this.n >= SignAtlas.COLS * SignAtlas.ROWS; }
  /** Draws a board and returns its uv box [u0, v0, u1, v1] (v up, for a flipY texture). */
  add(text: string, bg: number, k: PoiKind): number[] {
    const i = this.n++, cx = (i % SignAtlas.COLS) * SignAtlas.CW, cy = Math.floor(i / SignAtlas.COLS) * SignAtlas.CH, c = this.c;
    const { CW, CH } = SignAtlas;
    c.fillStyle = '#' + bg.toString(16).padStart(6, '0'); c.fillRect(cx, cy, CW, CH);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.strokeRect(cx + 4, cy + 4, CW - 8, CH - 8);
    const pub = k === 'pub', serif = pub || k === 'church' || k === 'civic' || k === 'memorial';
    let fs = 50;
    const font = () => `${serif ? '700' : '800'} ${fs}px ${serif ? 'Georgia,"Times New Roman",serif' : 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'}`;
    c.font = font(); while (fs > 20 && c.measureText(text).width > CW - 40) { fs -= 2; c.font = font(); }
    c.fillStyle = pub ? '#e9c97a' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, cx + CW / 2, cy + CH / 2 + 2, CW - 30);
    const H = this.cv.height, Wd = this.cv.width;
    return [cx / Wd, 1 - (cy + CH) / H, (cx + CW) / Wd, 1 - cy / H];
  }
}

/** Textured quads (position, normal, uv) for the boards. */
class QuadBuf {
  p: number[] = []; n: number[] = []; u: number[] = [];
  /** a = bottom-left, b = bottom-right (as seen from the front), z0..z1 heights, normal (nx, ny) on the map */
  quad(ax: number, ay: number, bx: number, by: number, z0: number, z1: number, nx: number, ny: number, uv: number[], yOff: number) {
    const v = [[ax, ay, z0, uv[0], uv[1]], [bx, by, z0, uv[2], uv[1]], [bx, by, z1, uv[2], uv[3]], [ax, ay, z1, uv[0], uv[3]]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const [x, y, z, uu, vv] = v[k]; this.p.push(x - HALF, z + yOff, y - HALF); this.n.push(nx, 0, ny); this.u.push(uu, vv); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}
const LM_ICON: Partial<Record<PoiKind, string>> = { church: '⛪', pub: '🍺', station: '🚉', school: '🏫', super: '🛒', civic: '🏛️', memorial: '🎖️' };

// ---------- the village ----------
export interface VillageOpts { low: boolean; level: number; tilt: boolean; artScale: number }
const TILE = 150, NT = SIZE / TILE;

/** Cut the current cup out of a zone-shaded surface (`edge`: darken the cut turf round it a little). */
function cutHole<T extends THREE.Material>(m: T, edge: boolean): T {
  const zoneHook = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    zoneHook.call(m, sh, r); Object.assign(sh.uniforms, holeU);
    sh.fragmentShader = 'uniform vec3 uHole;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (uHole.z > 0.0) {
        float hd = distance(vZw, uHole.xy);
        if (hd < uHole.z) discard;
        ${edge ? 'diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(uHole.z, uHole.z + 0.09, hd));' : ''}
      }`);
  };
  // its own key, or it shares the uncut shader of whichever similar material is drawn first
  m.customProgramCacheKey = () => 'zone-cut' + (edge ? 'e' : '');
  return m;
}

/**
 * The inside of a cup: a white plastic liner round the top, then dark soil down to the bottom, with the sunny side of the
 * wall a little brighter. Sits in the flag's group (origin = ground at the cup) and is seen through the hole in the turf.
 */
function cupWell(ground: Ground, cx: number, cy: number) {
  const N = 32, R = CUP_VIS_R, D = CUP_DEPTH, g0 = terrainAt(ground, cx, cy);
  // rows: lip (just proud of the turf so no gap shows), liner, liner foot, soil, bottom edge
  const rows: [number, number, number][] = [[R + 0.03, 0.03, 0], [R, -0.02, 0], [R, -0.2, 1], [R, -0.24, 2], [R, -D, 3]];
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const sun = new THREE.Vector3(-420, 330, 330).normalize();
  const tone = (k: number, lit: number) => {
    const liner = 0.95 - 0.12 * (1 - lit), soil = 0.17 + 0.07 * lit;
    return k === 0 ? [liner, liner, liner * 0.97] : k === 1 ? [liner * 0.86, liner * 0.85, liner * 0.82] : k === 2 ? [soil * 1.1, soil, soil * 0.8] : [0.05, 0.05, 0.04];
  };
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    // inward-facing wall: lit when it faces the sun
    const lit = Math.max(0, -ca * sun.x - sa * sun.z);
    for (const [r, dz, k] of rows) {
      const top = groundAt(ground, cx + ca * R, cy + sa * R) - g0;
      pos.push(ca * r, (dz > -0.05 ? top : 0) + dz, sa * r); col.push(...tone(k, lit));
    }
  }
  const M = rows.length;
  for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) {
    const a = i * M + j, b = a + M;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  // the bottom
  const c0 = pos.length / 3; pos.push(0, -D, 0); col.push(0.04, 0.04, 0.035);
  for (let i = 0; i < N; i++) idx.push(c0, i * M + M - 1, (i + 1) * M + M - 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.renderOrder = -1;
  return m;
}

/**
 * How finely the village is drawn, best first. Only the drawing changes: the course and the physics are the same at every level.
 * ratio: most screen pixels per CSS pixel. most: most pixels in all, so a big tablet screen costs no more than a small phone's.
 * shadow: shadow map size. soft: shadow blur. aniso: sharpness of the ground seen at a low angle. near: metres of detailed houses.
 */
export const DETAIL = [
  { ratio: 2.5, most: Infinity, shadow: 4096, soft: 5, aniso: 16, near: 260 },
  { ratio: 2, most: 1.6e6, shadow: 4096, soft: 5, aniso: 4, near: 260 },
  { ratio: 1.75, most: 1.1e6, shadow: 2048, soft: 3, aniso: 4, near: 220 },
  { ratio: 1.5, most: 0.75e6, shadow: 2048, soft: 3, aniso: 2, near: 180 },
  { ratio: 1.25, most: 0.5e6, shadow: 2048, soft: 3, aniso: 1, near: 150 },
];

export class Village {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera;
  composer: EffectComposer | null = null; tiltH!: ShaderPass; tiltV!: ShaderPass;
  sun: THREE.DirectionalLight;
  tiles: { cx: number; cy: number; detail: THREE.Mesh; simple: THREE.Mesh }[] = [];
  board = new THREE.Group(); course = new THREE.Group();
  ball: THREE.Mesh; blob: THREE.Mesh; trail: THREE.Mesh; trailPts: { p: THREE.Vector3; t: number }[] = []; private clock = 0;
  dots!: THREE.InstancedMesh; marker!: THREE.Group; markerRing!: THREE.Mesh; bounceRings: THREE.Mesh[] = [];
  flags: { g: THREE.Group; stick: THREE.Group; cloth: THREE.Mesh; mat: THREE.MeshLambertMaterial; label: THREE.Sprite; cup: THREE.Mesh; well: THREE.Mesh }[] = [];
  /** paper confetti when you hole out */
  confettiM!: THREE.InstancedMesh; confettiData: { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; col: THREE.Color; q: THREE.Quaternion; spin: THREE.Vector3; ph: number }[] = [];
  tilt: boolean; low: boolean; pixelRatio = 1; level: number;
  private groundTex: THREE.Texture | null = null;
  private zoneAnim: { t: number; dur: number } | null = null;
  hemi: THREE.HemisphereLight; fogScale = 1; weather: Weather | null = null;
  precip: THREE.LineSegments | THREE.Points | null = null; precipVel = new THREE.Vector3(); precipBox = 70;
  puffs!: THREE.InstancedMesh; puffData: { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; s: number; col: THREE.Color; q: THREE.Quaternion; spin: THREE.Vector3 }[] = [];
  /** expanding rings on the ground where the ball first lands */
  rings: { m: THREE.Mesh; life: number; max: number; r: number }[] = [];
  zoneRing!: THREE.Mesh; markerDash!: THREE.Group; markerCross!: THREE.Group;
  /** street lamps and shop windows that light up after dark, and the landmark name tags */
  glowMats: { m: THREE.MeshLambertMaterial; col: number; k: number }[] = []; lmLabels: THREE.Sprite[] = []; private night = 0;
  lampPools: THREE.InstancedMesh | null = null;

  constructor(public canvas: HTMLCanvasElement, opts: VillageOpts) {
    this.low = opts.low; this.tilt = opts.tilt; this.level = opts.level;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    // neutral tone mapping keeps the toy-town colours bright (ACES greyed them out)
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
    const sky = new THREE.Color(0xaedcf2);
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, 600, 1800);
    this.camera = new THREE.PerspectiveCamera(50, 1, 1, 5000);
    // warm, low sun from the south-west + cool sky fill
    this.hemi = new THREE.HemisphereLight(0xdfe6f5, 0x7d6a4a, 1.25); this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffd8a6, 2.6);
    sun.position.set(-420, 330, 330); sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    const sc = sun.shadow.camera; sc.left = -560; sc.right = 560; sc.top = 560; sc.bottom = -560; sc.near = 50; sc.far = 1500;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
    this.scene.add(sun, sun.target);
    this.scene.add(this.board, this.course);

    // ball, its blob shadow and trail
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 }));
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 1.25, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    // the trail: a ribbon that always faces the camera, tapering and fading behind the ball
    const tg = new THREE.BufferGeometry(), TN = Village.TRAIL_MAX, tIdx: number[] = [];
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TN * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < TN - 1; i++) { const a = i * 2; tIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    tg.setIndex(tIdx); tg.setDrawRange(0, 0);
    this.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }));
    this.trail.frustumCulled = false; this.trail.renderOrder = 5;
    this.scene.add(this.ball, this.blob, this.trail);
    this.makePreview();
    // landing puffs: grass, dust, sand, spray
    this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }), Village.PUFF_MAX);
    this.puffs.setColorAt(0, new THREE.Color()); this.puffs.count = 0; this.puffs.frustumCulled = false; this.scene.add(this.puffs);
    this.confettiM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a6a6a, side: THREE.DoubleSide }), Village.CONFETTI_MAX);
    this.confettiM.setColorAt(0, new THREE.Color()); this.confettiM.count = 0; this.confettiM.frustumCulled = false; this.scene.add(this.confettiM);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.visible = false; m.renderOrder = 4; this.scene.add(m); this.rings.push({ m, life: 1, max: 1, r: 1 });
    }
    this.setTilt(this.tilt); this.setLevel(this.level);
  }

  /** Sky, light, fog and rain/snow for the live weather (or calm when off).
   *  `night`: 0 = daylight, 0.5 = dawn/dusk (warm, low light), 1 = full night. Defaults to the weather's own day/night. */
  setWeather(w: Weather, night = w.day ? 0 : 1) {
    this.weather = w;
    const cloud = w.cloud / 100, wet = w.rain > 0.05 ? Math.min(1, 0.4 + w.rain) : 0;
    // 0..1 towards dusk, then 0..1 from dusk to night
    const toDusk = Math.min(1, night * 2), toNight = Math.max(0, night * 2 - 1);
    const sky = new THREE.Color(0xaedcf2).lerp(new THREE.Color(0x9aa1a6), cloud * 0.6 + wet * 0.3);
    sky.lerp(new THREE.Color(0xd7a58c), 0.55 * toDusk * (1 - 0.5 * cloud)).lerp(new THREE.Color(0x232c45), 0.85 * toNight);
    (this.scene.background as THREE.Color).copy(sky); (this.scene.fog as THREE.Fog).color.copy(sky);
    const lerp = (a: number, b: number, c: number) => a + (b - a) * toDusk + (c - b) * toNight;
    this.sun.intensity = (2.6 * (1 - 0.55 * cloud - 0.2 * wet)) * lerp(1, 0.8, 0.18);
    this.sun.color.copy(new THREE.Color(0xffd8a6).lerp(new THREE.Color(0xffa766), toDusk).lerp(new THREE.Color(0x9fb4ff), toNight));
    this.hemi.intensity = lerp(1.25 + 0.25 * cloud, 1.1 + 0.2 * cloud, 0.95);
    this.hemi.color.copy(new THREE.Color(0xdfe6f5).lerp(new THREE.Color(0xc8b4c4), toDusk).lerp(new THREE.Color(0x5a6a9a), toNight));
    this.renderer.toneMappingExposure = lerp(1.0, 1.04, 1.16);
    this.fogScale = w.code === 45 || w.code === 48 ? 0.35 : 1 - 0.35 * wet;
    zoneU.uNight.value = toNight + 0.3 * toDusk * (1 - toNight); zoneU.uWet.value = wet;
    zoneU.uGlow.value = Math.min(1, 0.8 * toDusk + 0.2 * toNight);
    this.night = zoneU.uNight.value; this.setGlow();
    // precipitation around the camera
    if (this.precip) { this.scene.remove(this.precip); this.precip.geometry.dispose(); this.precip = null; }
    const snow = w.snow > 0.01 || (w.code >= 71 && w.code <= 86 && w.code !== 80 && w.code !== 81 && w.code !== 82);
    const rain = !snow && (wet > 0 || (w.code >= 51 && w.code <= 99 && w.code !== 71));
    if (!w.live || (!rain && !snow)) return;
    const n = this.low ? 700 : 1600, B = this.precipBox, pos = new Float32Array(n * (snow ? 3 : 6));
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - .5) * B, y = Math.random() * B * 0.6, z = (Math.random() - .5) * B;
      if (snow) pos.set([x, y, z], i * 3); else pos.set([x, y, z, x, y + 0.9, z], i * 6);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.precip = snow
      ? new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.3, map: flake(), transparent: true, opacity: 0.95, depthWrite: false }))
      : new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8d4e4, transparent: true, opacity: 0.45, depthWrite: false }));
    this.precip.frustumCulled = false; this.scene.add(this.precip);
    // falls, slanted by the wind (map x east -> world x, map y south -> world z)
    this.precipVel.set(w.wind.x * (snow ? 0.6 : 0.35), snow ? -1.6 : -14, w.wind.y * (snow ? 0.6 : 0.35));
  }

  static TRAIL_MAX = 140; static PUFF_MAX = 96; static CONFETTI_MAX = 160;
  /** Holing out: a pop of paper confetti from the cup (n pieces; more for a better score) and a ring across the green. */
  celebrate(x: number, y: number, h: number, n: number) {
    const cols = [0xe8412c, 0xffcb3d, 0xfffaf0, 0x3d7bd9, 0x2f9e5a, 0xff8fb1].map(c => new THREE.Color(c));
    n = Math.min(n, this.low ? 50 : 120);
    for (let i = 0; i < n && this.confettiData.length < Village.CONFETTI_MAX; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 2.2, up = 3.2 + Math.random() * 3.4;
      this.confettiData.push({
        p: new THREE.Vector3(x - HALF + Math.cos(a) * 0.2, h + 0.1, y - HALF + Math.sin(a) * 0.2), v: new THREE.Vector3(Math.cos(a) * r, up, Math.sin(a) * r),
        life: -Math.random() * 0.12, max: 2.2 + Math.random() * 1.2, col: cols[i % cols.length].clone().multiplyScalar(0.9 + Math.random() * 0.2),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
        spin: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(18), ph: Math.random() * 6,
      });
    }
    for (let k = 0; k < 2; k++) {
      const rg = this.rings.reduce((a, b) => (b.life / b.max > a.life / a.max ? b : a));
      rg.life = -k * 0.22; rg.max = 1.1; rg.r = 7 + k * 3;
      rg.m.position.set(x - HALF, h + 0.07, y - HALF); (rg.m.material as THREE.MeshBasicMaterial).color.setHex(k ? 0xffe9a0 : 0xffffff);
    }
  }
  /** A little burst where the ball lands: tumbling flecks of grass, dust, sand or spray, and a ring on a proper landing. */
  puff(x: number, y: number, h: number, kind: 'grass' | 'dust' | 'sand' | 'water' | 'roof', speed: number) {
    const base = new THREE.Color({ grass: 0x7fbf4a, dust: 0xbdb6a5, sand: 0xeadca4, water: 0xe6f4ff, roof: 0xb06a4a }[kind]);
    const big = speed >= 8, n = Math.min(this.low ? 8 : 14, 3 + Math.round(speed / (this.low ? 4 : 2.5))) * (kind === 'water' ? 2 : 1);
    for (let i = 0; i < n && this.puffData.length < Village.PUFF_MAX; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * (big ? 2.4 : 1.6);
      // a few darker clods of earth in with the grass, like a little divot
      const clod = kind === 'grass' && big && i % 4 === 3;
      const col = clod ? new THREE.Color(0x5b4630) : base.clone().multiplyScalar(0.85 + Math.random() * 0.3);
      this.puffData.push({
        p: new THREE.Vector3(x - HALF, h + 0.2, y - HALF), v: new THREE.Vector3(Math.cos(a) * r, (kind === 'water' ? 4 : 2) + Math.random() * (big ? 3 : 2), Math.sin(a) * r),
        life: 0, max: 0.55 + Math.random() * 0.45, s: (kind === 'water' ? 1.3 : 1) * (clod ? 0.6 : 0.7 + Math.random() * 0.6), col,
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)), spin: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(14),
      });
    }
    if (big) for (let k = 0; k < (kind === 'water' ? 2 : 1); k++) {
      const rg = this.rings.reduce((a, b) => (b.life / b.max > a.life / a.max ? b : a));
      rg.life = -k * 0.18; rg.max = kind === 'water' ? 0.9 : 0.6; rg.r = kind === 'water' ? 4.5 : 3.2;
      rg.m.position.set(x - HALF, h + 0.07, y - HALF); (rg.m.material as THREE.MeshBasicMaterial).color.copy(kind === 'grass' ? new THREE.Color(0xf4ffe0) : base);
    }
  }

  setTilt(on: boolean) {
    this.tilt = on;
    if (on && !this.composer) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { samples: this.low ? 0 : 4, type: THREE.HalfFloatType });
      const c = this.composer = new EffectComposer(this.renderer, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      this.tiltH = new ShaderPass(tiltShader(true)); this.tiltV = new ShaderPass(tiltShader(false));
      c.addPass(this.tiltH); c.addPass(this.tiltV); c.addPass(new OutputPass());
      this.resize();
    }
  }

  /** Switch how finely the village is drawn, on the spot. */
  setLevel(level: number) {
    this.level = level;
    const D = DETAIL[level], sh = this.sun.shadow, size = this.low ? Math.min(2048, D.shadow) : D.shadow;
    // soft-edged shadows: a wider filter on full detail
    sh.radius = this.low ? 3 : D.soft;
    if (sh.mapSize.x !== size) {
      sh.mapSize.set(size, size);
      if (sh.map) { sh.map.dispose(); sh.map = null; }
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.setAniso(); this.resize();
  }
  private aniso() { return Math.min(this.renderer.capabilities.getMaxAnisotropy(), DETAIL[this.level].aniso); }
  /** Set on the live texture, because going through three.js would send the whole ground picture to the GPU again. */
  private setAniso() {
    const t = this.groundTex, r = this.renderer; if (!t) return;
    const gl = r.getContext(), ext = gl.getExtension('EXT_texture_filter_anisotropic'), live = (r.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture;
    t.anisotropy = this.aniso();
    if (!ext || !live) return;
    r.state.bindTexture(gl.TEXTURE_2D, live); gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy); r.state.unbindTexture();
  }
  /**
   * Times the course as the camera sees it now at each level, and settles on the first that draws quickly enough.
   * A resting phone runs its graphics slowly for a moment, so the first few pictures don't count and the best level gets extra room.
   */
  choose(prepare: () => void): number {
    const gl = this.renderer.getContext(), px = new Uint8Array(4);
    const time = () => { const a = performance.now(); this.render(); this.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    const last = DETAIL.length - 1;
    for (let level = 0; ; level++) {
      this.setLevel(level);
      prepare(); time(); prepare();   // shaders, textures and the shadow map, then only the houses in view
      for (let i = 0; i < (level ? 2 : 8); i++) if (time() > 90) break;
      const t = [time(), time(), time(), time(), time()].sort((a, b) => a - b)[1];
      if (t < (level ? 12 : 19) || level === last) return level;
      if (t > 45 && level < last - 1) level++;
    }
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, D = DETAIL[this.level];
    this.pixelRatio = Math.min(devicePixelRatio || 1, this.low ? Math.min(1.75, D.ratio) : D.ratio, Math.sqrt(D.most / (w * h)));
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(this.pixelRatio); this.composer.setSize(w, h);
      this.tiltH.uniforms.d.value = 1.6 / w; this.tiltV.uniforms.d.value = 1.6 / h;
    }
  }

  // ---------- building the board ----------
  build(art: HTMLCanvasElement | ImageBitmap, ground: Ground, blds: Building[], physTrees: Tree[], holes: Hole[], segs: BarrierSeg[] = [], extras: Extras | null = null, gardens: Gardens | null = null) {
    // garden and street trees are drawn like the others but aren't in the physics
    const trees = gardens ? physTrees.concat(gardens.trees) : physTrees;
    // free the previous course, including its big ground texture
    for (const g of [this.board, this.course]) {
      g.traverse(o => {
        const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        for (const mt of mats) { const map = (mt as THREE.MeshLambertMaterial).map; if (map) { const img = map.image as ImageBitmap; map.dispose(); if (img && 'close' in img) img.close(); } }
      });
      g.clear();
    }
    this.tiles = [];

    // table and wooden edge
    const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a36 });
    const table = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6f4a2e }));
    table.position.y = -7; table.renderOrder = 3; table.receiveShadow = true; this.board.add(table);
    const E = 9, LIP = 1.3, rp: number[] = [];
    const quadR = (a: number[], b: number[], c: number[], d: number[]) => rp.push(...a, ...b, ...c, ...a, ...c, ...d);
    // each side: a top lip that follows the hills, and an outer face down to the table
    for (const [ox, oy, dx, dy, nx, ny] of [[0, 0, 1, 0, 0, -1], [SIZE, SIZE, -1, 0, 0, 1], [0, SIZE, 0, -1, -1, 0], [SIZE, 0, 0, 1, 1, 0]]) {
      const steps = 45;
      for (let k = -1; k <= steps; k++) {
        const t0 = Math.max(-E, k * SIZE / steps), t1 = Math.min(SIZE + E, (k + 1) * SIZE / steps); if (t1 <= t0) continue;
        const p0 = [ox + dx * t0, oy + dy * t0], p1 = [ox + dx * t1, oy + dy * t1];
        const h0 = terrainAt(ground, p0[0], p0[1]) + LIP, h1 = terrainAt(ground, p1[0], p1[1]) + LIP;
        const v = (p: number[], o: number, h: number) => [p[0] + nx * o - HALF, h, p[1] + ny * o - HALF];
        quadR(v(p0, 0, h0), v(p0, E, h0), v(p1, E, h1), v(p1, 0, h1));
        quadR(v(p0, E, h0), v(p0, E, -7), v(p1, E, -7), v(p1, E, h1));
        quadR(v(p0, 0, -7), v(p0, 0, h0), v(p1, 0, h1), v(p1, 0, -7));
      }
    }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.computeVertexNormals();
    const rim = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0x8a5a36, side: THREE.DoubleSide })); rim.castShadow = true; rim.receiveShadow = true; this.board.add(rim);
    void wood;

    // ground with the baked map art
    const tex = new THREE.Texture(art as TexImageSource); tex.needsUpdate = true; tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; this.groundTex = tex; tex.anisotropy = this.aniso(); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const n = ground.n, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx: number[] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = Math.min(SIZE, i * ground.step), y = Math.min(SIZE, j * ground.step);
      pos[k * 3] = x - HALF; pos[k * 3 + 1] = ground.g[k]; pos[k * 3 + 2] = y - HALF;
      uv[k * 2] = x / SIZE; uv[k * 2 + 1] = y / SIZE;   // flipY off: works the same for a canvas and a worker ImageBitmap
      if (i < n - 1 && j < n - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    gg.setIndex(idx); gg.computeVertexNormals();
    const gmat = cutHole(zoneShade(new THREE.MeshLambertMaterial({ map: tex })), true);
    const groundM = new THREE.Mesh(gg, gmat);
    // houses and trees first, then the ground, the water sheet and the table: what's hidden behind them is never painted
    groundM.renderOrder = 1;
    groundM.receiveShadow = true; this.board.add(groundM);
    // board sides under the ground
    // water surface: follows the smooth terrain, so a coarse 10 m grid is plenty
    const wn = SIZE / 10 + 1, wpos = new Float32Array(wn * wn * 3), widx: number[] = [];
    for (let j = 0; j < wn; j++) for (let i = 0; i < wn; i++) {
      const k = j * wn + i; wpos[k * 3] = i * 10 - HALF; wpos[k * 3 + 1] = terrainAt(ground, i * 10, j * 10) - WATER_LEVEL; wpos[k * 3 + 2] = j * 10 - HALF;
      if (i < wn - 1 && j < wn - 1) widx.push(k, k + wn, k + 1, k + 1, k + wn, k + wn + 1);
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wpos, 3)); wg.setIndex(widx); wg.computeVertexNormals();
    // (the water sheet lies just under the turf everywhere, so the cup is cut out of it too)
    const water = new THREE.Mesh(wg, cutHole(zoneShade(new THREE.MeshLambertMaterial({ color: 0x2ea7e8, emissive: 0x0b2a40 })), false));
    water.receiveShadow = true; water.renderOrder = 2; this.board.add(water);

    // buildings, merged per tile: a detailed mesh and a simple block mesh
    const bm = zoneShade(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    const det: GeoBuf[] = [], sim: GeoBuf[] = [];
    for (let i = 0; i < NT * NT; i++) { det.push(new GeoBuf()); sim.push(new GeoBuf()); }
    const lmOf = new Map<number, Landmark>(); if (extras) for (const lm of extras.lms) lmOf.set(lm.bi, lm);
    const glass = new GeoBuf(), atlas = new SignAtlas(), signs = new QuadBuf();
    blds.forEach((b, bi) => {
      const ti = Math.min(NT - 1, Math.max(0, Math.floor(b.cy / TILE))) * NT + Math.min(NT - 1, Math.max(0, Math.floor(b.cx / TILE)));
      const wc = new THREE.Color(b.wall), rc = new THREE.Color(b.roofCol);
      det[ti].yOff = sim[ti].yOff = b.base;
      walls(det[ti], b, b.eave, wc, true);
      if (b.roof === 'flat') { flatTop(det[ti], b.rings, b.eave, rc); walls(sim[ti], b, b.eave, wc, false); flatTop(sim[ti], b.rings, b.eave, rc); }
      else {
        // whatever the outline doesn't cover with a pitched block (the odd corner of an L) gets a flat lid at the eave
        if (b.wings.length) flatTop(det[ti], b.rings, b.eave - 0.02, rc.clone().multiplyScalar(0.8));
        for (const p of [b as RoofPart, ...b.wings]) pitchedRoof(det[ti], p, wc, rc, !this.low);
        // chimney stacks with a pot or two on top
        for (const c of b.chimneys) {
          box(det[ti], c.x, c.y, b.ux, b.uy, 0.45, 0.4, b.eave + b.roofH * 0.4, c.h, brick); box(det[ti], c.x, c.y, b.ux, b.uy, 0.52, 0.47, c.h, c.h + 0.15, cap);
          const pots = this.low ? [] : ((c.x * 7 + c.y * 13) | 0) % 3 === 0 ? [0] : [-0.2, 0.2];
          for (const o of pots) box(det[ti], c.x + b.ux * o, c.y + b.uy * o, b.ux, b.uy, 0.1, 0.1, c.h + 0.15, c.h + 0.5, pot);
        }
        for (const p of [b as RoofPart, ...b.wings]) {
          box(sim[ti], p.cx, p.cy, p.ux, p.uy, p.hl, p.hw, b.foot - b.base - 0.3, p.eave + p.roofH * 0.45, wc);
          // tint the simple block's top like the roof
          const s = sim[ti], cnt = 6; for (let k = s.c.length - cnt * 3; k < s.c.length; k += 3) { s.c[k] = rc.r; s.c[k + 1] = rc.g; s.c[k + 2] = rc.b; }
        }
      }
      const lm = lmOf.get(bi); if (!lm) return;
      if (lm.tower) { const tc = wc.clone().multiplyScalar(0.92); churchTower(det[ti], b, lm.tower, tc); churchTower(sim[ti], b, lm.tower, tc); }
      if (lm.face && !atlas.full) {
        // shopfront: big ground-floor windows and a fascia board with the name, on the wall facing the street
        const { a, b: e, nx, ny } = lm.face, L = Math.hypot(e[0] - a[0], e[1] - a[1]);
        // left-to-right as seen from the street
        let [p, q] = (e[0] - a[0]) * ny - (e[1] - a[1]) * nx > 0 ? [a, e] : [e, a];
        const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, inset = Math.max(0.3, (L - 14) / 2);
        p = [p[0] + ux * inset + nx * 0.07, p[1] + uy * inset + ny * 0.07]; q = [q[0] - ux * inset + nx * 0.07, q[1] - uy * inset + ny * 0.07];
        const ground0 = b.foot - b.base, z0 = Math.min(ground0 + 2.7, b.eave - 0.9), z1 = z0 + 0.8;
        signs.quad(p[0], p[1], q[0], q[1], z0, z1, nx, ny, atlas.add(lm.name, lm.col, lm.k), b.base);
        if (lm.k !== 'church' && lm.k !== 'school' && z0 - ground0 > 2) {
          const g0 = [p[0] + ux * 0.4 + nx * 0.01, p[1] + uy * 0.4 + ny * 0.01], g1 = [q[0] - ux * 0.4 + nx * 0.01, q[1] - uy * 0.4 + ny * 0.01];
          glass.yOff = b.base;
          orient(glass, W(g0[0], g0[1], ground0 + 0.45), W(g1[0], g1[1], ground0 + 0.45), W(g1[0], g1[1], z0 - 0.15), W(g0[0], g0[1], z0 - 0.15), new THREE.Color(0x2f3c48), new THREE.Vector3(nx, 0, ny));
        }
      }
    });
    // garden fences, front walls and hedges, and sheds go in with the houses, so far-off tiles drop them with the detail
    if (gardens) {
      const tileOf = (x: number, y: number) => Math.min(NT - 1, Math.max(0, Math.floor(y / TILE))) * NT + Math.min(NT - 1, Math.max(0, Math.floor(x / TILE)));
      for (const f of gardens.fences) {
        const [ax, ay] = f.a, [bx, by] = f.b, L = Math.hypot(bx - ax, by - ay); if (L < 0.3) continue;
        const buf = det[tileOf((ax + bx) / 2, (ay + by) / 2)]; buf.yOff = 0;
        const ux = (bx - ax) / L, uy = (by - ay) / L, half = f.k === 1 ? 0.4 : f.k === 2 ? 0.14 : 0.05;
        const col = new THREE.Color(f.col);
        const ga = terrainAt(ground, ax, ay) - 0.2, gb = terrainAt(ground, bx, by) - 0.2, h = f.h + 0.2;
        const Q = (x: number, y: number, side: number, z: number) => W(x - uy * half * side, y + ux * half * side, z);
        const a0 = Q(ax, ay, 1, ga), a1 = Q(ax, ay, 1, ga + h), b0 = Q(bx, by, 1, gb), b1 = Q(bx, by, 1, gb + h);
        const c0 = Q(ax, ay, -1, ga), c1 = Q(ax, ay, -1, ga + h), d0 = Q(bx, by, -1, gb), d1 = Q(bx, by, -1, gb + h);
        const n1 = new THREE.Vector3(-uy, 0, ux);
        orient(buf, a0, b0, b1, a1, col, n1); orient(buf, c0, d0, d1, c1, col, n1.clone().negate());
        orient(buf, a1, b1, d1, c1, f.k === 1 ? col.clone().multiplyScalar(1.12) : f.k === 2 ? col.clone().multiplyScalar(0.85) : col, UP);
        if (f.k !== 0) { orient(buf, a0, a1, c1, c0, col, new THREE.Vector3(-ux, 0, -uy)); orient(buf, b0, b1, d1, d0, col, new THREE.Vector3(ux, 0, uy)); }
        else {
          // fence posts every couple of metres
          if (!this.low) for (let t = 0; t <= L; t += 3.6) { const px = ax + ux * t, py = ay + uy * t, g = terrainAt(ground, px, py); box(buf, px, py, ux, uy, 0.07, 0.07, g - 0.1, g + f.h + 0.1, col.clone().multiplyScalar(0.8)); }
        }
      }
      for (const sh of gardens.sheds) {
        const buf = det[tileOf(sh.x, sh.y)], g = terrainAt(ground, sh.x, sh.y); buf.yOff = 0;
        const col = new THREE.Color(sh.col), vx = -sh.uy, vy = sh.ux;
        box(buf, sh.x, sh.y, sh.ux, sh.uy, sh.hl, sh.hw, g - 0.2, g + sh.h - 0.3, col);
        // a felt pent roof, overhanging a little
        const R = (a: number, b: number, z: number) => W(sh.x + sh.ux * a + vx * b, sh.y + sh.uy * a + vy * b, g + z);
        orient(buf, R(-sh.hl - 0.15, -sh.hw - 0.2, sh.h - 0.45), R(sh.hl + 0.15, -sh.hw - 0.2, sh.h - 0.45), R(sh.hl + 0.15, sh.hw + 0.2, sh.h), R(-sh.hl - 0.15, sh.hw + 0.2, sh.h), new THREE.Color(0x3f4044), UP);
        for (const s of [-1, 1]) orient(buf, R(s * sh.hl, -sh.hw, sh.h - 0.3), R(s * sh.hl, sh.hw, sh.h - 0.3), R(s * sh.hl, sh.hw, sh.h - 0.02), null, col, new THREE.Vector3(sh.ux * s, 0, sh.uy * s));
        orient(buf, R(-sh.hl, sh.hw, sh.h - 0.3), R(sh.hl, sh.hw, sh.h - 0.3), R(sh.hl, sh.hw, sh.h - 0.02), R(-sh.hl, sh.hw, sh.h - 0.02), col, new THREE.Vector3(vx, 0, vy));
      }
    }
    for (let ty = 0; ty < NT; ty++) for (let tx = 0; tx < NT; tx++) {
      const i = ty * NT + tx;
      const d = new THREE.Mesh(det[i].geometry(), bm), s = new THREE.Mesh(sim[i].geometry(), bm);
      d.castShadow = true; d.receiveShadow = true; s.receiveShadow = true; s.visible = false;
      this.board.add(d, s);
      this.tiles.push({ cx: (tx + .5) * TILE, cy: (ty + .5) * TILE, detail: d, simple: s });
    }

    this.glowMats = []; this.lmLabels = []; this.lampPools = null;
    if (extras) this.buildExtras(extras, ground, blds, glass, atlas, signs);

    // crisp tee boxes and green edges as real geometry (the painted map is soft this close to the camera)
    {
      const gb = new GeoBuf(), up = new THREE.Vector3(0, 1, 0), lift = 0.05;
      const fringe = new THREE.Color(0x5cc64a), edge = new THREE.Color(0x48a83a), teeIn = new THREE.Color(0xa4f06e), teeEdge = new THREE.Color(0x4fae3c);
      const ring = (cx: number, cy: number, r0: number, r1: number, col: THREE.Color) => {
        const n = 48;
        for (let k = 0; k < n; k++) {
          const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
          const P = (r: number, a: number) => { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; return W(x, y, terrainAt(ground, x, y) + lift); };
          orient(gb, P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), col, up);
        }
      };
      const rect = (cx: number, cy: number, hx: number, hy: number, col: THREE.Color, dz: number) => {
        const P = (x: number, y: number) => W(x, y, terrainAt(ground, x, y) + lift + dz);
        orient(gb, P(cx - hx, cy - hy), P(cx + hx, cy - hy), P(cx + hx, cy + hy), P(cx - hx, cy + hy), col, up);
      };
      for (const h of holes) {
        ring(h.cup.x, h.cup.y, 12, 14.5, fringe);                  // GREEN_R .. fringe
        ring(h.cup.x, h.cup.y, 14.5, 14.8, edge);
        rect(h.tee.x, h.tee.y, 4.3, 3.3, teeEdge, 0); rect(h.tee.x, h.tee.y, 4, 3, teeIn, 0.01);
      }
      const gm = new THREE.Mesh(gb.geometry(), zoneShade(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
      gm.receiveShadow = true; this.course.add(gm);
    }

    // hedges, walls and fences: thin sloped boxes along each segment, merged into one mesh
    if (segs.length) {
      const fb = new GeoBuf(), rr = mulberry(segs.length + 3);
      const hedgeCols = [0x2f8038, 0x3a8c3c, 0x2a7034], wallCols = [0xb7a68e, 0xa99a86, 0x9e5c45], fenceCol = new THREE.Color(0x8b6a48);
      for (const sg of segs) {
        const [ax, ay] = sg.a, [bx, by] = sg.b, L = Math.hypot(bx - ax, by - ay); if (L < 0.2) continue;
        const ux = (bx - ax) / L, uy = (by - ay) / L, half = sg.k === HEDGE ? 0.6 : sg.k === WALL ? 0.18 : 0.06;
        const hgt = BARRIER_H[sg.k] * (sg.k === HEDGE ? 0.9 + rr() * 0.2 : 1);
        const col = sg.k === HEDGE ? new THREE.Color(hedgeCols[(rr() * 3) | 0]) : sg.k === WALL ? new THREE.Color(wallCols[(rr() * 3) | 0]) : fenceCol;
        const ga = terrainAt(ground, ax, ay) - 0.2, gb = terrainAt(ground, bx, by) - 0.2;
        const P = (x: number, y: number, side: number, h: number) => W(x - uy * half * side, y + ux * half * side, h);
        const a0 = P(ax, ay, 1, ga), a1 = P(ax, ay, 1, ga + hgt + 0.2), b0 = P(bx, by, 1, gb), b1 = P(bx, by, 1, gb + hgt + 0.2);
        const c0 = P(ax, ay, -1, ga), c1 = P(ax, ay, -1, ga + hgt + 0.2), d0 = P(bx, by, -1, gb), d1 = P(bx, by, -1, gb + hgt + 0.2);
        const n1 = new THREE.Vector3(-uy, 0, ux), n2 = n1.clone().negate();
        orient(fb, a0, b0, b1, a1, col, n1); orient(fb, c0, d0, d1, c1, col, n2);
        orient(fb, a1, b1, d1, c1, sg.k === HEDGE ? col.clone().multiplyScalar(1.12) : col, new THREE.Vector3(0, 1, 0));
        orient(fb, a0, a1, c1, c0, col, new THREE.Vector3(-ux, 0, -uy)); orient(fb, b0, b1, d1, d0, col, new THREE.Vector3(ux, 0, uy));
      }
      const fm = new THREE.Mesh(fb.geometry(), zoneShade(new THREE.MeshLambertMaterial({ vertexColors: true })));
      fm.castShadow = true; fm.receiveShadow = true; this.board.add(fm);
    }

    // trees: instanced trunks and two canopy shapes
    const rnd = mulberry(trees.length * 7 + 1);
    const trunkG = new THREE.CylinderGeometry(0.22, 0.32, 1, 5).translate(0, 0.5, 0);
    const blobG = new THREE.IcosahedronGeometry(1, 0), coneG = new THREE.ConeGeometry(1, 2.2, 6);
    const trunkM = new THREE.InstancedMesh(trunkG, zoneShade(new THREE.MeshLambertMaterial({ color: 0x6b4a33 })), Math.max(1, trees.length));
    const kinds = [trees.filter(t => t.kind === 0), trees.filter(t => t.kind === 1)];
    const can = [new THREE.InstancedMesh(blobG, zoneShade(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), Math.max(1, kinds[0].length)),
      new THREE.InstancedMesh(coneG, zoneShade(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), Math.max(1, kinds[1].length))];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), col = new THREE.Color();
    trees.forEach((t, i) => {
      m4.compose(W(t.x, t.y, terrainAt(ground, t.x, t.y) - 0.1), q, s3.set(1, t.trunk + 0.6, 1)); trunkM.setMatrixAt(i, m4);
    });
    trunkM.count = trees.length;
    const greens = [0x3f9a3c, 0x52ad45, 0x2f8a40, 0x6fbd4a, 0x34823f];
    kinds.forEach((list, k) => {
      list.forEach((t, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
        const sy = k === 0 ? t.r * (0.85 + rnd() * 0.25) : t.r * 0.95;
        m4.compose(W(t.x, t.y, terrainAt(ground, t.x, t.y) + (k === 0 ? t.cy : t.trunk + t.r * 1.0)), q, s3.set(t.r, sy, t.r)); can[k].setMatrixAt(i, m4);
        can[k].setColorAt(i, col.setHex(greens[(rnd() * greens.length) | 0]).multiplyScalar(0.9 + rnd() * 0.2));
      });
      can[k].count = list.length;
    });
    for (const m of [trunkM, ...can]) { m.castShadow = true; m.receiveShadow = true; this.board.add(m); }
    // garden shrubs: small squashed blobs, some in flower (no shadows: there are lots and they're tiny)
    if (gardens && gardens.shrubs.length) {
      const sm = new THREE.InstancedMesh(blobG, zoneShade(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), gardens.shrubs.length);
      gardens.shrubs.forEach((sh, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
        m4.compose(W(sh.x, sh.y, terrainAt(ground, sh.x, sh.y) + sh.r * 0.45), q, s3.set(sh.r, sh.r * 0.8, sh.r)); sm.setMatrixAt(i, m4);
        sm.setColorAt(i, col.setHex(sh.col).multiplyScalar(0.9 + rnd() * 0.2));
      });
      sm.receiveShadow = true; this.board.add(sm);
    }

    // flags
    this.flags = [];
    holes.forEach((h, i) => {
      const g = new THREE.Group(); g.position.copy(W(h.cup.x, h.cup.y, terrainAt(ground, h.cup.x, h.cup.y)));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 6).translate(0, 2.1, 0), new THREE.MeshLambertMaterial({ color: 0xf4efe3 }));
      pole.castShadow = true;
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 84;
      const c = cv.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 84); c.fillStyle = '#1a1009'; c.font = '800 60px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 64, 46);
      const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshLambertMaterial({ color: 0xe8412c, map: ct, transparent: true });
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0).translate(0.75, 3.7, 0), mat);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0).translate(-0.75, 3.7, 0).rotateY(Math.PI), mat);
      cloth.add(back); cloth.castShadow = true; back.castShadow = true;
      const cup = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14180f }));
      cup.position.y = 0.04;
      const lab = document.createElement('canvas'); lab.width = lab.height = 64;
      const lc = lab.getContext('2d')!; lc.fillStyle = '#e8412c'; lc.beginPath(); lc.arc(32, 32, 28, 0, 7); lc.fill(); lc.lineWidth = 4; lc.strokeStyle = '#fff'; lc.stroke();
      lc.fillStyle = '#fff'; lc.font = '600 36px "Fredoka Variable",system-ui,sans-serif'; lc.textAlign = 'center'; lc.textBaseline = 'middle'; lc.fillText(String(i + 1), 32, 34);
      const lt = new THREE.CanvasTexture(lab); lt.colorSpace = THREE.SRGBColorSpace;
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthTest: false, sizeAttenuation: false, transparent: true }));
      label.scale.set(0.055, 0.055, 1); label.position.y = 7; label.renderOrder = 10;
      // the pole and cloth lift out together (liftFlag); the cup and the number badge stay put
      const stick = new THREE.Group(); stick.add(pole, cloth);
      const well = cupWell(ground, h.cup.x, h.cup.y); well.visible = false;
      g.add(stick, cup, well, label);
      this.course.add(g);
      this.flags.push({ g, stick, cloth, mat, label, cup, well });
    });
    // the hidden cup: just a hole in the grass by a landmark, no flag
    if (extras?.secret) {
      const s = extras.secret;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14180f }));
      hole.position.copy(W(s.x, s.y, terrainAt(ground, s.x, s.y) + 0.04));
      this.course.add(hole);
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  private glow(col: number, k: number, emissiveDay = 0) {
    const m = zoneShade(new THREE.MeshLambertMaterial({ color: col, emissive: emissiveDay }));
    this.glowMats.push({ m, col: emissiveDay, k }); return m;
  }
  private buildExtras(ex: Extras, ground: Ground, blds: Building[], glass: GeoBuf, atlas: SignAtlas, signs: QuadBuf) {
    // totems: a post with the name board, for landmarks without a mapped building
    const fb = new GeoBuf(), heads = new GeoBuf(), globes = new GeoBuf();
    const post = new THREE.Color(0x2f3330);
    for (const t of ex.totems) {
      if (atlas.full) break;
      const gz = terrainAt(ground, t.x, t.y); fb.yOff = gz; heads.yOff = gz;
      const ux = Math.cos(t.ang), uy = Math.sin(t.ang);
      if (t.k === 'memorial') { box(fb, t.x, t.y, ux, uy, 0.9, 0.9, -0.3, 0.8, new THREE.Color(0xa9a395)); box(fb, t.x, t.y, ux, uy, 0.35, 0.35, 0.8, 5.5, new THREE.Color(0xbdb6a6)); }
      for (const sgn of [-1, 1]) box(fb, t.x + ux * sgn * 1.3, t.y + uy * sgn * 1.3, ux, uy, 0.06, 0.06, -0.2, t.k === 'memorial' ? 1.4 : 3.1, post);
      const uv = atlas.add(t.name, ({ station: 0x2b2f36, school: 0x1f3a68, church: 0x3a3a3a, pub: 0x1f3d2b, memorial: 0x3b4a3b } as Record<string, number>)[t.k] || 0x22314f, t.k);
      const z0 = t.k === 'memorial' ? 0.6 : 2.3, z1 = z0 + 0.5, nx = -uy, ny = ux;
      // both faces, each reading left to right
      signs.quad(t.x - ux * 1.45 + nx * 0.03, t.y - uy * 1.45 + ny * 0.03, t.x + ux * 1.45 + nx * 0.03, t.y + uy * 1.45 + ny * 0.03, z0, z1, nx, ny, uv, gz);
      signs.quad(t.x + ux * 1.45 - nx * 0.03, t.y + uy * 1.45 - ny * 0.03, t.x - ux * 1.45 - nx * 0.03, t.y - uy * 1.45 - ny * 0.03, z0, z1, -nx, -ny, uv, gz);
    }
    // street furniture
    const pools: number[][] = [];
    const lampCol = new THREE.Color(0x3b423c), red = new THREE.Color(0xc8102e), dred = new THREE.Color(0x8e0c22), white = new THREE.Color(0xf2f0ea), black = new THREE.Color(0x1d1d1d), steel = new THREE.Color(0x8a9094), pane = new THREE.Color(0x9fb3bf);
    for (const f of ex.furn) {
      const gz = terrainAt(ground, f.x, f.y); fb.yOff = heads.yOff = globes.yOff = gz;
      const ux = Math.cos(f.ang), uy = Math.sin(f.ang);
      if (f.k === 'lamp') {
        box(fb, f.x, f.y, ux, uy, 0.07, 0.07, -0.2, 5.6, lampCol);
        box(fb, f.x + ux * 0.5, f.y + uy * 0.5, ux, uy, 0.55, 0.05, 5.5, 5.62, lampCol);
        box(heads, f.x + ux * 0.95, f.y + uy * 0.95, ux, uy, 0.28, 0.14, 5.32, 5.5, new THREE.Color(0xfff2d0));
        pools.push([f.x + ux * 0.95, f.y + uy * 0.95, gz]);
      } else if (f.k === 'postbox') {
        box(fb, f.x, f.y, ux, uy, 0.26, 0.26, -0.2, 1.4, red); box(fb, f.x, f.y, ux, uy, 0.3, 0.3, 1.4, 1.55, dred); box(fb, f.x, f.y, ux, uy, 0.31, 0.31, -0.2, 0.12, black);
      } else if (f.k === 'busstop') {
        box(fb, f.x, f.y, ux, uy, 0.05, 0.05, -0.2, 2.9, steel);
        box(fb, f.x, f.y, ux, uy, 0.04, 0.3, 2.35, 2.95, white); box(fb, f.x, f.y, ux, uy, 0.045, 0.31, 2.7, 2.85, red);
      } else if (f.k === 'shelter') {
        box(fb, f.x, f.y, ux, uy, 1.6, 0.75, 2.3, 2.42, steel);
        for (const sgn of [-1, 1]) box(fb, f.x + ux * sgn * 1.55, f.y + uy * sgn * 1.55, ux, uy, 0.05, 0.05, -0.2, 2.3, steel);
        const bx = f.x + uy * 0.7, by = f.y - ux * 0.7; box(fb, bx, by, ux, uy, 1.55, 0.03, 0.15, 2.25, pane);
      } else if (f.k === 'belisha') {
        for (let k = 0; k < 8; k++) box(fb, f.x, f.y, ux, uy, 0.07, 0.07, k * 0.3 - (k ? 0 : 0.2), (k + 1) * 0.3, k % 2 ? white : black);
        { const o = new THREE.Color(0xff9a1f); pyramid(globes, f.x, f.y, 1, 0, 0.2, 2.62, 2.9, o); pyramid(globes, f.x, f.y, 0.7071, 0.7071, 0.2, 2.62, 2.9, o); pyramid(globes, f.x, f.y, 1, 0, 0.2, 2.62, 2.34, o); pyramid(globes, f.x, f.y, 0.7071, 0.7071, 0.2, 2.62, 2.34, o); }
      }
    }
    const add = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = shadow; mesh.receiveShadow = true; this.board.add(mesh); return mesh; };
    if (fb.p.length) add(fb.geometry(), zoneShade(new THREE.MeshLambertMaterial({ vertexColors: true })));
    if (heads.p.length) { const m = this.glow(0xfff2d0, 1); m.vertexColors = true; m.color.set(0xffffff); add(heads.geometry(), m, false); }
    if (globes.p.length) { const m = this.glow(0xff9a1f, 0.9, 0x6a2a00); m.vertexColors = true; m.color.set(0xffffff); add(globes.geometry(), m, false); }
    if (glass.p.length) { const m = this.glow(0xffd28a, 0.7); m.vertexColors = true; m.color.set(0xffffff); add(glass.geometry(), m, false); }
    // warm pools of light on the pavement under the street lamps, after dark
    if (pools.length) {
      const pm = new THREE.MeshBasicMaterial({ map: glowDisc(), color: 0xffb65c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), pm, pools.length), m4 = new THREE.Matrix4();
      pools.forEach(([x, y, z], i) => im.setMatrixAt(i, m4.makeTranslation(x - HALF, z + 0.06, y - HALF)));
      im.renderOrder = 2; im.visible = false; this.board.add(im); this.lampPools = im;
    }
    if (signs.p.length) {
      const tex = new THREE.CanvasTexture(atlas.cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      const m = zoneShade(new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      this.glowMats.push({ m, col: 0, k: 0.25 });
      add(signs.geometry(), m, false);
    }
    // name tags over the landmarks, for the fly-over and the hole view
    for (const l of ex.labels) {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 72;
      const c = cv.getContext('2d')!, text = (LM_ICON[l.k] ? LM_ICON[l.k] + ' ' : '') + l.name;
      c.font = '700 34px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
      const tw = Math.min(504, c.measureText(text).width + 36);
      c.fillStyle = 'rgba(255,253,246,.94)'; c.beginPath(); c.roundRect((512 - tw) / 2, 6, tw, 56, 28); c.fill();
      c.fillStyle = '#1b2a22'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 35, 480);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, transparent: true }));
      const bi = blds.findIndex(b => Math.hypot(b.cx - l.x, b.cy - l.y) < 0.5);
      const top = bi >= 0 ? blds[bi].base + blds[bi].eave + blds[bi].roofH + 4 : terrainAt(ground, l.x, l.y) + 7;
      sp.position.copy(W(l.x, l.y, top)); sp.center.set(0.5, 0); sp.scale.set(0.17, 0.17 * 72 / 512, 1); sp.renderOrder = 11; sp.visible = false;
      this.course.add(sp); this.lmLabels.push(sp);
    }
    this.setGlow();
  }
  showLandmarks(on: boolean) { for (const s of this.lmLabels) s.visible = on; }
  /** street lamps, shop windows and beacons glow after dark */
  private setGlow() {
    for (const g of this.glowMats) g.m.emissive.setHex(0xffffff).multiplyScalar(0).add(new THREE.Color(g.col)).lerp(new THREE.Color(0xffc977), Math.min(1, this.night * g.k * 1.4));
    if (this.lampPools) { const o = zoneU.uGlow.value * 0.55; (this.lampPools.material as THREE.MeshBasicMaterial).opacity = o; this.lampPools.visible = o > 0.01; }
  }

  /** "You are here": a map pin on the postcode itself, with a label, for the fly-over and the hole view. */
  home: THREE.Group | null = null;
  setHome(x: number, y: number, z: number, text: string) {
    if (this.home) { this.scene.remove(this.home); this.home.traverse(o => { const m = o as THREE.Mesh | THREE.Sprite; if (m.geometry) m.geometry.dispose(); const mt = m.material as THREE.MeshLambertMaterial | undefined; if (mt) { mt.map?.dispose(); mt.dispose(); } }); }
    const g = new THREE.Group(); g.position.copy(W(x, y, z));
    const red = new THREE.MeshLambertMaterial({ color: 0xe8412c, emissive: 0x5a0e06 });
    // a classic map pin: ball on top of a cone, point down, standing on the spot
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 20).rotateX(Math.PI).translate(0, 4.5, 0), red);
    const head = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 16).translate(0, 10.5, 0), red);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3, 4.2, 32).rotateX(-Math.PI / 2).translate(0, 0.3, 0), new THREE.MeshBasicMaterial({ color: 0xe8412c, transparent: true, opacity: 0.8 }));
    for (const m of [cone, head]) m.castShadow = true;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112;
    const c = cv.getContext('2d')!;
    c.font = '800 44px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    const tw = Math.min(496, c.measureText(text).width + 48);
    c.fillStyle = 'rgba(16,34,26,.92)'; c.beginPath(); c.roundRect((512 - tw) / 2, 8, tw, 76, 38); c.fill();
    c.beginPath(); c.moveTo(238, 82); c.lineTo(256, 106); c.lineTo(274, 82); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 48, 470);
    const lt = new THREE.CanvasTexture(cv); lt.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthTest: false, sizeAttenuation: false, transparent: true }));
    label.center.set(0.5, 0); label.scale.set(0.26, 0.26 * 112 / 512, 1); label.position.y = 16; label.renderOrder = 12;
    g.add(cone, head, ring, label); g.scale.setScalar(1.8); label.scale.multiplyScalar(1 / 1.8); g.visible = false;
    this.home = g; this.scene.add(g);
  }
  showHome(on: boolean) { if (this.home) this.home.visible = on; }

  /** Highlight the current hole's flag; others dimmed. labels: show number badges (fly-over / hole view). */
  setFlags(current: number, labels: boolean) {
    this.flags.forEach((f, i) => {
      const on = i === current;
      f.mat.color.setHex(on ? 0xe8412c : 0xb8b0a4); f.mat.opacity = f.mat.userData.base = on ? 1 : 0.55;
      f.label.visible = labels || on; f.label.userData.cur = on && !labels;
      (f.label.material as THREE.SpriteMaterial).opacity = on || current < 0 ? 1 : 0.5;
      // the hole you're playing is a real cup in the green; the rest are just dark dots seen from afar
      f.cup.visible = current < 0; f.well.visible = on;
      if (on) holeU.uHole.value.set(f.g.position.x, f.g.position.z, CUP_VIS_R);
    });
    if (current < 0 || !this.flags[current]) holeU.uHole.value.z = 0;
  }

  /** Lift flag i out of its cup (k 0..1): it rises, tilts back a little and fades, so the cup is clear. */
  liftFlag(i: number, k: number) {
    const f = this.flags[i]; if (!f) return;
    f.stick.position.y = k * 1.6; f.stick.rotation.z = k * 0.35;
    f.stick.visible = k < 0.98;
    f.stick.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && 'opacity' in m) { m.transparent = true; m.opacity = (m === f.mat ? f.mat.userData.base ?? 1 : 1) * (1 - k * 0.85); } });
  }

  // ---------- zones ----------
  setZone(tex: THREE.DataTexture, instant: boolean, from?: { x: number; y: number }, span = 600) {
    if (instant || !zoneU.uZoneB.value) {
      zoneU.uZoneA.value = tex; zoneU.uZoneB.value = tex; zoneU.uMix.value = 1; this.zoneAnim = null;
      return;
    }
    // finish any running transition, then sweep the light from `from`
    zoneU.uZoneA.value = zoneU.uMix.value >= 0.5 ? zoneU.uZoneB.value : zoneU.uZoneA.value;
    zoneU.uZoneB.value = tex; zoneU.uMix.value = 0;
    if (from) zoneU.uFrom.value.set(from.x - HALF, from.y - HALF);
    zoneU.uSpan.value = span;
    this.zoneAnim = { t: 0, dur: 2.6 };
  }

  // ---------- preview ----------
  makePreview() {
    const dm = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.95 });
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), dm, 160);
    this.dots.count = 0; this.dots.renderOrder = 20; this.dots.frustumCulled = false;
    this.marker = new THREE.Group();
    this.markerRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.0, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.2, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.18 }));
    this.markerRing.renderOrder = 21; disc.renderOrder = 21;
    // shape as well as colour: solid ring = fine, dashed = caution, ring with a cross = penalty
    const dash = new THREE.Group(), mat = this.markerRing.material as THREE.MeshBasicMaterial;
    for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.0, 6, 1, k * Math.PI / 5, Math.PI / 8).rotateX(-Math.PI / 2), mat); m.renderOrder = 21; dash.add(m); }
    const cross = new THREE.Group();
    for (const a of [Math.PI / 4, -Math.PI / 4]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.55).rotateX(-Math.PI / 2).rotateY(a), mat); m.renderOrder = 21; cross.add(m); }
    this.markerDash = dash; this.markerCross = cross;
    this.marker.add(this.markerRing, disc, dash, cross); this.marker.visible = false;
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.15, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2b8, depthTest: false, transparent: true, opacity: 0.9 }));
      r.renderOrder = 21; r.visible = false; this.bounceRings.push(r); this.scene.add(r);
    }
    // the area a long shot can sway across
    this.zoneRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.55 }));
    this.zoneRing.renderOrder = 20; this.zoneRing.visible = false;
    this.scene.add(this.dots, this.marker, this.zoneRing);
  }
  showPreview(pts: [number, number, number][] | null, land: [number, number, number] | null, colour: number, bounces: [number, number, number][], sev: 'good' | 'warn' | 'bad' = 'good') {
    this.markerRing.visible = sev !== 'warn'; this.markerDash.visible = sev === 'warn'; this.markerCross.visible = sev === 'bad';
    if (!pts) { this.dots.count = 0; this.marker.visible = false; this.bounceRings.forEach(r => r.visible = false); return; }
    const m4 = new THREE.Matrix4();
    let n = 0, acc = 0;
    for (let i = 1; i < pts.length && n < 160; i++) {
      const a = pts[i - 1], b = pts[i]; acc += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (acc >= 2.6) { acc = 0; m4.makeTranslation(b[0] - HALF, b[2] + 0.3, b[1] - HALF); this.dots.setMatrixAt(n++, m4); }
    }
    this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true;
    this.marker.visible = !!land;
    if (land) {
      this.marker.position.set(land[0] - HALF, land[2] + 0.12, land[1] - HALF); (this.markerRing.material as THREE.MeshBasicMaterial).color.setHex(colour);
      // keep the target readable from the tee: grows with distance
      this.marker.scale.setScalar(Math.max(1, this.marker.position.distanceTo(this.camera.position) / 55));
    }
    this.bounceRings.forEach((r, i) => { const b = bounces[i]; r.visible = !!b; if (b) r.position.set(b[0] - HALF, b[2] + 0.1, b[1] - HALF); });
  }

  showZone(c: [number, number, number] | null, r: number) {
    this.zoneRing.visible = !!c && r > 0.8;
    if (c) { this.zoneRing.position.set(c[0] - HALF, c[2] + 0.1, c[1] - HALF); this.zoneRing.scale.setScalar(Math.max(r, 1)); }
  }
  setBall(x: number, y: number, z: number, groundH: number, visible = true) {
    this.ball.visible = this.blob.visible = visible;
    // down in the cup, the hole itself is the shadow
    if (z < groundH - 0.05) this.blob.visible = false;
    // keep at least ~5 px across on screen when the camera is far (fly-over, explore, long drives)
    const d = this.camera.position.distanceTo(this.ball.position.set(x - HALF, z + BALL_R, y - HALF));
    const px = BALL_R * (this.canvas.clientHeight || innerHeight) / 2 / (Math.tan(this.camera.fov * Math.PI / 360) * Math.max(1, d));
    const grow = Math.max(1, 5 / Math.max(0.01, px));
    this.ball.scale.setScalar(grow); this.ball.position.y = z + BALL_R * grow;
    this.blob.position.set(x - HALF, groundH + 0.06, y - HALF);
    const k = Math.max(0.4, 1 - (z - groundH) / 40); this.blob.scale.setScalar(grow / k * 0.9); (this.blob.material as THREE.MeshBasicMaterial).opacity = 0.35 * k;
  }
  /** Add the ball's position to the trail (null wipes it). Old points fade away by themselves. */
  trailAdd(p: THREE.Vector3 | null) {
    if (!p) this.trailPts = []; else { this.trailPts.push({ p, t: this.clock }); if (this.trailPts.length > Village.TRAIL_MAX) this.trailPts.shift(); }
  }
  private drawTrail() {
    const life = this.low ? 1.0 : 1.5;
    while (this.trailPts.length && this.clock - this.trailPts[0].t > life) this.trailPts.shift();
    const pts = this.trailPts, n = pts.length, g = this.trail.geometry;
    if (n < 2) { g.setDrawRange(0, 0); return; }
    const pos = g.attributes.position as THREE.BufferAttribute, col = g.attributes.color as THREE.BufferAttribute;
    const P = pos.array as Float32Array, C = col.array as Float32Array, cam = this.camera.position;
    // as wide as the ball (which grows when far away), narrowing to nothing at the tail
    const w0 = BALL_R * this.ball.scale.x * 0.85, tan = new THREE.Vector3(), side = new THREE.Vector3(), eye = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(n - 1, i + 1)].p, p = pts[i].p;
      tan.subVectors(b, a); eye.subVectors(cam, p);
      side.crossVectors(tan, eye); const L = side.length(); if (L > 1e-6) side.multiplyScalar(1 / L); else side.set(0, 1, 0);
      const age = 1 - (this.clock - pts[i].t) / life, along = i / (n - 1);
      const k = Math.max(0, Math.min(age, along * 1.2)), w = w0 * Math.sqrt(k);
      P.set([p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w], i * 6);
      const al = 0.75 * k * k;
      C.set([1, 0.98, 0.92, al, 1, 0.98, 0.92, al], i * 8);
    }
    pos.needsUpdate = true; col.needsUpdate = true; g.setDrawRange(0, (n - 1) * 6);
  }

  update(dt: number, focus: THREE.Vector3, ballScreenY: number) {
    // LOD: detailed houses near the focus point, simple blocks further away
    const fx = focus.x + HALF, fy = focus.z + HALF, camD = this.camera.position.distanceTo(focus);
    const near = this.renderer.shadowMap.needsUpdate ? 1e9 : Math.max(DETAIL[this.level].near, camD * 0.9);
    const cx = this.camera.position.x + HALF, cy = this.camera.position.z + HALF;
    for (const t of this.tiles) {
      // nearest houses first, so the ones they hide cost little (all below 0: before everything else)
      t.detail.renderOrder = t.simple.renderOrder = Math.hypot(t.cx - cx, t.cy - cy) / 1e4 - 1;
      const d = Math.hypot(t.cx - fx, t.cy - fy) - TILE * 0.7;
      const det = d < near; t.detail.visible = det; t.simple.visible = !det;
    }
    const fog = this.scene.fog as THREE.Fog; fog.near = (camD + 250) * this.fogScale; fog.far = (camD + 1500) * Math.max(0.5, this.fogScale);
    if (this.precip) {
      // keep a box of rain/snow wrapped around the camera
      const a = this.precip.geometry.attributes.position as THREE.BufferAttribute, arr = a.array as Float32Array, B = this.precipBox;
      const c = this.camera.position, ox = c.x, oz = c.z, oy = Math.max(0, c.y - B * 0.35), v = this.precipVel, step = arr.length / a.count === 3 ? 3 : 3;
      const isLine = this.precip instanceof THREE.LineSegments;
      const wob = isLine ? 0 : Math.sin(performance.now() / 700) * 0.4;
      for (let i = 0; i < arr.length; i += isLine ? 6 : step) {
        let x = arr[i] + (v.x + wob) * dt, y = arr[i + 1] + v.y * dt, z = arr[i + 2] + v.z * dt;
        if (y < oy - 2 || y < -1) y += B * 0.6 + Math.random() * 4;
        if (y > oy + B * 0.6) y -= B * 0.6;
        if (x < ox - B / 2) x += B; else if (x > ox + B / 2) x -= B;
        if (z < oz - B / 2) z += B; else if (z > oz + B / 2) z -= B;
        arr[i] = x; arr[i + 1] = y; arr[i + 2] = z;
        if (isLine) { arr[i + 3] = x - v.x * 0.06; arr[i + 4] = y + 0.9; arr[i + 5] = z - v.z * 0.06; }
      }
      a.needsUpdate = true;
    }
    this.clock += dt; this.drawTrail();
    if (this.puffData.length) {
      const m4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), sc = new THREE.Vector3(), drag = Math.exp(-dt * 1.6);
      this.puffData = this.puffData.filter(p => (p.life += dt) < p.max);
      this.puffData.forEach((p, i) => {
        p.v.x *= drag; p.v.z *= drag; p.v.y -= 9 * dt; p.p.addScaledVector(p.v, dt);
        p.q.multiply(dq.setFromAxisAngle(sc.copy(p.spin).normalize(), p.spin.length() * dt));
        // pops out quickly, then shrinks away
        const u = p.life / p.max, k = p.s * Math.min(1, u * 8) * (1 - u) ** 0.8;
        m4.compose(p.p, p.q, sc.set(k, k, k)); this.puffs.setMatrixAt(i, m4); this.puffs.setColorAt(i, p.col);
      });
      this.puffs.count = this.puffData.length; this.puffs.instanceMatrix.needsUpdate = true;
      if (this.puffs.instanceColor) this.puffs.instanceColor.needsUpdate = true;
    } else this.puffs.count = 0;
    if (this.confettiData.length) {
      const m4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), ax = new THREE.Vector3(), sc = new THREE.Vector3(), zero = new THREE.Vector3(0, 0, 0);
      this.confettiData = this.confettiData.filter(p => (p.life += dt) < p.max);
      let n = 0;
      for (const p of this.confettiData) {
        if (p.life < 0) continue;
        // shoots up, then flutters down slowly, swaying, like paper
        const fall = p.v.y < 0, drag = Math.exp(-dt * (fall ? 3.2 : 1.2));
        p.v.x *= drag; p.v.z *= drag; p.v.y = fall ? Math.max(p.v.y - 9 * dt, -1.1) : p.v.y - 9 * dt;
        p.p.addScaledVector(p.v, dt);
        if (fall) { p.p.x += Math.sin(p.life * 5 + p.ph) * 0.6 * dt; p.p.z += Math.cos(p.life * 4 + p.ph) * 0.6 * dt; }
        p.q.multiply(dq.setFromAxisAngle(ax.copy(p.spin).normalize(), p.spin.length() * dt * (fall ? 0.6 : 1)));
        const u = p.life / p.max, k = Math.min(1, p.life * 10) * Math.min(1, (1 - u) * 5);
        m4.compose(p.p, p.q, k > 0 ? sc.set(k, k, k) : zero); this.confettiM.setMatrixAt(n, m4); this.confettiM.setColorAt(n, p.col); n++;
      }
      this.confettiM.count = n; this.confettiM.instanceMatrix.needsUpdate = true;
      if (this.confettiM.instanceColor) this.confettiM.instanceColor.needsUpdate = true;
    } else this.confettiM.count = 0;
    for (const r of this.rings) {
      if (r.life >= r.max) { r.m.visible = false; continue; }
      r.life += dt; const u = Math.max(0, r.life / r.max), e = 1 - (1 - u) ** 3;
      r.m.visible = r.life > 0 && u < 1; r.m.scale.setScalar(0.4 + e * r.r); (r.m.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - u) ** 1.5;
    }
    if (this.zoneAnim) {
      this.zoneAnim.t += dt; zoneU.uMix.value = Math.min(1, this.zoneAnim.t / this.zoneAnim.dur);
      if (zoneU.uMix.value >= 1) { zoneU.uZoneA.value = zoneU.uZoneB.value; this.zoneAnim = null; }
    }
    for (const f of this.flags) if (f.label.userData.cur) f.label.visible = f.g.position.distanceTo(this.camera.position) > 90;
    if (this.composer) { this.tiltH.uniforms.focus.value = this.tiltV.uniforms.focus.value = ballScreenY; }
  }

  render() {
    if (this.tilt && this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }
}
