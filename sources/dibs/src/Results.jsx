// What the last search found.
import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Divider, LinearProgress, List, ListItemText, ListSubheader, Menu, MenuItem, Stack, Typography } from '@mui/material';
import { SearchRounded, TuneRounded } from '@mui/icons-material';
import { LIMITS, SHOWS, SORTS, live, results, save, set, starred, useDibs, when } from './core.js';
import { go } from './routes.js';
import { Row } from './parts.jsx';

const PAGE = 80;
export default function Results({ wide }) {
  useDibs();
  const [menu, setMenu] = useState(null), [most, setMost] = useState(PAGE), { rows, count, hidden } = results(), open = useCallback(name => go('name', { name }), []);
  useEffect(() => setMost(PAGE), [save.show, save.sort, save.under]);
  if (!live.run && !save.found.length) return <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}><SearchRounded sx={{ fontSize: 48 }} /><Typography variant="h6" component="h2" sx={{ color: 'text.primary', mt: 1 }}>No results yet</Typography><Typography sx={{ mb: 2 }}>Names you check show up here.</Typography>{live.pause && <Alert severity="info" sx={{ textAlign: 'left', mb: 2 }}>{live.pause}</Alert>}{!wide && <Button variant="contained" onClick={() => go('search')}>Start a search</Button>}</Box>;
  const pick = change => { setMenu(null); set(change); };
  const plain = save.sort === 'price' && save.under === 'std', less = hidden > 0 && !live.run;
  const nothing = less ? (save.under === 'std' ? 'Every name here is premium. Longer or odder words cost less.' : 'Nothing under that price.') : save.show === 'free' && count.maybe ? 'None confirmed free. Look under Maybe for names nobody would confirm.' : 'Nothing here. Try more words or other endings.';
  return <>
    <Stack direction="row" sx={{ alignItems: 'center', minHeight: 44 }}>
      <Typography role="status" color="textSecondary" sx={{ flex: 1 }}>{live.run ? `Checked ${live.done} of ${live.total}` : `Checked ${when(save.when)}`}</Typography>
      <Button id="tune" startIcon={<TuneRounded />} aria-haspopup="menu" variant={plain ? 'text' : 'outlined'} onClick={e => setMenu(e.currentTarget)}>Sort and price</Button>
    </Stack>
    <LinearProgress variant="determinate" aria-label="Names checked" value={live.run && live.total ? live.done / live.total * 100 : 0} sx={{ height: 6, borderRadius: 3, visibility: live.run ? 'visible' : 'hidden', mb: 1 }} />
    <Stack direction="row" role="group" aria-label="Show" useFlexGap sx={{ gap: 1, mb: 1.5, flexWrap: 'wrap' }}>{SHOWS.map(([k, say]) => <Chip key={k} label={`${say} ${count[k]}`} aria-pressed={save.show === k} color={save.show === k ? 'primary' : 'default'} variant={save.show === k ? 'filled' : 'outlined'} onClick={() => set({ show: k })} />)}</Stack>
    {live.pause && <Alert severity="info" sx={{ mb: 1.5 }}>{live.pause}</Alert>}
    <List disablePadding id="found">{rows.slice(0, most).map(p => <Row key={p.name} p={p} is={p.is} cost={p.cost} premium={p.premium} on={starred(p.name)} open={open} />)}</List>
    {!rows.length && !live.run && <Typography color="textSecondary" sx={{ py: 3 }}>{nothing}</Typography>}
    {rows.length > most && <Button fullWidth onClick={() => setMost(most + PAGE * 2)}>Show {Math.min(PAGE * 2, rows.length - most)} more</Button>}
    {less && <Button fullWidth id="less" onClick={() => set({ under: '0' })}>{hidden} {save.under === 'std' ? 'premium' : 'over that price'}, hidden. Show {hidden === 1 ? 'it' : 'them'}</Button>}
    <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
      <ListSubheader sx={{ bgcolor: 'transparent' }}>Sort by</ListSubheader>{SORTS.map(([k, say]) => <MenuItem key={k} selected={save.sort === k} onClick={() => pick({ sort: k })}><ListItemText>{say}</ListItemText></MenuItem>)}<Divider />
      <ListSubheader sx={{ bgcolor: 'transparent' }}>Price</ListSubheader>{LIMITS.map(([k, say]) => <MenuItem key={k} selected={save.under === k} onClick={() => pick({ under: k })}><ListItemText>{say}</ListItemText></MenuItem>)}
    </Menu>
  </>;
}
