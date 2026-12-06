import { describe, expect, it } from 'vitest';
import { contrastText, resolveTheme } from '../theme/presets';
import { isValidUrl, normaliseUrl, TREE_NAME_PATTERN } from './validation';

describe('normaliseUrl', () => {
  it('adds https to bare domains', () => {
    expect(normaliseUrl(' github.com/me ')).toBe('https://github.com/me');
  });
  it('keeps explicit schemes', () => {
    expect(normaliseUrl('http://a.com')).toBe('http://a.com');
    expect(normaliseUrl('javascript:alert(1)')).toBe('javascript:alert(1)');
  });
});

describe('isValidUrl', () => {
  it.each(['example.com', 'https://a.b/c?d=1', 'http://sub.domain.io'])('accepts %s', (u) => {
    expect(isValidUrl(u)).toBe(true);
  });
  it.each(['', 'javascript:alert(1)', 'mailto:a@b.com', 'https://localhost', 'not a url'])(
    'rejects %s',
    (u) => {
      expect(isValidUrl(u)).toBe(false);
    },
  );
});

describe('TREE_NAME_PATTERN', () => {
  it('matches the API rule', () => {
    expect(TREE_NAME_PATTERN.test('my_links-1')).toBe(true);
    expect(TREE_NAME_PATTERN.test('My')).toBe(false);
    expect(TREE_NAME_PATTERN.test('favicon.ico')).toBe(false);
  });
});

describe('theme', () => {
  it('picks readable text', () => {
    expect(contrastText('#ffffff')).toBe('#000000');
    expect(contrastText('#111111')).toBe('#ffffff');
  });

  it('applies overrides', () => {
    const t = resolveTheme({
      preset: 'midnight',
      buttonStyle: 'pill',
      fontFamily: 'serif',
      accent: '#fde047',
      background: '#ffffff',
    });
    expect(t).toMatchObject({
      background: '#ffffff',
      text: '#000000',
      button: '#fde047',
      buttonText: '#000000',
      radius: '9999px',
    });
  });

  it('outline buttons are transparent with page text colour', () => {
    const t = resolveTheme({
      preset: 'classic',
      buttonStyle: 'outline',
      fontFamily: 'inter',
      accent: null,
      background: null,
    });
    expect(t).toMatchObject({ button: 'transparent', buttonText: '#1c1917', outline: true });
  });
});
