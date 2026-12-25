// Blades. Each has its own colour, trail, glow on a fresh cut, and sounds (BLADE in sound.js). None of them changes the score.
// stars: how many unlock it. edge, body, cut: the bright line, the metal, and the glow left on a fresh cut.
// motes: what flies off it (kind, colours, rise: up or down, how many). hear: how it sounds, for the list.
export const BLADES = [
  { id: 'steel', name: 'Steel', stars: 0, edge: [2.6, 2.6, 2.6], body: [0.55, 0.6, 0.68], glow: 0, wide: 1, hear: 'A bright, clean ring' },
  { id: 'copper', name: 'Copper', stars: 6, edge: [3.0, 1.15, 0.3], body: [0.95, 0.27, 0.05], cut: [2.2, 0.7, 0.12], glow: 0.7, wide: 1.1, motes: { kind: 0, cols: [[4, 1.8, 0.5], [3, 0.9, 0.2]], rise: -7, size: 0.045, many: 22 }, hear: 'Warm chimes and crackling sparks' },
  { id: 'ink', name: 'Ink', stars: 14, edge: [0.35, 0.3, 1.9], body: [0.02, 0.015, 0.16], cut: [0.06, 0.03, 0.7], glow: 0.55, wide: 1.7, dark: 1, motes: { kind: 0, cols: [[0.015, 0.01, 0.09], [0.04, 0.03, 0.3]], rise: -4, size: 0.1, many: 18, solid: 1 }, hear: 'A deep, wet brush stroke' },
  { id: 'frost', name: 'Frost', stars: 24, edge: [0.9, 2.3, 3.0], body: [0.1, 0.55, 0.95], cut: [0.35, 1.0, 1.5], glow: 0.9, wide: 1.2, ice: 1, motes: { kind: 1, cols: [[1.2, 2.2, 3], [2, 2.6, 3]], rise: -0.7, size: 0.085, many: 22 }, hear: 'Glassy ice and tiny bells' },
  { id: 'ember', name: 'Ember', stars: 36, edge: [4.2, 1.1, 0.12], body: [1.5, 0.1, 0.01], cut: [4.0, 0.75, 0.06], glow: 1.2, wide: 1.25, motes: { kind: 0, cols: [[5, 1.5, 0.2], [4, 0.5, 0.05]], rise: 2.6, size: 0.05, many: 30 }, hear: 'A roar of flame and a sizzle' },
  { id: 'leaf', name: 'Leaf', stars: 50, edge: [0.9, 2.7, 0.35], body: [0.08, 0.7, 0.05], cut: [0.3, 1.3, 0.08], glow: 0.8, wide: 1.35, motes: { kind: 2, cols: [[0.2, 0.85, 0.08], [0.55, 1.0, 0.1]], rise: -1.1, size: 0.13, many: 14, solid: 1 }, hear: 'Rustling leaves and a bamboo knock' },
  { id: 'dusk', name: 'Dusk', stars: 66, edge: [3.0, 0.45, 2.7], body: [0.75, 0.04, 0.9], cut: [1.8, 0.15, 1.9], glow: 1.1, wide: 1.3, echo: 1, motes: { kind: 1, cols: [[3, 0.5, 2.6], [1.1, 0.4, 3]], rise: 0.4, size: 0.06, many: 18 }, hear: 'A low hum with two echoes' },
  { id: 'gold', name: 'Gold leaf', stars: 82, edge: [3.6, 2.1, 0.35], body: [1.2, 0.62, 0.04], cut: [2.8, 1.6, 0.2], glow: 1.1, wide: 1.3, motes: { kind: 1, cols: [[4, 2.6, 0.5], [3, 1.6, 0.2]], rise: -2.2, size: 0.07, many: 32 }, hear: 'A shimmer of soft bells' },
  { id: 'tide', name: 'Tide', stars: 98, edge: [0.7, 2.9, 2.7], body: [0.02, 0.42, 0.55], cut: [0.12, 1.3, 1.4], glow: 1, wide: 1.55, motes: { kind: 0, cols: [[0.25, 1.5, 1.7], [1.2, 2.2, 2.3]], rise: -9, size: 0.06, many: 30 }, hear: 'A wave breaking, then bubbles' },
  { id: 'aurora', name: 'Aurora', stars: 116, edge: [0.6, 3.4, 1.7], body: [0.4, 0.08, 1.0], cut: [0.5, 2.0, 1.5], glow: 1.4, wide: 1.6, echo: 1, motes: { kind: 1, cols: [[0.5, 3, 1.5], [1.9, 0.6, 3]], rise: 1.3, size: 0.075, many: 28 }, hear: 'A choir of glass that lingers' },
];
