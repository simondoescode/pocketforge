// How far apart the ten glitter colours look, to most people and with each kind of colour blindness (Machado 2009, full strength).
// Prints every pair closer than 15 in CIEDE-style Lab distance. Those pairs lean on the flake shapes and Bold symbols.
import { COLOURS } from '../../apps/glitter-jars/looks.js';
const SEE = { everyone: [1, 0, 0, 0, 1, 0, 0, 0, 1], protan: [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998], deutan: [.367322, .860646, -.227968, .280085, .672501, .047413, -.01182, .04294, .968881], tritan: [1.255528, -.076749, -.178779, -.078411, .930809, .147602, .004733, .691367, .3039] };
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const lab = c => { const [r, g, b] = c, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
for (const [who, m] of Object.entries(SEE)) {
  const l = COLOURS.map(c => { const v = c.rgb.map(lin); return lab([0, 3, 6].map(i => Math.min(1, Math.max(0, m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2])))); }), out = [];
  for (let i = 0; i < 10; i++) for (let k = 0; k < i; k++) { const d = Math.hypot(...l[i].map((v, n) => v - l[k][n])); out.push([d, `${COLOURS[k].name} and ${COLOURS[i].name}`]); }
  out.sort((a, b) => a[0] - b[0]); console.log(`${who}: closest ${out.slice(0, 4).map(([d, n]) => `${n} ${d.toFixed(0)}`).join(', ')}`);
}
