// The Material theme: Google's Material 3 colours worked out from the app's blue, #1d5fd1, and rounder shapes.
// The backgrounds (--low, --mid and so on) are in style.css, as the note's own words use them too.
import { createTheme } from '@mui/material/styles';

const FONT = 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif';
const light = { primary: { main: '#0d58ca', contrastText: '#ffffff' }, secondary: { main: '#dce2f9', dark: '#cdd5f0', contrastText: '#151b2c' }, error: { main: '#ba1a1a' }, background: { default: '#faf8ff', paper: '#e8e7ef' }, text: { primary: '#1a1b21', secondary: '#44464f' }, divider: '#c5c6d0', action: { active: '#44464f' } };
const dark = { primary: { main: '#b1c5ff', contrastText: '#002c70' }, secondary: { main: '#404659', dark: '#4e556a', contrastText: '#dce2f9' }, error: { main: '#ffb4ab' }, background: { default: '#121318', paper: '#282a2f' }, text: { primary: '#e2e2e9', secondary: '#c5c6d0' }, divider: '#44464f', action: { active: '#c5c6d0' } };

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'media' }, colorSchemes: { light: { palette: light }, dark: { palette: dark } },
  shape: { borderRadius: 12 },
  typography: { fontFamily: FONT, button: { textTransform: 'none', fontWeight: 500, fontSize: 15 }, h5: { fontSize: 24, lineHeight: '32px' }, h6: { fontWeight: 400, fontSize: 22, lineHeight: '28px' } },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 44, borderRadius: 22, padding: '8px 20px' }, text: { padding: '8px 14px' } } },
    MuiIconButton: { styleOverrides: { root: { width: 48, height: 48, flex: 'none' } } },
    MuiChip: { styleOverrides: { root: { height: 34, borderRadius: 8, fontSize: 14, flex: 'none' }, label: { paddingLeft: 14, paddingRight: 14 } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiDialog: { defaultProps: { fullWidth: true, maxWidth: 'xs' }, styleOverrides: { paper: { borderRadius: 28, margin: 24, width: 'calc(100% - 48px)', '@media (max-height:480px)': { margin: 8, maxHeight: 'calc(100% - 16px)' } }, paperFullScreen: { borderRadius: 0, margin: 0, width: '100%', maxHeight: 'none', '@media (max-height:480px)': { margin: 0, maxHeight: 'none' } } } },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: 24, fontWeight: 400, lineHeight: '32px', padding: '24px 24px 12px' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '12px 14px 20px', flexWrap: 'wrap' } } },
    MuiTextField: { defaultProps: { variant: 'filled', fullWidth: true, margin: 'dense' } },
    MuiInputBase: { styleOverrides: { input: { '&::placeholder': { color: 'var(--soft)', opacity: 1 } } } },
    MuiListItemText: { styleOverrides: { root: { marginTop: 0, marginBottom: 0 } } },
    // Material 3's switch: a track with an outline, and a knob that grows as it is turned on.
    MuiSwitch: { styleOverrides: {
      root: { width: 52, height: 32, padding: 0, flex: 'none', marginLeft: 12 },
      switchBase: { padding: 8, color: 'var(--edge)', '&.Mui-checked': { transform: 'translateX(20px)', color: 'var(--on)', '& .MuiSwitch-thumb': { transform: 'scale(1.5)' }, '& + .MuiSwitch-track': { opacity: 1, backgroundColor: 'var(--blue)', borderColor: 'var(--blue)' } } },
      thumb: { width: 16, height: 16, boxShadow: 'none', transition: 'transform .15s' }, track: { opacity: 1, borderRadius: 16, border: '2px solid var(--edge)', backgroundColor: 'var(--top)', boxSizing: 'border-box' }
    } },
    MuiFilledInput: { styleOverrides: { root: { backgroundColor: 'var(--top)' } } }
  }
});
