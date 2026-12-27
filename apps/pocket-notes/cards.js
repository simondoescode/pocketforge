// What a link card shows. Most sites don't let another web page read their title or picture, and there is no server here
// to ask for us, so only YouTube is looked up. Everything else is worked out from the address.
const url = href => { try { return new URL(href); } catch { return null; } };

export function videoId(href) {
  const u = url(href); if (!u) return '';
  const host = u.hostname.replace(/^(www|m|music)\./, ''), id = host === 'youtu.be' ? u.pathname.slice(1).split('/')[0]
    : host === 'youtube.com' ? (u.pathname === '/watch' ? u.searchParams.get('v') : /^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname)?.[1]) : '';
  return /^[\w-]{11}$/.test(id || '') ? id : '';
}
/** The words for a card: its site, the rest of the address, and a letter and colour to know it by. */
export function face(href) {
  const u = url(href), site = u ? u.hostname.replace(/^www\./, '') : href;
  let path = u ? u.pathname.replace(/\/$/, '') : ''; try { path = decodeURIComponent(path); } catch {}
  let h = 0; for (const c of site) h = (h * 31 + c.codePointAt(0)) % 360;
  return { site, path, letter: (site.match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase(), hue: h };
}
const asked = new Map();
/** A YouTube video's title, straight from YouTube, or ''. */
export function videoTitle(id) {
  if (!asked.has(id)) asked.set(id, fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(r => (r.ok ? r.json() : {})).then(j => String(j.title || '').slice(0, 300)).catch(() => { asked.delete(id); return ''; }));
  return asked.get(id);
}
export async function videoPicture(id) {
  const r = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error('no picture'); return r.blob();
}
