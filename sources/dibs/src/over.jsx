// Screens that open on top of the others: picking endings, similar words, one name, and about.
import { useEffect, useState } from 'react';
import { Box, Button, Chip, CircularProgress, Link, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Paper, Stack, TextField, Typography } from '@mui/material';
import { LinkRounded, OpenInNewRounded, RefreshRounded, ShareRounded, StarBorderRounded, StarRounded, SwapHorizRounded } from '@mui/icons-material';
import { PRICES, PRICES_ON, SETS, addEnd, five, flipEnd, flipSet, flipWord, gone, list, lookUp, money, priceOf, save, set, share, similar, split, star, starred, useDibs, when, yearly, SAY } from './core.js';
import { go, linkTo } from './routes.js';
import { Head, Mark, Named, Premium } from './parts.jsx';

const wrap = { flexWrap: 'wrap', gap: 1 };
const Pick = ({ on, ...rest }) => <Chip aria-pressed={on} color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'} {...rest} />;

export function Endings() {
  useDibs();
  const [text, setText] = useState(''), [say, setSay] = useState(''), [busy, setBusy] = useState(false);
  const add = async e => { e.preventDefault(); if (busy || !text.trim()) return; setBusy(true); const r = await addEnd(text); setBusy(false); setSay(r.say); if (r.ok) setText(''); };
  const known = SETS.flatMap(s => s[1]), mine = save.extra.filter(e => !known.includes(e)), groups = [...(mine.length ? [['Added by you', mine]] : []), ...SETS];
  return <>
    <Stack component="form" direction="row" onSubmit={add} sx={{ gap: 1, alignItems: 'flex-start' }}><TextField id="more" size="small" label="Another ending" placeholder=".pizza" value={text} onChange={e => setText(e.target.value)} helperText={say} fullWidth slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off', spellCheck: false }, formHelperText: { role: 'status' } }} /><Button type="submit" variant="outlined" loading={busy}>Add</Button></Stack>
    {groups.map(([name, ends]) => { const all = ends.every(e => save.ends.includes(e)); return <Box key={name} component="section" aria-label={name}>
      <Head side={<Button onClick={() => flipSet(ends)} aria-label={`${all ? 'Clear' : 'Pick all'}: ${name}`}>{all ? 'Clear' : 'Pick all'}</Button>}>{name}</Head>
      <Stack direction="row" useFlexGap sx={wrap}>{ends.map(e => <Pick key={e} on={save.ends.includes(e)} onClick={() => flipEnd(e)} label={<>.{e}{PRICES[e] && <Box component="span" sx={{ opacity: .75, fontSize: 13, ml: 0.75 }}>{money(Math.round(PRICES[e][1]))}</Box>}</>} />)}</Stack>
    </Box>; })}
    <Typography variant="body2" color="textSecondary" sx={{ mt: 3 }}>Prices are what an ordinary name costs each year after the first, in US dollars.</Typography>
  </>;
}

export function Similar({ word }) {
  useDibs();
  const mine = [...new Set(list().map(w => w.split('.')[0]))], about = word || mine[mine.length - 1] || '', [got, setGot] = useState(null);
  const tabs = about && !mine.includes(about) ? [about, ...mine] : mine;
  useEffect(() => { let on = true; setGot(null); if (about) similar(about).then(r => on && setGot(r), () => on && setGot('no')); return () => { on = false; }; }, [about]);
  if (!about) return <Typography color="textSecondary">Add a word to your search first.</Typography>;
  return <>
    <Stack direction="row" useFlexGap role="group" aria-label="Find words like" sx={wrap}>{tabs.map(w => <Pick key={w} on={w === about} label={w} onClick={() => go('similar', { word: w })} />)}</Stack>
    <Typography role="status" color="textSecondary" sx={{ my: 2 }}>{got === null ? 'Opening the thesaurus…' : got === 'no' ? 'Couldn’t open the thesaurus. Check your connection and try again.' : got.length ? `Words like “${about}”. Tap one to add it to your search.` : `Nothing like “${about}” in the thesaurus. Try another word.`}</Typography>
    {Array.isArray(got) && <Stack direction="row" useFlexGap id="alike" sx={wrap}>{got.map(w => <Pick key={w} on={list().includes(w)} label={w} onClick={() => flipWord(w)} />)}</Stack>}
  </>;
}

const TELL = {
  free: 'The registry has no record of this name, but Dibs couldn’t get its real price. It may be reserved or premium, so check before you get attached.',
  priced: 'You can register this name now.', premium: 'You can register this name, but the registry charges extra because it’s a sought-after word.',
  held: 'Nobody has registered this name, but it isn’t for sale. The registry has probably kept it back.', maybe: 'Nothing is set up on this name, but nobody confirmed it’s free. It could be owned and unused.',
  taken: 'Someone already owns this name.', unknown: 'The lookup didn’t get an answer. Try again in a minute, or check at a shop.'
};
const SHOPS = [['Vercel', 'https://vercel.com/domains/search?q='], ['Porkbun', 'https://porkbun.com/checkout/search?q='], ['Namecheap', 'https://www.namecheap.com/domains/registration/results/?domain=']];

export function Name({ name }) {
  useDibs();
  const known = [...save.stars, ...save.found].find(p => p.name === name), [got, setGot] = useState(null), [busy, setBusy] = useState(false);
  const p = got?.name === name ? got : known, at = p?.when || save.when;
  const look = async () => { setBusy(true); setGot(await lookUp(split(name))); setBusy(false); };
  useEffect(() => { if (!known) look(); }, [name]);
  if (!p) return <Stack role="status" sx={{ alignItems: 'center', py: 8, gap: 2 }}><CircularProgress /><Typography>Checking {name}…</Typography></Stack>;
  const c = !gone(p) && priceOf(p), usual = PRICES[p.end], on = starred(name);
  return <>
    <Typography variant="h4" component="h2" sx={{ fontWeight: 700, overflowWrap: 'anywhere', letterSpacing: '-.02em' }}><Named p={p} /></Typography>
    <Stack direction="row" role="status" sx={{ alignItems: 'center', gap: 1, my: 1.5 }}><Mark is={p.is} /><Typography sx={{ fontWeight: 600 }}>{SAY[p.is]}</Typography>{p.premium && <Premium />}</Stack>
    <Typography color="textSecondary">{TELL[p.is === 'free' && p.cost ? (p.premium ? 'premium' : 'priced') : p.is]}</Typography>
    {c && <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
      <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, m: 0 }}>{[['First year', c[0]], ['Each year after', c[1]], ['Five years', five(c)]].map(([k, v]) => <div key={k}><Typography component="dt" variant="body2" color="textSecondary">{k}</Typography><Typography component="dd" sx={{ m: 0, fontSize: 19, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{money(v)}</Typography></div>)}</Box>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1.5 }}>{!p.cost ? `The usual price for .${p.end} at Porkbun, in US dollars. This name could cost more.` : 'Vercel’s price for this exact name, in US dollars.' + (!usual ? '' : p.premium ? ` An ordinary .${p.end} is about ${yearly(usual)}.` : ` Porkbun usually charges ${yearly(usual)}.`)}</Typography>
    </Paper>}
    <Button id="keep" fullWidth size="large" variant={on ? 'outlined' : 'contained'} startIcon={on ? <StarRounded /> : <StarBorderRounded />} onClick={() => star({ ...p, when: at })} sx={{ mt: 2 }}>{on ? 'On your shortlist' : 'Add to shortlist'}</Button>
    {!gone(p) && <><Head>See it at a shop</Head><Paper variant="outlined"><List disablePadding>{SHOPS.map(([shop, url]) => <ListItem key={shop} disablePadding><ListItemButton component="a" href={url + name} target="_blank" rel="noopener noreferrer" sx={{ minHeight: 52 }}><ListItemText primary={shop} /><OpenInNewRounded color="action" fontSize="small" /></ListItemButton></ListItem>)}</List></Paper></>}
    <List sx={{ mt: 1, mx: -2 }}>
      {[[SwapHorizRounded, `Try “${p.word}” with other endings`, () => { set({ words: p.word, mode: 'mine' }); go('search'); go('endings'); }], [RefreshRounded, busy ? 'Checking…' : 'Check again', look, at ? `Last checked ${when(at)}` : ''], [navigator.share ? ShareRounded : LinkRounded, navigator.share ? 'Share this name' : 'Copy link to this name', () => share({ title: name, url: linkTo('#/name/' + name) }, 'Link copied')]].map(([Icon, say, act, small]) => <ListItemButton key={say} disabled={busy && act === look} onClick={act} sx={{ minHeight: 56 }}><ListItemIcon sx={{ minWidth: 44 }}><Icon /></ListItemIcon><ListItemText primary={say} secondary={small} /></ListItemButton>)}
    </List>
  </>;
}

export function About() {
  const bits = [
    ['Free, taken or maybe', 'Free means a shop would sell it now, or the registry has no record of it. Not for sale means nobody owns it but it can’t be bought. Maybe means nothing is set up on the name, but nobody confirmed it’s free.'],
    ['Prices', `Prices are Vercel’s for each exact name, in US dollars before tax. Other shops may charge a little more or less. A price with ~ in front is only the usual one for that ending, from Porkbun on ${PRICES_ON}.`],
    ['Premium names', 'Registries charge much more for short and popular words, often every year. Dibs hides these until you ask for them.'],
    ['Your privacy', 'The names you check are sent to Vercel, to Google’s DNS service and to the registry for each ending. Your words, results and shortlist stay on this device.'],
    ['Similar words', 'These come from WordNet and the Moby Thesaurus, and work offline.']
  ];
  return <>{bits.map(([h, t]) => <Box key={h} component="section" sx={{ mb: 2.5 }}><Typography variant="subtitle1" component="h2">{h}</Typography><Typography color="textSecondary">{t}</Typography></Box>)}<Link href="WORDS-LICENCE.txt">Word list credits</Link></>;
}
