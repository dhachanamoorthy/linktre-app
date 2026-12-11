/**
 * Every knob the dashboard's look is built from. Production always uses `SHIPPED`; the design lab
 * (dev only, Alt+D) tries the others on the running app.
 */

export interface FontOption {
  label: string;
  /** Google Fonts family name; null = system font, nothing to load. */
  google: string | null;
  /** Heaviest weight the family has (Google Fonts rejects a range past it). */
  maxWeight: number;
  css: string;
}

export const FONTS = {
  inter: { label: 'Inter', google: 'Inter', maxWeight: 900, css: "'Inter', system-ui, -apple-system, sans-serif" },
  geist: { label: 'Geist', google: 'Geist', maxWeight: 900, css: "'Geist', system-ui, sans-serif" },
  jakarta: { label: 'Plus Jakarta Sans', google: 'Plus Jakarta Sans', maxWeight: 800, css: "'Plus Jakarta Sans', system-ui, sans-serif" },
  // Self-hosted variable font (imported in main.tsx); the plain name is what the lab loads from Google.
  dmsans: { label: 'DM Sans', google: 'DM Sans', maxWeight: 900, css: "'DM Sans Variable', 'DM Sans', system-ui, sans-serif" },
  manrope: { label: 'Manrope', google: 'Manrope', maxWeight: 800, css: "'Manrope', system-ui, sans-serif" },
  figtree: { label: 'Figtree', google: 'Figtree', maxWeight: 900, css: "'Figtree', system-ui, sans-serif" },
  outfit: { label: 'Outfit', google: 'Outfit', maxWeight: 900, css: "'Outfit', system-ui, sans-serif" },
  sora: { label: 'Sora', google: 'Sora', maxWeight: 800, css: "'Sora', system-ui, sans-serif" },
  space: { label: 'Space Grotesk', google: 'Space Grotesk', maxWeight: 700, css: "'Space Grotesk', system-ui, sans-serif" },
  bricolage: { label: 'Bricolage Grotesque', google: 'Bricolage Grotesque', maxWeight: 800, css: "'Bricolage Grotesque', system-ui, sans-serif" },
  fraunces: { label: 'Fraunces (serif)', google: 'Fraunces', maxWeight: 900, css: "'Fraunces', Georgia, serif" },
  system: { label: 'System UI', google: null, maxWeight: 900, css: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
} satisfies Record<string, FontOption>;
export type FontId = keyof typeof FONTS;

interface Accent {
  label: string;
  light: { primary: string; secondary: string };
  dark: { primary: string; secondary: string };
}

export const ACCENTS = {
  violet: { label: 'Violet', light: { primary: '#6d28d9', secondary: '#db2777' }, dark: { primary: '#a78bfa', secondary: '#f472b6' } },
  indigo: { label: 'Indigo', light: { primary: '#4f46e5', secondary: '#0ea5e9' }, dark: { primary: '#818cf8', secondary: '#38bdf8' } },
  blue: { label: 'Blue', light: { primary: '#2563eb', secondary: '#7c3aed' }, dark: { primary: '#60a5fa', secondary: '#a78bfa' } },
  emerald: { label: 'Emerald', light: { primary: '#059669', secondary: '#0891b2' }, dark: { primary: '#34d399', secondary: '#22d3ee' } },
  rose: { label: 'Rose', light: { primary: '#e11d48', secondary: '#f97316' }, dark: { primary: '#fb7185', secondary: '#fb923c' } },
  orange: { label: 'Orange', light: { primary: '#ea580c', secondary: '#db2777' }, dark: { primary: '#fb923c', secondary: '#f472b6' } },
  mono: { label: 'Mono', light: { primary: '#18181b', secondary: '#52525b' }, dark: { primary: '#fafafa', secondary: '#a1a1aa' } },
} satisfies Record<string, Accent>;
export type AccentId = keyof typeof ACCENTS;

interface Neutral {
  label: string;
  light: { default: string; paper: string; text?: string; secondary?: string; divider?: string };
  dark: { default: string; paper: string; text?: string; secondary?: string; divider?: string };
}

/** Page, card, text and border greys. `current` leaves text and dividers at MUI's defaults. */
export const NEUTRALS = {
  current: { label: 'Current', light: { default: '#f7f7fb', paper: '#ffffff' }, dark: { default: '#0d0d14', paper: '#16161f' } },
  zinc: {
    label: 'Zinc',
    light: { default: '#fafafa', paper: '#ffffff', text: '#18181b', secondary: '#71717a', divider: '#e4e4e7' },
    dark: { default: '#09090b', paper: '#18181b', text: '#fafafa', secondary: '#a1a1aa', divider: '#27272a' },
  },
  slate: {
    label: 'Slate',
    light: { default: '#f8fafc', paper: '#ffffff', text: '#0f172a', secondary: '#64748b', divider: '#e2e8f0' },
    dark: { default: '#020617', paper: '#0f172a', text: '#f1f5f9', secondary: '#94a3b8', divider: '#1e293b' },
  },
  stone: {
    label: 'Stone',
    light: { default: '#fafaf9', paper: '#ffffff', text: '#1c1917', secondary: '#78716c', divider: '#e7e5e4' },
    dark: { default: '#0c0a09', paper: '#1c1917', text: '#fafaf9', secondary: '#a8a29e', divider: '#292524' },
  },
} satisfies Record<string, Neutral>;
export type NeutralId = keyof typeof NEUTRALS;

export interface DesignConfig {
  bodyFont: FontId;
  /** 'same' = the body font. A font other than DM Sans must also be loaded for production (see main.tsx). */
  headingFont: FontId | 'same';
  /** current = today's sizes; refined = tighter headings, Inter's alternate glyphs, calmer secondary text. */
  type: 'current' | 'refined';
  accent: AccentId;
  neutral: NeutralId;
  /** Behind the dashboard: flat colour, soft accent glows, or a faint dot grid. */
  canvas: 'plain' | 'glow' | 'dots';
  radius: number;
  buttonShape: 'rounded' | 'pill';
  buttonStyle: 'solid' | 'gradient' | 'glow';
  cards: 'outlined' | 'elevated' | 'glass';
  inputs: 'outlined' | 'filled';
  appBar: 'solid' | 'glass';
  motion: 'off' | 'subtle' | 'expressive';
}

/** The look in production. */
export const SHIPPED: DesignConfig = {
  bodyFont: 'dmsans',
  headingFont: 'same',
  type: 'refined',
  accent: 'mono',
  neutral: 'zinc',
  canvas: 'plain',
  radius: 8,
  buttonShape: 'rounded',
  buttonStyle: 'solid',
  cards: 'outlined',
  inputs: 'outlined',
  appBar: 'glass',
  motion: 'expressive',
};

/** The look before December 2026 (violet, Inter), kept for comparison. Base of the other combinations. */
const PREVIOUS: DesignConfig = {
  bodyFont: 'inter',
  headingFont: 'same',
  type: 'current',
  accent: 'violet',
  neutral: 'current',
  canvas: 'plain',
  radius: 12,
  buttonShape: 'rounded',
  buttonStyle: 'solid',
  cards: 'outlined',
  inputs: 'outlined',
  appBar: 'solid',
  motion: 'off',
};

/** Starting points to compare. Each is a full config, so switching between them is a clean A/B. */
export const COMBOS: Record<string, DesignConfig> = {
  Shipped: SHIPPED,
  'Previous violet': PREVIOUS,
  'Polished violet': {
    ...PREVIOUS,
    headingFont: 'jakarta',
    type: 'refined',
    neutral: 'zinc',
    canvas: 'glow',
    buttonStyle: 'gradient',
    cards: 'elevated',
    inputs: 'filled',
    appBar: 'glass',
    motion: 'subtle',
  },
  'Clean mono': {
    ...PREVIOUS,
    bodyFont: 'geist',
    type: 'refined',
    accent: 'mono',
    neutral: 'zinc',
    radius: 10,
    cards: 'outlined',
    appBar: 'glass',
    motion: 'subtle',
  },
  'Bold creator': {
    ...PREVIOUS,
    bodyFont: 'dmsans',
    headingFont: 'bricolage',
    type: 'refined',
    accent: 'rose',
    neutral: 'stone',
    canvas: 'glow',
    radius: 16,
    buttonShape: 'pill',
    buttonStyle: 'glow',
    cards: 'elevated',
    inputs: 'filled',
    appBar: 'glass',
    motion: 'expressive',
  },
  'Calm emerald': {
    ...PREVIOUS,
    bodyFont: 'figtree',
    headingFont: 'same',
    type: 'refined',
    accent: 'emerald',
    neutral: 'slate',
    canvas: 'dots',
    radius: 14,
    buttonShape: 'pill',
    cards: 'elevated',
    inputs: 'filled',
    appBar: 'glass',
    motion: 'subtle',
  },
  'Glass indigo': {
    ...PREVIOUS,
    bodyFont: 'manrope',
    headingFont: 'sora',
    type: 'refined',
    accent: 'indigo',
    neutral: 'slate',
    canvas: 'glow',
    radius: 16,
    buttonStyle: 'gradient',
    cards: 'glass',
    inputs: 'filled',
    appBar: 'glass',
    motion: 'expressive',
  },
};

const STORAGE = 'linkpost.designLab';
const SAVED = 'linkpost.designLab.saved';

/** Fills in fields added after a config was saved, and drops unknown values. */
export function normalize(value: unknown): DesignConfig {
  if (!value || typeof value !== 'object') return SHIPPED;
  const v = { ...PREVIOUS, ...(value as Partial<DesignConfig>) };
  if (!(v.bodyFont in FONTS)) v.bodyFont = SHIPPED.bodyFont;
  if (v.headingFont !== 'same' && !(v.headingFont in FONTS)) v.headingFont = 'same';
  if (!(v.accent in ACCENTS)) v.accent = SHIPPED.accent;
  if (!(v.neutral in NEUTRALS)) v.neutral = SHIPPED.neutral;
  return v;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const loadConfig = () => normalize(read(STORAGE, SHIPPED));
export const saveConfig = (c: DesignConfig) => localStorage.setItem(STORAGE, JSON.stringify(c));

export const loadSaved = (): Record<string, DesignConfig> =>
  Object.fromEntries(Object.entries(read<Record<string, unknown>>(SAVED, {})).map(([k, v]) => [k, normalize(v)]));
export const storeSaved = (s: Record<string, DesignConfig>) => localStorage.setItem(SAVED, JSON.stringify(s));

/** The Google Fonts stylesheet for the chosen fonts, or null when both are system fonts. */
export function googleFontsHref(c: DesignConfig): string | null {
  const ids = new Set<FontId>([c.bodyFont, c.headingFont === 'same' ? c.bodyFont : c.headingFont]);
  const families = [...ids]
    .map((id) => FONTS[id])
    .filter((f): f is FontOption & { google: string } => f.google !== null)
    .map((f) => `family=${f.google.replace(/ /g, '+')}:wght@400..${Math.min(f.maxWeight, 800)}`);
  return families.length ? `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap` : null;
}
