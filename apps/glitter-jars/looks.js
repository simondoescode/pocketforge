// Colours and jar styles, shared by the drawing, the words and the sounds.
// The base colours are nudged from the first plan so that more pairs stay apart for colour-blind players (sources/glitter-jars/colours.mjs).
export const COLOURS = [
  ['Cherry red', '#FF1F4B'], ['Sunshine yellow', '#FFE11F'], ['Electric blue', '#2A7BFF'], ['Lime', '#62D21F'], ['Violet', '#7D22FF'],
  ['Turquoise', '#1CEBE6'], ['Orange', '#FF7A00'], ['Bubblegum pink', '#F06CC4'], ['Navy', '#0C1266'], ['Emerald', '#008F5A']
].map(([name, hex]) => ({ name, hex, rgb: [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) }));

// form: bottom corner, shoulder corner, neck half width (as a share of the jar's), neck height. more: waist, cut corners, lip.
// deco picks extra parts in the shader: 1 lantern bars, 2 a neck ribbon, 3 a round stopper, 4 a screw lid. None of it changes what a jar holds.
export const STYLES = [
  { name: 'Classic', form: [9, 11, .66, 11], more: [0, 0, 2.5], tint: [.86, .94, 1], lid: [.86, .62, .38], deco: 0 },
  { name: 'Apothecary', form: [5, 15, .46, 15], more: [0, 0, 4], tint: [1, .80, .52], lid: [.95, .72, .42], deco: 3 },
  { name: 'Honey pot', form: [17, 17, .74, 9], more: [.10, 0, 3], tint: [1, .91, .62], lid: [.93, .66, .22], deco: 2 },
  { name: 'Lantern', form: [3, 6, .60, 9], more: [0, 0, 1.5], tint: [.85, .93, .90], lid: [.34, .40, .52], deco: 1 },
  { name: 'Perfume bottle', form: [9, 13, .34, 13], more: [0, 1, 3], tint: [1, .80, .92], lid: [1, .70, .82], deco: 3 },
  { name: 'Jam jar', form: [7, 8, .80, 9], more: [.02, 0, 2], tint: [.90, 1, .93], lid: [.93, .30, .36], deco: 4 },
  { name: 'Potion', form: [22, 18, .40, 14], more: [.07, 0, 4], tint: [.84, .80, 1], lid: [.72, .52, .40], deco: 0 }
];
export const FULL = 60;   // finished jars in one vault
// One new jar style for every second vault. The first vaults held twice as many jars, so each of those counts as two.
export const styles = sealed => Math.min(STYLES.length, 1 + Math.floor(sealed.reduce((n, v) => n + v.layers.length / FULL, 0) / 2));
export const PACES = { slow: .68, normal: 1, quick: 1.7 };
