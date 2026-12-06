import { describe, expect, it } from 'vitest';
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
