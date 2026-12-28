// Pieces that more than one screen uses.
import { memo } from 'react';
import { Box, Chip, IconButton, ListItem, ListItemButton, Typography } from '@mui/material';
import { BlockRounded, CheckCircleRounded, CircleRounded, HelpOutlineRounded, StarBorderRounded, StarRounded } from '@mui/icons-material';
import { SAY, gone, money, priceOf, star } from './core.js';

// Each answer has its own shape as well as its own colour.
const MARKS = { free: [CheckCircleRounded, 'success.main'], taken: [CircleRounded, 'error.main'], held: [BlockRounded, 'error.main'], maybe: [HelpOutlineRounded, 'warning.main'], unknown: [HelpOutlineRounded, 'text.secondary'] };
export function Mark({ is, ...rest }) { const [Icon, color] = MARKS[is] || MARKS.unknown; return <Icon aria-hidden sx={{ color, flex: 'none' }} {...rest} />; }
export const Named = ({ p }) => <>{p.word}<Box component="span" sx={{ color: gone(p) ? 'inherit' : 'primary.main' }}>.{p.end}</Box></>;
export const Premium = () => <Chip component="span" size="small" label="Premium" sx={{ height: 22, borderRadius: 1.5 / 2, fontSize: 12, fontWeight: 700, bgcolor: 'warning.main', color: 'background.paper', '& .MuiChip-label': { px: 1 } }} />;
export const Head = ({ children, id, side }) => <Box sx={{ display: 'flex', alignItems: 'center', minHeight: 44, mt: 2, gap: 1 }}><Typography variant="subtitle1" component="h2" id={id} sx={{ flex: 1 }}>{children}</Typography>{side}</Box>;
export function StarButton({ p, on, ...rest }) {
  return <IconButton aria-label={(on ? 'Remove from' : 'Add to') + ' shortlist: ' + p.name} aria-pressed={on} onClick={() => star(p)} {...rest}>{on ? <StarRounded sx={{ color: 'warning.main' }} /> : <StarBorderRounded />}</IconButton>;
}
/** One name in a list. The cost of keeping it is on the right, as that is what adds up. */
export const Row = memo(function Row({ p, is, cost, premium, on, open }) {
  const c = !gone(p) && priceOf(p), off = c && c[0] !== c[1];
  return <ListItem disablePadding data-name={p.name} data-is={is} secondaryAction={<StarButton p={p} on={on} edge="end" />} sx={{ bgcolor: 'background.paper', borderRadius: 1, mb: 0.75, contentVisibility: 'auto', containIntrinsicSize: 'auto 68px', '& .MuiListItemSecondaryAction-root': { right: 14 } }}>
    <ListItemButton onClick={() => open(p.name)} sx={{ borderRadius: 1, minHeight: 68, gap: 1.75, pl: 1.75, '&&': { pr: 8 } }}>
      <Mark is={is} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 18, fontWeight: gone(p) ? 400 : 600, lineHeight: 1.3, overflowWrap: 'anywhere', color: gone(p) ? 'text.secondary' : 'text.primary' }}><Named p={p} /></Typography>
        <Typography variant="body2" component="div" color="textSecondary" sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>{premium && <Premium />}{is === 'free' && cost ? !premium && 'Free' : SAY[is]}</Typography>
      </Box>
      {c && <Box sx={{ textAlign: 'right', flex: 'none' }}>
        <Typography sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{cost ? '' : '~'}{money(c[1])}<Typography component="span" variant="body2" color="textSecondary">/yr</Typography></Typography>
        {off && <Typography variant="body2" color="textSecondary">{money(c[0])} first year</Typography>}
      </Box>}
    </ListItemButton>
  </ListItem>;
});
