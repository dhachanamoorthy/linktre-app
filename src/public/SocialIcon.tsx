import type { CSSProperties } from 'react';
import type { IconType } from 'react-icons';
import {
  FaEnvelope,
  FaFacebook,
  FaGithub,
  FaGlobe,
  FaInstagram,
  FaLinkedin,
  FaSpotify,
  FaThreads,
  FaTiktok,
  FaTwitch,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from 'react-icons/fa6';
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
  threads: FaThreads,
  twitch: FaTwitch,
  spotify: FaSpotify,
  whatsapp: FaWhatsapp,
  email: FaEnvelope,
};

export function SocialIcon({ kind, size, style }: { kind: SocialKey; size: number; style?: CSSProperties }) {
  const Icon = ICONS[kind];
  return <Icon size={size} style={style} aria-hidden />;
}
