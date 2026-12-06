import FacebookRoundedIcon from '@mui/icons-material/FacebookRounded';
import GitHubIcon from '@mui/icons-material/GitHub';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import XIcon from '@mui/icons-material/X';
import YouTubeIcon from '@mui/icons-material/YouTube';
import type { SvgIconProps } from '@mui/material';
import type { SocialKey } from '../lib/types';

const ICONS: Record<SocialKey, React.ComponentType<SvgIconProps>> = {
  instagram: InstagramIcon,
  youtube: YouTubeIcon,
  x: XIcon,
  facebook: FacebookRoundedIcon,
  linkedin: LinkedInIcon,
  github: GitHubIcon,
  tiktok: MusicNoteRoundedIcon,
  website: LanguageRoundedIcon,
};

export function SocialIcon({ kind, ...props }: { kind: SocialKey } & SvgIconProps) {
  const Icon = ICONS[kind];
  return <Icon {...props} />;
}
