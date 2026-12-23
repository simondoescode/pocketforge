// Everything round the game: the island, crops, water, orchard, sky, light and the windmill.
// None of it can be played with. board.js calls tick() every frame.
import * as T from './vendor/three.js';
import { POINTS } from './rules.js';

export const RADIUS = [3.2, 2.35, 1.5];         // half-width of each ring of paths
export const at = p => [POINTS[p].x * RADIUS[POINTS[p].ring], POINTS[p].z * RADIUS[POINTS[p].ring]];
export const YARD_Z = 4.25, YARD_Y = -0.02;
const TAU = Math.PI * 2, LAND = 9.8;            // LAND: how many units the painted ground covers

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const span = (a, b) => a + rnd() * (b - a);
const pick = list => list[rnd() * list.length | 0];

// Join many coloured shapes into one, so the phone draws them in a single go.
function bake(parts) {
  const c = new T.Color(), o = new T.Object3D();
  return T.mergeGeometries(parts.map(({ g, color, p = [0, 0, 0], r = [0, 0, 0], s = 1, shade = 0 }) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    o.position.set(...p); o.rotation.set(...r); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
    o.updateMatrix(); g.applyMatrix4(o.matrix);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) {
      c.set(color); if (shade) c.offsetHSL(0, 0, (rnd() - 0.5) * shade);
      for (let j = i; j < i + 3; j++) c.toArray(a, j * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    return g;
  }));
}
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const ball = (r, n = 1) => new T.IcosahedronGeometry(r, n);
const join = list => T.mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));
export function painted(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---- the painted ground ---------------------------------------------------------------------
function paintGround(g, S) {
  const u = S / LAND, X = x => (x + LAND / 2) * u;
  const square = r => g.rect(X(-r), X(-r), r * 2 * u, r * 2 * u);
  const blot = (n, r, colours, lo, hi, alpha) => {
    for (let i = 0; i < n; i++) {
      const x = span(-r, r), z = span(-r, r), a = Math.max(Math.abs(x), Math.abs(z));
      if (a < lo || a > hi) continue;
      g.globalAlpha = alpha * span(0.5, 1); g.fillStyle = pick(colours);
      g.beginPath(); g.ellipse(X(x), X(z), span(0.05, 0.34) * u, span(0.04, 0.22) * u, rnd() * 3, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  };
  g.fillStyle = '#7ba84c'; g.fillRect(0, 0, S, S);
  blot(1300, 4.9, ['#8fbb58', '#6b9a42', '#98c163', '#629040', '#85ae4d'], 0, 9, 0.3);
  // ploughed bands under the crops
  const band = (outer, inner, base, dark, light) => {
    g.save(); g.beginPath(); square(outer); square(inner); g.clip('evenodd');
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = -outer; i < outer; i += 0.105) {
      g.globalAlpha = 0.5; g.fillStyle = dark; g.fillRect(0, X(i), S, 0.045 * u);
      g.globalAlpha = 0.35; g.fillStyle = light; g.fillRect(0, X(i + 0.05), S, 0.025 * u);
    }
    g.globalAlpha = 1; g.restore();
  };
  band(RADIUS[0], RADIUS[1], '#bf9850', '#a67f3c', '#cfae68');
  band(RADIUS[1], RADIUS[2], '#66693f', '#565a35', '#757c4c');
  // paths: a soft dark edge, trodden sand, two wheel ruts and some grit
  const line = (width, colour, alpha, wobble = 0) => {
    g.globalAlpha = alpha; g.strokeStyle = colour; g.lineWidth = width * u; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of RADIUS) for (let s = 0; s < 4; s++) {
      g.beginPath();
      for (let i = 0; i <= 30; i++) {
        const a = -r + r * 2 * i / 30, w = wobble * (rnd() - 0.5), [x, z] = [[a, r + w], [r + w, a], [a, -r + w], [-r + w, a]][s];
        i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z));
      }
      g.stroke();
    }
    for (let s = 0; s < 4; s++) {
      const d = [[1, 0], [0, 1], [-1, 0], [0, -1]][s];
      g.beginPath(); g.moveTo(X(d[0] * RADIUS[2]), X(d[1] * RADIUS[2])); g.lineTo(X(d[0] * RADIUS[0]), X(d[1] * RADIUS[0])); g.stroke();
    }
    g.globalAlpha = 1;
  };
  g.filter = `blur(${0.05 * u}px)`; line(0.4, '#3b2a12', 0.5); g.filter = 'none';
  line(0.27, '#c9a564', 1, 0.03); line(0.23, '#f3e2b8', 1, 0.02); line(0.13, '#fdf2d3', 0.8, 0.02);
  for (let i = 0; i < 2600; i++) {
    const r = pick(RADIUS), a = span(-r, r), o = r + span(-0.1, 0.1), [x, z] = pick([[a, o], [o, a], [a, -o], [-o, a]]);
    g.globalAlpha = span(0.25, 0.6); g.fillStyle = pick(['#b48f55', '#fff3d2', '#c9a766', '#a88450']);
    g.beginPath(); g.arc(X(x), X(z), span(0.006, 0.018) * u, 0, TAU); g.fill();
  }
  for (let p = 0; p < 24; p++) {                                      // worn ground round every point
    const [x, z] = at(p), f = g.createRadialGradient(X(x), X(z), 0.2 * u, X(x), X(z), 0.44 * u);
    f.addColorStop(0, 'rgba(250,236,200,1)'); f.addColorStop(0.55, 'rgba(243,225,182,.9)'); f.addColorStop(1, 'rgba(230,205,150,0)');
    g.globalAlpha = 1; g.fillStyle = f; g.beginPath(); g.arc(X(x), X(z), 0.44 * u, 0, TAU); g.fill();
  }
  // the pond's muddy bank
  g.save(); g.translate(X(-4.28), X(0)); g.filter = `blur(${0.04 * u}px)`; g.fillStyle = '#8c7a45';
  g.beginPath(); g.ellipse(0, 0, 0.45 * u, 1.72 * u, 0, 0, TAU); g.fill(); g.filter = 'none'; g.restore();
}

export function createWorld(scene) {
  const mat = o => new T.MeshLambertMaterial(o);
  const colours = mat({ vertexColors: true }), facets = mat({ vertexColors: true, flatShading: true });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene, cast = true, receive = true) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive;
    parent.add(o); return o;
  };

  // ---- light: from bright morning to a low golden evening -----------------------------------
  const sky = new T.HemisphereLight(0xffffff, 0xffffff, 1.4), sun = new T.DirectionalLight(0xffffff, 2.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6.4, right: 6.4, top: 6.4, bottom: -6.4, near: 1, far: 32 });
  sun.shadow.normalBias = 0.025; sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
  scene.add(sky, sun);
  const blend = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);
  let hour = -1, hourTo = 0;
  function setHour(k) {
    if (Math.abs(k - hour) < 0.002) return;
    hour = k;
    sun.position.set(-7 - k * 2.4, 12 - k * 4.6, 5 + k * 1.2);
    sun.color.copy(blend(0xfff1d8, 0xffb872, k)); sun.intensity = 2.9 + k * 0.35;
    sky.color.copy(blend(0xe6f3ff, 0xe2d6ee, k)); sky.groundColor.copy(blend(0xa39a68, 0x9a6f58, k)); sky.intensity = 1.45 + k * 0.1;
    const lit = Math.min(1, Math.max(0, k * 2 - 0.7));
    pane.color.copy(blend(0x3f4a52, 0xffdf85, lit)); lamp.opacity = lit * 0.75; spillMat.opacity = lit * 0.32;
    cloudMat.emissive.copy(blend(0x9fb4bd, 0xb08a86, k));
    const css = document.documentElement.style, hex = (a, b) => '#' + blend(a, b, k).getHexString();
    css.setProperty('--sky-top', hex(0x4fb1e2, 0x6a7fb5)); css.setProperty('--sky-mid', hex(0xa5dff2, 0xdcaeb0)); css.setProperty('--sky-low', hex(0xe6f8f4, 0xffd3a0));
  }

  // ---- the island ---------------------------------------------------------------------------
  const outline = new T.Shape(), corners = [[3.27, -3.78], [4.7, -2.35], [4.7, 2.35], [3.27, 3.78], [-3.27, 3.78], [-4.7, 2.35], [-4.7, -2.35], [-3.27, -3.78]];
  corners.forEach(([x, y], i) => {
    const [px, py] = corners[(i + 7) % 8], [nx, ny] = corners[(i + 1) % 8], dp = Math.hypot(px - x, py - y), dn = Math.hypot(nx - x, ny - y), r = 0.3;
    const a = [x + (px - x) / dp * r, y + (py - y) / dp * r], b = [x + (nx - x) / dn * r, y + (ny - y) / dn * r];
    i ? outline.lineTo(...a) : outline.moveTo(...a);
    outline.quadraticCurveTo(x, y, ...b);
  });
  outline.closePath();
  const top = new T.ShapeGeometry(outline, 6), tp = top.attributes.position, tuv = top.attributes.uv;
  for (let i = 0; i < tp.count; i++) tuv.setXY(i, tp.getX(i) / LAND + 0.5, tp.getY(i) / LAND + 0.5);
  top.rotateX(-Math.PI / 2);
  add(top, mat({ map: painted(1536, 1536, paintGround) }), 0, 0.012, 0, scene, false);
  const turf = new T.ExtrudeGeometry(outline, { depth: 0.1, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 6 });
  turf.rotateX(-Math.PI / 2);
  add(turf, mat({ color: 0x86b352 }), 0, -0.145, 0);
  {
    // rock, narrowing as it goes down
    const ring = outline.getSpacedPoints(76).slice(0, 76), levels = 9, rows = [], pos = [], col = [], c = new T.Color();
    const strata = [0x9a6238, 0xb87a48, 0xd9a468, 0xc9a886, 0xb7a698, 0xa79f9f, 0xb3a59f, 0x9a93a0, 0x8a8699];
    for (let l = 0; l <= levels; l++) {
      const t = l / levels, w = 0.985 - 0.74 * t ** 2.3;
      rows.push(ring.map((p, i) => {
        const j = l ? 0.05 + t * 0.12 : 0, k = w + (rnd() - 0.5) * j + Math.sin(i * 0.9 + l) * 0.02 * t;
        return [p.x * k, -0.12 - 3 * t - (l ? rnd() * 0.16 : 0) - (l === levels ? rnd() * 0.5 : 0), p.y * k];
      }));
    }
    const tri = (a, b, d, l) => { pos.push(...a, ...b, ...d); c.set(strata[l]).offsetHSL(0, 0, (rnd() - 0.5) * 0.07); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
    for (let l = 0; l < levels; l++) for (let i = 0; i < 76; i++) {
      const j = (i + 1) % 76, a = rows[l][i], b = rows[l][j], d = rows[l + 1][i], e = rows[l + 1][j];
      tri(a, b, d, l); tri(b, e, d, l);
    }
    const rock = new T.BufferGeometry();
    rock.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); rock.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    rock.computeVertexNormals();
    const m = mat({ vertexColors: true, emissive: 0x24160c, side: T.DoubleSide });
    add(rock, m, 0, 0, 0, scene, false);
  }

  // flagstones on the points
  {
    const slab = new T.LatheGeometry([[0, 0.055], [0.2, 0.055], [0.235, 0.045], [0.25, 0.02], [0.25, 0]].reverse().map(p => new T.Vector2(...p)), 9);
    const m = new T.InstancedMesh(slab, mat({ color: 0xffffff, flatShading: true }), 24), o = new T.Object3D(), c = new T.Color();
    for (let p = 0; p < 24; p++) {
      const [x, z] = at(p); o.position.set(x, 0.008, z); o.scale.set(0.86, 1, 0.86); o.rotation.y = rnd() * TAU; o.updateMatrix(); m.setMatrixAt(p, o.matrix);
      m.setColorAt(p, c.setHSL(0.085, 0.24, 0.46 + rnd() * 0.05));
    }
    m.receiveShadow = true; scene.add(m);
  }

  // ---- crops: rows that lean and shimmer as gusts cross them ---------------------------------
  const wind = { value: 0 };
  const growing = (tall, sway, dim = 0.7) => {
    const m = mat({ color: 0xffffff });
    m.onBeforeCompile = s => {
      s.uniforms.wind = wind;
      s.vertexShader = 'uniform float wind;\n' + s.vertexShader
        .replace('#include <color_vertex>', `#include <color_vertex>
          float gust = sin(wind * 1.5 - instanceMatrix[3].x * 1.1 - instanceMatrix[3].z * 0.7);
          vColor.rgb *= mix(${dim.toFixed(2)}, 1.04, clamp(position.y / ${tall.toFixed(3)}, 0.0, 1.0)) * (1.0 + gust * ${(sway * 0.35).toFixed(3)});`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.x += (gust + 0.5) * max(position.y, 0.0) * ${sway.toFixed(3)};`);
    };
    return m;
  };
  const clear = (x, z, gap) => {
    const a = Math.max(Math.abs(x), Math.abs(z));
    if (RADIUS.some(r => Math.abs(a - r) < gap)) return false;
    if (Math.min(Math.abs(x), Math.abs(z)) < gap && a > RADIUS[2] - gap && a < RADIUS[0]) return false;
    return POINTS.every((_, p) => { const [px, pz] = at(p); return Math.hypot(px - x, pz - z) > 0.42; });
  };
  const plant = (geo, m, all, hsl) => {
    const spots = all.filter(([x, z]) => Math.abs(x) + Math.abs(z) < 6.85);   // not over the cut-off corners
    const n = geo.attributes.normal;                                  // shade mostly from above, so no side looks dull
    for (let i = 0; i < n.count; i++) {
      const x = n.getX(i) * 0.45, y = n.getY(i) * 0.45 + 0.8, z = n.getZ(i) * 0.45, l = Math.hypot(x, y, z);
      n.setXYZ(i, x / l, y / l, z / l);
    }
    const mesh = new T.InstancedMesh(geo, m, spots.length), o = new T.Object3D(), c = new T.Color();
    spots.forEach(([x, z], i) => {
      o.position.set(x, 0.01, z); o.rotation.y = rnd() * TAU; o.scale.set(1, span(0.8, 1.2), 1); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setHSL(hsl[0] + rnd() * (hsl[3] || 0.018), hsl[1], hsl[2] + rnd() * 0.06));
    });
    mesh.receiveShadow = true; scene.add(mesh);
  };
  const field = (inner, outer, step, jitter, gap) => {
    const out = [];
    for (let x = -outer; x <= outer; x += step) for (let z = -outer; z <= outer; z += step) {
      const X = x + (rnd() - 0.5) * jitter, Z = z + (rnd() - 0.5) * jitter, a = Math.max(Math.abs(X), Math.abs(Z));
      if (a > inner && a < outer && clear(X, Z, gap)) out.push([X, Z]);
    }
    return out;
  };
  const banks = (n, x0, x1, zMax) => Array.from({ length: n }, () => [span(x0, x1), span(-zMax, zMax)]);
  const pondGap = ([x, z]) => ((x + 4.28) / 0.43) ** 2 + (z / 1.68) ** 2 > 1;
  const ear = join([new T.CylinderGeometry(0.008, 0.012, 0.08, 3).translate(0, 0.04, 0), new T.SphereGeometry(0.036, 4, 3).scale(1, 1.8, 1).translate(0, 0.1, 0)]);
  plant(ear, growing(0.16, 0.24), field(RADIUS[1], RADIUS[0], 0.088, 0.03, 0.175), [0.112, 0.58, 0.56, 0.008]);
  const leaves = [0, 1, 2, 3, 4].map(i => new T.SphereGeometry(0.06, 5, 3).scale(1, 0.45, 0.62).rotateZ(0.6).translate(0.045, 0.045, 0).rotateY(i * TAU / 5));
  plant(join([...leaves, ball(0.045, 0).translate(0, 0.06, 0)]), growing(0.1, 0.03), field(RADIUS[2], RADIUS[1], 0.19, 0.015, 0.19), [0.29, 0.26, 0.4, 0.02]);
  const blade = join([0, 1, 2].map(i => new T.ConeGeometry(0.014, 0.12, 3).translate(0, 0.06, 0).rotateZ(0.35).rotateY(i * TAU / 3)));
  plant(blade, growing(0.12, 0.25), field(3.2, 3.7, 0.15, 0.15, 0.17).concat(field(0.86, 1.5, 0.14, 0.14, 0.17), banks(260, 3.75, 4.7, 2.7), banks(260, -4.7, -3.75, 2.7).filter(pondGap)), [0.22, 0.6, 0.4, 0.04]);
  const bloom = [0, 1, 2, 3].map(i => ball(0.026, 0).scale(1, 0.6, 1).translate(0.024, 0.15, 0).rotateY(i * TAU / 4));
  const flower = join(bloom);
  const wild = keep => field(3.25, 3.68, 0.26, 0.26, 0.15).filter(() => rnd() < keep).concat(field(0.9, 1.4, 0.26, 0.2, 0.17).filter(() => rnd() < keep * 0.5));
  plant(flower, growing(0.15, 0.24), wild(0.26).concat(banks(14, 3.8, 4.6, 2.6)), [0.008, 0.92, 0.42]);
  plant(flower, growing(0.15, 0.24), wild(0.16), [0.62, 0.72, 0.5]);
  plant(flower, growing(0.15, 0.24), wild(0.14).concat(banks(10, 3.8, 4.6, 2.6)), [0.13, 0.3, 0.88]);

  // ---- plank stands for the stones that are not in play --------------------------------------
  {
    const parts = [];
    for (const s of [1, -1]) {
      for (let i = 0; i < 15; i++) parts.push({ g: box(0.216, 0.08, 0.9 + rnd() * 0.05), color: pick([0xc08f5c, 0xb58350, 0xc99b69, 0xab7a4a]), p: [(i - 7) * 0.227, YARD_Y - 0.04, s * YARD_Z + (rnd() - 0.5) * 0.03] });
      for (const z of [-0.33, 0.33]) parts.push({ g: box(3.4, 0.1, 0.09), color: 0x85592f, p: [0, YARD_Y - 0.13, s * (YARD_Z + z)] });
      for (const x of [-1.58, 0, 1.58]) {
        parts.push({ g: new T.CylinderGeometry(0.06, 0.07, 1.1, 7), color: 0x7a5130, p: [x, -0.62, s * (YARD_Z + 0.36)] });
        parts.push({ g: box(0.05, 0.62, 0.05), color: 0x7a5130, p: [x, -0.38, s * (YARD_Z + 0.13)], r: [-s * 0.85, 0, 0] });
      }
    }
    add(bake(parts), colours);
  }

  // ---- orchard on one side -------------------------------------------------------------------
  {
    const parts = [], blobs = [];
    [[4.22, -2.25, 1], [4.34, -1.4, 0.86], [4.16, -0.62, 0.95], [4.3, 1.3, 0.9], [4.2, 2.2, 1.04]].forEach(([x, z, s], n) => {
      parts.push({ g: new T.CylinderGeometry(0.03, 0.05, 0.26, 6), color: 0x76502f, p: [x, 0.12, z] });
      const tone = [0x5f9a3f, 0x6fa944, 0x558f3e, 0x7bb04a, 0x5f9a3f][n];
      for (const [bx, by, bz, r] of [[0, 0.36, 0, 0.21], [0.13, 0.3, 0.06, 0.14], [-0.11, 0.31, 0.09, 0.15], [0.02, 0.32, -0.14, 0.14], [0, 0.49, 0.01, 0.13]])
        blobs.push({ g: ball(r * s, 1), color: tone, p: [x + bx * s, by * s + 0.02, z + bz * s], shade: 0.07 });
      for (let i = 0; i < 7; i++) { const a = rnd() * TAU, e = span(-0.1, 0.9); parts.push({ g: ball(0.026, 0), color: 0xd63a2a, p: [x + Math.cos(a) * Math.cos(e) * 0.24 * s, (0.36 + Math.sin(e) * 0.2) * s, z + Math.sin(a) * Math.cos(e) * 0.24 * s] }); }
    });
    for (const [x, z, a] of [[4.3, 0.12, 0.4], [4.36, 0.52, -0.5], [4.02, 0.4, 1.2]]) {
      parts.push({ g: new T.CylinderGeometry(0.13, 0.13, 0.22, 14), color: 0xe0b04a, p: [x, 0.14, z], r: [Math.PI / 2, 0, a] });
      parts.push({ g: new T.CylinderGeometry(0.133, 0.133, 0.03, 14), color: 0xb98630, p: [x, 0.14, z], r: [Math.PI / 2, 0, a] });
    }
    for (let i = 0; i < 11; i++) {
      const z = -2.25 + i * 0.45;
      parts.push({ g: box(0.045, 0.2, 0.045), color: 0xd9c4a0, p: [4.6, 0.1, z], r: [0, 0, (rnd() - 0.5) * 0.12] });
      if (i < 10) for (const y of [0.09, 0.16]) parts.push({ g: box(0.02, 0.028, 0.46), color: 0xe6d3b1, p: [4.6, y, z + 0.225], r: [(rnd() - 0.5) * 0.05, 0, 0] });
    }
    add(bake(parts), colours); add(bake(blobs), facets);
  }

  // ---- pond, waterfall, reeds and a duck on the other ----------------------------------------
  const ripples = painted(128, 256, (g, w, h) => {
    g.fillStyle = '#58b3c4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { g.globalAlpha = span(0.12, 0.5); g.fillStyle = pick(['#a9e3e6', '#ffffff', '#3b93aa', '#7fd0d6']); const y = rnd() * h, l = span(14, 60), x = rnd() * w; for (const X of [x, x - w]) { g.beginPath(); g.ellipse(X, y, l / 2, span(1, 2.4), 0, 0, TAU); g.fill(); } }
  });
  ripples.wrapS = ripples.wrapT = T.RepeatWrapping;
  const pond = new T.CircleGeometry(1, 40); pond.scale(0.4, 1.62, 1); pond.rotateX(-Math.PI / 2);
  add(pond, mat({ map: ripples, emissive: 0x16323a }), -4.28, 0.02, 0, scene, false);
  const streaks = painted(64, 128, (g, w, h) => {
    g.fillStyle = '#8fd6de'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.globalAlpha = span(0.2, 0.7); g.fillStyle = pick(['#ffffff', '#e8fbfb', '#5fb7c8']); const x = rnd() * w, y = rnd() * h, l = span(12, 50); g.fillRect(x, y, span(1, 4), l); g.fillRect(x, y - h, span(1, 4), l); }
  });
  streaks.wrapS = streaks.wrapT = T.RepeatWrapping;
  {
    const path = [[-4.5, 0.026, 1], [-4.72, 0.026, 1], [-4.78, 0, 1], [-4.86, -0.12, 1], [-4.89, -0.5, 0.95], [-4.91, -1, 0.8], [-4.93, -1.6, 0.5], [-4.94, -2.3, 0]];
    const pos = [], uv = [], col = [], idx = []; let run = 0;
    path.forEach(([x, y, a], i) => {
      if (i) run += Math.hypot(x - path[i - 1][0], y - path[i - 1][1]);
      const w = 0.2 + (y < 0 ? -y * 0.03 : 0);
      for (const s of [-1, 1]) { pos.push(x, y, s * w); uv.push((s + 1) / 2, -run); col.push(1, 1, 1, a); }
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new T.BufferGeometry(); g.setIndex(idx);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4));
    add(g, new T.MeshBasicMaterial({ map: streaks, vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, scene, false, false);
  }
  {
    const parts = [];
    for (let i = 0; i < 26; i++) {
      const a = span(0.5, 2.6) + (i % 2 ? Math.PI : 0), x = -4.28 + Math.cos(a) * 0.44, z = Math.sin(a) * 1.66, h = span(0.16, 0.32), lean = [(rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3];
      parts.push({ g: new T.CylinderGeometry(0.007, 0.01, h, 4), color: 0x6f9a44, p: [x, h / 2, z], r: lean });
      if (i % 3 === 0) parts.push({ g: new T.CylinderGeometry(0.018, 0.018, 0.08, 6), color: 0x6e4526, p: [x, h + 0.01, z], r: lean });
    }
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU; if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) < 0) continue; parts.push({ g: ball(span(0.04, 0.085), 0), color: pick([0xa9a59c, 0x938f8a, 0xbdb8ab]), p: [-4.28 + Math.cos(a) * 0.45, 0.02, Math.sin(a) * 1.7], r: [rnd() * 3, rnd() * 3, 0], s: [1, 0.7, 1] }); }
    for (const [x, z] of [[-4.2, 0.8], [-4.38, 1.05], [-4.12, -1.0]]) parts.push({ g: new T.CylinderGeometry(0.07, 0.07, 0.008, 9), color: 0x5d9b48, p: [x, 0.028, z] });
    parts.push({ g: ball(0.03, 0), color: 0xf6c9d8, p: [-4.2, 0.05, 0.8] });
    add(bake(parts), facets);
  }
  const duck = add(bake([
    { g: ball(0.075, 1), color: 0xffffff, p: [0, 0.03, 0], s: [0.8, 0.62, 1.25] },
    { g: ball(0.04, 1), color: 0xffffff, p: [0, 0.115, 0.075] },
    { g: new T.ConeGeometry(0.018, 0.05, 5), color: 0xf09a25, p: [0, 0.11, 0.125], r: [Math.PI / 2, 0, 0] },
    { g: new T.ConeGeometry(0.03, 0.06, 4), color: 0xf1ede2, p: [0, 0.06, -0.1], r: [-1, 0, 0] },
  ]), colours, 0, 0.02, 0);

  // ---- clouds and swallows -------------------------------------------------------------------
  const cloudMat = mat({ color: 0xffffff, emissive: 0x9fb4bd });
  const clouds = [[0, -3.4, 7.2, 1.15], [2.1, -3, 6.7, 0.8], [3.5, -3.7, 7.6, 1.25], [4.9, -2.8, 7, 0.7], [1.05, -4.3, 5, 1.4], [4.2, -4.6, 4.4, 1.2]].map(([a, y, r, s]) => {
    const parts = [];
    for (let i = 0; i < 7; i++) parts.push({ g: ball(span(0.35, 0.72) * (1 - Math.abs(i - 3) * 0.13), 2), color: 0xffffff, p: [(i - 3) * 0.42, span(-0.05, 0.2), span(-0.25, 0.25)], s: [1.15, 0.72, 1] });
    const m = add(bake(parts), cloudMat, 0, 0, 0, scene, false, false); m.scale.setScalar(s);
    return { m, a, y, r };
  });
  const wing = new T.BufferGeometry();
  wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.06, 0, 0, -0.05, 0.26, 0, -0.07], 3)); wing.computeVertexNormals();
  const birdMat = new T.MeshBasicMaterial({ color: 0x2b3a4a, side: T.DoubleSide });
  const birds = [0, 1, 2].map(i => {
    const g = new T.Group(), l = new T.Mesh(wing, birdMat), r = new T.Mesh(wing, birdMat); r.scale.x = -1; g.add(l, r); scene.add(g);
    return { g, l, r, i };
  });

  // ---- the post mill -------------------------------------------------------------------------
  const mill = new T.Group(), sails = new T.Group();
  const pane = new T.MeshBasicMaterial({ color: 0x4a4436 });
  // lamplight: a glow at each window and a warm patch on the grass in front, both only seen at dusk
  const warm = painted(64, 64, g => {
    const f = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    f.addColorStop(0, 'rgba(255,214,120,.95)'); f.addColorStop(0.35, 'rgba(255,178,70,.4)'); f.addColorStop(1, 'rgba(255,160,50,0)');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  });
  const light = { map: warm, transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const lamp = new T.SpriteMaterial(light), spillMat = new T.MeshBasicMaterial(light);
  mill.scale.setScalar(1.16); scene.add(mill);
  {
    const dark = 0x56371f, parts = [], shingles = [];
    const mound = new T.LatheGeometry([[0, 0.13], [0.45, 0.125], [0.62, 0.09], [0.76, 0.03], [0.84, 0]].reverse().map(p => new T.Vector2(...p)), 28);
    add(mound, mat({ color: 0x8dba58 }), 0, 0.005, 0, scene, false);
    for (let a = 0; a < 4; a++) {
      const t = a * Math.PI / 2 + Math.PI / 4;
      parts.push({ g: box(0.055, 0.42, 0.055), color: dark, p: [Math.sin(t) * 0.15, 0.28, Math.cos(t) * 0.15], r: [-Math.cos(t) * 0.55, 0, Math.sin(t) * 0.55] });
      parts.push({ g: box(0.12, 0.05, 0.12), color: 0xb5ab98, p: [Math.sin(t) * 0.27, 0.13, Math.cos(t) * 0.27] });
    }
    parts.push({ g: new T.CylinderGeometry(0.055, 0.065, 0.4, 8), color: dark, p: [0, 0.3, 0] });
    parts.push({ g: box(0.47, 0.54, 0.53), color: 0x8a5333, p: [0, 0.7, 0] });
    const wood = [0xa3653f, 0x96593a, 0xad6f47, 0x9c5f3c];
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) parts.push({ g: box(0.074, 0.55 + rnd() * 0.02, 0.02), color: pick(wood), p: [(i - 2.5) * 0.081, 0.7, s * 0.272] });
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) parts.push({ g: box(0.02, 0.55 + rnd() * 0.02, 0.072), color: pick(wood), p: [s * 0.242, 0.7, (i - 3) * 0.079] });
    // a round stone base with a shingled skirt and a door
    parts.push({ g: new T.CylinderGeometry(0.29, 0.32, 0.27, 18), color: 0xb9ad97, p: [0, 0.22, 0] });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 15; i++) {
      const a = (i + r % 2 / 2) / 15 * TAU, d = 0.298 + (3 - r) * 0.009;
      parts.push({ g: box(0.112, 0.056, 0.03), color: pick([0xcbbfa8, 0xb3a68f, 0xd6cbb5, 0xa99d89, 0xbfb39d]), p: [Math.sin(a) * d, 0.125 + r * 0.062, Math.cos(a) * d], r: [0, a, 0] });
    }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) {
      const a = (i + r % 2 / 2) / 16 * TAU, d = 0.33 - r * 0.075;
      shingles.push({ g: box(0.14 - r * 0.03, 0.02, 0.11), color: pick([0x8d5638, 0x9c6040, 0x7e4c31, 0xa86a48]), p: [Math.sin(a) * d, 0.355 + r * 0.035, Math.cos(a) * d], r: [0.5, a, 0] });
    }
    parts.push({ g: box(0.15, 0.2, 0.03), color: 0xf3ead6, p: [0, 0.2, 0.315] }, { g: box(0.11, 0.17, 0.035), color: 0x2f6f73, p: [0, 0.19, 0.318] });
    for (const y of [0.43, 0.97]) parts.push({ g: box(0.54, 0.045, 0.6), color: dark, p: [0, y, 0] });
    const g = new T.Shape(); g.moveTo(-0.27, 0); g.lineTo(0.27, 0); g.lineTo(0, 0.29); g.closePath();
    parts.push({ g: new T.ExtrudeGeometry(g, { depth: 0.54, bevelEnabled: false }).translate(0, 0, -0.27), color: 0x9c5f3c, p: [0, 0.98, 0] });
    const slope = Math.atan2(0.29, 0.27);
    for (const s of [1, -1]) for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) {
      const d = 0.05 + r * 0.082;                                     // shingles, from the ridge down
      shingles.push({ g: box(0.1, 0.02, 0.098), color: pick([0x51606e, 0x5c6c7a, 0x475563, 0x667684]), p: [s * (d * Math.cos(slope) + 0.012), 1.292 - d * Math.sin(slope), (i - 3) * 0.1], r: [0, 0, -s * (slope - 0.13)] });
    }
    parts.push({ g: box(0.05, 0.035, 0.74), color: dark, p: [0, 1.3, 0] });
    parts.push({ g: box(0.17, 0.19, 0.02), color: 0xf3ead6, p: [0, 0.61, 0.285] });
    for (const s of [1, -1]) parts.push({ g: box(0.02, 0.19, 0.17), color: 0xf3ead6, p: [s * 0.25, 0.72, 0.02] });
    for (let i = 0; i < 6; i++) parts.push({ g: box(0.2, 0.018, 0.06), color: 0xa57a4c, p: [0, 0.44 - i * 0.062, -0.32 - i * 0.075] });
    for (const s of [1, -1]) parts.push({ g: box(0.022, 0.03, 0.6), color: dark, p: [s * 0.1, 0.28, -0.5], r: [-0.69, 0, 0] });
    parts.push({ g: box(0.035, 0.035, 0.75), color: dark, p: [0.16, 0.3, -0.55], r: [-0.42, 0, 0] });
    parts.push({ g: new T.CylinderGeometry(0.04, 0.05, 0.2, 10), color: dark, p: [0, 0.92, 0.36], r: [Math.PI / 2, 0, 0] });
    add(bake(parts), colours, 0, 0, 0, mill); add(bake(shingles), colours, 0, 0, 0, mill);
    add(bake([{ g: box(0.125, 0.145, 0.022), color: 0xffffff, p: [0, 0.61, 0.29] }, { g: box(0.022, 0.145, 0.125), color: 0xffffff, p: [0.255, 0.72, 0.02] }, { g: box(0.022, 0.145, 0.125), color: 0xffffff, p: [-0.255, 0.72, 0.02] }]), pane, 0, 0, 0, mill, false, false);
    add(bake([{ g: box(0.014, 0.145, 0.026), color: dark, p: [0, 0.61, 0.292] }, { g: box(0.125, 0.014, 0.026), color: dark, p: [0, 0.61, 0.292] },
      ...[1, -1].flatMap(s => [{ g: box(0.026, 0.145, 0.014), color: dark, p: [s * 0.256, 0.72, 0.02] }, { g: box(0.026, 0.014, 0.125), color: dark, p: [s * 0.256, 0.72, 0.02] }])]), colours, 0, 0, 0, mill, false, false);
    for (const [x, y, z, s] of [[0, 0.61, 0.36, 0.62], [0.33, 0.72, 0.02, 0.62], [-0.33, 0.72, 0.02, 0.62]]) {
      const l = new T.Sprite(lamp); l.position.set(x, y, z); l.scale.setScalar(s); mill.add(l);
    }
    const spill = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), spillMat); spill.position.set(0, 0.125, 0.62); spill.scale.set(1.3, 1, 1.2); mill.add(spill);
    sails.position.set(0, 0.92, 0.46); sails.rotation.x = -0.06; mill.add(sails);
    const lath = [], cloth = [];
    for (let i = 0; i < 4; i++) {
      const r = [0, 0, i * Math.PI / 2], put = (x, y, z = 0) => [x * Math.cos(r[2]) - y * Math.sin(r[2]), x * Math.sin(r[2]) + y * Math.cos(r[2]), z];
      lath.push({ g: box(0.034, 0.8, 0.034), color: dark, p: put(0, 0.4), r });
      for (const x of [0.085, 0.165]) lath.push({ g: box(0.012, 0.58, 0.014), color: 0x7b5433, p: put(x, 0.49), r });
      for (let j = 0; j < 7; j++) lath.push({ g: box(0.18, 0.012, 0.016), color: 0x7b5433, p: put(0.08, 0.21 + j * 0.094), r });
      cloth.push({ g: box(0.145, 0.56, 0.008), color: i % 2 ? 0xfbf5e6 : 0xf4ead4, p: put(0.09, 0.49, -0.012), r });
    }
    lath.push({ g: new T.CylinderGeometry(0.05, 0.05, 0.06, 10), color: 0x3f2a1a, r: [Math.PI / 2, 0, 0] });
    add(bake(lath), colours, 0, 0, 0, sails); add(bake(cloth), mat({ vertexColors: true, emissive: 0x59544a }), 0, 0, 0, sails);
  }

  setHour(0);
  return {
    mill, sails,
    hour(k, now) { hourTo = k; if (now) setHour(k); },
    tick(dt, time, yaw, calm) {
      setHour(hour + (hourTo - hour) * (1 - Math.exp(-dt * 0.7)));
      mill.rotation.y = yaw - 0.45;                                   // a post mill turns to face the wind
      if (calm) time = 0;
      wind.value = time;
      ripples.offset.set(Math.sin(time * 0.3) * 0.04, time * 0.035); streaks.offset.y = time * 0.9;
      const a = time * 0.16, wob = Math.sin(time * 2.1);
      duck.position.set(-4.28 + Math.cos(a) * 0.2, 0.02 + wob * 0.004, Math.sin(a) * 1.15);
      duck.rotation.set(0, Math.atan2(-Math.sin(a) * 0.2, Math.cos(a) * 1.15), wob * 0.05);
      for (const c of clouds) { const t = c.a + time * 0.012; c.m.position.set(Math.cos(t) * c.r, c.y + Math.sin(time * 0.3 + c.a) * 0.06, Math.sin(t) * c.r); c.m.rotation.y = yaw; }
      const t = (time + 6) % 34;                                      // the swallows come past every half minute or so
      for (const b of birds) {
        const s = t - 4 - b.i * 0.5; b.g.visible = !calm && s > -2 && s < 12;
        if (!b.g.visible) continue;
        b.g.position.set(-9 + s * 1.9, 4.9 + Math.sin(s * 1.3 + b.i) * 0.25, 3.5 - s * 0.75 + (b.i - 1) * 0.5);
        b.g.rotation.y = Math.atan2(1.9, -0.75);
        const f = Math.sin(time * 13 + b.i * 2) * (Math.sin(s * 1.7 + b.i) > -0.2 ? 0.7 : 0.1) + 0.2; b.l.rotation.z = f; b.r.rotation.z = -f;
      }
    },
  };
}
