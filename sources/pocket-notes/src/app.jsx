// Pocket Notes: puts the screens on the page and starts the app.
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { Alert, Button, IconButton, Paper, SnackbarContent, TextField, Typography } from '@mui/material';
import { DeleteOutlined } from '@mui/icons-material';
import { theme } from './theme.js';
import { ui, useUi } from './ui.js';
import * as app from './core.js';
import NoteList from './NoteList.jsx';
import NotePage from './NotePage.jsx';
import Menu from './Menu.jsx';
import { DIALOGS } from './dialogs.jsx';
import { clock } from './voice.js';

/** Connected to a laptop, or showing a phone's notes. */
function LinkBar() {
  const bar = useUi(u => u.bar); if (!bar) return null;
  return <p id="link" role="status" className={bar.on ? '' : 'off'}><i /><span>{bar.text}</span><Button size="small" onClick={app.unlinked}>{bar.stop}</Button></p>;
}
function Alarm() {
  const text = useUi(u => u.alarm); if (!text) return null;
  return <Alert id="alarm" severity="error" square action={<><Button color="inherit" id="alarmTry" onClick={app.saveAgain}>Try again</Button><Button color="inherit" id="alarmCopy" onClick={app.copyOwed}>Copy my words</Button></>}>{text}</Alert>;
}

/** The computer's page while it waits for a phone. */
function Pair() {
  const p = useUi(u => u.pairing);
  return <main id="pair"><Paper elevation={0} className="card">
    <div id="code" role="img" aria-label="Pairing QR code" dangerouslySetInnerHTML={{ __html: p.svg }} />
    <div><Typography variant="h4" component="h1">Open your phone’s notes here</Typography>
      <ol><li>Open Pocket Notes on your phone.</li><li>Tap the menu, then <b>Connect a laptop</b>.</li><li>Point the phone at this code.</li></ol>
      <p id="pairState" role="status">{p.state}</p>
      <Typography variant="body2" color="textSecondary">Your notes stay on the phone. This page only shows them while the two are connected, and forgets them when you close it.</Typography>
      <p className="chips"><Button id="copy" variant="contained" onClick={() => app.copy(p.code, 'Code copied. Paste it on your phone.')}>Copy code instead</Button><Button id="here" onClick={app.keepHere}>Keep notes on this device</Button></p></div>
  </Paper></main>;
}

function Recording() {
  const r = useUi(u => u.recording); if (!r) return null;
  return <div id="recbar" role="group" aria-label="Recording" className={r.paused ? 'paused' : ''} style={{ '--level': r.level.toFixed(2) }}>
    <i id="recLevel" /><b id="recTime" role="timer">{clock(r.secs)}</b><span id="recNote">{r.paused ? 'Paused' : 'Recording'}</span>
    <IconButton id="recDrop" aria-label="Discard" onClick={app.dropVoice}><DeleteOutlined /></IconButton><Button id="recPause" onClick={app.pauseVoice}>{r.paused ? 'Carry on' : 'Pause'}</Button><Button id="recSave" className="main" variant="contained" onClick={app.saveVoice}>Save</Button>
  </div>;
}

function Toast() {
  const t = useUi(u => u.toast);
  return createPortal(<div id="toast" role="status">{t && <SnackbarContent key={t.text} message={t.text} action={t.label && <Button onClick={t.act}>{t.label}</Button>} />}</div>, document.body);
}

/* The lock sits outside everything else on the page, which is hidden while it shows (see style.css). */
function Lock() {
  const lock = useUi(u => u.lock), home = document.getElementById('lock'), [pin, setPin] = useState(''), box = useRef(null);
  useEffect(() => { home.hidden = !lock.shut; setPin(''); if (lock.shut) home.removeAttribute('aria-hidden'); }, [lock.shut]);
  useEffect(() => { if (lock.shut && lock.pin) box.current?.focus(); }, [lock.pin]);
  if (!lock.shut) return null;
  return createPortal(<div role="dialog" aria-modal="true" aria-labelledby="lockTitle"><img src="icons/icon-192.png" alt="" width="80" height="80" />
    <Typography id="lockTitle" variant="h5" component="h2">Pocket Notes is locked</Typography>
    <Button id="unlock" className="main" variant="contained" onClick={app.askFinger}>Unlock</Button>
    {lock.pin ? <form id="pinForm" onSubmit={e => { e.preventDefault(); const t = pin.trim(); if (t) { setPin(''); app.tryPin(t); } }}><TextField label="Spare PIN" type="password" value={pin} onChange={e => setPin(e.target.value)} inputRef={box} slotProps={{ htmlInput: { id: 'pinIn', inputMode: 'numeric', autoComplete: 'off', maxLength: 12 } }} /><Button type="submit" variant="contained">Open</Button></form>
      : <Button id="usePin" onClick={app.byHand}>Use my spare PIN</Button>}
    <p id="lockNote" role="status">{lock.note}</p></div>, home);
}

function Layers() {
  return useUi(u => u.layers).map(l => { const Kind = l.kind === 'menu' ? Menu : DIALOGS[l.kind]; return <Kind key={l.id} l={l} />; });
}
function App() {
  const view = useUi(u => u.view), open = useUi(u => u.open), cards = useUi(u => u.cards);
  return <ThemeProvider theme={theme}><LinkBar /><Alarm />
    {/* Always there, even while hidden, as the editor lives inside. */}
    <main id="app" hidden={view !== 'app'} className={[cards && 'cards', open && 'open'].filter(Boolean).join(' ')}><NoteList /><NotePage /></main>
    <Recording />{view === 'pair' && <Pair />}<Layers /><Toast /><Lock /></ThemeProvider>;
}

createRoot(document.getElementById('root')).render(<App />);
app.start();
