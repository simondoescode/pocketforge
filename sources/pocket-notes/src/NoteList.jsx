// The list of notes: the search bar, the chips, the notes themselves and the New note button.
import { memo, useEffect, useRef, useState } from 'react';
import { AppBar, ButtonBase, Chip, Fab, IconButton, InputBase, Toolbar, Typography } from '@mui/material';
import { ArchiveOutlined, CheckRounded, ChecklistRounded, CloseRounded, DeleteOutlined, DocumentScannerRounded, EditRounded, GridViewRounded, MenuRounded, MicRounded, NotificationsOutlined, PaletteOutlined, PushPinRounded, TagRounded, UnarchiveOutlined, ViewAgendaOutlined } from '@mui/icons-material';
import { useUi } from './ui.js';
import * as app from './core.js';
import { hitsIn } from './md.js';

const NAMES = { notes: 'Notes', archive: 'Archive', bin: 'Bin' }, HINTS = { notes: 'Search notes', archive: 'Search the archive', bin: 'Search the bin' };

function SearchBar() {
  const find = useUi(u => u.find), cards = useUi(u => u.cards), spot = useUi(u => u.spot);
  return <header className="searchbar">
    <IconButton id="more" aria-label="Menu" onClick={app.mainMenu}><MenuRounded /></IconButton>
    <InputBase type="search" value={find} onChange={e => app.search(e.target.value)} placeholder={HINTS[spot]} sx={{ flex: 1 }} slotProps={{ input: { id: 'find', 'aria-label': HINTS[spot], autoComplete: 'off', enterKeyHint: 'search' } }} />
    <IconButton id="look" aria-label={cards ? 'Show as a list' : 'Show as cards'} onClick={app.look}>{cards ? <ViewAgendaOutlined /> : <GridViewRounded />}</IconButton>
  </header>;
}

/** The bar shown instead while notes are being picked. */
function Picking({ count }) {
  const out = useUi(u => u.spot) === 'archive', b = (what, label, icon) => <IconButton color="inherit" data-all={what} aria-label={label} disabled={!count} onClick={() => app.withPicks(what)}>{icon}</IconButton>;
  return <AppBar id="picks" position="static" color="secondary" elevation={0} component="div" role="toolbar" aria-label="Selected notes"><Toolbar disableGutters sx={{ px: .5, minHeight: 72 }}>
    <IconButton color="inherit" id="unpick" aria-label="Stop selecting" onClick={app.unpick}><CloseRounded /></IconButton>
    <Typography id="picked" role="status" variant="h6" component="b" sx={{ flex: 1, ml: .5, fontSize: count ? 20 : 16 }}>{count ? count + ' selected' : 'Tap notes to select them'}</Typography>
    {b('tag', 'Add a tag', <TagRounded />)}{b('colour', 'Colour', <PaletteOutlined />)}{b('archive', out ? 'Take out of the archive' : 'Archive', out ? <UnarchiveOutlined /> : <ArchiveOutlined />)}{b('bin', 'Move to the bin', <DeleteOutlined />)}
  </Toolbar></AppBar>;
}

const Pill = memo(({ chip: { k, label, n, on } }) => <Chip component="button" type="button" clickable data-only={k} aria-pressed={on} variant={on ? 'filled' : 'outlined'} color={on ? 'secondary' : 'default'} onClick={() => app.flip(k)}
  icon={on ? <CheckRounded /> : k.startsWith('colour:') ? <i className="dot" data-colour={k.slice(7)} /> : undefined} label={<>{label} <small>{n}</small></>} />);
function Chips() {
  const chips = useUi(u => u.chips), box = useRef(null);
  useEffect(() => app.hold(box.current, 'button', b => { if (b.dataset.only[0] === '#') app.editTag(b.dataset.only.slice(1)); }), []);
  return <div id="chips" role="group" aria-label="Show" ref={box} hidden={!chips.length}>{chips.map(c => <Pill key={c.k} chip={c} />)}</div>;
}

/** Text with the words that were searched for marked. */
function Marked({ text, words }) {
  if (!words.length) return text;
  const out = []; let at = 0; for (const [a, b] of hitsIn(text, words)) { out.push(text.slice(at, a), <mark key={a}>{text.slice(a, b)}</mark>); at = b; }
  return [...out, text.slice(at)];
}
/** A picture whose address is still being looked up. Nothing shows until it is there. */
function Thumb({ from, id }) {
  const [src, put] = useState(() => app.pictureNow(id, 'thumb'));
  useEffect(() => { let on = true; from.then(u => { if (on) put(u); }); return () => { on = false; }; }, [from]);
  return src ? <img src={src} alt="" draggable={false} /> : null;
}
const NONE = [];
const Row = memo(({ row: r }) => {
  const { n } = r, pic = r.picture && <Thumb from={r.picture} id={r.pictureId} />;
  return <li><ButtonBase data-id={n.id} data-colour={n.colour || undefined} aria-pressed={r.pressed ?? undefined} aria-current={r.current || undefined} onClick={() => app.tapped(n.id)}>
    {r.cards && pic}
    <div>
      <b>{r.pinned && <PushPinRounded />}<Marked text={r.title} words={r.words} /></b>
      {r.cards && r.part ? <p><Marked text={r.part} words={r.words} /></p> : r.body && <p>{r.body}</p>}
      {r.tags.length > 0 && <small>{r.tags.map(t => '#' + t).join('  ')}</small>}
      <span>{r.bell && <em className={r.due ? 'due' : ''}><NotificationsOutlined />{r.bell}</em>}<Marked text={r.line} words={r.part ? r.words : NONE} /></span>
    </div>
    {!r.cards && pic}
  </ButtonBase></li>;
});

/** The first screen: what this is, and four ways to begin. */
function Welcome({ title }) {
  return <li id="welcome"><img src="icons/icon-192.png" alt="" width="72" height="72" /><Typography variant="h5" component="h2">{title}</Typography><p>Your notes stay on this device. You don’t need an account.</p>
    <div>{[['note', 'Note', EditRounded], ['list', 'Checklist', ChecklistRounded], ['scan', 'Scan', DocumentScannerRounded], ['voice', 'Voice note', MicRounded]].map(([k, label, Icon]) => <ButtonBase key={k} data-start={k} onClick={() => app.begin(k)}><Icon />{label}</ButtonBase>)}</div></li>;
}

function List({ small }) {
  const rows = useUi(u => u.rows), empty = useUi(u => u.empty), welcome = useUi(u => u.welcome), box = useRef(null), was = useRef(0);
  useEffect(() => app.hold(box.current, 'button[data-id]', b => app.held(b.dataset.id)), []);
  // New note shrinks to its picture on the way down the list, and opens out again on the way up.
  const scroll = e => { const l = e.currentTarget, y = l.scrollTop; app.scrolled(l); if (y < 8 || Math.abs(y - was.current) > 12) { small(y > 8 && y > was.current); was.current = y; } };
  return <ul id="list" ref={box} onScroll={scroll}>{rows.map(r => <Row key={r.n.id} row={r} />)}{welcome ? <Welcome title={welcome} /> : empty && <li className="empty">{empty}</li>}</ul>;
}

export default function NoteList() {
  const picks = useUi(u => u.picks), spot = useUi(u => u.spot), near = useUi(u => u.near), stuck = useUi(u => u.stuck), ready = useUi(u => u.ready), [small, setSmall] = useState(false);
  return <section id="side" aria-label="Notes">
    {picks ? <Picking count={picks.size} /> : <SearchBar />}
    <h1 id="where" className={spot === 'notes' ? 'unseen' : ''}>{NAMES[spot]}</h1>
    <Chips />
    {stuck && <p id="stuck" role="alert">{stuck}</p>}
    <p id="near" role="status" hidden={!near}>{near}</p>
    <List small={setSmall} />
    {spot === 'notes' && !picks && !stuck && <Fab id="add" variant="extended" color="primary" className={small ? 'small' : ''} aria-label="New note" disabled={!ready} onClick={() => app.begin('note')}><EditRounded /><span>New note</span></Fab>}
  </section>;
}
