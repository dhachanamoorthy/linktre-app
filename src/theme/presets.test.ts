import { describe, expect, it } from 'vitest';
import type { TreeTheme } from '../lib/types';
import { BUTTON_STYLES, contrastText, FONTS, PRESETS, resolveTheme } from './presets';

const base: TreeTheme = { preset: 'classic', buttonStyle: 'rounded', fontFamily: 'inter', accent: null, background: null };

it('contrastText picks black or white, and white for junk', () => {
  for (const c of ['#ffffff', '#facc15', 'FFFFFF']) expect(contrastText(c)).toBe('#000000');
  for (const c of ['#000000', '#1e3a8a', 'red', '#fff']) expect(contrastText(c)).toBe('#ffffff');
});

describe('resolveTheme', () => {
  it('uses the preset colours, preferring its gradient', () => {
    expect(resolveTheme({ ...base, preset: 'sunset' })).toMatchObject({
      background: PRESETS.sunset.backgroundImage,
      text: PRESETS.sunset.text,
      button: PRESETS.sunset.button,
    });
    expect(resolveTheme(base).background).toBe(PRESETS.classic.background);
  });

  it('a custom background overrides the gradient and picks readable text', () => {
    expect(resolveTheme({ ...base, preset: 'sunset', background: '#000000' })).toMatchObject({
      background: '#000000',
      text: '#ffffff',
      muted: '#ffffff',
    });
  });

  it('a custom accent colours the buttons with readable text', () => {
    expect(resolveTheme({ ...base, accent: '#fde047' })).toMatchObject({ button: '#fde047', buttonText: '#000000' });
  });

  it('outline buttons are transparent with the text colour', () => {
    expect(resolveTheme({ ...base, preset: 'midnight', buttonStyle: 'outline', accent: '#ff0000' })).toMatchObject({
      outline: true,
      button: 'transparent',
      buttonText: PRESETS.midnight.text,
    });
  });

  it('unknown ids from old data fall back to the defaults', () => {
    expect(
      resolveTheme({ ...base, preset: 'gone', buttonStyle: 'gone', fontFamily: 'gone' } as unknown as TreeTheme),
    ).toMatchObject({
      background: PRESETS.classic.background,
      radius: BUTTON_STYLES.rounded.radius,
      fontFamily: FONTS.inter.css,
    });
  });
});
