import { createTheme } from '@mui/material/styles';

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
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
    },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
  },
});
