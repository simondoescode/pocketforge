// The names worth keeping.
import { useCallback } from 'react';
import { Box, Button, List, Stack, Typography } from '@mui/material';
import { RefreshRounded, ShareRounded, StarBorderRounded } from '@mui/icons-material';
import { gone, live, money, priceOf, recheck, share, starText, stars, useDibs } from './core.js';
import { go } from './routes.js';
import { Row } from './parts.jsx';

export default function Shortlist() {
  useDibs();
  const all = stars(), open = useCallback(name => go('name', { name }), []), can = all.filter(p => !gone(p) && priceOf(p)), lost = all.filter(gone).length;
  if (!all.length) return <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}><StarBorderRounded sx={{ fontSize: 48 }} /><Typography variant="h6" component="h2" sx={{ color: 'text.primary', mt: 1 }}>Nothing saved yet</Typography><Typography sx={{ mb: 2 }}>Tap the star next to a name to keep it here.</Typography><Button variant="contained" onClick={() => go('search')}>Find names</Button></Box>;
  return <>
    <Typography color="textSecondary" sx={{ mb: 1.5 }}>{all.length} name{all.length === 1 ? '' : 's'}{can.length > 0 && `. Keeping ${can.length === 1 ? 'it' : can.length === all.length ? 'them all' : `the ${can.length} you could buy`} costs about ${money(Math.round(can.reduce((a, p) => a + priceOf(p)[1], 0)))} a year`}.{lost > 0 && ` ${lost} can’t be bought.`}</Typography>
    <Stack direction="row" sx={{ gap: 1, mb: 2 }}><Button variant="outlined" startIcon={<RefreshRounded />} loading={live.rechecking} loadingPosition="start" onClick={recheck}>Check again</Button><Button variant="outlined" startIcon={<ShareRounded />} onClick={() => share({ title: 'Names from Dibs', text: starText() }, 'List copied')}>Share list</Button></Stack>
    <List disablePadding id="stars">{all.map(p => <Row key={p.name} p={p} is={p.is} cost={p.cost} premium={p.premium} on open={open} />)}</List>
  </>;
}
