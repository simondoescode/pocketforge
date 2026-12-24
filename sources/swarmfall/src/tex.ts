// Procedural textures with normal maps. Colour canvases use alpha as a tint mask:
// opaque pixels take the building's colour, half-alpha pixels (frames, glass, signs' text) keep their own.
import * as THREE from 'three';

let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const TINT = 1, KEEP = 0.5; // alpha values for the tint mask

export interface TexSet { map: THREE.Texture; normal: THREE.Texture; emissive?: THREE.Texture }

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!] as const; }

/** Sobel normal map from a greyscale height canvas. */
function normalFrom(h: HTMLCanvasElement, strength = 2): THREE.Texture {
  const w = h.width, H = h.height;
  const src = h.getContext('2d')!.getImageData(0, 0, w, H).data;
  const [c, g] = canvas(w, H);
  const out = g.createImageData(w, H);
  const at = (x: number, y: number) => src[(((y + H) % H) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * strength, ny = dy * strength, nz = 1;
    const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
    const k = (y * w + x) * 4;
    out.data[k] = (nx * 0.5 + 0.5) * 255; out.data[k + 1] = (ny * 0.5 + 0.5) * 255; out.data[k + 2] = (nz * 0.5 + 0.5) * 255; out.data[k + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return finish(new THREE.CanvasTexture(c), false);
}
/** Sharpness of textures seen at a slant. Set before the town is built. */
export const TEX = { aniso: 8 };
function finish(x: THREE.Texture | HTMLCanvasElement, srgb = true, aniso = TEX.aniso) {
  const t = x instanceof HTMLCanvasElement ? new THREE.CanvasTexture(x) : x;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
const grey = (v: number, a = 1) => { const c = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgba(${c},${c},${c},${a})`; };
function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, lo: number, hi: number, size = 1.5, a = 1) {
  for (let i = 0; i < n; i++) { g.fillStyle = grey(lo + rnd() * (hi - lo), a); g.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd())); }
}

// ---------- walls: 12 m x 12.4 m tile, 4 bays x 4 floors ----------
type WallStyle = 'brick' | 'render';
interface WinSpec { kind: 'sash' | 'casement' | 'modern'; lit: boolean; curtain: string | null }
const windows: WinSpec[] = [];
function windowLayout() {
  if (windows.length) return windows;
  seed = 99;
  for (let i = 0; i < 16; i++) windows.push({ kind: (['sash', 'casement', 'modern'] as const)[Math.floor(rnd() * 3)], lit: rnd() < 0.42,
    curtain: rnd() < 0.5 ? ['#c9b48a', '#8a5a4a', '#5f6f8a', '#d8d2c0', '#6f8a5f'][Math.floor(rnd() * 5)] : null });
  return windows;
}

export function wallTextures(style: WallStyle): TexSet {
  const S = 512, cell = S / 4;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S), [ec, eg] = canvas(S, S);
  seed = style === 'brick' ? 3 : 5;
  // wall surface
  if (style === 'brick') {
    hg.fillStyle = grey(0.45); hg.fillRect(0, 0, S, S);
    g.fillStyle = grey(1, KEEP); g.fillRect(0, 0, S, S); // mortar: pale, untinted
    const bw = 14, bh = 6;
    for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = (row % 2) * -bw / 2; x < S; x += bw) {
      const v = 0.78 + rnd() * 0.3;
      g.fillStyle = grey(v, TINT); g.fillRect(x + 1, y + 1, bw - 1.5, bh - 1.5);
      hg.fillStyle = grey(0.85 + rnd() * 0.1); hg.fillRect(x + 1, y + 1, bw - 1.5, bh - 1.5);
    }
  } else {
    g.fillStyle = grey(0.95, TINT); g.fillRect(0, 0, S, S);
    hg.fillStyle = grey(0.8); hg.fillRect(0, 0, S, S);
    speckle(g, S, S, 6000, 0.85, 1.0, 2, TINT);
    speckle(hg, S, S, 3000, 0.72, 0.88, 2);
    // a few weathering streaks
    for (let i = 0; i < 12; i++) { const x = rnd() * S; const grd = g.createLinearGradient(0, 0, 0, S / 4); grd.addColorStop(0, grey(0.8, TINT)); grd.addColorStop(1, grey(0.95, 0)); g.fillStyle = grd; g.fillRect(x, rnd() * S, 3 + rnd() * 6, S / 4); }
  }
  eg.fillStyle = '#000'; eg.fillRect(0, 0, S, S);
  // string course between floors
  for (let j = 1; j < 4; j++) { g.fillStyle = grey(0.88, TINT); g.fillRect(0, j * cell - 2, S, 4); hg.fillStyle = grey(0.95); hg.fillRect(0, j * cell - 2, S, 4); }
  // windows
  windowLayout().forEach((wsp, k) => {
    const i = k % 4, j = Math.floor(k / 4);
    const w = cell * 0.42, h = cell * 0.56, x = i * cell + (cell - w) / 2, y = j * cell + cell * 0.18;
    // reveal and lintel/sill
    g.fillStyle = grey(0.92, KEEP); g.fillRect(x - 4, y - 7, w + 8, 6); g.fillRect(x - 6, y + h, w + 12, 6);
    hg.fillStyle = grey(1); hg.fillRect(x - 6, y + h, w + 12, 6); hg.fillRect(x - 4, y - 7, w + 8, 6);
    // frame
    g.fillStyle = 'rgba(242,239,232,0.5)'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    hg.fillStyle = grey(0.7); hg.fillRect(x - 2, y - 2, w + 4, h + 4);
    // glass with a sky reflection, maybe curtains
    const gl = g.createLinearGradient(x, y, x + w, y + h);
    gl.addColorStop(0, 'rgba(120,150,175,0.5)'); gl.addColorStop(0.45, 'rgba(45,58,72,0.5)'); gl.addColorStop(1, 'rgba(30,38,48,0.5)');
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    hg.fillStyle = grey(0.25); hg.fillRect(x, y, w, h);
    if (wsp.curtain) { g.fillStyle = wsp.curtain.replace(')', ',0.5)').replace('rgb', 'rgba'); const cc = new THREE.Color(wsp.curtain); g.fillStyle = `rgba(${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0},0.5)`; g.fillRect(x + 2, y + 2, w * 0.22, h - 4); g.fillRect(x + w * 0.78 - 2, y + 2, w * 0.22, h - 4); }
    // glazing bars
    g.fillStyle = 'rgba(242,239,232,0.5)';
    if (wsp.kind === 'sash') { g.fillRect(x, y + h / 2 - 2, w, 4); g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillRect(x + w / 4 - 1, y, 2, h); g.fillRect(x + w * 0.75 - 1, y, 2, h); }
    else if (wsp.kind === 'casement') { g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * 0.3, w, 3); }
    else g.fillRect(x + w * 0.62, y, 3, h);
    if (wsp.lit) {
      const warm = ['#ffd38a', '#ffc46b', '#ffe2b0', '#a8d4ff'][Math.floor(rnd() * 4)];
      eg.fillStyle = warm; eg.globalAlpha = 0.65 + rnd() * 0.35; eg.fillRect(x, y, w, h); eg.globalAlpha = 1;
      if (wsp.curtain) { eg.fillStyle = 'rgba(0,0,0,.55)'; eg.fillRect(x + 2, y + 2, w * 0.22, h - 4); eg.fillRect(x + w * 0.78 - 2, y + 2, w * 0.22, h - 4); }
    }
  });
  // CanvasTexture's flipY puts the canvas top at v = 1, the top of each floor
  return { map: finish(c), normal: normalFrom(hc, 3), emissive: finish(ec) };
}

/** Ground-floor shopfronts: 12 m x 3.1 m. Fascia takes the building colour; glass and frames keep theirs. */
export function shopTextures(): TexSet {
  const W = 512, H = 136;
  const [c, g] = canvas(W, H), [hc, hg] = canvas(W, H), [ec, eg] = canvas(W, H);
  seed = 21;
  g.fillStyle = grey(0.9, TINT); g.fillRect(0, 0, W, H);
  hg.fillStyle = grey(0.8); hg.fillRect(0, 0, W, H);
  eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H);
  const fascia = 30;
  // fascia band with lettering blocks
  g.fillStyle = grey(0.75, TINT); g.fillRect(0, 0, W, fascia);
  hg.fillStyle = grey(0.95); hg.fillRect(0, 0, W, fascia);
  for (let s = 0; s < 2; s++) {
    const x0 = s * W / 2;
    g.fillStyle = 'rgba(245,240,228,0.5)';
    for (let k = 0; k < 7; k++) g.fillRect(x0 + 40 + k * 22, 9, 14 + rnd() * 6, 12);
    // windows and door
    const gx = x0 + 14, gw = W / 2 - 28;
    g.fillStyle = 'rgba(40,46,54,0.5)'; g.fillRect(gx, fascia + 8, gw, H - fascia - 22);
    const gl = g.createLinearGradient(gx, 0, gx + gw, 0); gl.addColorStop(0, 'rgba(160,185,205,0.5)'); gl.addColorStop(0.3, 'rgba(70,84,98,0.5)'); gl.addColorStop(1, 'rgba(50,60,72,0.5)');
    g.fillStyle = gl; g.fillRect(gx + 3, fascia + 11, gw - 6, H - fascia - 28);
    hg.fillStyle = grey(0.3); hg.fillRect(gx, fascia + 8, gw, H - fascia - 22);
    g.fillStyle = 'rgba(235,230,220,0.5)'; g.fillRect(gx + gw * 0.62, fascia + 8, 4, H - fascia - 22); g.fillRect(gx + gw * 0.7, fascia + 8, 4, H - fascia - 22);
    // goods in the window
    for (let k = 0; k < 9; k++) { const cc = new THREE.Color().setHSL(rnd(), 0.5, 0.5); g.fillStyle = `rgba(${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0},0.5)`; g.fillRect(gx + 8 + rnd() * (gw * 0.55), H - 30 - rnd() * 30, 6 + rnd() * 10, 6 + rnd() * 12); }
    // stall riser
    g.fillStyle = grey(0.55, TINT); g.fillRect(x0, H - 14, W / 2, 14);
    // one unit lit, its neighbour closed for the night
    if (s === 0) {
      const eg2 = eg.createLinearGradient(0, fascia, 0, H);
      eg2.addColorStop(0, '#ffe7b8'); eg2.addColorStop(1, '#c98a45');
      eg.fillStyle = eg2; eg.globalAlpha = 0.5; eg.fillRect(gx + 3, fascia + 11, gw - 6, H - fascia - 28); eg.globalAlpha = 1;
      eg.fillStyle = '#d9c7a0'; for (let k = 0; k < 7; k++) eg.fillRect(x0 + 40 + k * 22, 9, 14, 12);
    }
  }
  return { map: finish(c), normal: normalFrom(hc, 3), emissive: finish(ec) };
}

/** Church stone: 12 m x 24 m tile with lancet windows. */
export function stoneTextures(): TexSet {
  const W = 256, H = 512;
  const [c, g] = canvas(W, H), [hc, hg] = canvas(W, H), [ec, eg] = canvas(W, H);
  seed = 31;
  g.fillStyle = grey(1, KEEP); g.fillRect(0, 0, W, H);
  hg.fillStyle = grey(0.5); hg.fillRect(0, 0, W, H);
  for (let y = 0, r = 0; y < H; y += 16, r++) for (let x = (r % 2) * -20; x < W; x += 40) {
    const w = 36 + rnd() * 4;
    g.fillStyle = grey(0.85 + rnd() * 0.15, TINT); g.fillRect(x + 1, y + 1, w - 2, 14);
    hg.fillStyle = grey(0.8 + rnd() * 0.15); hg.fillRect(x + 1, y + 1, w - 2, 14);
  }
  eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H);
  const lancet = (gg: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    gg.beginPath(); gg.moveTo(x, y + h); gg.lineTo(x, y + w * 0.9);
    gg.quadraticCurveTo(x, y, x + w / 2, y - w * 0.25); gg.quadraticCurveTo(x + w, y, x + w, y + w * 0.9); gg.lineTo(x + w, y + h); gg.closePath();
  };
  for (const x of [52, 160]) {
    const y = 140, w = 44, h = 210;
    g.fillStyle = 'rgba(214,206,188,0.5)'; lancet(g, x - 7, y - 7, w + 14, h + 14); g.fill();
    hg.fillStyle = grey(0.95); lancet(hg, x - 7, y - 7, w + 14, h + 14); hg.fill();
    g.fillStyle = 'rgba(32,40,54,0.5)'; lancet(g, x, y, w, h); g.fill();
    hg.fillStyle = grey(0.15); lancet(hg, x, y, w, h); hg.fill();
    // stained glass hints
    for (let k = 0; k < 40; k++) { const cc = new THREE.Color().setHSL([0, 0.1, 0.6, 0.75][Math.floor(rnd() * 4)], 0.6, 0.35); g.fillStyle = `rgba(${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0},0.5)`; g.fillRect(x + 3 + rnd() * (w - 8), y + 12 + rnd() * (h - 20), 6, 8); }
    g.strokeStyle = 'rgba(214,206,188,0.5)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x, y + (h * k) / 4); g.lineTo(x + w, y + (h * k) / 4); g.stroke(); }
    const grad = eg.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, '#ffcf7a'); grad.addColorStop(0.5, '#ff9f5a'); grad.addColorStop(1, '#c97bff');
    eg.fillStyle = grad; eg.globalAlpha = 0.8; lancet(eg, x, y, w, h); eg.fill(); eg.globalAlpha = 1;
  }
  return { map: finish(c), normal: normalFrom(hc, 3), emissive: finish(ec) };
}

/** Slates or clay tiles, 6 m x 6 m: rows run along the ridge. */
export function roofTextures(): TexSet {
  const S = 512;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S);
  seed = 41;
  g.fillStyle = grey(0.55, TINT); g.fillRect(0, 0, S, S);
  const tw = 22, th = 16;
  for (let y = 0, r = 0; y < S; y += th, r++) for (let x = (r % 2) * -tw / 2; x < S; x += tw) {
    const v = 0.82 + rnd() * 0.25;
    const grd = g.createLinearGradient(0, y, 0, y + th);
    grd.addColorStop(0, grey(v * 0.8, TINT)); grd.addColorStop(1, grey(v, TINT));
    g.fillStyle = grd; g.fillRect(x + 1, y, tw - 2, th - 1.5);
    const hgr = hg.createLinearGradient(0, y, 0, y + th); hgr.addColorStop(0, grey(0.35)); hgr.addColorStop(1, grey(0.9));
    hg.fillStyle = hgr; hg.fillRect(x + 1, y, tw - 2, th - 1.5);
  }
  speckle(g, S, S, 2500, 0.6, 0.95, 2, TINT); // lichen and grime
  return { map: finish(c), normal: normalFrom(hc, 4) };
}

/** Flat roofs: felt and gravel with seams. */
export function feltTextures(): TexSet {
  const S = 256;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S);
  seed = 51;
  g.fillStyle = grey(0.85, TINT); g.fillRect(0, 0, S, S);
  hg.fillStyle = grey(0.5); hg.fillRect(0, 0, S, S);
  speckle(g, S, S, 9000, 0.7, 1, 1.5, TINT); speckle(hg, S, S, 6000, 0.35, 0.65, 1.5);
  for (let x = 0; x < S; x += 64) { g.fillStyle = grey(0.7, TINT); g.fillRect(x, 0, 3, S); hg.fillStyle = grey(0.8); hg.fillRect(x, 0, 3, S); }
  return { map: finish(c), normal: normalFrom(hc, 2) };
}

export function claddingTextures(): TexSet {
  const S = 128;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S);
  for (let x = 0; x < S; x++) { const v = 0.5 + 0.5 * Math.sin((x / S) * Math.PI * 16); g.fillStyle = grey(0.82 + v * 0.15, TINT); g.fillRect(x, 0, 1, S); hg.fillStyle = grey(v); hg.fillRect(x, 0, 1, S); }
  g.fillStyle = grey(0.55, TINT); g.fillRect(0, S - 14, S, 14);
  return { map: finish(c), normal: normalFrom(hc, 2) };
}

/** Plain-colour textures (no tint mask) for ground surfaces. */
export function asphalt(): TexSet {
  const S = 256;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S);
  seed = 61;
  g.fillStyle = '#4a4d53'; g.fillRect(0, 0, S, S);
  hg.fillStyle = grey(0.5); hg.fillRect(0, 0, S, S);
  speckle(g, S, S, 9000, 0.22, 0.42, 1.4); speckle(hg, S, S, 7000, 0.35, 0.7, 1.4);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(30,32,36,0.1)'; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 20 + rnd() * 40, 10 + rnd() * 20, rnd() * 3, 0, 7); g.fill(); }
  return { map: finish(c), normal: normalFrom(hc, 1.2) };
}
export function paving(): TexSet {
  const S = 256;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S);
  seed = 71;
  g.fillStyle = '#8f8b83'; g.fillRect(0, 0, S, S);
  hg.fillStyle = grey(0.3); hg.fillRect(0, 0, S, S);
  const s = 32;
  for (let y = 0; y < S; y += s) for (let x = 0; x < S; x += s) {
    const v = 0.62 + rnd() * 0.1;
    g.fillStyle = grey(v); g.fillRect(x + 1, y + 1, s - 2, s - 2);
    hg.fillStyle = grey(0.8); hg.fillRect(x + 1, y + 1, s - 2, s - 2);
  }
  speckle(g, S, S, 2000, 0.5, 0.75, 1.5);
  return { map: finish(c), normal: normalFrom(hc, 2) };
}
export function grass(): TexSet {
  const S = 512;
  const [c, g] = canvas(S, S), [hc, hg] = canvas(S, S);
  seed = 81;
  g.fillStyle = '#7d8f62'; g.fillRect(0, 0, S, S);
  hg.fillStyle = grey(0.5); hg.fillRect(0, 0, S, S);
  for (let i = 0; i < 120; i++) {
    const cc = new THREE.Color().setHSL(0.17 + rnd() * 0.08, 0.2 + rnd() * 0.15, 0.34 + rnd() * 0.1);
    g.fillStyle = `rgba(${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0},0.14)`;
    g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 20 + rnd() * 60, 15 + rnd() * 40, rnd() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 20000; i++) {
    const cc = new THREE.Color().setHSL(0.18 + rnd() * 0.1, 0.25, 0.28 + rnd() * 0.2);
    g.fillStyle = `rgb(${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0})`;
    const x = rnd() * S, y = rnd() * S; g.fillRect(x, y, 1, 2 + rnd() * 2);
    hg.fillStyle = grey(0.5 + rnd() * 0.5); hg.fillRect(x, y, 1, 2);
  }
  return { map: finish(c), normal: normalFrom(hc, 1.5) };
}

/** Make vertex colours tint only where the map's alpha says so (walls keep white frames, glass, signs). */
export function tintMasked<T extends THREE.MeshStandardMaterial>(m: T): T {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `
#ifdef USE_MAP
  vec4 texelC = texture2D( map, vMapUv );
  diffuseColor.rgb *= texelC.rgb;
  float tintMask = step( 0.75, texelC.a );
#else
  float tintMask = 1.0;
#endif`)
      .replace('#include <color_fragment>', `
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
  diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, tintMask );
#endif`);
  };
  m.customProgramCacheKey = () => 'tintMasked';
  return m;
}
