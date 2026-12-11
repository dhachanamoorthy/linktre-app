/**
 * Embeds (link type 'embed'). The API is the source of truth: it parses the pasted link and returns the
 * canonical page `url` and the iframe `embedUrl`. `parseEmbed` mirrors the API's rules
 * (`../linktre/src/module/link/link.embed.ts`) for instant feedback and the preview in the "add" form;
 * keep the two in step. Pure: no DOM, so the public-page server can import it too.
 */

export type EmbedProvider = 'youtube' | 'spotify' | 'soundcloud';

export const EMBED_PROVIDER_LABELS: Record<EmbedProvider, string> = {
  youtube: 'YouTube',
  spotify: 'Spotify',
  soundcloud: 'SoundCloud',
};

export const EMBED_HINT = 'Paste a YouTube video or playlist, or a Spotify or SoundCloud track, album or playlist link';

export interface ParsedEmbed {
  provider: EmbedProvider;
  url: string;
  embedUrl: string;
}

const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);
const YT_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YT_LIST_ID = /^[A-Za-z0-9_-]{10,64}$/;
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const SPOTIFY_KINDS = new Set(['track', 'album', 'playlist']);
const SC_SLUG = /^[A-Za-z0-9_-]{1,100}$/;
const SC_NOT_TRACKS = new Set(['tracks', 'albums', 'sets', 'reposts', 'likes', 'popular-tracks', 'following', 'followers', 'comments', 'spotlight']);
const SC_NOT_USERS = new Set([
  'discover', 'stream', 'you', 'upload', 'search', 'charts', 'settings', 'pages', 'terms-of-use', 'imprint',
  'jobs', 'people', 'notifications', 'messages', 'feed', 'tags', 'popular', 'mobile', 'creators', 'artists',
]);

function youtube(u: URL, host: string, segs: string[]): ParsedEmbed | null {
  let video: string | undefined;
  let list: string | undefined;
  if (host === 'youtu.be') {
    if (segs.length === 1) video = segs[0];
  } else if (YT_HOSTS.has(host)) {
    if (segs.length === 1 && segs[0] === 'watch') video = u.searchParams.get('v') ?? undefined;
    else if (segs.length === 2 && ['shorts', 'embed', 'live', 'v'].includes(segs[0])) video = segs[1];
    else if (segs.length === 1 && segs[0] === 'playlist') list = u.searchParams.get('list') ?? undefined;
  } else {
    return null;
  }
  if (video !== undefined) {
    if (!YT_VIDEO_ID.test(video)) return null;
    return {
      provider: 'youtube',
      url: `https://www.youtube.com/watch?v=${video}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${video}`,
    };
  }
  if (list !== undefined && YT_LIST_ID.test(list)) {
    return {
      provider: 'youtube',
      url: `https://www.youtube.com/playlist?list=${list}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`,
    };
  }
  return null;
}

function spotify(segs: string[]): ParsedEmbed | null {
  const rest = segs[0]?.startsWith('intl-') ? segs.slice(1) : segs;
  if (rest.length !== 2 || !SPOTIFY_KINDS.has(rest[0]) || !SPOTIFY_ID.test(rest[1])) return null;
  const [kind, id] = rest;
  return {
    provider: 'spotify',
    url: `https://open.spotify.com/${kind}/${id}`,
    embedUrl: `https://open.spotify.com/embed/${kind}/${id}`,
  };
}

function soundcloud(segs: string[]): ParsedEmbed | null {
  if (!segs.every((s) => SC_SLUG.test(s)) || SC_NOT_USERS.has(segs[0])) return null;
  const isTrack = segs.length === 2 && !SC_NOT_TRACKS.has(segs[1]);
  const isSet = segs.length === 3 && segs[1] === 'sets';
  if (!isTrack && !isSet) return null;
  const url = `https://soundcloud.com/${segs.join('/')}`;
  return { provider: 'soundcloud', url, embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}` };
}

/** The embed a pasted link stands for (a bare domain gets `https://`), or null if the API would reject it. */
export function parseEmbed(raw: string): ParsedEmbed | null {
  let u: URL;
  try {
    const value = raw.trim();
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password || u.port) return null;
  const host = u.hostname.toLowerCase();
  const segs = u.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' || host.endsWith('youtube.com')) return youtube(u, host, segs);
  if (host === 'open.spotify.com') return spotify(segs);
  if (host === 'soundcloud.com' || host === 'www.soundcloud.com' || host === 'm.soundcloud.com') return soundcloud(segs);
  return null;
}

/** Which provider an API-built iframe URL belongs to; null for anything else (so it is never rendered). */
export function embedProviderOf(embedUrl: string | null | undefined): EmbedProvider | null {
  if (!embedUrl) return null;
  // Strict prefixes of the three URLs the API builds; a raw user URL never matches.
  if (/^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/.test(embedUrl)) return 'youtube';
  if (/^https:\/\/www\.youtube-nocookie\.com\/embed\/videoseries\?list=[A-Za-z0-9_-]{10,64}$/.test(embedUrl)) return 'youtube';
  if (/^https:\/\/open\.spotify\.com\/embed\/(track|album|playlist)\/[A-Za-z0-9]{22}$/.test(embedUrl)) return 'spotify';
  if (/^https:\/\/w\.soundcloud\.com\/player\/\?url=https%3A%2F%2Fsoundcloud\.com%2F[A-Za-z0-9_%-]+$/.test(embedUrl)) return 'soundcloud';
  return null;
}

/** Player height in px, or null for YouTube, which keeps a 16:9 box. */
export function embedHeight(provider: EmbedProvider, embedUrl: string): number | null {
  if (provider === 'youtube') return null;
  if (provider === 'spotify') return embedUrl.includes('/embed/track/') ? 152 : 352;
  return embedUrl.includes('%2Fsets%2F') ? 300 : 166;
}
