// The Material theme. Dibs looks like a gallery wall: warm paper, ink, and the round stickers that show what has been sold.
import { createTheme } from '@mui/material/styles';

const light = {
  primary: { main: '#146c43', contrastText: '#ffffff' }, secondary: { main: '#d3e8d8', dark: '#c2dcc9', contrastText: '#0d2417' },
  error: { main: '#b3261e' }, warning: { main: '#8a5a00' }, success: { main: '#146c43' }, background: { default: '#f3f1ea', paper: '#fdfcf8' },
  text: { primary: '#1c1b19', secondary: '#57544d' }, divider: '#d5d1c6', action: { active: '#57544d' }
};
const dark = {
  primary: { main: '#7ddba3', contrastText: '#00391f' }, secondary: { main: '#2f4a39', dark: '#3a5a46', contrastText: '#d3e8d8' },
  error: { main: '#ffb4a9' }, warning: { main: '#f0b95a' }, success: { main: '#7ddba3' }, background: { default: '#161512', paper: '#22211d' },
  text: { primary: '#ece9e1', secondary: '#bab5a9' }, divider: '#45423a', action: { active: '#bab5a9' }
};

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'media' }, colorSchemes: { light: { palette: light }, dark: { palette: dark } },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif',
    button: { textTransform: 'none', fontWeight: 600, fontSize: 15 }, h5: { fontSize: 24, fontWeight: 600 }, h6: { fontSize: 20, fontWeight: 600 }, subtitle1: { fontWeight: 600, lineHeight: 1.4 }
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 44, borderRadius: 22, paddingLeft: 18, paddingRight: 18 }, sizeLarge: { minHeight: 56, borderRadius: 28, fontSize: 17 } } },
    MuiIconButton: { styleOverrides: { root: { width: 48, height: 48, flex: 'none' } } },
    MuiChip: { styleOverrides: { root: { height: 40, borderRadius: 10, fontSize: 15 }, label: { paddingLeft: 14, paddingRight: 14 } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiToggleButton: { styleOverrides: { root: { minHeight: 46, textTransform: 'none', fontSize: 15, fontWeight: 600, '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'var(--mui-palette-secondary-main)', color: 'var(--mui-palette-secondary-contrastText)' } } } },
    MuiBottomNavigationAction: { styleOverrides: { root: { maxWidth: 'none' }, label: { fontSize: 13, '&.Mui-selected': { fontSize: 13, fontWeight: 700 } } } }
  }
});
