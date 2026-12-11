import { describe, expect, it } from 'vitest';
import { breakdownLabel, hasKnownCountry, share } from './analytics';

describe('breakdownLabel', () => {
  it('names the special keys', () => {
    expect(breakdownLabel('referrers', 'direct')).toBe('Direct or unknown');
    expect(breakdownLabel('referrers', 'other')).toBe('Other');
    expect(breakdownLabel('countries', 'unknown')).toBe('Unknown');
    expect(breakdownLabel('countries', 'other')).toBe('Other');
  });

  it('shows hosts as is, capitalises devices and names countries', () => {
    expect(breakdownLabel('referrers', 'instagram.com')).toBe('instagram.com');
    expect(breakdownLabel('devices', 'mobile')).toBe('Mobile');
    expect(breakdownLabel('countries', 'DE')).toBe('Germany');
    expect(breakdownLabel('countries', 'de')).toBe('Unknown');
  });
});

describe('share', () => {
  it('rounds to a whole percent and is empty without a total', () => {
    expect(share(1, 3)).toBe('33%');
    expect(share(0, 0)).toBe('');
  });
});

describe('hasKnownCountry', () => {
  it('is false without data or with only unknown/other', () => {
    expect(hasKnownCountry(undefined)).toBe(false);
    expect(hasKnownCountry([])).toBe(false);
    expect(hasKnownCountry([{ key: 'unknown' }, { key: 'other' }])).toBe(false);
  });

  it('is true once a country code appears', () => {
    expect(hasKnownCountry([{ key: 'unknown' }, { key: 'DE' }])).toBe(true);
  });
});
