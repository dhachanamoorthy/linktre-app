/** Mirrors the API in linktre/docs/api.md. */

export type ThemePreset = 'classic' | 'midnight' | 'sunset' | 'forest' | 'ocean' | 'mono';
export type ButtonStyle = 'rounded' | 'pill' | 'square' | 'outline';
export type FontFamily = 'inter' | 'montserrat' | 'serif' | 'mono';
export const SOCIAL_KEYS = [
  'instagram',
  'youtube',
  'x',
  'facebook',
  'linkedin',
  'github',
  'tiktok',
  'website',
  'threads',
  'twitch',
  'spotify',
  'whatsapp',
  'email',
] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
/** URLs, except `email` (an address) and `whatsapp` (`+<digits>`); `socialHref` turns each into a link. */
export type Socials = Partial<Record<SocialKey, string>>;

export interface TreeTheme {
  preset: ThemePreset;
  buttonStyle: ButtonStyle;
  fontFamily: FontFamily;
  accent: string | null;
  background: string | null;
}

export interface Tree {
  id: string;
  ownerUid: string;
  name: string;
  title: string;
  bio: string;
  avatarUrl: string | null;
  socials: Socials;
  theme: TreeTheme;
  /** Kept out of search engines and the sitemap. */
  hideFromSearch: boolean;
  views: number;
  clicks: number;
  linkCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export type TreeUpdate = Partial<
  Pick<Tree, 'name' | 'title' | 'bio' | 'avatarUrl' | 'socials' | 'theme' | 'hideFromSearch'>
>;

/**
 * `link` is a button; `header` a section title (url ''); `divider` a rule (title and url ''); `embed` a
 * YouTube/Spotify/SoundCloud player (`url` = canonical page URL, `embedUrl` = iframe src, both built by the API).
 */
export type LinkType = 'link' | 'header' | 'divider' | 'embed';

export interface Link {
  id: string;
  type: LinkType;
  title: string;
  url: string;
  /** iframe src of an embed, built by the API; null for other types (missing on an older API). */
  embedUrl?: string | null;
  /** Highlighted button; only type 'link' can be featured. */
  featured: boolean;
  enabled: boolean;
  position: number;
  clicks: number;
  /** ISO time the link starts showing on the public page; null = no start. */
  startsAt: string | null;
  /** ISO time the link stops showing (exclusive); null = no end. */
  endsAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Body of `POST /trees/:id/links`. `url` is required for links and embeds (a YouTube, Spotify or SoundCloud link); dividers have no title. */
export type LinkCreate = { type?: LinkType; title?: string; url?: string; featured?: boolean } & Partial<
  Pick<Link, 'enabled' | 'startsAt' | 'endsAt'>
>;

/** Body of `PATCH /trees/:id/links/:linkId` (the type is fixed); null clears `startsAt`/`endsAt`. */
export type LinkUpdate = Partial<Pick<Link, 'title' | 'url' | 'featured' | 'enabled' | 'startsAt' | 'endsAt'>>;

export interface User {
  uid: string;
  displayName: string | null;
  email: string | null;
  phone: string | null;
  photoURL: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  lastLoginAt: string | null;
}

export type NameAvailability =
  | { name: string; available: true }
  | { name: string; available: false; reason: 'invalid' | 'reserved' | 'taken' };

/** One row of an analytics breakdown: a referrer host, device type or country code, with its views. */
export interface BreakdownEntry {
  key: string;
  count: number;
}

export interface TreeAnalytics {
  range: { from: string; to: string; days: number };
  totals: { views: number; clicks: number };
  /** `visitors`: daily unique visitors added up over the range (older APIs: missing). */
  period: { views: number; visitors?: number; clicks: number };
  daily: { date: string; views: number; visitors?: number; clicks: number }[];
  /**
   * Views by referrer host (`direct`, `other`), device (`mobile`, `tablet`, `desktop`) and country
   * (ISO code, `unknown`, `other`), biggest first (older APIs: missing).
   */
  breakdowns?: { referrers: BreakdownEntry[]; devices: BreakdownEntry[]; countries: BreakdownEntry[] };
  /** Type 'link' only. `clicks` is all-time; `periodClicks` is the range (older APIs: missing). */
  links: { id: string; title: string; enabled: boolean; clicks: number; periodClicks?: number }[];
}

/** `GET /me/export`: saved to a file as it is, so the pages are not spelled out here. */
export interface AccountExport {
  exportedAt: string;
  profile: User | null;
  pages: unknown[];
}
