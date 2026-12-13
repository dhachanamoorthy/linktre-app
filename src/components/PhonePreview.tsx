import { Box } from '@mui/material';
import { isLive, useNow } from '../lib/schedule';
import type { Link } from '../lib/types';
import '../public/page.css';
import { PublicPage, type PublicPageData } from '../public/PublicPage';

/** The public page inside a phone frame: shows the links visitors see right now (`isLive`). */
export function PhonePreview({ tree, links }: { tree: PublicPageData; links: Link[] }) {
  const now = useNow();
  return (
    <Box
      className="app-preview"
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
      <PublicPage
        // A new theme replays the entrance animation.
        key={JSON.stringify(tree.theme)}
        preview
        page={tree}
        links={links
          .filter((l) => isLive(l, now))
          .map((l) => ({ id: l.id, type: l.type, title: l.title, href: l.url, embedUrl: l.embedUrl, featured: l.featured }))}
      />
    </Box>
  );
}
