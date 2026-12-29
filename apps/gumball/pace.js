// Keeps the game at 60 pictures a second. When it can't, it takes away what you miss least, one step at a time: first dark corners and shafts of
// light, then glow and shadows. Sharpness goes last. It also climbs back up, because a slow spell (a hot phone, a big download) must not spoil the
// picture for good, as it did up to v16. `fit` is what is remembered between visits: r, the step; no, a step that proved too much twice, until `t`.
export const STEPS = [[4, 1], [3, 1], [3, 0.88], [2, 1], [1, 1], [0, 1], [0, 0.85]];      // [how good it looks, how much of its sharpness]
const N = 90, SLOW = 0.0185, DAY = 864e5;
export class Pace {
  constructor(fit, now = Date.now()) { this.now = now; this.r = Math.min(STEPS.length - 1, Math.max(0, fit?.r | 0)); this.no = fit?.t > now ? fit.no : -1; this.t = fit?.t || 0; this.list = []; this.span = this.late = this.good = 0; this.trail = null; this.held = false; this.bad = {}; this.rest = 3; }
  get fit() { return { r: this.r, no: this.no, t: this.t }; }
  get step() { return STEPS[this.r]; }
  // Every picture in a drive, with the seconds since the last. True when the look should change.
  tick(raw) {
    if (this.rest > 0) { this.rest -= raw; return false; } if (this.held || raw > 0.25) return false; this.list.push(raw); this.span += raw; if (this.list.length < N && !(this.span > 2.5 && this.list.length > 9)) return false;
    const n = this.list.length, l = this.list.sort((a, b) => a - b).slice(0, Math.ceil(n * 0.94)), mean = l.reduce((a, b) => a + b) / l.length; this.list = []; this.span = 0;      // a few hiccups are not slowness
    if (mean <= SLOW) { this.good += mean * n; this.late = 0; this.trail = null; return false; }
    // Did the last step down help? A phone that is saving power shows 30 pictures a second whatever is drawn, so then go back up and leave it alone.
    if (this.trail) { const t = this.trail; t.idle = mean > t.mean * 0.93 ? t.idle + 1 : 0; t.mean = mean; if (t.idle >= 2) { this.r = t.from; this.held = true; this.no = t.no; this.trail = null; return true; } } else if (++this.late < 2 && mean < 0.04) return false;
    if (this.r >= STEPS.length - 1) return false; this.trail ||= { from: this.r, no: this.no, idle: 0, mean }; if (this.good < 40 && (this.bad[this.r] = (this.bad[this.r] || 0) + 1) > 1) { this.no = this.r; this.t = this.now + 2 * DAY; } this.r++; this.late = this.good = 0; this.rest = 1; return true;
  }
  // Between drives: after a good spell, try one step better.
  rise() { this.list = []; this.span = 0; this.late = 0; this.trail = null; if (this.held || this.r < 1 || this.good < 25 || this.r - 1 === this.no) return false; this.r--; this.good = 0; this.rest = 1.5; return true; }
  // The phone took the graphics away: start one look lower, and don't try this one again for a fortnight.
  lost() { const l = STEPS[this.r][0]; this.t = this.now + 14 * DAY; this.r = Math.max(this.r, STEPS.findIndex(s => s[0] === Math.max(0, l - 1))); this.no = this.r - 1; }
}
