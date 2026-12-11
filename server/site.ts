/**
 * Site-wide facts used by metadata, structured data, the sitemap, robots.txt and llms.txt.
 * Keep the numbers in step with the API (linktre/src/module/tree/tree.constants.ts).
 */

export const SITE_NAME = 'Linkpost';
export const TAGLINE = 'One free page for all your links';
export const DESCRIPTION =
  'Linkpost is a completely free link tree and link-in-bio page builder. Put all your links, socials and projects on one page, ' +
  'pick a theme, share it with a QR code and see what people click. No paid plans, no credit card.';

export const LIMITS = { pagesPerAccount: 10, linksPerPage: 100, analyticsDays: 90 } as const;

export const KEYWORDS = [
  'link tree',
  'free link tree',
  'link tree maker',
  'link tree alternative',
  'linktree alternative',
  'link tree for instagram',
  'link in bio',
  'free link in bio',
  'link in bio page',
  'bio link',
  'link page',
  'one link for all',
  'instagram bio link',
  'tiktok bio link',
  'free link page builder',
  'personal landing page',
];

/** Questions answered on the landing page; also emitted as FAQPage structured data. */
export const FAQ: { q: string; a: string }[] = [
  {
    q: 'Is Linkpost really free?',
    a: 'Yes. Every feature is free: themes, analytics, QR codes and up to 10 pages. There is no paid plan and no credit card.',
  },
  {
    q: 'What is a link tree (link-in-bio page)?',
    a: 'A link tree, also called a link-in-bio page, is one page that lists all your links. Most social apps let you add only one link to your profile, so you share your link tree there, and followers can find your shop, videos, portfolio or socials.',
  },
  {
    q: 'How many links can I add?',
    a: `Up to ${LIMITS.linksPerPage} links on each page, and up to ${LIMITS.pagesPerAccount} pages per account. You can hide a link without deleting it and reorder links by dragging.`,
  },
  {
    q: 'Can I see how many people visit my page?',
    a: `Yes. Linkpost shows page views and clicks for every link, day by day, for the last ${LIMITS.analyticsDays} days. It counts visits; it does not collect personal data about your visitors.`,
  },
  {
    q: 'Can I customise how my page looks?',
    a: 'Choose from 6 themes, 4 button styles and 4 fonts, set your own button and background colours, and add a photo, bio and icons for Instagram, YouTube, X, TikTok, Threads, Twitch, Spotify, LinkedIn, GitHub, Facebook, WhatsApp, email and your website. Group links under section headers and dividers, and feature the one that matters most.',
  },
  {
    q: 'Can I keep my page out of Google?',
    a: 'Yes. Turn on "Hide from search engines" and search engines and AI search tools are asked not to list your page. Anyone with the link can still open it.',
  },
  {
    q: 'How do I sign up?',
    a: 'Sign in with Google, GitHub or your phone number, choose a name for your page and add your first link. It takes about a minute.',
  },
];
