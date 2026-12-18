/**
 * The daily postcode and friend challenges. The game has no server, so both live on the device and in links:
 * - the daily postcode is picked from a fixed list by the UK date, so everyone gets the same place on the same day;
 * - the result and the streak are kept in localStorage;
 * - a challenge is a share link carrying the sender's name and hole-by-hole scores (or Postman's Round time).
 */
import { getPref, setPref } from './store';

/**
 * Town and city centres (postcode districts) with streets worth playing: a spread over England, Wales, Scotland and
 * Northern Ireland. The order is shuffled by a fixed seed, so it isn't alphabetical or regional day to day.
 */
const PLACES = [
  'YO1', 'BA1', 'CB2', 'OX1', 'CT1', 'BN1', 'EX1', 'TR1', 'PL1', 'BS8', 'GL50', 'WR1', 'SY1', 'CH1', 'LA1', 'CA3', 'DH1', 'NE1',
  'HG1', 'YO11', 'YO21', 'LS1', 'HX1', 'M4', 'L1', 'SK17', 'DE45', 'NG1', 'LE1', 'CV37', 'CV1', 'B1', 'NR2', 'IP1', 'CO1', 'AL1',
  'RG1', 'SO23', 'PO1', 'GU1', 'TN1', 'ME1', 'SL4', 'SP1', 'BH1', 'DT1', 'TA1', 'TQ1', 'LN1', 'HU1', 'S1', 'HR1', 'BA5', 'GL7',
  'OX20', 'CB7', 'PE1', 'LU1', 'MK40', 'NN1', 'BB1', 'PR1', 'FY1', 'WN1', 'CW1', 'TS1', 'SR1', 'DL1', 'HD1', 'WF1',
  'CF10', 'SA1', 'LL55', 'LL57', 'SY23', 'NP20', 'LD3', 'SA61', 'LL30',
  'EH1', 'G1', 'AB10', 'DD1', 'KY16', 'PH1', 'IV1', 'FK8', 'KA7', 'TD1',
  'BT1', 'BT48', 'BT60',
  'SW1A', 'EC1V', 'N1', 'SE10', 'E1', 'W11', 'NW3', 'SW11', 'E8', 'SE1', 'W6', 'TW9',
];
/** The first daily, numbered 1. */
const EPOCH = Date.UTC(2026, 11, 18);

/** Today's date in the UK as YYYY-MM-DD (the daily turns over at midnight UK time, wherever you are). */
export function ukDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function dayNumber(date = ukDate()) {
  const [y, m, d] = date.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 864e5) + 1;
}
/** A fixed shuffle of the list (so the cycle runs a hundred-odd days before any place comes round again). */
function order(list: string[]) {
  const a = list.slice(); let s = 0x9e3779b9;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
let shuffled: string[] | null = null;
/** The postcode for a daily number. Tests pass their own list (the fixtures). */
export function dailyPc(n = dayNumber(), list?: string[]) {
  const l = list || (shuffled ||= order(PLACES));
  return l[((n - 1) % l.length + l.length) % l.length];
}

// ---------- results and the streak ----------
export interface DailyResult { n: number; pc: string; scores: number[]; pars: number[] }
const results = (): Record<string, DailyResult> => { try { return JSON.parse(getPref('pp-daily', '{}')); } catch { return {}; } };
export const dailyResult = (n = dayNumber()): DailyResult | null => results()[n] || null;
/** Keeps the first finished round of the day (later replays don't change it). Returns false if one was already kept. */
export function saveDaily(r: DailyResult) {
  const all = results(); if (all[r.n]) return false;
  all[r.n] = r;
  // keep the last 60 days
  const keys = Object.keys(all).map(Number).sort((a, b) => b - a);
  for (const k of keys.slice(60)) delete all[k];
  setPref('pp-daily', JSON.stringify(all));
  return true;
}
/** Days in a row with a finished daily, counting today if it's done (or up to yesterday if today isn't yet). */
export function streak(today = dayNumber()) {
  const all = results(); let n = 0, d = all[today] ? today : today - 1;
  while (all[d]) { n++; d--; }
  return n;
}
export function bestStreak() {
  const days = Object.keys(results()).map(Number).sort((a, b) => a - b);
  let best = 0, run = 0, prev = -9;
  for (const d of days) { run = d === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}

/** One square per hole, Wordle-style. */
export function grid(scores: number[], pars: number[]) {
  return scores.map((s, i) => s === 1 ? '⛳' : s >= 10 ? '✖️' : s - pars[i] <= -1 ? '🟩' : s === pars[i] ? '⬜' : s - pars[i] === 1 ? '🟧' : '🟥').join('');
}

// ---------- challenges ----------
/** What a challenge link carries: who sent it, and either their 9 hole scores or their Postman's Round time. */
export interface Challenge { name: string; scores?: number[]; time?: number; daily?: number }
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
export function encodeChallenge(c: Challenge) {
  return b64(JSON.stringify({ n: c.name.slice(0, 24), s: c.scores, t: c.time != null ? Math.round(c.time * 10) / 10 : undefined, d: c.daily }));
}
/** Reads a challenge from a link, or null if it's missing or malformed (links get mangled in chat apps). */
export function decodeChallenge(s: string | null): Challenge | null {
  if (!s) return null;
  try {
    const j = JSON.parse(unb64(s));
    const name = typeof j.n === 'string' && j.n.trim() ? j.n.trim().slice(0, 24) : 'A friend';
    const scores = Array.isArray(j.s) && j.s.length === 9 && j.s.every((x: unknown) => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 10) ? j.s as number[] : undefined;
    const time = typeof j.t === 'number' && j.t > 0 && j.t < 36000 ? j.t : undefined;
    if (!scores && time == null) return null;
    return { name, scores, time, daily: Number.isInteger(j.d) ? j.d : undefined };
  } catch { return null; }
}
export const myName = () => getPref('pp-name', '');
export const setMyName = (n: string) => setPref('pp-name', n.trim().slice(0, 24));
