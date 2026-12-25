// What each fruit is: its shape, size, points and voice. No drawing here, so the robot can use it too.
// `shape` is written so that it is both JavaScript and GLSL: x, y, z is a direction, the answer is the radius that way.
const oval = (a, b) => `1.0/sqrt((x*x+z*z)/${(a * a).toFixed(5)}+y*y/${(b * b).toFixed(5)})`;
export const FRUIT = {
  orange:      { name: 'Orange',       r: 0.74, pts: 15, juice: 1.0,  drop: '#ff9a1c', voice: 'zest',   pitch: 1.0,  shape: '0.99-0.035*y*y-0.05*exp((y-1.0)*70.0)-0.02*exp((-y-1.0)*90.0)' },
  lemon:       { name: 'Lemon',        r: 0.66, pts: 15, juice: 0.9,  drop: '#ffe65a', voice: 'zest',   pitch: 1.15, shape: `${oval(0.86, 1.06)}+0.2*exp((abs(y)-1.0)*34.0)` },
  lime:        { name: 'Lime',         r: 0.58, pts: 20, juice: 0.8,  drop: '#c4e85a', voice: 'zest',   pitch: 1.3,  shape: `${oval(0.92, 1.02)}+0.07*exp((abs(y)-1.0)*40.0)` },
  grapefruit:  { name: 'Grapefruit',   r: 0.9,  pts: 10, juice: 1.2,  drop: '#ff6a55', voice: 'zest',   pitch: 0.82, shape: '1.0-0.06*y*y-0.04*exp((y-1.0)*60.0)' },
  watermelon:  { name: 'Watermelon',   r: 1.2,  pts: 10, juice: 1.9,  drop: '#ff3b3f', voice: 'hollow', pitch: 1.0,  shape: oval(0.93, 1.1) },
  kiwi:        { name: 'Kiwi',         r: 0.58, pts: 20, juice: 0.6,  drop: '#a6d63c', voice: 'soft',   pitch: 1.2,  shape: `${oval(0.88, 1.06)}-0.03*exp((abs(y)-1.0)*60.0)` },
  apple:       { name: 'Apple',        r: 0.72, pts: 15, juice: 0.45, drop: '#f4e2a0', voice: 'crisp',  pitch: 1.0,  shape: '1.0+0.03*y-0.36*exp((y-1.0)*13.0)-0.2*exp((-y-1.0)*20.0)-0.1*max(-y,0.0)*(x*x+z*z)+0.02*cos(5.0*atan(z,x))*max(-y,0.0)*(x*x+z*z)' },
  strawberry:  { name: 'Strawberry',   r: 0.56, pts: 20, juice: 0.6,  drop: '#ff2b3c', voice: 'pop',    pitch: 1.35, shape: '0.85+0.34*exp((-1.0-y)*2.3)+0.05*y-0.12*exp((y-1.0)*9.0)' },
  peach:       { name: 'Peach',        r: 0.7,  pts: 15, juice: 0.9,  drop: '#ffb052', voice: 'soft',   pitch: 0.95, shape: '1.0-0.2*exp((y-1.0)*16.0)+0.05*exp((-y-1.0)*30.0)-0.055*exp(-z*z*70.0)*max(x,0.0)' },
  dragonfruit: { name: 'Dragon fruit', r: 0.84, pts: 10, juice: 0.6,  drop: '#ff5fae', voice: 'soft',   pitch: 0.8,  shape: oval(0.86, 1.08) },
  pomegranate: { name: 'Pomegranate',  r: 0.76, pts: 15, juice: 1.0,  drop: '#d4102f', voice: 'crackle', pitch: 1.0, shape: '0.98+0.018*cos(6.0*atan(z,x))*(1.0-y*y)+0.06*exp((y-1.0)*30.0)' },
  // Good at its own thing: slices of a pineapple are worth more.
  pineapple:   { name: 'Pineapple',    r: 0.98, pts: 10, juice: 1.1,  drop: '#ffd23c', voice: 'fibre',  pitch: 0.95, again: 10, shape: `${oval(0.74, 1.02)}+0.012*cos(8.0*atan(z,x)+y*9.0)*(1.0-y*y)` },
  // Its stone is flat, so a slice down either side of it (a cheek) counts as a clean cut.
  mango:       { name: 'Mango',        r: 0.84, pts: 15, juice: 0.95, drop: '#ffa21a', voice: 'soft',   pitch: 0.88, cheek: true, shape: '1.0/sqrt(x*x/0.74+y*y/1.12+z*z/0.6)+0.05*x*y' },
  // A pear shape with one big round stone. Its flesh is dry, so it bursts less.
  avocado:     { name: 'Avocado',      r: 0.82, pts: 15, juice: 0.35, drop: '#c9d86a', voice: 'soft',   pitch: 0.78, shape: '0.74-0.03*y+0.36*exp((y-1.0)*4.2)+0.1*exp((-y-1.0)*1.6)' },
  fig:         { name: 'Fig',          r: 0.56, pts: 20, juice: 0.6,  drop: '#d8486a', voice: 'pop',    pitch: 0.9,  shape: '0.86-0.05*y+0.34*exp((y-1.0)*9.0)-0.06*exp((-y-1.0)*30.0)+0.012*cos(10.0*atan(z,x))*(1.0-y*y)' },
  passionfruit: { name: 'Passion fruit', r: 0.6, pts: 20, juice: 1.3, drop: '#f2a81c', voice: 'crackle', pitch: 1.25, shape: '0.98+0.04*y*y+0.012*sin(x*9.0+y*4.0)*sin(z*8.0-y*5.0)' },
  // The first swipe cracks it, the second opens it.
  coconut:     { name: 'Coconut',      r: 0.82, pts: 25, juice: 1.3,  drop: '#eef4f2', voice: 'shell',  pitch: 1.0,  tough: true, shape: '0.97+0.03*y*y+0.012*sin(x*7.0+z*5.0)' },
  stone:       { name: 'Stone',        r: 0.6,  pts: 0,  juice: 0,    drop: '#8899aa', voice: 'steel',  pitch: 1.0,  shape: '1.0/sqrt(x*x/1.1+y*y/0.55+z*z/0.85)+0.05*sin(x*3.0+y*2.0)+0.04*sin(z*4.0-x*2.0)' },
};
export const NAMES = Object.keys(FRUIT).filter(k => k !== 'stone');
for (const f of Object.values(FRUIT)) f.R = new Function('x', 'y', 'z', `const {abs,exp,sqrt,sin,cos,max}=Math,atan=Math.atan2;return ${f.shape};`);

// Points spread evenly through each fruit, for weighing the two sides of a cut.
export const SHAPES = {};
for (const [k, f] of Object.entries(FRUIT)) SHAPES[k] = Array.from({ length: 420 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 420, a = i * 2.39996, s = Math.sqrt(1 - y * y), x = Math.cos(a) * s, z = Math.sin(a) * s, r = f.R(x, y, z) * Math.cbrt(((i * 0.754877) % 1)); return [x * r, y * r, z * r]; });
