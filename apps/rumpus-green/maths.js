// Sine and cosine from plain arithmetic. Browsers may round Math.sin differently, and every phone in a
// game has to work out exactly the same physics, so sim.js and holes.js use only these and Math.sqrt.
export const PI = 3.141592653589793, TAU = 6.283185307179586;
export function sin(a) {
  a -= Math.floor(a / TAU) * TAU;
  let s = 1;
  if (a > PI) { a -= PI; s = -1; }
  if (a > PI / 2) a = PI - a;
  const q = a * a;
  return s * a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110)))));
}
export const cos = a => sin(a + PI / 2);
export const len = (x, y) => Math.sqrt(x * x + y * y);
