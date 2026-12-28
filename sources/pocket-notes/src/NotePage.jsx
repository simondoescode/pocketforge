// One note: the bar at the top, the formatting buttons and the editor.
import { useLayoutEffect, useRef } from 'react';
import { Button, Chip, IconButton, ToggleButton, Typography } from '@mui/material';
import { ArrowBackRounded, ChecklistRounded, CloseRounded, CodeRounded, DataObjectRounded, FormatBoldRounded, FormatIndentDecreaseRounded, FormatIndentIncreaseRounded, FormatItalicRounded, FormatListBulletedRounded, FormatListNumberedRounded, FormatQuoteRounded, FormatStrikethroughRounded, HorizontalRuleRounded, ImageOutlined, KeyboardArrowDownRounded, KeyboardArrowUpRounded, LinkRounded, MicNoneRounded, MoreVertRounded, NotificationsOutlined, NotificationsRounded, PushPinOutlined, PushPinRounded, RedoRounded, TagRounded, UndoRounded } from '@mui/icons-material';
import { set, useUi } from './ui.js';
import * as app from './core.js';

const Letters = ({ children }) => <span className="letters">{children}</span>;
// The seven used most, and the rest, which sit behind Aa where there isn't room for them all.
const TOOLS = [['task', 'Checklist', ChecklistRounded], ['picture', 'Picture', ImageOutlined], ['mic', 'Voice note', MicNoneRounded], ['tag', 'Tag', TagRounded], ['bold', 'Bold', FormatBoldRounded], ['ul', 'Bullet list', FormatListBulletedRounded], ['link', 'Link', LinkRounded]];
const EXTRA = [['h1', 'H1, heading', () => <Letters>H1</Letters>], ['h2', 'H2, smaller heading', () => <Letters>H2</Letters>], ['italic', 'Italic', FormatItalicRounded], ['strike', 'Strikethrough', FormatStrikethroughRounded], ['ol', 'Numbered list', FormatListNumberedRounded], ['outdent', 'Move item out', FormatIndentDecreaseRounded], ['indent', 'Move item in', FormatIndentIncreaseRounded], ['quote', 'Quote', FormatQuoteRounded], ['code', 'Code', CodeRounded], ['pre', 'Code block', DataObjectRounded], ['rule', 'Dividing line', HorizontalRuleRounded]];
const stay = e => e.preventDefault();   // keep the cursor, and the phone's keyboard, where they are

function Tool({ k, label, Icon }) {
  const on = useUi(u => u.tools[k]?.on), off = useUi(u => !!u.tools[k]?.off), rest = { 'data-tool': k, 'aria-label': label, title: label, disabled: off, onMouseDown: stay, onClick: () => app.useTool(k) };
  return on === undefined ? <IconButton {...rest}><Icon /></IconButton> : <ToggleButton value={k} selected={on} color="secondary" {...rest}><Icon /></ToggleButton>;
}
const row = list => list.map(([k, label, Icon]) => <Tool key={k} k={k} label={label} Icon={Icon} />);
function Extra() { return <div id="extra" role="toolbar" aria-label="More formatting">{row(EXTRA)}</div>; }
/* A wide screen shows every button in one row. A phone on its side has them in the top bar, to leave room to write. */
function Tools({ wide }) {
  const more = useUi(u => u.more);
  return <div id="tools" role="toolbar" aria-label="Formatting">{row(TOOLS)}
    {wide ? <><i /><Extra /></> : <ToggleButton id="aa" value="aa" selected={more} color="secondary" aria-label="Aa, more formatting" aria-expanded={more} aria-pressed={undefined} aria-controls="extra" onMouseDown={stay} onClick={() => set({ more: !more })}><Letters>Aa</Letters></ToggleButton>}
  </div>;
}

function Top({ note, children }) {
  const saved = useUi(u => u.saved), off = note.blank;
  const step = (k, label, Icon) => <Step k={k} label={label} Icon={Icon} />;
  return <header>
    <IconButton id="back" aria-label="Back to the list" onClick={app.closeNote}><ArrowBackRounded /></IconButton>
    <span id="saved" className={saved.bad ? 'bad' : ''}>{saved.text}</span>
    {!note.gone && <>{step('undo', 'Undo', UndoRounded)}{step('redo', 'Redo', RedoRounded)}{children}
      <IconButton id="bell" aria-label="Reminder" aria-pressed={!!note.remind} disabled={off} color={note.remind ? 'primary' : 'default'} onClick={app.remindMe}>{note.remind ? <NotificationsRounded /> : <NotificationsOutlined />}</IconButton>
      <IconButton id="pin" aria-label="Pin to the top" aria-pressed={note.pinned} color={note.pinned ? 'primary' : 'default'} onClick={app.pin}>{note.pinned ? <PushPinRounded /> : <PushPinOutlined />}</IconButton>
      <IconButton id="do" aria-label="More for this note" disabled={off} onClick={app.noteMenu}><MoreVertRounded /></IconButton></>}
  </header>;
}
function Step({ k, label, Icon }) { const off = useUi(u => !!u.tools[k]?.off); return <IconButton data-tool={k} aria-label={label} disabled={off} onMouseDown={stay} onClick={() => app.useTool(k)}><Icon /></IconButton>; }

function Tags() {
  const ideas = useUi(u => u.ideas); if (!ideas.length) return null;
  return <div id="tagbar" role="group" aria-label="Your tags">{ideas.map(w => <Chip key={w} component="button" type="button" clickable variant="outlined" label={'#' + w} onMouseDown={stay} onClick={() => app.editor.setTag(w)} />)}</div>;
}
function LinkBar() {
  const link = useUi(u => u.link); if (!link) return null;
  return <p id="linkbar"><a href={link.href} target="_blank" rel="noopener noreferrer">{'Open ' + link.href.replace(/^(https?:\/\/|mailto:|tel:)/i, '')}</a>{link.alone && <Button id="carded" onMouseDown={stay} onClick={() => app.editor.asCard()}>Show as card</Button>}<Button id="relink" onMouseDown={stay} onClick={() => app.editLink()}>Edit link</Button></p>;
}
/** Steps through the words that were searched for. */
function Finder() {
  const f = useUi(u => u.finder); if (!f) return null;
  const b = (id, label, Icon, act, off) => <IconButton id={id} aria-label={label} disabled={off} onMouseDown={stay} onClick={act}><Icon /></IconButton>;
  return <div id="finder" role="group" aria-label="Words found"><span role="status">{f.count ? `${f.at + 1} of ${f.count} found` : ''}</span>{b('findUp', 'Previous', KeyboardArrowUpRounded, () => app.mark(undefined, f.at - 1), f.count < 2)}{b('findDown', 'Next', KeyboardArrowDownRounded, () => app.mark(undefined, f.at + 1), f.count < 2)}{b('findOff', 'Stop marking', CloseRounded, () => app.mark([]))}</div>;
}

const NOTHING = { gone: false, blank: true, pinned: false, remind: '', colour: '' };
export default function NotePage() {
  const open = useUi(u => u.note), wide = useUi(u => u.wide), low = useUi(u => u.low), more = useUi(u => u.more), box = useRef(null), note = open || NOTHING;
  // The editor is made once, and only ever moved into place here.
  useLayoutEffect(() => { box.current.append(app.text); }, []);
  const tools = !note.gone && <Tools wide={wide} />, extra = !note.gone && !wide && more && <Extra />;
  return <section id="page" aria-label="Note" className={open ? 'open' : ''} data-colour={note.colour || undefined}>
    <Top note={note}>{low && tools}</Top>
    {!low && tools}{extra}
    <Tags />
    {note.remind && <Chip id="ringing" component="button" type="button" clickable className={note.due ? 'due' : ''} color={note.due ? 'error' : 'secondary'} icon={<NotificationsRounded />} label={note.remind} onClick={app.remindMe} />}
    <LinkBar /><Finder />
    <div id="paper" ref={box} />
    {note.gone && <footer id="binned"><Button id="undelete" variant="contained" onClick={app.undelete}>Put back</Button><Button id="purge" color="error" onClick={app.purge}>Delete for good</Button></footer>}
    <Typography id="none" color="textSecondary">Pick a note, or start a new one.</Typography>
  </section>;
}
