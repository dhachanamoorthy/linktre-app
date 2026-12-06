import { describe, expect, it } from 'vitest';
import { contrastText, resolveTheme } from '../theme/presets';
import { invalidSocials, SOCIAL_LABELS } from './socials';
import { SOCIAL_KEYS } from './types';

describe('invalidSocials', () => {
  it('flags only filled-in fields the API would reject', () => {
    expect(invalidSocials({})).toEqual([]);
    expect(invalidSocials({ github: '', website: 'https://me.example.org' })).toEqual([]);
    expect(invalidSocials({ github: 'not a url', x: 'x.com/me', website: 'javascript:alert(1)' })).toEqual([
      'github',
      'website',
    ]);
  });

  it('has a label for every key', () => {
    expect(Object.keys(SOCIAL_LABELS).sort()).toEqual([...SOCIAL_KEYS].sort());
  });
});

describe('preview theme', () => {
  const base = { preset: 'classic', buttonStyle: 'rounded', fontFamily: 'inter', accent: null, background: null } as const;

  it('readable text on custom colours', () => {
    expect(contrastText('#000000')).toBe('#ffffff');
    expect(contrastText('#ffffff')).toBe('#000000');
    expect(resolveTheme({ ...base, accent: '#fde047' }).buttonText).toBe('#000000');
  });

  it('outline buttons are transparent', () => {
    expect(resolveTheme({ ...base, buttonStyle: 'outline' })).toMatchObject({ button: 'transparent', outline: true });
  });
});
