// Links to places in the app. The address always says what is on the screen, and opening it goes straight back there.
//
//   #/  #/archive  #/bin          a list, with ?find=words and ?show=todo,reminders,pictures,sounds,links,colour:red,tag:home
//   #/tag/home                    the notes with one tag
//   #/note/ID                     one note
//   #/new  #/new/list             a new note: list, photo, scan or voice
//   #/settings  #/backups  #/tags  #/connect
//
// The notes are on this device only, so a link to a note works here and on a laptop connected to it, and nowhere else.
import { ui, watch } from './ui.js';

const SCREENS = ['settings', 'backups', 'tags', 'connect'], KINDS = ['list', 'photo', 'scan', 'voice'], PLAIN = ['todo', 'reminders', 'pictures', 'sounds', 'links'];
const undo = t => { try { return decodeURIComponent(t); } catch { return ''; } };

/** What a link's hash asks for, or null: { note }, { fresh }, { screen } or { spot, find, only }. */
export function readRoute(hash) {
  const [, path, query] = /^#\/([^?]*)(?:\?(.*))?$/.exec(hash || '') || []; if (path === undefined) return null;
  const [first, rest = ''] = path.split('/').filter(Boolean).map(undo), list = { spot: 'notes', find: '', only: [] };
  if (first === 'note') return /^[\w-]{1,64}$/.test(rest) ? { note: rest } : null;
  if (first === 'new') return { fresh: KINDS.includes(rest) ? rest : 'note' };
  if (SCREENS.includes(first)) return { screen: first };
  if (first === 'tag') return rest ? { ...list, only: ['#' + rest.toLowerCase()] } : null;
  if (first && first !== 'archive' && first !== 'bin') return null;
  const q = new URLSearchParams(query), only = (q.get('show') || '').split(',').map(k => (k.startsWith('tag:') ? '#' + k.slice(4).toLowerCase() : k)).filter(k => PLAIN.includes(k) || /^(#.|colour:[a-z]+$)/.test(k));
  return !first && !q.get('find') && !only.length ? null : { spot: first || 'notes', find: q.get('find') || '', only };
}
const enc = t => encodeURIComponent(t).replace(/%2C/g, ',').replace(/%3A/g, ':');
function writeRoute({ note, spot, find, only }) {
  if (note) return '#/note/' + note;
  if (spot === 'notes' && !find && only.length === 1 && only[0][0] === '#') return '#/tag/' + enc(only[0].slice(1));
  const q = [find && 'find=' + enc(find), only.length && 'show=' + enc(only.map(k => (k[0] === '#' ? 'tag:' + k.slice(1) : k)).join(','))].filter(Boolean).join('&');
  return '#/' + (spot === 'notes' ? '' : spot) + (q && '?' + q);
}
const HOME = new URL('./', location.href).href;
/** A whole address for a note, or for the list on the screen now. */
export const linkTo = r => HOME + writeRoute(r || { spot: ui.spot, find: ui.find.trim(), only: ui.only });
/** What an address asks for, if it is one of this app's own links. */
export function ownRoute(href) { try { const u = new URL(href, HOME); return u.href.split(/[?#]/)[0].replace(/index\.html$/, '') === HOME ? readRoute(u.hash) : null; } catch { return null; } }

function now() {
  const screen = ui.layers.findLast(l => l.up && l.route)?.route; if (screen) return '#/' + screen;
  if (ui.note) return ui.note.blank ? '#/new' : writeRoute({ note: ui.note.id });
  return writeRoute({ spot: ui.spot, find: ui.find.trim(), only: ui.only });
}
/* The address is changed in place, and never added to the history: the back button has its own steps (see index.html).
   window.pfRoute is what it should say, so that moving through history can't bring an old one back. */
let on = false, later = 0;
function put() { clearTimeout(later); const r = window.pfRoute = now(); if (location.hash !== r) history.replaceState({ ...history.state, pn: 1 }, '', r); }
export function startRoutes(go) {
  if (on) return put(); on = true; put();
  let find = ui.find;
  // Browsers limit how often the address may change, so typing in the search box is followed a moment behind.
  watch(() => { if (ui.view !== 'app' || !ui.ready) return; if (ui.find !== find) { find = ui.find; clearTimeout(later); later = setTimeout(put, 400); } else if (now() !== window.pfRoute) put(); });
  // A link that was typed or pasted in the address bar. Steps through history carry a state, and new links don't.
  addEventListener('hashchange', () => { if (history.state) return; const r = readRoute(location.hash); history.replaceState({ pn: 1 }, ''); if (!r || !go(r)) put(); });
}
