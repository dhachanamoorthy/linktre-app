import { Box } from '@mui/material';
import type { Link } from '../lib/types';
import '../public/page.css';
import { PublicPage, type PublicPageData } from '../public/PublicPage';

/** The public page inside a phone frame. */
export function PhonePreview({ tree, links }: { tree: PublicPageData; links: Link[] }) {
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
      <PublicPage
        preview
        page={tree}
        links={links.filter((l) => l.enabled).map((l) => ({ id: l.id, title: l.title, href: l.url }))}
      />
    </Box>
  );
}
