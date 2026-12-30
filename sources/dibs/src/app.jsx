// Dibs: puts the screens on the page and starts the app.
import { createRoot } from 'react-dom/client';
import { useEffect, useRef } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { AppBar, Badge, BottomNavigation, BottomNavigationAction, Box, Button, CssBaseline, Dialog, DialogContent, IconButton, Paper, Snackbar, Toolbar, Typography, useMediaQuery } from '@mui/material';
import { AppsRounded, ArrowBackRounded, CloseRounded, InfoOutlined, LinkRounded, ListAltRounded, SearchRounded, StarBorderRounded, StopRounded } from '@mui/icons-material';
import { theme } from './theme.js';
import { copy, hush, live, patterned, plan, save, search, set, stop, useDibs } from './core.js';
import { back, base, go, linkTo, over, searchRoute, startRoutes } from './routes.js';
import Search from './Search.jsx';
import Results from './Results.jsx';
import Shortlist from './Shortlist.jsx';
import { About, Endings, Name, Similar } from './over.jsx';

const WIDE = '(min-width:900px)', isWide = () => matchMedia(WIDE).matches;
const OVER = { endings: ['Endings', Endings], similar: ['Similar words', Similar], name: ['Name', Name], about: ['About Dibs', About] };
const start = () => { if (search()) { go(isWide() ? 'search' : 'results'); scrollTo(0, 0); } };

const Logo = () => <Typography component="h1" sx={{ flex: 1, fontSize: 30, fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1 }}>Dibs<Box component="i" sx={{ display: 'inline-block', width: 8, height: 8, ml: '2px', borderRadius: '50%', bgcolor: 'error.main' }} /></Typography>;

/** The main button. It stays in reach at the bottom of the search, whatever is above it. */
function Go({ sx }) {
  useDibs();
  const { n, label, why } = plan();
  return <Box sx={sx}>{why && !live.run && <Typography id="why" role="status" variant="body2" color="textSecondary" sx={{ textAlign: 'center', mb: 1 }}>{why}</Typography>}
    {live.run ? <Button id="stop" fullWidth size="large" variant="outlined" color="error" startIcon={<StopRounded />} onClick={stop} sx={{ bgcolor: 'background.paper' }}>Stop</Button>
      : <Button id="go" fullWidth size="large" variant="contained" startIcon={<SearchRounded />} disabled={!n} onClick={start}>{label}</Button>}</Box>;
}

function Tabs({ at }) {
  useDibs();
  return <BottomNavigation component="nav" aria-label="Dibs" showLabels value={at} onChange={(e, v) => { go(v); scrollTo(0, 0); }} sx={{ height: 64, bgcolor: 'transparent' }}>
    <BottomNavigationAction value="search" label="Search" icon={<SearchRounded />} />
    <BottomNavigationAction value="results" label="Results" icon={<Badge color="primary" variant="dot" invisible={!live.run}><ListAltRounded /></Badge>} />
    <BottomNavigationAction value="shortlist" label="Shortlist" icon={<Badge color="primary" badgeContent={save.stars.length}><StarBorderRounded /></Badge>} />
  </BottomNavigation>;
}

function Over({ wide }) {
  const now = over(), last = useRef(now);
  if (now) last.current = now;
  const s = last.current;
  if (!s) return null;
  const [title, Screen] = OVER[s.at], { at, ...rest } = s;
  return <Dialog open={!!now} onClose={back} fullScreen={!wide} fullWidth maxWidth="sm" aria-labelledby="over" slotProps={{ paper: { sx: { bgcolor: 'background.default', ...(wide && { height: 'min(720px, 90vh)' }) } } }}>
    <Toolbar sx={{ gap: 1, pt: 'env(safe-area-inset-top)', px: '8px !important', borderBottom: 1, borderColor: 'divider', flex: 'none' }}><IconButton aria-label={wide ? 'Close' : 'Back'} onClick={back}>{wide ? <CloseRounded /> : <ArrowBackRounded />}</IconButton><Typography id="over" variant="h6" component="h1" sx={{ flex: 1 }}>{title}</Typography>
      {at === 'endings' && save.ends.length > 0 && <Button onClick={() => set({ ends: [] })}>Clear {save.ends.length}</Button>}{(at === 'endings' || at === 'similar') && <Button variant="contained" onClick={back}>Done</Button>}</Toolbar>
    <DialogContent key={at + (rest.name || '')} sx={{ p: 2.5, pb: 'calc(24px + env(safe-area-inset-bottom))' }}><Screen {...rest} /></DialogContent>
  </Dialog>;
}

function Toast({ wide }) {
  const t = live.toast;
  return <Snackbar key={t?.id} open={!!t} autoHideDuration={6000} onClose={(e, why) => { if (why !== 'clickaway') hush(); }} message={t?.text} action={t?.label && <Button color="inherit" onClick={() => { t.act(); hush(); }}>{t.label}</Button>} sx={{ bottom: wide ? 24 : 'calc(150px + env(safe-area-inset-bottom)) !important' }} />;
}

function App() {
  useDibs();
  const wide = useMediaQuery(WIDE, { noSsr: true }), at = base(), both = wide && at !== 'shortlist', page = wide && at === 'results' ? 'search' : at;
  useEffect(() => { document.title = { search: 'Dibs', results: 'Results · Dibs', shortlist: 'Shortlist · Dibs' }[page]; }, [page]);
  return <ThemeProvider theme={theme}><CssBaseline />
    <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: 'background.default', pt: 'env(safe-area-inset-top)', borderBottom: 1, borderColor: 'divider' }}><Toolbar sx={{ maxWidth: 1240, width: 1, mx: 'auto', gap: 0.5 }}><Logo />
      {wide && <><Button startIcon={<SearchRounded />} aria-current={page === 'search' ? 'page' : undefined} variant={page === 'search' ? 'contained' : 'text'} color={page === 'search' ? 'secondary' : 'inherit'} onClick={() => go('search')}>Search</Button><Button id="tolist" startIcon={<StarBorderRounded />} aria-current={page === 'shortlist' ? 'page' : undefined} variant={page === 'shortlist' ? 'contained' : 'text'} color={page === 'shortlist' ? 'secondary' : 'inherit'} onClick={() => go('shortlist')}>Shortlist{save.stars.length > 0 && ` (${save.stars.length})`}</Button></>}
      {page === 'search' && <IconButton aria-label="Copy link to this search" onClick={() => copy(linkTo(searchRoute()), 'Link to this search copied')}><LinkRounded /></IconButton>}
      <IconButton aria-label="About Dibs" onClick={() => go('about')}><InfoOutlined /></IconButton><IconButton aria-label="All apps" component="a" href="../../" edge="end"><AppsRounded /></IconButton></Toolbar></AppBar>
    {both ? <Box component="main" sx={{ maxWidth: 1240, mx: 'auto', px: 3, display: 'grid', gridTemplateColumns: 'minmax(360px, 5fr) 7fr', gap: 4 }}>
      <Box component="section" aria-label="Search" sx={{ position: 'sticky', top: 65, height: 'calc(calc(var(--dvh,1dvh)*100) - 65px)', display: 'flex', flexDirection: 'column' }}><Box sx={{ flex: 1, overflowY: 'auto', py: 3, px: 0.5 }}><Search /></Box><Go sx={{ py: 2 }} /></Box>
      <Box component="section" aria-label="Results" sx={{ py: 2.5, minWidth: 0 }}><Results wide /></Box></Box>
      : <><Box component="main" sx={{ maxWidth: 680, mx: 'auto', px: 2, pt: 2, pb: page === 'shortlist' ? '96px' : '176px' }}>{page === 'search' ? <Search /> : page === 'results' ? <Results /> : <Shortlist />}</Box>
        {!wide && <Paper square elevation={0} sx={{ position: 'fixed', inset: 'auto 0 0', zIndex: 'appBar', borderTop: 1, borderColor: 'divider', pb: 'env(safe-area-inset-bottom)' }}>
          {(page === 'search' || (page === 'results' && (live.run || save.mode === 'four' || patterned()))) && <Go sx={{ maxWidth: 680, mx: 'auto', px: 2, pt: 1.5 }} />}<Tabs at={page} /></Paper>}</>}
    <Over wide={wide} /><Toast wide={wide} />
  </ThemeProvider>;
}

startRoutes(isWide);
createRoot(document.getElementById('root')).render(<App />);
