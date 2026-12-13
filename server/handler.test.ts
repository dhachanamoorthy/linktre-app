import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseEmbed } from '../src/lib/embed';
import { createPublicHandler } from './handler';

const SITE = 'https://site.test';
const API = 'https://api.test';
const handler = createPublicHandler({ apiUrl: API });
const get = (path: string, init?: RequestInit) => handler(new Request(SITE + path, init));

const tree = {
  id: 't1',
  name: 'ada',
  title: 'Ada',
  bio: '',
  avatarUrl: null,
  socials: { github: 'https://github.com/ada' },
  theme: { preset: 'classic', buttonStyle: 'rounded', fontFamily: 'inter', accent: null, background: null },
  hideFromSearch: false,
  updatedAt: '2026-01-02T00:00:00.000Z',
};
const links = [{ id: 'l1', title: 'Blog', url: 'https://blog.test' }];

const fetchMock = vi.fn<typeof fetch>();
const apiReturns = (data: unknown, status = 200) =>
  fetchMock.mockImplementation(async () => Response.json({ data }, { status }));

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

describe('public page', () => {
  it('renders complete HTML, with links through the click counter', async () => {
    apiReturns({ tree, links });
    const res = await get('/ADA?utm_source=x');
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/public/trees/ada`);
    expect(html).toMatch(/^<!DOCTYPE html><html lang="en">/);
    expect(html).toContain('<title>Ada · Linkpost</title>');
    expect(html).toContain(`<link rel="canonical" href="${SITE}/ada"/>`);
    expect(html).toContain(`href="${API}/r/t1/l1"`);
    expect(html).not.toContain('https://blog.test');
    expect(html).toContain('content="index, follow"');
    expect(html).toContain('"@type":"ProfilePage"');
    expect(html).toContain(`${API}/public/trees/ada/view`);
    // The view counter sends the visitor's referrer form-encoded (no CORS preflight).
    expect(html).toContain('body:new URLSearchParams({referrer:document.referrer})');
  });

  it('renders an embed as a sandboxed lazy iframe from the API-built URL, with a counted fallback link', async () => {
    apiReturns({
      tree,
      links: [
        {
          id: 'e1',
          type: 'embed',
          title: 'My video',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
          featured: false,
        },
        // An embedUrl that is not one the API builds is never rendered as a frame.
        { id: 'e2', type: 'embed', title: 'Bad', url: 'https://evil.test', embedUrl: 'https://evil.test/x', featured: false },
      ],
    });
    const html = await (await get('/ada')).text();
    expect(html.match(/<iframe /g)).toHaveLength(1);
    expect(html).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"');
    expect(html).toContain(`href="${API}/r/t1/e1"`);
    expect(html).toContain(`href="${API}/r/t1/e2"`);
    expect(html).not.toContain('evil.test');
    expect(html).not.toContain('youtube.com/watch');
  });

  it('renders headers and dividers without links, and marks featured links', async () => {
    apiReturns({
      tree: { ...tree, socials: { ...tree.socials, email: 'ada@test.dev', whatsapp: '+15555550100' } },
      links: [
        { id: 'h1', type: 'header', title: 'My shop', url: '', featured: false },
        { id: 'l1', type: 'link', title: 'Blog', url: 'https://blog.test', featured: true },
        { id: 'd1', type: 'divider', title: '', url: '', featured: false },
        { id: 'l2', title: 'Old API link', url: 'https://old.test' }, // no type/featured: a plain link
      ],
    });
    const html = await (await get('/ada')).text();
    expect(html).toContain('<li class="lp-header"><h2>My shop</h2></li>');
    expect(html).toContain('class="lp-divider"');
    expect(html).not.toContain(`${API}/r/t1/h1`);
    expect(html).not.toContain(`${API}/r/t1/d1`);
    expect(html).toMatch(new RegExp(`href="${API}/r/t1/l1"[^>]*class="lp-featured"`));
    expect(html).toContain(`<a href="${API}/r/t1/l2" rel="noopener noreferrer" style=`); // plain, not featured
    expect(html).toContain('href="mailto:ada@test.dev"');
    expect(html).toContain('href="https://wa.me/15555550100"');
    // Contacts are not profiles: kept out of the structured data's sameAs.
    expect(html).toContain('"sameAs":["https://github.com/ada"]');
    // The description counts buttons only.
    expect(html).toContain('2 links in one place');
  });

  it('is cached briefly by the CDN and not by browsers', async () => {
    apiReturns({ tree, links });
    const { headers } = await get('/ada');
    expect(headers.get('cache-control')).toContain('max-age=0');
    expect(headers.get('netlify-cdn-cache-control')).toContain('s-maxage=15');
  });

  it('sends security headers and cannot be framed', async () => {
    apiReturns({ tree, links });
    for (const res of [await get('/ada'), await get('/')]) {
      const { headers } = res;
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(headers.get('permissions-policy')).toContain('camera=()');
      const csp = headers.get('content-security-policy') ?? '';
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(headers.get('x-frame-options')).toBe('DENY');
    }
  });

  it('lets the page frame every embed player, and nothing else', async () => {
    apiReturns({ tree, links });
    const csp = (await get('/ada')).headers.get('content-security-policy') ?? '';
    const allowed = /frame-src ([^;]+)/.exec(csp)?.[1].split(' ') ?? [];
    const players = [
      'https://youtu.be/dQw4w9WgXcQ',
      'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
      'https://soundcloud.com/artist/track',
    ].map((url) => new URL(parseEmbed(url)!.embedUrl).origin);
    expect([...allowed].sort()).toEqual(players.sort());
  });

  it('escapes user text everywhere, including the structured data', async () => {
    const evil = '</script><script>alert(1)</script>';
    apiReturns({ tree: { ...tree, title: evil, bio: evil }, links: [{ ...links[0], title: evil }] });
    expect(await (await get('/ada')).text()).not.toContain('<script>alert');
  });

  it('hidden pages are noindex and carry no structured data', async () => {
    apiReturns({ tree: { ...tree, hideFromSearch: true }, links });
    const html = await (await get('/ada')).text();
    expect(html).toContain('<meta name="robots" content="noindex, nofollow"/>');
    expect(html).not.toContain('ld+json');
  });

  it('unknown names are a 404', async () => {
    apiReturns(null, 404);
    const res = await get('/nobody');
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('Create your Linkpost');
  });

  it.each(['/ab', '/has.dot', '/a/b', '/..%2fadmin', '/%E0%A4%A', `/x'%20OR%201`])('%s is a 404 without asking the API', async (path) => {
    expect((await get(path)).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('API failures are an uncached 503', async () => {
    apiReturns(null, 500);
    const res = await get('/ada');
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');

    fetchMock.mockRejectedValue(new Error('down'));
    expect((await get('/ada')).status).toBe(503);
  });
});

describe('site', () => {
  it('the landing page needs no API', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain(`<link rel="canonical" href="${SITE}"/>`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses the configured address over the request’s', async () => {
    const fixed = createPublicHandler({ apiUrl: API, siteUrl: 'https://linkpost.test' });
    expect(await (await fixed(new Request(`${SITE}/robots.txt`))).text()).toContain('https://linkpost.test/sitemap.xml');
  });

  it('the sitemap lists pages, and is never cached half-empty when the API is down', async () => {
    apiReturns({ pages: [{ name: 'ada', updatedAt: tree.updatedAt }, { name: 'bob', updatedAt: null }] });
    const xml = await (await get('/sitemap.xml')).text();
    expect(xml).toContain(`<loc>${SITE}/ada</loc><lastmod>${tree.updatedAt}</lastmod>`);
    expect(xml).toContain(`<loc>${SITE}/bob</loc><priority>`);

    apiReturns(null, 500);
    expect((await get('/sitemap.xml')).status).toBe(503);
  });

  it('redirects trailing slashes within the site', async () => {
    const res = await get('/ada/?a=1');
    expect([res.status, res.headers.get('location')]).toEqual([308, '/ada?a=1']);
    expect((await get('//evil.test/')).headers.get('location')).toBe('/evil.test');
  });

  it('only answers GET and HEAD', async () => {
    expect((await get('/', { method: 'POST' })).status).toBe(405);
    expect((await get('/', { method: 'HEAD' })).status).toBe(200);
  });
});
