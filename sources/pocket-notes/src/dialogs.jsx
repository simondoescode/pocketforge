// Every dialog. Each gets its layer, l, with what core.js opened it with (see ui.js).
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button, ButtonBase, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, FormControlLabel, InputBase, List, ListItemButton, ListItemText, MenuItem, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CheckRounded } from '@mui/icons-material';
import { cleared, dismiss, layer, useUi } from './ui.js';
import * as app from './core.js';
import { COLOURS } from './store.js';
import { zoomable } from './pics.js';
import { Sheet } from './Menu.jsx';

const shut = l => { if (!l.hold?.()) dismiss(l.id); };
/** A dialog. With onSubmit it is a form, so that Enter works. */
function Box({ l, id, title, onSubmit, children, ...rest }) {
  const head = title && 'title-' + l.id, form = onSubmit && { component: 'form', noValidate: true, onSubmit: e => { e.preventDefault(); e.stopPropagation(); onSubmit(); } };
  return <Dialog open={l.up} onClose={() => shut(l)} aria-labelledby={head} {...rest} slotProps={{ paper: { id: l.up ? id : undefined, ...form }, transition: { onExited: () => cleared(l.id) } }}>{title && <DialogTitle id={head}>{title}</DialogTitle>}{children}</Dialog>;
}
const Close = ({ l, children = 'Cancel' }) => <Button data-close onClick={() => shut(l)}>{children}</Button>;
const Main = p => <Button className="main" variant="contained" type="submit" {...p} />;
const Gap = () => <span style={{ flex: 1 }} />;
const plain = { autoComplete: 'off', autoCapitalize: 'off', spellCheck: false };

function Ask({ l }) {
  return <Box l={l} id="ask" aria-label="Are you sure?"><DialogContent sx={{ pb: 1 }}><Typography id="askText">{l.text}</Typography></DialogContent><DialogActions><Close l={l} /><Button id="askYes" color="error" onClick={() => { dismiss(l.id); l.act(); }}>{l.yes}</Button></DialogActions></Box>;
}

function Colours({ l }) {
  return <Sheet l={l} id="colours" title="Colour"><div id="swatches">{['', ...COLOURS].map(c => <ButtonBase key={c} aria-pressed={c === l.now} onClick={() => { dismiss(l.id); l.act(c); }}><i data-colour={c || undefined}>{c === l.now && <CheckRounded />}</i>{c ? c[0].toUpperCase() + c.slice(1) : 'None'}</ButtonBase>)}</div></Sheet>;
}

function Chooser({ l }) {
  const [find, setFind] = useState(''), list = app.targets(l.from, find);
  return <Box l={l} id="chooser" title="Add to which note?"><DialogContent sx={{ pb: 0 }}>
    <InputBase className="pill" type="search" fullWidth placeholder="Search notes" value={find} onChange={e => setFind(e.target.value)} slotProps={{ input: { id: 'chooserFind', 'aria-label': 'Search notes', autoComplete: 'off' } }} />
    <List id="chooserList" sx={{ mx: -2, height: 'calc(var(--dvh,1dvh)*44)', overflowY: 'auto' }}>{list.map(n => <ListItemButton key={n.id} component="button" type="button" onClick={() => { dismiss(l.id); l.move(n.id); }}><ListItemText primary={n.title} secondary={n.rest} slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }} /></ListItemButton>)}{!list.length && <Typography sx={{ p: 2 }} color="textSecondary">No other notes match.</Typography>}</List>
  </DialogContent><DialogActions><Close l={l} /></DialogActions></Box>;
}

function Tagger({ l }) {
  const [name, setName] = useState(l.now), [bad, setBad] = useState(''), word = name.trim().replace(/^#/, ''), k = word.toLowerCase();
  const twin = l.now && k !== l.now.toLowerCase() && l.all.find(t => t[0] === k);
  const save = () => { const b = l.check(word); if (b) return setBad(b); dismiss(l.id); l.act(word); };
  return <Box l={l} id="tagger" title={l.title} onSubmit={save}><DialogContent sx={{ pb: 1 }}>
    <TextField label="Tag" value={name} autoFocus onFocus={e => e.target.select()} onChange={e => { setName(e.target.value); setBad(''); }} error={!!bad} helperText={bad || (twin ? `#${twin[1].word} already exists, so the two will become one.` : ' ')} slotProps={{ htmlInput: { id: 'tagName', ...plain }, formHelperText: { id: 'tagNote', role: 'status' } }} />
    <div id="tagIdeas" className="chips">{l.all.slice(0, 12).map(([key, c]) => <Chip key={key} component="button" type="button" clickable variant="outlined" label={'#' + c.word} onClick={() => { setName(c.word); setBad(''); }} />)}</div>
  </DialogContent><DialogActions>{l.drop && <><Button id="untag" color="error" onClick={() => { dismiss(l.id); l.drop(); }}>Remove tag</Button><Gap /></>}<Close l={l} /><Main id="tagSave">{l.yes}</Main></DialogActions></Box>;
}

function Linker({ l }) {
  const [label, setLabel] = useState(l.label), [href, setHref] = useState(l.href), [bad, setBad] = useState('');
  const save = () => { const b = l.save(href, label.trim()); if (b) setBad(b); else dismiss(l.id); };
  return <Box l={l} id="linker" title="Link" onSubmit={save} disableRestoreFocus><DialogContent sx={{ pb: 1 }}>
    {l.named && <TextField label="Words to show" value={label} autoFocus onChange={e => setLabel(e.target.value)} slotProps={{ htmlInput: { id: 'label', autoComplete: 'off' } }} />}
    <TextField label="Address" placeholder="example.com" value={href} autoFocus={!l.named} onChange={e => { setHref(e.target.value); setBad(''); }} error={!!bad} helperText={bad || ' '} slotProps={{ htmlInput: { id: 'href', inputMode: 'url', ...plain }, formHelperText: { id: 'linkNote', role: 'status' } }} />
  </DialogContent><DialogActions>{l.old && <><Button id="unlink" color="error" onClick={() => { dismiss(l.id); l.drop(); }}>Remove link</Button><Gap /></>}<Close l={l} /><Main>Save link</Main></DialogActions></Box>;
}

function Reminder({ l }) {
  const [at, setAt] = useState(l.at), [repeat, setRepeat] = useState(l.repeat), [calendar, setCalendar] = useState(l.calendar), [bad, setBad] = useState('');
  const save = async () => { const b = await app.ring(l.noteId, at, repeat, calendar, () => dismiss(l.id)); if (b) setBad(b); };
  return <Box l={l} id="reminder" title="Remind me" onSubmit={save}><DialogContent sx={{ pb: 1 }}>
    <div id="quick" className="chips">{l.quick.map(([label, t]) => <Chip key={label} component="button" type="button" clickable variant={t === at ? 'filled' : 'outlined'} color={t === at ? 'secondary' : 'default'} label={label} onClick={() => { setAt(t); setBad(''); }} />)}</div>
    <TextField label="When" type="datetime-local" value={at} onChange={e => { setAt(e.target.value); setBad(''); }} error={!!bad} slotProps={{ htmlInput: { id: 'at' }, inputLabel: { shrink: true } }} />
    <TextField label="Repeat" select value={repeat} onChange={e => setRepeat(e.target.value)} slotProps={{ select: { displayEmpty: true, id: 'repeat' }, inputLabel: { shrink: true } }}>{[['', 'Never'], ['day', 'Every day'], ['week', 'Every week'], ['month', 'Every month']].map(([v, t]) => <MenuItem key={v} value={v}>{t}</MenuItem>)}</TextField>
    <FormControlLabel sx={{ mt: 1, alignItems: 'flex-start' }} control={<Checkbox id="calendar" checked={calendar} onChange={e => setCalendar(e.target.checked)} />} label={<ListItemText primary="Add to my calendar too" secondary="So it rings even when this app is closed" />} />
    <DialogContentText id="ringNote" role="status" variant="body2" color={bad ? 'error' : undefined}>{bad || l.help}</DialogContentText>
  </DialogContent><DialogActions>{l.old && <><Button id="unring" color="error" onClick={() => { dismiss(l.id); app.unring(l.noteId); }}>Remove</Button><Gap /></>}<Close l={l} /><Main>Set reminder</Main></DialogActions></Box>;
}

function Locker({ l }) {
  const [pin, setPin] = useState(''), [bad, setBad] = useState('');
  const save = async () => { const b = await app.lockWith(pin.trim()); if (b) setBad(b); else dismiss(l.id); };
  return <Box l={l} id="locker" title="Fingerprint lock" onSubmit={save}><DialogContent sx={{ pb: 1 }}>
    <DialogContentText>Pocket Notes will ask for your fingerprint, or your device’s own screen lock, when it opens and after a minute away.</DialogContentText>
    <TextField label="Choose a spare PIN" placeholder="6 digits or more" value={pin} onChange={e => { setPin(e.target.value); setBad(''); }} error={!!bad} helperText={bad || 'It opens the app if your fingerprint ever stops working. Write it down somewhere safe.'} slotProps={{ htmlInput: { id: 'newPin', inputMode: 'numeric', autoComplete: 'off', maxLength: 12 }, formHelperText: { id: 'lockerNote', role: 'status' } }} />
    <DialogContentText variant="body2" sx={{ mt: 1 }}>The lock covers the app only. Backups in your files, a connected laptop and reminders on your lock screen can still be read.</DialogContentText>
  </DialogContent><DialogActions><Close l={l} /><Main>Turn on</Main></DialogActions></Box>;
}

/** The camera's picture. A part of its own, as what is in a dialog comes onto the page a moment after the dialog does. */
function Camera({ l, say }) {
  const video = useRef(null);
  useEffect(() => app.lookForCode(video.current, say, () => dismiss(l.id)), []);
  return <video ref={video} playsInline muted />;
}
function Connect({ l }) {
  const [note, setNote] = useState(''), [blind, setBlind] = useState(false), [code, setCode] = useState('');
  const typed = e => { e.preventDefault(); if (app.gotCode(code)) dismiss(l.id); else setNote('That isn’t a Pocket Notes code.'); };
  return <Box l={l} id="scan" title="Connect a laptop"><DialogContent sx={{ pb: 1 }}>
    <DialogContentText>On the laptop, open <b id="address">{(location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '')}</b> and scan the code it shows.</DialogContentText>
    {!blind && l.up && <div id="view"><Camera l={l} say={(t, none) => { setNote(t); if (none) setBlind(true); }} /></div>}
    <DialogContentText id="scanNote" role="status" sx={{ my: 1 }}>{note}</DialogContentText>
    <form id="typed" onSubmit={typed}><TextField label="Or paste the code" margin="none" value={code} onChange={e => setCode(e.target.value)} slotProps={{ htmlInput: { id: 'paste', ...plain } }} /><Button type="submit">Connect</Button></form>
  </DialogContent><DialogActions><Close l={l} /></DialogActions></Box>;
}

function Captioner({ l }) {
  const [t, put] = useState(l.now);
  return <Box l={l} id="captioner" title={l.title} onSubmit={() => { dismiss(l.id); l.done(t.trim()); }}><DialogContent sx={{ pb: 1 }}><TextField label={l.title} value={t} autoFocus onChange={e => put(e.target.value)} slotProps={{ htmlInput: { id: 'caption', maxLength: 300, autoComplete: 'off' } }} /></DialogContent><DialogActions><Close l={l} /><Main>Save</Main></DialogActions></Box>;
}

function Stage({ id, caption }) {
  const stage = useRef(null), img = useRef(null), [src, setSrc] = useState('');
  useEffect(() => {
    zoomable(stage.current, img.current); let on = true, big = false;
    app.pictureUrl(id, 'thumb').then(u => { if (on && !big && u) setSrc(u); }); app.pictureUrl(id, 'full').then(u => { if (on && u) { big = true; setSrc(u); } }); return () => { on = false; };
  }, []);
  return <div id="stage" ref={stage}><img ref={img} src={src || undefined} alt={caption || 'Picture'} /></div>;
}
function Viewer({ l }) {
  const [node, setNode] = useState(l.node), { id, caption } = node.attrs;
  const b = (key, label, act) => <Button id={key} onClick={act}>{label}</Button>;
  return <Box l={l} id="viewer" fullScreen aria-label="Picture" className="dark">
    <Stage id={id} caption={caption} />
    {caption && <p id="viewCaption">{caption}</p>}
    <div id="viewBar"><Close l={l}>Close</Close>{b('picText', 'Get text', () => layer('reader', { node, pos: l.pos, gone: l.gone, under: l.id }))}{!!navigator.canShare && b('picShare', 'Share', () => app.picture.share(node))}{b('picSave', 'Save', () => app.picture.save(node))}
      {!l.gone && b('picCaption', 'Caption', () => layer('captioner', { title: 'Caption', now: caption, done: t => { const n = app.picture.name(node, l.pos, t); if (n) setNode(n); } }))}{!l.gone && b('picDrop', 'Delete', () => { dismiss(l.id); app.picture.drop(node, l.pos, 'Picture deleted'); })}</div>
  </Box>;
}

function Reader({ l }) {
  const [words, setWords] = useState(null), [note, setNote] = useState('');
  useEffect(() => { let on = true; app.readPicture(l.node.attrs.id, t => on && setNote(t)).then(t => { if (on && t !== null) { setWords(t); setNote(t ? 'Check it over, as the odd word may be wrong.' : 'No words found in this picture.'); } }); return () => { on = false; }; }, []);
  return <Box l={l} id="reader" title="Text in this picture"><DialogContent sx={{ pb: 1 }}>
    <DialogContentText id="readerNote" role="status">{note}</DialogContentText>
    {words && <TextField multiline minRows={6} maxRows={12} value={words} onChange={e => setWords(e.target.value)} label="Text" slotProps={{ htmlInput: { id: 'readerText' } }} />}
  </DialogContent><DialogActions><Close l={l}>Close</Close>{words && <Button id="readerCopy" onClick={() => app.copy(words, 'Text copied')}>Copy</Button>}{!l.gone && <Main id="readerAdd" type="button" disabled={!words} onClick={() => { dismiss(l.id); dismiss(l.under); app.addWords(l.node, l.pos, words); }}>Add to note</Main>}</DialogActions></Box>;
}

function Scanner({ l }) {
  const box = useRef(null), sheet = useRef(null), pick = useRef(null), session = useRef(null), [s, put] = useState({ step: 'crop', note: '', first: true, count: 0, at: 0 });
  useEffect(() => {
    const go = session.current = l.make({ files: l.files, box: () => box.current, show: x => { const now = () => put(o => ({ ...o, ...x })); if (x.step) flushSync(now); else now(); }, done: pages => { dismiss(l.id); l.done(pages); } });
    l.hold = () => go.back(); return () => go.stop();
  }, []);
  useEffect(() => { if (!l.up) session.current?.stop(); }, [l.up]);
  useEffect(() => { sheet.current?.replaceChildren(...(s.page ? [s.page] : [])); }, [s.page]);
  const act = k => () => session.current[k](), b = (id, label, k, off) => <Button id={id} color="secondary" variant="contained" disabled={off} onClick={act(k)}>{label}</Button>, crop = s.step === 'crop', many = s.count > 1;
  return <Box l={l} id="scanner" fullScreen aria-label="Scan a document" className="dark"><div id="scanning" data-step={s.step} aria-busy={s.busy || undefined}>
    <p id="pageNote" role="status">{s.note}{s.busy && <CircularProgress size={16} color="inherit" sx={{ ml: 1 }} />}</p>
    <div id="cropBox" ref={box} hidden={!crop} /><div id="sheet" ref={sheet} hidden={crop} />
    {crop ? <div className="bar">{b('cropBack', s.first ? 'Cancel' : 'Back', 'leaveCrop')}<Button id="cropUse" variant="contained" onClick={act('use')}>Use this page</Button></div> : <>
      <div className="bar" id="pageTools">{many && <>{b('pageBefore', 'Previous', 'before', !s.at)}{b('pageAfter', 'Next', 'after', s.at === s.count - 1)}{b('pageUp', 'Move earlier', 'up', !s.at)}{b('pageDown', 'Move later', 'down', s.at === s.count - 1)}</>}{b('pageTurn', 'Turn', 'turn')}{b('pageCrop', 'Corners', 'crop')}{b('pageDrop', 'Delete', 'drop')}</div>
      <div className="bar"><ToggleButtonGroup id="looks" exclusive value={s.look} aria-label="Look" onChange={(e, k) => k && session.current.look(k)}>{[['colour', 'Colour'], ['grey', 'Grey'], ['clean', 'Black and white']].map(([k, t]) => <ToggleButton key={k} value={k}>{t}</ToggleButton>)}</ToggleButtonGroup></div>
      <div className="bar"><Button id="pageAdd" color="secondary" variant="contained" onClick={() => pick.current.click()}>Add a page</Button><Button id="pagesDone" variant="contained" onClick={act('save')}>Save</Button></div></>}
    <input ref={pick} type="file" id="pageFile" accept="image/*" capture="environment" hidden onChange={e => { const f = [...e.target.files]; e.target.value = ''; session.current.add(f); }} />
  </div></Box>;
}

export const DIALOGS = { ask: Ask, colours: Colours, chooser: Chooser, tagger: Tagger, linker: Linker, reminder: Reminder, locker: Locker, connect: Connect, captioner: Captioner, viewer: Viewer, reader: Reader, scanner: Scanner };
