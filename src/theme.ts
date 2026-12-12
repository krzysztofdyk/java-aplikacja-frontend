import { alpha, createTheme } from '@mui/material/styles';
import { plPL } from '@mui/material/locale';

export const ink = '#0c2630';
const line = '#e1e8e8';

export const theme = createTheme({
  palette: {
    primary: { main: '#0f766e', dark: '#0b5650', light: '#14a396', contrastText: '#fff' },
    secondary: { main: '#b45309' },
    success: { main: '#15803d' },
    error: { main: '#c02b2b' },
    warning: { main: '#b45309' },
    info: { main: '#0369a1' },
    background: { default: '#f3f6f6', paper: '#fff' },
    text: { primary: '#12272f', secondary: '#546a72' },
    divider: line,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Manrope Variable", "Segoe UI", sans-serif',
    h4: { fontWeight: 750, letterSpacing: '-0.02em', fontSize: '1.75rem' },
    h5: { fontWeight: 700, letterSpacing: '-0.015em' },
    h6: { fontWeight: 700, fontSize: '1.05rem' },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiCssBaseline: { styleOverrides: { body: { minHeight: '100vh' } } },
    MuiPaper: { styleOverrides: { outlined: { borderColor: line } } },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { boxShadow: '0 1px 2px rgba(12,38,48,.04), 0 6px 20px rgba(12,38,48,.04)' } },
    },
    MuiCardContent: { styleOverrides: { root: { padding: 24, '&:last-child': { paddingBottom: 24 } } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10, paddingInline: 16 } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: 'small' } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: line, '&:first-of-type': { paddingLeft: 24 }, '&:last-of-type': { paddingRight: 24 } },
        head: { color: '#546a72', fontWeight: 650, fontSize: '.8rem', background: '#f8fafa', whiteSpace: 'nowrap' },
      },
    },
    MuiTableRow: { styleOverrides: { root: { '&:last-child td': { borderBottom: 0 } } } },
    MuiDialog: { defaultProps: { fullWidth: true, maxWidth: 'xs' } },
    MuiDialogActions: { styleOverrides: { root: { padding: '8px 24px 20px' } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiAlert: { styleOverrides: { root: ({ theme: t, ownerState }) => ({
      alignItems: 'center', borderRadius: 10,
      ...(ownerState.variant === 'standard' && { border: `1px solid ${alpha(t.palette[ownerState.severity ?? 'info'].main, 0.25)}` }),
    }) } },
  },
}, plPL);
