// The garage's price list, and what has been bought. Nothing in here draws anything.
// Cars, paints, looks and power parts are bought once with gold coins. Everything but a car fits every car.
import { PAINTS, METALS } from './cars.js';
export const CARS_FOR = { blaze: 0, pip: 0, stomper: 300, picnic: 350, birdie: 400, badger: 450, crumpet: 500, bolt: 750, aria: 800, mayfair: 850, pounce: 900, chomp: 950, warden: 1000, gallop: 1100, nightfall: 1200, prowler: 1250, jukebox: 1400, foreman: 1500, wasp: 1600, apex: 1700, button: 1900, bubbles: 2000, tempest: 2200, scoop: 2500, agent: 2650, sprinkles: 2800, liberty: 3000, razor: 3300, poppy: 3700, swan: 3900, monarch: 4400, rosetta: 4700, teardrop: 5000, comet: 5500, duchess: 6000 };
// What a car cost in gumballs in the first version: anyone who had won it keeps it.
const WON = { stomper: 80, crumpet: 200, bolt: 350, chomp: 550, nightfall: 800, jukebox: 1100, apex: 1450, button: 1850, tempest: 2300, scoop: 2800, sprinkles: 3400, razor: 4100, poppy: 4900, monarch: 5800, comet: 7000 };
const NAMES = ['Own colour', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Black', 'Silver'], big = s => s[0].toUpperCase() + s.slice(1);
export const SHELVES = {
  paint: [...PAINTS.map((id, i) => ({ id, name: NAMES[i], tint: id, cost: id ? 150 : 0 })), ...Object.entries(METALS).map(([id, tint]) => ({ id, name: big(id), tint, cost: 400, metal: 1 }))],
  wheels: [{ id: '', name: 'Own wheels', cost: 0 }, { id: 'five', name: 'Silver wheels', rim: 'five', tint: '#dfe4ea', cost: 350 }, { id: 'midnight', name: 'Midnight wheels', rim: 'star', tint: '#15171c', cost: 250 }, { id: 'gold', name: 'Gold wheels', rim: 'twin', tint: '#f0b429', cost: 450 }, { id: 'chrome', name: 'Wire wheels', rim: 'wire', tint: '#eef2f6', cost: 200 }, { id: 'ice', name: 'Ice wheels', rim: 'blade', tint: '#38d6ff', cost: 300 }, { id: 'candy', name: 'Candy wheels', rim: 'star', tint: '#ff3f97', cost: 300 }, { id: 'lava', name: 'Lava wheels', rim: 'blade', tint: '#ff5a1f', cost: 300 }],
  glow: [{ id: '', name: 'No glow', cost: 0 }, ...[['white', '#eef3ff'], ['pink', '#ff2e88'], ['cyan', '#12d8ff'], ['lime', '#7dff2a'], ['violet', '#8a4dff'], ['gold', '#ffb21f'], ['red', '#ff1f2d']].map(([id, tint]) => ({ id, name: big(id) + ' glow', tint, cost: 250 })), { id: 'rainbow', name: 'Rainbow glow', tint: 'rainbow', cost: 700 }],
  brake: [{ id: '', name: 'Own brakes', cost: 0 }, ...[['red', '#d3122a'], ['yellow', '#ffc61a'], ['blue', '#1f7bff'], ['lime', '#7dff2a'], ['pink', '#ff3f97'], ['white', '#f2f4f8']].map(([id, tint]) => ({ id, name: big(id) + ' brakes', tint, cost: 120 }))],
  stance: [{ id: '', name: 'Normal', cost: 0 }, { id: 'low', name: 'Lowered', cost: 200 }, { id: 'slam', name: 'Slammed', cost: 350 }, { id: 'high', name: 'Lifted', cost: 250 }],
  front: [{ id: '', name: 'Own front', cost: 0 }, { id: 'lip', name: 'Lip', cost: 200 }, { id: 'splitter', name: 'Splitter', cost: 450 }, { id: 'lamps', name: 'Rally lamps', cost: 350 }, { id: 'bar', name: 'Bull bar', cost: 300 }],
  sides: [{ id: '', name: 'Own sides', cost: 0 }, { id: 'skirts', name: 'Skirts', cost: 250 }, { id: 'wide', name: 'Wide arches', cost: 700 }, { id: 'flaps', name: 'Mud flaps', cost: 150 }],
  bonnet: [{ id: '', name: 'Own bonnet', cost: 0 }, { id: 'vents', name: 'Vents', cost: 200 }, { id: 'scoop', name: 'Scoop', cost: 300 }, { id: 'blower', name: 'Supercharger', cost: 800 }],
  wing: [{ id: '', name: 'Own back', cost: 0 }, { id: 'duck', name: 'Ducktail', cost: 250 }, { id: 'gt', name: 'Race wing', cost: 500 }, { id: 'twin', name: 'Double wing', cost: 700 }],
  back: [{ id: '', name: 'Own bumper', cost: 0 }, { id: 'diffuser', name: 'Diffuser', cost: 300 }, { id: 'quad', name: 'Four pipes', cost: 350 }, { id: 'sidepipes', name: 'Side pipes', cost: 400 }],
  sticker: [{ id: '', name: 'No stickers', cost: 0 }, ...[['stripes', 'Stripes', 200], ['number', 'Number 7', 200], ['checks', 'Checks', 250], ['bolt', 'Zigzag', 250], ['flames', 'Flames', 400], ['split', 'Two-tone', 300]].map(([id, name, cost]) => ({ id, name, cost }))],
  windows: [{ id: '', name: 'Clear glass', tint: '#cfe0ea', cost: 0 }, ...[['smoke', 'Light smoke', '#6d757d', 100], ['dark', 'Dark smoke', '#30353b', 200], ['limo', 'Limo black', '#08090b', 300], ['blue', 'Blue glass', '#1d63d8', 250], ['violet', 'Violet glass', '#7a35d6', 250], ['pink', 'Pink glass', '#e0357f', 250], ['green', 'Green glass', '#1a9a55', 250], ['amber', 'Amber glass', '#d98a12', 250], ['oil', 'Oil slick', 'oil', 600]].map(([id, name, tint, cost]) => ({ id, name, tint, cost }))],
  flame: [{ id: '', name: 'Fire', tint: '#ff8a1e', cost: 0 }, { id: 'blue', name: 'Blue fire', tint: '#3fb4ff', cost: 250 }, { id: 'pink', name: 'Pink fire', tint: '#ff4fa8', cost: 250 }, { id: 'green', name: 'Green fire', tint: '#4dff6a', cost: 250 }, { id: 'rainbow', name: 'Rainbow fire', tint: 'rainbow', cost: 650 }],
};
// A kit is a set of body parts that belong together, for less than they cost one by one. What you own already comes off the price.
export const BODY = ['front', 'bonnet', 'sides', 'wing', 'back'], KITS = [{ id: '', name: 'As it came', says: 'Just the car, nothing bolted on', set: {} }, { id: 'street', name: 'Street', says: 'Low and tidy, all in black and red', set: { front: 'lip', sides: 'skirts', wing: 'duck', back: 'quad' } }, { id: 'track', name: 'Track', says: 'Splitter, race wing and a diffuser', set: { front: 'splitter', bonnet: 'vents', sides: 'skirts', wing: 'gt', back: 'diffuser' } }, { id: 'rally', name: 'Rally', says: 'Big lamps, a scoop and mud flaps', set: { front: 'lamps', bonnet: 'scoop', sides: 'flaps', wing: 'duck' } }, { id: 'wide', name: 'Widebody', says: 'Bolted-on arches and wheels pushed out', set: { front: 'splitter', bonnet: 'scoop', sides: 'wide', wing: 'duck', back: 'diffuser' } }, { id: 'metal', name: 'Full metal', says: 'Bull bar, supercharger and two wings', set: { front: 'bar', bonnet: 'blower', sides: 'wide', wing: 'twin', back: 'sidepipes' } }];
const missing = (save, id) => Object.entries(KITS.find(k => k.id === id).set).filter(([slot, p]) => !has(save, slot, p));
export const wearing = (save, car) => KITS.find(k => BODY.every(s => fitted(save, car, s).id === (k.set[s] || '')))?.id;
// Power parts have three levels each, and are always fitted.
export const POWERS = [{ id: 'engine', name: 'Engine', says: 'Faster, and quicker off the line' }, { id: 'tyres', name: 'Tyres', says: 'Quicker steering that costs less speed' }, { id: 'tank', name: 'Nitro', says: 'Every bottle burns for longer' }, { id: 'bumper', name: 'Bumper', says: 'Crashes and shoves cost less speed' }, { id: 'magnet', name: 'Coin magnet', says: 'Coins nearby come to you' }], UPS = [200, 600, 1500], TURN = 100;

export const blank = () => ({ coins: 0, own: { car: ['blaze', 'pip'] }, fit: {}, power: {} });
// Make sure a save has everything, and hand over the cars won in the first version.
export function mend(save) {
  const b = blank(); for (const k of ['own', 'fit', 'power']) if (!save[k] || typeof save[k] !== 'object') save[k] = b[k]; if (!Number.isFinite(save.coins) || save.coins < 0) save.coins = 0;
  if (!Array.isArray(save.own.car)) save.own.car = []; for (const id of ['blaze', 'pip', ...Object.keys(WON).filter(id => !save.shop && save.gums >= WON[id])]) if (!save.own.car.includes(id)) save.own.car.push(id); save.shop = 1; if (!save.own.car.includes(save.car)) save.car = 'blaze'; return save;
}
export const has = (save, kind, id) => kind === 'kit' ? !missing(save, id).length : kind === 'power' ? (save.power[id] || 0) >= UPS.length : !id || (save.own[kind] || []).includes(id);
export const price = (save, kind, id) => has(save, kind, id) ? 0 : kind === 'kit' ? Math.round(missing(save, id).reduce((a, [slot, p]) => a + price(save, slot, p), 0) * 0.075) * 10 : kind === 'car' ? CARS_FOR[id] : kind === 'power' ? UPS[save.power[id] || 0] : SHELVES[kind].find(p => p.id === id).cost;
export const fitted = (save, car, kind) => { const id = save.fit[car]?.[kind] || ''; return SHELVES[kind].find(p => p.id === id && has(save, kind, id)) || SHELVES[kind][0]; };
export const fit = (save, car, kind, id) => { if (kind === 'kit') { const { set } = KITS.find(k => k.id === id); for (const s of BODY) fit(save, car, s, set[s] || ''); return; } (save.fit[car] ||= {})[kind] = id; };
// Returns whether it was bought. A new part goes straight onto the car.
export function buy(save, kind, id, car) {
  const cost = price(save, kind, id); if (!cost || save.coins < cost) return false; save.coins -= cost; if (kind === 'kit') { for (const [slot, p] of missing(save, id)) (save.own[slot] ||= []).push(p); fit(save, car, kind, id); } else if (kind === 'power') save.power[id] = (save.power[id] || 0) + 1; else { (save.own[kind] ||= []).push(id); if (kind === 'car') save.car = id; else fit(save, car, kind, id); } return true;
}
// What makeCar() wants to know.
export const kit = (save, car, over = {}) => { const get = k => over[k] !== undefined ? SHELVES[k].find(p => p.id === over[k]) : fitted(save, car, k), w = get('wheels'); return { paint: get('paint').id, rim: w.rim, tint: w.tint, glow: get('glow').tint, sticker: get('sticker').id, windows: get('windows').id, flame: get('flame').id, brake: get('brake').tint, plate: save.plate || '', ...Object.fromEntries(['stance', ...BODY].map(k => [k, get(k).id])) }; };
// The dearest car or part that can be paid for now but could not before.
export const news = (save, before) => Object.keys(CARS_FOR).filter(id => !has(save, 'car', id) && CARS_FOR[id] <= save.coins && CARS_FOR[id] > before).at(-1);

// The gumball machine: a coin's worth of luck, but never the same thing twice and never nothing. Now and then there is a car inside.
export const left = save => Object.entries(SHELVES).flatMap(([kind, l]) => l.filter(p => !has(save, kind, p.id)).map(p => ({ kind, id: p.id, name: p.name, odds: 60 / p.cost })));
export function turn(save, R = Math.random) {
  const looks = left(save), cars = Object.keys(CARS_FOR).filter(id => !has(save, 'car', id)).slice(0, 4); if (save.coins < TURN || !looks.length && !cars.length) return null; save.coins -= TURN; save.turns = (save.turns || 0) + 1;
  // one turn in fourteen, and never more than twenty without one
  save.dry = (save.dry || 0) + 1; if (cars.length && (R() < 1 / 14 || save.dry > 20 || !looks.length)) { save.dry = 0; const id = cars[Math.floor(R() * cars.length)]; save.own.car.push(id); save.car = id; return { kind: 'car', id }; }
  let n = R() * looks.reduce((a, p) => a + p.odds, 0); const p = looks.find(p => (n -= p.odds) < 0) || looks.at(-1); (save.own[p.kind] ||= []).push(p.id); fit(save, save.car, p.kind, p.id); return p;
}
