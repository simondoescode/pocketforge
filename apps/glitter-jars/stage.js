// Draws the jars. It never decides anything: the game tells it what has already happened, and it catches up.
import { JAR_VS, JAR_FS, COPY_VS, COPY_FS, DOT_VS, DOT_FS } from './glsl.js';
import { COLOURS, STYLES, FULL } from './looks.js';
import { paint } from './pictures.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
export const TALL = 1.62;   // a vault's height for each unit of width, so its picture keeps its shape
const PAD = 4.1, LIFT = 14, MAX = 250, GRAV = 2200;
// Milliseconds. Simon asked for slower pours than the first plan's 140, 110 and 140. FINALE slows the tipping into the vault.
const TRAVEL = 230, UNIT = 200, BACK = 240, FINALE = .62;
const look = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);   // for looks only, never for boards

export function createStage(canvas, { cue = () => {} } = {}) {
  let gl, jarP, vaultP, dotP, copyP, quad, atlas, atlasTex, cell = { w: 0, h: 0, cols: 1 }, turn = 0, dotBuf, layerTex, lost = false;
  let W = 1, H = 1, res = 1, scale = 1, jars = [], anims = [], style = 0, calm = false, bold = false, pace = 1, picTex, picNow = -2, beat = 16;
  let picked = -1, open = [], tipFor = null, area = { x: 0, y: 0, w: 1, h: 1 }, unit = 34, half = 26;
  let vault = null, light = [0, 0], tilt = null, clock = 0, last = 0, awake = 0, asked = 0, skip = false, slow = 16;
  const dots = Array.from({ length: MAX }, () => ({ on: false })), dotData = new Float32Array(MAX * 8);
  let nextDot = 0, live = 0;

  // ---- WebGL ----
  // All the programs are handed over before any is asked about, so a phone can prepare them side by side.
  function programs(...list) {
    return list.map(([vs, fs]) => {
      const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); return p;
    }).map(p => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0, at = {};
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
      return { p, u, at: name => at[name] ??= gl.getAttribLocation(p, name) };
    });
  }
  function start() {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) throw Error('no webgl2');
    [jarP, vaultP, dotP, copyP] = programs([JAR_VS, JAR_FS(false)], [JAR_VS, JAR_FS(true)], [DOT_VS, DOT_FS], [COPY_VS, COPY_FS]);
    atlas = gl.createFramebuffer(); atlasTex = gl.createTexture(); cell.w = 0;
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    dotBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferData(gl.ARRAY_BUFFER, dotData.byteLength, gl.DYNAMIC_DRAW);
    layerTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, layerTex);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    picTex = gl.createTexture(); picNow = -2; gl.bindTexture(gl.TEXTURE_2D, picTex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  start();
  // Phones can drop the graphics while the app is in the background. Everything needed to draw again is kept here, not on the card.
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; start(); wake(); });

  function size() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; res = Math.min(devicePixelRatio || 1, 2) * scale;
    const w = Math.round(W * res), h = Math.round(H * res);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  // ---- where jars stand ----
  const tall = cap => PAD + cap * unit + 7 + STYLES[style].form[3];
  const top = j => tall(j.cap) + (j.mark === '~' ? 12 : 0);   // a funnel stands above the neck
  function place(r) {
    if (r) area = r;
    size();
    const n = jars.length; if (!n) return wake();
    const most = Math.max(...jars.map(j => j.cap)); let best = null;
    // One row or two, whichever gives the bigger jars.
    for (const rows of [1, 2]) {
      const cols = Math.ceil(n / rows); if (rows === 2 && n < 4) continue;
      let w = Math.min(92, (area.w - 10) / cols - 9);
      w = Math.min(w, ((area.h / rows) - 62) / (most * .66)); // room above each row for a tipped jar
      if (!best || w > best.w + .5) best = { w, rows, cols };
    }
    half = best.w / 2; unit = best.w * .66;
    const gap = Math.min(best.w * .42, (area.w - 6 - best.cols * best.w) / best.cols), step = best.w + gap, row = Math.min(area.h / best.rows, tall(most) + Math.max(58, best.w * .9));
    const top = area.y + (area.h - row * best.rows) / 2;
    jars.forEach((j, i) => {
      const r = Math.floor(i / best.cols), inRow = Math.min(best.cols, n - r * best.cols), c = i - r * best.cols;
      j.x = area.x + area.w / 2 + (c - (inRow - 1) / 2) * step; j.y = top + row * (r + 1) - 12; j.step = step; j.row = row;
    });
    wake();
  }
  const units = b => b.map(u => ({ ...u, show: u.hid ? 0 : 1 }));
  function setBoard(caps, lists, corked = [], enter = false, marks = []) {
    anims = []; dots.forEach(d => { d.on = false; }); live = 0; picked = -1; open = []; vault = null;
    jars = caps.map((cap, i) => ({ cap, units: units(lists[i]), x: 0, y: 0, up: 0, vel: 0, glow: 0, cork: corked[i] ? 0 : -1, shake: 0, holo: 0, sq: 0, fade: 0, dx: 0, hint: 0, slope: 0, mound: 0, mark: marks[i]?.mark || '', of: marks[i]?.of ?? 0, lid: marks[i]?.shut ? 0 : -1 }));
    if (enter && !calm) jars.forEach((j, i) => { j.dx = 1; anims.push({ jars: [], t: -i * 28, dur: 380, step(t) { j.dx = 1 - out(clamp(t / 380)); }, end() { j.dx = 0; } }); });
  }

  // ---- loose grains. Each follows a fixed curve, so a stream can also be played backwards. ----
  function grain(x, y, vx, vy, g, life, c, o = {}) {
    const d = dots[nextDot]; nextDot = (nextDot + 1) % MAX;
    if (!d.on) live++;
    Object.assign(d, { on: true, x, y, vx, vy, g, life, c, age: -(o.wait || 0), back: !!o.back, size: o.size || 3 + look() * 2.4, kind: o.kind ?? 10, spin: look() * 6.28, turn: (look() - .5) * 18, flash: look(), fade: !!o.fade, floor: o.floor || 0, holo: !!o.holo, speed: o.speed || 1 });
  }
  function moveDots(dt) {
    for (const d of dots) {
      if (!d.on) continue;
      d.age += dt * d.speed; if (d.age < d.life) continue;
      d.on = false; live--;
      // Lands, and bounces once with a small puff.
      if (d.floor && !d.back && look() < .42) { const n = look() - .5; grain(d.x + d.vx * d.life, d.floor, n * 60, -50 - look() * 60, GRAV * .55, .15 + look() * .10, d.c, { size: d.size * .8, fade: true, speed: d.speed }); }
    }
  }
  function drawDots() {
    let n = 0;
    for (const d of dots) {
      if (!d.on || d.age < 0) continue;
      const s = d.back ? d.life - d.age : d.age, f = d.age / d.life, i = n++ * 8, c = COLOURS[d.c].rgb;
      const a = (((d.spin + d.turn * s) / 6.2832) % 1 + 1) % 1 * .99, tw = calm ? .25 : Math.max(0, Math.sin((d.flash + clock * (3 + d.flash * 4)) * 6.28)) ** 3;
      const rgb = d.holo ? [0, .33, .67].map(k => .62 + .38 * Math.cos(6.28 * (d.flash * 2 + clock + k))) : c;
      dotData.set([d.x + d.vx * s, d.y + d.vy * s + d.g * s * s / 2, d.size, Math.floor((d.fade ? 1 - f * f : 1) * 100) + a, ...rgb, d.kind + 16 * Math.round(tw * 13)], i);
    }
    if (!n) return;
    gl.useProgram(dotP.p); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dotData.subarray(0, n * 8));
    const a = dotP.at('a'), b = dotP.at('b');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(b); gl.vertexAttribPointer(b, 4, gl.FLOAT, false, 32, 16);
    gl.uniform2f(dotP.u.uView, W, H); gl.uniform1f(dotP.u.uRes, res); gl.drawArrays(gl.POINTS, 0, n);
    if (a) gl.disableVertexAttribArray(a); if (b) gl.disableVertexAttribArray(b);
  }

  // ---- pours ----
  const falls = (far, v) => (-v + Math.sqrt(v * v + 2 * GRAV * far)) / GRAV;   // seconds to fall that far
  const busy = (a, list) => a.jars.some(j => list.includes(j));
  const base = j => ({ x: j.x + j.dx * W, y: j.y - j.up });
  const level = j => j.units.reduce((n, u) => n + (u.amt ?? 1), 0);
  // Tips jar a over the point (tx, ty), leaning the way of side. p is how much has gone.
  function tipped(a, tx, ty, side, full) {
    const ang = side * lerp(1.80, 1.08, clamp(full / a.cap)), c = Math.cos(ang), s = Math.sin(ang), lx = side * (half * STYLES[style].form[2] + (a.mark === '~' ? 5 : 0)), ly = top(a);
    return { x: tx - (lx * c + ly * s), y: ty - (lx * s - ly * c), ang, lip: { x: tx, y: ty } };
  }
  function pour([i, k, n], { undo = false, seen = null } = {}) {
    const a = jars[i], b = jars[k]; let moved, was = 0, spill = 0, side, sent = 0;
    const T = TRAVEL + UNIT * n; let lag = 0, dur = T + BACK;
    anims.push({
      jars: [a, b], t: 0, dur, rate: (undo ? 2 : 1) * pace,
      begin() {
        const from = undo ? b : a;
        moved = from.units.splice(from.units.length - n, n); moved.forEach(u => { u.hid = false; });
        was = level(a);
        // The other jar starts to fill when the first grains reach it, so a deep empty jar takes a moment longer.
        lag = 1000 * falls(Math.max(10, half * .55 + top(b) - PAD - b.units.length * unit), 232); this.dur = dur = T + Math.max(BACK, lag + 40);
        side = b.x > a.x ? 1 : b.x < a.x ? -1 : b.x > W / 2 ? 1 : -1;
        // Lean in from whichever side has room for the jar.
        const need = tall(a.cap) + 10; if (side > 0 ? b.x < need && W - b.x > b.x : W - b.x < need && b.x > W - b.x) side = -side;
        a.top = b.over = true; if (undo) a.up = 0;
        cue('pour', { n, secs: UNIT * n / 1000 / pace, from: b.units.length / b.cap, to: (b.units.length + n) / b.cap, undo, wait: undo ? .06 : TRAVEL / 1000 / pace });
      },
      step(raw, dt) {
        const t = undo ? dur - raw : raw, gone = clamp((t - TRAVEL) / (UNIT * n)), here = clamp((t - TRAVEL - lag) / (UNIT * n));
        const share = p => moved.map((u, m) => ({ ...u, amt: clamp(p * n - m) })), left = moved.map((u, m) => ({ ...u, amt: clamp((1 - gone) * n - m) }));
        a.extra = left; b.extra = share(here);
        const go = ease(clamp(t / TRAVEL)) * (1 - ease(clamp((t - T) / BACK))), lean = clamp((t - 35) / (TRAVEL - 35)), un = ease(clamp((t - T) / (BACK * .8)));
        const tx = b.x - side * half * .12, ty = b.y - top(b) - half * .55, q = tipped(a, tx, ty, side, was + (1 - gone) * n), r = base(a);
        a.pose = { x: lerp(r.x, q.x, go), y: lerp(r.y, q.y, go) - Math.sin(go * Math.PI) * 16, ang: q.ang * ease(lean) * (1 - un) };
        a.flow = gone > 0 && gone < 1 ? side : 0; a.flowC = moved[0].c; b.heap = here > 0 && here < 1 ? 1 : 0;
        if (undo ? here > 0 && here < 1 : gone > 0 && gone < 1) {
          spill += dt / UNIT * Math.min(60, 130 / n + 34);
          for (; spill >= 1; spill--) {
            const surf = b.y - PAD - (b.units.length + here * n) * unit - b.mound * half * .3, fall = Math.max(10, surf - ty), v = 210 + look() * 45, life = falls(fall, v), big = look() < .10, j = (look() + look() - 1);
            grain(tx + j * 6, ty + 2, side * 8 + j * 28, v, GRAV, life, moved[0].c, { back: undo, floor: surf, wait: -look() * Math.min(dt / 1000, life * .7), kind: big ? moved[0].c : 10, size: big ? 8 : 0, speed: (undo ? 2 : 1) * pace });
          }
        }
        if (!undo && here >= 1 && !sent) { sent = 1; cue('land', { c: moved[0].c }); }
      },
      end() {
        const to = undo ? a : b; to.units.push(...moved.map(u => ({ ...u, amt: undefined })));
        a.extra = b.extra = a.pose = null; a.flow = b.heap = 0; a.top = b.over = false; a.vel = 0;
        [a, b].forEach(show);
      }
    });
    // Whatever this pour uncovers is known to the game already. It shows once the glitter on top has gone.
    a.seen = b.seen = seen; wake();
  }
  function show(j) { const t = j.units.at(-1); if (t) t.hid = false; }
  function cork(i, step = 0) {
    const j = jars[i];
    anims.push({
      jars: [j], t: 0, dur: 350, begin() { cue('cork', { step, i }); j.units.forEach(u => { u.hid = false; }); },
      step(t, dt) {
        const drop = clamp(t / 110); j.cork = (1 - drop * drop) * 46;
        j.sq = t > 110 ? Math.sin(clamp((t - 110) / 130) * Math.PI) * .07 : 0;
        if (drop === 1 && !j.popped) {
          j.popped = true; j.shake = calm ? 0 : 1; j.holo = 1; const y = j.y - tall(j.cap);
          for (let n = 0; n < 26; n++) { const a = look() * 6.28, v = 60 + look() * 150; grain(j.x, y, Math.cos(a) * v, Math.sin(a) * v - 90, 420, .35 + look() * .35, j.units[0].c, { fade: true, holo: n % 2, kind: n % 5 ? 10 : j.units[0].c, size: n % 5 ? 0 : 9 }); }
        }
      },
      end() { j.cork = 0; j.sq = 0; }
    });
    wake();
  }
  function uncork(i) { const j = jars[i]; anims.push({ jars: [j], t: 0, dur: 90, step(t) { j.cork = clamp(t / 90) * 46; }, end() { j.cork = -1; j.popped = false; j.shake = j.holo = 0; } }); wake(); }

  // A lid pops off, or drops back on after an undo. The jar waits for the one that opened it.
  function lid(i, on, by) {
    const j = jars[i]; anims.push({ jars: [j, jars[by]], t: 0, dur: 420, rate: on ? 2 : 1, begin() { if (!on) cue('lid'); }, step(t) { const k = clamp(t / 420); j.lid = 60 * (on ? 1 - ease(k) : out(k)); }, end() { j.lid = on ? 0 : -1; } }); wake();
  }
  // The jars tip into the vault one after another. order is which jars were finished, first to last.
  function finale(order, layers, pic, done) {
    const w = Math.min(150, area.w * .4, area.h * .52 / TALL), h = w * TALL, v = { x: W / 2, y: area.y + area.h - 6, w, h, layers, pic, up: 0 };
    const gap = (1200 - 200 - 420) / Math.max(1, order.length - 1), base0 = v.y; let over = false;
    const finish = () => { if (over) return; over = true; anims = anims.filter(a => !a.finale); done(); };
    anims.push({ jars: jars.slice(), finale: true, rate: FINALE * pace, t: 0, dur: 1200, begin() {
      vault = v; jars.forEach((j, i) => { if (!order.includes(i)) j.going = 1; });
      order.forEach((i, n) => {
        const a = jars[i], side = a.x > W / 2 ? -1 : 1, c = a.units[0].c, amount = a.units.length; let spill = 0, told = false;
        anims.push({ jars: [], finale: true, rate: FINALE * pace, t: -200 - n * gap, dur: 420, begin() { a.top = true; a.cork = -1; }, step(t, dt) {
          if (t < 0) return;
          const go = ease(clamp(t / 170)), gone = clamp((t - 150) / 190), ty = v.y - v.h - 16, q = tipped(a, v.x - side * 5, ty, side, (1 - gone) * amount), r = { x: a.x, y: a.y };
          a.pose = { x: lerp(r.x, q.x, go), y: lerp(r.y, q.y, go), ang: q.ang * go }; a.units.forEach((u, m) => { u.amt = clamp((1 - gone) * amount - m); });
          a.fade = clamp((t - 330) / 90); a.flow = gone > 0 && gone < 1 ? side : 0; a.flowC = c;
          if (gone > 0 && gone < 1) for (spill += dt / 9; spill >= 1; spill--) grain(v.x + (look() - .5) * 12, ty, (look() - .5) * 30, 240, GRAV, .32, c, { size: look() < .2 ? 8 : 0, kind: look() < .2 ? c : 10, wait: -look() * Math.min(dt / 1000, .15) });
          if (gone > .5 && !told) { told = true; v.layers = v.layers.concat(c); cue('tip', { n }); }
        }, end() { a.fade = 1; } });
      });
    }, step(t) { v.up = out(clamp(t / 220)); v.y = base0 + (1 - v.up) * (h + 80); jars.forEach(j => { if (j.going) j.fade = clamp(t / 200); }); }, end: finish });
    wake();
    return finish;
  }

  // ---- drawing ----
  function drawJar(j, x, y) {
    const s = STYLES[style], { p, u } = jarP, h = tall(j.cap), pose = j.pose || { ...base(j), ang: 0 }, list = (j.extra ? j.units.concat(j.extra) : j.units).filter(x => x.amt === undefined || x.amt > .001).slice(0, 5);
    if (j.fade >= 1) return;
    gl.uniform2f(u.uBase, x ?? pose.x, y ?? pose.y); gl.uniform2f(u.uTurn, Math.cos(pose.ang), Math.sin(pose.ang)); gl.uniform2f(u.uScale, 1 + j.sq * .7, 1 - j.sq);
    gl.uniform4f(u.uBox, -half - 12, -9, half + 12, h + (j.cork >= 0 ? j.cork + 32 : j.lid >= 0 ? j.lid + 22 : j.mark ? 18 : 9));
    gl.uniform1i(u.uMark, ' =!~'.indexOf(j.mark || ' ')); gl.uniform1f(u.uShut, j.lid ?? -1); if (j.mark && j.mark !== '~') { gl.uniform1i(u.uMarkShape, j.of); gl.uniform3fv(u.uMarkCol, COLOURS[j.of].rgb); }
    gl.uniform1f(u.uH, h); gl.uniform1i(u.uN, list.length); gl.uniform1i(u.uMarks, j.cap - 1);
    const col = [], info = [], amt = [];
    for (let i = 0; i < 5; i++) { const x = list[i], c = x ? x.c : 0; col.push(...COLOURS[c].rgb); info.push(x ? (x.id * .618 + .1) % 1 : 0, c, x ? 1 - x.show : 0, 0); amt.push(x ? x.amt ?? 1 : 0); }
    gl.uniform3fv(u.uCol, col); gl.uniform4fv(u.uInfo, info); gl.uniform1fv(u.uAmt, amt);
    gl.uniform1f(u.uSlope, j.slope || 0); gl.uniform1f(u.uMound, (j.mound || 0) * half * .3); gl.uniform1f(u.uFlow, j.flow || 0); if (j.flow) gl.uniform3fv(u.uFlowCol, COLOURS[j.flowC].rgb);
    gl.uniform1f(u.uShake, j.shake); gl.uniform1f(u.uHolo, calm ? 0 : j.holo); gl.uniform1f(u.uGlow, Math.max(j.glow, j.hint)); gl.uniform1f(u.uCork, j.cork); gl.uniform1f(u.uFade, j.fade);
    gl.uniform1f(u.uShadow, j.pose ? 0 : 1 - j.up / 30);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function use(prog, s, w) {
    gl.useProgram(prog.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const q = prog.at('q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    const u = prog.u, k = w / 26, f = s.form;
    gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uW, w); gl.uniform1f(u.uPx, 1 / res); gl.uniform1f(u.uTime, clock % 100); gl.uniform2f(u.uLight, light[0], light[1]);
    gl.uniform4f(u.uForm, f[0] * k, f[1] * k, f[2] * w, f[3] * (prog === vaultP ? k * .8 : 1)); gl.uniform4f(u.uForm2, s.more[0], s.more[1], s.more[2], 0); gl.uniform3fv(u.uTint, s.tint); gl.uniform3fv(u.uLid, s.lid); gl.uniform1i(u.uDeco, s.deco);
    gl.uniform1f(u.uUnit, unit); gl.uniform1f(u.uBold, +bold);
  }
  function drawVault(v) {
    use(vaultP, STYLES[v.style ?? 0], v.w / 2); const u = vaultP.u, h = v.h, full = v.full || FULL, n = Math.min(v.layers.length, full), pic = v.pic ?? -1;
    if (pic >= 0 && pic !== picNow) { picNow = pic; gl.bindTexture(gl.TEXTURE_2D, picTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint(pic)); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, picTex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uPic, 1); gl.uniform1f(u.uPicOn, +(pic >= 0)); gl.uniform1f(u.uFull, full);
    gl.bindTexture(gl.TEXTURE_2D, layerTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 120, 1, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from({ length: 120 }, (_, i) => v.layers[i] || 0));
    gl.uniform1i(u.uLayers, 0); gl.uniform1f(u.uCount, n); gl.uniform1f(u.uRoom, h - 11 * .8 * v.w / 52 - 14); gl.uniform3fv(u.uAll, COLOURS.flatMap(c => c.rgb));
    gl.uniform2f(u.uBase, v.x, v.y); gl.uniform2f(u.uTurn, 1, 0); gl.uniform2f(u.uScale, 1, 1); gl.uniform4f(u.uBox, -v.w / 2 - 12, -9, v.w / 2 + 12, h + 34); gl.uniform1f(u.uH, h);
    gl.uniform1f(u.uGlow, 0); gl.uniform1f(u.uHolo, 0); gl.uniform1f(u.uShake, 0); gl.uniform1f(u.uFade, 0); gl.uniform1f(u.uShadow, 1); gl.uniform1f(u.uCork, v.sealed ? 0 : -1); gl.uniform1f(u.uFlow, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // A jar that isn't changing is painted once into a cell of the atlas and copied from there. Painting glitter is slow and copying is quick,
  // so on a tablet with ten jars this is most of the work saved. The drifting light repaints a few jars at a time.
  const looksLike = j => [style, half, unit, res, +bold, j.x, j.y, Math.round(j.up / 4), j.cap, j.sq, j.cork, j.lid, j.fade, j.glow, j.hint, j.slope, j.mound, j.units.map(u => [u.id, u.c, u.show, u.amt])].join();
  function cells() {
    const w = Math.ceil((half * 2 + 24) * res) + 2, h = Math.ceil((tall(Math.max(...jars.map(j => j.cap))) + 44) * res) + 2, cols = Math.min(6, jars.length), rows = Math.ceil(jars.length / cols);
    if (cell.w === w && cell.h === h && cell.cols === cols && cell.rows >= rows) return;
    cell = { w, h, cols, rows }; jars.forEach(j => { j.kept = null; });
    gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w * cols, h * rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, atlas); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, atlasTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const corner = j => [Math.floor((j.x - half - 12) * res), Math.floor((j.y + 9) * res) + 1 - cell.h];   // where its cell goes on the canvas, from the top left, when the jar stands still
  function keepJars() {
    cells(); const paint = [], stale = [];
    jars.forEach((j, i) => {
      const now = looksLike(j), calmNow = now === j.was && !j.pose && !j.extra && !j.flow && !j.shake && !j.holo && !(j.cork > 0) && !(j.lid > 0) && j.fade < 1; j.was = now; j.copy = calmNow;
      if (!calmNow) return;
      if (j.kept !== now) paint.push(i); else if (Math.hypot(j.lit[0] - light[0], j.lit[1] - light[1]) > .006) stale.push(i);
    });
    const spare = (scale < 1 ? 1 : 3) - paint.length, first = stale.findIndex(i => i >= turn);
    for (let n = 0; n < Math.min(spare, stale.length); n++) { const i = stale[((first < 0 ? 0 : first) + n) % stale.length]; paint.push(i); turn = i + 1; }
    if (!paint.length) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, atlas); gl.enable(gl.SCISSOR_TEST); use(jarP, STYLES[style], half); gl.uniform2f(jarP.u.uView, cell.w / res, cell.h / res);
    for (const i of paint) {
      const j = jars[i], [x, y] = corner(j), cx = i % cell.cols * cell.w, cy = Math.floor(i / cell.cols) * cell.h;
      gl.viewport(cx, cy, cell.w, cell.h); gl.scissor(cx, cy, cell.w, cell.h); gl.clear(gl.COLOR_BUFFER_BIT); drawJar(j, j.x - x / res, j.y - y / res); j.kept = j.was; j.lit = light.slice();
    }
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function drawJars(list) {
    let now = null;
    for (const j of list) {
      if (j.copy) {
        if (now !== copyP) { now = copyP; gl.useProgram(copyP.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const q = copyP.at('q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(copyP.u.uFrom, 0); }
        const i = jars.indexOf(j), at = corner(j), x = at[0] + Math.round(j.dx * W * res), low = canvas.height - at[1] - cell.h + Math.round(j.up * res); gl.viewport(x, low, cell.w, cell.h); gl.uniform2i(copyP.u.uOff, i % cell.cols * cell.w - x, Math.floor(i / cell.cols) * cell.h - low); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else { if (now !== jarP) { now = jarP; gl.viewport(0, 0, canvas.width, canvas.height); use(jarP, STYLES[style], half); } drawJar(j); }
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function draw(once) {
    gl.clearColor(0, 0, 0, 0); if (jars.length) { if (once) jars.forEach(j => { j.copy = false; }); else keepJars(); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    if (vault) drawVault(vault);
    if (jars.length) { drawJars(jars.filter(j => !j.top)); drawJars(jars.filter(j => j.top)); }
    if (live) drawDots();
  }

  // ---- time ----
  function advance(dt) {
    clock += dt / 1000; moveDots(dt / 1000);
    // Pours that share a jar wait for each other, and the rest run side by side. A long queue plays faster.
    const taken = [], hurry = anims.filter(a => a.jars.length && !a.finale).length > 3 ? 1.7 : 1;
    for (const a of anims.slice()) {
      if (!anims.includes(a)) continue;
      if (a.jars.length) { const wait = busy(a, taken); taken.push(...a.jars); if (wait) continue; }
      const d = dt * (a.rate || 1) * hurry; if (!a.begun) { a.begun = true; a.begin?.(); }
      a.t += d; a.step(Math.min(a.t, a.dur), d);
      if (a.t >= a.dur) { anims = anims.filter(x => x !== a); a.end?.(); }
    }
    let still = !anims.length && !live;
    jars.forEach((j, i) => {
      // A springy lift: about 90 ms with a slight overshoot.
      // Worked out in small steps, because one big step after a dropped frame would fling the jar off the screen.
      const goal = i === picked ? LIFT : 0, n = Math.ceil(dt / 6), s = dt / 1000 / n; for (let k = 0; k < n; k++) { j.vel += ((goal - j.up) * 1500 - j.vel * 50) * s; j.up += j.vel * s; }
      if (Math.abs(goal - j.up) < .1 && Math.abs(j.vel) < 3) { j.up = goal; j.vel = 0; } else still = false;
      const g = open.includes(i) ? 1 : 0; if (j.glow !== g) { j.glow = clamp(j.glow + Math.sign(g - j.glow) * dt / 90); still = false; }
      // Glitter lands in a mound, then slumps flat. In a jar set back down it slides level a moment later.
      const lean = j.pose ? Math.tan(clamp(j.pose.ang, -.95, .95)) * .85 : 0, near = 1 - Math.exp(-dt / (Math.abs(lean) > Math.abs(j.slope) ? 25 : 130)); j.slope += (lean - j.slope) * near;
      const heap = j.heap || 0; j.mound += (heap - j.mound) * (1 - Math.exp(-dt / (heap ? 110 : 240)));
      if (Math.abs(j.slope - lean) < .004) j.slope = lean; else still = false; if (Math.abs(j.mound - heap) < .01) j.mound = heap; else still = false;
      if (j.hint) { j.hint = calm ? 1 : .55 + .45 * Math.sin(clock * 5); still = false; }
      for (const k of ['shake', 'holo']) if (j[k] > 0) { j[k] = Math.max(0, j[k] - dt / (k === 'shake' ? 650 : 1100)); still = false; }
      for (const u of j.units) if (!u.hid && u.show < 1) { u.show = Math.min(1, u.show + dt / 260); still = false; }
    });
    return still;
  }
  // Runs at full speed while something moves, at half speed while the light drifts, then stops ten seconds after the last touch or tilt.
  function frame(now) {
    asked = 0; if (lost) return;
    if (now - last < 11) return ask();   // sixty a second is plenty, also on a faster screen
    // Time keeps its real pace down to ten frames a second, so a slow device drops frames but never plays in slow motion.
    const dt = Math.min(now - last, 100); last = now; if (!skip) beat = beat * .95 + dt * .05; if (canvas.clientWidth !== W || canvas.clientHeight !== H) place();
    const still = advance(dt), rest = clamp((now - awake - 8000) / 2000), sway = calm ? 0 : 1 - rest;
    const to = calm ? [.25, .3] : tilt || [Math.sin(clock * .55) * .6, Math.cos(clock * .41) * .5], ease2 = calm ? 1 : Math.min(1, dt / 120) * sway;
    light = [lerp(light[0], to[0], ease2), lerp(light[1], to[1], ease2)];
    skip = still && !skip; if (!skip) draw();
    // If the device can't keep up, draw a little less sharply. A single hiccup isn't enough to count.
    slow = slow * .93 + Math.min(dt, 60) * .07; if (slow > 23 && scale > .6) { scale *= .85; slow = 16; size(); }
    if (!still || now - awake < 10000 && !calm) ask();
  }
  const ask = () => { if (!asked && !document.hidden) asked = requestAnimationFrame(frame); };
  function wake() { const now = performance.now(); awake = now; if (!asked) last = now - 16; skip = true; ask(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

  return {
    place, setBoard, pour, cork, uncork, lid, finale, wake,
    get jars() { return jars.map(j => ({ x: j.x, y: j.y, w: half * 2, step: j.step, h: tall(j.cap), row: j.row, up: j.up, lid: j.lid })); },
    get vault() { return vault; },
    get busy() { return anims.length > 0; },
    get shown() { return jars.map(j => j.units.map(u => u.id)); },
    get stats() { return { anims: anims.length, live, scale, asked: !!asked, light, clock, ms: beat, res }; },
    pick(i, targets = []) { picked = i; open = targets; wake(); },
    hint(pair) { jars.forEach((j, i) => { j.hint = pair?.includes(i) ? .6 : 0; }); wake(); },
    tilt(v) { if (v && tilt && Math.hypot(v[0] - tilt[0], v[1] - tilt[1]) < .035) return; tilt = v; if (v) wake(); },
    set(o) { if ('style' in o) style = o.style; if ('calm' in o) calm = o.calm; if ('bold' in o) bold = o.bold; if ('pace' in o) pace = o.pace; place(); },
    // Only a vault, for the home screen.
    showVault(v) { jars = []; anims = []; dots.forEach(d => { d.on = false; }); live = 0; vault = v; size(); wake(); },
    // Copies a vault or a jar onto an ordinary canvas. The view is borrowed for a moment, then put back.
    picture(to, { layers, style: s = 0, sealed, pic = -1, full = FULL, units: list = [], w = to.clientWidth, h = to.clientHeight, sharp = Math.min(devicePixelRatio || 1, 2) }) {
      const keep = [jars, vault, style, unit, half, live, light, area, bold];
      W = w; H = h; res = sharp; canvas.width = to.width = Math.round(w * res); canvas.height = to.height = Math.round(h * res); live = 0; light = [.2, .25]; bold = false;
      if (layers) { const vw = Math.min(w * .78, (h - 40) / TALL); jars = []; vault = { x: w / 2, y: h - (h - 28 - vw * TALL) / 2, w: vw, h: vw * TALL, layers, style: s, sealed, pic, full }; }
      else { vault = null; style = s; half = w * .32; unit = (h - 50 - STYLES[s].form[3]) / 4; jars = [{ cap: 4, units: units(list), x: w / 2, y: h - 8, up: 0, dx: 0, sq: 0, cork: sealed ? 0 : -1, glow: 0, hint: 0, shake: 0, holo: 0, fade: 0 }]; }
      draw(true); to.getContext('2d').drawImage(canvas, 0, 0);
      [jars, vault, style, unit, half, live, light, area, bold] = keep; size(); wake();
    }
  };
}
