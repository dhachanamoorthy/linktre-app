import { Avatar, Box, Stack, Typography } from '@mui/material';
import { SOCIAL_KEYS, type Link, type Socials, type TreeTheme } from '../lib/types';
import { resolveTheme } from '../theme/presets';
import { SocialIcon } from './SocialIcon';

export interface PreviewData {
  title: string;
  bio: string;
  avatarUrl: string | null;
  socials: Socials;
  theme: TreeTheme;
}

/**
 * A phone-sized render of the public page. Mirrors linktre-client/app/[name]/page.tsx;
 * change both together.
 */
export function PhonePreview({ tree, links }: { tree: PreviewData; links: Link[] }) {
  const t = resolveTheme(tree.theme);
  const visible = links.filter((l) => l.enabled);
  const socials = SOCIAL_KEYS.filter((k) => tree.socials[k]);

  return (
    <Box
      sx={{
        width: 300,
        height: 600,
        mx: 'auto',
        borderRadius: '44px',
        border: '10px solid',
        borderColor: 'grey.900',
        boxShadow: 6,
        overflow: 'hidden',
        bgcolor: 'grey.900',
      }}
      aria-label="Page preview"
    >
      <Box
        sx={{
          height: '100%',
          overflowY: 'auto',
          background: t.background,
          color: t.text,
          fontFamily: t.fontFamily,
          px: 2.5,
          pt: 6,
          pb: 4,
        }}
      >
        <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar src={tree.avatarUrl ?? undefined} sx={{ width: 84, height: 84, fontSize: 32 }}>
            {tree.title[0]?.toUpperCase()}
          </Avatar>
          <Typography
            sx={{
              fontFamily: 'inherit',
              fontWeight: 700,
              fontSize: 20,
              maxWidth: '100%',
              overflowWrap: 'anywhere',
            }}
          >
            {tree.title}
          </Typography>
          {tree.bio && (
            <Typography
              sx={{
                fontFamily: 'inherit',
                fontSize: 14,
                color: t.muted,
                whiteSpace: 'pre-line',
                maxWidth: '100%',
                overflowWrap: 'anywhere',
              }}
            >
              {tree.bio}
            </Typography>
          )}
          {socials.length > 0 && (
            <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              {socials.map((k) => (
                <SocialIcon key={k} kind={k} sx={{ color: t.text, fontSize: 22 }} />
              ))}
            </Stack>
          )}
        </Stack>
        <Stack spacing={1.5} sx={{ mt: 3 }}>
          {visible.map((link) => (
            <Box
              key={link.id}
              component="a"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                display: 'block',
                textAlign: 'center',
                textDecoration: 'none',
                fontFamily: 'inherit',
                fontWeight: 600,
                fontSize: 14,
                px: 2,
                py: 1.5,
                borderRadius: t.radius,
                bgcolor: t.button,
                color: t.buttonText,
                border: t.outline ? `2px solid ${t.text}` : '2px solid transparent',
                transition: 'transform .15s',
                '&:hover': { transform: 'scale(1.02)' },
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {link.title}
            </Box>
          ))}
          {visible.length === 0 && (
            <Typography sx={{ textAlign: 'center', fontSize: 13, color: t.muted, fontFamily: 'inherit' }}>
              Your links will appear here
            </Typography>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
