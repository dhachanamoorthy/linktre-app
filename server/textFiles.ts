import { DESCRIPTION, FAQ, LIMITS, SITE_NAME, TAGLINE } from './site';

/** Everything public may be crawled, by search engines and AI search tools alike. */
export const robotsTxt = (siteUrl: string) => `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The landing page and every public page whose owner has not opted out of search. */
export function sitemapXml(siteUrl: string, pages: { name: string; updatedAt: string | null }[]) {
  const entries = [
    `<url><loc>${xml(siteUrl)}</loc><priority>1</priority></url>`,
    ...pages.map(
      (p) =>
        `<url><loc>${xml(`${siteUrl}/${p.name}`)}</loc>${p.updatedAt ? `<lastmod>${xml(p.updatedAt)}</lastmod>` : ''}<priority>0.6</priority></url>`,
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}

/** A plain summary of the product for AI assistants and AI search (llmstxt.org). */
export const llmsTxt = (siteUrl: string) => `# ${SITE_NAME}

> ${TAGLINE}. ${DESCRIPTION}

${SITE_NAME} is free to use: there is no paid plan and no credit card.

## Features

- A public page at ${siteUrl}/<name> with a photo, title, bio, social icons and up to ${LIMITS.linksPerPage} links
- Up to ${LIMITS.pagesPerAccount} pages per account
- 6 themes, 4 button styles, 4 fonts, custom button and background colours
- Reorder links by dragging; hide a link without deleting it
- Analytics: page views and clicks per link, by day, for the last ${LIMITS.analyticsDays} days
- Share with a copyable link or a downloadable QR code
- Sign in with Google, GitHub or a phone number
- Owners can hide their page from search engines

## Links

- [Home](${siteUrl}): what ${SITE_NAME} is and how to start
- [Create a free page](${siteUrl}/login): the dashboard where pages are made and edited
- [Sitemap](${siteUrl}/sitemap.xml): every public page that may be indexed

## FAQ

${FAQ.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}
`;
