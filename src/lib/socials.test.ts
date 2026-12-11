import { describe, expect, it } from 'vitest';
import { invalidSocials, normaliseSocial, SOCIAL_LABELS, socialHref } from './socials';
import { SOCIAL_KEYS } from './types';

describe('invalidSocials', () => {
  it('checks emails as strictly as the API (TLD of 2+ letters, at most 254 characters)', () => {
    for (const email of ['a@b.c', 'me@localhost', 'me@-bad.com', 'me@example.c0m', `${'a'.repeat(250)}@x.io`]) {
      expect(invalidSocials({ email })).toEqual(['email']);
    }
    for (const email of ['me@example.com', 'first.last+tag@mail.example.co.uk', ' me@example.io ']) {
      expect(invalidSocials({ email })).toEqual([]);
    }
  });

  it('flags only filled-in fields the API would reject', () => {
    expect(invalidSocials({})).toEqual([]);
    expect(invalidSocials({ github: '', website: 'https://me.example.org' })).toEqual([]);
    expect(invalidSocials({ github: 'not a url', x: 'x.com/me', website: 'javascript:alert(1)' })).toEqual([
      'github',
      'website',
    ]);
  });

  it('checks email addresses and WhatsApp numbers by their own rules', () => {
    expect(
      invalidSocials({ email: 'me@example.com', whatsapp: '+1 (555) 555-0100', threads: 'https://threads.net/@me' }),
    ).toEqual([]);
    expect(invalidSocials({ email: 'mailto:me', whatsapp: 'https://wa.me/1555', spotify: 'nope' })).toEqual([
      'spotify',
      'whatsapp',
      'email',
    ]);
    expect(invalidSocials({ whatsapp: '+0123456789' })).toEqual(['whatsapp']);
  });

  it('has a label for every key', () => {
    expect(Object.keys(SOCIAL_LABELS).sort()).toEqual([...SOCIAL_KEYS].sort());
  });
});

describe('normaliseSocial', () => {
  it('normalises like the API', () => {
    expect(normaliseSocial('whatsapp', '1 (555) 555-0100')).toBe('+15555550100');
    expect(normaliseSocial('whatsapp', ' ')).toBe('');
    expect(normaliseSocial('email', ' me@example.com ')).toBe('me@example.com');
    expect(normaliseSocial('twitch', 'twitch.tv/me')).toBe('https://twitch.tv/me');
  });
});

describe('socialHref', () => {
  it('links email with mailto: and WhatsApp with wa.me', () => {
    expect(socialHref('email', 'me@example.com')).toBe('mailto:me@example.com');
    expect(socialHref('whatsapp', '+15555550100')).toBe('https://wa.me/15555550100');
    expect(socialHref('github', 'https://github.com/me')).toBe('https://github.com/me');
  });
});
