import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SOCIAL_KEYS } from '../src/lib/types';
import pageCss from '../src/public/page.css?inline';
import { PublicPage } from '../src/public/PublicPage';
import { getPublicTree, getSitemapPages, type PublicTree } from './api';
import { Document, scriptJson } from './Document';
import { landingDocument } from './LandingPage';
import { llmsTxt, robotsTxt, sitemapXml } from './textFiles';
import { SITE_NAME } from './site';
import siteCss from './site.css?inline';

interface Options {
  apiUrl: string;
  /** This site's origin, without a trailing slash. Default: the origin of each request. */
  siteUrl?: string;
}

/** Seconds the CDN reuses a rendered page; owners see their edits within this time. */
const PAGE_SECONDS = 15;

/** Browsers always revalidate; Netlify's CDN keeps a copy for `seconds`. 0 = never cached. */
const cacheHeaders = (seconds: number): Record<string, string> =>
  seconds
    ? {
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Netlify-CDN-Cache-Control': `public, durable, s-maxage=${seconds}, stale-while-revalidate=60`,
        'Netlify-Vary': 'query=_', // ?utm_source=… and the like share one cached copy
      }
    : { 'Cache-Control': 'no-store' };

/**
 * Headers of every response of this function (netlify.toml headers don't reach function responses).
 * frame-src lists the embed players only (`embedUrl` origins, see src/lib/embed.ts).
 * frame-ancestors / X-Frame-Options: no site may frame these pages (clickjacking).
 */
export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': [
    "base-uri 'self'",
    "object-src 'none'",
    'frame-src https://www.youtube-nocookie.com https://open.spotify.com https://w.soundcloud.com',
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; '),
};

const respond = (body: string, type: string, status: number, seconds: number) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': `${type}; charset=utf-8`, ...SECURITY_HEADERS, ...cacheHeaders(seconds) },
  });

const html = (doc: ReactElement, status: number, seconds: number) =>
  respond(`<!DOCTYPE html>${renderToStaticMarkup(doc)}`, 'text/html', status, seconds);

/**
 * Serves every path that is not the dashboard or a static file: the landing page, users' public pages,
 * sitemap.xml, robots.txt and llms.txt. Plain Request → Response, so the same code runs as the Netlify
 * function and inside `vite dev` / `vite preview` (vite-public-pages.ts).
 */
export function createPublicHandler({ apiUrl, siteUrl: fixedSiteUrl }: Options) {
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const url = new URL(request.url);
    const siteUrl = fixedSiteUrl || url.origin;

    // /name/ → /name. Collapses repeated slashes too, so the target can't become "//other-host".
    if (url.pathname !== '/' && url.pathname.endsWith('/')) {
      const path = `/${url.pathname.split('/').filter(Boolean).join('/')}`;
      return new Response(null, { status: 308, headers: { Location: path + url.search } });
    }

    switch (url.pathname) {
      case '/':
        return html(landingDocument(siteUrl), 200, 3600);
      case '/robots.txt':
        return respond(robotsTxt(siteUrl), 'text/plain', 200, 3600);
      case '/llms.txt':
        return respond(llmsTxt(siteUrl), 'text/plain', 200, 3600);
    }

    try {
      if (url.pathname === '/sitemap.xml') {
        return respond(sitemapXml(siteUrl, await getSitemapPages(apiUrl)), 'application/xml', 200, 3600);
      }
      // Anything with another slash or an odd character fails the API's name pattern: a 404.
      const data = await getPublicTree(apiUrl, url.pathname.slice(1));
      return data
        ? html(treeDocument(data, apiUrl, siteUrl), 200, PAGE_SECONDS)
        : html(notFoundDocument(), 404, PAGE_SECONDS);
    } catch (err) {
      console.error(err);
      return html(errorDocument(), 503, 0);
    }
  };
}

function treeDocument({ tree, links }: PublicTree, apiUrl: string, siteUrl: string) {
  const pageUrl = `${siteUrl}/${tree.name}`;
  const viewUrl = `${apiUrl}/public/trees/${tree.name}/view`;
  return (
    <Document
      title={`${tree.title} · ${SITE_NAME}`}
      shareTitle={tree.title}
      shareType="profile"
      description={
        tree.bio ||
        `${tree.title} on ${SITE_NAME}: ${links.filter((l) => (l.type ?? 'link') === 'link').length} links in one place.`
      }
      canonical={pageUrl}
      robots={tree.hideFromSearch ? 'noindex, nofollow' : 'index, follow'}
      image={tree.avatarUrl}
      css={pageCss}
      jsonLd={
        tree.hideFromSearch
          ? undefined
          : {
              '@context': 'https://schema.org',
              '@type': 'ProfilePage',
              url: pageUrl,
              name: tree.title,
              dateModified: tree.updatedAt ?? undefined,
              mainEntity: {
                '@type': 'Person',
                name: tree.title,
                description: tree.bio || undefined,
                image: tree.avatarUrl ?? undefined,
                url: pageUrl,
                // Profile URLs only: an email address or phone number is not a profile.
                sameAs: SOCIAL_KEYS.filter((k) => k !== 'email' && k !== 'whatsapp')
                  .map((k) => tree.socials[k])
                  .filter(Boolean),
              },
            }
      }
      // One view per page per browser session; counted anyway when storage is blocked. The API also
      // de-duplicates and drops bots. The referrer goes form-encoded (a CORS "simple" request, no
      // preflight); the request's own Referer header would only name this page.
      script={`(function(k,u){try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){}fetch(u,{method:'POST',keepalive:true,body:new URLSearchParams({referrer:document.referrer})}).catch(function(){})})(${scriptJson(`linkpost:viewed:${tree.name}`)},${scriptJson(viewUrl)})`}
    >
      {/* The API counts the click, then redirects to the real URL. */}
      <PublicPage
        page={tree}
        links={links.map((l) => ({
          id: l.id,
          type: l.type,
          title: l.title,
          // For an embed this is the fallback link; the player itself uses only the API-built embedUrl.
          href: `${apiUrl}/r/${tree.id}/${l.id}`,
          embedUrl: l.embedUrl,
          featured: l.featured,
        }))}
      />
    </Document>
  );
}

const notFoundDocument = () => (
  <Document title={`Not found · ${SITE_NAME}`} robots="noindex, nofollow" css={siteCss}>
    <main className="message">
      <p className="code">404</p>
      <h1>This page doesn’t exist… yet</h1>
      <p>The name might be free. Grab it for your own page of links.</p>
      <a className="button black" href="/login">
        Create your Linkpost
      </a>
    </main>
  </Document>
);

const errorDocument = () => (
  <Document title={`Something went wrong · ${SITE_NAME}`} robots="noindex, nofollow" css={siteCss}>
    <main className="message">
      <h1>Something went wrong</h1>
      <p>We couldn’t load this page. Please try again.</p>
      <a className="button black" href="">
        Try again
      </a>
    </main>
  </Document>
);
