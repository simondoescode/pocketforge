// Three small jobs for every drive, paid in coins. Each one watches what happens in the drive (the events from sim.js) and counts.
import { dice } from './road.js';
const TRUCKS = new Set(['lorry', 'tanker', 'tipper', 'logs', 'mixer', 'bus', 'tractor', 'ramper']);
const on = (name, test) => e => (e.e === name && (!test || test(e)) ? 1 : 0), many = (n, one, more) => (n === 1 ? one : more.replace('#', n));
// goals: how many, for beginners up to old hands. count: what one event adds. now: for jobs that measure rather than count.
const LIST = [
  { id: 'smash', goals: [4, 8, 14, 20], say: n => `Smash ${n} things`, count: on('smash') },
  { id: 'truck', goals: [1, 3, 5, 7], say: n => many(n, 'Smash a truck', 'Smash # trucks'), count: on('smash', e => TRUCKS.has(e.kind)) },
  { id: 'away', goals: [1, 2, 3, 4], say: n => many(n, 'Lose the police', 'Lose the police # times'), count: on('away') },
  { id: 'coin', goals: [60, 120, 200, 300], say: n => `Grab ${n} coins`, count: e => (e.e === 'coin' || e.e === 'tile' ? 1 : 0) },
  { id: 'close', goals: [2, 3, 5, 7], say: n => `Squeeze past ${n} cars`, count: on('close') },
  { id: 'boost', goals: [2, 4, 6, 8], say: n => `Fire ${n} nitros`, count: on('boost') },
  { id: 'air', goals: [2, 4, 6, 9], say: n => `Fly ${n} times`, count: e => (e.e === 'jump' || e.e === 'whirl' || e.e === 'burst' || e.e === 'hop' ? 1 : 0) },
  { id: 'gear', goals: [3, 4, 5, 5], say: n => ['', '', '', 'Reach fourth gear', 'Reach fifth gear', 'Reach top gear'][n], now: S => S.best },
  { id: 'boss', goals: [1, 1, 2, 3], say: n => many(n, 'Win a big chase', 'Win # big chases'), count: on('beat') },
  { id: 'clean', goals: [500, 900, 1400, 2000], say: n => `Go ${n.toLocaleString('en-GB')} m with no crash`, now: (S, j) => Math.max(j.n, Math.floor(S.s - 12 - (j.from || 0))), event: (e, S, j) => { if (['crash', 'thud', 'rammed'].includes(e.e)) { j.from = S.s - 12; j.n = 0; } } },
  { id: 'multi', goals: [3, 4, 6, 8], say: n => `Reach a ×${n} multiplier`, now: S => S.topX },
  { id: 'snap', goals: [1, 1, 1, 2], say: n => many(n, 'Get a speed camera photo', 'Get # speed camera photos'), count: on('snap') },
  { id: 'cones', goals: [8, 12, 20, 30], say: n => `Knock over ${n} cones`, count: on('knock', e => e.kind === 'cone') },
  { id: 'copped', goals: [1, 1, 2, 3], say: n => many(n, 'Trick a police car into a crash', 'Wreck # police cars'), count: on('copped') },
  { id: 'place', goals: [1, 2, 3, 4], say: n => many(n, 'Get to the next place', 'Get through # places'), count: on('place') },
];
export const PAY = [15, 20, 30];
export class Jobs {
  // `done`: how many jobs this driver has finished before, which slowly makes them bigger. `last`: the ones from the drive before.
  constructor({ seed = 1, done = 0, last = [] } = {}) {
    const R = dice(seed * 17 + 5), pool = LIST.filter(j => !last.includes(j.id)), level = Math.min(2, Math.floor(done / 9)); this.paid = 0;
    this.list = PAY.map((pay, i) => { const [j] = pool.splice(Math.floor(R() * pool.length), 1), goal = j.goals[Math.min(3, level + (i > 1 ? 1 : 0))]; return { j, id: j.id, goal, pay, n: 0, did: false, say: j.say(goal) }; });
  }
  get ids() { return this.list.map(q => q.id); }
  // Returns the jobs that were finished just now, already paid.
  watch(S) {
    const won = []; for (const q of this.list) { if (q.did) continue; for (const e of S.events) { q.j.event?.(e, S, q); if (q.j.count) q.n += q.j.count(e); } if (q.j.now) q.n = q.j.now(S, q); if (q.n >= q.goal) { q.n = q.goal; q.did = true; S.coins += q.pay; this.paid += q.pay; won.push(q); } } return won;
  }
}
