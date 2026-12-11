import { SOCIAL_KEYS, type SocialKey, type Socials } from './types';
import { isValidUrl, normaliseUrl } from './validation';

export const SOCIAL_LABELS: Record<SocialKey, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  x: 'X (Twitter)',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  tiktok: 'TikTok',
  website: 'Website',
  threads: 'Threads',
  twitch: 'Twitch',
  spotify: 'Spotify',
  whatsapp: 'WhatsApp',
  email: 'Email',
};

/** Same rule as the API's `WHATSAPP_PATTERN`, applied after `normaliseSocial`. */
const WHATSAPP_PATTERN = /^\+[1-9]\d{6,14}$/;
/** Close to the API's `IsEmail`: a dotted domain ending in a 2+ letter TLD, at most 254 characters. */
const EMAIL_PATTERN = /^[^\s@]+@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i;
const EMAIL_MAX_LENGTH = 254;

/**
 * What the API stores for a typed value: URLs get https:// added, WhatsApp numbers lose spaces, dots,
 * dashes and brackets and gain a leading +, emails are trimmed.
 */
export function normaliseSocial(key: SocialKey, value: string): string {
  if (key === 'email') return value.trim();
  if (key === 'whatsapp') {
    const digits = value.replace(/[\s().-]/g, '');
    return !digits || digits.startsWith('+') ? digits : `+${digits}`;
  }
  return normaliseUrl(value);
}

function isValidSocial(key: SocialKey, value: string): boolean {
  if (key === 'email') {
    const email = value.trim();
    return email.length <= EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(email);
  }
  if (key === 'whatsapp') return WHATSAPP_PATTERN.test(normaliseSocial(key, value));
  return isValidUrl(value);
}

/** Keys whose value the API would reject. Empty values are fine (they remove the link). */
export function invalidSocials(socials: Socials): SocialKey[] {
  return SOCIAL_KEYS.filter((k) => socials[k] && !isValidSocial(k, socials[k]!));
}

/** Hint shown under a field the API would reject. */
export function socialHint(key: SocialKey): string {
  if (key === 'email') return 'Enter an email address like me@example.com';
  if (key === 'whatsapp') return 'Enter your number with the country code, like +1 555 555 0100';
  return 'Enter a full web address';
}

/** Where the icon on the public page points: `mailto:` for email, `wa.me` for WhatsApp, else the URL. */
export function socialHref(key: SocialKey, value: string): string {
  if (key === 'email') return `mailto:${value}`;
  if (key === 'whatsapp') return `https://wa.me/${value.replace(/\D/g, '')}`;
  return value;
}
