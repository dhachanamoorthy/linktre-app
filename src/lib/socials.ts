import { SOCIAL_KEYS, type SocialKey, type Socials } from './types';
import { isValidUrl } from './validation';

export const SOCIAL_LABELS: Record<SocialKey, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  x: 'X (Twitter)',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  tiktok: 'TikTok',
  website: 'Website',
};

/** Keys whose URL the API would reject. Empty values are fine (they remove the link). */
export function invalidSocials(socials: Socials): SocialKey[] {
  return SOCIAL_KEYS.filter((k) => socials[k] && !isValidUrl(socials[k]!));
}
