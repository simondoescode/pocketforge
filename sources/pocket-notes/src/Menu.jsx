// Menus: a side bar on the left, a sheet at the bottom on a phone, and a box in the middle on a computer.
import { useState } from 'react';
import { Dialog, List, ListItemButton, ListItemIcon, ListItemText, SwipeableDrawer, Switch, Typography } from '@mui/material';
import { Archive, ArchiveOutlined, BlockRounded, CheckBoxOutlined, CloseRounded, ContentCopyRounded, Delete, DeleteOutlined, DocumentScannerRounded, DownloadRounded, FingerprintRounded, FolderOutlined, BugReportOutlined, ImageOutlined, LaptopMacRounded, LibraryAddOutlined, Lightbulb, LightbulbOutlined, LinkOffRounded, LinkRounded, LogoutRounded, LowPriorityRounded, NoteAddOutlined, OpenInNewRounded, EditRounded, PaletteOutlined, PhotoCameraOutlined, PictureAsPdfOutlined, RefreshRounded, RemoveDoneRounded, SellOutlined, SettingsOutlined, ShareRounded, ShieldOutlined, SmartDisplayOutlined, UnarchiveOutlined, UploadRounded } from '@mui/icons-material';
import { cleared, dismiss, useUi } from './ui.js';

// Each entry's icon, by its label (without any ": on" at the end).
const ICONS = {
  Notes: LightbulbOutlined, Archive: ArchiveOutlined, Bin: DeleteOutlined, Tags: SellOutlined, 'Select notes': CheckBoxOutlined, 'Connect a laptop': LaptopMacRounded, 'Disconnect laptop': LinkOffRounded, Disconnect: LinkOffRounded, 'Copy link to this list': LinkRounded, Settings: SettingsOutlined, 'Exit app': LogoutRounded,
  'Reload Pocket Notes': RefreshRounded, 'Copy details of the problem': BugReportOutlined, 'Copy details for a problem report': BugReportOutlined,
  Backups: ShieldOutlined, 'Back up notes': DownloadRounded, 'Fingerprint lock': FingerprintRounded, 'Read text in pictures': DocumentScannerRounded, 'YouTube previews': SmartDisplayOutlined, 'Open another device’s notes': LaptopMacRounded,
  'Back up now': RefreshRounded, 'Carry on backing up': RefreshRounded, 'Try again': RefreshRounded, 'Back up by itself': FolderOutlined, 'Change folder': FolderOutlined, 'Stop automatic backups': BlockRounded, 'Save a backup file': DownloadRounded, 'Restore from a folder': UploadRounded, 'Restore from a file': UploadRounded, 'Storage is protected': ShieldOutlined, 'Protect storage': ShieldOutlined,
  Colour: PaletteOutlined, 'Move ticked items to the bottom': LowPriorityRounded, 'Untick all': RemoveDoneRounded, 'Delete ticked items': CloseRounded, 'Share pictures as a PDF': PictureAsPdfOutlined, Share: ShareRounded, 'Copy the words': ContentCopyRounded, 'Copy link to this note': LinkRounded, Duplicate: LibraryAddOutlined, 'Add to another note': NoteAddOutlined, 'Take out of the archive': UnarchiveOutlined, 'Move to the bin': DeleteOutlined,
  'Take a photo': PhotoCameraOutlined, 'Scan a document': DocumentScannerRounded, 'Choose pictures': ImageOutlined, 'Save to this device': DownloadRounded, Name: EditRounded, 'Open link': OpenInNewRounded, 'Copy address': ContentCopyRounded, 'Change title or address': EditRounded, 'Show as a plain link': LinkRounded, Delete: DeleteOutlined, Remove: DeleteOutlined
};
const HERE = { Notes: Lightbulb, Archive, Bin: Delete };   // filled in for the place you are in

function Item({ l, item: [name, words, act, more = {}] }) {
  const [label, state] = name.split(': '), flips = state === 'on' || state === 'off', Icon = (more.here && HERE[label]) || ICONS[label];
  const tap = () => { if (!flips || label === 'Fingerprint lock') dismiss(l.id); act(); };
  return <ListItemButton component="button" type="button" className={[more.line && 'line', more.last && 'last'].filter(Boolean).join(' ')} selected={!!more.here} aria-current={more.here ? 'page' : undefined} role={flips ? 'switch' : undefined} aria-checked={flips ? state === 'on' : undefined} onClick={tap}>
    {Icon && <ListItemIcon><Icon /></ListItemIcon>}
    <ListItemText primary={<>{label}{flips ? <i hidden>: {state}</i> : state && ': ' + state}</>} secondary={words || null} slotProps={{ secondary: { component: 'small' } }} />
    {more.count > 0 && <Typography component="i" className="count">{more.count}</Typography>}
    {flips && <Switch checked={state === 'on'} disableRipple tabIndex={-1} component="span" slotProps={{ input: { tabIndex: -1, 'aria-hidden': true, readOnly: true } }} />}
  </ListItemButton>;
}

/** Something that comes up from the bottom of a phone, where it can be pulled down again, or sits in the middle of a bigger screen. */
export function Sheet({ l, id, title, children }) {
  const wide = useUi(u => u.wide), close = () => dismiss(l.id), [mid] = useState(wide), head = 'title-' + l.id, done = { onExited: () => cleared(l.id) };
  const paper = { id: l.up ? id : undefined, role: 'dialog', 'aria-modal': true, 'aria-labelledby': head }, top = <Typography id={head} variant="h5" component="h2" noWrap sx={{ px: 3, pb: 1 }}>{title}</Typography>;
  if (mid) return <Dialog open={l.up} onClose={close} slotProps={{ paper: { ...paper, role: undefined, className: 'sheet' }, transition: done }} aria-labelledby={head}><div style={{ height: 20, flex: 'none' }} />{top}{children}</Dialog>;
  return <SwipeableDrawer anchor="bottom" open={l.up} onOpen={() => {}} onClose={close} disableSwipeToOpen disableDiscovery slotProps={{ paper: { ...paper, className: 'sheet low' }, transition: done }}><span className="grip" />{top}{children}</SwipeableDrawer>;
}

export default function Menu({ l }) {
  useUi(u => u.beat); useUi(u => u.cards);
  const items = l.build(), list = <List disablePadding className="items">{items.map(i => <Item key={i[0].split(': ')[0]} l={l} item={i} />)}</List>;
  if (!l.side) return <Sheet l={l} id="menu" title={l.title}>{list}</Sheet>;
  return <SwipeableDrawer anchor="left" open={l.up} onOpen={() => {}} onClose={() => dismiss(l.id)} disableSwipeToOpen disableDiscovery slotProps={{ paper: { id: l.up ? 'menu' : undefined, className: 'side', role: 'dialog', 'aria-modal': true, 'aria-label': l.title }, transition: { onExited: () => cleared(l.id) } }}>
    <Typography variant="h6" component="h2" sx={{ px: 2, pt: 1, pb: 1.5 }}>{l.title}</Typography>{list}
  </SwipeableDrawer>;
}
