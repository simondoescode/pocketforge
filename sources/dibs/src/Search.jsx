// The first screen: what to look for.
import { useRef } from 'react';
import { Box, Button, Card, CardActionArea, Chip, FormControlLabel, InputBase, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { AddRounded, AutoAwesomeRounded, ChevronRightRounded } from '@mui/icons-material';
import { PACKS, addWords, clearWords, list, save, set, shape, terms, useDibs } from './core.js';
import { go } from './routes.js';
import { Head } from './parts.jsx';

const KINDS = { made: 'Invented words you can say, like bova or zeek. The best chance of a cheap one.', real: 'Words from the dictionary. Most are taken or premium.', any: 'Any four letters, like xqof.' };

// Shows each pattern with the word being typed, so it teaches itself. Tapping one uses it.
function Patterns() {
  const all = terms(), last = list().at(-1)?.split('.')[0], before = all.length > 1 && !all.at(-1).includes('+') ? all.at(-2).replace(/\*/g, '') : '';
  const word = last || 'apple', kinds = [['after', word + '*', 'starts with'], ['before', '*' + word, 'ends with'], ['both', (last && before ? before : last ? 'other' : 'apple') + '+' + (last || 'pay'), 'both words']];
  return <Stack direction="row" useFlexGap role="group" aria-label="Patterns" sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 1, mt: 1.5 }}>{kinds.map(([k, example, say]) => <Stack key={k} direction="row" sx={{ alignItems: 'center', gap: 1 }}><Chip variant="outlined" disabled={!last || (k === 'both' && !before)} onClick={() => shape(k)} label={example} aria-label={`${say}: ${example}`} sx={{ fontFamily: 'ui-monospace, "Roboto Mono", monospace', maxWidth: 190, '&.Mui-disabled': { opacity: .7 } }} /><Typography variant="body2" color="textSecondary">{say}</Typography></Stack>)}</Stack>;
}

function Words() {
  return <>
    <Head side={save.words && <Button onClick={clearWords}>Clear</Button>}><label htmlFor="words">Words</label></Head>
    <TextField id="words" multiline minRows={2} maxRows={7} fullWidth value={save.words} onChange={e => set({ words: e.target.value })} placeholder="tinker faff magpie" helperText="Put a space between words. Add an ending, like faff.fun, to check just that name."
      slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off', spellCheck: false }, input: { sx: { fontSize: 19, bgcolor: 'background.paper' } }, formHelperText: { sx: { mx: 0, fontSize: 14 } } }} />
    <Patterns />
    <Button variant="outlined" startIcon={<AutoAwesomeRounded />} disabled={!list().length} onClick={() => go('similar', { word: '' })} sx={{ mt: 2 }}>Similar words</Button>
    {!save.words.trim() && <><Typography variant="body2" color="textSecondary" sx={{ mt: 2, mb: 1 }}>Stuck? Start with a pack.</Typography>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1 }}>{PACKS.map(([name, words]) => <Chip key={name} variant="outlined" icon={<AddRounded />} label={name} onClick={() => addWords(words)} />)}</Stack></>}
  </>;
}

function Four() {
  const boxes = useRef([]);
  const type = (i, text) => {
    const c = text.toLowerCase().replace(/[^a-z]/g, '').slice(-1);
    set({ at: save.at.map((x, k) => k === i ? c : x) });
    if (c) boxes.current[i + 1]?.focus();
  };
  return <>
    <ToggleButtonGroup exclusive fullWidth value={save.kind} onChange={(e, v) => v && set({ kind: v })} aria-label="Kind of word" sx={{ mt: 2 }}>
      <ToggleButton value="made">Made up</ToggleButton><ToggleButton value="real">Real words</ToggleButton><ToggleButton value="any">Any letters</ToggleButton>
    </ToggleButtonGroup>
    <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>{KINDS[save.kind]}</Typography>
    <Head id="letters" side={save.at.some(Boolean) && <Button onClick={() => set({ at: ['', '', '', ''] })}>Clear</Button>}>Letters you want</Head>
    <Stack direction="row" role="group" aria-labelledby="letters" sx={{ gap: 1 }}>{save.at.map((c, i) => <InputBase key={i} value={c} placeholder="?" inputRef={el => { boxes.current[i] = el; }} onChange={e => type(i, e.target.value)} onFocus={e => e.target.select()}
      onKeyDown={e => { if (e.key === 'Backspace' && !c && i) { e.preventDefault(); boxes.current[i - 1].focus(); } }}
      inputProps={{ 'aria-label': `Letter ${i + 1}, empty for any`, autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off', spellCheck: false }}
      sx={{ width: 64, height: 64, border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper', fontSize: 28, fontWeight: 700, '& input': { textAlign: 'center' }, '&.Mui-focused': { outline: '2px solid', outlineColor: 'primary.main' } }} />)}</Stack>
    <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>Leave a box empty for any letter.</Typography>
  </>;
}

export default function Search() {
  useDibs();
  const n = save.ends.length, first = save.ends.slice(0, 7);
  return <>
    <ToggleButtonGroup exclusive fullWidth value={save.mode} onChange={(e, v) => v && set({ mode: v })} aria-label="What to look for"><ToggleButton value="mine">My words</ToggleButton><ToggleButton value="four">Four letters</ToggleButton></ToggleButtonGroup>
    {save.mode === 'four' ? <Four /> : <Words />}
    <Head>Endings</Head>
    <Card variant="outlined"><CardActionArea id="toends" onClick={() => go('endings')} sx={{ display: 'flex', alignItems: 'center', p: 2, gap: 1, minHeight: 64 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 600, fontSize: 17, overflowWrap: 'anywhere' }}>{n ? first.map(e => '.' + e).join('  ') + (n > first.length ? `  and ${n - first.length} more` : '') : 'None picked'}</Typography><Typography variant="body2" color="textSecondary">{n ? 'Tap to change' : 'Tap to pick some'}</Typography></Box><ChevronRightRounded color="action" />
    </CardActionArea></Card>
    <FormControlLabel control={<Switch checked={save.match} onChange={e => set({ match: e.target.checked })} />} label={<>Same first letter only<Typography variant="body2" color="textSecondary">lolly.link, but not lolly.page</Typography></>} labelPlacement="start" sx={{ display: 'flex', justifyContent: 'space-between', m: 0, mt: 2, minHeight: 56 }} />
  </>;
}
