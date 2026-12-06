import { createTheme } from '@mui/material/styles';

/** Phones and tablets: give every control a 44px tap area (Apple HIG / WCAG 2.5.5). */
const TOUCH = '@media (pointer: coarse)';

/** Dashboard theme. Light/dark follows the system until the user picks one (menu in the top bar). */
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#6d28d9' },
        secondary: { main: '#db2777' },
        background: { default: '#f7f7fb', paper: '#ffffff' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#a78bfa' },
        secondary: { main: '#f472b6' },
        background: { default: '#0d0d14', paper: '#16161f' },
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { [TOUCH]: { minHeight: 44 } } },
    },
    MuiIconButton: {
      styleOverrides: { root: { [TOUCH]: { minWidth: 44, minHeight: 44 } } },
    },
    MuiToggleButton: {
      styleOverrides: { root: { [TOUCH]: { minHeight: 44, minWidth: 44 } } },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
    },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
  },
});
