// How finely the game draws, best first, and how it picks a level this device can keep up with.
export interface Detail {
  ratio: number;     // most screen pixels per CSS pixel
  most: number;      // most pixels in all, so a big tablet screen costs about the same as a phone's
  post: boolean;     // corner shading and bloom (level 0 only; phones have never had these)
  shadow: number;    // shadow map size
  trees: number;     // metres from the camera at which trees switch to simple crowns
  live: boolean;     // real moving shadows for squads and turning guns; otherwise a soft spot under each person
  blur: boolean;     // blurred glass behind the panels
}
export const DETAIL: Detail[] = [
  { ratio: 2, most: 4e6, post: true, shadow: 4096, trees: 450, live: true, blur: true },
  { ratio: 1.5, most: 1.3e6, post: false, shadow: 2048, trees: 400, live: true, blur: true }, // the look on phones
  { ratio: 1.25, most: 0.95e6, post: false, shadow: 2048, trees: 220, live: false, blur: false },
  { ratio: 1, most: 0.65e6, post: false, shadow: 2048, trees: 120, live: false, blur: false },
  { ratio: 0.8, most: 0.42e6, post: false, shadow: 2048, trees: 60, live: false, blur: false },
];
export const pixelRatio = (level: number, w: number, h: number) => Math.min(devicePixelRatio || 1, DETAIL[level].ratio, Math.sqrt(DETAIL[level].most / (w * h)));

export type Look = 'auto' | 'best' | 'smooth';
export const LOOK_NAME: Record<Look, string> = { auto: 'Graphics: auto', best: 'Graphics: best', smooth: 'Graphics: smooth' };
const KEY = 'swarmfall-look', DAY = Math.floor(Date.now() / 864e5);
const saved: { look: Look; level?: number; day?: number } = { look: 'auto' };
try { Object.assign(saved, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* blocked storage */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* blocked storage */ } };

export const look = () => saved.look;
export function nextLook(): Look { saved.look = ({ auto: 'best', best: 'smooth', smooth: 'auto' } as const)[saved.look]; keep(); return saved.look; }
export function settle(level: number) { saved.level = level; saved.day = DAY; keep(); }
/** The level to use without measuring, or null if this device hasn't been measured. Once a week it tries one step better. */
export function known(best: number): number | null {
  if (saved.look === 'best') return best;
  if (saved.look === 'smooth') return DETAIL.length - 2;
  if (saved.level == null || !DETAIL[saved.level]) return null;
  if (DAY - (saved.day || 0) > 6 && saved.level > best) settle(saved.level - 1);
  return Math.max(best, saved.level);
}

/** Watches the frame rate during play and says when to change level. */
export class Pace {
  private frames = 0; private spent = 0; private bad = 0; private held = false;
  private from: { level: number; fps: number } | null = null;
  /** Returns a new level, or null to stay. */
  judge(real: number, level: number): number | null {
    if (document.hidden || real > 0.7 || this.held || saved.look !== 'auto') { this.frames = this.spent = 0; return null; }
    this.frames++; this.spent += real;
    if (this.spent < 1) return null;
    const fps = this.frames / this.spent;
    this.frames = this.spent = 0;
    if (fps >= 47) { this.bad = 0; this.from = null; return null; }
    if (++this.bad < (fps < 36 ? 2 : 3)) return null;
    this.bad = 0;
    // Two steps down and no faster: something else sets the pace, such as a battery saver, so give the detail back.
    if (this.from && level - this.from.level >= 2 && fps < this.from.fps * 1.08) { this.held = true; return this.from.level; }
    if (level >= DETAIL.length - 1) return null;
    this.from ||= { level, fps };
    return level + 1;
  }
}
