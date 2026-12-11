import { describe, expect, it } from 'vitest';
import { embedHeight, embedProviderOf, parseEmbed } from './embed';

const YT = 'dQw4w9WgXcQ';
const SP = '4uLU6hMCjMI75M1A2tKUQC';

describe('parseEmbed (mirrors the API)', () => {
  it.each([
    [`https://youtu.be/${YT}?si=x`, 'youtube', `https://www.youtube.com/watch?v=${YT}`, `https://www.youtube-nocookie.com/embed/${YT}`],
    [`youtube.com/watch?v=${YT}&t=3`, 'youtube', `https://www.youtube.com/watch?v=${YT}`, `https://www.youtube-nocookie.com/embed/${YT}`],
    [
      'https://www.youtube.com/playlist?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf',
      'youtube',
      'https://www.youtube.com/playlist?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf',
      'https://www.youtube-nocookie.com/embed/videoseries?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf',
    ],
    [`https://open.spotify.com/intl-de/album/${SP}?si=x`, 'spotify', `https://open.spotify.com/album/${SP}`, `https://open.spotify.com/embed/album/${SP}`],
    [
      'https://soundcloud.com/artist/song?utm=1',
      'soundcloud',
      'https://soundcloud.com/artist/song',
      'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Fsong',
    ],
  ])('accepts %s', (raw, provider, url, embedUrl) => {
    expect(parseEmbed(raw)).toEqual({ provider, url, embedUrl });
  });

  it.each([
    '',
    'nope',
    'https://vimeo.com/123456',
    'https://www.youtube.com/@channel',
    `https://open.spotify.com/artist/${SP}`,
    'https://soundcloud.com/artist',
    `https://youtube.com.evil.example/watch?v=${YT}`,
    `javascript:alert(1)//youtu.be/${YT}`,
  ])('rejects %j', (raw) => {
    expect(parseEmbed(raw)).toBeNull();
  });
});

describe('embedProviderOf', () => {
  it('accepts only the iframe URLs the API builds', () => {
    for (const raw of [`https://youtu.be/${YT}`, `https://open.spotify.com/track/${SP}`, 'https://soundcloud.com/a/b']) {
      const embed = parseEmbed(raw)!;
      expect(embedProviderOf(embed.embedUrl)).toBe(embed.provider);
    }
  });

  it.each([
    null,
    undefined,
    '',
    `https://www.youtube.com/watch?v=${YT}`,
    `https://evil.example/embed/${YT}`,
    `https://www.youtube-nocookie.com/embed/${YT}?autoplay=1`,
    `javascript:alert(1)`,
    `http://www.youtube-nocookie.com/embed/${YT}`,
    `https://open.spotify.com/embed/artist/${SP}`,
    'https://w.soundcloud.com/player/?url=https%3A%2F%2Fevil.example%2Fx',
  ])('refuses %j', (src) => {
    expect(embedProviderOf(src)).toBeNull();
  });
});

describe('embedHeight', () => {
  it('sizes by provider and kind', () => {
    expect(embedHeight('youtube', 'x')).toBeNull();
    expect(embedHeight('spotify', `https://open.spotify.com/embed/track/${SP}`)).toBe(152);
    expect(embedHeight('spotify', `https://open.spotify.com/embed/album/${SP}`)).toBe(352);
    expect(embedHeight('soundcloud', 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fa%2Fsets%2Fb')).toBe(300);
    expect(embedHeight('soundcloud', 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fa%2Fb')).toBe(166);
  });
});
