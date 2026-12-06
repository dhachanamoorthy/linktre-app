import presetsJson from './presets.json';
import type { ButtonStyle, FontFamily, ThemePreset, TreeTheme } from '../lib/types';

interface PresetDef {
  label: string;
  background: string;
  backgroundImage: string | null;
  text: string;
  muted: string;
  button: string;
  buttonText: string;
}

export const PRESETS = presetsJson.presets as Record<ThemePreset, PresetDef>;
export const BUTTON_STYLES = presetsJson.buttonStyles as Record<
  ButtonStyle,
  { label: string; radius: string; outline: boolean }
>;
export const FONTS = presetsJson.fonts as Record<FontFamily, { label: string; css: string }>;

/** Everything needed to draw a public page. Same logic as linktre-client/lib/theme.ts. */
export interface ResolvedTheme {
  background: string;
  text: string;
  muted: string;
  button: string;
  buttonText: string;
  radius: string;
  outline: boolean;
  fontFamily: string;
}

/** Black or white, whichever reads better on `hex`. */
export function contrastText(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.4 ? '#000000' : '#ffffff';
}

export function resolveTheme(theme: TreeTheme): ResolvedTheme {
  const preset = PRESETS[theme.preset] ?? PRESETS.classic;
  const style = BUTTON_STYLES[theme.buttonStyle] ?? BUTTON_STYLES.rounded;
  const font = FONTS[theme.fontFamily] ?? FONTS.inter;

  const background = theme.background ?? preset.backgroundImage ?? preset.background;
  // A custom background colour drops the preset's text colours if they would not be readable.
  const text = theme.background ? contrastText(theme.background) : preset.text;
  const muted = theme.background ? text : preset.muted;
  const button = theme.accent ?? preset.button;
  const buttonText = theme.accent ? contrastText(theme.accent) : preset.buttonText;

  return {
    background,
    text,
    muted,
    button: style.outline ? 'transparent' : button,
    buttonText: style.outline ? text : buttonText,
    radius: style.radius,
    outline: style.outline,
    fontFamily: font.css,
  };
}
