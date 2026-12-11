import { createTheme, type ThemeOptions } from '@mui/material/styles';
import { ACCENTS, SHIPPED, type DesignConfig, FONTS, NEUTRALS } from './design/options';

/** Phones and tablets: give every control a 44px tap area (Apple HIG / WCAG 2.5.5). */
const TOUCH = '@media (pointer: coarse)';

const v = (name: string) => `var(--mui-palette-${name})`;
/** A palette colour at some opacity, through MUI's "r g b" channel variables. */
const rgba = (name: string, alpha: number) => `rgba(var(--mui-palette-${name}Channel) / ${alpha})`;

function palette(c: DesignConfig, scheme: 'light' | 'dark') {
  const a = ACCENTS[c.accent][scheme];
  const n = NEUTRALS[c.neutral][scheme];
  const n2 = n as { text?: string; secondary?: string; divider?: string };
  return {
    primary: { main: a.primary },
    secondary: { main: a.secondary },
    background: { default: n.default, paper: n.paper },
    ...(n2.text && { text: { primary: n2.text, secondary: n2.secondary } }),
    ...(n2.divider && { divider: n2.divider }),
  };
}

/**
 * Dashboard theme. Light/dark follows the system until the user picks one (menu in the top bar).
 * `buildTheme(SHIPPED)` is the production look; the design lab (dev only) feeds it other configs.
 */
export function buildTheme(c: DesignConfig = SHIPPED) {
  const refined = c.type === 'refined';
  const body = FONTS[c.bodyFont];
  const heading = c.headingFont === 'same' ? body : FONTS[c.headingFont];
  const pill = c.buttonShape === 'pill';
  const softShadow = '0 1px 2px rgb(16 24 40 / 0.04), 0 4px 16px -2px rgb(16 24 40 / 0.08)';
  const softShadowHover = '0 2px 4px rgb(16 24 40 / 0.06), 0 12px 28px -6px rgb(16 24 40 / 0.16)';

  const headingFamily = heading === body ? {} : { fontFamily: heading.css };
  const options: ThemeOptions = {
    cssVariables: { colorSchemeSelector: 'class' },
    colorSchemes: {
      light: { palette: palette(c, 'light') },
      dark: { palette: palette(c, 'dark') },
    },
    shape: { borderRadius: c.radius },
    typography: {
      fontFamily: body.css,
      h1: headingFamily,
      h2: headingFamily,
      h3: headingFamily,
      h4: { ...headingFamily, fontWeight: refined ? 750 : 700, letterSpacing: refined ? '-0.03em' : '-0.02em' },
      h5: { ...headingFamily, fontWeight: 700, letterSpacing: refined ? '-0.02em' : '-0.01em' },
      h6: { ...headingFamily, fontWeight: 600, ...(refined && { letterSpacing: '-0.01em' }) },
      button: { textTransform: 'none', fontWeight: 600, ...(refined && { letterSpacing: '-0.005em' }) },
      ...(refined && { overline: { fontWeight: 600, letterSpacing: '0.08em' } }),
    },
    components: {
      ...(refined && {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              // Inter's straight-sided 1, open 4/6/9 and single-storey a read cleaner at UI sizes.
              ...(c.bodyFont === 'inter' && { fontFeatureSettings: "'cv11', 'ss01', 'ss03'" }),
              WebkitFontSmoothing: 'antialiased',
              MozOsxFontSmoothing: 'grayscale',
            },
          },
        },
      }),
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { [TOUCH]: { minHeight: 44 }, ...(pill && { borderRadius: 999, paddingInline: 18 }) },
          ...(c.buttonStyle === 'gradient' && {
            containedPrimary: {
              backgroundImage: `linear-gradient(135deg, ${v('primary-main')} 0%, ${v('secondary-main')} 100%)`,
              '&:hover': { filter: 'brightness(1.08) saturate(1.1)' },
            },
          }),
          ...(c.buttonStyle === 'glow' && {
            containedPrimary: {
              boxShadow: `0 6px 18px -6px ${rgba('primary-main', 0.6)}`,
              '&:hover': { boxShadow: `0 10px 24px -6px ${rgba('primary-main', 0.7)}` },
            },
          }),
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { [TOUCH]: { minWidth: 44, minHeight: 44 } } },
      },
      MuiToggleButton: {
        styleOverrides: { root: { [TOUCH]: { minHeight: 44, minWidth: 44 } } },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        ...(c.cards === 'elevated' && {
          styleOverrides: {
            root: ({ theme }) => ({
              borderColor: 'transparent',
              boxShadow: softShadow,
              ...theme.applyStyles('dark', { borderColor: rgba('common-onBackground', 0.08), boxShadow: 'none' }),
            }),
          },
        }),
        ...(c.cards === 'glass' && {
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundColor: rgba('background-paper', 0.62),
              backdropFilter: 'blur(14px) saturate(1.4)',
              borderColor: 'rgb(255 255 255 / 0.6)',
              boxShadow: softShadow,
              ...theme.applyStyles('dark', { borderColor: 'rgb(255 255 255 / 0.08)', boxShadow: 'none' }),
            }),
          },
        }),
      },
      ...(c.cards !== 'outlined' && { MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } } }),
      MuiTextField: {
        defaultProps: { size: 'small', fullWidth: true, ...(c.inputs === 'filled' && { variant: 'filled' }) },
      },
      ...(c.inputs === 'filled' && {
        MuiFilledInput: {
          defaultProps: { disableUnderline: true },
          styleOverrides: {
            root: {
              borderRadius: Math.max(c.radius - 2, 4),
              backgroundColor: rgba('text-primary', 0.045),
              border: '1px solid transparent',
              transition: 'background-color .2s, border-color .2s, box-shadow .2s',
              '&:hover': { backgroundColor: rgba('text-primary', 0.07) },
              '&.Mui-focused': {
                backgroundColor: v('background-paper'),
                borderColor: v('primary-main'),
                boxShadow: `0 0 0 4px ${rgba('primary-main', 0.15)}`,
              },
              '&.Mui-error': { borderColor: v('error-main') },
            },
          },
        },
      }),
      ...(c.appBar === 'glass' && {
        MuiAppBar: {
          styleOverrides: {
            root: {
              '&&': {
                backgroundColor: rgba('background-default', 0.72),
                backgroundImage: 'none',
                backdropFilter: 'blur(12px) saturate(1.6)',
              },
            },
          },
        },
      }),
      ...(refined && {
        MuiTooltip: { styleOverrides: { tooltip: { fontSize: 12, fontWeight: 500, borderRadius: 8 } } },
        MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } } },
        MuiDialog: { styleOverrides: { paper: { borderRadius: c.radius + 6 } } },
        MuiMenu: { styleOverrides: { paper: { boxShadow: softShadowHover } } },
      }),
    },
  };
  return createTheme(options);
}

export const theme = buildTheme(SHIPPED);
