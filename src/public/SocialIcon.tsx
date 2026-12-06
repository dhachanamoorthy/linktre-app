import type { CSSProperties } from 'react';
import type { IconType } from 'react-icons';
import { FaFacebook, FaGithub, FaGlobe, FaInstagram, FaLinkedin, FaTiktok, FaXTwitter, FaYoutube } from 'react-icons/fa6';
import type { SocialKey } from '../lib/types';

const ICONS: Record<SocialKey, IconType> = {
  instagram: FaInstagram,
  youtube: FaYoutube,
  x: FaXTwitter,
  facebook: FaFacebook,
  linkedin: FaLinkedin,
  github: FaGithub,
  tiktok: FaTiktok,
  website: FaGlobe,
};

export function SocialIcon({ kind, size, style }: { kind: SocialKey; size: number; style?: CSSProperties }) {
  const Icon = ICONS[kind];
  return <Icon size={size} style={style} aria-hidden />;
}
