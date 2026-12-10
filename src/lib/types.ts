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
] as const;
export type SocialKey = (typeof SOCIAL_KEYS)[number];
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

export interface Link {
  id: string;
  title: string;
  url: string;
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

/** Body of `PATCH /trees/:id/links/:linkId`; null clears `startsAt`/`endsAt`. */
export type LinkUpdate = Partial<Pick<Link, 'title' | 'url' | 'enabled' | 'startsAt' | 'endsAt'>>;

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

export interface TreeAnalytics {
  range: { from: string; to: string; days: number };
  totals: { views: number; clicks: number };
  period: { views: number; clicks: number };
  daily: { date: string; views: number; clicks: number }[];
  links: { id: string; title: string; enabled: boolean; clicks: number }[];
}
