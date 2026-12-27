// Says so when something breaks, instead of leaving buttons that do nothing. A plain script, loaded first, so it still works if the rest doesn't.
(() => {
  const log = [], told = new Map();
  let box = null;
  // Things a browser reports that aren't faults: a cancelled share, a sound that was stopped early, and so on.
  const fine = e => /^(AbortError|NotAllowedError)$/.test(e?.name) || /ResizeObserver loop|^Script error\.?$/.test(e?.message || e || '');
  const note = e => { const at = new Date().toTimeString().slice(0, 8); log.push(`${at} ${e?.name || 'Error'}: ${e?.message || e}\n${String(e?.stack || '').split('\n').filter(l => /\bat |@/.test(l)).slice(0, 6).join('\n')}`); if (log.length > 10) log.shift(); };

  /** What went wrong lately, for pasting into a message. It never includes what the notes say. */
  async function details() {
    const kept = await self.caches?.keys().catch(() => []) || [];
    return ['Pocket Notes ' + (kept.filter(k => k.startsWith('pocket-notes-')).join(', ') || 'not kept offline'), navigator.userAgent, `${innerWidth} x ${innerHeight}, ${matchMedia('(display-mode:standalone)').matches ? 'installed' : 'in a browser'}`, ...log].join('\n\n');
  }
  async function copy(b) {
    const text = await details();
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; }
    catch { const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.rows = 6; b.replaceWith(t); t.select(); }
  }
  function show(text) {
    box?.remove(); box = document.createElement('div'); box.id = 'fault'; box.setAttribute('role', 'alert');
    const p = document.createElement('p'), row = document.createElement('div'); p.textContent = text;
    for (const [label, act] of [['Copy details', copy], ['Reload', () => location.reload()], ['Close', () => { box.remove(); box = null; }]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => act(b); row.append(b); }
    box.append(p, row); document.body.append(box);
    box.popover = 'manual'; box.showPopover?.();   // above any open dialog
  }
  function fault(e, text) {
    if (fine(e)) return; note(e);
    const key = String(e?.message || e); if (Date.now() - (told.get(key) || -1e9) < 60e3) return; told.set(key, Date.now());
    show(text || 'Something went wrong in Pocket Notes. If it stops working, reload it. The details can help get it fixed.');
  }
  addEventListener('error', e => {
    if (e.target?.nodeName === 'SCRIPT') return fault(new Error('Could not load ' + e.target.src.split('/').pop()), 'Pocket Notes couldn’t start properly. Reload it to try again.');
    if (e.target === self && (!e.filename || e.filename.startsWith(location.origin))) fault(e.error || e.message);
  }, true);
  addEventListener('unhandledrejection', e => fault(e.reason));
  self.pfFault = { fault, note, details, copy };
})();
